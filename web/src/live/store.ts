import { apply, type Action } from '../household/actions'
import type { BagInput } from '../household/bags'
import { dayOf } from '../household/days'
import { sectionsOf } from '../household/sections'
import { itemKey } from '../household/shopping'
import { listeners, type HouseholdStore } from '../household/store'
import {
  newId,
  type AddCalendar,
  type Admit,
  type EventsFrom,
  type Invite,
  type Share,
  type WeekOfMeals,
} from '../app/context'
import type { CalendarEvent, Chore, Household, Meal } from '../household/types'
import { received, Refused, type Call, type Sent } from './api'
import type { Kept, KeptAction } from './copy'

/** A change that the server has not answered yet, shown as if it had happened. */
type Waiting = Kept & {
  /** It was on its way at least once: the server may have it. */
  sent?: boolean
  /** A chore that only the app knew when it was ticked. */
  unnamed?: boolean
}

export interface RemoteStore extends HouseholdStore {
  /** Sends what waits, and reads the household again. */
  refresh: () => Promise<void>
  /** Says who sees a list, with the person's password. Only with a network. */
  share: Share
  /** Brings people into the home. Only with a network. */
  admit: Admit
  invite: Invite
  addCalendar: AddCalendar
  weekOfMeals: WeekOfMeals
  eventsFrom: EventsFrom
}

export interface Start {
  household: Household
  /** What waited when the app was closed. */
  waiting?: Kept[]
  /** Hears everything worth keeping on this device. */
  keep?: (household: Household, waiting: Kept[]) => void
  onSignedOut: () => void
}

/** How long to wait before asking again for a change that got no answer. */
const again = [500, 2000]
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))

/**
 * These say what should be true, so it does no harm to send them late or twice. A ticked chore names the day that the
 * person saw. The rest depends on who was first.
 */
const late = ['addShopping', 'tickItem', 'emptyCart', 'moveItem', 'renameItem', 'addToList', 'tick', 'tickStep']

/**
 * Keeps what the server said last, and shows the changes still on their way on top of it. They are sent one at a time
 * and in order, so each answer already has the ones before it.
 */
export function remoteStore({ household, waiting: earlier = [], keep, onSignedOut }: Start, call: Call): RemoteStore {
  const take = (sent: Sent) => received(sent, dayOf(new Date()), itemKey)
  let base = household
  let shown = base
  let waiting: Waiting[] = earlier
  let sending = false
  let fresh = true
  /** Grows with every answer to a change; a reading that began before is older than that answer. */
  let answers = 0
  let stale = false
  let over = false
  /** The server's ids of things that were shown before it had named them. */
  const named = new Map<string, string>()
  const changed = listeners()
  const refused = listeners<[string]>()

  /** Changes without those that were undone while they still waited. */
  const standing = () => {
    const undone = new Set(waiting.map((w) => 'undo' in w && w.undo))
    return waiting.filter((w): w is KeptAction & Waiting => !('undo' in w) && !undone.has(w.action.id))
  }
  const canWait = (w: Waiting): boolean => {
    if ('undo' in w) return waiting.some((x) => !('undo' in x) && x.action.id === w.undo && canWait(x))
    if (!late.includes(w.action.type)) return false
    // Adding the chore may still fail, and then there is nothing to tick.
    return !(w.unnamed && 'chore' in w.action && !named.has(w.action.chore))
  }
  const show = () => {
    const now = standing()
    shown = now.reduce((h, w) => apply(h, rename(w.action), w.by).household, base)
    if (!over) keep?.(base, waiting.filter(canWait).map((w) => ('undo' in w ? { undo: w.undo } : { action: rename(w.action), by: w.by }))) // prettier-ignore
    changed.tell()
  }
  const setFresh = (next: boolean) => {
    if (fresh === next) return
    fresh = next
    changed.tell()
  }
  const rename = (action: Action): Action => {
    const copy = { ...action } as Record<string, unknown>
    for (const field of [
      'chore',
      'area',
      'item',
      'person',
      'section',
      'role',
      'list',
      'recipe',
      'mealtime',
      'date',
      'appointment',
      'reward',
    ]) {
      const id = named.get(copy[field] as string)
      if (id) copy[field] = id
    }
    const now = (id: string) => named.get(id) ?? id
    if (action.type === 'orderSections') copy.order = action.order.map(now)
    if (action.type === 'addShopping') copy.entries = action.entries.map((e) => ({ ...e, sectionId: now(e.sectionId) }))
    if (action.type === 'addChore' || action.type === 'changeChore') {
      const { holderId, areaId, turns } = action.input
      copy.input = { ...action.input, holderId: holderId && now(holderId), areaId: areaId && now(areaId), turns: turns?.map(now) } // prettier-ignore
    }
    const bagOf = (bag?: BagInput) => bag && { ...bag, person: bag.person && now(bag.person) }
    if (action.type === 'setRides') {
      copy.rides = action.rides.map((r) => ({ ...r, person: r.person && now(r.person) }))
      copy.bag = bagOf(action.bag)
    }
    if (action.type === 'addAppointment' || action.type === 'changeAppointment') {
      const { people, rides, bag } = action.plan
      copy.plan = { ...action.plan, people: people.map(now), rides: rides.map((r) => ({ ...r, person: r.person && now(r.person) })), bag: bagOf(bag) } // prettier-ignore
    }
    if (action.type === 'setStarsWait') copy.waitFor = action.waitFor.map(now)
    if (action.type === 'addRooms') copy.rooms = action.rooms.map((r) => ({ ...r, holderIds: r.holderIds.map(now) }))
    if (action.type === 'setMeals')
      copy.meals = action.meals.map((m) => ({ ...m, mealtime: now(m.mealtime), person: m.person && now(m.person) }))
    return copy as Action
  }
  /** Finds what an action added in the server's answer, where it has another id. */
  const learn = (action: Action, before: Household, after: Household) => {
    const guess = apply(before, action, { me: '', now: 0 }).household
    const match = <T extends { id: string }>(list: (h: Household) => T[], name: (t: T) => string) => {
      const old = new Set(list(before).map((t) => t.id))
      for (const t of list(guess)) {
        if (old.has(t.id)) continue
        const real = list(after).find((x) => !old.has(x.id) && name(x) === name(t))
        if (real) named.set(t.id, real.id)
      }
    }
    if (action.type === 'addShopping') match((h) => h.shopping, (i) => itemKey(i.name)) // prettier-ignore
    if (action.type === 'addList') match((h) => h.lists, (l) => l.name) // prettier-ignore
    if (action.type === 'addToList')
      match((h) => h.lists.find((l) => l.id === action.list)?.items ?? [], (i) => itemKey(i.name)) // prettier-ignore
    if (action.type === 'addSection') match((h) => sectionsOf(h, action.list) ?? [], (s) => s.name) // prettier-ignore
    if (action.type === 'addChore' || action.type === 'setRides' || action.type === 'addAppointment' || action.type === 'changeAppointment') match((h) => h.chores, (c) => c.title) // prettier-ignore
    if (action.type === 'addRooms') {
      match((h) => h.areas, (a) => a.name) // prettier-ignore
      // Two rooms have a floor each.
      const roomOf = (h: Household, c: Chore) => h.areas.find((a) => a.id === c.areaId)?.name
      match((h) => h.chores.map((c) => ({ id: c.id, name: `${roomOf(h, c)} ${c.title}` })), (c) => c.name) // prettier-ignore
    }
    if (action.type === 'addRole') match((h) => h.roles, (r) => r.name) // prettier-ignore
    if (action.type === 'addRecipe') match((h) => h.recipes, (r) => r.name) // prettier-ignore
    if (action.type === 'addDate') match((h) => h.dates, (d) => `${d.name} ${d.day}`) // prettier-ignore
    if (action.type === 'addAppointment') match((h) => h.appointments, (a) => `${a.title} ${a.day} ${a.time}`) // prettier-ignore
    if (action.type === 'addReward') match((h) => h.rewards?.list ?? [], (r) => r.name) // prettier-ignore
    if (action.type === 'askReward') match((h) => h.rewards?.asked ?? [], (r) => `${r.name} ${r.personId}`) // prettier-ignore
    if (action.type === 'addPerson') match((h) => h.people, (p) => p.name) // prettier-ignore
  }

  const signedOut = (e: unknown) => {
    if (!(e instanceof Refused) || e.status !== 401) return false
    over = true
    waiting = []
    onSignedOut()
    return true
  }

  const deliver = async (w: Waiting): Promise<Sent> => {
    for (let attempt = 0; ; attempt++) {
      try {
        if ('undo' in w) return await call('POST', '/undo', { id: w.undo })
        const action = rename(w.action)
        return await call('POST', '/actions', action.type === 'tick' ? { ...action, at: w.by.now } : action)
      } catch (e) {
        // Once it is known that nobody answers, one try is enough.
        const last = !fresh || attempt >= again.length
        if (!(e instanceof Refused) || !e.unreachable || 'undo' in w || last) throw e
        await pause(again[attempt])
      }
    }
  }

  const send = async () => {
    if (sending || over) return
    sending = true
    while (waiting.length) {
      const w = waiting[0]
      w.sent = true
      try {
        const after = take(await deliver(w))
        if (!('undo' in w)) learn(rename(w.action), base, after)
        base = after
        fresh = true
        waiting = waiting.filter((x) => x !== w)
      } catch (e) {
        if (signedOut(e)) break
        if (e instanceof Refused && e.unreachable) {
          // Some changes wait for the network. What cannot wait goes back now, wherever it stands.
          fresh = false
          const left = waiting.filter(canWait)
          const lost = left.length < waiting.length
          waiting = left
          show()
          if (lost) refused.tell(e.code)
          break
        }
        waiting = waiting.filter((x) => x !== w && !('undo' in x && !('undo' in w) && x.undo === w.action.id))
        stale = true // the refusal says that what is shown here is old
        refused.tell(e instanceof Refused ? e.code : 'internal')
      }
      answers++
      show()
    }
    sending = false
    if (stale && !over) void refresh()
  }

  const refresh = async () => {
    if (over) return
    if (waiting.length && !sending) {
      await send()
      if (waiting.length) return // still no network
    }
    if (sending) {
      stale = true
      return
    }
    stale = false
    const began = answers
    try {
      const sent = await call<Sent>('GET', '/household')
      if (began !== answers || sending) {
        stale = true
        if (!sending) await refresh()
        return
      }
      base = take(sent)
      fresh = true
      show()
    } catch (e) {
      if (!signedOut(e)) setFresh(false)
    }
  }

  const store: RemoteStore = {
    get: () => shown,
    subscribe: changed.add,
    fresh: () => fresh,
    onRefusal: refused.add,
    refresh,
    waits: () => waiting.some(canWait),
    idNow: (id) => named.get(id) ?? id,
    share: async (sharing) => {
      try {
        const sent = await call<Sent & { challenge?: string }>('POST', '/lists/share', sharing)
        if (sent.challenge) return { challenge: sent.challenge }
        const before = new Set(base.lists.map((l) => l.id))
        base = take(sent)
        // News of it may have come before this answer.
        answers++
        fresh = true
        const called = sharing.list ? [] : base.lists.filter((l) => l.name === sharing.name)
        const made = called.find((l) => !before.has(l.id)) ?? called[0]
        if (made) named.set(sharing.id, made.id)
        show()
        return {}
      } catch (e) {
        void refresh() // the list may be there, for its maker alone
        throw e
      }
    },
    admit: async (admission) => {
      try {
        const sent = await call<Sent & { challenge?: string }>('POST', '/people/admit', admission)
        if (sent.challenge) return { challenge: sent.challenge }
        base = take(sent)
        answers++
        fresh = true
        show()
        return {}
      } catch (e) {
        void refresh()
        throw e
      }
    },
    addCalendar: async (input) => {
      try {
        base = take(await call('POST', '/actions', { type: 'addCalendar', id: newId(), ...input }))
        answers++
        fresh = true
        show()
      } catch (e) {
        void refresh()
        throw e
      }
    },
    weekOfMeals: async (from) => (await call<{ meals: Meal[] }>('GET', `/meals/${from}`)).meals,
    eventsFrom: async (from) => (await call<{ events: CalendarEvent[] }>('GET', `/calendar/${from}`)).events,
    invite: (proof) => call('POST', '/people/invite', proof),
    act: (action, by) => {
      const next = apply(shown, rename(action), by).household
      if (next === shown) return undefined
      const unnamed =
        (action.type === 'tick' || action.type === 'tickStep') &&
        !base.chores.some((c) => c.id === store.idNow(action.chore))
      const w: Waiting = { action, by, unnamed }
      waiting = [...waiting, w]
      show()
      void send()
      return () => {
        if (action.type === 'tickItem') {
          store.act({ ...action, id: `${action.id}-undo`, on: !action.on }, { ...by, now: Date.now() })
          return
        }
        // Never sent, so nobody has heard of it.
        if (waiting.includes(w) && !w.sent) waiting = waiting.filter((x) => x !== w)
        else waiting = [...waiting, { undo: action.id }]
        show()
        void send()
      }
    },
  }
  show()
  return store
}

/** Follows the server's news, and asks by itself when there is no line to it. */
export function follow(store: RemoteStore): () => void {
  let source: EventSource | undefined
  let day = dayOf(new Date())
  const connect = () => {
    source?.close()
    source = new EventSource('/api/events')
    source.onmessage = () => void store.refresh()
  }
  const look = () => {
    const today = dayOf(new Date())
    const closed = source?.readyState !== EventSource.OPEN
    if (closed || !store.fresh() || today !== day) void store.refresh()
    if (source?.readyState === EventSource.CLOSED) connect()
    day = today
  }
  const wake = () => {
    if (document.visibilityState !== 'visible') return
    connect() // a phone drops the line while it sleeps, often without saying so
  }
  connect()
  const timer = setInterval(look, 10_000)
  document.addEventListener('visibilitychange', wake)
  addEventListener('online', wake)
  return () => {
    source?.close()
    clearInterval(timer)
    document.removeEventListener('visibilitychange', wake)
    removeEventListener('online', wake)
  }
}
