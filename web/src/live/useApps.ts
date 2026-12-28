import { useEffect, useState } from 'react'
import { call, type FamilyApp } from './api'

/** The other apps of whoever this device belongs to, asked for again when they come back to it. When nobody answers,
 * those already there stay. */
export function useApps(personId?: string) {
  const [got, setGot] = useState<{ of: string; apps: FamilyApp[] }>()
  useEffect(() => {
    if (!personId) return
    let gone = false
    const ask = () => {
      if (document.visibilityState !== 'visible') return
      call<{ apps: FamilyApp[] }>('GET', '/apps').then(
        ({ apps }) => gone || setGot({ of: personId, apps }),
        () => {},
      )
    }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', ask)
    }
  }, [personId])
  return got && got.of === personId ? got.apps : undefined
}
