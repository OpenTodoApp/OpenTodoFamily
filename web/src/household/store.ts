import { apply, type Action, type By } from './actions'
import type { Household } from './types'

/** Where the screens get the household, and the only way they change it. */
export interface HouseholdStore {
  get: () => Household
  subscribe: (listener: () => void) => () => void
  /** Makes a change. The result takes back that change only; it is missing when there was nothing to change. */
  act: (action: Action, by: By) => (() => void) | undefined
  /** False while what is shown may be old. */
  fresh: () => boolean
  /** The id that a thing made here has now: the server gives it another one. */
  idNow: (id: string) => string
  /** True while changes to lists wait for the network. */
  waits: () => boolean
  /** Hears the code of every change that was shown and then refused. */
  onRefusal: (listener: (code: string) => void) => () => void
}

export function listeners<T extends unknown[]>() {
  const all = new Set<(...args: T) => void>()
  return {
    tell: (...args: T) => {
      for (const listener of all) listener(...args)
    },
    add: (listener: (...args: T) => void) => {
      all.add(listener)
      return () => void all.delete(listener)
    },
  }
}

/** Keeps a household in this browser and nowhere else. `put` stands in for a server that changes it. */
export function browserStore(
  first: Household,
  save: (h: Household) => void,
): HouseholdStore & { put: (h: Household) => void } {
  let household = first
  const changed = listeners()
  const set = (next: Household) => {
    if (next === household) return
    household = next
    save(household)
    changed.tell()
  }
  return {
    get: () => household,
    put: set,
    subscribe: changed.add,
    fresh: () => true,
    waits: () => false,
    idNow: (id) => id,
    onRefusal: () => () => {},
    act: (action, by) => {
      const change = apply(household, action, by)
      if (change.household === household) return undefined
      set(change.household)
      return () => set(change.undo(household))
    },
  }
}
