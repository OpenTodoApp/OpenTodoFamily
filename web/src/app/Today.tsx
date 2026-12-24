import { Check } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { dayFor, doers } from '../household/chores'
import { saysYes } from '../household/stars'
import { useMessages } from '../i18n'
import { Face } from '../ui/Face'
import { Empty, Section } from '../ui/layout'
import { NearDates } from './Dates'
import { AreaRequests } from './Requests'
import { FirstChores } from './FirstChores'
import { Gone } from './Gone'
import { Group, useChoreRows } from './chores'
import { DayPills, EveryoneElse, UpForGrabs, useHasPills, YoursCard } from './TodayParts'
import { ListChecks } from 'lucide-react'
import { useSession } from './context'
import { useNow } from './useDayline'
import ThisWeek from './ThisWeek'
import { suggestFrom, weekTime } from '../household/midday'

/** The whole day: beside the chores on a wide screen, on a phone only when it is opened. */
const DayCard = lazy(() => import('./Day').then((m) => ({ default: m.DayCard })))
/** Asked for rarely, so they come when they are. */
const One = lazy(() => import('./One'))
/** Only in the app on a phone, which draws Today itself. */
const AppToday = lazy(() => import('./AppToday'))
const Days = lazy(() => import('./Days'))
/** Only where the home shares a screen. */
const SharedToday = lazy(() => import('./SharedToday'))
/** From midday on one's own phone, with the chores suggested to this person first. */
const WhoCan = lazy(() => import('./WhoCan'))
/** Only in a home with each person's stars on. */
const StarsRow = lazy(() => import('./Stars'))
/** Only for whoever may say yes to others, when something waits. */
const SayYes = lazy(() => import('./SayYes'))
/** On Sunday evening and Monday, on one's own phone. */
const WeekCard = lazy(() => import('./WeekCard'))

/** Only with two homes. */
const MovesSoon = lazy(() => import('./homes').then((m) => ({ default: m.MovesSoon })))

export function Today({ at }: { at?: string }) {
  return at === 'days' ? <Days /> : <ThisDay />
}

function ThisDay() {
  const t = useMessages()
  const { household, personId, person, today, shared, helper, allowed, surface } = useSession()
  const rows = useChoreRows()
  const { row, face, around } = rows
  const now = useNow()
  /** The page's own Today, asked for on the app's (the day, a chore's sheet), until it is left. */
  const [page, setPage] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [starting] = useState(household.chores.length === 0 && !household.missing.includes('chores'))
  const [single, setSingle] = useState(false)
  const day = dayFor(household, personId, today)
  // Cleaning has those of the rooms.
  const later = day.later.filter((c) => !household.areas.some((a) => a.id === c.areaId))
  const due = [...day.mine, ...day.anyones, ...day.others]
  // The sheet opened from the app's Today: closed, the app's Today again.
  if (sheet && !rows.sheetOpen) setSheet(false)
  const app = surface?.today && (
    <Suspense>
      <AppToday
        shown={!shared && !page && !sheet}
        day={{ ...day, later }}
        rows={rows}
        onPage={() => setPage(true)}
        onSheet={() => setSheet(true)}
      />
    </Suspense>
  )
  const grabs = <UpForGrabs chores={day.anyones} rows={rows} />
  const pills = useHasPills(now)
  // A day that had nothing to show as pills stays open when it gets its first meal, whose sheet is still in use.
  const [dayOpen, setDayOpen] = useState(!pills)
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

  const going = household.homes && (
    <Suspense>
      <MovesSoon />
    </Suspense>
  )
  if (shared)
    // The day as one line on top, then a column for each person, wide enough to be read from afar.
    return around(
      <div className="flex min-w-0 flex-col gap-5">
        <Suspense>
          <DayCard strip />
        </Suspense>
        <Gone list="chores" />
        {starting && allowed('chores') && <FirstChores />}
        {empty}
        {going}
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
      {app}
      {pills && <DayPills now={now} open={dayOpen} onOpen={() => setDayOpen(!dayOpen)} className="-mb-2 lg:hidden" />}
      <div className="contents flex-col gap-6 empty:hidden lg:col-start-2 lg:flex">
        {going}
        <NearDates soon />
        <div className={pills && !dayOpen ? 'hidden lg:block' : ''}>
          <Suspense>
            <DayCard bare={pills} />
          </Suspense>
        </div>
      </div>
      <div className="flex flex-col gap-6 empty:hidden lg:col-start-1 lg:row-span-2 lg:row-start-1">
        {!helper && household.load?.week && !household.weekCardOff && weekTime(now) && (
          <Suspense>
            <WeekCard week={household.load.week} />
          </Suspense>
        )}
        {household.stars &&
        (household.stars.waiting?.length || household.rewards?.asked.length) &&
        saysYes(household, personId, !!helper) ? (
          <Suspense>
            <SayYes />
          </Suspense>
        ) : null}
        <AreaRequests />
        {!helper && <ThisWeek />}
        <Gone list="chores" />
        {starting && allowed('chores') && <FirstChores />}
        {empty}
        <YoursCard
          rows={rows}
          end={
            (day.mine.length > 1 || !!day.mine[0]?.steps) && (
              <button
                type="button"
                onClick={() => setSingle(true)}
                aria-label={t.oneAtATime}
                className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full"
              >
                <ListChecks aria-hidden className="size-5" strokeWidth={1.75} />
              </button>
            )
          }
        />
        {day.anyones.length > 0 &&
          (!helper && new Date(now).getHours() >= suggestFrom ? (
            <Suspense fallback={grabs}>
              <WhoCan chores={day.anyones} now={now} rows={rows} />
            </Suspense>
          ) : (
            grabs
          ))}
        {day.others.length > 0 && <EveryoneElse chores={day.others} rows={rows} />}
        {later.length > 0 && <Group title={t.later}>{later.map((c) => row(c, face(c), false))}</Group>}
      </div>
      <div className="flex flex-col gap-6 empty:hidden lg:col-start-2">
        {household.stars && (
          <Suspense>
            <StarsRow />
          </Suspense>
        )}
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
