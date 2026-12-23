import { lazy, Suspense, useState } from 'react'
import type { OnDay } from '../household/calendars'
import { goerOn } from '../household/appointments'
import { dayOf } from '../household/days'
import { bagOf } from '../household/bags'
import { rideOf, ways } from '../household/rides'
import { useMessages } from '../i18n'
import { Face } from '../ui/Face'
import { useSession } from './context'

const EventSheet = lazy(() => import('./EventSheet'))
const AppointmentSheet = lazy(() => import('./AppointmentSheet'))

/** A time or a meal, and what it is: side by side, or above it in the narrow column of a shared screen. */
export const timed = 'flex min-w-0 flex-1 items-center gap-x-3 lg:in-data-shared:block'
export const time = 'w-20 shrink-0 text-sm break-words text-soft lg:in-data-shared:block lg:in-data-shared:w-auto'

const line = 'flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left'

/** What the home's calendars have for a day. */
export function Events({ events }: { events: OnDay[] }) {
  const t = useMessages()
  const { household, person, allowed, helper } = useSession()
  const [open, setOpen] = useState<string>()
  if (!events.length) return null
  const opened = events.find((e) => e.event.id === open)
  return (
    <>
      <ul aria-label={t.calendars} className="divide-y divide-line">
        {events.map(({ event, from, until, personId, people, appointment }) => {
          const owners = (people.length ? people : [personId]).map(person).filter((p) => !!p)
          const day = dayOf(new Date(event.from.length > 10 ? event.from : `${event.from}T00:00`))
          const rides = ways.flatMap((way) => {
            const ride = rideOf(household, event.id, way)
            return ride ? [t.goes[way](person(goerOn(ride, day))?.name)] : []
          })
          const bag = bagOf(household, event.id)?.steps
          if (bag) rides.push(t.bring(bag.map((s) => s.title)))
          const inside = (
            <>
              <span className={timed}>
                <span className={time}>{from ?? (until ? t.untilTime(until) : t.allDay)} </span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words">{event.title} </span>
                  {event.place && <span className="block truncate text-sm text-soft">{event.place} </span>}
                  {rides.map((ride) => (
                    <span key={ride} className="block text-sm break-words text-link">
                      {ride}{' '}
                    </span>
                  ))}
                </span>
              </span>
              {owners.length > 0 && (
                <span className="flex shrink-0 -space-x-2">
                  {owners.map((p) => (
                    <Face key={p.id} person={p} />
                  ))}
                </span>
              )}
            </>
          )
          // Nobody is brought to a day of bins.
          const opens = appointment ? !helper : allowed('chores') && (event.from.length > 10 || personId)
          return (
            <li key={event.id}>
              {opens ? (
                <button type="button" aria-haspopup="dialog" onClick={() => setOpen(event.id)} className={line}>
                  {inside}
                </button>
              ) : (
                <div className={line}>{inside}</div>
              )}
            </li>
          )
        })}
      </ul>
      {opened && (
        <Suspense>
          {opened.appointment ? (
            <AppointmentSheet
              appointment={opened.appointment}
              day={opened.event.from.slice(0, 10)}
              onClose={() => setOpen(undefined)}
            />
          ) : (
            <EventSheet {...opened} onClose={() => setOpen(undefined)} />
          )}
        </Suspense>
      )}
    </>
  )
}
