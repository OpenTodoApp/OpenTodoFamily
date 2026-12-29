import { addDays, addMonth, dayOf } from './days'
import { countFor, inHolidays, isOne, nextOf, numberOf } from './schooldays'
import { inSeason } from './season'
import type { Away, Change, Chore, Day, Household, Repeat, SchoolDays } from './types'

// When school is closed, and the days of the week a chore is for (OpenSpec change school-days). The server has the same
// rules, in internal/household/holidays.go.

const names = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

const weekdayOf = (day: Day) => new Date(day).getUTCDay()

/** The days of the week a repeat names, 0 for Sunday, or nothing when it says something else. */
export function weekdaysOf(repeat?: Repeat): number[] | undefined {
  const said = repeat?.rule?.toLowerCase().match(/^every (.+)$/)?.[1]
  if (!said) return undefined
  if (said === 'weekday') return [1, 2, 3, 4, 5]
  const days = said.split(',').map((d) => names.indexOf(d.trim()))
  return days.includes(-1) ? undefined : days
}

/** A repeat on some days of the week, in OpenTodo's words. All seven are every day. */
export function onWeekdays(days: number[]): Repeat {
  if (days.length === 7) return { days: 1, from: 'fixed' }
  const order = days.toSorted((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
  const said = order.join() === '1,2,3,4,5' ? 'weekday' : order.map((d) => names[d]).join(', ')
  return { days: 7, from: 'fixed', rule: `every ${said}` }
}

/** How many months a repeat of whole months has between its days: 3 for "every 3 months". */
export const monthsOf = (repeat?: Repeat): number | undefined => {
  const said = repeat?.rule?.toLowerCase().match(/^every (?:([1-9]\d*) )?months?$/)
  return said ? Number(said[1] ?? 1) : undefined
}

/** A repeat of so many months, by the calendar, in OpenTodo's words. */
export const everyMonths = (n: number): Repeat => ({
  days: n * 30,
  from: 'fixed',
  rule: n === 1 ? 'every month' : `every ${n} months`,
})

const falls = (repeat: Repeat, day: Day) => weekdaysOf(repeat)?.includes(weekdayOf(day)) ?? true

/** The first day of a repeat from a day on, that day included. */
export function firstOf(repeat: Repeat, day: Day): Day {
  while (!falls(repeat, day)) day = addDays(day, 1)
  return day
}

/** The one after a day of it. */
export function dayAfter({ days, rule, from }: Repeat, day: Day): Day {
  const repeat = { days, rule, from }
  if (weekdaysOf(repeat)) return firstOf(repeat, addDays(day, 1))
  const months = monthsOf(repeat)
  return months ? addMonth(day, months) : addDays(day, days)
}

type Closed = (day: Day) => boolean

/** The first day of a chore from `from` on that is not closed, as in the holidays; `day` is one of its days. */
function outOf(repeat: Repeat, closed: Closed, day: Day, from: Day): Day {
  const steps = !repeat.rule && repeat.from === 'fixed'
  if (!steps && day < from) day = from
  for (let i = 0; i < 10_000 && (day < from || closed(day) || !falls(repeat, day)); i++)
    day = addDays(day, steps ? repeat.days : 1)
  return day
}

/** Whether the next day of a repeat follows from the calendar alone, so that a missed one can be over. */
export const goesByDays = (repeat?: Repeat) => repeat?.from === 'fixed' && (!repeat.rule || !!weekdaysOf(repeat))

/**
 * The chore as it is, or on the first of its days from today on when it is closed today, in the holidays or outside its
 * part of the year, or when a day nobody did is over.
 */
export function onItsDay(h: Household, chore: Chore, today: Day): Chore {
  const { repeat, day, season, schoolDays, steps } = chore
  if (!repeat || chore.finished) return chore
  const from = day > today ? day : today
  const count = countFor(h.schoolDays, schoolDays)
  const missed = day < today && !!chore.missedOver && goesByDays(repeat)
  const closed: Closed = (d) =>
    ((!!count || !!chore.notInHolidays) && inHolidays(h.holidays, d)) || !inSeason(season, d)
  const holidays = h.holidays ?? []
  const next = count
    ? missed || closed(from) || !isOne(count, holidays, schoolDays!, day)
      ? nextOf(count, holidays, schoolDays!, from, season)
      : day
    : missed || closed(from)
      ? outOf(repeat, closed, day, from)
      : day
  if (next === day) return chore
  // A new day begins with the first of the steps.
  return { ...chore, day: next, ...(missed && steps && { steps: steps.map(({ title }) => ({ title })) }) }
}

/** Where a chore goes back to when the holidays it waited for change. */
function backFrom(h: Household, chore: Chore, next: Away[], today: Day): Chore {
  const { repeat, doneAt } = chore
  if (chore.finished || !chore.notInHolidays || !repeat) return chore
  if (!weekdaysOf(repeat) && (repeat.rule || repeat.from !== 'fixed')) return chore
  const from = doneAt && dayOf(new Date(doneAt)) === today ? addDays(today, 1) : today
  const step = repeat.rule ? 1 : repeat.days
  const closed =
    (all?: Away[]): Closed =>
    (d) =>
      inHolidays(all, d) || !inSeason(chore.season, d)
  let first = from
  if (!repeat.rule) for (first = chore.day; addDays(first, -step) >= from;) first = addDays(first, -step)
  // The first of its days that the holidays took: one before them was not its turn any more.
  while (first < chore.day && outOf(repeat, closed(h.holidays), first, first) !== chore.day)
    first = addDays(first, step)
  const day = outOf(repeat, closed(next), first, first)
  return day < chore.day ? { ...chore, day } : chore
}

/** Where a chore that stood on its next day of the school goes once the count or the holidays change. */
function afterChange(h: Household, chore: Chore, next: Household, today: Day): Chore {
  const { schoolDays: days = [], doneAt, day } = chore
  const [was, now] = [countFor(h.schoolDays, days), countFor(next.schoolDays, days)]
  if (chore.finished || day < today || !now) return chore
  const from = doneAt && dayOf(new Date(doneAt)) === today ? addDays(today, 1) : today
  if (was && nextOf(was, h.holidays ?? [], days, from, chore.season) !== day) return chore
  return { ...chore, day: nextOf(now, next.holidays ?? [], days, from, chore.season) }
}

/** The home with other holidays or another count, and every chore on its day. */
function withSchool(h: Household, school: Pick<Household, 'holidays' | 'schoolDays'>, today: Day): Change {
  const next = { ...h, ...school }
  const chores = h.chores.map((c) =>
    onItsDay(
      next,
      countFor(next.schoolDays, c.schoolDays)
        ? afterChange(h, c, next, today)
        : backFrom(h, c, next.holidays ?? [], today),
      today,
    ),
  )
  return {
    household: { ...next, chores },
    undo: (now) => ({
      ...now,
      holidays: h.holidays,
      schoolDays: h.schoolDays,
      chores: now.chores.map((c) => (chores.includes(c) ? h.chores[chores.indexOf(c)] : c)),
    }),
  }
}

/** Writes when school is closed. A count goes on from today, so that holidays which change move only what follows. */
export function setHolidays(h: Household, all: Away[], today: Day): Change {
  const holidays = all.toSorted((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to))
  const count = h.schoolDays
  const schoolDays = count && { ...count, from: today, day: numberOf(count, h.holidays ?? [], today) }
  return withSchool({ ...h, schoolDays }, { holidays, schoolDays }, today)
}

/** Says how many days the school counts and which one today is, or the next school day; 0 when it goes by the week. */
export function setSchoolDays(h: Household, count: number, day: number, today: Day): Change {
  const schoolDays: SchoolDays | undefined = count ? { count, from: today, day } : undefined
  return withSchool(h, { holidays: h.holidays, schoolDays }, today)
}
