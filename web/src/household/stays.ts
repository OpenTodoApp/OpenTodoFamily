import { daysBetween } from './days'
import type { Chore, Day, Household, Stay, Which } from './types'

export const otherHome = (which: Which): Which => (which === 'a' ? 'b' : 'a')

/** Where the rhythm puts someone on a day. */
export function byRhythm({ from, first, runs }: Stay, day: Day): Which | undefined {
  if (!from || !first || !runs?.length) return undefined
  const all = runs.reduce((sum, n) => sum + n, 0)
  let left = ((daysBetween(from, day) % all) + all) % all
  let home = first
  for (const run of runs) {
    if (left < run) return home
    left -= run
    home = otherHome(home)
  }
  return home
}

/** The home someone is in on a day, or none when nobody said. */
export function homeOn(stay: Stay | undefined, day: Day): Which | undefined {
  if (!stay) return undefined
  if (stay.home) return stay.home
  return stay.changes?.findLast((c) => c.from <= day && day <= c.to)?.home ?? byRhythm(stay, day)
}

/** Whether they go from one to the other at all. */
export const moves = (stay?: Stay) => !!stay && !stay.home

/** The home a chore is in, by its room; none is both. */
export const homeOf = (h: Household, chore: Chore) => h.areas.find((a) => a.id === chore.areaId)?.home

/** Whether a chore is for whoever looks at this device on a day: not one of the home where they are not. */
export function isHere(h: Household, personId: string, day: Day) {
  const at = h.here === 'both' ? undefined : (h.here ?? homeOn(h.people.find((p) => p.id === personId)?.stay, day))
  return (chore: Chore) => !at || (homeOf(h, chore) ?? at) === at
}
