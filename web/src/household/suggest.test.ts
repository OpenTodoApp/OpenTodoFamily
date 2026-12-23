import { describe, expect, it } from 'vitest'
import { giveBack, take } from './chores'
import { askedOf, askedToday } from './suggest'
import type { Chore, Completion, Household, Person } from './types'

const today = '2026-12-14'
const at = (hour: number, minute = 0) => new Date(2026, 11, 14, hour, minute).getTime()
const day = 24 * 3_600_000
const person = (id: string, over: Partial<Person> = {}): Person => ({
  id,
  name: id[0].toUpperCase() + id.slice(1),
  icon: 'cat',
  hue: 'orange',
  account: true,
  ...over,
})
const chore = (id: string, over: Partial<Chore> = {}): Chore => ({ id, title: id, holderId: null, day: today, ...over })
/** So many chores done by a person in the last days. */
const did = (personId: string, n: number): Completion[] =>
  Array.from({ length: n }, (_, i) => ({ choreId: 'x', title: 'x', day: today, personId, at: at(9) - (i + 1) * day }))
const home = (over: Partial<Household> = {}): Household =>
  ({
    people: [person('ari'), person('sam'), person('noor')],
    chores: [chore('bins')],
    areas: [],
    completions: [...did('sam', 3), ...did('ari', 11), ...did('noor', 7)],
    ...over,
  }) as Household

describe('a free chore is suggested to one person', () => {
  it('to whoever did fewest, from midday', () => {
    expect(askedToday(home(), today, at(12, 30)).get('bins')).toBe('sam')
    expect(askedOf(home(), 'sam', today, at(12, 30)).map((c) => c.id)).toEqual(['bins'])
    expect(askedOf(home(), 'ari', today, at(12, 30))).toEqual([])
  })

  it('not before midday', () => {
    expect(askedToday(home(), today, at(11, 59)).size).toBe(0)
  })

  it('one each when there are several, the first to the one who did fewest', () => {
    const h = home({ chores: [chore('a'), chore('b'), chore('c')] })
    expect(Object.fromEntries(askedToday(h, today, at(13)))).toEqual({ a: 'sam', b: 'noor', c: 'ari' })
  })

  it('taking one does not move the others', () => {
    const h = home({ chores: [chore('a'), chore('b'), chore('c')] })
    const taken = take(h, 'a', 'sam').household
    expect(Object.fromEntries(askedToday(taken, today, at(13)))).toEqual({ b: 'noor', c: 'ari' })
  })

  it('never to someone away, without an account, or for a chore that is someone’s', () => {
    const h = home({
      people: [person('ari'), person('sam', { away: { from: today, to: today } }), person('bo', { account: false })],
      chores: [chore('bins'), chore('plants', { holderId: 'ari' })],
      completions: did('bo', 0),
    })
    expect(Object.fromEntries(askedToday(h, today, at(13)))).toEqual({ bins: 'ari' })
  })

  it('the server’s counts, when it sends them, and not the last days it sends', () => {
    const h = home({ load: { lately: { sam: 9, ari: 2, noor: 5 } } })
    expect(askedToday(h, today, at(13)).get('bins')).toBe('ari')
  })

  it('equal counts go by the order of the kitchen tablet', () => {
    const h = home({ people: [person('ari', { place: 2 }), person('sam', { place: 1 })], completions: [] })
    expect(askedToday(h, today, at(13)).get('bins')).toBe('sam')
  })

  it('only the fourteen days before today count, not today', () => {
    const old = { ...did('ari', 1)[0], at: at(9) - 15 * day }
    const h = home({ people: [person('ari'), person('sam')], completions: [old, ...did('sam', 1)] })
    expect(askedToday(h, today, at(13)).get('bins')).toBe('ari')
    const doneToday = { ...did('ari', 1)[0], at: at(10) }
    expect(askedToday({ ...h, completions: [...h.completions, doneToday, doneToday] }, today, at(13)).get('bins')).toBe(
      'ari',
    )
  })
})

describe('given back is not suggested back', () => {
  it('goes to someone else, also when the giver did fewest', () => {
    const h = home({ chores: [chore('washing', { holderId: 'sam', turns: ['sam', 'ari'] })] })
    const given = giveBack(h, 'washing', 'sam').household
    expect(askedToday(given, today, at(13)).get('washing')).toBe('noor')
  })

  it('a chore given to another because its holder is away is the app’s choice, not a giving back', () => {
    const h = home({ chores: [chore('washing', { holderId: 'sam', standIn: { personId: null, away: true } })] })
    expect(askedToday(h, today, at(13)).get('washing')).toBe('sam')
  })

  it('nobody, when only the giver could be asked', () => {
    const h = home({ people: [person('sam')], chores: [chore('washing', { holderId: 'sam' })] })
    expect(askedToday(giveBack(h, 'washing', 'sam').household, today, at(13)).size).toBe(0)
  })
})
