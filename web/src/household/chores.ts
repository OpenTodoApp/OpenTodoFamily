import { addDays, addMonth, dayOf } from './days'
import { after as follows, settle, withTurns } from './turns'
import type { Change, Chore, Day, Household, Repeat, Stars } from './types'

const nothing = (household: Household): Change => ({ household, undo: (h) => h })

const find = (h: Household, id: string) => h.chores.find((c) => c.id === id)

const swap = (h: Household, chore: Chore): Household => ({
  ...h,
  chores: h.chores.map((c) => (c.id === chore.id ? chore : c)),
})

/** Who the chore belongs to on the day it is open for. */
export const whose = (chore: Chore) => (chore.standIn ? chore.standIn.personId : chore.holderId)

/** Replaces one chore; Undo restores it unless someone has changed it since. */
function change(h: Household, before: Chore, after: Chore): Change {
  return {
    household: swap(h, after),
    undo: (now) => (find(now, before.id) === after ? swap(now, before) : now),
  }
}

/** Makes the open day of a chore that is anyone's belong to a person. */
export function take(h: Household, choreId: string, personId: string): Change {
  const chore = find(h, choreId)
  if (!chore || chore.finished || whose(chore) !== null) return nothing(h)
  return change(h, chore, { ...chore, standIn: { personId } })
}

/** "I can't today": the open day becomes anyone's, later days stay as they were. */
export function giveBack(h: Household, choreId: string, personId: string): Change {
  const chore = find(h, choreId)
  if (!chore || chore.finished || whose(chore) !== personId) return nothing(h)
  return change(h, chore, { ...chore, standIn: { personId: null } })
}

export const monthly: Repeat = { days: 30, from: 'fixed', rule: 'every month' }

function nextDay(chore: Chore, today: Day): Day {
  const { days, from, rule } = chore.repeat!
  if (from === 'elastic') return addDays(today, days)
  const step = (day: Day) => (rule === monthly.rule ? addMonth(day) : addDays(day, days))
  let next = step(chore.day)
  // A chore that was left for a while starts again after today, not with a pile of old days.
  while (next <= today) next = step(next)
  return next
}

/**
 * Finishes the day the person saw. Asking again for the same day changes nothing,
 * which makes a double tap harmless.
 */
export function tick(
  h: Household,
  { choreId, day, personId, now }: { choreId: string; day: Day; personId: string | null; now: number },
): Change {
  const before = find(h, choreId)
  if (!before || before.finished || before.day !== day) return nothing(h)
  const completion = { choreId, title: before.title, day, personId, at: now }
  const { standIn: _, ...standing } = before
  const today = dayOf(new Date(now))
  // Whoever did it had a turn.
  const by = personId !== null && before.turns?.includes(personId) ? personId : before.holderId
  const holderId = before.turns ? follows(before.turns, by) : before.holderId
  const after: Chore = before.repeat
    ? { ...standing, holderId, day: nextDay(before, today), doneAt: now }
    : { ...before, finished: true }
  // With stars on, whoever did it has the chore's at once; a chore nobody gave stars to is worth one.
  const worth = h.stars && personId !== null ? before.stars || 1 : 0
  const household = settle(
    { ...swap(h, after), completions: [...h.completions, completion], stars: addStars(h.stars, personId, worth) },
    today,
  )
  const left = find(household, choreId)
  return {
    household,
    undo: (now) =>
      find(now, choreId) === left
        ? {
            ...swap(now, before),
            completions: now.completions.filter((c) => c !== completion),
            stars: addStars(now.stars, personId, -worth),
          }
        : now,
  }
}

function addStars(stars: Stars | undefined, personId: string | null, n: number): Stars | undefined {
  if (!stars || !personId || !n) return stars
  const add = (by: Record<string, number>) => ({ ...by, [personId]: (by[personId] ?? 0) + n })
  return { week: add(stars.week), month: add(stars.month), total: add(stars.total) }
}

/** What a person says about a chore. */
export interface ChoreInput {
  title: string
  day: Day
  holderId: string | null
  areaId?: string
  repeat?: Repeat
  doneMeans?: string
  picture?: string
  turns?: string[]
  ride?: Chore['ride']
  /** 1 to 10, or 0 for nothing said; left out, it stays as it is. */
  stars?: number
}

/** Who gets a new chore of an area when nobody says: its only holder, or else anyone. */
export function usualHolder(h: Household, areaId: string): string | null {
  const holders = h.areas.find((a) => a.id === areaId)?.holderIds ?? []
  return holders.length === 1 ? holders[0] : null
}

export function addChore(h: Household, id: string, input: ChoreInput): Change {
  const title = input.title.trim()
  if (!title) return nothing(h)
  return {
    household: { ...h, chores: [...h.chores, withTurns({ ...input, id, title })] },
    undo: (now) => ({ ...now, chores: now.chores.filter((c) => c.id !== id) }),
  }
}

export function changeChore(h: Household, choreId: string, input: ChoreInput): Change {
  const before = find(h, choreId)
  const title = input.title.trim()
  if (!before || before.finished || !title) return nothing(h)
  // Today's stand-in stays only when neither the holder nor the day is what changed.
  const standIn = before.holderId === input.holderId && before.day === input.day ? before.standIn : undefined
  const { doneAt, ride } = before
  const stars = input.stars ?? before.stars
  return change(
    h,
    before,
    withTurns({
      ...input,
      id: choreId,
      title,
      stars: stars || undefined,
      ...(doneAt && { doneAt }),
      ...(ride && { ride }),
      ...(standIn && { standIn }),
    }),
  )
}

export function removeChore(h: Household, choreId: string): Change {
  const before = find(h, choreId)
  if (!before) return nothing(h)
  return {
    household: { ...h, chores: h.chores.filter((c) => c !== before) },
    undo: (now) => ({ ...now, chores: [...now.chores, before] }),
  }
}

/** The open chores of an area, the next one first. */
export const choresOf = (h: Household, areaId: string) =>
  h.chores.filter((c) => c.areaId === areaId && !c.finished).sort((a, b) => a.day.localeCompare(b.day))

/** Today's chores as one person sees them. */
/** Who did something today, in the order of the home, and not how much. */
export const doers = (h: Household, today: Day) =>
  h.people.filter((p) => h.completions.some((c) => c.personId === p.id && dayOf(new Date(c.at)) === today))

export function dayFor(h: Household, personId: string, today: Day) {
  const open = h.chores.filter((c) => !c.finished).sort((a, b) => a.day.localeCompare(b.day))
  const due = open.filter((c) => c.day <= today)
  return {
    mine: due.filter((c) => whose(c) === personId),
    anyones: due.filter((c) => whose(c) === null),
    others: due.filter((c) => whose(c) !== null && whose(c) !== personId),
    /** The next week, whoever it belongs to. */
    later: open.filter((c) => c.day > today && c.day <= addDays(today, 7)),
    done: h.completions.filter((c) => dayOf(new Date(c.at)) === today),
  }
}
