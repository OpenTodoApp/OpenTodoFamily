import type { Change, Household } from './types'

/** Where the screens get the household, and the only way they change it. */
export interface HouseholdStore {
  get: () => Household
  subscribe: (listener: () => void) => () => void
  /** Applies an action. The result takes back that action only. */
  act: (action: (h: Household) => Change) => () => void
}

/** Keeps a household in this browser and nowhere else. */
export function browserStore(first: Household, save: (h: Household) => void): HouseholdStore {
  let household = first
  const listeners = new Set<() => void>()
  const set = (next: Household) => {
    if (next === household) return
    household = next
    save(household)
    for (const listener of listeners) listener()
  }
  return {
    get: () => household,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    act: (action) => {
      const change = action(household)
      set(change.household)
      return () => set(change.undo(household))
    },
  }
}
