import { useCallback, useRef, type MouseEvent } from 'react'

/**
 * A ticked row leaves the list and the next one slides under the finger. This drops the
 * second half of a double tap so that it does not land on that next row.
 */
export function useOneTap() {
  const last = useRef({ at: -Infinity, x: 0, y: 0 })
  return useCallback((e: MouseEvent) => {
    if (e.detail === 0) return true // the keyboard
    const { at, x, y } = last.current
    if (e.timeStamp - at < 500 && Math.hypot(e.clientX - x, e.clientY - y) < 30) return false
    last.current = { at: e.timeStamp, x: e.clientX, y: e.clientY }
    return true
  }, [])
}
