import { apply, type Action, type By } from '../household/actions'
import { dayOf } from '../household/days'
import { itemKey } from '../household/shopping'
import { listeners, type HouseholdStore } from '../household/store'
import type { Household } from '../household/types'
import { received, Refused, type Call, type Sent } from './api'

/** A change that the server has not answered yet, shown as if it had happened. */
type Waiting = { action: Action; by: By; sent?: boolean } | { undo: string; sent?: boolean }

export interface RemoteStore extends HouseholdStore {
  /** Reads the household again. */
  refresh: () => Promise<void>
}

/** How long to wait before asking again for a change that got no answer. */
const again = [500, 2000]
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))

/**
 * Keeps what the server said last, and shows the changes still on their way on top of it. They are sent one at a time
 * and in order, so each answer already has the ones before it.
 */
export function remoteStore(first: Sent, call: Call, onSignedOut: () => void): RemoteStore {
  const take = (sent: Sent) => received(sent, dayOf(new Date()), itemKey)
  let base = take(first)
  let shown = base
  let waiting: Waiting[] = []
  let sending = false
  let fresh = true
  /** Grows with every answer to a change; a reading that began before is older than that answer. */
  let answers = 0
  let stale = false
  /** The server's ids of things that were shown before it had named them. */
  const named = new Map<string, string>()
  const changed = listeners()
  const refused = listeners<[string]>()

  const show = () => {
    shown = waiting.reduce((h, w) => ('undo' in w ? h : apply(h, rename(w.action), w.by).household), base)
    changed.tell()
  }
  const setFresh = (next: boolean) => {
    if (fresh === next) return
    fresh = next
    changed.tell()
  }
  const rename = (action: Action): Action => {
    const copy = { ...action } as Record<string, unknown>
    for (const field of ['chore', 'area', 'item', 'person', 'aisle']) {
      const id = named.get(copy[field] as string)
      if (id) copy[field] = id
    }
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
    if (action.type === 'addChore') match((h) => h.chores, (c) => c.title) // prettier-ignore
    if (action.type === 'addArea') match((h) => h.areas, (a) => a.name) // prettier-ignore
    if (action.type === 'addPerson') match((h) => h.people, (p) => p.name) // prettier-ignore
  }

  const signedOut = (e: unknown) => {
    if (!(e instanceof Refused) || e.status !== 401) return false
    waiting = []
    onSignedOut()
    return true
  }

  const deliver = async (w: Waiting): Promise<Sent> => {
    for (let attempt = 0; ; attempt++) {
      try {
        if ('undo' in w) return await call('POST', '/undo', { id: w.undo })
        return await call('POST', '/actions', rename(w.action))
      } catch (e) {
        if (!(e instanceof Refused) || !e.unreachable || 'undo' in w || attempt >= again.length) throw e
        await pause(again[attempt])
      }
    }
  }

  const send = async () => {
    if (sending) return
    sending = true
    while (waiting.length) {
      const w = waiting[0]
      w.sent = true
      try {
        const after = take(await deliver(w))
        if (!('undo' in w)) learn(rename(w.action), base, after)
        base = after
        fresh = true
      } catch (e) {
        if (signedOut(e)) break
        const code = e instanceof Refused ? e.code : 'internal'
        if (e instanceof Refused && e.unreachable) fresh = false
        else stale = true // the refusal says that what is shown here is old
        refused.tell(code)
      }
      answers++
      waiting = waiting.filter((x) => x !== w)
      show()
    }
    sending = false
    if (stale) void refresh()
  }

  const refresh = async () => {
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

  return {
    get: () => shown,
    subscribe: changed.add,
    fresh: () => fresh,
    onRefusal: refused.add,
    refresh,
    act: (action, by) => {
      const next = apply(shown, rename(action), by).household
      if (next === shown) return undefined
      waiting = [...waiting, { action, by }]
      show()
      void send()
      return () => {
        const w = waiting.find((x) => !('undo' in x) && x.action.id === action.id)
        if (w && !w.sent) waiting = waiting.filter((x) => x !== w)
        else waiting = [...waiting, { undo: action.id }]
        show()
        void send()
      }
    },
  }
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
