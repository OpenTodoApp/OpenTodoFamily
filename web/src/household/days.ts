import type { Day } from './types'

const toUTC = (day: Day) => {
  const [y, m, d] = day.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

export const addDays = (day: Day, count: number): Day =>
  new Date(toUTC(day) + count * 86_400_000).toISOString().slice(0, 10)

/** The same date a month later, or more, or the last day of a shorter month. */
export function addMonth(day: Day, count = 1): Day {
  const [y, m, d] = day.split('-').map(Number)
  const last = new Date(Date.UTC(y, m + count, 0)).getUTCDate()
  return new Date(Date.UTC(y, m - 1 + count, Math.min(d, last))).toISOString().slice(0, 10)
}

/** The Monday of a day's week. */
export const mondayOf = (day: Day): Day => addDays(day, -((new Date(toUTC(day)).getUTCDay() + 6) % 7))

/** Whole days from `a` to `b`, negative when `b` is earlier. */
export const daysBetween = (a: Day, b: Day) => Math.round((toUTC(b) - toUTC(a)) / 86_400_000)

/** The calendar day a moment falls on where the person is. */
export const dayOf = (now: Date): Day =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
