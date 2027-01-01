import { describe, expect, it } from 'vitest'
import { samples } from '../demo/samples'
import { de } from '../i18n/de'
import { inWords, renameSection } from './sections'
import { addShopping, emptyCart, shoppingView, tickItem } from './shopping'

const home = samples.generations('2026-12-23', 'en')
const ready = {
  ...home,
  mealtimes: home.mealtimes
    .filter((m) => /^(Breakfast|Lunch|Dinner)$/.test(m.name))
    .map((m, i) => ({ ...m, ready: ['breakfast', 'lunch', 'dinner'][i] })),
}

describe('the cart', () => {
  const [item] = shoppingView(home).sections[0].items
  const full = tickItem(home, item.id, true, 5).household
  const inCart = (h: typeof home) => shoppingView(h).ticked.map((i) => i.name)
  it('is emptied, and filled again by Undo', () => {
    const { household, undo } = emptyCart(full)
    expect(inCart(household)).toEqual([])
    expect(shoppingView(household).left).toBe(shoppingView(full).left)
    expect(inCart(undo(household)).sort()).toEqual(inCart(full).sort())
    expect(emptyCart(household).household).toBe(household)
  })
  it('does not bring back what is on the list again', () => {
    const { household, undo } = emptyCart(full)
    const again = addShopping(household, 'n', [{ name: item.name, sectionId: '' }]).household
    expect(undo(again).shopping.filter((i) => i.name === item.name)).toHaveLength(1)
  })
})

describe('names of the app', () => {
  const names = (h: typeof home) => inWords(h, de.ready).mealtimes.map((m) => m.name)
  it('are in the language of who reads them, until someone gives another', () => {
    expect(names(ready)).toEqual(['Frühstück', 'Mittagessen', 'Abendessen'])
    const { household, undo } = renameSection(ready, 'mealtimes', ready.mealtimes[0].id, 'Brunch')
    expect(names(household)[0]).toBe('Brunch')
    expect(names(undo(household))[0]).toBe('Frühstück')
  })
  it('stay when another one has that name already', () => {
    const two = { ...ready, mealtimes: [...ready.mealtimes, { id: 'x', name: 'Frühstück', key: '' }] }
    expect(names(two)).toEqual(['Breakfast', 'Mittagessen', 'Abendessen', 'Frühstück'])
  })
})
