import { describe, expect, test } from 'vitest'
import { samples } from '../demo/samples'
import { changeChore, tick } from './chores'
import { rideAt, rideOf, setRides, type RideInput } from './rides'
import type { CalendarEvent, Household } from './types'

const at = (from: string, to: string): CalendarEvent => ({ id: 'e', calendarId: 'c', title: 'Dentist', from, to })

test('when one goes', () => {
  const visit = at('2026-12-14T15:30', '2026-12-14T16:05')
  expect(rideAt(visit, 'there')).toEqual({ day: '2026-12-14', time: '15:30' })
  expect(rideAt(visit, 'back')).toEqual({ day: '2026-12-14', time: '16:05' })
  // A camp is over on its last day, and a party until midnight on the evening it began.
  expect(rideAt(at('2026-12-14', '2026-12-17'), 'back')).toEqual({ day: '2026-12-16' })
  expect(rideAt(at('2026-12-14', '2026-12-14'), 'back')).toEqual({ day: '2026-12-14' })
  expect(rideAt(at('2026-12-14T20:00', '2026-12-15T00:00'), 'back')).toEqual({ day: '2026-12-14', time: '0:00' })
})

describe('who goes', () => {
  const day = '2026-12-14'
  const home: Household = { ...samples.generations(day, 'en'), chores: [] }
  const ride = (way: RideInput['way'], person: string | null): RideInput => ({ way, title: `${way} Bo`, day, person })
  const set = (h: Household, ...rides: RideInput[]) => setRides(h, 'new', 'e1', rides, undefined, day)

  test('makes a chore for each way, and takes both back', () => {
    const made = set(home, ride('there', 'ari'), ride('back', null))
    expect(made.household.chores).toMatchObject([
      { title: 'there Bo', holderId: 'ari', day },
      { title: 'back Bo', holderId: null, day },
    ])
    expect(made.undo(made.household).chores).toEqual([])
  })

  test('changes the same chore, or removes it', () => {
    const before = set(home, ride('there', 'ari'), ride('back', null)).household
    const after = set(before, ride('there', 'toni'))
    expect(after.household.chores).toEqual([{ ...rideOf(before, 'e1', 'there'), holderId: 'toni' }])
    expect(after.undo(after.household).chores).toHaveLength(2)
    expect(set(before, ride('there', 'ari'), ride('back', null)).household).toBe(before)
  })

  test('stays with the appointment when the chore is changed, and not when it is done', () => {
    const h = set(home, ride('there', 'ari')).household
    const chore = rideOf(h, 'e1', 'there')!
    const named = changeChore(h, chore.id, { title: 'With the bike', day, holderId: 'ari' }).household
    expect(rideOf(named, 'e1', 'there')?.title).toBe('With the bike')
    const done = tick(h, { choreId: chore.id, day, personId: 'ari', now: 0 }).household
    expect(rideOf(done, 'e1', 'there')).toBeUndefined()
  })
})
