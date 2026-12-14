import { useEffect, useState } from 'react'

const key = 'family-screen'

/** Whether this shared screen stays on by day. Kept on the device. */
export function readStaysOn() {
  try {
    return localStorage.getItem(key) !== 'off'
  } catch {
    return true
  }
}

export function chooseStaysOn(on: boolean) {
  try {
    if (on) localStorage.removeItem(key)
    else localStorage.setItem(key, 'off')
  } catch {
    /* it holds until the page is closed */
  }
  dispatchEvent(new CustomEvent(key, { detail: on }))
}

export const byDay = (at: Date) => at.getHours() >= 6 && at.getHours() < 22

/** Keeps a screen on from 6 to 22, unless it was told not to. */
export function useStaysOn(here: boolean) {
  const [wanted, setWanted] = useState(readStaysOn)
  useEffect(() => {
    const heard = (e: Event) => setWanted((e as CustomEvent<boolean>).detail)
    addEventListener(key, heard)
    return () => removeEventListener(key, heard)
  }, [])
  useEffect(() => {
    if (!here || !wanted || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | undefined
    let asking = false
    let over = false
    const look = async () => {
      if (!byDay(new Date())) {
        void lock?.release()
        lock = undefined
        return
      }
      if (asking || (lock && !lock.released) || document.visibilityState !== 'visible') return
      asking = true
      try {
        lock = await navigator.wakeLock.request('screen')
        if (over) void lock.release()
      } catch {
        /* the battery is low, or the browser does not want to */
      }
      asking = false
    }
    const seen = () => void look()
    seen()
    const timer = setInterval(seen, 60_000)
    document.addEventListener('visibilitychange', seen)
    return () => {
      over = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', seen)
      void lock?.release()
    }
  }, [here, wanted])
}
