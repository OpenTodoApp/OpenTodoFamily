import { aisleOf } from './aisles'
import { grouped } from './sections'
import type { Change, Household, ShoppingItem } from './types'

/** Two names with the same key are the same thing to buy. */
export const itemKey = (name: string) =>
  name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()

export interface Entry {
  name: string
  quantity?: string
}

/** "latte, 6 uova e pane" is three things; "sale e pepe" is one. */
export function splitLine(line: string): string[] {
  // A comma between digits is a decimal ("1,5 l di latte"), not the end of an item.
  const parts = line
    .split(/\n|;|,(?!\d)|(?<!\d),/)
    .map((p) => p.trim())
    .filter(Boolean)
  if (parts.length > 1) {
    const last = parts.pop()!
    parts.push(...last.split(/\s+(?:e|ed|and|und)\s+/i))
  }
  return parts.map((p) => p.replace(/^(?:e|ed|and|und)\s+/i, '').trim()).filter(Boolean)
}

/** The things of a line with how many of each. */
export const parseLine = (line: string): Entry[] => splitLine(line).map(parseThing)

const units = `kg|g|l|ml|cl|dl|lb|oz|cups?|tbsp|tsp|tablespoons?|teaspoons?|cloves?|slices?|tins?|cans?|
  cucchiain[oi]|cucchiai(?:o)?|tazz[ae]|spicchi(?:o)?|fett[ae]|scatol[ae]`.replace(/\s/g, '')
const thing = new RegExp(
  `^((?:\\d+(?:[.,/]\\d+)?\\s?[¼½¾]?|[¼½¾])(?:\\s?(?:${units}))?)\\s+(?:(?:di|of)\\s+|d['’]\\s?)?(.+)$`,
  'i',
)

/** One thing, and how much of it when it says so first. */
export const parseThing = (text: string): Entry => {
  const m = thing.exec(text)
  return m ? { quantity: m[1].trim(), name: m[2] } : { name: text }
}

/** An entry with the aisle it goes to, or an empty one. */
export interface Placed extends Entry {
  sectionId: string
}

export const placed = (h: Household, line: string): Placed[] =>
  parseLine(line).map((e) => ({ ...e, sectionId: aisleOf(h, itemKey(e.name)) }))

/** Puts entries on the list. New ones get the ids `id-0`, `id-1` and so on. */
export function addShopping(h: Household, id: string, entries: Placed[]): Change {
  let items = h.shopping
  const before = new Map<string, ShoppingItem | null>()
  const after = new Map<string, ShoppingItem>()

  entries.forEach(({ name, quantity, sectionId }, n) => {
    const key = itemKey(name)
    const known = items.find((i) => itemKey(i.name) === key)
    if (!known) {
      const item: ShoppingItem = { id: `${id}-${n}`, name, quantity, sectionId }
      items = [...items, item]
      before.set(item.id, null)
      after.set(item.id, item)
      return
    }
    if (known.tickedAt === undefined && (!quantity || quantity === known.quantity)) return
    // Bought before: last week's quantity says nothing about today's, nor does who got it.
    const { tickedAt, ...rest } = known
    const item: ShoppingItem = { ...rest, quantity: quantity ?? (tickedAt ? undefined : known.quantity) }
    if (tickedAt !== undefined) item.personId = undefined
    items = items.map((i) => (i.id === item.id ? item : i))
    if (!before.has(item.id)) before.set(item.id, known)
    after.set(item.id, item)
  })

  return {
    household: items === h.shopping ? h : { ...h, shopping: items },
    undo: (now) => ({
      ...now,
      shopping: now.shopping.flatMap((i) => {
        if (after.get(i.id) !== i) return [i]
        const was = before.get(i.id)
        return was ? [was] : []
      }),
    }),
  }
}

/** Says whether an item is in the trolley; saying it twice changes nothing. */
export function tickItem(h: Household, itemId: string, ticked: boolean, now: number): Change {
  const item = h.shopping.find((i) => i.id === itemId)
  if (!item || (item.tickedAt !== undefined) === ticked) return { household: h, undo: (x) => x }
  const { tickedAt: _, ...open } = item
  const next: ShoppingItem = ticked ? { ...item, tickedAt: now } : open
  const put = (x: Household, from: ShoppingItem, to: ShoppingItem) => ({
    ...x,
    shopping: x.shopping.map((i) => (i === from ? to : i)),
  })
  return { household: put(h, item, next), undo: (x) => put(x, next, item) }
}

/** Puts away what is in the trolley. */
export function emptyCart(h: Household): Change {
  const gone = h.shopping.filter((i) => i.tickedAt !== undefined)
  if (!gone.length) return { household: h, undo: (x) => x }
  return {
    household: { ...h, shopping: h.shopping.filter((i) => i.tickedAt === undefined) },
    // What was put on the list again meanwhile is not in the cart as well.
    undo: (x) => ({
      ...x,
      shopping: [...x.shopping, ...gone.filter((i) => !x.shopping.some((o) => itemKey(o.name) === itemKey(i.name)))],
    }),
  }
}

/** What is left to take, by aisle in the order of the store, and what is in the trolley. */
export function shoppingView(h: Household) {
  const open = h.shopping.filter((i) => i.tickedAt === undefined)
  return {
    left: open.length,
    sections: grouped(h.aisles, open),
    ticked: h.shopping.filter((i) => i.tickedAt !== undefined).sort((a, b) => a.tickedAt! - b.tickedAt!),
  }
}
