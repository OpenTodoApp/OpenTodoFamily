import { describe, expect, it } from 'vitest'
import { samples } from '../demo/samples'
import { apply } from './actions'
import { addDays } from './days'
import { flip, goesOn, homeOn, inHome, movesOn, putOn, rhythmOf, rhythms, setHomes, setStay } from './homes'
import type { Stay } from './types'

const monday = '2026-12-21'
const line = (stay: Stay, from = monday, days = 14) =>
  Array.from({ length: days }, (_, i) => homeOn(stay, addDays(from, i)) ?? '-').join('')
const weeks: Stay = { from: monday, first: 'a', runs: [7, 7] }

describe('two homes', () => {
  it('come round again, also before the first day', () => {
    expect(line(weeks)).toBe('aaaaaaabbbbbbb')
    expect(line(weeks, addDays(monday, -14))).toBe('aaaaaaabbbbbbb')
    expect(line(weeks, addDays(monday, -1), 2)).toBe('ba')
    expect(line({ ...weeks, runs: [...rhythms.days223] })).toBe('aabbaaabbaabbb')
    expect(line({ ...weeks, runs: [...rhythms.days5522] })).toBe('aaaaabbbbbaabb')
    expect(line({ ...weeks, runs: [...rhythms.weekends] })).toBe('aaaaaaaaaaaabb')
    expect(line({ home: 'b' }, monday, 3)).toBe('bbb')
    expect(homeOn(undefined, monday)).toBeUndefined()
  })

  it('know a rhythm by its days', () => {
    expect(rhythmOf(weeks)).toBe('week')
    expect(rhythmOf({ ...weeks, runs: [3, 4] })).toBeUndefined()
    expect(rhythmOf({})).toBeUndefined()
  })

  it('a tap puts a day in the other home, and back', () => {
    const wednesday = addDays(monday, 2)
    const one = flip(flip(weeks, wednesday), addDays(monday, 3))
    expect(one.changes).toEqual([{ from: wednesday, to: addDays(monday, 3), home: 'b' }])
    expect(line(one, monday, 7)).toBe('aabbaaa')
    expect(flip(flip(one, wednesday), addDays(monday, 3))).toEqual(weeks)
  })

  it('without a rhythm a day is in one, the other, or neither', () => {
    const a = flip({}, monday)
    expect(line(a, monday, 2)).toBe('a-')
    expect(line(flip(a, monday), monday, 2)).toBe('b-')
    expect(flip(flip(a, monday), monday)).toEqual({})
  })

  it('a change that the rhythm says anyway is none', () => {
    expect(putOn(weeks, monday, 'a')).toEqual(weeks)
    const split = putOn(
      { ...weeks, changes: [{ from: monday, to: addDays(monday, 4), home: 'b' }] },
      addDays(monday, 2),
      'a',
    )
    expect(split.changes).toHaveLength(2)
  })

  it('say who goes where, and until when', () => {
    const h = { ...samples.flatmates(monday, 'en'), homes: { a: 'Hill', b: 'River' } }
    const sam = setStay(setStay(h, 'sam', weeks).household, 'ari', { home: 'a' }).household
    expect(inHome(sam, 'a', monday).map((p) => p.id)).toEqual(['ari', 'sam'])
    expect(movesOn(sam, addDays(monday, 7)).map((m) => [m.to, m.people.map((p) => p.id)])).toEqual([['b', ['sam']]])
    expect(movesOn(sam, addDays(monday, 3))).toEqual([])
    expect(goesOn(weeks, monday)).toBe(addDays(monday, 7))
    expect(goesOn({ home: 'a' }, monday)).toBeUndefined()
  })

  it('go away and come back with one Undo', () => {
    const by = { me: 'ari', now: Date.now() }
    const h = samples.flatmates(monday, 'en')
    expect(setStay(h, 'sam', weeks).household).toBe(h)
    expect(setHomes(h, { a: 'Hill', b: ' ' }).household).toBe(h)
    const on = apply(h, { id: '1', type: 'setHomes', homes: { a: 'Hill', b: 'River' } }, by).household
    const stay = apply(on, { id: '2', type: 'setStay', person: 'sam', stay: weeks }, by)
    expect(stay.household.people.find((p) => p.id === 'sam')?.stay).toEqual(weeks)
    expect(stay.undo(stay.household).people.find((p) => p.id === 'sam')?.stay).toBeUndefined()
    const off = apply(stay.household, { id: '3', type: 'setHomes', homes: null }, by)
    expect(off.household.homes).toBeUndefined()
    expect(off.household.people.some((p) => p.stay)).toBe(false)
    expect(off.undo(off.household).homes).toEqual({ a: 'Hill', b: 'River' })
    expect(off.undo(off.household).people.find((p) => p.id === 'sam')?.stay).toEqual(weeks)
  })
})
