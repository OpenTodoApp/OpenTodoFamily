import { addDays } from './days'
import type { Change, Chore, Day, Household } from './types'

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

function nextDay(chore: Chore, today: Day): Day {
  const { days, from } = chore.repeat!
  if (from === 'elastic') return addDays(today, days)
  let next = addDays(chore.day, days)
  // A chore that was left for a while starts again after today, not with a pile of old days.
  while (next <= today) next = addDays(next, days)
  return next
}

/**
 * Finishes the day the person saw. Asking again for the same day changes nothing,
 * which makes a double tap harmless.
 */
export function tick(
  h: Household,
  { choreId, day, personId, today }: { choreId: string; day: Day; personId: string | null; today: Day },
): Change {
  const before = find(h, choreId)
  if (!before || before.finished || before.day !== day) return nothing(h)
  const completion = { choreId, title: before.title, day, personId, on: today }
  const { standIn: _, ...standing } = before
  const after: Chore = before.repeat ? { ...standing, day: nextDay(before, today) } : { ...before, finished: true }
  return {
    household: { ...swap(h, after), completions: [...h.completions, completion] },
    undo: (now) =>
      find(now, choreId) === after
        ? { ...swap(now, before), completions: now.completions.filter((c) => c !== completion) }
        : now,
  }
}

export interface NewChore {
  title: string
  day: Day
  /** Left out, the area's only holder gets it, or it is anyone's. */
  holderId?: string | null
  areaId?: string
  repeat?: Repeat
  doneMeans?: string
}
type Repeat = NonNullable<Chore['repeat']>

export function addChore(h: Household, id: string, input: NewChore): Change {
  const title = input.title.trim()
  if (!title) return nothing(h)
  const holders = h.areas.find((a) => a.id === input.areaId)?.holderIds ?? []
  const holderId = input.holderId !== undefined ? input.holderId : holders.length === 1 ? holders[0] : null
  const chore: Chore = { ...input, id, title, holderId }
  return {
    household: { ...h, chores: [...h.chores, chore] },
    undo: (now) => ({ ...now, chores: now.chores.filter((c) => c.id !== id) }),
  }
}

/** Today's chores as one person sees them. */
export function dayFor(h: Household, personId: string, today: Day) {
  const open = h.chores.filter((c) => !c.finished).sort((a, b) => a.day.localeCompare(b.day))
  const due = open.filter((c) => c.day <= today)
  return {
    mine: due.filter((c) => whose(c) === personId),
    anyones: due.filter((c) => whose(c) === null),
    others: due.filter((c) => whose(c) !== null && whose(c) !== personId),
    /** The next week, whoever it belongs to. */
    later: open.filter((c) => c.day > today && c.day <= addDays(today, 7)),
    done: h.completions.filter((c) => c.on === today),
  }
}
