import { addChore, changeChore, inputOf, removeChore } from './chores'
import { addDays, daysBetween } from './days'
import { goesOn } from './homes'
import type { Change, Day, Household, Repeat } from './types'

/** What to bring to an appointment. Without any things there is no bag. */
export interface BagInput {
  title: string
  /** Who gets it ready, or null when it is anyone's. */
  person: string | null
  things: string[]
}

const staying = 'stay:'
/** Stands for the times someone goes to the other home, as the id of an appointment does. */
export const stayOf = (person: string) => `${staying}${person}`

export const bagOf = (h: Household, event: string) =>
  h.chores.find((c) => c.ride?.eventId === event && c.ride.way === 'bag' && !c.finished)

/** The next time someone goes to the other home, also today, and how long until the one after it. */
export function moveOf(h: Household, event: string, today: Day): { day: Day; repeat: Repeat } | undefined {
  if (!event.startsWith(staying)) return undefined
  const stay = h.people.find((p) => stayOf(p.id) === event)?.stay
  const day = stay?.runs && goesOn(stay, addDays(today, -1))
  if (!day) return undefined
  return { day, repeat: { days: daysBetween(day, goesOn(stay, day) ?? addDays(day, 7)), from: 'fixed' } }
}

/** Makes the bag be what `input` says; left out, it stays. The server does the same; see `pack` there. */
export function pack(
  h: Household,
  key: string,
  event: string,
  at: { day: Day; repeat?: Repeat; moved?: boolean } | undefined,
  input: BagInput | undefined,
  today: Day,
): Change {
  const before = bagOf(h, event)
  const none = { household: h, undo: (now: Household) => now }
  if (!input) return none
  if (!input.things.some((s) => s.trim())) return before ? removeChore(h, before.id) : none
  if (!at) return none
  const eve = addDays(at.day, -1)
  const day = eve < today && today <= at.day ? today : eve
  const { title, person: holderId, things: steps } = input
  const now = { title, holderId, steps, repeat: at.repeat }
  if (!before) return addChore(h, `${key}-bag`, { ...now, day, ride: { eventId: event, way: 'bag' } })
  const turns = holderId === before.holderId ? before.turns : undefined
  return changeChore(h, before.id, { ...inputOf(before), ...now, turns, day: at.moved ? day : before.day })
}
