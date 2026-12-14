import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useScreenOn } from './useScreenOn'

afterEach(() => {
  vi.useRealTimers()
  Reflect.deleteProperty(navigator, 'wakeLock')
})

it('keeps the screen on until five minutes after the last touch, or on leaving', async () => {
  vi.useFakeTimers()
  let held = 0
  const request = async () => {
    held++
    const lock = { released: false, release: async () => void ((lock.released = true), held--) }
    return lock
  }
  Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
  const wait = (minutes: number) => act(() => vi.advanceTimersByTimeAsync(minutes * 60_000))
  const { unmount } = renderHook(() => useScreenOn())
  await wait(4)
  expect(held).toBe(1)
  dispatchEvent(new Event('pointerdown'))
  await wait(4)
  expect(held).toBe(1)
  await wait(1.1)
  expect(held).toBe(0)
  dispatchEvent(new Event('pointerdown'))
  await wait(0)
  expect(held).toBe(1)
  unmount()
  expect(held).toBe(0)
})

it('does nothing in a browser that cannot', () => {
  expect(() => renderHook(() => useScreenOn()).unmount()).not.toThrow()
})
