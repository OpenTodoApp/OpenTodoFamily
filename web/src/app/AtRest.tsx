import { lazy, Suspense, useEffect, useState } from 'react'
import { useStaysOn } from './staysOn'

const Rest = lazy(() => import('./Rest'))

const large = () => matchMedia('(min-width: 37.5rem)')
const restNow = 'family-rest'
/** Said once the tablet is at rest: nobody is in front of it. */
export const rested = 'family-rested'
export const showAtRest = () => dispatchEvent(new Event(restNow))

/** Waits for three minutes without a touch, then shows the home from afar. Only where the home shares a tablet. */
export function AtRest() {
  const [resting, setResting] = useState(false)
  const [tablet, setTablet] = useState(() => large().matches)
  useEffect(() => {
    const media = large()
    const look = () => setTablet(media.matches)
    media.addEventListener('change', look)
    return () => media.removeEventListener('change', look)
  }, [])
  useStaysOn(tablet)
  useEffect(() => {
    if (resting) dispatchEvent(new Event(rested))
  }, [resting])
  useEffect(() => {
    if (!tablet || resting) return
    let timer: ReturnType<typeof setTimeout>
    const rest = () => setResting(true)
    const touched = () => {
      clearTimeout(timer)
      timer = setTimeout(rest, 3 * 60_000)
    }
    const events = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'wheel']
    touched()
    for (const e of events) addEventListener(e, touched, { capture: true, passive: true })
    addEventListener(restNow, rest)
    return () => {
      clearTimeout(timer)
      for (const e of events) removeEventListener(e, touched, { capture: true })
      removeEventListener(restNow, rest)
    }
  }, [tablet, resting])
  return (
    tablet &&
    resting && (
      <Suspense>
        <Rest onWake={() => setResting(false)} />
      </Suspense>
    )
  )
}
