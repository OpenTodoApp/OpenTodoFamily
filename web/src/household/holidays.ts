import { addDays, addMonth, dayOf } from './days'
import type { Away, Change, Chore, Day, Household, Repeat } from './types'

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

const inHolidays = (all: Away[] = [], day: Day) => all.some((a) => a.from <= day && day <= a.to)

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
  return rule === 'every month' ? addMonth(day) : addDays(day, days)
}

/** The first day of a chore from `from` on that is in no holiday; `day` is one of its days. */
function outOf(repeat: Repeat, all: Away[] | undefined, day: Day, from: Day): Day {
  const steps = !repeat.rule && repeat.from === 'fixed'
  if (!steps && day < from) day = from
  for (let i = 0; i < 10_000 && (day < from || inHolidays(all, day) || !falls(repeat, day)); i++)
    day = addDays(day, steps ? repeat.days : 1)
  return day
}

/** The chore as it is, or on its first day after the holidays when its day falls in them. */
export function outOfHolidays(h: Household, chore: Chore, today: Day): Chore {
  const on = chore.day > today ? chore.day : today
  if (!chore.notInHolidays || !chore.repeat || !inHolidays(h.holidays, on)) return chore
  return { ...chore, day: outOf(chore.repeat, h.holidays, chore.day, on) }
}

/** Where a chore goes back to when the holidays it waited for change. */
function backFrom(h: Household, chore: Chore, next: Away[], today: Day): Chore {
  const { repeat, doneAt } = chore
  if (chore.finished || !chore.notInHolidays || !repeat) return chore
  if (!weekdaysOf(repeat) && (repeat.rule || repeat.from !== 'fixed')) return chore
  const from = doneAt && dayOf(new Date(doneAt)) === today ? addDays(today, 1) : today
  const step = repeat.rule ? 1 : repeat.days
  let first = from
  if (!repeat.rule) for (first = chore.day; addDays(first, -step) >= from;) first = addDays(first, -step)
  // The first of its days that the holidays took: one before them was not its turn any more.
  while (first < chore.day && outOf(repeat, h.holidays, first, first) !== chore.day) first = addDays(first, step)
  const day = outOf(repeat, next, first, first)
  return day < chore.day ? { ...chore, day } : chore
}

/** Writes when school is closed. */
export function setHolidays(h: Household, all: Away[], today: Day): Change {
  const holidays = all.toSorted((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to))
  const next = { ...h, holidays }
  const chores = h.chores.map((c) => outOfHolidays(next, backFrom(h, c, holidays, today), today))
  return {
    household: { ...next, chores },
    undo: (now) => ({
      ...now,
      holidays: h.holidays,
      chores: now.chores.map((c) => (chores.includes(c) ? h.chores[chores.indexOf(c)] : c)),
    }),
  }
}
