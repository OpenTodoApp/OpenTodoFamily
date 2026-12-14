import { aisleOf } from './aisles'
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
    parts.push(...last.split(/\s+(?:e|ed|and)\s+/i))
  }
  return parts.map((p) => p.replace(/^(?:e|ed|and)\s+/i, '').trim()).filter(Boolean)
}

/** The things of a line with how many of each. */
export const parseLine = (line: string): Entry[] =>
  splitLine(line).map((part) => {
    const m = /^(\d+(?:[.,]\d+)?(?:\s?(?:kg|g|l|ml|cl))?)\s+(?:(?:di|of)\s+)?(.+)$/i.exec(part)
    return m ? { quantity: m[1], name: m[2] } : { name: part }
  })

/** An entry with the aisle it goes to. */
export interface Placed extends Entry {
  aisleId: string
}

export const placed = (h: Household, line: string): Placed[] =>
  parseLine(line).map((e) => ({ ...e, aisleId: aisleOf(h, itemKey(e.name)) }))

/** Puts entries on the list. New ones get the ids `id-0`, `id-1` and so on. */
export function addShopping(h: Household, id: string, entries: Placed[]): Change {
  let items = h.shopping
  const before = new Map<string, ShoppingItem | null>()
  const after = new Map<string, ShoppingItem>()

  entries.forEach(({ name, quantity, aisleId }, n) => {
    const key = itemKey(name)
    const known = items.find((i) => itemKey(i.name) === key)
    if (!known) {
      const item: ShoppingItem = { id: `${id}-${n}`, name, quantity, aisleId }
      items = [...items, item]
      before.set(item.id, null)
      after.set(item.id, item)
      return
    }
    if (known.tickedAt === undefined && (!quantity || quantity === known.quantity)) return
    // Bought before: last week's quantity says nothing about today's.
    const { tickedAt, ...rest } = known
    const item: ShoppingItem = { ...rest, quantity: quantity ?? (tickedAt ? undefined : known.quantity) }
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

/** Puts an item in an aisle, for now and for every next time. */
export function moveItem(h: Household, itemId: string, aisleId: string): Change {
  const item = h.shopping.find((i) => i.id === itemId)
  if (!item || item.aisleId === aisleId || !h.aisles.some((a) => a.id === aisleId)) {
    return { household: h, undo: (x) => x }
  }
  const key = itemKey(item.name)
  const set = (x: Household, aisle: string, memory: string | undefined): Household => {
    const { [key]: _, ...others } = x.aisleMemory
    return {
      ...x,
      shopping: x.shopping.map((i) => (i.id === itemId ? { ...i, aisleId: aisle } : i)),
      aisleMemory: memory === undefined ? others : { ...others, [key]: memory },
    }
  }
  return {
    household: set(h, aisleId, aisleId),
    undo: (x) => set(x, item.aisleId, h.aisleMemory[key]),
  }
}

/** Puts the aisles in this order; `order` has all their ids. */
export function orderAisles(h: Household, order: string[]): Change {
  const aisles = order.flatMap((id) => h.aisles.find((a) => a.id === id) ?? [])
  if (aisles.length !== h.aisles.length || aisles.every((a, i) => a === h.aisles[i])) {
    return { household: h, undo: (x) => x }
  }
  return { household: { ...h, aisles }, undo: (x) => ({ ...x, aisles: h.aisles }) }
}

/** What is left to take, by aisle in the order of the store, and what is in the trolley. */
export function shoppingView(h: Household) {
  const open = h.shopping.filter((i) => i.tickedAt === undefined)
  return {
    left: open.length,
    aisles: h.aisles
      .map((aisle) => ({ aisle, items: open.filter((i) => i.aisleId === aisle.id) }))
      .filter((g) => g.items.length > 0),
    ticked: h.shopping.filter((i) => i.tickedAt !== undefined).sort((a, b) => a.tickedAt! - b.tickedAt!),
  }
}
