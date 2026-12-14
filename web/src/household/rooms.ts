import { withTurns } from './turns'
import type { Area, Change, Chore, Day, Household, Repeat } from './types'
import { addDays, daysBetween, dayOf, mondayOf } from './days'

/** An area to add, with what is done there. Whoever looks after it has its chores, in turns when there are several. */
export interface Room {
  name: string
  holderIds: string[]
  chores: { title: string; day: Day; repeat: Repeat }[]
}

const sameOnes = (a: string[] = [], b: string[]) => a.length === b.length && a.every((id) => b.includes(id))

/** Whether a chore's person is exactly who looks after its area. */
export const goesWith = (c: Pick<Chore, 'turns' | 'repeat' | 'holderId'>, holders: string[]) =>
  holders.length > 1 && c.repeat
    ? sameOnes(c.turns, holders)
    : !c.turns && c.holderId === (holders.length === 1 ? holders[0] : null)

/** Who has a chore that goes with these people's area. In turns, whoever has it now keeps it. */
export const givenTo = <T extends Pick<Chore, 'turns' | 'repeat' | 'holderId'>>(c: T, holders: string[]): T =>
  withTurns({
    ...c,
    turns: holders.length > 1 && c.repeat ? holders : undefined,
    holderId: holders.length === 1 ? holders[0] : holders.length && c.repeat ? c.holderId : null,
  })

/** Gives the chores that went with an area to others. Undo leaves alone what changed since. */
export function follow(h: Household, areaId: string, was: string[], to: (c: Chore) => string[]): Change {
  const moved = new Map<string, [Chore, Chore]>()
  const chores = h.chores.map((c) => {
    if (c.areaId !== areaId || c.finished || !goesWith(c, was)) return c
    const { standIn: _, ...standing } = c
    const next = givenTo(standing, to(c))
    moved.set(c.id, [c, next])
    return next
  })
  return {
    household: { ...h, chores },
    undo: (now) => ({
      ...now,
      chores: now.chores.map((c) => {
        const m = moved.get(c.id)
        return m && m[1] === c ? m[0] : c
      }),
    }),
  }
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Adds areas with their chores. One that is there already gets the chores. */
export function addRooms(h: Household, id: string, rooms: Room[]): Change {
  const areas = [...h.areas]
  const chores: Chore[] = []
  rooms.forEach(({ name, holderIds, chores: list }, r) => {
    const at = areas.findIndex((a) => same(a.name, name))
    const area: Area = at < 0 ? { id: `${id}-${r}`, name: name.trim(), holderIds } : { ...areas[at], holderIds }
    if (at < 0) areas.push(area)
    else areas[at] = area
    list.forEach((c, n) =>
      chores.push(givenTo({ ...c, id: `${id}-${r}-${n}`, areaId: area.id, holderId: null }, holderIds)),
    )
  })
  const made = new Set(chores.map((c) => c.id))
  return {
    household: { ...h, areas, chores: [...h.chores, ...chores] },
    undo: (now) => ({
      ...now,
      areas: now.areas.flatMap((a) => {
        const was = h.areas.find((o) => o.id === a.id)
        if (was) return areas.includes(a) ? was : a
        return areas.some((o) => o.id === a.id) ? [] : a
      }),
      chores: now.chores.filter((c) => !made.has(c.id)),
    }),
  }
}

/** How often something can come back, in days. */
export const intervals = [1, 3, 7, 14, 30, 60, 90, 180, 365]

/** Counted from when it was done; with a cleaning day in whole weeks, so that it stays on that day. */
export const every = (days: number, onADay: boolean): Repeat =>
  onADay && days >= 7 ? { days: Math.round(days / 7) * 7, from: 'fixed' } : { days, from: 'elastic' }

const ahead = 28

/**
 * The first day of each of these, so that none has much more than the others: what comes back most often is placed
 * first, each on the day with least to do. `weekday` counts from Monday, 0, and binds what comes back weekly or less.
 */
export function firstDays(often: number[], today: Day, weekday?: number): Day[] {
  const load: number[] = Array(ahead).fill(0)
  const days: Day[] = []
  const first = daysBetween(mondayOf(today), today)
  for (const i of often.map((_, i) => i).sort((a, b) => often[a] - often[b])) {
    const n = often[i]
    const bound = weekday !== undefined && n >= 7
    let best = -1
    let least = Infinity
    for (let d = 0; d < Math.min(bound ? Math.round(n / 7) * 7 : n, ahead); d++) {
      if (bound && (first + d) % 7 !== weekday) continue
      let most = 0
      for (let x = d; x < ahead; x += n) most = Math.max(most, load[x])
      if (most < least) [best, least] = [d, most]
    }
    for (let x = best; x < ahead; x += n) load[x]++
    days[i] = addDays(today, best)
  }
  return days
}

/** What changes when a chore comes back more or less often: counted from when it was done, not from today. */
export function moreOrLess(chore: Chore, days: number, today: Day): { repeat: Repeat; day: Day } {
  const { repeat: was, doneAt, day } = chore
  const repeat = every(days, was?.from === 'fixed' && !was.rule && was.days % 7 === 0)
  const latest = (a: Day, b: Day) => (a > b ? a : b)
  if (repeat.from === 'elastic') {
    const next = doneAt ? addDays(dayOf(new Date(doneAt)), days) : day
    return { repeat, day: latest(today, !doneAt && next > addDays(today, days) ? addDays(today, days) : next) }
  }
  // On the same weekday; one that was done a little late does not skip a week.
  const from = doneAt ? latest(today, addDays(dayOf(new Date(doneAt)), repeat.days - 3)) : today
  return { repeat, day: addDays(from, ((daysBetween(from, day) % 7) + 7) % 7) }
}
