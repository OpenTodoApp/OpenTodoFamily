import { daysBetween } from './days'
import { follow } from './rooms'
import type { Area, Change, Day, Household } from './types'

/**
 * A room in turns changes hands every Monday. Its people are kept in turn order, turned so that the one at the place of
 * this week is whose week it is: who holds it follows from the date alone, here and on the server, with nothing to
 * remember. The server does the same; see `weekly.go` there.
 */

/** Mondays since the first one of 1970, a Monday. */
export const weekOf = (day: Day) => Math.floor(daysBetween('1970-01-05', day) / 7)

const slot = (people: string[], day: Day) => ((weekOf(day) % people.length) + people.length) % people.length

/** Whose week it is. */
export const thisWeek = (people: string[], day: Day) => people[slot(people, day)]

/** The people turned so that `holder` has this week, in the same order around. */
export function anchored(people: string[], holder: string, day: Day): string[] {
  const n = people.length
  const shift = (((people.indexOf(holder) - slot(people, day)) % n) + n) % n
  return people.map((_, i) => people[(i + shift) % n])
}

/** The people in the order they come, whose week it is first. */
export function fromThisWeek(people: string[], day: Day): string[] {
  const at = slot(people, day)
  return [...people.slice(at), ...people.slice(0, at)]
}

const swap = (h: Household, area: Area): Household => ({
  ...h,
  areas: h.areas.map((a) => (a.id === area.id ? area : a)),
})

const same = (a: string[], b: string[]) => a.length === b.length && a.every((id, i) => id === b[i])

/** Gives an area, with its chores, to these holders; Undo gives it back unless it changed since. */
function holdNow(h: Household, area: Area, next: Area): Change {
  const moved = follow(swap(h, next), area.id, area.holderIds, () => next.holderIds)
  return {
    household: moved.household,
    undo: (now) => {
      const back = moved.undo(now)
      return back.areas.find((a) => a.id === area.id) === next ? swap(back, area) : back
    },
  }
}

/**
 * Puts a room in turns, whose week it is first, or with fewer than two takes it out of turns: whoever holds it keeps
 * it.
 */
export function setWeekly(h: Household, areaId: string, order: string[], today: Day): Change {
  const area = h.areas.find((a) => a.id === areaId)
  const people = [...new Set(order)].filter((id) => h.people.some((p) => p.id === id))
  if (!area) return { household: h, undo: (now) => now }
  if (people.length < 2) {
    if (!area.weekly) return { household: h, undo: (now) => now }
    const { weekly: _, ...rest } = area
    return holdNow(h, area, rest)
  }
  const { passing, ...rest } = area
  const next: Area = {
    ...rest,
    ...(passing && passing.from === people[0] && { passing }),
    weekly: anchored(people, people[0], today),
    holderIds: [people[0]],
  }
  return holdNow(h, area, next)
}

/** On a Monday, gives each room in turns to whose week it is. A room that someone was asked to take waits. */
export function turnWeeks(h: Household, today: Day): Household {
  return h.areas.reduce((now, area) => {
    if (!area.weekly || area.passing) return now
    const holder = thisWeek(area.weekly, today)
    return same(area.holderIds, [holder]) ? now : holdNow(now, area, { ...area, holderIds: [holder] }).household
  }, h)
}

/** Someone joins the turns, at the end of them, or leaves; when they leave on their week, the next one has it. */
export function joinWeekly(area: Area, personId: string, joins: boolean, today: Day): Area {
  const people = area.weekly!
  if (people.includes(personId) === joins) return area
  const order = fromThisWeek(people, today)
  const next = joins ? [...order, personId] : order.filter((id) => id !== personId)
  if (next.length < 2) {
    const { weekly: _, ...rest } = area
    return { ...rest, holderIds: next }
  }
  return { ...area, weekly: anchored(next, next[0], today), holderIds: [next[0]] }
}

/** Someone took the room by hand: the turns go on from them. */
export function tookWeekly(area: Area, from: string, to: string, today: Day): Area {
  const people = area.weekly!.includes(to) ? area.weekly! : area.weekly!.map((id) => (id === from ? to : id))
  return { ...area, weekly: anchored(people, to, today) }
}
