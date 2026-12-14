import { ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { eventsOn } from '../household/calendars'
import type { Calendar } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Sheet, TextField } from '../ui/controls'
import { Face, FacePicker } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { usePassword } from './usePassword'

/** What the home's calendars have for today. */
export function Events() {
  const t = useMessages()
  const { household, person, shared, today } = useSession()
  const events = eventsOn(household, today)
  if (!events.length) return null
  return (
    <section aria-label={t.calendars} className="overflow-hidden rounded-card bg-card">
      <ul
        className={`divide-y divide-line wide:flex wide:flex-wrap wide:gap-px wide:divide-y-0 wide:bg-line ${shared ? 'text-lg' : ''}`}
      >
        {events.map(({ event, from, until, personId }) => {
          const whose = person(personId)
          return (
            <li
              key={event.id}
              className="flex min-h-14 items-center gap-3 px-4 py-2 wide:min-w-0 wide:flex-1 wide:basis-56 wide:bg-card"
            >
              <span className="flex min-w-0 flex-1 items-center gap-x-3 wide:block">
                <span className="w-20 shrink-0 text-sm text-soft wide:block wide:w-auto">
                  {from ?? (until ? t.untilTime(until) : t.allDay)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words">{event.title}</span>
                  {event.place && <span className="block truncate text-sm text-soft">{event.place}</span>}
                </span>
              </span>
              {whose && <Face person={whose} />}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** The calendars the home looks at, in the settings. An OpenTodo that shares none has no such place. */
export function Calendars() {
  const t = useMessages()
  const { addCalendar, household, person, shared } = useSession()
  const [open, setOpen] = useState<string>()
  const calendars = household.calendars
  if (shared || !calendars || !(calendars.length || addCalendar)) return null
  const opened = calendars.find((c) => c.id === open)
  const row = 'flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left'
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-sm font-medium text-soft">{t.calendars}</h2>
      <ul className="divide-y divide-line overflow-hidden rounded-card bg-card">
        {calendars.map((c) => {
          const whose = person(c.personId)
          return (
            <li key={c.id}>
              <button type="button" aria-haspopup="dialog" onClick={() => setOpen(c.id)} className={row}>
                <span className="min-w-0 flex-1 break-words">{c.name}</span>
                {whose && <Face person={whose} />}
                <ChevronRight aria-hidden className="size-4 shrink-0 text-soft" strokeWidth={1.75} />
              </button>
            </li>
          )
        })}
        {addCalendar && (
          <li>
            <button type="button" aria-haspopup="dialog" onClick={() => setOpen('new')} className={row}>
              <Plus aria-hidden className="size-5 shrink-0 text-soft" strokeWidth={1.75} />
              {t.newCalendar}
            </button>
          </li>
        )}
      </ul>
      {(opened || open === 'new') && <CalendarSheet calendar={opened} onClose={() => setOpen(undefined)} />}
    </section>
  )
}

function CalendarSheet({ calendar, onClose }: { calendar?: Calendar; onClose: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, addCalendar, household } = useSession()
  const [address, setAddress] = useState('')
  const [name, setName] = useState(calendar?.name ?? '')
  const [person, setPerson] = useState(calendar?.personId ?? null)
  const adding = usePassword()

  const save = () => {
    const input = { name: name.trim(), person }
    if (calendar) {
      const undo = act({ type: 'changeCalendar', calendar: calendar.id, ...input })
      if (undo) say(t.changed(input.name), undo)
      return onClose()
    }
    // OpenTodo reads it first, so a wrong address is said here, and can be corrected.
    adding.run(async () => {
      await addCalendar!({ address: address.trim(), ...input })
      say(t.added(input.name))
      onClose()
      return {}
    })
  }
  return (
    <Sheet title={calendar?.name ?? t.newCalendar} onClose={onClose}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        {!calendar && (
          <div>
            <TextField
              label={t.calendarAddress}
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
            <p className="mt-1.5 text-sm text-soft">{t.calendarHow}</p>
          </div>
        )}
        {calendar?.mine !== false && (
          <TextField
            label={t.calendarName}
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        )}
        <div>
          <h3 className="mb-1 text-sm font-medium text-soft">{t.whoseCalendar}</h3>
          <FacePicker
            label={t.whoseCalendar}
            people={household.people}
            chosen={person}
            onPick={setPerson}
            anyone={t.all}
          />
        </div>
        {adding.alert}
        <Button kind="main" type="submit" disabled={adding.busy || !name.trim() || (!calendar && !address.trim())}>
          {adding.busy ? t.wait : calendar ? t.save : t.add}
        </Button>
        {calendar?.mine && (
          <Button
            kind="quiet"
            onClick={() => {
              say(t.removed(calendar.name), act({ type: 'removeCalendar', calendar: calendar.id }))
              onClose()
            }}
          >
            {t.remove}
          </Button>
        )}
      </form>
    </Sheet>
  )
}
