import { addDays, daysBetween } from './days'
import type { Change, Day, Homes, Household, Person, Stay, Which } from './types'

export const otherHome = (which: Which): Which => (which === 'a' ? 'b' : 'a')

/** How often people go from one home to the other. Each is a number of days in the first one, then in the other, and so on. */
export const rhythms = {
  week: [7, 7],
  twoWeeks: [14, 14],
  days223: [2, 2, 3, 2, 2, 3],
  days5522: [5, 5, 2, 2],
  weekends: [12, 2],
} as const
export type Rhythm = keyof typeof rhythms

export const rhythmOf = (stay: Stay): Rhythm | undefined =>
  (Object.keys(rhythms) as Rhythm[]).find((r) => rhythms[r].join() === stay.runs?.join())

/** Where the rhythm puts someone on a day. */
function byRhythm({ from, first, runs }: Stay, day: Day): Which | undefined {
  if (!from || !first || !runs?.length) return undefined
  // An odd number of runs would end where it began, and come round the other way.
  const all = runs.reduce((sum, n) => sum + n, 0)
  let left = ((daysBetween(from, day) % all) + all) % all
  let home = first
  for (const run of runs) {
    if (left < run) return home
    left -= run
    home = otherHome(home)
  }
  return home
}

/** The home someone is in on a day, or none when nobody said. */
export function homeOn(stay: Stay | undefined, day: Day): Which | undefined {
  if (!stay) return undefined
  if (stay.home) return stay.home
  return stay.changes?.findLast((c) => c.from <= day && day <= c.to)?.home ?? byRhythm(stay, day)
}

/** Whether they go from one to the other at all. */
export const moves = (stay?: Stay) => !!stay && !stay.home

/** What a stay has room for; the server says the same. */
export const maxChanges = 20

/** Puts someone in a home on one day, whatever the rhythm says; with none, as the rhythm says. Same days in a row are one change. */
export function putOn(stay: Stay, day: Day, home: Which | undefined): Stay {
  const days = new Map<Day, Which>()
  for (const c of stay.changes ?? []) for (let d = c.from; d <= c.to; d = addDays(d, 1)) days.set(d, c.home)
  if (home) days.set(day, home)
  else days.delete(day)
  const changes: NonNullable<Stay['changes']> = []
  for (const d of [...days.keys()].sort()) {
    const to = days.get(d)!
    if (to === byRhythm(stay, d)) continue
    const last = changes.at(-1)
    if (last?.home === to && addDays(last.to, 1) === d) last.to = d
    else changes.push({ from: d, to: d, home: to })
  }
  const { changes: _, ...rest } = stay
  return { ...rest, ...(changes.length && { changes }) }
}

/** What a tap on a day does: to the other home, and back; without a rhythm there is also a day nobody has said. */
export function flip(stay: Stay, day: Day): Stay {
  const now = homeOn(stay, day)
  if (byRhythm(stay, day)) return putOn(stay, day, otherHome(now!))
  return putOn(stay, day, now === 'a' ? 'b' : now === 'b' ? undefined : 'a')
}

export interface Move {
  to: Which
  people: Person[]
}

/** Who goes to which home on a day. */
export const movesOn = (h: Household, day: Day): Move[] =>
  (['a', 'b'] as const)
    .map((to) => ({
      to,
      people: h.people.filter((p) => homeOn(p.stay, day) === to && homeOn(p.stay, addDays(day, -1)) === otherHome(to)),
    }))
    .filter((m) => m.people.length)

/** Who is where on a day. Those of whom nobody said are in neither. */
export const inHome = (h: Household, which: Which, day: Day) => h.people.filter((p) => homeOn(p.stay, day) === which)

/** The first day of the other home, if it is near enough to be worth saying. */
export function goesOn(stay: Stay | undefined, day: Day): Day | undefined {
  const now = homeOn(stay, day)
  if (!now || !moves(stay)) return undefined
  for (let i = 1; i <= 60; i++) if (homeOn(stay, addDays(day, i)) !== now) return addDays(day, i)
  return undefined
}

/** Two homes with these names, or with null one again. */
export function setHomes(h: Household, homes: Homes | null): Change {
  const was = h.homes
  const stays = new Map(h.people.map((p) => [p.id, p.stay]))
  if (homes && (!homes.a.trim() || !homes.b.trim())) return { household: h, undo: (now) => now }
  // Without two homes nobody lives in one of them; the server still knows, for when there are two again.
  const people = homes ? h.people : h.people.map(({ stay: _, ...p }) => p)
  return {
    household: { ...h, homes: homes ?? undefined, people },
    undo: (now) => ({
      ...now,
      homes: was,
      people: homes ? now.people : now.people.map((p) => ({ ...p, stay: stays.get(p.id) })),
    }),
  }
}

/** Says where someone lives; with an empty stay, that nobody knows. */
export function setStay(h: Household, id: string, stay: Stay): Change {
  const before = h.people.find((p) => p.id === id)
  if (!before || !h.homes) return { household: h, undo: (now) => now }
  const next = stay.home || stay.runs?.length || stay.changes?.length ? stay : undefined
  const put = (x: Household, s?: Stay) => ({ ...x, people: x.people.map((p) => (p.id === id ? { ...p, stay: s } : p)) })
  return { household: put(h, next), undo: (now) => put(now, before.stay) }
}
