import { itemKey, type Entry } from './shopping'
import type { Change, Household, List, ListItem, Person, Seers } from './types'

const nothing = (household: Household): Change => ({ household, undo: (h) => h })
const clean = (name: string) => name.trim().replace(/\s+/g, ' ')

/** Who can see a list besides its maker: whoever has an account. The others look at the shared screen. */
export const accounts = (h: Household, makerId: string) => h.people.filter((p) => p.account && p.id !== makerId)

/** The id of what this person put in no list in OpenTodo. It can be ticked, renamed and taken off; the rest is done there. */
export const inbox = 'inbox'

/** Whether a list is shown here. In a real home the server has sent no others; the demo has them all. */
export const sees = (l: List, personId: string, shared: boolean) =>
  l.everyone || (!shared && (l.by === personId || !l.with || l.with.includes(personId)))

export function addList(h: Household, id: string, name: string, seers: Seers, me: string): Change {
  if (!clean(name)) return nothing(h)
  const made: List = { id, name: clean(name), by: me, ...seers, sections: [], items: [] }
  return {
    household: { ...h, lists: [...h.lists, made] },
    undo: (now) => ({ ...now, lists: now.lists.filter((l) => l.id !== id) }),
  }
}

const put = (h: Household, id: string, change: (l: List) => List): Household => ({
  ...h,
  lists: h.lists.map((l) => (l.id === id ? change(l) : l)),
})

export function renameList(h: Household, id: string, name: string): Change {
  const before = h.lists.find((l) => l.id === id)
  if (!before || !clean(name) || clean(name) === before.name) return nothing(h)
  return {
    household: put(h, id, (l) => ({ ...l, name: clean(name) })),
    undo: (now) => put(now, id, (l) => ({ ...l, name: before.name })),
  }
}

export function shareList(h: Household, id: string, seers: Seers): Change {
  const before = h.lists.find((l) => l.id === id)
  if (!before) return nothing(h)
  return {
    household: put(h, id, (l) => ({ ...l, ...seers })),
    undo: (now) => put(now, id, (l) => ({ ...l, with: before.with, everyone: before.everyone })),
  }
}

const back = <T>(list: T[], at: number, one: T) => [...list.slice(0, at), one, ...list.slice(at)]

export function removeList(h: Household, id: string): Change {
  const at = h.lists.findIndex((l) => l.id === id)
  if (at < 0) return nothing(h)
  return {
    household: { ...h, lists: h.lists.filter((l) => l.id !== id) },
    undo: (now) => ({ ...now, lists: back(now.lists, at, h.lists[at]) }),
  }
}

/** Puts things on a list. One that is there already is not added twice, and one that was ticked comes back. */
export function addToList(h: Household, id: string, listId: string, entries: Entry[]): Change {
  const list = h.lists.find((l) => l.id === listId)
  if (!list) return nothing(h)
  const before = new Map<string, ListItem | null>()
  let items = list.items
  entries.forEach(({ name }, n) => {
    const known = items.find((i) => itemKey(i.name) === itemKey(name))
    if (!known) {
      items = [...items, { id: `${id}-${n}`, name }]
      before.set(`${id}-${n}`, null)
    } else if (known.tickedAt !== undefined) {
      items = items.map((i) => (i === known ? { ...i, tickedAt: undefined, personId: undefined } : i))
      before.set(known.id, known)
    }
  })
  if (items === list.items) return nothing(h)
  return {
    household: put(h, listId, (l) => ({ ...l, items })),
    undo: (now) =>
      put(now, listId, (l) => ({
        ...l,
        items: l.items.flatMap((i) => (before.has(i.id) ? (before.get(i.id) ?? []) : i)),
      })),
  }
}

/** Whether the list of a thing has another one with this name. */
export const itemTaken = (l: List, itemId: string, name: string) =>
  l.items.some((i) => i.id !== itemId && itemKey(i.name) === itemKey(name))

/** Gives a thing on a list another name; not on Shopping, where the name says the aisle too. */
export function renameItem(h: Household, itemId: string, name: string): Change {
  const list = h.lists.find((l) => l.items.some((i) => i.id === itemId))
  const before = list?.items.find((i) => i.id === itemId)
  if (!list || !before || !clean(name) || clean(name) === before.name || itemTaken(list, itemId, name))
    return nothing(h)
  const call = (x: Household, to: string) =>
    put(x, list.id, (l) => ({ ...l, items: l.items.map((i) => (i.id === itemId ? { ...i, name: to } : i)) }))
  return { household: call(h, clean(name)), undo: (now) => call(now, before.name) }
}

/**
 * Who can get a thing: whoever has an account and sees its list; without a `list` it is on Shopping. Only `me` when nobody
 * says who sees the list, and nobody when I alone do.
 */
export function getters(h: Household, me: string, list?: List): Person[] {
  const all = h.people.filter((p) => p.account)
  if (list && !list.with) return all.filter((p) => p.id === me)
  const some = list && !(list.everyone && !list.with?.length) ? [list.by, ...list.with!] : undefined
  const seeing = some ? all.filter((p) => some.includes(p.id)) : all
  return seeing.length > 1 ? seeing : []
}

/** Says who gets a thing, or nobody. `was` is who had it when it was asked; when it is somebody else's by now, it stays so. */
export function claimItem(h: Household, itemId: string, person: string | null, was: string | null): Change {
  const item = [...h.shopping, ...h.lists.flatMap((l) => l.items)].find((i) => i.id === itemId)
  const has = item?.personId ?? null
  if (!item || has === person || has !== was) return nothing(h)
  const give = <T extends ListItem>(items: T[], from: string | null, to: string | null) =>
    items.map((i) => (i.id === itemId && (i.personId ?? null) === from ? { ...i, personId: to } : i))
  const all = (x: Household, from: string | null, to: string | null): Household => ({
    ...x,
    shopping: give(x.shopping, from, to),
    lists: x.lists.map((l) => (l.items.some((i) => i.id === itemId) ? { ...l, items: give(l.items, from, to) } : l)),
  })
  return { household: all(h, was, person), undo: (now) => all(now, person, was) }
}

/** Takes a thing off Shopping or another list. */
export function removeItem(h: Household, itemId: string): Change {
  const at = h.shopping.findIndex((i) => i.id === itemId)
  if (at >= 0) {
    return {
      household: { ...h, shopping: h.shopping.filter((i) => i.id !== itemId) },
      undo: (now) => ({ ...now, shopping: back(now.shopping, at, h.shopping[at]) }),
    }
  }
  const list = h.lists.find((l) => l.items.some((i) => i.id === itemId))
  if (!list) return nothing(h)
  const place = list.items.findIndex((i) => i.id === itemId)
  return {
    household: put(h, list.id, (l) => ({ ...l, items: l.items.filter((i) => i.id !== itemId) })),
    undo: (now) => put(now, list.id, (l) => ({ ...l, items: back(l.items, place, list.items[place]) })),
  }
}

export function tickListItem(h: Household, itemId: string, ticked: boolean, now: number): Change {
  const list = h.lists.find((l) => l.items.some((i) => i.id === itemId))
  const item = list?.items.find((i) => i.id === itemId)
  if (!list || !item || (item.tickedAt !== undefined) === ticked) return nothing(h)
  const next: ListItem = { ...item, tickedAt: ticked ? now : undefined }
  const swap = (x: Household, from: ListItem, to: ListItem) =>
    put(x, list.id, (l) => ({ ...l, items: l.items.map((i) => (i === from ? to : i)) }))
  return { household: swap(h, item, next), undo: (x) => swap(x, next, item) }
}
