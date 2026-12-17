import { Check } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { dayFor, doers } from '../household/chores'
import { useMessages } from '../i18n'
import { Face } from '../ui/Face'
import { Empty, Section, SectionAction } from '../ui/layout'
import { DayCard } from './Day'
import { NearDates } from './Dates'
import { AreaRequests } from './Requests'
import { FirstChores } from './FirstChores'
import { Gone } from './Gone'
import { belowOf, Group, useChoreRows } from './chores'
import { useSession } from './context'
import { useDayline, useNow } from './useDayline'
import { todayView } from './todayView'
import type { Intent } from './surface'
import { useSaid } from '../ui/Toast'
import ThisWeek from './ThisWeek'
import { suggestFrom, weekTime } from '../household/midday'

/** Asked for rarely, so they come when they are. */
const One = lazy(() => import('./One'))
const Days = lazy(() => import('./Days'))
/** Only where the home shares a screen. */
const SharedToday = lazy(() => import('./SharedToday'))
/** From midday on one's own phone, with the chores suggested to this person first. */
const WhoCan = lazy(() => import('./WhoCan'))
/** On Sunday evening and Monday, on one's own phone. */
const WeekCard = lazy(() => import('./WeekCard'))

export function Today({ at }: { at?: string }) {
  return at === 'days' ? <Days /> : <ThisDay />
}

function ThisDay() {
  const t = useMessages()
  const { household, personId, person, today, shared, helper, allowed, surface } = useSession()
  const { row, face, taker, around, openChore, sheetOpen, take, tick } = useChoreRows()
  const now = useNow()
  const { next, meal } = useDayline(now)
  const said = useSaid()
  /** The page's own Today, asked for on the app's (the day, a chore's sheet), until it is left. */
  const [page, setPage] = useState(false)
  const [sheet, setSheet] = useState(false)
  const native = !!surface?.today && !shared && !page && !sheet
  const [starting] = useState(household.chores.length === 0 && !household.missing.includes('chores'))
  const [single, setSingle] = useState(false)
  const day = dayFor(household, personId, today)
  // Cleaning has those of the rooms.
  const later = day.later.filter((c) => !household.areas.some((a) => a.id === c.areaId))
  const due = [...day.mine, ...day.anyones, ...day.others]
  const view =
    native &&
    todayView({
      t,
      household,
      today,
      day: { ...day, later },
      below: (c) => belowOf(t, household, today, c),
      brief: [
        next && { above: [next.from, next.who?.name].filter(Boolean).join(' · '), text: next.title },
        meal && { above: [meal.name, meal.cook?.name].filter(Boolean).join(' · '), text: meal.dish },
      ].filter((b) => !!b),
      said,
    })
  const json = view ? JSON.stringify(view) : ''
  useEffect(() => {
    if (surface?.today) surface.today(json ? JSON.parse(json) : null)
  }, [surface, json])
  useEffect(
    () => () => {
      surface?.today?.(null)
    },
    [surface],
  )
  // The sheet opened from the app's Today: closed, the app's Today again.
  if (sheet && !sheetOpen) setSheet(false)
  const latest = useRef({ household, take, tick, said, openChore })
  useEffect(() => {
    latest.current = { household, take, tick, said, openChore }
  })
  useEffect(
    () =>
      surface?.today &&
      surface.listen((intent: Intent) => {
        const { household, take, tick, said, openChore } = latest.current
        const chore = (id: string) => household.chores.find((c) => c.id === id && !c.finished)
        if (intent.kind === 'tick') {
          const c = chore(intent.id)
          if (c && intent.on) tick(c)
        } else if (intent.kind === 'take') {
          const c = chore(intent.id)
          if (c) take(c)
        } else if (intent.kind === 'chore') {
          setSheet(true)
          openChore(intent.id)
        } else if (intent.kind === 'page') setPage(true)
        else if (intent.kind === 'undo') said?.undo?.()
      }),
    [surface],
  )
  const whoCan = <Group title={t.anyones}>{day.anyones.map((c) => row(c, taker(c)))}</Group>
  const done = day.done.length > 0 && (
    <Section title={t.done}>
      <ul className="px-1">
        {day.done.map((c) => {
          const by = person(c.personId)
          return (
            <li key={`${c.choreId} ${c.day}`} className="flex min-h-10 items-center gap-3 text-soft">
              <Check aria-hidden className="size-4 shrink-0" strokeWidth={2} />
              <span className="min-w-0 flex-1 truncate">{c.title}</span>
              {by && <Face person={by} />}
            </li>
          )
        })}
      </ul>
    </Section>
  )

  const empty = due.length === 0 && !(starting && allowed('chores')) && (
    <Empty
      above={
        <div className="flex flex-wrap justify-center gap-1.5 empty:hidden">
          {doers(household, today).map((p) => (
            <Face key={p.id} person={p} size="m" />
          ))}
        </div>
      }
    >
      {t.empty}
    </Empty>
  )

  if (shared)
    // The day as one line on top, then a column for each person, wide enough to be read from afar.
    return around(
      <div className="flex min-w-0 flex-col gap-5">
        <DayCard strip />
        <Gone list="chores" />
        {starting && allowed('chores') && <FirstChores />}
        {empty}
        <NearDates soon />
        <Suspense>
          <SharedToday requests={<AreaRequests />} />
        </Suspense>
        <NearDates soon={false} />
      </div>,
    )

  return around(
    // One column with the day first, or the chores on the left and the rest on the right.
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_36%] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8">
      <div className="flex flex-col gap-6 empty:hidden lg:col-start-2">
        <NearDates soon />
        <DayCard />
      </div>
      <div className="flex flex-col gap-6 empty:hidden lg:col-start-1 lg:row-span-2 lg:row-start-1">
        {!helper && household.load?.week && !household.weekCardOff && weekTime(now) && (
          <Suspense>
            <WeekCard week={household.load.week} />
          </Suspense>
        )}
        <AreaRequests />
        {!helper && <ThisWeek />}
        <Gone list="chores" />
        {starting && allowed('chores') && <FirstChores />}
        {empty}
        <>
          {day.mine.length > 0 && (
            <Group
              title={t.mine}
              end={day.mine.length > 1 && <SectionAction onClick={() => setSingle(true)}>{t.oneAtATime}</SectionAction>}
            >
              {day.mine.map((c) => row(c))}
            </Group>
          )}
          {day.anyones.length > 0 &&
            (!helper && new Date(now).getHours() >= suggestFrom ? (
              <Suspense fallback={whoCan}>
                <WhoCan chores={day.anyones} now={now} rows={{ row, taker }} />
              </Suspense>
            ) : (
              whoCan
            ))}
          {day.others.length > 0 && <Group title={t.others}>{day.others.map((c) => row(c, face(c)))}</Group>}
          {later.length > 0 && <Group title={t.later}>{later.map((c) => row(c, face(c), false))}</Group>}
        </>
      </div>
      <div className="flex flex-col gap-6 empty:hidden lg:col-start-2">
        {done}
        <NearDates soon={false} />
      </div>
      {single && (
        <Suspense>
          <One onClose={() => setSingle(false)} />
        </Suspense>
      )}
    </div>,
  )
}
