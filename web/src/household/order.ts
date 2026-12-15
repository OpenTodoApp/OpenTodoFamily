import type { Person } from './types'

/**
 * The people in the order of the shared screen: the home's, or else those without an account
 * first, then the others, each by name. Without saying so, that puts children first in most homes.
 */
export function inSharedOrder(people: Person[]): Person[] {
  const placed = people.some((p) => p.place)
  return people.toSorted((a, b) =>
    placed
      ? (a.place ?? Infinity) - (b.place ?? Infinity) || a.name.localeCompare(b.name)
      : Number(a.account) - Number(b.account) || a.name.localeCompare(b.name),
  )
}
