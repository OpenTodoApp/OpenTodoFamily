import { Check } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { dayFor, doers } from '../household/chores'
import { useMessages } from '../i18n'
import { Face } from '../ui/Face'
import { Empty, Section, SectionAction } from '../ui/layout'
import { DayCard } from './Day'
import { NearDates } from './Dates'
import { AreaRequests } from './Requests'
import { FirstChores } from './FirstChores'
import { Gone } from './Gone'
import { Group, useChoreRows } from './chores'
import { useSession } from './context'
import { useNow } from './useDayline'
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
  const { household, personId, person, today, shared, helper, allowed } = useSession()
  const { row, face, taker, around } = useChoreRows()
  const now = useNow()
  const [starting] = useState(household.chores.length === 0 && !household.missing.includes('chores'))
  const [single, setSingle] = useState(false)
  const day = dayFor(household, personId, today)
  // Cleaning has those of the rooms.
  const later = day.later.filter((c) => !household.areas.some((a) => a.id === c.areaId))
  const due = [...day.mine, ...day.anyones, ...day.others]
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
