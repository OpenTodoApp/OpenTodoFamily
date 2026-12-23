import { addChore, changeChore, inputOf, removeChore, whose } from './chores'
import { pack, type BagInput } from './bags'
import { addDays, daysBetween } from './days'
import { rideOf, ways, type RideInput } from './rides'
import type { Appointment, Change, Chore, Day, Household, Repeat } from './types'

export interface AppointmentInput {
  title: string
  place: string
  /** The first one when it repeats. */
  day: Day
  /** Empty for the whole day. */
  time: string
  repeat?: Repeat
  people: string[]
  /** Who brings them there and back; a way that is missing needs nobody. */
  rides: Omit<RideInput, 'day'>[]
  /** What they bring; left out, that stays as it is. */
  bag?: BagInput
}

/** How many days are between two times, or 0 when it is once, or as only OpenTodo can say. */
const every = (repeat?: Repeat) => (repeat && !repeat.rule && repeat.from === 'fixed' ? repeat.days : 0)

/** When it comes, from a day on. The server does the same; see `comesAgain` there. */
export function comesAgain({ day, repeat }: Pick<Appointment, 'day' | 'repeat'>, from: Day): Day {
  const days = every(repeat)
  return !days || day >= from ? day : addDays(day, Math.ceil(daysBetween(day, from) / days) * days)
}

export const isOn = (a: Appointment, day: Day) => day >= a.day && comesAgain(a, day) === day

/** The day to keep when someone moves the one of `shown` to `day`: the whole row of days moves with it. */
export function firstOf(a: Appointment, shown: Day, day: Day, repeat?: Repeat): Day {
  return every(repeat) && every(repeat) === every(a.repeat) ? addDays(a.day, daysBetween(shown, day)) : day
}

/** Who goes on one day: whoever stands in does so on the chore's own day only. */
export const goerOn = (ride: Chore, day: Day) => (ride.day === day ? whose(ride) : ride.holderId)

const nothing = (household: Household): Change => ({ household, undo: (h) => h })

function made(h: Household, id: string, input: AppointmentInput): Appointment | undefined {
  const title = input.title.trim().replace(/\s+/g, ' ')
  if (!title || !input.day) return undefined
  const people = input.people.filter((p) => h.people.some((o) => o.id === p))
  const [place, time] = [input.place.trim(), input.time]
  return { id, title, day: input.day, people, ...(place && { place }), ...(time && { time }), ...(input.repeat && { repeat: input.repeat }) } // prettier-ignore
}

/** Makes the chores of an appointment be what `input` says. */
function bring(h: Household, key: string, a: Appointment, input: AppointmentInput, today: Day, moved: boolean): Change {
  const next = comesAgain(a, today)
  const undos: Change['undo'][] = []
  let now = h
  const then = (change: Change) => {
    undos.unshift(change.undo)
    now = change.household
  }
  for (const way of ways) {
    const chore = rideOf(h, a.id, way)
    const wanted = input.rides.find((r) => r.way === way)
    if (!wanted) {
      if (chore) then(removeChore(now, chore.id))
      continue
    }
    const { title, person } = wanted
    const { repeat } = input
    if (!chore) {
      then(addChore(now, `${key}-${way}`, { title, day: next, holderId: person, repeat, ride: { eventId: a.id, way } }))
      continue
    }
    const who = whose(chore) === person ? {} : { holderId: person, turns: undefined }
    then(changeChore(now, chore.id, { ...inputOf(chore), ...who, title, repeat, day: moved ? next : chore.day }))
  }
  then(pack(now, key, a.id, { day: next, repeat: input.repeat, moved }, input.bag, today))
  return { household: now, undo: (later) => undos.reduce((x, undo) => undo(x), later) }
}

export function addAppointment(h: Household, id: string, input: AppointmentInput, today: Day): Change {
  const a = made(h, id, input)
  if (!a) return nothing(h)
  const rides = bring({ ...h, appointments: [...h.appointments, a] }, id, a, input, today, false)
  return {
    household: rides.household,
    undo: (now) => {
      const without = rides.undo(now)
      return { ...without, appointments: without.appointments.filter((o) => o.id !== id) }
    },
  }
}

export function changeAppointment(h: Household, key: string, id: string, input: AppointmentInput, today: Day): Change {
  const before = h.appointments.find((a) => a.id === id)
  const a = before && made(h, id, input)
  if (!a) return nothing(h)
  const put = (x: Household, to: Appointment) => ({
    ...x,
    appointments: x.appointments.map((o) => (o.id === id ? to : o)),
  })
  const moved = comesAgain(before, today) !== comesAgain(a, today)
  const rides = bring(put(h, a), key, a, input, today, moved)
  return { household: rides.household, undo: (now) => put(rides.undo(now), before) }
}

export function removeAppointment(h: Household, id: string): Change {
  const before = h.appointments.find((a) => a.id === id)
  if (!before) return nothing(h)
  const rides = h.chores.filter((c) => c.ride?.eventId === id && !c.finished)
  return {
    household: {
      ...h,
      appointments: h.appointments.filter((a) => a !== before),
      chores: h.chores.filter((c) => !rides.includes(c)),
    },
    undo: (now) => ({ ...now, appointments: [...now.appointments, before], chores: [...now.chores, ...rides] }),
  }
}
