import { comesAgain, isOn } from './appointments'
import { addDays, dayOf } from './days'
import type { Appointment, Calendar, CalendarEvent, Change, Chore, Day, Household } from './types'

const nothing = (household: Household): Change => ({ household, undo: (h) => h })

/** An event as it is on one day, with the times that fall on it: none of them for a whole day. */
export interface OnDay {
  event: CalendarEvent
  from?: string
  until?: string
  personId: string | null
  /** Whose it is, when the home itself wrote it down. */
  people: string[]
  /** It is the home's own, and can be changed here. */
  appointment?: Appointment
}

const clock = (at: Date) => `${at.getHours()}:${String(at.getMinutes()).padStart(2, '0')}`

/** An appointment as one of a calendar, on one of its days. How long it takes, nobody says. */
export const eventOf = ({ id, title, place, time }: Appointment, day: Day): CalendarEvent => ({
  id,
  calendarId: '',
  title,
  place,
  from: time ? `${day}T${time}` : day,
  to: time ? `${day}T${time}` : addDays(day, 1),
})

/** What a chore brings someone to. */
export function eventFor(h: Household, { ride, day }: Chore): CalendarEvent | undefined {
  if (!ride) return undefined
  const own = h.appointments.find((a) => a.id === ride.eventId)
  return own ? eventOf(own, comesAgain(own, day)) : h.events.find((e) => e.id === ride.eventId)
}

/** What a day has in the home's calendars: whole days first, then by time. */
export function eventsOn(h: Household, day: Day): OnDay[] {
  const all = h.events.flatMap((event): (OnDay & { order: number })[] => {
    const people: string[] = []
    const personId = h.calendars?.find((c) => c.id === event.calendarId)?.personId ?? null
    if (event.from.length === day.length) {
      const on = event.from <= day && (day < event.to || day === event.from)
      return on ? [{ event, personId, people, order: -1 }] : []
    }
    const [from, to] = [new Date(event.from), new Date(event.to)]
    const [first, last] = [dayOf(from), dayOf(to)]
    const midnight = clock(to) === '0:00'
    if (first === day) return [{ event, personId, people, from: clock(from), order: from.getTime() }]
    if (first > day || last < day || (last === day && midnight)) return []
    return [{ event, personId, people, until: last === day ? clock(to) : undefined, order: -1 }]
  })
  for (const a of h.appointments) {
    if (!isOn(a, day)) continue
    const event = eventOf(a, day)
    const at = a.time ? new Date(event.from) : undefined
    all.push({
      event,
      appointment: a,
      people: a.people,
      personId: a.people.length === 1 ? a.people[0] : null,
      from: at && clock(at),
      order: at ? at.getTime() : -1,
    })
  }
  return all.sort((a, b) => a.order - b.order).map(({ order: _, ...e }) => e)
}

export interface CalendarInput {
  name: string
  person: string | null
}

const put = (h: Household, calendar: Calendar): Household => ({
  ...h,
  calendars: h.calendars?.map((c) => (c.id === calendar.id ? calendar : c)) ?? null,
})

/** Says whose a calendar is. Only whoever added it can give it another name. */
export function changeCalendar(h: Household, id: string, { name, person }: CalendarInput): Change {
  const before = h.calendars?.find((c) => c.id === id)
  const after = before && { ...before, name: before.mine ? name.trim() : before.name, personId: person }
  if (!after?.name || (after.name === before!.name && after.personId === before!.personId)) return nothing(h)
  return { household: put(h, after), undo: (now) => put(now, before!) }
}

export function removeCalendar(h: Household, id: string): Change {
  const before = h.calendars?.find((c) => c.id === id)
  if (!before?.mine) return nothing(h)
  const events = h.events.filter((e) => e.calendarId === id)
  return {
    household: {
      ...h,
      calendars: h.calendars!.filter((c) => c !== before),
      events: h.events.filter((e) => e.calendarId !== id),
    },
    undo: (now) => ({ ...now, calendars: [...(now.calendars ?? []), before], events: [...now.events, ...events] }),
  }
}
