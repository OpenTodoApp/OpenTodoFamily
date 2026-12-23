import type { Action, By } from '../household/actions'
import type { Household } from '../household/types'
import type { Me } from './api'

/** A change to a list, or a ticked chore, that waits for the network. */
export interface KeptAction {
  action: Action
  by: By
}
/** An undo waits only behind a change that the server may have heard of. */
export type Kept = KeptAction | { undo: string }

/** What this device keeps of a home, for opening it without a network. */
export interface Copy {
  me: Me
  /** Missing once the sign-in has ended: only what waits is left, for the same person. */
  household?: Household
  waiting: Kept[]
}

const key = 'family-home'
/** Goes up when a household looks different. The actions in `waiting` only ever grow, as the server takes old ones too. */
const version = 10

/** Storage may be full, forbidden or hold something old; the app then works while it stays open. */
export function readCopy(): Copy | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!saved?.version || !saved.me?.id || !Array.isArray(saved.waiting)) return undefined
    // After an update the home is read again, and what waited is still sent.
    return saved.version === version ? saved : { me: saved.me, waiting: saved.waiting }
  } catch {
    return undefined
  }
}

export function writeCopy(copy: Copy) {
  try {
    localStorage.setItem(key, JSON.stringify({ version, ...copy }))
  } catch {
    dropCopy() // half of it would be worse than none
  }
}

export function dropCopy() {
  try {
    localStorage.removeItem(key)
  } catch {
    /* then there is nothing to remove either */
  }
}
