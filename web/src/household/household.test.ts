import { describe, expect, it } from 'vitest'
import { answerArea, changeArea, hold, passArea, removeArea, takeBackArea } from './areas'
import { changeCalendar, eventsOn, removeCalendar } from './calendars'
import { addChore, changeChore, dayFor, giveBack, monthly, removeChore, take, tick, usualHolder, whose } from './chores'
import { addDate, changeDate, coming, nextTime, removeDate } from './dates'
import { addDays, addMonth, daysBetween } from './days'
import {
  changeRecipe,
  addRecipe,
  mealOn,
  mealAt,
  mealsOf,
  findRecipes,
  removeMeal,
  removeRecipe,
  setMeal,
  setMeals,
  swapDays,
  copyDays,
  clearDays,
  dishesOf,
  mealRecipe,
  withDish,
  withoutDish,
  againIn,
  week,
  suggestions,
  toBuy,
} from './meals'
import {
  addList,
  addToList,
  claimItem,
  getters,
  removeItem,
  removeList,
  renameItem,
  renameList,
  sees,
  shareList,
  tickListItem,
} from './lists'
import { addPerson, admit, changePerson, removePerson } from './people'
import { addRooms, every, firstDays, moreOrLess } from './rooms'
import { addRole, changeRole, giveRole, may, removeRole } from './roles'
import {
  addSection,
  grouped,
  mealtimes,
  moveItem,
  orderSections,
  removeSection,
  renameSection,
  sectionsOf,
} from './sections'
import { addShopping, parseLine, placed, shoppingView, tickItem } from './shopping'
import { inOrder, setAway } from './turns'
import type { Chore, Household, List, Person, Repeat } from './types'

const now = new Date(2026, 11, 14, 12).getTime()
const today = '2026-12-14'
const chore = (over: Partial<Chore> = {}): Chore => ({
  id: 'dishes',
  title: 'Dishes',
  holderId: null,
  day: today,
  repeat: { days: 1, from: 'fixed' },
  ...over,
})
const pets = { name: 'Pets', holderIds: [], chores: [] }
const home = (over: Partial<Household> = {}): Household => ({
  id: 'h',
  name: 'Home',
  people: [
    { id: 'ari', name: 'Ari', icon: 'cat', hue: 'orange', account: true },
    { id: 'sam', name: 'Sam', icon: 'leaf', hue: 'green', account: true },
  ],
  chores: [chore()],
  completions: [],
  areas: [],
  shopping: [],
  lists: [],
  meals: [],
  mealtimes: ['breakfast', 'lunch', 'dinner'].map((id) => ({ id, name: id, key: '' })),
  recipes: [],
  calendars: [],
  events: [],
  appointments: [],
  dates: [],
  aisleMemory: {},
  ownerId: 'ari',
  roles: [],
  aisles: ['produce', 'dairy', 'bakery', 'pantry'].map((id) => ({ id, name: id, key: id })),
  missing: [],
  outside: [],
  canInvite: false,
  ...over,
})
const tickDishes = (h: Household, personId: string | null = 'ari', day = today) =>
  tick(h, { choreId: 'dishes', day, personId, now })
let n = 0
const shop = (h: Household, line: string) => addShopping(h, `i${++n}`, placed(h, line))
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
  it('leaves today’s to do when yesterday’s is done today, as OpenTodo does', () => {
    const next = (repeat: Repeat) =>
      tickDishes(home({ chores: [chore({ day: '2026-12-13', repeat })] }), 'ari', '2026-12-13').household.chores[0].day
    expect(next({ days: 1, from: 'fixed' })).toBe(today)
    expect(next({ days: 1, from: 'elastic' })).toBe('2026-12-15')
    expect(next({ days: 7, from: 'elastic' })).toBe('2026-12-21')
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
    const h = addChore(home({ chores: [] }), 'glass', {
      title: ' Take out the glass ',
      day: today,
      holderId: null,
    }).household
    expect(h.chores[0]).toMatchObject({ title: 'Take out the glass', holderId: null, day: today })
    expect(addChore(h, 'x', { title: '  ', day: today, holderId: null }).household).toBe(h)
  })
  it('is usually for the only holder of its area', () => {
    const usual = (holderIds: string[]) =>
      usualHolder(home({ areas: [{ id: 'laundry', name: 'Laundry', holderIds }] }), 'laundry')
    expect([usual(['sam']), usual(['sam', 'ari']), usual([]), usualHolder(home(), '')]).toEqual([
      'sam',
      null,
      null,
      null,
    ])
  })
  it('can be changed, and keeps today’s stand-in unless the day or the holder changes', () => {
    const h = take(home(), 'dishes', 'ari').household
    const input = { title: 'Dishes and pans', day: today, holderId: null, repeat: { days: 1, from: 'fixed' as const } }
    const c = changeChore(h, 'dishes', input)
    expect(c.household.chores[0]).toMatchObject({ title: 'Dishes and pans', standIn: { personId: 'ari' } })
    expect(c.undo(c.household)).toEqual(h)
    expect(changeChore(h, 'dishes', { ...input, holderId: 'sam' }).household.chores[0].standIn).toBeUndefined()
  })
  it('can be removed and brought back', () => {
    const c = removeChore(home(), 'dishes')
    expect(c.household.chores).toEqual([])
    expect(c.undo(c.household)).toEqual(home())
  })
})

describe('every month', () => {
  it('keeps the date, or takes the last day of a shorter month', () => {
    expect([addMonth('2027-01-31'), addMonth('2026-12-14')]).toEqual(['2027-02-28', '2027-01-14'])
  })
  it('moves a chore by a month', () => {
    expect(tickDishes(home({ chores: [chore({ repeat: monthly })] })).household.chores[0].day).toBe('2027-01-14')
  })
})

describe('people', () => {
  const bo = { name: ' Bo ', icon: 'turtle', hue: 'teal' as const }
  it('have names that tell them apart', () => {
    const h = addPerson(home(), 'bo', bo).household
    expect(h.people[2]).toEqual({ id: 'bo', name: 'Bo', icon: 'turtle', hue: 'teal', account: false })
    for (const name of ['sam', 'A, B', '?', ' ']) expect(addPerson(h, 'x', { ...bo, name }).household).toBe(h)
  })
  it('with an account keep their name', () => {
    const h = changePerson(home(), 'ari', { ...bo, name: 'Someone' }).household
    expect(h.people[0]).toMatchObject({ name: 'Ari', icon: 'turtle' })
  })
  it('with an account can leave and come back, but not the owner', () => {
    const h = home({ chores: [chore({ holderId: 'sam' })] })
    expect(removePerson(h, 'ari').household).toBe(h)
    const left = removePerson(h, 'sam')
    expect([left.household.people.length, left.household.chores[0].holderId]).toEqual([1, null])
    expect(left.household.outside).toMatchObject([{ id: 'sam', ready: true }])
    expect(left.undo(left.household)).toEqual(h)
    const back = admit(left.household, ['sam'], '').household
    expect([back.people, back.outside]).toEqual([h.people, []])
  })
  it('get an account and keep what is theirs', () => {
    const outside = [{ id: 'kai', name: 'Kai', icon: 'bike', hue: 'blue' as const, account: true, ready: true }]
    const h = addPerson(home({ outside, chores: [chore({ holderId: 'bo' })] }), 'bo', bo).household
    const now = admit(h, ['kai'], 'bo').household
    expect(now.people[2]).toMatchObject({ name: 'Kai', icon: 'turtle', account: true })
    expect([now.people.length, now.outside.length, now.chores[0].holderId]).toEqual([3, 0, now.people[2].id])
    const taken = addPerson(h, 'x', { ...bo, name: 'kai' }).household
    expect(admit(taken, ['kai'], '').household).toBe(taken)
    expect(admit(h, ['kai'], 'sam').household).toBe(h)
  })
  it('leave their chores to anyone', () => {
    let h = addPerson(home({ chores: [chore({ holderId: 'bo' })] }), 'bo', bo).household
    h = hold(addRooms(h, 'p', [pets]).household, 'p-0', 'bo', true).household
    h = removePerson(h, 'bo').household
    expect([h.chores[0].holderId, h.areas[0].holderIds]).toEqual([null, []])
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
    let h = addRooms(home(), 'p', [pets]).household
    h = hold(h, 'p-0', 'ari', true).household
    h = hold(h, 'p-0', 'sam', true).household
    expect(h.areas[0].holderIds).toEqual(['ari', 'sam'])
    expect(hold(h, 'p-0', 'ari', false).household.areas[0].holderIds).toEqual(['sam'])
  })
})

describe('changing an area', () => {
  it('keeps its holders and its chores', () => {
    const h = home({ areas: [{ id: 'k', name: 'Kitchen', holderIds: ['ari'] }], chores: [chore({ areaId: 'k' })] })
    const c = changeArea(h, 'k', ' Cooking ', '')
    expect(c.household.areas[0]).toMatchObject({ name: 'Cooking', holderIds: ['ari'] })
    expect(c.undo(c.household).areas[0].name).toBe('Kitchen')
    expect(removeArea(h, 'k', false).household.chores[0].areaId).toBeUndefined()
    expect(removeArea(h, 'k', true).household.chores).toEqual([])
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
    const h = shop(home(), 'latte').household
    const again = shop(h, ' LATTE ')
    expect(again.household).toBe(h)
    expect(names(shop(home(), 'caffè, caffe').household)).toEqual(['caffè'])
  })
  it('brings back what was bought, in its aisle, without the old quantity', () => {
    let h = shop(home(), '3 tahina').household
    h = moveItem(h, h.shopping[0].id, 'pantry').household
    h = tickItem(h, h.shopping[0].id, true, 5000).household
    const c = shop(h, 'tahina')
    expect(c.household.shopping).toEqual([
      { id: h.shopping[0].id, name: 'tahina', quantity: undefined, sectionId: 'pantry' },
    ])
    expect(c.undo(c.household)).toEqual(h)
  })
  it('remembers an aisle for an item that is added anew', () => {
    let h = shop(home(), 'tahina').household
    expect(h.shopping[0].sectionId).toBe('')
    h = { ...moveItem(h, h.shopping[0].id, 'pantry').household, shopping: [] }
    expect(shop(h, 'Tahina').household.shopping[0].sectionId).toBe('pantry')
  })
  it('takes back a whole line, but not what was ticked since', () => {
    const c = shop(home(), 'latte, pane')
    const h = tickItem(c.household, c.household.shopping[0].id, true, 1).household
    expect(names(c.undo(h))).toEqual(['latte'])
  })
  it('is in the trolley or not, however often that is said', () => {
    const h = shop(home(), 'latte').household
    const row = h.shopping[0].id
    const once = tickItem(h, row, true, 10_000).household
    expect(tickItem(once, row, true, 10_300).household).toBe(once)
    expect(tickItem(once, row, false, 12_000).household).toEqual(h)
  })
  it('is somebody’s until it is added again', () => {
    let h = shop(home(), 'latte').household
    const row = h.shopping[0].id
    const who = () => h.shopping[0].personId ?? null
    const claimed = claimItem(h, row, 'ari', null)
    h = claimed.household
    expect(who()).toBe('ari')
    // Somebody else has it on a screen that did not know.
    expect(claimItem(h, row, 'sam', null).household).toBe(h)
    expect(claimItem(h, row, null, 'sam').household).toBe(h)
    expect(claimed.undo(claimItem(h, row, 'sam', 'ari').household).shopping[0].personId).toBe('sam')
    expect(claimed.undo(h).shopping[0].personId).toBeNull()

    h = shop(h, 'latte').household
    h = tickItem(tickItem(h, row, true, 1).household, row, false, 2).household
    expect(who()).toBe('ari')
    h = tickItem(h, row, true, 3).household
    const again = shop(h, 'latte')
    expect(again.household.shopping[0].personId).toBeUndefined()
    expect(again.undo(again.household)).toEqual(h)
  })
  it('can only be given to someone who sees its list', () => {
    const bo: Person = { id: 'bo', name: 'Bo', icon: 'dog', hue: 'red', account: false }
    const h = home({ people: [...home().people, bo] })
    const list = (seers: Partial<List>): List => ({ id: 'l', name: 'L', by: 'ari', with: [], everyone: false, sections: [], items: [], ...seers }) // prettier-ignore
    const ids = (l?: List) => getters(h, 'ari', l).map((p) => p.id)
    const accounts = ['ari', 'sam']
    expect(ids()).toEqual(accounts)
    expect(ids(list({}))).toEqual([])
    expect(ids(list({ with: ['sam'] })).sort()).toEqual(['ari', 'sam'])
    expect(ids(list({ with: null }))).toEqual(['ari'])
    expect(ids(list({ everyone: true }))).toEqual(accounts)
  })
  it('follows the order of the store', () => {
    let h = shop(home(), 'pane, mele, latte').household
    const order = () => shoppingView(h).sections.map((g) => g.section?.id)
    expect(order()).toEqual(['produce', 'dairy', 'bakery'])
    h = orderSections(h, '', ['produce', 'bakery', 'dairy', 'pantry']).household
    expect(order()).toEqual(['produce', 'bakery', 'dairy'])
    expect(orderSections(h, '', ['bakery']).household).toBe(h)
  })
})

describe('sections', () => {
  const withList = () => {
    const h = addList(home(), 'bag', 'Bag', { with: [], everyone: false }, 'ari').household
    return addToList(addShopping(h, 's', placed(h, 'socks, hat')).household, 'b', 'bag', [
      { name: 'socks' },
      { name: 'hat' },
    ]).household
  }
  const where = (h: Household, list: string) =>
    grouped(sectionsOf(h, list)!, list ? h.lists[0].items : h.shopping).map(
      (g) => `${g.section?.name ?? '-'}: ${g.items.map((i) => i.name).join()}`,
    )
  it.each([
    ['', 's-0'],
    ['bag', 'b-0'],
  ])('can be added, renamed, removed and undone (list "%s")', (list, socks) => {
    let h = addSection(withList(), 'wool', list, ' Wool  things ').household
    expect(addSection(h, 'x', list, 'wool THINGS').household).toBe(h)
    expect(addSection(h, 'x', list, ' ').household).toBe(h)
    expect(where(h, list)).toEqual(['-: socks,hat'])
    h = moveItem(h, socks, 'wool').household
    expect(where(h, list)).toEqual(['Wool things: socks', '-: hat'])
    const renamed = renameSection(h, list, 'wool', 'Warm')
    expect(where(renamed.household, list)[0]).toBe('Warm: socks')
    expect(renamed.undo(renamed.household)).toEqual(h)
    const removed = removeSection(h, list, 'wool')
    expect(where(removed.household, list)).toEqual(['-: socks,hat'])
    expect(removed.undo(removed.household)).toEqual(h)
    expect(moveItem(removed.household, socks, 'wool').household).toBe(removed.household)
    const back = moveItem(h, socks, '')
    expect(where(back.household, list)).toEqual(['-: socks,hat'])
    expect(back.undo(back.household)).toEqual(h)
  })
  it('gives a thing on a list another name, once, and never that of another', () => {
    const h = withList()
    const renamed = renameItem(h, 'b-0', '  Wool   socks ')
    expect(where(renamed.household, 'bag')).toEqual(['-: Wool socks,hat'])
    expect(renameItem(renamed.household, 'b-0', 'Wool socks').household).toBe(renamed.household)
    expect(renamed.undo(renamed.household)).toEqual(h)
    for (const [id, name] of [
      ['b-0', 'HAT'],
      ['b-0', ' '],
      ['s-0', 'gloves'],
    ])
      expect(renameItem(h, id, name).household).toBe(h)
  })
  it('refuses the name of another section', () => {
    const h = home()
    expect(renameSection(h, '', 'dairy', 'Bakery').household).toBe(h)
  })
  it('keeps what belongs in an aisle when its name changes, and forgets an aisle that is gone', () => {
    const h = renameSection(home(), '', 'dairy', 'Fridge').household
    expect(placed(h, 'milk')[0].sectionId).toBe('dairy')
    expect(placed(removeSection(h, '', 'dairy').household, 'milk')[0].sectionId).toBe('')
  })
  it('keeps the section of a thing that is ticked and comes back', () => {
    let h = addSection(withList(), 'wool', 'bag', 'Wool').household
    h = moveItem(h, 'b-0', 'wool').household
    h = tickListItem(h, 'b-0', true, now).household
    expect(where(addToList(h, 'c', 'bag', [{ name: 'Socks' }]).household, 'bag')[0]).toBe('Wool: socks')
  })
})

describe('roles', () => {
  const little = { name: 'Little ones', people: false, chores: false }
  const can = (h: Household, id: string) =>
    (['people', 'chores'] as const).filter((what) => may(h, id, false, what)).join()
  it('limits nobody until there is one', () => {
    expect([can(home(), 'ari'), can(home(), 'sam'), may(home(), '', true, 'chores')]).toEqual([
      'people,chores',
      'people,chores',
      true,
    ])
  })
  it('limits whoever has it, the shared screen with them, and never the owner', () => {
    let h = addRole(home(), 'r1', little, 'sam').household
    h = giveRole(h, 'ari', 'r1').household
    expect([can(h, 'ari'), can(h, 'sam'), may(h, 'ari', true, 'chores')]).toEqual(['people,chores', '', false])
    h = changeRole(h, 'r1', { ...little, chores: true }).household
    expect([can(h, 'sam'), may(h, 'ari', true, 'chores')]).toEqual(['chores', true])
  })
  it('opens nothing when the role is gone, nor to a stranger', () => {
    const h = home()
    h.people = h.people.map((p) => ({ ...p, roleId: 'gone' }))
    expect([can(h, 'sam'), can(h, 'stranger')]).toEqual(['', ''])
  })
  it('is not removed while someone has it', () => {
    const h = addRole(home(), 'r1', little, 'sam').household
    expect(removeRole(h, 'r1').household).toBe(h)
    expect(removeRole(giveRole(h, 'sam', '').household, 'r1').household.roles).toEqual([])
  })
  it('can be undone', () => {
    const made = addRole(home(), 'r1', little, 'sam')
    expect(made.undo(made.household)).toEqual(home())
    const taken = giveRole(made.household, 'sam', '')
    expect(taken.undo(taken.household).people[1].roleId).toBe('r1')
  })
  it('refuses a name that is there', () => {
    const h = addRole(home(), 'r1', little).household
    expect(addRole(h, 'r2', { ...little, name: 'little ONES ' }).household).toBe(h)
  })
})

describe('lists', () => {
  const me = { with: [], everyone: false }
  const gift = () => addList(home(), 'l1', ' Present  for Ari ', me, 'sam').household
  const items = (h: Household) => h.lists[0].items.map((i) => (i.tickedAt ? `(${i.name})` : i.name))
  it('are seen by whoever they are for, and on the shared screen only when for everyone', () => {
    const seen = (seers: Parameters<typeof shareList>[2]) => {
      const l = shareList(gift(), 'l1', seers).household.lists[0]
      return [sees(l, 'sam', false), sees(l, 'ari', false), sees(l, 'sam', true)]
    }
    expect(seen(me)).toEqual([true, false, false])
    expect(seen({ with: ['ari'], everyone: false })).toEqual([true, true, false])
    expect(seen({ with: null, everyone: false })).toEqual([true, true, false])
    expect(seen({ with: ['ari'], everyone: true })).toEqual([true, true, true])
  })
  it('have each thing once, and bring a ticked one back', () => {
    const add = (h: Household, id: string, ...names: string[]) =>
      addToList(h, id, 'l1', names.map((name) => ({ name }))) // prettier-ignore
    let h = add(gift(), 'a', 'Book', 'Scarf').household
    h = tickListItem(h, 'a-0', true, 5).household
    expect(items(h)).toEqual(['(Book)', 'Scarf'])
    expect(tickListItem(h, 'a-0', true, 9).household).toBe(h)
    expect(add(h, 'b', 'scarf').household).toBe(h)
    const again = add(h, 'c', 'book', 'Card')
    expect(items(again.household)).toEqual(['Book', 'Scarf', 'Card'])
    expect(again.undo(again.household)).toEqual(h)
    const off = removeItem(h, 'a-0')
    expect(items(off.household)).toEqual(['Scarf'])
    expect(off.undo(off.household)).toEqual(h)
  })
  it('can be renamed and removed, and that undone', () => {
    const h = gift()
    expect(h.lists[0].name).toBe('Present for Ari')
    for (const c of [
      renameList(h, 'l1', 'Surprise'),
      removeList(h, 'l1'),
      shareList(h, 'l1', { with: ['ari'], everyone: false }),
    ]) {
      expect(c.household).not.toEqual(h)
      expect(c.undo(c.household)).toEqual(h)
    }
  })
  it('take things off Shopping too', () => {
    const h = addShopping(home(), 'a', placed(home(), 'latte, pane')).household
    const off = removeItem(h, 'a-0')
    expect(off.household.shopping).toHaveLength(1)
    expect(off.undo(off.household)).toEqual(h)
  })
})

describe('weeks of meals', () => {
  const meal = (day: string, mealtimeId: string, dish: string, cookId: string | null = null) => ({ day, mealtimeId, dish, cookId }) // prettier-ignore
  const on = (h: Household, day: string) =>
    mealsOf(h, day).flatMap((m) => (m.meal ? [`${m.id} ${m.meal.dish} ${m.meal.cookId ?? '-'}`] : []))
  const [a, b] = [addDays(today, 1), addDays(today, 3)]
  const planned = () => ({
    ...home(),
    meals: [meal(a, 'lunch', 'Rice', 'sam'), meal(a, 'dinner', 'Soup'), meal(b, 'breakfast', 'Porridge')],
  })

  it('go from Monday to Sunday', () => {
    expect(week('2026-12-20')).toEqual(week('2026-12-14'))
    expect(week('2026-12-14')[0]).toBe('2026-12-14')
    expect(week('2027-01-01', -1)).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']) // prettier-ignore
    expect([againIn('2026-12-14'), againIn('2026-12-17'), againIn('2026-12-18')]).toEqual([0, 0, 1])
  })

  it('a day that moves onto another changes places with it', () => {
    const h = planned()
    const moved = setMeals(h, swapDays(h, a, b))
    expect(on(moved.household, b)).toEqual(['lunch Rice sam', 'dinner Soup -'])
    expect(on(moved.household, a)).toEqual(['breakfast Porridge -'])
    const back = moved.undo(moved.household)
    expect([on(back, a), on(back, b)]).toEqual([on(h, a), on(h, b)])
  })

  it('a copy fills only what is free, without a cook who has left', () => {
    const h = planned()
    const old = { ...h, meals: [meal('2026-01-05', 'breakfast', 'Cake'), meal('2026-01-05', 'dinner', 'Pie', 'gone')] }
    const copied = setMeals(h, copyDays(h, old, [{ from: '2026-01-05', to: b }]))
    expect(on(copied.household, b)).toEqual(['breakfast Porridge -', 'dinner Pie -'])
    expect(on(copied.undo(copied.household), b)).toEqual(['breakfast Porridge -'])
  })

  it('leave alone what somebody changed meanwhile, also when undone', () => {
    const h = planned()
    const clearing = clearDays(h, [a, b])
    const other = setMeal(h, meal(a, 'dinner', 'Salad')).household
    const cleared = setMeals(other, clearing)
    expect(on(cleared.household, a)).toEqual(['dinner Salad -'])
    const later = setMeal(cleared.household, meal(a, 'lunch', 'Bread')).household
    const back = cleared.undo(later)
    expect([on(back, a), on(back, b)]).toEqual([['lunch Bread -', 'dinner Salad -'], ['breakfast Porridge -']])
    expect(setMeals(h, []).household).toBe(h)
  })

  it('leave alone a meal from Mealie, which is changed there', () => {
    const h = {
      ...planned(),
      meals: [{ ...meal(a, 'dinner', 'Soup'), mealie: true }, meal(b, 'breakfast', 'Porridge')],
    }
    const cleared = setMeals(h, clearDays(h, [a, b]))
    expect([on(cleared.household, a), on(cleared.household, b)]).toEqual([['dinner Soup -'], []])
    expect(setMeal(h, meal(a, 'dinner', 'Salad')).household).toBe(h)
    expect(removeMeal(h, a, 'dinner').household).toBe(h)
  })
})

describe('meals', () => {
  const eaten = (day: string, dish: string, mealtimeId = 'dinner') => ({ day, mealtimeId, dish, cookId: null })
  const recipe = (name: string, ...ingredients: string[]) => ({ id: name, name, ingredients, text: '' })

  it('has one dish each, and Undo brings back the one before', () => {
    const one = setMeal(home(), { day: today, mealtimeId: 'dinner', dish: ' Baked  pasta ', cookId: null })
    expect(one.household.meals).toEqual([eaten(today, 'Baked pasta')])
    const two = setMeal(one.household, { day: today, mealtimeId: 'dinner', dish: 'Soup', cookId: 'sam' })
    expect(mealsOf(two.household, today).map((m) => m.meal?.dish)).toEqual([undefined, undefined, 'Soup'])
    expect(setMeal(two.household, eaten(today, 'Soup', 'brunch')).household).toBe(two.household)
    expect(two.undo(two.household).meals).toEqual(one.household.meals)
    const later = setMeal(two.household, { day: today, mealtimeId: 'dinner', dish: 'Rice', cookId: null }).household
    expect(two.undo(later)).toBe(later)
    const none = removeMeal(two.household, today, 'dinner')
    expect(mealOn(none.household, today, 'dinner')).toBeUndefined()
    expect(mealOn(none.undo(none.household), today, 'dinner')?.dish).toBe('Soup')
    expect(setMeal(two.household, { day: today, mealtimeId: 'dinner', dish: 'Soup', cookId: 'sam' }).household).toBe(
      two.household,
    )
  })

  it('suggests what was longest ago, and nothing that is planned or was not cooked', () => {
    const h = home({
      meals: [
        eaten(addDays(today, 2), 'Rice'),
        eaten(addDays(today, -1), 'Soup'),
        eaten(addDays(today, -2), 'Avanzi'),
        eaten(addDays(today, -21), 'lasagne'),
        eaten(addDays(today, -30), 'Rice'),
      ],
      recipes: [recipe('Lasagne', 'mince'), recipe('Frittata', '4 eggs', '2 courgettes')],
    })
    expect(suggestions(h, today, 'dinner')).toEqual(['Frittata', 'Lasagne', 'Soup'])
    expect(suggestions(h, today, 'dinner', 'rice')).toEqual(['Rice'])
    expect(suggestions(h, today, 'dinner', 'courgette')).toEqual(['Frittata'])
    expect(findRecipes(h, 'MINCE').map((r) => r.name)).toEqual(['Lasagne'])
  })

  it('keeps what was planned for a meal that is removed', () => {
    const h = home({ meals: [eaten(today, 'Soup', 'lunch')] })
    const gone = removeSection(h, mealtimes, 'lunch')
    expect(mealsOf(gone.household, today).map((m) => [m.name, m.meal?.dish])).toEqual([
      ['breakfast', undefined],
      ['dinner', undefined],
      ['', 'Soup'],
    ])
    expect(gone.undo(gone.household)).toEqual(h)
    expect(mealsOf({ ...h, mealtimes: [], meals: [] }, today)).toEqual([{ id: '', name: '', meal: undefined }])
  })

  it('say what an appointment that is one of them has', () => {
    const meals = [
      { day: today, mealtimeId: 'dinner', dish: 'Lasagne', cookId: null },
      { day: today, mealtimeId: 'lunch', dish: 'Soup', cookId: null },
    ]
    const planned = home({ meals })
    const at = (title: string, h = planned) => mealAt(h, title, today)?.dish
    expect(
      ['Dinner', 'DINNER 🍝', 'Family dinner', 'Cena in famiglia', 'Supper', 'Abendessen'].map((t) => at(t)),
    ).toEqual(Array(6).fill('Lasagne'))
    expect(at('Lunch')).toBe('Soup')
    expect(['Breakfast', 'Dinner with Noor', 'Dentist', '', '🍝'].map((t) => at(t))).toEqual(Array(5).fill(undefined))
    const alone = { ...planned, mealtimes: [], meals: [{ ...meals[0], mealtimeId: '' }] }
    expect([at('Dinner', alone), at('Lunch', alone)]).toEqual(['Lasagne', undefined])
  })

  it('suggests for breakfast what was breakfast', () => {
    const h = home({
      meals: [
        eaten(addDays(today, -20), 'Lasagne'),
        eaten(addDays(today, -3), 'Porridge', 'breakfast'),
        eaten(addDays(today, -5), 'Soup', 'lunch'),
        eaten(addDays(today, -9), 'Soup'),
      ],
      recipes: [recipe('Pancakes')],
    })
    expect(suggestions(h, today, 'breakfast')).toEqual(['Pancakes', 'Porridge', 'Lasagne', 'Soup'])
    expect(suggestions(h, today, 'dinner')).toEqual(['Pancakes', 'Lasagne', 'Soup', 'Porridge'])
  })

  it('turns ingredients into things to buy', () => {
    const h = shop(home(), 'tomatoes').household
    const buy = (...lines: string[]) =>
      toBuy(h, lines).map((e) => `${e.quantity ?? ''}|${e.name}|${e.sectionId}|${e.there ? 'there' : ''}`)
    expect(
      buy('400 g pasta', '2 tomatoes (ripe)', '1,5 l di latte', '½ cipolla, a fette', '2 cucchiai d’olio'),
    ).toEqual([
      '400 g|pasta|pantry|',
      '2|tomatoes|produce|there',
      '1,5 l|latte|dairy|',
      '½|cipolla|produce|',
      '2 cucchiai|olio|pantry|',
    ])
    expect(buy('sale q.b.', 'Sale', 'salt to taste', '(optional)', '1/2 tsp of pepper')).toEqual([
      '|sale|pantry|',
      '|salt|pantry|',
      '1/2 tsp|pepper|pantry|',
    ])
  })

  it('a meal has several dishes, each of them the home’s own', () => {
    const yesterday = addDays(today, -1)
    const h = home({
      meals: [eaten(yesterday, 'Spaghetti + Pesto'), eaten(today, 'Rice')],
      recipes: [
        recipe('Pesto', '2 garlic', 'basil'),
        recipe('Spaghetti', '1 garlic', 'spaghetti'),
        recipe('Mac + cheese'),
      ],
    })
    expect(withDish(h, 'Spaghetti', ' Bolognese ')).toBe('Spaghetti + Bolognese')
    expect(withDish(h, 'Spaghetti + Pesto', 'spaghetti')).toBe('Pesto + spaghetti') // never twice
    expect(withoutDish(h, 'Spaghetti + Pesto', 'Spaghetti')).toBe('Pesto')
    expect(dishesOf(h, 'Mac + cheese')).toEqual(['Mac + cheese'])
    expect(suggestions(h, today, 'dinner').sort()).toEqual(['Mac + cheese', 'Pesto', 'Spaghetti'])
    const all = mealRecipe(h, 'Spaghetti + Pesto')!.ingredients
    expect(toBuy(h, all).map((e) => [e.quantity, e.name])).toEqual([
      ['1 + 2', 'garlic'],
      [undefined, 'spaghetti'],
      [undefined, 'basil'],
    ])
    const to = changeRecipe(h, 'Pesto', recipe('Green pesto'))
    expect(to.household.meals[0].dish).toBe('Spaghetti + Green pesto')
    expect(to.undo(to.household).meals[0].dish).toBe('Spaghetti + Pesto')
  })

  it('a recipe’s new name follows to the meals, and there and back', () => {
    const h = home({ meals: [eaten(today, 'pasta')], recipes: [recipe('Pasta', 'pasta'), recipe('Soup')] })
    const to = changeRecipe(h, 'Pasta', { name: 'Baked pasta', ingredients: ['pasta', ' '], text: ' Bake. ' })
    expect(to.household.recipes[0]).toEqual({ id: 'Pasta', name: 'Baked pasta', ingredients: ['pasta'], text: 'Bake.' })
    expect(to.household.meals[0].dish).toBe('Baked pasta')
    expect(to.undo(to.household)).toMatchObject({ meals: [{ dish: 'Pasta' }], recipes: h.recipes })
    expect(changeRecipe(h, 'Pasta', recipe('soup')).household).toBe(h)
    expect(addRecipe(h, 'x', recipe('PASTA')).household).toBe(h)
    const gone = removeRecipe(h, 'Pasta')
    expect(gone.household.meals).toBe(h.meals)
    expect(gone.undo(gone.household).recipes).toHaveLength(2)
  })
})

describe('turns and being away', () => {
  const turns = ['ari', 'sam', 'bo']
  const people = turns.map((id) => ({ id, name: id, icon: 'cat', hue: 'red' as const, account: true }))
  const round = (over: Partial<Chore> = {}) => home({ people, chores: [chore({ holderId: 'ari', turns, ...over })] })
  const state = ({ chores: [c] }: Household) => `${c.holderId} ${c.standIn ? c.standIn.personId : '-'}`
  const done = (h: Household, personId: string | null) =>
    tick(h, { choreId: 'dishes', day: h.chores[0].day, personId, now })

  it('goes to whoever follows the one who did it, and back with Undo', () => {
    const h = round()
    expect(state(done(h, 'ari').household)).toBe('sam -')
    expect(state(done(h, 'sam').household)).toBe('bo -')
    expect(state(done(h, null).household)).toBe('sam -')
    const c = done(h, 'bo')
    expect(state(c.household)).toBe('ari -')
    expect(c.undo(c.household)).toEqual(h)
    expect(inOrder({ ...h.chores[0], holderId: 'sam' })).toEqual(['sam', 'bo', 'ari'])
  })

  it('needs two people and a chore that repeats', () => {
    const input = { title: 'Dishes', day: today, holderId: null, repeat: { days: 1, from: 'fixed' as const } }
    const add = (over: object) => addChore(home({ chores: [] }), 'x', { ...input, ...over }).household.chores[0]
    expect(add({ turns: ['sam', 'ari'] })).toMatchObject({ holderId: 'sam', turns: ['sam', 'ari'] })
    expect(add({ turns: ['sam', 'sam'] })).toMatchObject({ holderId: null })
    expect(add({ turns: ['sam', 'ari'], repeat: undefined }).turns).toBeUndefined()
    expect(removePerson(round(), 'bo').household.chores[0].turns).toEqual(['ari', 'sam'])
  })

  it('gives the days of whoever is away to others, and back', () => {
    const week = { from: today, to: addDays(today, 6) }
    const away = setAway(round(), 'ari', week, today)
    expect(state(away.household)).toBe('ari sam')
    expect(state(away.undo(away.household))).toBe('ari -')
    const both = setAway(away.household, 'sam', week, today).household
    expect(state(both)).toBe('ari bo')
    expect(state(setAway(both, 'bo', week, today).household)).toBe('ari null')
    expect(state(done(both, 'bo').household)).toBe('ari bo')
    expect(state(setAway(both, 'ari', null, today).household)).toBe('ari -')

    const alone = setAway(round({ turns: undefined }), 'ari', week, today).household
    expect(state(alone)).toBe('ari null')
    const taken = take(alone, 'dishes', 'sam').household
    expect(state(setAway(taken, 'ari', null, today).household)).toBe('ari sam')
    expect(state(setAway(round({ day: addDays(today, 8) }), 'ari', week, today).household)).toBe('ari -')
    expect(setAway(round(), 'ari', { from: week.to, to: today }, today).household.people[0].away).toBeUndefined()
  })
})

describe('calendars', () => {
  const calendars = [
    { id: 'bo', name: 'School', personId: 'sam', mine: true },
    { id: 'town', name: 'Bins', personId: null, mine: false },
  ]
  const event = (from: string, to: string, title = 'It') => ({ id: title, calendarId: 'bo', title, from, to })
  const on = (day: string, ...events: ReturnType<typeof event>[]) =>
    eventsOn(home({ calendars, events }), day).map((e) =>
      [e.event.title, e.from, e.until && `until ${e.until}`].filter(Boolean).join(' '),
    )

  it('puts whole days first, then goes by time, with the person', () => {
    const events = [
      event(`${today}T15:30`, `${today}T16:00`, 'Dentist'),
      event(`${today}T09:00`, `${today}T09:30`, 'Visit'),
      { ...event(today, '2026-12-15', 'Glass'), calendarId: 'town' },
      event('2026-12-15T09:00', '2026-12-15T10:00', 'Tomorrow'),
    ]
    expect(on(today, ...events)).toEqual(['Glass', 'Visit 9:00', 'Dentist 15:30'])
    expect(eventsOn(home({ calendars, events }), today).map((e) => e.personId)).toEqual([null, 'sam', 'sam'])
  })
  it('shows a moment at the time it has here', () => {
    const at = new Date(2026, 11, 14, 15, 30)
    const z = (d: Date) => `${d.toISOString().slice(0, 16)}Z`
    expect(on(today, event(z(at), z(new Date(+at + 3_600_000))))).toEqual(['It 15:30'])
  })
  it('counts the days of what lasts several, and not the one it ends before', () => {
    const trip = event('2026-12-14', '2026-12-17')
    expect(['2026-12-13', '2026-12-14', '2026-12-16', '2026-12-17'].map((d) => on(d, trip).length)).toEqual([
      0, 1, 1, 0,
    ])
    expect(on(today, event(today, today))).toEqual(['It'])
  })
  it('says until when what began before goes on', () => {
    const night = event('2026-12-13T22:00', '2026-12-15T10:00')
    expect(on('2026-12-13', night)).toEqual(['It 22:00'])
    expect(on('2026-12-14', night)).toEqual(['It'])
    expect(on('2026-12-15', night)).toEqual(['It until 10:00'])
    expect(on('2026-12-15', event('2026-12-14T20:00', '2026-12-15T00:00'))).toEqual([])
  })
  it('lets anyone say whose one is, and only its maker rename or remove it', () => {
    const h = home({ calendars, events: [event(today, '2026-12-15')] })
    const given = changeCalendar(h, 'town', { name: 'Mine', person: 'ari' })
    expect(given.household.calendars![1]).toMatchObject({ name: 'Bins', personId: 'ari' })
    expect(given.undo(given.household).calendars).toEqual(calendars)
    expect(removeCalendar(h, 'town').household).toBe(h)
    const gone = removeCalendar(h, 'bo')
    expect([gone.household.calendars!.length, gone.household.events]).toEqual([1, []])
    expect(gone.undo(gone.household).events).toHaveLength(1)
  })
})

describe('rooms', () => {
  const thing = (title: string, days = 7) => ({ title, day: today, repeat: every(days, false) })
  const bath = { name: 'Bath', holderIds: ['ari', 'sam'], chores: [thing('Shower'), thing('Mirror', 14)] }
  const who = (h: Household) => h.chores.map((c) => [c.title, c.holderId, c.turns?.join()])
  it('come with their chores, and go with one Undo', () => {
    const before = home({ areas: [{ id: 'a', name: 'attic', holderIds: ['sam'] }] })
    const c = addRooms(before, 'p', [bath, { name: 'Attic', holderIds: ['ari'], chores: [thing('Boxes')] }])
    expect(c.household.areas.map((a) => [a.name, a.holderIds.join()])).toEqual([
      ['attic', 'ari'],
      ['Bath', 'ari,sam'],
    ])
    expect(who(c.household).slice(1)).toEqual([
      ['Shower', 'ari', 'ari,sam'],
      ['Mirror', 'ari', 'ari,sam'],
      ['Boxes', 'ari', undefined],
    ])
    expect(c.undo(c.household)).toEqual(before)
  })
  it('take their chores along when somebody else looks after them', () => {
    let h = addRooms(home({ chores: [] }), 'p', [{ ...bath, holderIds: [] }]).household
    h = addChore(h, 'x', { title: 'Given', day: today, holderId: 'sam', areaId: 'p-0' }).household
    expect(who(h).map((w) => w[1])).toEqual([null, null, 'sam'])
    h = hold(h, 'p-0', 'ari', true).household
    expect(who(h).map((w) => w[1])).toEqual(['ari', 'ari', 'sam'])
    const joined = hold(h, 'p-0', 'sam', true)
    expect(who(joined.household)).toEqual([
      ['Shower', 'ari', 'ari,sam'],
      ['Mirror', 'ari', 'ari,sam'],
      ['Given', 'sam', undefined],
    ])
    expect(joined.undo(joined.household)).toEqual(h)
  })
  it('keep the place in the turns when handed over', () => {
    const three = addPerson(home({ chores: [] }), 'bo', { name: 'Bo', icon: 'turtle', hue: 'teal' }).household
    const asked = passArea(addRooms(three, 'p', [bath]).household, 'p-0', 'ari', 'bo').household
    const c = answerArea(asked, 'p-0', 'bo', true)
    expect(who(c.household)[0]).toEqual(['Shower', 'bo', 'bo,sam'])
    expect(c.undo(c.household)).toEqual(asked)
  })
  it('spread their first days', () => {
    const often = [3, 7, 30, 60, 7, 7, 7, 14, 7, 14, 60, 14]
    const days = firstDays(often, today)
    const on = (d: number) => days.filter((x) => x === addDays(today, d)).length
    expect(on(0)).toBeGreaterThan(0)
    expect(on(0)).toBeLessThanOrEqual(2)
    expect(Math.max(...days.map((d) => daysBetween(today, d)))).toBeLessThan(28)
    // Saturday, from a Monday.
    const saturdays = firstDays(often, today, 5)
    often.forEach((n, i) => n >= 7 && expect(daysBetween(today, saturdays[i]) % 7).toBe(5))
    expect(daysBetween(today, saturdays[0])).toBeLessThan(3)
    expect(new Set(saturdays).size).toBeGreaterThan(3)
  })
  it('keep whole weeks with a cleaning day', () => {
    expect([3, 7, 30, 60, 90, 365].map((n) => every(n, true).days)).toEqual([3, 7, 28, 63, 91, 364])
    expect([every(3, true).from, every(7, true).from, every(7, false).from]).toEqual(['elastic', 'fixed', 'elastic'])
  })
  it('come back more or less often, from when they were done', () => {
    const doneAt = now - 5 * 86_400_000
    const c = chore({ repeat: every(14, false), doneAt, day: addDays(today, 9) })
    expect(moreOrLess(c, 7, today)).toEqual({ repeat: every(7, false), day: addDays(today, 2) })
    expect(moreOrLess(c, 3, today).day).toBe(today)
    expect(moreOrLess({ ...c, doneAt: undefined }, 3, today).day).toBe(addDays(today, 3))
    // Done on Wednesday the 9th instead of Tuesday: still on Tuesdays.
    const tuesday = chore({ repeat: every(30, true), doneAt, day: addDays(today, 22) })
    expect(moreOrLess(tuesday, 7, today)).toEqual({ repeat: every(7, true), day: addDays(today, 1) })
  })
  it('know when a thing was last done', () => {
    const h = home({ chores: [chore({ repeat: every(7, false), day: addDays(today, 3) })] })
    const c = tick(h, { choreId: 'dishes', day: addDays(today, 3), personId: 'ari', now })
    expect(c.household.chores[0]).toMatchObject({ doneAt: now, day: addDays(today, 7) })
    expect(changeChore(c.household, 'dishes', { title: 'D', day: today, holderId: null }).household.chores[0].doneAt).toBe(now) // prettier-ignore
    expect(c.undo(c.household).chores[0].doneAt).toBeUndefined()
  })
})

describe('dates', () => {
  const luce = { name: 'Luce', day: '2018-12-26', yearly: true, birthday: true, person: null }
  it('come every year, or once', () => {
    const next = (day: string, from: string, yearly = true) => nextTime({ day, yearly }, from)
    expect(next('2018-12-26', today)).toBe('2026-12-26')
    expect(next('2018-12-26', '2026-12-27')).toBe('2027-12-26')
    expect(next('2020-02-29', today)).toBe('2027-02-28')
    expect(next('2020-02-29', '2027-03-01')).toBe('2028-02-29')
    expect(next('2028-05-01', today)).toBe('2028-05-01')
    expect(next('2026-12-01', today, false)).toBe('2026-12-01')
  })
  it('say how many days are left, the nearest first, and how many years it will be', () => {
    let h = addDate(home(), 'l', luce).household
    h = addDate(h, 'sea', { ...luce, name: ' The  sea ', day: today, yearly: false, birthday: false }).household
    h = addDate(h, 'old', { ...luce, name: 'Over', day: '2026-12-01', yearly: false, birthday: false }).household
    expect(coming(h, today).map((c) => [c.date.name, c.left, c.years])).toEqual([
      ['The sea', 0, 0],
      ['Luce', 12, 8],
    ])
  })
  it('are somebody’s, changed and removed with Undo', () => {
    const h = addDate(home(), 'x', { ...luce, name: '', person: 'sam' }).household
    expect(h.dates[0]).toMatchObject({ name: 'Sam', personId: 'sam', yearly: true })
    const changed = changeDate(h, 'x', { ...luce, birthday: false, yearly: false, name: 'Play', person: null })
    expect(changed.household.dates[0]).toMatchObject({ name: 'Play', personId: null, yearly: false })
    expect(changed.undo(changed.household)).toEqual(h)
    const gone = removeDate(h, 'x')
    expect([gone.household.dates, gone.undo(gone.household)]).toEqual([[], h])
    for (const wrong of [{ name: ' ' }, { day: '' }, { person: 'who' }])
      expect(addDate(h, 'y', { ...luce, ...wrong }).household).toBe(h)
  })
  it('keep the name of who they belong to', () => {
    let h = addPerson(home(), 'bo', { name: 'Bo', icon: 'turtle', hue: 'teal' }).household
    h = addDate(h, 'x', { ...luce, person: 'bo' }).household
    const c = changePerson(h, 'bo', { name: 'Bobbie', icon: 'turtle', hue: 'teal' })
    expect(c.household.dates[0].name).toBe('Bobbie')
    expect(c.undo(c.household)).toEqual(h)
    expect(removePerson(h, 'bo').household.dates[0]).toMatchObject({ name: 'Bo', personId: null })
  })
})
