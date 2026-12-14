import { useEffect } from 'react'

/** Keeps the screen on while someone is using it: until five minutes after the last touch. */
export function useScreenOn(minutes = 5) {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | undefined
    let timer: ReturnType<typeof setTimeout>
    let over = false
    const off = () => {
      void lock?.release()
      lock = undefined
    }
    const on = async () => {
      clearTimeout(timer)
      timer = setTimeout(off, minutes * 60_000)
      if ((lock && !lock.released) || document.visibilityState !== 'visible') return
      try {
        lock = await navigator.wakeLock.request('screen')
        if (over) off()
      } catch {
        /* the battery is low, or the browser does not want to */
      }
    }
    const seen = () => void on()
    seen()
    addEventListener('pointerdown', seen)
    document.addEventListener('visibilitychange', seen)
    return () => {
      over = true
      clearTimeout(timer)
      off()
      removeEventListener('pointerdown', seen)
      document.removeEventListener('visibilitychange', seen)
    }
  }, [minutes])
}
