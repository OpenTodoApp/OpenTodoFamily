import { describe, expect, it } from 'vitest'
import { samples } from '../demo/samples'
import { addChore, tick } from './chores'
import { dayAfter, everyMonths, monthsOf, onWeekdays, outOfHolidays, setHolidays, weekdaysOf } from './holidays'
import type { Household } from './types'

// 2026-12-21 is a Monday.
const today = '2026-12-21'
const now = new Date(2026, 11, 21, 10).getTime()
const away = [{ from: '2026-12-23', to: '2027-01-06' }]
const school = onWeekdays([1, 2, 3, 4, 5])
const home = (): Household => ({ ...samples.generations(today, 'en'), chores: [] })
const pack = (h: Household, day = today, notInHolidays = true) =>
  addChore(h, 'pack', { title: 'Pack', day, holderId: 'bo', repeat: school, notInHolidays }, today).household
const dayOf = (h: Household) => h.chores[0].day

describe('chores on certain days', () => {
  it('are written in the words of OpenTodo, and read back', () => {
    expect(school.rule).toBe('every weekday')
    expect(onWeekdays([4, 1]).rule).toBe('every monday, thursday')
    expect(onWeekdays([0, 6]).rule).toBe('every saturday, sunday')
    expect(onWeekdays([0, 1, 2, 3, 4, 5, 6])).toEqual({ days: 1, from: 'fixed' })
    expect(weekdaysOf(onWeekdays([4, 1]))).toEqual([1, 4])
    expect(weekdaysOf({ days: 30, from: 'fixed', rule: 'every month' })).toBeUndefined()
  })

  it('go from Friday to Monday', () => {
    const h = pack(home(), '2026-12-18')
    const done = tick(h, {
      choreId: 'pack',
      day: '2026-12-18',
      personId: 'bo',
      now: new Date(2026, 11, 18, 9).getTime(),
    })
    expect(dayOf(done.household)).toBe('2026-12-21')
  })
})

describe('school holidays', () => {
  it('are skipped by a chore that is left out then, and by no other', () => {
    const h = { ...home(), holidays: away }
    expect(dayOf(pack(h, '2026-12-24'))).toBe('2027-01-07')
    expect(dayOf(pack(h, '2026-12-24', false))).toBe('2026-12-24')
    let x = pack(h, '2026-12-22')
    x = tick(x, { choreId: 'pack', day: '2026-12-22', personId: 'bo', now: now + 86_400_000 }).household
    expect(dayOf(x)).toBe('2027-01-07')
  })

  it('written later move it, taken away bring it back, and Undo does the same', () => {
    const h = pack(home(), '2026-12-23')
    const set = setHolidays(h, away, today)
    expect(dayOf(set.household)).toBe('2027-01-07')
    expect(dayOf(set.undo(set.household))).toBe('2026-12-23')
    expect(dayOf(setHolidays(set.household, [], today).household)).toBe('2026-12-23')
  })

  it('that nothing gets out of do not run forever', () => {
    const h = { ...home(), holidays: [{ from: '2026-01-01', to: '2099-01-01' }] }
    const chore = { ...pack(home()).chores[0] }
    expect(outOfHolidays(h, chore, today).day > today).toBe(true)
  })
})

describe('chores every few months', () => {
  it('are written in the words of OpenTodo, and read back', () => {
    expect([1, 3].map((n) => everyMonths(n).rule)).toEqual(['every month', 'every 3 months'])
    expect([1, 3].map((n) => monthsOf(everyMonths(n)))).toEqual([1, 3])
    for (const rule of ['every 0 months', 'every 2 months after completion', 'every 2 months on the last friday'])
      expect(monthsOf({ days: 7, from: 'fixed', rule })).toBeUndefined()
  })

  it('stay on their date, or on the last day of a shorter month', () => {
    expect(dayAfter(everyMonths(3), '2027-01-14')).toBe('2027-04-14')
    expect(dayAfter(everyMonths(3), '2026-11-30')).toBe('2027-02-28')
    expect(dayAfter(everyMonths(14), '2026-12-31')).toBe('2028-02-29')
  })
})
