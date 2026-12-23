import { describe, expect, it } from 'vitest'
import { samples } from '../demo/samples'
import { addAppointment, changeAppointment, removeAppointment, type AppointmentInput } from './appointments'
import { bagOf, moveOf, stayOf, type BagInput } from './bags'
import { tickStep } from './chores'
import { pictureOf } from './pictures'
import { rideAt, setRides } from './rides'
import type { Household } from './types'

const today = '2026-12-14'
const none: Household = { ...samples.generations(today, 'en'), chores: [], appointments: [] }
const bag = (...things: string[]): BagInput => ({ title: 'Bag for Swimming', person: 'bo', things })
const swim: AppointmentInput = { title: 'Swimming', place: '', day: '2026-12-16', time: '17:00', repeat: { days: 7, from: 'fixed' }, people: ['bo'], rides: [], bag: bag('Towel', '', 'Goggles') } // prettier-ignore
const packed = (h: Household) =>
  h.chores.map((c) => `${c.day} ${c.holderId} ${c.steps?.map((s) => s.title + (s.done ? '✓' : ''))}`)

describe('what to bring', () => {
  it('is ready the day before, or today', () => {
    const { household, undo } = addAppointment(none, 'x', swim, today)
    expect(packed(household)).toEqual(['2026-12-15 bo Towel,Goggles'])
    expect(undo(household)).toEqual(none)
    expect(packed(addAppointment(none, 'x', { ...swim, day: today }, today).household)[0]).toMatch(today)
    const chore = household.chores[0]
    expect(pictureOf(chore)).toBe('backpack')
    expect(rideAt({ id: 'e', calendarId: '', title: '', from: '2026-12-16T17:00', to: '2026-12-16T18:00' }, 'bag')).toEqual({ day: '2026-12-16' }) // prettier-ignore
  })

  it('goes along with the appointment, keeps what was packed, and stays when nothing is said of it', () => {
    let h = addAppointment(none, 'x', swim, today).household
    h = tickStep(h, bagOf(h, 'x')!.id, '2026-12-15', 'Towel', true).household
    const to = (input: AppointmentInput) => changeAppointment(h, 'y', 'x', input, today)
    expect(packed(to({ ...swim, bag: undefined }).household)).toEqual(packed(h))
    expect(packed(to({ ...swim, day: '2026-12-18', bag: bag('Cap', 'Towel') }).household)).toEqual([
      '2026-12-17 bo Cap,Towel✓',
    ])
    const without = to({ ...swim, bag: bag(' ') })
    expect(without.household.chores).toEqual([])
    expect(packed(without.undo(without.household))).toEqual(packed(h))
    expect(removeAppointment(h, 'x').household.chores).toEqual([])
  })

  it('is for one of another calendar too', () => {
    const { id } = none.events.find((e) => e.title === 'Swimming')!
    const { household } = setRides(none, 'x', id, [], bag('Towel'), today)
    expect(packed(household)).toEqual([`${today} bo Towel`])
  })

  it('is for the other home, by the rhythm of whoever goes', () => {
    const event = stayOf('bo')
    const live = (stay: Household['people'][number]['stay']): Household => ({
      ...none,
      homes: { a: 'Hill', b: 'River' },
      people: none.people.map((p) => (p.id === 'bo' ? { ...p, stay } : p)),
    })
    const h = live({ from: today, first: 'a', runs: [2, 2, 3, 2, 2, 3] })
    expect(moveOf(h, event, '2026-12-15')).toEqual({ day: '2026-12-16', repeat: { days: 2, from: 'fixed' } })
    expect(moveOf(h, event, '2026-12-17')).toEqual({ day: '2026-12-18', repeat: { days: 3, from: 'fixed' } })
    expect(packed(setRides(h, 'x', event, [], bag('Teddy'), '2026-12-15').household)).toEqual(['2026-12-15 bo Teddy'])
    expect(moveOf(live({ home: 'a' }), event, today)).toBeUndefined()
    expect(setRides(live({ home: 'a' }), 'x', event, [], bag('Teddy'), today).household.chores).toEqual([])
  })
})
