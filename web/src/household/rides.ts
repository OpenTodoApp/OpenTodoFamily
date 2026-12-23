import { addChore, changeChore, inputOf, removeChore, whose } from './chores'
import { moveOf, pack, type BagInput } from './bags'
import { addDays, dayOf } from './days'
import type { CalendarEvent, Change, Chore, Day, Household } from './types'

/** To an appointment, and back from it. */
export const ways = ['there', 'back'] as const
export type Way = (typeof ways)[number]

export interface RideInput {
  way: Way
  title: string
  day: Day
  /** Null when it is anyone's. */
  person: string | null
}

export const rideOf = (h: Household, event: string, way: Way): Chore | undefined =>
  h.chores.find((c) => c.ride?.eventId === event && c.ride.way === way && !c.finished)

/** When one goes: the time is missing when it is the whole day. */
export function rideAt(event: CalendarEvent, way: Way | 'bag'): { day: Day; time?: string } {
  // The bag is ready the day before: the time would only confuse.
  if (way === 'bag') return { day: rideAt(event, 'there').day }
  const at = way === 'there' ? event.from : event.to
  // A whole day ends where the next one begins.
  if (at.length === 10) return { day: way === 'there' || at <= event.from ? event.from : addDays(at, -1) }
  // Nobody said when it ends.
  if (way === 'back' && event.from === event.to) return { day: event.to.slice(0, 10) }
  const when = new Date(at)
  const time = `${when.getHours()}:${String(when.getMinutes()).padStart(2, '0')}`
  // At midnight it is still the evening before.
  return { day: way === 'back' && time === '0:00' ? addDays(dayOf(when), -1) : dayOf(when), time }
}

/** Says who goes each way, and what they bring. A way that is not in `rides` has no chore. */
export function setRides(
  h: Household,
  id: string,
  event: string,
  rides: RideInput[],
  bag: BagInput | undefined,
  today: Day,
): Change {
  const changes: Change[] = []
  let now = h
  const then = (change: Change) => {
    changes.unshift(change)
    now = change.household
  }
  for (const way of ways) {
    const chore = rideOf(h, event, way)
    const wanted = rides.find((r) => r.way === way)
    if (!wanted) {
      if (chore) then(removeChore(now, chore.id))
    } else if (!chore) {
      const { title, day, person } = wanted
      then(addChore(now, `${id}-${way}`, { title, day, holderId: person, ride: { eventId: event, way } }))
    } else if (whose(chore) !== wanted.person) {
      then(changeChore(now, chore.id, { ...inputOf(chore), holderId: wanted.person }))
    }
  }
  const of = h.events.find((e) => e.id === event)
  then(pack(now, id, event, of ? { day: rideAt(of, 'bag').day } : moveOf(h, event, today), bag, today))
  return { household: now, undo: (later) => changes.reduce((x, c) => c.undo(x), later) }
}
