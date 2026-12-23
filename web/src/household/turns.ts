import { homeOf, homeOn, moves } from './stays'
import type { Away, Change, Chore, Day, Household } from './types'

export const isAway = (h: Household, id: string, day: Day) => {
  const away = h.people.find((p) => p.id === id)?.away
  return !!away && away.from <= day && day <= away.to
}

/**
 * Whether someone is there for a chore on a day. Only those who go between two homes are ever in the wrong one: whoever
 * lives in one and still has a chore in the other was given it on purpose. The server does the same; see `canDo` there.
 */
const canDo = (h: Household, chore: Chore, day: Day) => (id: string) => {
  if (isAway(h, id, day)) return false
  const stay = h.people.find((p) => p.id === id)?.stay
  const home = homeOf(h, chore)
  return !home || !moves(stay) || (homeOn(stay, day) ?? home) === home
}

/** Whose turn follows a person's, among those who are there, or null when nobody is. */
export function after(turns: string[], id: string | null, there: (id: string) => boolean = () => true) {
  const at = id === null ? -1 : turns.indexOf(id)
  return turns.map((_, i) => turns[(at + 1 + i) % turns.length]).find(there) ?? null
}

/** The turns in the order they come, whose it is now first. */
export const inOrder = ({ turns = [], holderId }: Chore) => {
  const at = Math.max(0, turns.indexOf(holderId ?? ''))
  return [...turns.slice(at), ...turns.slice(0, at)]
}

/** Turns that make sense: two people or more, for something that repeats, and one of them has it now. */
export function withTurns<T extends Pick<Chore, 'turns' | 'repeat' | 'holderId'>>(chore: T): T {
  const { turns: all, ...rest } = chore
  const turns = [...new Set(all)]
  if (turns.length < 2 || !chore.repeat) return rest as T
  return { ...chore, turns, holderId: turns.includes(chore.holderId ?? '') ? chore.holderId : turns[0] }
}

/** Gives the open days of whoever is away, or in the other home, to others, and back. The server does the same; see `arrange` there. */
export function settle(h: Household, today: Day): Household {
  const chores = h.chores.map((c) => {
    if (c.finished) return c
    const on = c.day > today ? c.day : today
    const { standIn, ...standing } = c
    const there = canDo(h, c, on)
    if (!c.holderId || there(c.holderId)) return standIn?.away ? standing : c
    const stays = standIn && (!standIn.away || (standIn.personId && there(standIn.personId)))
    if (stays) return c
    const personId = after(c.turns ?? [], c.holderId, there)
    return standIn && standIn.personId === personId ? c : { ...c, standIn: { personId, away: true } }
  })
  return chores.every((c, i) => c === h.chores[i]) ? h : { ...h, chores }
}

/** Says from when until when someone is away, or with null that they are here. */
export function setAway(h: Household, id: string, away: Away | null, today: Day): Change {
  const before = h.people.find((p) => p.id === id)
  if (!before || (away && away.from > away.to)) return { household: h, undo: (now) => now }
  const put = (x: Household, next?: Away) =>
    settle({ ...x, people: x.people.map((p) => (p.id === id ? { ...p, away: next } : p)) }, today)
  return { household: put(h, away ?? undefined), undo: (now) => put(now, before.away) }
}
