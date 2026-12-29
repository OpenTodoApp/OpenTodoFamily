import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Household } from '../household/types'
import { choreDays, has, inboxId, inBackground, intentOf, lendWakeLock, type Shell } from './shell'

const app = (capabilities: Shell['capabilities']) =>
  ({ bridge: 1, platform: 'android', app: '0.6.0', capabilities, keepScreenOn: vi.fn() }) as unknown as Shell

afterEach(() => {
  delete window.familyShell
  history.replaceState(null, '', '/')
})

describe('the app around the page', () => {
  it('is there only with its bridge', () => {
    expect(has('notify')).toBe(false)
    window.familyShell = { ...app(['notify']), bridge: 2 } as unknown as Shell
    expect(has('notify')).toBe(false)
    window.familyShell = app(['notify'])
    expect(has('notify')).toBe(true)
    expect(has('screen')).toBe(false)
  })

  it('runs hidden only when the app says so', () => {
    history.replaceState(null, '', '/?shell-run=1')
    expect(inBackground()).toBe(false) // a link cannot make the page believe it is hidden
    window.familyShell = app(['background'])
    expect(inBackground()).toBe(true)
  })

  it('keeps one inbox per device', () => {
    const kept = new Map<string, string>()
    const storage = {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => void kept.set(k, v),
    } as unknown as Storage
    const first = inboxId(storage)
    expect(first).toMatch(/^inbox:[A-Za-z0-9_-]{24}$/)
    expect(inboxId(storage)).toBe(first)
  })

  it('keeps the screen on while a lock is held', async () => {
    const shell = app(['screen'])
    lendWakeLock(shell)
    const one = await navigator.wakeLock.request('screen')
    const two = await navigator.wakeLock.request('screen')
    await one.release()
    await one.release()
    expect(shell.keepScreenOn).toHaveBeenCalledTimes(1)
    await two.release()
    expect(vi.mocked(shell.keepScreenOn).mock.calls).toEqual([[true], [false]])
    expect(two.released).toBe(true)
    delete (navigator as { wakeLock?: unknown }).wakeLock
  })
})

describe('the daily one', () => {
  const chore = (id: string, day: string, holderId: string | null, more = {}) => ({
    id,
    title: id,
    day,
    holderId,
    ...more,
  })
  const home = (chores: unknown[]) => ({ chores }) as unknown as Household

  it('is for today and tomorrow, when a chore of the person is open then', () => {
    expect(choreDays(home([chore('a', '2026-12-17', 'ari')]), 'ari', '2026-12-17')).toEqual([
      '2026-12-17',
      '2026-12-18',
    ])
    expect(choreDays(home([chore('a', '2026-12-18', 'ari')]), 'ari', '2026-12-17')).toEqual(['2026-12-18'])
    expect(choreDays(home([chore('a', '2026-12-10', 'ari')]), 'ari', '2026-12-17')).toHaveLength(2) // from before
  })

  it('is not for what is someone else’s, anyone’s or finished', () => {
    const chores = [
      chore('a', '2026-12-17', 'sam'),
      chore('b', '2026-12-17', null),
      chore('c', '2026-12-17', 'ari', { finished: true }),
      chore('d', '2026-12-17', 'ari', { standIn: { personId: 'sam' } }),
    ]
    expect(choreDays(home(chores), 'ari', '2026-12-17')).toEqual([])
    expect(choreDays(home([chore('e', '2026-12-17', 'sam', { standIn: { personId: 'ari' } })]), 'ari', '2026-12-17')).toHaveLength(2) // prettier-ignore
  })
})

describe('what the app says the person did', () => {
  it('is taken only in its own shapes', () => {
    expect(intentOf({ kind: 'tick', id: 'a', on: true })).toEqual({ kind: 'tick', id: 'a', on: true })
    expect(intentOf({ kind: 'add', line: 'milk' })).toEqual({ kind: 'add', line: 'milk' })
    expect(intentOf({ kind: 'take', id: 'c1' })).toEqual({ kind: 'take', id: 'c1' })
    expect(intentOf({ kind: 'claim', id: 's1', person: 'x' })).toEqual({ kind: 'claim', id: 's1' })
    expect(intentOf({ kind: 'claim' })).toBeUndefined()
    expect(intentOf({ kind: 'chore', id: '' })).toBeUndefined()
    expect(intentOf({ kind: 'undo', extra: 1 })).toEqual({ kind: 'undo' })
    expect(intentOf({ kind: 'tick', id: 'a', on: 'yes' })).toBeUndefined()
    expect(intentOf({ kind: 'add', line: '' })).toBeUndefined()
    expect(intentOf({ kind: 'eval' })).toBeUndefined()
    expect(intentOf('undo')).toBeUndefined()
  })
})
