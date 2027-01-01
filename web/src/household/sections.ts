import { inbox } from './lists'
import { itemKey } from './shopping'
import type { Change, Household, Section } from './types'

const nothing = (household: Household): Change => ({ household, undo: (h) => h })
const clean = (name: string) => name.trim().replace(/\s+/g, ' ')

/** Names the list of meals, whose sections are breakfast, lunch and whatever else the home plans. */
export const mealtimes = 'mealtimes'

/** The sections of a list; an empty `list` is Shopping, whose sections are its aisles. */
export const sectionsOf = (h: Household, list: string): Section[] | undefined =>
  list === '' ? h.aisles : list === mealtimes ? h.mealtimes : h.lists.find((l) => l.id === list)?.sections

/** The home with its ready-made aisles and mealtimes, and the Inbox, named in a language. A name that another one has stays as it is. */
export function inWords(h: Household, words: Record<string, string>): Household {
  const named = (sections: Section[]) =>
    sections.map((s) => {
      const name = words[s.ready ?? '']
      return name && !taken(sections, name, s.id) ? { ...s, name } : s
    })
  return {
    ...h,
    aisles: named(h.aisles),
    mealtimes: named(h.mealtimes),
    lists: h.lists.map((l) => (l.id === inbox ? { ...l, name: words.inbox } : l)),
  }
}

const put = (h: Household, list: string, change: (s: Section[]) => Section[]): Household =>
  list === ''
    ? { ...h, aisles: change(h.aisles) }
    : list === mealtimes
      ? { ...h, mealtimes: change(h.mealtimes) }
      : { ...h, lists: h.lists.map((l) => (l.id === list ? { ...l, sections: change(l.sections) } : l)) }

const taken = (sections: Section[], name: string, but?: string) =>
  sections.some((s) => s.id !== but && itemKey(s.name) === itemKey(name))

export function addSection(h: Household, id: string, list: string, name: string): Change {
  const sections = sectionsOf(h, list)
  if (!sections || !clean(name) || taken(sections, name)) return nothing(h)
  return {
    household: put(h, list, (s) => [...s, { id, name: clean(name), key: '' }]),
    undo: (now) => put(now, list, (s) => s.filter((x) => x.id !== id)),
  }
}

export function renameSection(h: Household, list: string, id: string, name: string): Change {
  const sections = sectionsOf(h, list)
  const before = sections?.find((s) => s.id === id)
  if (!sections || !before || !clean(name) || clean(name) === before.name || taken(sections, name, id))
    return nothing(h)
  const call = (x: Household, to: string, ready?: string) =>
    put(x, list, (all) => all.map((s) => (s.id === id ? { ...s, name: to, ready } : s)))
  return { household: call(h, clean(name)), undo: (now) => call(now, before.name, before.ready) }
}

/** Its things stay where they are, and show as having no section. */
export function removeSection(h: Household, list: string, id: string): Change {
  const sections = sectionsOf(h, list) ?? []
  const at = sections.findIndex((s) => s.id === id)
  if (at < 0) return nothing(h)
  return {
    household: put(h, list, (s) => s.filter((x) => x.id !== id)),
    undo: (now) => put(now, list, (s) => [...s.slice(0, at), sections[at], ...s.slice(at)]),
  }
}

/** Puts the sections in this order; `order` has all their ids. */
export function orderSections(h: Household, list: string, order: string[]): Change {
  const before = sectionsOf(h, list) ?? []
  const after = order.flatMap((id) => before.find((s) => s.id === id) ?? [])
  if (after.length !== before.length || after.every((s, i) => s === before[i])) return nothing(h)
  return { household: put(h, list, () => after), undo: (now) => put(now, list, () => before) }
}

/** Puts a thing in a section of its list, or in none. Shopping remembers it for every next time. */
export function moveItem(h: Household, itemId: string, section: string): Change {
  const item = h.shopping.find((i) => i.id === itemId)
  const list = h.lists.find((l) => l.items.some((i) => i.id === itemId))
  const was = (item ?? list?.items.find((i) => i.id === itemId))?.sectionId ?? ''
  const known = section === '' || sectionsOf(h, list?.id ?? '')?.some((s) => s.id === section)
  if ((!item && !list) || was === section || !known) return nothing(h)
  const set = <T extends { id: string }>(items: T[], to: string) =>
    items.map((i) => (i.id === itemId ? { ...i, sectionId: to } : i))
  if (!item) {
    const move = (x: Household, to: string): Household => ({
      ...x,
      lists: x.lists.map((l) => (l.id === list!.id ? { ...l, items: set(l.items, to) } : l)),
    })
    return { household: move(h, section), undo: (x) => move(x, was) }
  }
  const key = itemKey(item.name)
  const move = (x: Household, to: string, memory: string | undefined): Household => {
    const { [key]: _, ...others } = x.aisleMemory
    return {
      ...x,
      shopping: set(x.shopping, to),
      aisleMemory: memory === undefined ? others : { ...others, [key]: memory },
    }
  }
  return { household: move(h, section, section), undo: (x) => move(x, was, h.aisleMemory[key]) }
}

/** Things by section, in their order; those without one, or whose section is gone, are last. */
export function grouped<T extends { sectionId?: string }>(sections: Section[], items: T[]) {
  const there = new Set(sections.map((s) => s.id))
  return [
    ...sections.map((section) => ({ section, items: items.filter((i) => i.sectionId === section.id) })),
    { section: undefined, items: items.filter((i) => !there.has(i.sectionId ?? '')) },
  ].filter((g) => g.items.length > 0)
}
