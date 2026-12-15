import { describe, expect, it } from 'vitest'
import { answerArea, hold, passArea } from './areas'
import { addDays } from './days'
import type { Chore, Household, Person } from './types'
import { anchored, fromThisWeek, setWeekly, thisWeek, turnWeeks, weekOf } from './weekly'

const monday = '2026-12-14'
const person = (id: string): Person => ({ id, name: id, icon: 'cat', hue: 'orange', account: true })
const chore = (id: string, over: Partial<Chore> = {}): Chore => ({
  id,
  title: id,
  holderId: 'ari',
  day: monday,
  areaId: 'kitchen',
  repeat: { days: 1, from: 'fixed' },
  ...over,
})
const home = (over: Partial<Household> = {}): Household =>
  ({
    people: [person('ari'), person('sam'), person('noor')],
    areas: [{ id: 'kitchen', name: 'Kitchen', holderIds: ['ari'] }],
    chores: [chore('dishes'), chore('bins', { holderId: 'noor' })],
    ...over,
  }) as Household
const kitchen = (h: Household) => h.areas[0]
const holderOf = (h: Household, id: string) => h.chores.find((c) => c.id === id)?.holderId

describe('the week', () => {
  it('turns on Monday', () => {
    expect(weekOf('2026-12-14')).toBe(weekOf('2026-12-20'))
    expect(weekOf('2026-12-21')).toBe(weekOf('2026-12-14') + 1)
    expect(weekOf('1970-01-05')).toBe(0)
    expect(weekOf('1970-01-04')).toBe(-1)
    // The same as the server, for the same day: see weekly_test.go.
    expect(weekOf('2026-12-14')).toBe(2971)
  })

  it('anchored, whose week it is is the one asked, and the order around stays', () => {
    const people = anchored(['ari', 'sam', 'noor'], 'sam', monday)
    expect(thisWeek(people, monday)).toBe('sam')
    expect(fromThisWeek(people, monday)).toEqual(['sam', 'noor', 'ari'])
    expect(thisWeek(people, addDays(monday, 7))).toBe('noor')
    expect(thisWeek(people, addDays(monday, 14))).toBe('ari')
    expect(thisWeek(people, addDays(monday, -7))).toBe('ari')
  })
})

describe('a room in turns', () => {
  it('is whose week it is first, with the chores that went with it', () => {
    const h = setWeekly(home(), 'kitchen', ['sam', 'noor', 'ari'], monday).household
    expect(kitchen(h).holderIds).toEqual(['sam'])
    expect(fromThisWeek(kitchen(h).weekly!, monday)).toEqual(['sam', 'noor', 'ari'])
    expect(holderOf(h, 'dishes')).toBe('sam')
    expect(holderOf(h, 'bins')).toBe('noor') // not the room's: stays
  })

  it('changes hands on Monday, and not before', () => {
    const h = setWeekly(home(), 'kitchen', ['ari', 'sam', 'noor'], monday).household
    expect(turnWeeks(h, addDays(monday, 6))).toBe(h)
    const next = turnWeeks(h, addDays(monday, 7))
    expect(kitchen(next).holderIds).toEqual(['sam'])
    expect(holderOf(next, 'dishes')).toBe('sam')
    expect(kitchen(turnWeeks(next, addDays(monday, 14))).holderIds).toEqual(['noor'])
  })

  it('passed by hand, the turns go on from who took it', () => {
    const h = setWeekly(home(), 'kitchen', ['ari', 'sam', 'noor'], monday).household
    const week2 = turnWeeks(h, addDays(monday, 7)) // Sam's
    const wednesday = addDays(monday, 9)
    const asked = passArea(week2, 'kitchen', 'sam', 'noor').household
    expect(turnWeeks(asked, wednesday)).toBe(asked) // waits for the answer
    const taken = answerArea(asked, 'kitchen', 'noor', true, wednesday).household
    expect(kitchen(taken).holderIds).toEqual(['noor'])
    expect(turnWeeks(taken, wednesday)).toBe(taken)
    expect(kitchen(turnWeeks(taken, addDays(monday, 14))).holderIds).toEqual(['ari'])
  })

  it('someone joins at the end, and leaving on their week gives it to the next', () => {
    const h = setWeekly(home(), 'kitchen', ['ari', 'sam'], monday).household
    const joined = hold(h, 'kitchen', 'noor', true, monday).household
    expect(fromThisWeek(kitchen(joined).weekly!, monday)).toEqual(['ari', 'sam', 'noor'])
    expect(kitchen(joined).holderIds).toEqual(['ari'])
    const left = hold(joined, 'kitchen', 'ari', false, monday).household
    expect(fromThisWeek(kitchen(left).weekly!, monday)).toEqual(['sam', 'noor'])
    expect(kitchen(left).holderIds).toEqual(['sam'])
    expect(holderOf(left, 'dishes')).toBe('sam')
  })

  it('with one left, it is no longer in turns, and that one keeps it', () => {
    const h = setWeekly(home(), 'kitchen', ['ari', 'sam'], monday).household
    const left = hold(h, 'kitchen', 'ari', false, monday).household
    expect(kitchen(left).weekly).toBeUndefined()
    expect(kitchen(left).holderIds).toEqual(['sam'])
  })

  it('taken out of turns, whoever has it keeps it; Undo puts the turns back', () => {
    const h = setWeekly(home(), 'kitchen', ['sam', 'ari'], monday).household
    const off = setWeekly(h, 'kitchen', [], monday)
    expect(kitchen(off.household).weekly).toBeUndefined()
    expect(kitchen(off.household).holderIds).toEqual(['sam'])
    expect(off.undo(off.household)).toEqual(h)
  })

  it('from several holders in turns by chore, to one a week', () => {
    const h = home({
      areas: [{ id: 'kitchen', name: 'Kitchen', holderIds: ['ari', 'sam'] }],
      chores: [chore('dishes', { turns: ['ari', 'sam'], holderId: 'sam' })],
    })
    const weekly = setWeekly(h, 'kitchen', ['ari', 'sam'], monday)
    expect(holderOf(weekly.household, 'dishes')).toBe('ari')
    expect(weekly.household.chores[0].turns).toBeUndefined()
    expect(weekly.undo(weekly.household)).toEqual(h)
  })
})
