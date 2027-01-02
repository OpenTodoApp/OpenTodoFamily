import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { call, Refused } from './api'

const reload = vi.fn()
const answers = (answer: object) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => answer),
  )
/** A redirect, as a browser shows one that was not followed. */
const redirect = { type: 'opaqueredirect', ok: false, status: 0, json: async () => Promise.reject(new Error()) }

beforeEach(() => {
  sessionStorage.clear()
  reload.mockClear()
  vi.stubGlobal('location', { reload })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('opens the page again when a sign-in in front of the server sends a call elsewhere', async () => {
  answers(redirect)
  await expect(call('GET', '/status')).rejects.toEqual(new Refused('offline'))
  expect(reload).toHaveBeenCalledOnce()
})

it('opens the page again when a 401 is not the server’s own', async () => {
  answers(new Response('<h1>Sign in</h1>', { status: 401 }))
  await expect(call('POST', '/actions', {})).rejects.toEqual(new Refused('offline'))
  expect(reload).toHaveBeenCalledOnce()
})

it('leaves the server’s own 401 to the app', async () => {
  answers(Response.json({ error: { code: 'signed_out' } }, { status: 401 }))
  await expect(call('GET', '/household')).rejects.toEqual(new Refused('signed_out', 401))
  expect(reload).not.toHaveBeenCalled()
})

it('opens the page again once a minute at most', async () => {
  vi.useFakeTimers()
  answers(redirect)
  const ask = () => call('GET', '/status').catch(() => {})
  await ask()
  await ask()
  expect(reload).toHaveBeenCalledOnce()
  vi.advanceTimersByTime(61_000)
  await ask()
  expect(reload).toHaveBeenCalledTimes(2)
})

it('stays in the app on a phone, which opens no other address', async () => {
  vi.stubGlobal('familyShell', { bridge: 1 })
  answers(redirect)
  await expect(call('GET', '/status')).rejects.toEqual(new Refused('offline'))
  expect(reload).not.toHaveBeenCalled()
})
