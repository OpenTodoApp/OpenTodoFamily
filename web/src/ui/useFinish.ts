import { useState } from 'react'

/** The check is seen for a moment before a chore goes; at once for who wants no motion, or when a question comes first. */
export function useFinish(go: () => void, asks = false, wait = 300): [done: boolean, finish: () => void] {
  const [done, setDone] = useState(false)
  return [
    done,
    () => {
      if (done) return
      if (asks || matchMedia('(prefers-reduced-motion: reduce)').matches) return go()
      setDone(true)
      setTimeout(() => {
        go()
        setDone(false) // a chore that stays, as when the server refuses
      }, wait)
    },
  ]
}
