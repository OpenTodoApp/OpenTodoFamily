import { addDays } from './days'
import type { Away, Day, SchoolDays } from './types'

// A school that counts Day 1 to Day 5 instead of going by the week (OpenSpec change school-day-rotation). The server has
// the same rules, in internal/household/schooldays.go.

/** Days since a Monday long ago. */
const dayNumber = (day: Day) => Date.parse(day) / 864e5 + 3

/** How many days from Monday to Friday came before one. */
const weekdaysBefore = (n: number) => Math.floor(n / 7) * 5 + Math.min(n % 7, 5)

/** How many school days came before one. The holidays are in their order. */
function schoolBefore(holidays: Away[], day: Day): number {
  const n = dayNumber(day)
  let [total, seen] = [weekdaysBefore(n), 0]
  for (const a of holidays) {
    const from = Math.max(dayNumber(a.from), seen)
    const to = Math.min(dayNumber(a.to) + 1, n)
    if (from >= to) continue
    total -= weekdaysBefore(to) - weekdaysBefore(from)
    seen = to
  }
  return total
}

export const inHolidays = (all: Away[] = [], day: Day) => all.some((a) => a.from <= day && day <= a.to)

export const isSchoolDay = (holidays: Away[], day: Day) => dayNumber(day) % 7 < 5 && !inHolidays(holidays, day)

/** Which day of the school one is; of a day without school, which the next one is. */
export const numberOf = ({ count, from, day }: SchoolDays, holidays: Away[], on: Day) =>
  ((((day - 1 + schoolBefore(holidays, on) - schoolBefore(holidays, from)) % count) + count) % count) + 1

const isOne = (s: SchoolDays, holidays: Away[], days: number[], day: Day) =>
  isSchoolDay(holidays, day) && days.includes(numberOf(s, holidays, day))

/** The first school day from one on with one of these numbers. */
export function nextOf(s: SchoolDays, holidays: Away[], days: number[], from: Day): Day {
  for (let i = 0; i < 10_000 && !isOne(s, holidays, days, from); i++) from = addDays(from, 1)
  return from
}

/** The count, when a chore goes by it: it may be shorter than when the chore's numbers were chosen. */
export const countFor = (s: SchoolDays | undefined, days?: number[]) =>
  s && days?.some((n) => n <= s.count) ? s : undefined

/** The day of a chore that goes by them: its own when that is one of them, also when it is overdue, and else the next. */
export function onItsDay(s: SchoolDays, holidays: Away[], days: number[], day: Day, today: Day): Day {
  const on = day > today ? day : today
  return isOne(s, holidays, days, day) && !inHolidays(holidays, on) ? day : nextOf(s, holidays, days, on)
}
