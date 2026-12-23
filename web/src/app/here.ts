import type { Which } from '../household/types'

const key = 'family-here'

/** Which of the two homes this shared screen is in. Kept on the device; without a choice it shows both. */
export function readHere(): Which | 'both' {
  try {
    const kept = localStorage.getItem(key)
    return kept === 'a' || kept === 'b' ? kept : 'both'
  } catch {
    return 'both'
  }
}

export function chooseHere(here: Which | 'both') {
  try {
    localStorage.setItem(key, here)
  } catch {
    /* it goes on showing both */
  }
  dispatchEvent(new Event(key))
}

export const onHere = (heard: () => void) => {
  addEventListener(key, heard)
  return () => removeEventListener(key, heard)
}
