import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apply, type Action, type By } from '../household/actions'
import { whose } from '../household/chores'
import { dayOf } from '../household/days'
import { itemKey } from '../household/shopping'
import type { Household } from '../household/types'
import { received, Refused, type Call, type Sent } from './api'
import { deviceName } from './device'
import { remoteStore } from './store'

const today = dayOf(new Date())
const by: By = { me: 'ari', now: Date.now() }
const start: Sent = {
  id: 'h',
  name: 'Home',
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
  bought: [{ name: 'Tahini', aisleId: 'a1' }],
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
    const refused = vi.fn<(code: string) => void>()
    const store = remoteStore(start, s.call, out)
    store.onRefusal(refused)
    return { s, store, out, refused }
  }
  const take: Action = { id: 'take-1', type: 'take', chore: 'dishes', person: 'ari' }
  const holder = (h: Household) => whose(h.chores[0])

  it('knows the aisle of what was bought, and shows undated chores today', () => {
    const h = open().store.get()
    expect(h.aisleMemory).toEqual({ tahini: 'a1' })
    expect(h.chores[1].day).toBe(today)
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
  it('lets a person go on with something the server has not named yet', async () => {
    const { s, store } = open()
    s.set({ hold: true })
    store.act({ id: 'add-1', type: 'addShopping', entries: [{ name: 'milk', aisleId: 'a1' }] }, by)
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
    const gone = remoteStore(start, (() => Promise.reject(new Refused('signed_out', 401))) as Call, out)
    gone.act(take, by)
    await settle()
    expect(out).toHaveBeenCalledOnce()
    expect(store.fresh()).toBe(true)
  })
})

it('names a device as a person would', () => {
  expect(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)', 5)).toBe('iPhone')
  expect(deviceName('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605', 5)).toBe('iPad')
  expect(deviceName('Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0', 0)).toBe('Firefox, Linux')
})
