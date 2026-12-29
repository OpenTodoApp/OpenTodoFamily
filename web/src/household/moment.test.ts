import { describe, expect, it } from 'vitest'
import { samples } from '../demo/samples'
import { apply } from './actions'
import { addChore, changeChore, dayFor, inputOf, tick, tickStep, type ChoreInput } from './chores'
import { onItsDay } from './holidays'
import { inSeason } from './season'
import type { Household } from './types'

const today = '2027-02-03' // a Wednesday
const yesterday = '2027-02-02'
const now = new Date(2027, 1, 3, 10).getTime()
const daily = { days: 1, from: 'fixed' } as const
const home = (): Household => ({
  ...samples.generations(today, 'en'),
  chores: [],
  completions: [],
  holidays: undefined,
})
const add = (input: Partial<ChoreInput>, h = home(), on = today) =>
  addChore(h, input.title ?? 'cat', { title: 'cat', day: today, holderId: 'bo', repeat: daily, ...input }, on).household

describe('a missed day', () => {
  const over = (input: Partial<ChoreInput> = {}) =>
    add({ day: yesterday, missedOver: true, ...input }, home(), yesterday)

  it('waits, unless the chore says that it is over', () => {
    const day = (h: Household) => dayFor(h, 'bo', today).mine[0].day
    expect(day(add({ day: yesterday }, home(), yesterday))).toBe(yesterday)
    expect(day(over())).toBe(today)
  })

  it('keeps the days of the week', () => {
    const friday = { ...over().chores[0], day: '2027-02-05', repeat: { days: 7, from: 'fixed', rule: 'every weekday' } as const } // prettier-ignore
    expect(onItsDay(home(), friday, '2027-02-06').day).toBe('2027-02-08')
    expect(onItsDay(home(), { ...friday, repeat: { days: 7, from: 'fixed' } }, '2027-02-06').day).toBe('2027-02-12')
    expect(onItsDay(home(), { ...friday, repeat: { days: 3, from: 'elastic' } }, '2027-02-06').day).toBe('2027-02-05')
  })

  it('ticked after midnight is the new day, once, and Undo gives it back', () => {
    const done = tick(over(), { choreId: 'cat', day: yesterday, personId: 'bo', now })
    expect(done.household.chores[0].day).toBe('2027-02-04')
    expect(done.household.completions.map((c) => c.day)).toEqual([today])
    expect(done.undo(done.household).chores[0].day).toBe(today)
  })

  it('takes its steps with it', () => {
    let h = over({ steps: ['bowl', 'water'] })
    h = tickStep(h, 'cat', yesterday, 'bowl', true).household
    expect(dayFor(h, 'bo', today).mine[0].steps).toEqual([{ title: 'bowl' }, { title: 'water' }])
    h = tickStep(h, 'cat', today, 'water', true, today).household
    expect(h.chores[0].steps).toEqual([{ title: 'bowl' }, { title: 'water', done: true }])
  })
})

describe('a part of the year', () => {
  it('may go over New Year', () => {
    const months = (from: number, to: number) =>
      Array.from({ length: 12 }, (_, i) => i + 1).filter((m) =>
        inSeason({ from, to }, `2027-${String(m).padStart(2, '0')}-15`),
      )
    expect(months(4, 6)).toEqual([4, 5, 6])
    expect(months(11, 2)).toEqual([1, 2, 11, 12])
    expect(months(7, 7)).toEqual([7])
  })

  it('is waited for', () => {
    expect(add({ season: { from: 4, to: 10 } }).chores[0].day).toBe('2027-04-01')
    expect(add({ season: { from: 11, to: 2 } }).chores[0].day).toBe(today)
    const last = add({ day: '2027-10-30', season: { from: 4, to: 10 }, repeat: { days: 7, from: 'fixed' } })
    const next = tick(last, { choreId: 'cat', day: '2027-10-30', personId: 'bo', now: new Date(2027, 9, 30, 10).getTime() }) // prettier-ignore
    expect(next.household.chores[0].day).toBe('2028-04-01')
  })
})

describe('a part of the day', () => {
  it('puts the morning first and any time last', () => {
    let h = add({ title: 'any' })
    for (const daypart of ['evening', 'morning', 'afternoon'] as const) h = add({ title: daypart, daypart }, h)
    expect(dayFor(h, 'bo', today).mine.map((c) => c.id)).toEqual(['morning', 'afternoon', 'evening', 'any'])
  })
})

describe('a chore that needs no yes', () => {
  it('counts at once, beside one that waits', () => {
    const stars = { week: {}, month: {}, total: {}, waitFor: ['bo'] }
    let h: Household = { ...add({ title: 'teeth', noYes: true }), stars }
    h = add({ title: 'bed' }, h)
    for (const chore of ['teeth', 'bed'])
      h = apply(h, { type: 'tick', id: chore, chore, day: today, person: 'bo' }, { me: 'ari', now, shared: true }).household // prettier-ignore
    expect(h.stars!.total).toEqual({ bo: 1 })
    expect(h.stars!.waiting!.map((w) => w.title)).toEqual(['bed'])
  })
})

it('a change that does not say keeps all of it, and the old input takes away what was given', () => {
  const plain = add({})
  const said = { missedOver: true, season: { from: 1, to: 6 }, daypart: 'morning', noYes: true } as const
  const change = (h: Household, more: Partial<ChoreInput>) =>
    changeChore(h, 'cat', { title: 'cat', day: today, holderId: 'bo', repeat: daily, ...more }, today).household
  const given = change(plain, said)
  expect(change(given, { title: 'Feed the cat' }).chores[0]).toMatchObject(said)
  expect(change(given, inputOf(plain.chores[0])).chores[0]).toEqual({
    ...change(plain, {}).chores[0],
  })
})
