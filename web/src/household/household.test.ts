import { describe, expect, it } from 'vitest'
import { addArea, answerArea, passArea, takeBackArea, toggleHolding } from './areas'
import { addChore, dayFor, giveBack, take, tick, whose } from './chores'
import { addDays, daysBetween } from './days'
import { addShopping, moveAisle, moveItem, parseLine, shoppingView, tapItem } from './shopping'
import type { Chore, Household } from './types'

const today = '2026-12-14'
const chore = (over: Partial<Chore> = {}): Chore => ({
  id: 'dishes',
  title: 'Dishes',
  holderId: null,
  day: today,
  repeat: { days: 1, from: 'fixed' },
  ...over,
})
const home = (over: Partial<Household> = {}): Household => ({
  id: 'h',
  name: 'Home',
  people: [
    { id: 'ari', name: 'Ari', icon: 'cat', hue: 'orange' },
    { id: 'sam', name: 'Sam', icon: 'leaf', hue: 'green' },
  ],
  chores: [chore()],
  completions: [],
  areas: [],
  shopping: [],
  aisleMemory: {},
  aisles: ['produce', 'dairy', 'bakery', 'pantry', 'other'].map((id) => ({ id, name: id })),
  ...over,
})
const tickDishes = (h: Household, personId: string | null = 'ari', day = today) =>
  tick(h, { choreId: 'dishes', day, personId, today })
let n = 0
const id = () => `i${++n}`
const names = (h: Household) => h.shopping.map((i) => i.name)

describe('days', () => {
  it('crosses months, years and clock changes', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
  })
})

describe('taking and giving back', () => {
  it('moves a chore to the person, and Undo moves it back', () => {
    const c = take(home(), 'dishes', 'ari')
    expect(dayFor(c.household, 'ari', today).mine).toHaveLength(1)
    expect(dayFor(c.undo(c.household), 'ari', today).anyones).toHaveLength(1)
  })
  it('takes once, and never from someone who was first', () => {
    const h = take(home(), 'dishes', 'ari').household
    expect(take(h, 'dishes', 'ari').household).toBe(h)
    expect(take(h, 'dishes', 'sam').household).toBe(h)
  })
  it('takes one day: the next is anyone’s again', () => {
    const h = tickDishes(take(home(), 'dishes', 'ari').household).household
    expect(whose(h.chores[0])).toBeNull()
    expect(h.chores[0].day).toBe('2026-12-15')
  })
  it('gives back one day: the next is the holder’s again', () => {
    const h = giveBack(home({ chores: [chore({ holderId: 'ari' })] }), 'dishes', 'ari').household
    expect(dayFor(h, 'sam', today).anyones).toHaveLength(1)
    expect(whose(tickDishes(h, 'sam').household.chores[0])).toBe('ari')
  })
  it('lets a person give back only what is theirs', () => {
    const h = home({ chores: [chore({ holderId: 'ari' })] })
    expect(giveBack(h, 'dishes', 'sam').household).toBe(h)
  })
})

describe('ticking', () => {
  it('counts a double tap once', () => {
    const once = tickDishes(home()).household
    const twice = tickDishes(once).household
    expect(twice).toBe(once)
    expect(twice.completions).toHaveLength(1)
  })
  it('counts an elastic chore once, from the day it was done', () => {
    const late = chore({ day: '2026-12-10', repeat: { days: 14, from: 'elastic' } })
    const once = tickDishes(home({ chores: [late] }), 'ari', '2026-12-10').household
    expect(once.chores[0].day).toBe('2026-12-28')
    expect(tickDishes(once, 'ari', '2026-12-10').household).toBe(once)
  })
  it('does not bring back old days of a chore left for a week', () => {
    const h = tickDishes(home({ chores: [chore({ day: '2026-12-07' })] }), 'ari', '2026-12-07').household
    expect(h.chores[0].day).toBe('2026-12-15')
  })
  it('keeps the weekday of a weekly chore', () => {
    const weekly = chore({ day: '2026-12-11', repeat: { days: 7, from: 'fixed' } })
    expect(tickDishes(home({ chores: [weekly] }), 'ari', '2026-12-11').household.chores[0].day).toBe('2026-12-18')
  })
  it('undoes to the same person, place and day', () => {
    const before = take(home({ chores: [chore({ id: 'a' }), chore(), chore({ id: 'z' })] }), 'dishes', 'sam').household
    const c = tickDishes(before, 'sam')
    expect(c.undo(c.household)).toEqual(before)
  })
  it('undoes nothing once someone has changed the chore', () => {
    const c = tickDishes(home())
    const later = take(c.household, 'dishes', 'sam').household
    expect(c.undo(later)).toBe(later)
  })
  it('finishes a chore that does not repeat', () => {
    const h = tickDishes(home({ chores: [chore({ repeat: undefined })] })).household
    const day = dayFor(h, 'ari', today)
    expect([day.mine.length, day.anyones.length, day.done.length]).toEqual([0, 0, 1])
  })
})

describe('adding a chore', () => {
  it('needs only a title', () => {
    const h = addChore(home({ chores: [] }), 'glass', { title: ' Take out the glass ', day: today }).household
    expect(h.chores[0]).toMatchObject({ title: 'Take out the glass', holderId: null, day: today })
    expect(addChore(h, 'x', { title: '  ', day: today }).household).toBe(h)
  })
  it('starts as the only holder’s of its area, unless told otherwise', () => {
    const area = (holderIds: string[]) => home({ chores: [], areas: [{ id: 'laundry', name: 'Laundry', holderIds }] })
    const holder = (h: Household, holderId?: null) =>
      addChore(h, 'c', { title: 'Iron', day: today, areaId: 'laundry', holderId }).household.chores[0].holderId
    expect(holder(area(['sam']))).toBe('sam')
    expect(holder(area(['sam']), null)).toBeNull()
    expect(holder(area(['sam', 'ari']))).toBeNull()
    expect(holder(area([]))).toBeNull()
  })
})

describe('areas', () => {
  const kitchen = () =>
    home({
      areas: [{ id: 'kitchen', name: 'Kitchen', holderIds: ['ari'] }],
      chores: [chore({ areaId: 'kitchen', holderId: 'ari' }), chore({ id: 'bins', holderId: 'ari' })],
    })
  it('moves nothing until the other person accepts', () => {
    const h = passArea(kitchen(), 'kitchen', 'ari', 'sam').household
    expect(h.areas[0].holderIds).toEqual(['ari'])
    expect(h.chores).toEqual(kitchen().chores)
  })
  it('moves the area and its chores on yes, and Undo asks again', () => {
    const asked = passArea(kitchen(), 'kitchen', 'ari', 'sam').household
    const c = answerArea(asked, 'kitchen', 'sam', true)
    expect(c.household.areas[0]).toEqual({ id: 'kitchen', name: 'Kitchen', holderIds: ['sam'] })
    expect(c.household.chores.map((x) => x.holderId)).toEqual(['sam', 'ari'])
    expect(c.undo(c.household)).toEqual(asked)
  })
  it('moves nothing on "not now" or when taken back', () => {
    const asked = passArea(kitchen(), 'kitchen', 'ari', 'sam').household
    expect(answerArea(asked, 'kitchen', 'sam', false).household).toEqual(kitchen())
    expect(takeBackArea(asked, 'kitchen', 'ari').household).toEqual(kitchen())
  })
  it('lets only the person asked answer, and only a holder ask', () => {
    const asked = passArea(kitchen(), 'kitchen', 'ari', 'sam').household
    expect(answerArea(asked, 'kitchen', 'ari', true).household).toBe(asked)
    const h = kitchen()
    expect(passArea(h, 'kitchen', 'sam', 'ari').household).toBe(h)
  })
  it('can be held by several people or no one', () => {
    let h = addArea(home(), 'pets', 'Pets').household
    h = toggleHolding(h, 'pets', 'ari').household
    h = toggleHolding(h, 'pets', 'sam').household
    expect(h.areas[0].holderIds).toEqual(['ari', 'sam'])
    expect(toggleHolding(h, 'pets', 'ari').household.areas[0].holderIds).toEqual(['sam'])
  })
})

describe('shopping', () => {
  it.each([
    ['latte, 6 uova e pane', [{ name: 'latte' }, { quantity: '6', name: 'uova' }, { name: 'pane' }]],
    ['sale e pepe', [{ name: 'sale e pepe' }]],
    ['milk, eggs, and bread', [{ name: 'milk' }, { name: 'eggs' }, { name: 'bread' }]],
    [
      '1,5 l di latte, 500 g farina',
      [
        { quantity: '1,5 l', name: 'latte' },
        { quantity: '500 g', name: 'farina' },
      ],
    ],
    ['pane\nvino', [{ name: 'pane' }, { name: 'vino' }]],
    [' , ,', []],
  ])('reads %j', (line, entries) => expect(parseLine(line)).toEqual(entries))

  it('never writes the same thing twice', () => {
    const h = addShopping(home(), 'latte', id).household
    const again = addShopping(h, ' LATTE ', id)
    expect(again.household).toBe(h)
    expect(again.itemIds).toEqual([h.shopping[0].id])
    expect(names(addShopping(home(), 'caffè, caffe', id).household)).toEqual(['caffè'])
  })
  it('brings back what was bought, in its aisle, without the old quantity', () => {
    let h = addShopping(home(), '3 tahina', id).household
    h = moveItem(h, h.shopping[0].id, 'pantry').household
    h = tapItem(h, h.shopping[0].id, 5000).household
    const c = addShopping(h, 'tahina', id)
    expect(c.household.shopping).toEqual([
      { id: h.shopping[0].id, name: 'tahina', quantity: undefined, aisleId: 'pantry' },
    ])
    expect(c.undo(c.household)).toEqual(h)
  })
  it('remembers an aisle for an item that is added anew', () => {
    let h = addShopping(home(), 'tahina', id).household
    expect(h.shopping[0].aisleId).toBe('other')
    h = { ...moveItem(h, h.shopping[0].id, 'pantry').household, shopping: [] }
    expect(addShopping(h, 'Tahina', id).household.shopping[0].aisleId).toBe('pantry')
  })
  it('takes back a whole line, but not what was ticked since', () => {
    const c = addShopping(home(), 'latte, pane', id)
    const h = tapItem(c.household, c.household.shopping[0].id, 1).household
    expect(names(c.undo(h))).toEqual(['latte'])
  })
  it('counts a double tap once, and a later tap puts the item back', () => {
    const h = addShopping(home(), 'latte', id).household
    const row = h.shopping[0].id
    const once = tapItem(h, row, 10_000).household
    expect(tapItem(once, row, 10_300).household).toBe(once)
    expect(tapItem(once, row, 12_000).household).toEqual(h)
  })
  it('follows the order of the store', () => {
    let h = addShopping(home(), 'pane, mele, latte', id).household
    const order = () => shoppingView(h).aisles.map((g) => g.aisle.id)
    expect(order()).toEqual(['produce', 'dairy', 'bakery'])
    h = moveAisle(h, 'bakery', -1).household
    expect(order()).toEqual(['produce', 'bakery', 'dairy'])
    expect(moveAisle(h, 'produce', -1).household).toBe(h)
  })
})
