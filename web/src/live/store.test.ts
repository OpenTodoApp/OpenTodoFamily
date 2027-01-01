import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apply, type Action, type By } from '../household/actions'
import { whose } from '../household/chores'
import { dayOf } from '../household/days'
import { itemKey } from '../household/shopping'
import type { Household } from '../household/types'
import { received, Refused, type Call, type Sent } from './api'
import { dropCopy, readCopy, writeCopy, type Kept } from './copy'
import { deviceName } from './device'
import { remoteStore } from './store'

const today = dayOf(new Date())
const by: By = { me: 'ari', now: Date.now() }
const start: Sent = {
  id: 'h',
  name: 'Home',
  ownerId: 'ari',
  roles: [],
  outside: [],
  canInvite: false,
  people: [{ id: 'ari', name: 'Ari', icon: 'cat', hue: 'red', account: true }],
  chores: [
    { id: 'dishes', title: 'Dishes', holderId: null, day: today, repeat: { days: 1, from: 'fixed' } },
    { id: 'whenever', title: 'Whenever', holderId: null, day: '' },
  ],
  completions: [],
  areas: [],
  aisles: [
    { id: 'a1', name: 'Dairy', key: 'dairy' },
    { id: 'a2', name: 'Other', key: '' },
  ],
  shopping: [],
  lists: [],
  meals: [],
  mealtimes: [],
  recipes: [],
  calendars: [],
  events: [],
  appointments: [],
  dates: [],
  bought: [{ name: 'Tahini', sectionId: 'a1' }],
  missing: [],
}

/** A server that gives its own ids, answers when told to, and can be away. */
function server() {
  let state = received(start, today, itemKey)
  const done = new Map<string, (h: Household) => Household>()
  const calls: string[] = []
  const held: (() => void)[] = []
  const s = { hold: false, down: false, refuse: '', loseReply: false, calls, held }
  const sent = (): Sent => structuredClone({ ...state, bought: start.bought })
  const ids = (a: Action, h: Household): Household =>
    JSON.parse(JSON.stringify(h), (_, v) => (typeof v === 'string' && v.startsWith(a.id) ? `server-${v}` : v))
  const call = (async (method: string, path: string, body?: Action) => {
    calls.push(path === '/actions' ? `${body!.type} ${body!.id}` : `${method} ${path}`)
    if (s.hold) await new Promise<void>((go) => held.push(go))
    if (s.down) throw new Refused('offline')
    if (s.refuse) throw new Refused(s.refuse, 409)
    if (path === '/actions' && !done.has(body!.id)) {
      const change = apply(state, body!, by)
      state = ids(body!, change.household)
      done.set(body!.id, () => ids(body!, change.undo(change.household)))
    }
    if (path === '/undo') state = done.get(body!.id)!(state)
    if (s.loseReply) {
      s.loseReply = false
      throw new Refused('offline')
    }
    return sent()
  }) as Call
  return { ...s, set: (next: Partial<typeof s>) => Object.assign(s, next), call, state: () => state }
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())
const settle = () => vi.advanceTimersByTimeAsync(5000)

describe('the household from the server', () => {
  const open = () => {
    const s = server()
    const out = vi.fn<() => void>()
    const keep = vi.fn<(h: Household, waiting: Kept[]) => void>()
    const refused = vi.fn<(code: string) => void>()
    const store = remoteStore({ household: received(start, today, itemKey), onSignedOut: out, keep }, s.call)
    store.onRefusal(refused)
    return { s, store, out, refused, keep }
  }
  const take: Action = { id: 'take-1', type: 'take', chore: 'dishes', person: 'ari' }
  const holder = (h: Household) => whose(h.chores[0])

  it('knows the aisle of what was bought, and shows undated chores today', () => {
    const h = open().store.get()
    expect(h.aisleMemory).toEqual({ tahini: 'a1' })
    expect(h.chores[1].day).toBe(today)
  })
  it('finds the aisle of what was added elsewhere, unless someone wants it in none', () => {
    const shopping = [
      { id: '1', name: 'Tahini', sectionId: '' }, // where it was the last time
      { id: '2', name: 'Milk', sectionId: '' }, // a guess
      { id: '3', name: 'Butter', sectionId: '', loose: true },
      { id: '4', name: 'Something', sectionId: '' },
    ]
    const h = received({ ...start, shopping }, today, itemKey)
    expect(h.shopping.map((i) => i.sectionId)).toEqual(['a1', 'a1', '', ''])
    expect(h.aisleMemory).toEqual({ tahini: 'a1', butter: '' })
  })
  it('shows a change before the server has answered', async () => {
    const { s, store } = open()
    s.set({ hold: true })
    store.act(take, by)
    expect(holder(store.get())).toBe('ari')
    expect(holder(s.state())).toBeNull()
    s.held.forEach((go) => go())
    await settle()
    expect(holder(store.get())).toBe('ari')
    expect(store.fresh()).toBe(true)
  })
  it('asks once more after a lost reply, with the same id', async () => {
    const { s, store, refused } = open()
    s.set({ loseReply: true })
    store.act({ id: 'tick-1', type: 'tick', chore: 'dishes', day: today, person: 'ari' }, by)
    await settle()
    expect(s.calls).toEqual(['tick tick-1', 'tick tick-1'])
    expect(store.get().completions).toHaveLength(1)
    expect(refused).not.toHaveBeenCalled()
  })
  it('puts a change back and says so when nobody answers', async () => {
    const { s, store, refused } = open()
    s.set({ down: true })
    store.act(take, by)
    await settle()
    expect(holder(store.get())).toBeNull()
    expect(refused).toHaveBeenCalledExactlyOnceWith('offline')
    expect(store.fresh()).toBe(false)
    s.set({ down: false })
    await store.refresh()
    expect(store.fresh()).toBe(true)
  })
  it('puts a refused change back and reads what is true', async () => {
    const { s, store, refused } = open()
    s.set({ refuse: 'taken' })
    store.act(take, by)
    await settle()
    expect(holder(store.get())).toBeNull()
    expect(refused).toHaveBeenCalledWith('taken')
    expect(s.calls.at(-1)).toBe('GET /household')
  })
  it('undoes on the server what was sent, and drops what was not', async () => {
    const { s, store } = open()
    const undo = store.act(take, by)!
    await settle()
    undo()
    await settle()
    expect(s.calls).toEqual(['take take-1', 'POST /undo'])
    expect(holder(store.get())).toBeNull()

    s.set({ hold: true })
    store.act({ ...take, id: 'take-2' }, by)
    const second = store.act({ id: 'tick-2', type: 'tick', chore: 'dishes', day: today, person: 'ari' }, by)!
    second()
    s.set({ hold: false })
    s.held.forEach((go) => go())
    await settle()
    expect(s.calls).not.toContain('tick tick-2')
  })
  it('ticks a ride the server has not named yet, whoever else goes', async () => {
    const { s, store } = open()
    const ride = { way: 'there' as const, title: 'Drop off Bo', day: today, person: 'ari' }
    store.act({ id: 'rides-1', type: 'setRides', event: 'e', rides: [ride] }, by)
    const { id } = store.get().chores.find((c) => c.ride)!
    store.act({ id: 'tick-1', type: 'tick', chore: id, day: today, person: 'ari' }, by)
    await settle()
    expect(s.state().completions).toMatchObject([{ title: 'Drop off Bo', personId: 'ari' }])
    expect(store.idNow(id)).not.toBe(id)
  })
  it('lets a person go on with something the server has not named yet', async () => {
    const { s, store } = open()
    s.set({ hold: true })
    store.act({ id: 'add-1', type: 'addShopping', entries: [{ name: 'milk', sectionId: 'a1' }] }, by)
    const shown = store.get().shopping[0].id
    store.act({ id: 'tick-1', type: 'tickItem', item: shown, on: true }, by)
    expect(store.get().shopping[0].tickedAt).toBeDefined()
    s.set({ hold: false })
    s.held.forEach((go) => go())
    await settle()
    expect(s.state().shopping[0].id).not.toBe(shown)
    expect(s.state().shopping[0].tickedAt).toBeDefined()
    expect(store.get().shopping).toEqual(s.state().shopping)
  })
  it('never shows a reading that is older than a change', async () => {
    const { s, store } = open()
    const seen: (string | null)[] = []
    store.subscribe(() => seen.push(holder(store.get())))
    s.set({ hold: true })
    const reading = store.refresh()
    store.act(take, by)
    s.set({ hold: false })
    s.held.forEach((go) => go())
    await settle()
    await reading
    expect(seen.every((p) => p === 'ari')).toBe(true)
  })
  it('signs out when the server says so', async () => {
    const { store, out } = open()
    const gone = remoteStore({ household: received(start, today, itemKey), onSignedOut: out }, (() =>
      Promise.reject(new Refused('signed_out', 401))) as Call)
    gone.act(take, by)
    await settle()
    expect(out).toHaveBeenCalledOnce()
    expect(store.fresh()).toBe(true)
  })
})

describe('shopping without a network', () => {
  const add = (id: string, name: string): Action => ({ id, type: 'addShopping', entries: [{ name, sectionId: 'a1' }] })
  const open = (s: ReturnType<typeof server>, waiting: Kept[] = []) => {
    let kept: Kept[] = []
    const refused = vi.fn<(code: string) => void>()
    const store = remoteStore(
      { household: received(start, today, itemKey), waiting, onSignedOut: () => {}, keep: (_, w) => (kept = w) },
      s.call,
    )
    store.onRefusal(refused)
    return { store, refused, kept: () => structuredClone(kept) }
  }
  const names = (h: Household) => h.shopping.map((i) => (i.tickedAt ? `(${i.name})` : i.name))

  it('waits, survives closing the app, and is sent once and in order', async () => {
    const s = server()
    s.set({ down: true })
    const first = open(s)
    first.store.act(add('add-1', 'milk'), by)
    await settle()
    first.store.act({ id: 'tick-1', type: 'tickItem', item: first.store.get().shopping[0].id, on: true }, by)
    first.store.act(add('add-2', 'bread'), by)
    await settle()
    expect(names(first.store.get())).toEqual(['(milk)', 'bread'])
    expect([first.store.waits(), first.refused.mock.calls.length]).toEqual([true, 0])

    const second = open(s, first.kept())
    expect(names(second.store.get())).toEqual(['(milk)', 'bread'])
    s.set({ down: false })
    await second.store.refresh()
    await settle()
    expect(names(s.state())).toEqual(['(milk)', 'bread'])
    expect(second.store.get().shopping).toEqual(s.state().shopping)
    expect([second.store.waits(), second.store.fresh(), second.kept()]).toEqual([false, true, []])
  })
  it('knows a new list by the id it was made with, and things for it wait too', async () => {
    const s = server()
    const { store } = open(s)
    store.act({ id: 'list-one', type: 'addList', name: 'Present', with: [], everyone: false }, by)
    await settle()
    const id = store.idNow('list-one')
    expect(id).toBe(s.state().lists[0].id)
    expect(id).not.toBe('list-one')
    s.set({ down: true })
    store.act({ id: 'thing-one', type: 'addToList', list: id, entries: [{ name: 'Book' }] }, by)
    const book = store.get().lists[0].items[0].id
    store.act({ id: 'tick-one', type: 'tickItem', item: book, on: true }, by)
    await settle()
    expect(store.waits()).toBe(true)
    s.set({ down: false })
    await store.refresh()
    await settle()
    expect(s.state().lists[0].items).toMatchObject([{ name: 'Book', tickedAt: expect.any(Number) }])
    expect(store.get().lists).toEqual(s.state().lists)
  })
  it('knows a new shared list also when news of it came before the answer', async () => {
    const list = { id: 'real', name: 'Bags', by: 'ari', with: ['sam'], everyone: true, sections: [], items: [] }
    let answer = (_: Sent) => {}
    const call = vi.fn((_: string, path: string) =>
      path === '/household'
        ? Promise.resolve({ ...start, lists: [list] })
        : new Promise<Sent>((done) => (answer = done)),
    )
    const household = received(start, today, itemKey)
    const store = remoteStore({ household, onSignedOut: () => {} }, call as unknown as Call)
    const sharing = store.share({ id: 'mine', name: 'Bags', with: ['sam'], everyone: true })
    await store.refresh()
    answer({ ...start, lists: [list] })
    await sharing
    expect(store.idNow('mine')).toBe('real')
  })
  it('puts a chore back at once, wherever it stands in the queue', async () => {
    const s = server()
    s.set({ down: true })
    const { store, refused } = open(s)
    store.act(add('add-1', 'milk'), by)
    store.act({ id: 'take-1', type: 'take', chore: 'dishes', person: 'ari' }, by)
    await settle()
    expect(whose(store.get().chores[0])).toBeNull()
    expect(refused).toHaveBeenCalledExactlyOnceWith('offline')
    expect(names(store.get())).toEqual(['milk'])
  })
  it('can be undone', async () => {
    const s = server()
    s.set({ down: true })
    const { store } = open(s)
    const undoAdd = store.act(add('add-1', 'milk'), by)!
    await settle()
    const undoTick = store.act({ id: 'tick-1', type: 'tickItem', item: store.get().shopping[0].id, on: true }, by)!
    await settle()
    undoTick()
    expect(names(store.get())).toEqual(['milk'])
    undoAdd()
    expect(names(store.get())).toEqual([])
    s.set({ down: false })
    await store.refresh()
    await settle()
    expect(names(s.state())).toEqual([])
  })
  it('joins what someone at home added meanwhile', async () => {
    const s = server()
    s.set({ down: true })
    const { store } = open(s)
    store.act(add('add-1', 'milk'), by)
    await settle()
    s.set({ down: false })
    await s.call('POST', '/actions', add('home-1', 'Milk'))
    await s.call('POST', '/actions', add('home-2', 'bread'))
    await store.refresh()
    await settle()
    expect(names(store.get())).toEqual(['Milk', 'bread'])
  })
})

describe('ticking chores without a network', () => {
  const tick = (id: string, chore = 'dishes'): Action => ({ id, type: 'tick', chore, day: today, person: 'ari' })
  const open = (s: ReturnType<typeof server>, waiting: Kept[] = []) => {
    let kept: Kept[] = []
    const refused = vi.fn<(code: string) => void>()
    const call = vi.fn(s.call)
    const store = remoteStore(
      { household: received(start, today, itemKey), waiting, onSignedOut: () => {}, keep: (_, w) => (kept = w) },
      call as Call,
    )
    store.onRefusal(refused)
    return { store, refused, call, kept: () => structuredClone(kept) }
  }
  const done = (h: Household) => h.completions.map((c) => c.title)

  it('survives closing the app, and says when it was ticked', async () => {
    const s = server()
    s.set({ down: true })
    const first = open(s)
    const evening = by.now - 60_000
    first.store.act(tick('tick-1'), { ...by, now: evening })
    await settle()
    expect(done(first.store.get())).toEqual(['Dishes'])
    expect([first.store.waits(), first.refused.mock.calls.length]).toEqual([true, 0])

    const second = open(s, first.kept())
    expect(done(second.store.get())).toEqual(['Dishes'])
    s.set({ down: false })
    await second.store.refresh()
    await settle()
    expect(done(s.state())).toEqual(['Dishes'])
    expect(second.call).toHaveBeenCalledWith('POST', '/actions', { ...tick('tick-1'), at: evening })
    expect([second.store.waits(), second.kept()]).toEqual([false, []])
  })
  it('is undone on the server too when its answer was lost', async () => {
    const s = server()
    const { store, refused, kept } = open(s)
    s.set({ loseReply: true })
    const undo = store.act(tick('tick-1'), by)!
    await vi.advanceTimersByTimeAsync(100)
    s.set({ down: true })
    await settle()
    expect(done(s.state())).toEqual(['Dishes']) // the app cannot know
    undo()
    await settle()
    expect(done(store.get())).toEqual([])
    expect(kept()).toHaveLength(2)
    s.set({ down: false })
    const later = open(s, kept())
    expect(done(later.store.get())).toEqual([])
    await later.store.refresh()
    await settle()
    expect(done(s.state())).toEqual([])
    expect([later.kept(), refused.mock.calls, later.refused.mock.calls]).toEqual([[], [], []])
  })
  it('goes back with a chore that could not be added', async () => {
    const s = server()
    const { store, refused, kept } = open(s)
    s.set({ down: true })
    store.act({ id: 'rides-1', type: 'setRides', event: 'e', rides: [{ way: 'there', title: 'Drop off Bo', day: today, person: 'ari' }] }, by) // prettier-ignore
    store.act(tick('tick-1', store.get().chores.find((c) => c.ride)!.id), by)
    store.act(tick('tick-2'), by)
    await settle()
    expect(done(store.get())).toEqual(['Dishes'])
    expect(kept()).toMatchObject([{ action: { id: 'tick-2' } }])
    expect(refused).toHaveBeenCalledExactlyOnceWith('offline')
  })
  it('says so when the server no longer knows what to undo, and the chore stays done', async () => {
    const s = server()
    const { store, refused, kept } = open(s)
    const undo = store.act(tick('tick-1'), by)!
    await settle()
    s.set({ refuse: 'too_late' })
    undo()
    await vi.advanceTimersByTimeAsync(0)
    s.set({ refuse: '' })
    await store.refresh()
    await settle()
    expect(refused).toHaveBeenCalledExactlyOnceWith('too_late')
    expect([done(store.get()), kept()]).toEqual([['Dishes'], []])
  })
  it('forgets the undo of a tick that was refused', async () => {
    const s = server()
    s.set({ down: true })
    const { store, refused, kept } = open(s)
    const undo = store.act(tick('tick-1'), by)!
    await settle()
    undo()
    await settle()
    s.set({ down: false, refuse: 'not_found' })
    await store.refresh()
    await settle()
    expect([kept(), refused.mock.calls]).toEqual([[], [['not_found']]])
    expect(s.calls).not.toContain('POST /undo')
  })
})

describe('the copy on the device', () => {
  const me = { id: 'ari', name: 'Ari', shared: false }
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })
  it('comes back as it was, until it is dropped', () => {
    writeCopy({ me, household: received(start, today, itemKey), waiting: [] })
    expect(readCopy()).toMatchObject({ me, household: { name: 'Home' }, waiting: [] })
    dropCopy()
    expect(readCopy()).toBeUndefined()
  })
  it('from an older app still has what waited, and not the home', () => {
    const waiting = [{ action: { id: 'tick-1', type: 'tickItem', item: 's1', on: true }, by }]
    const household = received(start, today, itemKey)
    localStorage.setItem('family-home', JSON.stringify({ version: 8, me, household, waiting }))
    expect(readCopy()).toEqual({ me, waiting })
  })
  it('is nothing when storage is broken, old, full or forbidden', () => {
    for (const bad of ['{', '7', '{"version":0}', '{"version":1,"me":{"id":"ari"}}', '{"version":2,"me":{}}']) {
      localStorage.setItem('family-home', bad)
      expect(readCopy()).toBeUndefined()
    }
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('forbidden')
    })
    expect(() => writeCopy({ me, waiting: [] })).not.toThrow()
    expect(readCopy()).toBeUndefined()
  })
})

it('names a device as a person would', () => {
  expect(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)', 5)).toBe('iPhone')
  expect(deviceName('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605', 5)).toBe('iPad')
  expect(deviceName('Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0', 0)).toBe('Firefox, Linux')
})
