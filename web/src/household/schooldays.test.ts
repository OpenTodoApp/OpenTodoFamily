import { describe, expect, it } from 'vitest'
import { samples } from '../demo/samples'
import { addChore, changeChore, tick } from './chores'
import { onWeekdays, setHolidays, setSchoolDays } from './holidays'
import { nextOf, numberOf, onItsDay } from './schooldays'
import type { Household } from './types'

// The same days as in the server's schooldays_test.go. Thursday 4 February 2027 is Day 4 of 5; Friday is a day off, twice.
const count = { count: 5, from: '2027-02-04', day: 4 }
const off = [
  { from: '2027-02-05', to: '2027-02-05' },
  { from: '2027-02-05', to: '2027-02-06' },
  { from: '2027-02-15', to: '2027-02-19' },
]

describe('the days of a school that counts them', () => {
  it('follow from one that is known', () => {
    const number = (day: string) => numberOf(count, off, day)
    expect(['2027-01-28', '2027-01-29', '2027-02-03', '2027-02-04'].map(number)).toEqual([4, 5, 3, 4])
    expect(['2027-02-05', '2027-02-08', '2027-02-09', '2027-02-12', '2027-02-22'].map(number)).toEqual([5, 5, 1, 4, 5])
  })

  it('come again after weekends and days off', () => {
    expect(nextOf(count, off, [5], '2027-02-05')).toBe('2027-02-08')
    expect(nextOf(count, off, [5], '2027-02-09')).toBe('2027-02-22')
    expect(onItsDay(count, off, [3], '2027-02-03', '2027-02-04')).toBe('2027-02-03')
    expect(onItsDay(count, off, [4], '2027-02-12', '2027-02-15')).toBe('2027-02-26')
  })
})

describe('a chore on one of them', () => {
  const today = '2027-02-01' // a Monday
  const now = new Date(2027, 1, 1, 10).getTime()
  const home = (): Household => ({ ...samples.generations(today, 'en'), chores: [], holidays: undefined })
  const library = (h: Household) =>
    addChore(
      h,
      'library',
      { title: 'Library', day: today, holderId: 'bo', repeat: onWeekdays([1, 2, 3, 4, 5]), schoolDays: [3] },
      today,
    ).household
  const dayOf = (h: Household) => h.chores[0].day
  const counted = () => library(setSchoolDays(home(), 5, 1, today).household)

  it('is on the next one, and done it comes back on the one after', () => {
    const h = counted()
    expect(dayOf(h)).toBe('2027-02-03')
    const done = tick(h, { choreId: 'library', day: '2027-02-03', personId: 'bo', now: now + 2 * 864e5 })
    expect(dayOf(done.household)).toBe('2027-02-10')
    expect(dayOf(done.undo(done.household))).toBe('2027-02-03')
  })

  it('moves with a day off, and back when that is taken away', () => {
    const h = counted()
    const set = setHolidays(h, [{ from: '2027-02-02', to: '2027-02-02' }], today)
    expect(dayOf(set.household)).toBe('2027-02-04')
    expect(dayOf(set.undo(set.household))).toBe('2027-02-03')
    expect(dayOf(setHolidays(set.household, [], today).household)).toBe('2027-02-03')
  })

  it('keeps its number when today turns out to be a day off', () => {
    const { schoolDays, holidays } = setHolidays(counted(), [{ from: today, to: today }], today).household
    expect(numberOf(schoolDays!, holidays!, '2027-02-02')).toBe(1)
  })

  it('moves when the count is put right, and is on every weekday without one', () => {
    const h = counted()
    const right = setSchoolDays(h, 5, 3, today)
    expect(dayOf(right.household)).toBe(today)
    expect(dayOf(right.undo(right.household))).toBe('2027-02-03')
    expect(dayOf(library(home()))).toBe(today)
    // Written before the count: found again.
    expect(dayOf(setSchoolDays(library(home()), 5, 1, today).household)).toBe('2027-02-03')
  })

  it('keeps its numbers when a change does not say', () => {
    const h = counted()
    const input = { title: 'Books', day: '2027-02-03', holderId: 'bo', repeat: h.chores[0].repeat }
    expect(changeChore(h, 'library', input, today).household.chores[0].schoolDays).toEqual([3])
    expect(
      changeChore(h, 'library', { ...input, schoolDays: [] }, today).household.chores[0].schoolDays,
    ).toBeUndefined()
  })
})
