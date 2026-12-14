import { addDays, daysBetween } from './days'
import type { Change, Day, HomeDate, Household } from './types'

/** What a person says about a date. A birthday is of someone in the home, or of anyone called `name`. */
export interface DateInput {
  name: string
  day: Day
  yearly: boolean
  birthday: boolean
  person: string | null
}

const inYear = (day: Day, year: number): Day => {
  const there = `${String(year).padStart(4, '0')}${day.slice(4)}`
  // 29 February is the 28th where there is none.
  return day.endsWith('02-29') && addDays(there, 0) !== there ? `${there.slice(0, 5)}02-28` : there
}

/** When a date comes, from a day on. The server does the same; see `nextTime` there. */
export function nextTime({ day, yearly }: Pick<HomeDate, 'day' | 'yearly'>, from: Day): Day {
  if (!yearly || day >= from) return day
  const year = Number(from.slice(0, 4))
  const next = inYear(day, year)
  return next < from ? inYear(day, year + 1) : next
}

export interface Coming {
  date: HomeDate
  on: Day
  /** Days that are left. */
  left: number
  /** How many years it will be, or 0. */
  years: number
}

/** The dates that are not over, the nearest first. */
export function coming(h: Household, today: Day): Coming[] {
  return h.dates
    .map((date) => {
      const on = nextTime(date, today)
      return { date, on, left: daysBetween(today, on), years: Number(on.slice(0, 4)) - Number(date.day.slice(0, 4)) }
    })
    .filter((c) => c.left >= 0)
    .sort((a, b) => a.left - b.left || a.date.name.localeCompare(b.date.name))
}

function made(h: Household, id: string, input: DateInput): HomeDate | undefined {
  const person = input.birthday ? h.people.find((p) => p.id === input.person) : undefined
  const name = person?.name ?? input.name.trim().replace(/\s+/g, ' ')
  if (!name || !input.day || (input.birthday && input.person && !person)) return undefined
  const { day, birthday } = input
  return { id, name, day, birthday, yearly: birthday || input.yearly, personId: person?.id ?? null }
}

export function addDate(h: Household, id: string, input: DateInput): Change {
  const date = made(h, id, input)
  if (!date) return { household: h, undo: (now) => now }
  return {
    household: { ...h, dates: [...h.dates, date] },
    undo: (now) => ({ ...now, dates: now.dates.filter((d) => d.id !== id) }),
  }
}

export function changeDate(h: Household, id: string, input: DateInput): Change {
  const before = h.dates.find((d) => d.id === id)
  const date = before && made(h, id, input)
  if (!date) return { household: h, undo: (now) => now }
  const put = (x: Household, d: HomeDate) => ({ ...x, dates: x.dates.map((o) => (o.id === id ? d : o)) })
  return { household: put(h, date), undo: (now) => put(now, before) }
}

export function removeDate(h: Household, id: string): Change {
  const before = h.dates.find((d) => d.id === id)
  if (!before) return { household: h, undo: (now) => now }
  return {
    household: { ...h, dates: h.dates.filter((d) => d !== before) },
    undo: (now) => ({ ...now, dates: [...now.dates, before] }),
  }
}
