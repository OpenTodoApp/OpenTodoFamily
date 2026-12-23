import { describe, expect, it } from 'vitest'
import { samples } from '../demo/samples'
import { addAppointment, changeAppointment, comesAgain, firstOf, isOn, removeAppointment } from './appointments'
import { eventFor, eventsOn } from './calendars'
import { rideAt } from './rides'
import type { Household } from './types'

const today = '2026-12-14'
const weekly = { days: 7, from: 'fixed' as const }
const home: Household = { ...samples.generations(today, 'en'), chores: [], events: [], appointments: [] }
const swim = {
  title: ' Swimming ',
  place: 'Pool',
  day: '2026-12-15',
  time: '17:00',
  repeat: weekly,
  people: ['bo'],
  rides: [
    { way: 'there' as const, title: 'Drop off Bo', person: 'ari' },
    { way: 'back' as const, title: 'Pick up Bo', person: null },
  ],
}
const goers = (h: Household) => h.chores.map((c) => `${c.ride!.way} ${c.day} ${c.holderId}`)

describe('appointments', () => {
  it('come again', () => {
    expect(comesAgain({ day: today, repeat: weekly }, '2026-12-15')).toBe('2026-12-21')
    expect(comesAgain({ day: today, repeat: weekly }, today)).toBe(today)
    expect(comesAgain({ day: '2026-10-19', repeat: weekly }, '2026-10-26')).toBe('2026-10-26')
    expect(comesAgain({ day: today }, '2026-12-29')).toBe(today)
    // As only OpenTodo can say: the one day it said.
    expect(comesAgain({ day: today, repeat: { ...weekly, rule: 'every month' } }, '2026-12-29')).toBe(today)
    const a = { id: 'a', title: 'A', people: [], day: today, repeat: weekly }
    expect(['2026-12-07', today, '2026-12-20', '2026-12-28'].filter((d) => isOn(a, d))).toEqual([today, '2026-12-28'])
    expect(firstOf(a, '2026-12-28', '2026-12-29', weekly)).toBe('2026-12-15')
    expect(firstOf(a, '2026-12-28', '2026-12-29')).toBe('2026-12-29')
  })

  it('are added with who goes, changed, removed, and each is undone', () => {
    const added = addAppointment(home, 'x', swim, today)
    const h = added.household
    expect(eventsOn(h, '2026-12-22').map((e) => [e.event.title, e.from, e.people])).toEqual([
      ['Swimming', '17:00', ['bo']],
    ])
    expect(goers(h)).toEqual(['there 2026-12-15 ari', 'back 2026-12-15 null'])
    expect(rideAt(eventFor(h, h.chores[0])!, 'there').time).toBe('17:00')
    expect(rideAt(eventFor(h, h.chores[1])!, 'back')).toEqual({ day: '2026-12-15' }) // nobody said when it ends
    expect(added.undo(h)).toEqual(home)

    const other = {
      ...swim,
      title: 'Party',
      day: '2026-12-17',
      repeat: undefined,
      rides: [{ ...swim.rides[0], person: 'toni' }],
    }
    const changed = changeAppointment(h, 'y', 'x', other, today)
    expect(goers(changed.household)).toEqual(['there 2026-12-17 toni'])
    expect(changed.household.chores[0].repeat).toBeUndefined()
    const back = changed.undo(changed.household)
    expect(back.appointments).toEqual(h.appointments)
    expect(goers(back).sort()).toEqual(goers(h).sort())

    const removed = removeAppointment(h, 'x')
    expect([removed.household.appointments, removed.household.chores]).toEqual([[], []])
    expect(removed.undo(removed.household)).toEqual(h)
  })

  it('need a name', () => {
    expect(addAppointment(home, 'x', { ...swim, title: ' ' }, today).household).toBe(home)
    expect(changeAppointment(home, 'y', 'gone', swim, today).household).toBe(home)
    expect(removeAppointment(home, 'gone').household).toBe(home)
  })
})
