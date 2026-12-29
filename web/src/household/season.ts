import type { Day, Daypart, Season } from './types'

// The part of the year a chore is for (OpenSpec change chores-of-the-moment). The server has the same rules, in
// internal/household/itsday.go.

/** Whether a day is in it; every day is in none. A season may go over New Year. */
export function inSeason(season: Season | undefined, day: Day): boolean {
  if (!season) return true
  const month = Number(day.slice(5, 7))
  const { from, to } = season
  return from <= to ? from <= month && month <= to : month >= from || month <= to
}

/** The parts of the day, in their order. Any time comes after them. */
export const dayparts = ['morning', 'afternoon', 'evening'] as const

const place = (part?: Daypart) => (part ? dayparts.indexOf(part) : dayparts.length)

export const byDaypart = (a: { daypart?: Daypart }, b: { daypart?: Daypart }) => place(a.daypart) - place(b.daypart)
