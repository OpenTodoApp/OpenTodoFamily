import { Cake, Plus, Star } from 'lucide-react'
import { Fragment, useEffect, useLayoutEffect, useRef } from 'react'
import { eventsOn, type OnDay } from '../household/calendars'
import type { Coming } from '../household/dates'
import { eventOf } from '../household/drawnEvents'
import { mealAt } from '../household/meals'
import { inSharedOrder } from '../household/order'
import { rideAt, type Way } from '../household/rides'
import type { Day, Household, Person } from '../household/types'
import { useMessages } from '../i18n'
import { Drawing } from '../ui/Drawing'
import { Face } from '../ui/Face'
import { appointmentWords } from './appointmentWords'
import { useMayOpen, useSession } from './context'
import { useDateName } from './Dates'
import { useTimeLabel } from './timeFormat'

/** What a day has besides appointments: a meal or a chore, and whose it is. */
export interface Besides {
  key: string
  drawing: React.ReactNode
  title: string
  who?: Person
  onOpen: () => void
}

const minutes = (time?: string) => (time ? Number(time.split(':')[0]) * 60 + Number(time.split(':')[1]) : -1)
const chip = 'flex w-full min-w-0 items-start gap-1.5 rounded-xl p-1.5 text-left text-sm leading-tight'

/** The week as on a calendar on the wall: a row for each day, and a column for each person. */
export default function ByPerson({
  household,
  days,
  dates,
  ownersOf,
  ridesOf,
  besides,
  onAdd,
  onOpen,
  onDate,
}: {
  household: Household
  days: Day[]
  dates: Coming[]
  ownersOf: (e: OnDay) => Person[]
  ridesOf: (e: OnDay, on: Day) => { way: Way; who?: Person }[]
  besides: (day: Day) => Besides[]
  onAdd: (day: Day, person?: string) => void
  onOpen: (e: OnDay, on: Day) => void
  onDate: (id: string) => void
}) {
  const m = useMessages()
  const timeLabel = useTimeLabel()
  const t = { ...m, ...appointmentWords(m.lang) }
  const { household: home, personId, shared, today } = useSession()
  const mayOpen = useMayOpen()
  const nameOf = useDateName()
  const box = useRef<HTMLDivElement>(null)
  const now = useRef<HTMLElement>(null)
  const mayAdd = !home.missing.includes('people')
  // On one's own phone the first column is one's own: the others are a swipe away.
  const all = inSharedOrder(home.people)
  const people = shared ? all : all.toSorted((a, b) => Number(b.id === personId) - Number(a.id === personId))
  const least = shared ? 140 : 108
  const grid = {
    gridTemplateColumns: `3.25rem repeat(${people.length}, minmax(${least}px, 1fr))`,
    minWidth: `calc(3.25rem + ${people.length * least}px)`,
  }

  // It scrolls by itself, as high as the screen lets it: the names stay above, and the days on the left.
  const fit = () => {
    const el = box.current!
    const below = el.closest('main')!.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom
    el.style.maxHeight = `max(20rem, ${innerHeight - el.getBoundingClientRect().top - scrollY - below}px)`
  }
  useLayoutEffect(fit)
  useEffect(() => {
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [])
  const [monday] = days
  useLayoutEffect(() => {
    const head = box.current!.firstElementChild as HTMLElement
    box.current!.scrollTop = now.current ? now.current.offsetTop - head.offsetHeight : 0
  }, [monday])

  const event = (e: OnDay, on: Day, of?: Person, way?: Way) => {
    const owners = ownersOf(e)
    const others = owners.filter((p) => p !== of)
    const at = way ? rideAt(e.event, way).time : e.from
    const time = at ? timeLabel(at) : !way && e.until ? t.untilTime(timeLabel(e.until)) : undefined
    const dish = mealAt(home, e.event.title, on)?.dish
    const inside = (
      <>
        {!way && (
          <Drawing
            name={`event-${eventOf(e.event.title)}`}
            className="hidden size-6 shrink-0 wide:lg:block in-data-shared:hidden!"
          />
        )}
        <span className="min-w-0 flex-1 break-words hyphens-auto">
          {time && <span className={of ? 'block' : ''}>{time} </span>}
          <span className="font-semibold">
            {way ? t.takes[way](others.map((p) => p.name).join(', ') || e.event.title) : e.event.title}{' '}
          </span>
          {!way && dish && <span className="block">{dish} </span>}
          {!way &&
            ridesOf(e, on)
              .filter((r) => !r.who)
              .map((r) => (
                <span key={r.way} className="block">
                  {t.goes[r.way]()}{' '}
                </span>
              ))}
          {!way && of && others.length > 0 && (
            <span className="mt-1 flex flex-wrap gap-0.5 [&>*]:size-6">
              {others.map((p) => (
                <Face key={p.id} person={p} onFull />
              ))}
            </span>
          )}
        </span>
      </>
    )
    const look = {
      className: `${chip} ${way ? 'border border-dashed border-current' : of ? 'bg-(--mine)' : 'bg-well'}`,
      style: of && ({ '--mine': `var(--${of.hue})`, color: `var(--on-${of.hue})` } as React.CSSProperties),
    }
    return mayOpen(e) ? (
      <button type="button" aria-haspopup="dialog" onClick={() => onOpen(e, on)} {...look}>
        {inside}
      </button>
    ) : (
      <div {...look}>{inside}</div>
    )
  }

  const beside = (x: Besides) => (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={x.onOpen}
      className={`${chip} items-center border border-line [&_svg]:size-6 [&_svg]:shrink-0`}
    >
      {x.drawing}
      <span className="min-w-0 flex-1 break-words hyphens-auto">{x.title}</span>
    </button>
  )

  return (
    <div
      ref={box}
      className="relative snap-x scroll-pl-13 overflow-auto overscroll-x-contain rounded-card bg-card wide:-mb-20 wide:in-data-shared:[--text-sm:0.8rem]"
    >
      <div className="sticky top-0 z-20 grid" style={grid}>
        <span className="sticky left-0 z-10 bg-card" />
        {people.map((p) => (
          <h3
            key={p.id}
            className="flex min-w-0 snap-start items-center gap-2 px-2 py-1.5 font-display text-lg leading-tight font-bold"
            style={{ background: `var(--${p.hue}-full)`, color: `var(--on-${p.hue}-full)` }}
          >
            <Face person={p} onFull hidden />
            <span className="truncate">{p.name}</span>
          </h3>
        ))}
      </div>
      {days.map((d) => {
        const events = eventsOn(household, d)
        const rest = besides(d)
        const everyones = [
          ...dates
            .filter((c) => c.on === d)
            .map(({ date }) => {
              const Icon = date.birthday ? Cake : Star
              return (
                <button
                  key={date.id}
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => onDate(date.id)}
                  className={`${chip} bg-well font-semibold`}
                >
                  <Icon aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
                  {nameOf(date)}
                </button>
              )
            }),
          ...events.filter((e) => !ownersOf(e).length).map((e) => <Fragment key={e.event.id}>{event(e, d)}</Fragment>),
          ...rest.filter((x) => !x.who).map((x) => <Fragment key={x.key}>{beside(x)}</Fragment>),
        ]
        const isToday = d === today
        return (
          <section
            key={d}
            ref={isToday ? now : undefined}
            aria-label={t.date(d)}
            className={`grid grid-rows-[auto_1fr] border-t border-line ${isToday ? 'bg-tint/45' : ''}`}
            style={grid}
          >
            <button
              type="button"
              disabled={!mayAdd}
              onClick={() => onAdd(d)}
              className="sticky left-0 z-10 row-span-2 flex flex-col items-center gap-0.5 bg-card py-1"
            >
              <span className="sr-only">{`${t.newAppointment}: ${t.date(d)}`}</span>
              <span aria-hidden className="text-sm text-soft">
                {t.shortDay(d).name}
              </span>
              <span
                aria-hidden
                className={`grid size-7 place-items-center rounded-full font-semibold ${isToday ? 'bg-act text-on-act' : ''}`}
              >
                {Number(d.slice(8))}
              </span>
            </button>
            {everyones.length > 0 && (
              <div className="col-start-2 -col-end-1 flex flex-wrap gap-1 px-1 pt-1 *:w-auto">{everyones}</div>
            )}
            {people.map((p, i) => {
              const own = events
                .flatMap((e) => [
                  ...(ownersOf(e).includes(p) ? [{ e, way: undefined, at: minutes(e.from) }] : []),
                  ...ridesOf(e, d)
                    .filter((r) => r.who === p)
                    .map(({ way }) => ({ e, way, at: minutes(rideAt(e.event, way).time) })),
                ])
                .toSorted((a, b) => a.at - b.at)
              const theirs = rest.filter((x) => x.who === p)
              return (
                <div
                  key={p.id}
                  role="group"
                  aria-label={p.name}
                  className="row-start-2 flex min-w-0 flex-col gap-1 border-l border-line p-1"
                  style={{ gridColumnStart: i + 2 }}
                >
                  {own.map(({ e, way }) => (
                    <Fragment key={`${e.event.id} ${way}`}>{event(e, d, p, way)}</Fragment>
                  ))}
                  {theirs.map((x) => (
                    <Fragment key={x.key}>{beside(x)}</Fragment>
                  ))}
                  {mayAdd && (
                    <button
                      type="button"
                      aria-label={`${t.newAppointment}: ${p.name}, ${t.date(d)}`}
                      onClick={() => onAdd(d, p.id)}
                      className={`grid flex-1 place-items-center overflow-hidden rounded-xl text-transparent hover:text-soft focus-visible:text-soft ${own.length + theirs.length ? 'min-h-[24px]' : 'min-h-11'}`}
                    >
                      <Plus aria-hidden className="size-5" strokeWidth={1.75} />
                    </button>
                  )}
                </div>
              )
            })}
          </section>
        )
      })}
    </div>
  )
}
