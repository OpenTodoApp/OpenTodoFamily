import { Users } from 'lucide-react'
import { useState } from 'react'
import { firstOf } from '../household/appointments'
import { whose } from '../household/chores'
import { rideOf, ways, type Way } from '../household/rides'
import type { Appointment, Day, Repeat } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { TextField } from '../ui/fields'
import { Face, FaceButton, FacePicker } from '../ui/Face'
import { Field, quiet } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { appointmentWords } from './appointmentWords'
import { bagOf } from '../household/bags'
import { BagField, thingsOf } from './Bag'
import { bagWords } from './bagWords'
import { useSession } from './context'

/** Adds an appointment on a day, or changes the one it is given, which was opened on that day. */
export default function AppointmentSheet({
  appointment,
  start,
  day: shown,
  onClose,
}: {
  appointment?: Appointment
  /** What is known of a new one. */
  start?: Omit<Appointment, 'id'> & { rides: Partial<Record<Way, string | null>> }
  day: Day
  onClose: () => void
}) {
  const m = useMessages()
  const t = { ...m, ...appointmentWords(m.lang) }
  const say = useSay()
  const { act, allowed, household } = useSession()
  const from = appointment ?? start
  const [title, setTitle] = useState(from?.title ?? '')
  const [people, setPeople] = useState(from?.people ?? [])
  const [day, setDay] = useState(shown)
  const [time, setTime] = useState(from?.time ?? '')
  const [place, setPlace] = useState(from?.place ?? '')
  const [repeat, setRepeat] = useState(from?.repeat)
  const [who, setWho] = useState<Partial<Record<Way, string | null>>>(() => {
    if (start) return start.rides
    const now = (way: Way) => {
      const ride = appointment && rideOf(household, appointment.id, way)
      return ride && whose(ride)
    }
    return { there: now('there'), back: now('back') }
  })
  // Two more questions, for whoever has them: most appointments are gone to alone.
  const [going, setGoing] = useState(who.there !== undefined || who.back !== undefined)

  const [things, setThings] = useState(appointment && thingsOf(household, appointment.id))

  const keyOf = (r?: Repeat) => (r ? (r.rule ?? `${r.days}`) : '')
  const repeats: (Repeat | undefined)[] = [undefined, { days: 7, from: 'fixed' }, { days: 14, from: 'fixed' }]
  if (!repeats.some((r) => keyOf(r) === keyOf(from?.repeat))) repeats.push(from?.repeat)

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !day) return
    const names = household.people.filter((p) => people.includes(p.id)).map((p) => p.name)
    const whom = names.length ? new Intl.ListFormat(m.lang).format(names) : undefined
    const rides = ways.flatMap((way) => {
      const person = who[way]
      return person === undefined ? [] : [{ way, title: t.goesChore[way](title.trim(), whom), person }]
    })
    const first = appointment ? firstOf(appointment, shown, day, repeat) : day
    const packs = appointment && bagOf(household, appointment.id)
    const usual = (of: string[] = []) => (of.length === 1 ? of[0] : null)
    const given = packs && packs.holderId !== usual(appointment?.people)
    const bag = allowed('chores') &&
      things !== undefined && {
        title: bagWords(m.lang).bag(title.trim()),
        person: given ? packs.holderId : usual(people),
        things: things.split('\n'),
      }
    const plan = { title, place, day: first, time, repeat, people, rides, ...(bag && { bag }) }
    const undo = act(
      appointment ? { type: 'changeAppointment', appointment: appointment.id, plan } : { type: 'addAppointment', plan },
    )
    if (undo) say(appointment ? t.changed(title.trim()) : t.added(title.trim()), undo)
    onClose()
  }

  return (
    <Sheet title={appointment?.title ?? t.newAppointment} onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-5">
        <TextField
          label={t.what}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoComplete="off"
          autoFocus={!appointment}
          maxLength={120}
        />
        <Field name={t.whose}>
          <div role="group" aria-label={t.whose} className="flex flex-wrap gap-1">
            <FaceButton
              aria-pressed={people.length === 0}
              onClick={() => setPeople([])}
              name={t.all}
              face={
                <span className="grid size-11 place-items-center rounded-full border border-dashed border-edge text-soft">
                  <Users aria-hidden className="size-[50%]" strokeWidth={1.75} />
                </span>
              }
            />
            {household.people.map((p) => (
              <FaceButton
                key={p.id}
                aria-pressed={people.includes(p.id)}
                onClick={() => setPeople(people.includes(p.id) ? people.filter((o) => o !== p.id) : [...people, p.id])}
                name={p.name}
                face={<Face person={p} size="m" hidden />}
              />
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <TextField label={t.when} type="date" value={day} onChange={(e) => setDay(e.target.value)} />
          <TextField label={t.time} type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
        <Field name={t.repeats}>
          <Chips
            label={t.repeats}
            value={keyOf(repeat)}
            onChange={(key) => setRepeat(repeats.find((r) => keyOf(r) === key))}
            options={repeats.map((r) => ({
              value: keyOf(r),
              label: !r ? t.once : r.rule ? t.asInOpenTodo : t.everyDays(r.days),
            }))}
          />
          {appointment?.repeat && <p className="text-sm text-soft">{t.allOfThem}</p>}
        </Field>
        <TextField
          label={t.where}
          value={place}
          onChange={(e) => setPlace(e.target.value)}
          autoComplete="off"
          maxLength={120}
        />
        {allowed('chores') &&
          (going ? (
            ways.map((way) => (
              <Field key={way} name={t.goes[way]()}>
                <FacePicker
                  label={t.goes[way]()}
                  people={household.people.filter((p) => people.length !== 1 || p.id !== people[0])}
                  anyone={t.anyone}
                  chosen={who[way]}
                  // A second tap takes the choice away: nobody has to go.
                  onPick={(id) => setWho({ ...who, [way]: who[way] === id ? undefined : id })}
                />
              </Field>
            ))
          ) : (
            <button type="button" onClick={() => setGoing(true)} className={quiet}>
              {t.going}
            </button>
          ))}
        {allowed('chores') && <BagField value={things} onChange={setThings} />}
        <Button kind="main" type="submit" disabled={!title.trim() || !day}>
          {appointment ? t.save : t.add}
        </Button>
        {appointment && (
          <Button
            kind="quiet"
            onClick={() => {
              say(t.removed(appointment.title), act({ type: 'removeAppointment', appointment: appointment.id }))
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
