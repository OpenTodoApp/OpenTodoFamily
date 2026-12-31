import { Cake, Check, ChevronLeft, ChevronRight, CircleQuestionMark, Plus, Star } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { goerOn } from '../household/appointments'
import { eventsOn, type OnDay } from '../household/calendars'
import { coming } from '../household/dates'
import { addDays, addMonth, daysBetween, mondayOf } from '../household/days'
import { inSharedOrder } from '../household/order'
import { bagOf } from '../household/bags'
import { whose } from '../household/chores'
import { mealAt, mealsOf } from '../household/meals'
import { pictureOf } from '../household/pictures'
import { rideOf, ways } from '../household/rides'
import type { CalendarEvent, Day, Household, Person } from '../household/types'
import { useMessages } from '../i18n'
import { ChoreDrawing } from '../ui/ChorePicture'
import { chip, IconButton } from '../ui/controls'
import { DishDrawing } from '../ui/DishDrawing'
import { Face } from '../ui/Face'
import { Segmented } from '../ui/Segmented'
import { appointmentWords } from './appointmentWords'
import { useChoreRows } from './chores'
import { useMayOpen, useSession } from './context'
import { useDateName } from './Dates'
import { Gone } from './Gone'
import { useTimeLabel } from './timeFormat'

const AppointmentSheet = lazy(() => import('./AppointmentSheet'))
const ByPerson = lazy(() => import('./ByPerson'))
const EventSheet = lazy(() => import('./EventSheet'))
const StaysOn = lazy(() => import('./homes').then((m) => ({ default: m.StaysOn })))
const DateSheet = lazy(() => import('./DateSheet'))
const MealSheet = lazy(() => import('./MealSheet').then((m) => ({ default: m.MealSheet })))

/** Whether this device shows meals and chores too; at first where the days are one below the other. Beside each other
 * people have little room, so there each device says so by itself. */
const allKey = (columns: boolean) => `family-calendar-all${columns ? '-people' : ''}`
const readAll = (columns: boolean) => {
  const narrow = !columns && !matchMedia('(min-width: 37.5rem)').matches
  try {
    const saved = localStorage.getItem(allKey(columns))
    return saved ? saved === '1' : narrow
  } catch {
    return narrow
  }
}
const keepAll = (columns: boolean, on: boolean) => {
  try {
    localStorage.setItem(allKey(columns), on ? '1' : '0')
  } catch {
    /* until the page is closed */
  }
}

const days = (from: Day, count: number) => Array.from({ length: count }, (_, i) => addDays(from, i))

/** The household with what the other calendars have around a day; it only has those of these days by itself. */
function useAround(from: Day): { household: Household; failed: boolean } {
  const { household, eventsFrom, today } = useSession()
  const [got, setGot] = useState<Record<Day, CalendarEvent[] | 'failed'>>({})
  const there = got[from]
  const ask = !!eventsFrom && !!household.calendars?.length && !there
  useEffect(() => {
    if (!ask) return
    let left = false
    const put = (events: CalendarEvent[] | 'failed') => !left && setGot((g) => ({ ...g, [from]: events }))
    eventsFrom!(from).then(put, () => put('failed'))
    return () => {
      left = true
    }
  }, [ask, eventsFrom, from])
  if (!Array.isArray(there)) return { household, failed: there === 'failed' }
  // Of these days the household knows better: it is told of every change.
  const known = (e: CalendarEvent) => e.from.slice(0, 10) >= today && e.from.slice(0, 10) <= addDays(today, 6)
  const has = new Set(household.events.map((e) => e.id))
  const events = [...household.events, ...there.filter((e) => !known(e) && !has.has(e.id))]
  return { household: { ...household, events }, failed: false }
}

const hueOf = (p?: Person) =>
  ({ '--mine': p ? `var(--${p.hue})` : 'var(--well)', '--on-mine': p ? `var(--on-${p.hue})` : 'var(--ink)' }) as React.CSSProperties // prettier-ignore

type Open =
  { meal: string; day: Day } | { appointment?: string; day: Day; person?: string } | { event: OnDay } | { date: string }

/** Below, beside the places. The calendar hears it, as it knows which day is open; the apps' own + says the same. */
export function NewAppointment() {
  const t = useMessages()
  const { household } = useSession()
  if (household.missing.includes('people')) return null
  const add = () => dispatchEvent(new CustomEvent('family-intent', { detail: { kind: 'newChore' } }))
  return <IconButton icon={Plus} label={t.newAppointment} kind="main" size="l" onClick={add} className="self-center" />
}

/**
 * The home's own calendar with those it reads: a day at a time on a phone, seven side by side where there is room, a month, or a week with a column for each person.
 */
export default function Calendar({ at }: { at?: string }) {
  const m = useMessages()
  const timeLabel = useTimeLabel()
  const t = { ...m, ...appointmentWords(m.lang) }
  const { household: home, person, store, today } = useSession()
  const nameOf = useDateName()
  const mayOpen = useMayOpen()
  const month = at === 'month'
  const columns = at === 'people'
  const [day, setDay] = useState(today)
  const [only, setOnly] = useState<string>()
  const [open, setOpen] = useState<Open>()
  const monday = mondayOf(day)
  const grid = mondayOf(`${day.slice(0, 8)}01`)
  const { household, failed } = useAround(month ? grid : monday)
  const dates = coming(household, today)
  const rows = useChoreRows()
  const [alls, setAlls] = useState({ days: readAll(false), people: readAll(true) })
  const all = columns ? alls.people : alls.days

  useEffect(() => {
    const add = (e: Event) => {
      if ((e as CustomEvent<{ kind?: string }>).detail?.kind === 'newChore') setOpen({ day })
    }
    addEventListener('family-intent', add)
    return () => removeEventListener('family-intent', add)
  }, [day])

  const ownersOf = (e: OnDay) => (e.people.length ? e.people : [e.personId]).map(person).filter((p) => !!p)
  const ridesOf = (e: OnDay, on: Day) =>
    ways.flatMap((way) => {
      const ride = rideOf(household, e.event.id, way)
      return ride ? [{ way, who: person(goerOn(ride, on)) }] : []
    })
  const isFor = (e: OnDay, on: Day) =>
    !only || [...ownersOf(e), ...ridesOf(e, on).map((r) => r.who)].some((p) => p?.id === only)
  const step = (by: number) => setDay(month ? (by > 0 ? addMonth(day) : monthBefore(day)) : addDays(day, 7 * by))

  /** What a day has, in a few words, for whoever cannot see the dots. */
  const label = (d: Day, count: number) => `${t.date(d)}${count ? `, ${count}` : ''}`
  const number = (d: Day, className: string) => (
    <span
      aria-hidden
      className={`grid place-items-center rounded-full font-semibold ${className} ${d === today ? 'bg-act text-on-act' : ''}`}
    >
      {Number(d.slice(8))}
    </span>
  )
  const dots = (events: OnDay[]) => (
    <span aria-hidden className="flex h-1.5 gap-0.5">
      {events.slice(0, 3).map((e) => {
        const [first] = ownersOf(e)
        return (
          <span
            key={e.event.id}
            className="size-1.5 rounded-full"
            style={{ background: first ? `var(--on-${first.hue})` : 'var(--edge)' }}
          />
        )
      })}
    </span>
  )

  const openEvent = (e: OnDay, on: Day) =>
    setOpen(e.appointment ? { appointment: e.appointment.id, day: on } : { event: e })

  const entry = (e: OnDay, on: Day) => {
    const owners = ownersOf(e)
    const rides = ridesOf(e, on)
    const bag = bagOf(household, e.event.id)?.steps
    const names = owners.map((p) => p.name).join(', ')
    const meal = mealAt(home, e.event.title, on)
    const opens = mayOpen(e)
    const inside = (
      <>
        <span className="w-12 shrink-0 pt-0.5 text-sm font-semibold tabular-nums empty:hidden wide:w-auto wide:pt-0 wide:font-normal">
          {e.from ? (
            timeLabel(e.from)
          ) : e.until ? (
            t.untilTime(timeLabel(e.until))
          ) : (
            <span className="sr-only wide:not-sr-only">{t.allDay}</span>
          )}{' '}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 wide:w-full">
          <span className="leading-snug font-semibold break-words hyphens-auto wide:leading-tight">
            {e.event.title}{' '}
          </span>
          {meal && <span className="text-sm break-words">{meal.dish} </span>}
          <span className="text-sm break-words empty:hidden">{[names, e.event.place].filter(Boolean).join(' · ')}</span>
          {bag && <span className="line-clamp-3 text-sm break-words">{t.bring(bag.map((s) => s.title))} </span>}
          {rides.length > 0 && (
            <span className="flex flex-wrap gap-1.5 pt-1">
              {rides.map(({ way, who }) => (
                <span
                  key={way}
                  className={`flex min-w-0 items-center gap-1.5 rounded-2xl border bg-card py-1 pr-2.5 pl-1 text-sm leading-tight text-ink wide:border-0 wide:bg-transparent wide:max-w-full wide:p-0 wide:text-inherit ${who ? 'border-line' : 'border-dashed border-edge'}`}
                >
                  {who ? (
                    <span aria-hidden className="shrink-0 wide:hidden [&>*]:size-6">
                      <Face person={who} hidden />
                    </span>
                  ) : (
                    <CircleQuestionMark
                      aria-hidden
                      className="size-6 shrink-0 p-0.5 text-soft wide:hidden"
                      strokeWidth={1.75}
                    />
                  )}
                  <span className="min-w-0 break-words hyphens-auto">{t.goes[way](who?.name)} </span>
                </span>
              ))}
            </span>
          )}
        </span>
        <span aria-hidden className="flex shrink-0 -space-x-2 empty:hidden wide:hidden">
          {owners.map((p) => (
            <Face key={p.id} person={p} hidden />
          ))}
        </span>
      </>
    )
    const classes = `flex min-h-14 w-full items-start gap-3 rounded-3xl bg-(--mine) px-4 py-3 text-left text-(--on-mine) wide:min-h-0 wide:flex-col wide:gap-1 wide:rounded-2xl wide:p-2 wide:in-data-shared:p-1.5 wide:in-data-shared:tracking-tight ${isFor(e, on) ? '' : 'wide:opacity-25'}`
    const style = hueOf(owners.length === 1 ? owners[0] : undefined)
    return (
      <li key={`${e.event.id} ${on}`} className="w-full">
        {opens ? (
          <button
            type="button"
            aria-haspopup="dialog"
            className={classes}
            style={style}
            onClick={() => openEvent(e, on)}
          >
            {inside}
          </button>
        ) : (
          <div className={classes} style={style}>
            {inside}
          </div>
        )}
      </li>
    )
  }

  /** What a day has besides appointments: what there is to eat, and its chores. Who takes whom, and what to bring, the
   * appointment says itself. */
  const restOf = (d: Day) => {
    if (!all) return []
    const meals = mealsOf(home, d).flatMap((x) => (x.meal ? [{ ...x, meal: x.meal }] : []))
    const chores = d < today ? [] : home.chores.filter((c) => !c.finished && !c.ride && c.day === d)
    return [
      ...meals.map(({ id, name, meal }) => ({
        key: `meal ${id}`,
        drawing: <DishDrawing dish={meal.dish} className="size-9" />,
        title: meal.dish,
        below: name,
        who: person(meal.cookId),
        onOpen: () => setOpen({ meal: id, day: d }),
      })),
      ...chores.map((c) => {
        const room = home.areas.find((a) => a.id === c.areaId)?.name
        return {
          key: c.id,
          drawing: <ChoreDrawing picture={pictureOf(c, room)} className="size-9" />,
          title: c.title,
          below: room,
          who: person(whose(c)),
          onOpen: () => rows.open(c),
        }
      }),
    ]
  }

  const people = inSharedOrder(household.people)
  // One list for both: a phone starts at the chosen day, a wide screen shows Monday to Sunday.
  const listed = month ? [day] : days(monday, daysBetween(monday, day) + 7)
  const opened = open && 'day' in open && !('meal' in open) ? open : undefined
  const appointment = home.appointments.find((a) => a.id === (opened?.appointment && store.idNow(opened.appointment)))
  const date = open && 'date' in open ? home.dates.find((d) => d.id === open.date) : undefined
  const withMeals = (
    <button
      type="button"
      aria-pressed={all}
      onClick={() => {
        keepAll(columns, !all)
        setAlls({ ...alls, [columns ? 'people' : 'days']: !all })
      }}
      className={`${chip} px-3! sm:px-4! ${columns ? 'wide:-order-1' : ''}`}
    >
      {all ? (
        <Check aria-hidden className="size-4" strokeWidth={2.5} />
      ) : (
        <Plus aria-hidden className="size-4" strokeWidth={2} />
      )}
      {t.mealsAndChores}
    </button>
  )
  return rows.around(
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
        <h2 aria-live="polite" className="mr-auto wide:-order-2 pl-1 text-lg font-semibold first-letter:uppercase">
          {t.month(day)}
        </h2>
        {people.length > 1 && !month && !columns && (
          <div role="group" aria-label={t.whose} className="mr-2 hidden wide:flex">
            {people.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={only === p.id}
                aria-label={t.onlyOf(p.name)}
                onClick={() => setOnly(only === p.id ? undefined : p.id)}
                className={`grid size-11 place-items-center rounded-full ${only && only !== p.id ? 'opacity-40' : ''}`}
              >
                <Face person={p} hidden />
              </button>
            ))}
          </div>
        )}
        <IconButton icon={ChevronLeft} label={month ? t.before : t.weekBefore} onClick={() => step(-1)} />
        <IconButton icon={ChevronRight} label={month ? t.after : t.weekAfter} onClick={() => step(1)} />
        <Segmented
          label={t.calendar}
          current={month ? 'month' : columns ? 'people' : 'week'}
          views={[
            { value: 'week', href: '#/calendar', text: t.week },
            ...(people.length > 1 ? [{ value: 'people', href: '#/calendar/people', text: t.people1 }] : []),
            { value: 'month', href: '#/calendar/month', text: t.month1 },
          ]}
          className="mr-1 flex-auto wide:flex-none"
        />
        {withMeals}
      </div>
      <Gone list="people" />
      {failed && (
        <p role="status" className="px-1 text-sm text-soft">
          {t.noNews}
        </p>
      )}
      {!columns && (
        <div className={`rounded-card bg-card p-1.5 ${month ? '' : 'wide:hidden'}`}>
          {month && (
            <div aria-hidden className="grid grid-cols-7 pb-1 text-center text-xs text-soft">
              {days(monday, 7).map((d) => (
                <span key={d}>{t.shortDay(d).name}</span>
              ))}
            </div>
          )}
          <div className="grid grid-cols-7 gap-0.5">
            {days(month ? grid : monday, month ? 42 : 7).map((d) => {
              const events = eventsOn(household, d)
              const others = month && d.slice(0, 7) !== day.slice(0, 7)
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={d === day}
                  aria-current={d === today ? 'date' : undefined}
                  onClick={() => setDay(d)}
                  className={`flex min-w-0 flex-col items-center gap-1 rounded-xl py-1.5 aria-pressed:bg-well ${month ? 'min-h-12 wide:min-h-24 wide:items-stretch wide:px-1' : 'min-h-18'} ${others ? 'text-soft' : ''}`}
                >
                  <span className="sr-only">{label(d, events.length)}</span>
                  {!month && (
                    <span aria-hidden className="text-xs text-soft">
                      {t.shortDay(d).name}
                    </span>
                  )}
                  {number(d, 'size-7.5 wide:self-center')}
                  {month ? (
                    <>
                      <span className="wide:hidden">{dots(events)}</span>
                      {events.slice(0, 2).map((e) => {
                        const owners = ownersOf(e)
                        return (
                          <span
                            key={e.event.id}
                            aria-hidden
                            className="hidden truncate rounded-md bg-(--mine) px-1.5 py-0.5 text-left text-sm text-(--on-mine) wide:block"
                            style={hueOf(owners.length === 1 ? owners[0] : undefined)}
                          >
                            {e.event.title}
                          </span>
                        )
                      })}
                      {events.length > 2 && (
                        <span aria-hidden className="hidden px-1.5 text-left text-sm text-soft wide:block">
                          {t.andMore(events.length - 2)}
                        </span>
                      )}
                    </>
                  ) : (
                    dots(events)
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
      {columns ? (
        <Suspense>
          <ByPerson
            household={household}
            days={days(monday, 7)}
            dates={dates}
            ownersOf={ownersOf}
            ridesOf={ridesOf}
            besides={restOf}
            onAdd={(d, who) => setOpen({ day: d, person: who })}
            onOpen={openEvent}
            onDate={(date) => setOpen({ date })}
          />
        </Suspense>
      ) : (
        <div
          className={`flex flex-col gap-5 ${month ? '' : 'wide:grid wide:grid-cols-7 wide:items-stretch wide:gap-2 seven-days'}`}
        >
          {listed.map((d) => {
            const events = eventsOn(household, d)
            const there = dates.filter((c) => c.on === d)
            const rest = restOf(d)
            const away = daysBetween(today, d)
            const hidden = month ? '' : d < day ? 'hidden wide:flex' : d > addDays(monday, 6) ? 'wide:hidden' : ''
            return (
              <section
                key={d}
                aria-label={t.date(d)}
                className={`flex min-w-0 flex-col gap-2 ${hidden} ${month ? '' : `wide:min-h-80 wide:lg:min-h-[calc(100dvh-17rem)] wide:rounded-card wide:p-1.5 wide:in-data-shared:p-1 ${d === today ? 'wide:bg-card' : 'wide:bg-card/50'}`}`}
              >
                <h3 className="flex items-baseline gap-2 px-1 wide:hidden">
                  <span className="font-display text-xl font-bold tracking-tight first-letter:uppercase">
                    {away === 0 ? t.today : away === 1 ? t.tomorrow : t.date(d).split(/[, ]/)[0]}
                  </span>
                  <span className="text-sm text-soft">{t.dayMonth(d)}</span>
                </h3>
                {!month && (
                  <button
                    type="button"
                    disabled={household.missing.includes('people')}
                    onClick={() => setOpen({ day: d })}
                    className="hidden flex-col items-center gap-1 rounded-xl py-1.5 wide:flex"
                  >
                    <span className="sr-only">{`${t.newAppointment}: ${t.date(d)}`}</span>
                    <span aria-hidden className="text-sm text-soft">
                      {t.shortDay(d).name}
                    </span>
                    {number(d, 'size-9 text-lg')}
                  </button>
                )}
                {household.homes && (
                  <Suspense>
                    <StaysOn day={d} />
                  </Suspense>
                )}
                <ul className="flex flex-wrap gap-2 wide:flex-col wide:flex-nowrap wide:gap-1.5">
                  {!events.length && !there.length && !rest.length && (
                    <li className={`px-1 pb-1 text-soft ${month ? '' : 'wide:hidden'}`}>{t.nothing}</li>
                  )}
                  {there.map((c) => {
                    const Icon = c.date.birthday ? Cake : Star
                    return (
                      <li key={c.date.id} className="w-full">
                        <button
                          type="button"
                          aria-haspopup="dialog"
                          onClick={() => setOpen({ date: c.date.id })}
                          className="flex min-h-14 w-full items-center gap-3 rounded-3xl bg-well px-4 py-3 text-left wide:min-h-11 wide:flex-col wide:items-start wide:gap-1 wide:rounded-2xl wide:p-2.5"
                        >
                          <span className="w-12 shrink-0 wide:w-auto">
                            <Icon aria-hidden className="size-5" strokeWidth={1.75} />
                          </span>
                          <span className="min-w-0 flex-1 font-semibold break-words wide:leading-tight">
                            {nameOf(c.date)}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                  {events.map((e) => entry(e, d))}
                  {rest.map((x) => (
                    <li key={x.key} className="max-w-full wide:w-full">
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        onClick={x.onOpen}
                        className={`flex min-h-12 max-w-full items-center gap-2 rounded-3xl bg-card py-1 pr-3.5 pl-2 text-left wide:min-h-11 wide:w-full wide:flex-wrap wide:gap-1.5 wide:rounded-2xl wide:border wide:border-line wide:p-1.5 ${only && x.who?.id !== only ? 'wide:opacity-25' : ''}`}
                      >
                        <span className="shrink-0">{x.drawing}</span>
                        <span className="min-w-0 flex-1 text-[0.9375rem] leading-tight wide:min-w-16 wide:text-sm">
                          <span className="block break-words hyphens-auto">{x.title} </span>
                          {x.below && <span className="block text-xs text-soft wide:hidden">{x.below} </span>}
                        </span>
                        {x.who && (
                          <span className="-mr-1.5 shrink-0 wide:mr-0">
                            <Face person={x.who} />
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      )}
      <Suspense>
        {opened && (!opened.appointment || appointment) && (
          <AppointmentSheet
            appointment={appointment}
            start={opened.person ? { title: '', day: opened.day, people: [opened.person], rides: {} } : undefined}
            day={opened.day}
            onClose={() => setOpen(undefined)}
          />
        )}
        {open && 'event' in open && <EventSheet {...open.event} onClose={() => setOpen(undefined)} />}
        {date && <DateSheet date={date} onClose={() => setOpen(undefined)} />}
        {open && 'meal' in open && <MealSheet day={open.day} mealtime={open.meal} onClose={() => setOpen(undefined)} />}
      </Suspense>
    </div>,
  )
}

/** The same date a month earlier, or the last day of a shorter month. */
function monthBefore(day: Day): Day {
  const end = addDays(`${day.slice(0, 8)}01`, -1)
  return day.slice(8) < end.slice(8) ? `${end.slice(0, 8)}${day.slice(8)}` : end
}
