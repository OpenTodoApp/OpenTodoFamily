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
export function parseLine(line: string): Entry[] {
  // A comma between digits is a decimal ("1,5 l di latte"), not the end of an item.
  const parts = line
    .split(/\n|;|,(?!\d)|(?<!\d),/)
    .map((p) => p.trim())
    .filter(Boolean)
  if (parts.length > 1) {
    const last = parts.pop()!
    parts.push(...last.split(/\s+(?:e|ed|and)\s+/i))
  }
  return parts
    .map((p) => p.replace(/^(?:e|ed|and)\s+/i, '').trim())
    .filter(Boolean)
    .map((part) => {
      const m = /^(\d+(?:[.,]\d+)?(?:\s?(?:kg|g|l|ml|cl))?)\s+(?:(?:di|of)\s+)?(.+)$/i.exec(part)
      return m ? { quantity: m[1], name: m[2] } : { name: part }
    })
}

export interface Added extends Change {
  /** The rows the line points to, new ones and ones that were already there. */
  itemIds: string[]
}

export function addShopping(h: Household, line: string, newId: () => string): Added {
  let items = h.shopping
  const itemIds: string[] = []
  const before = new Map<string, ShoppingItem | null>()
  const after = new Map<string, ShoppingItem>()

  for (const { name, quantity } of parseLine(line)) {
    const key = itemKey(name)
    const known = items.find((i) => itemKey(i.name) === key)
    if (!known) {
      const item: ShoppingItem = { id: newId(), name, quantity, aisleId: aisleOf(h, key) }
      items = [...items, item]
      before.set(item.id, null)
      after.set(item.id, item)
      itemIds.push(item.id)
      continue
    }
    itemIds.push(known.id)
    if (known.tickedAt === undefined && (!quantity || quantity === known.quantity)) continue
    // Bought before: last week's quantity says nothing about today's.
    const { tickedAt, ...rest } = known
    const item: ShoppingItem = { ...rest, quantity: quantity ?? (tickedAt ? undefined : known.quantity) }
    items = items.map((i) => (i.id === item.id ? item : i))
    if (!before.has(item.id)) before.set(item.id, known)
    after.set(item.id, item)
  }

  return {
    itemIds,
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

const DOUBLE_TAP = 1000

/** Ticks an item, or puts it back; a second tap within a second is the same tap. */
export function tapItem(h: Household, itemId: string, now: number): Change {
  const item = h.shopping.find((i) => i.id === itemId)
  if (!item || (item.tickedAt !== undefined && now - item.tickedAt < DOUBLE_TAP)) {
    return { household: h, undo: (x) => x }
  }
  const { tickedAt, ...open } = item
  const next: ShoppingItem = tickedAt === undefined ? { ...item, tickedAt: now } : open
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

export function moveAisle(h: Household, aisleId: string, by: -1 | 1): Change {
  const from = h.aisles.findIndex((a) => a.id === aisleId)
  const to = from + by
  if (from < 0 || to < 0 || to >= h.aisles.length) return { household: h, undo: (x) => x }
  const aisles = [...h.aisles]
  ;[aisles[from], aisles[to]] = [aisles[to], aisles[from]]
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
