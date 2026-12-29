import { addDays, dayOf } from './days'
import { dayAfter, onItsDay } from './holidays'
import { earn } from './stars'
import { byDaypart } from './season'
import { isHere } from './stays'
import { after as follows, settle, withTurns } from './turns'
import type { Change, Chore, Day, Daypart, Household, Repeat, Season, Step } from './types'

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
  const repeat = chore.repeat!
  if (repeat.from === 'elastic') return addDays(today, repeat.days)
  const step = (day: Day) => dayAfter(repeat, day)
  let next = step(chore.day)
  // As OpenTodo does: yesterday's leaves today's to do, and one that was left for longer starts again after today, not
  // with a pile of old days.
  if (next < today) while (next <= today) next = step(next)
  return next
}

/**
 * Finishes the day the person saw. Asking again for the same day changes nothing,
 * which makes a double tap harmless.
 */
export function tick(
  h: Household,
  {
    choreId,
    day,
    personId,
    now,
    id = '',
    waits = false,
  }: {
    choreId: string
    day: Day
    personId: string | null
    now: number
    /** Of this tick, and whether its stars wait for someone's yes. */
    id?: string
    waits?: boolean
  },
): Change {
  const kept = find(h, choreId)
  const today = dayOf(new Date(now))
  // The day before is over also where nobody said so yet, on a phone without a network.
  const before = kept && onItsDay(h, kept, today)
  if (!before || before.finished || (before.day !== day && kept.day !== day)) return nothing(h)
  const completion = { choreId, title: before.title, day: before.day, personId, at: now }
  const { standIn: _, ...standing } = before
  // Whoever did it had a turn.
  const by = personId !== null && before.turns?.includes(personId) ? personId : before.holderId
  const holderId = before.turns ? follows(before.turns, by) : before.holderId
  const after: Chore = before.repeat
    ? {
        ...standing,
        holderId,
        day: nextDay(before, today),
        doneAt: now,
        // The next day begins with the first one.
        ...(before.steps && { steps: before.steps.map(({ title }) => ({ title })) }),
      }
    : { ...before, finished: true }
  const earned = earn(h, before, completion, id, waits && !before.noYes)
  const household = settle(
    { ...swap(earned.household, onItsDay(h, after, today)), completions: [...h.completions, completion] },
    today,
  )
  const left = find(household, choreId)
  return {
    household,
    undo: (now) =>
      find(now, choreId) === left
        ? {
            ...swap(earned.undo(now), before),
            completions: now.completions.filter((c) => c !== completion),
          }
        : now,
  }
}

/** Ticks a step of the day the person saw, or opens it again. The last one is for `tick`, which says who did the chore. */
export function tickStep(h: Household, choreId: string, day: Day, title: string, on: boolean, today = day): Change {
  const kept = find(h, choreId)
  const before = kept && onItsDay(h, kept, today)
  const step = before?.steps?.find((s) => s.title === title)
  if (!before || before.finished || (before.day !== day && kept.day !== day) || !step || !!step.done === on)
    return nothing(h)
  return change(h, before, { ...before, steps: before.steps!.map((s) => (s === step ? { ...s, done: on } : s)) })
}

/** The steps a person wrote, each once. One that keeps its title keeps its tick. */
function stepsFrom(titles: string[], old: Step[] = []): Step[] | undefined {
  const key = (title: string) => title.toLowerCase()
  const steps = new Map<string, Step>()
  for (const title of titles.map((s) => s.trim().replace(/\s+/g, ' '))) {
    if (!title || steps.has(key(title))) continue
    const done = old.find((s) => key(s.title) === key(title))?.done
    steps.set(key(title), { title, ...(done && { done }) })
  }
  return steps.size ? [...steps.values()] : undefined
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
  /** In order; left out, they stay as they are. */
  steps?: string[]
  /** 1 to 10, or 0 for nothing said; left out, it stays as it is. */
  stars?: number
  /** Left out, it stays as it is. */
  notInHolidays?: boolean
  /** Left out, they stay as they are. */
  schoolDays?: number[]
  /** Left out, it stays as it is; so do the next three. */
  missedOver?: boolean
  /** Zeros for the whole year. */
  season?: Season
  /** Empty for any time. */
  daypart?: Daypart | ''
  noYes?: boolean
}

/** What a person would say to leave a chore as it is. Its steps stay when nothing is said of them. */
export function inputOf(chore: Chore): ChoreInput {
  const { id: _, standIn: __, finished: ___, doneAt: ____, steps: _____, ...input } = chore
  // Said also when there is none, so that Undo takes away what a change gave it.
  const { season = { from: 0, to: 0 }, daypart = '', missedOver = false, noYes = false } = chore
  return { ...input, season, daypart, missedOver, noYes }
}

/** What someone said of a chore's moment, over what it was. */
const momentOf = (input: ChoreInput, was?: Chore) => {
  const season = input.season ?? was?.season
  return {
    missedOver: (input.missedOver ?? was?.missedOver) || undefined,
    season: season?.from ? season : undefined,
    daypart: (input.daypart ?? was?.daypart) || undefined,
    noYes: (input.noYes ?? was?.noYes) || undefined,
  }
}

/** Who gets a new chore of an area when nobody says: its only holder, or else anyone. */
export function usualHolder(h: Household, areaId: string): string | null {
  const holders = h.areas.find((a) => a.id === areaId)?.holderIds ?? []
  return holders.length === 1 ? holders[0] : null
}

export function addChore(h: Household, id: string, input: ChoreInput, today = input.day): Change {
  const title = input.title.trim()
  if (!title) return nothing(h)
  const chore = withTurns({ ...input, ...momentOf(input), id, title, steps: stepsFrom(input.steps ?? []) })
  return {
    household: { ...h, chores: [...h.chores, onItsDay(h, chore, today)] },
    undo: (now) => ({ ...now, chores: now.chores.filter((c) => c.id !== id) }),
  }
}

export function changeChore(h: Household, choreId: string, input: ChoreInput, today = input.day): Change {
  const before = find(h, choreId)
  const title = input.title.trim()
  if (!before || before.finished || !title) return nothing(h)
  // Today's stand-in stays only when neither the holder nor the day is what changed.
  const standIn = before.holderId === input.holderId && before.day === input.day ? before.standIn : undefined
  const { doneAt, ride } = before
  const stars = input.stars ?? before.stars
  const notInHolidays = input.notInHolidays ?? before.notInHolidays
  const schoolDays = input.schoolDays ?? before.schoolDays
  return change(
    h,
    before,
    onItsDay(
      h,
      withTurns({
        ...input,
        ...momentOf(input, before),
        notInHolidays: notInHolidays || undefined,
        schoolDays: schoolDays?.length ? schoolDays : undefined,
        id: choreId,
        title,
        stars: stars || undefined,
        steps: input.steps ? stepsFrom(input.steps, before.steps) : before.steps,
        ...(doneAt && { doneAt }),
        ...(ride && { ride }),
        ...(standIn && { standIn }),
      }),
      today,
    ),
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

/** Who did something today, in the order of the home, and not how much. */
export const doers = (h: Household, today: Day) =>
  h.people.filter((p) => h.completions.some((c) => c.personId === p.id && dayOf(new Date(c.at)) === today))

/** Today's chores as one person sees them. With two homes, those of the one where they are, and what is theirs anyway. */
export function dayFor(h: Household, personId: string, today: Day) {
  const open = h.chores
    .map((c) => onItsDay(h, c, today))
    .filter(
      (c) =>
        !c.finished && ((!h.here && whose(c) === personId) || isHere(h, personId, c.day > today ? c.day : today)(c)),
    )
    .sort((a, b) => a.day.localeCompare(b.day))
  // The morning first; without a part of the day, the oldest first as they were.
  const due = open.filter((c) => c.day <= today).sort(byDaypart)
  return {
    mine: due.filter((c) => whose(c) === personId),
    anyones: due.filter((c) => whose(c) === null),
    others: due.filter((c) => whose(c) !== null && whose(c) !== personId),
    /** The next week, whoever it belongs to. */
    later: open.filter((c) => c.day > today && c.day <= addDays(today, 7)),
    done: h.completions.filter((c) => dayOf(new Date(c.at)) === today),
  }
}
