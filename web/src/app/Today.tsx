import { Check } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { dayFor, doers, whose } from '../household/chores'
import type { Chore, Person } from '../household/types'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { Face } from '../ui/Face'
import { DayCard } from './Day'
import { NearDates } from './Dates'
import { AreaRequests } from './Requests'
import { FirstChores } from './FirstChores'
import { Gone } from './Gone'
import { Group, useChoreRows } from './chores'
import { useSession } from './context'

/** Asked for rarely, so they come when they are. */
const One = lazy(() => import('./One'))
const Days = lazy(() => import('./Days'))

export function Today({ at }: { at?: string }) {
  return at === 'days' ? <Days /> : <ThisDay />
}

function ThisDay() {
  const t = useMessages()
  const { household, personId, person, today, shared, allowed } = useSession()
  const { row, face, taker, around } = useChoreRows()
  const [starting] = useState(household.chores.length === 0 && !household.missing.includes('chores'))
  const [single, setSingle] = useState(false)
  const day = dayFor(household, personId, today)
  // Cleaning has those of the rooms.
  const later = shared ? [] : day.later.filter((c) => !household.areas.some((a) => a.id === c.areaId))
  const due = [...day.mine, ...day.anyones, ...day.others]
  const column = (key: string, title: React.ReactNode, chores: Chore[]) => (
    <Group key={key} title={title}>
      {chores.map((c) => row(c))}
    </Group>
  )
  const busy = household.people
    .map((p): [Person, Chore[]] => [p, due.filter((c) => whose(c) === p.id)])
    .filter(([, chores]) => chores.length > 0)

  const done = day.done.length > 0 && (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-sm font-medium text-soft">{t.done}</h2>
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
    </section>
  )

  return around(
    // One column with the day first, or the chores on the left and the rest on the right.
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_36%] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8">
      <div className="flex flex-col gap-6 empty:hidden lg:col-start-2">
        <NearDates soon />
        <DayCard />
      </div>
      <div className="flex flex-col gap-6 empty:hidden lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <AreaRequests />
        <Gone list="chores" />
        {starting && allowed('chores') && <FirstChores />}
        {due.length === 0 && !(starting && allowed('chores')) && (
          <div className="flex flex-col items-center gap-3 rounded-card bg-card p-6 text-center">
            <div className="flex flex-wrap justify-center gap-1.5 empty:hidden">
              {doers(household, today).map((p) => (
                <Face key={p.id} person={p} size="m" />
              ))}
            </div>
            <p className="text-soft">{t.empty}</p>
          </div>
        )}
        {shared ? (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] items-start gap-x-3 gap-y-5 empty:hidden">
            {day.anyones.length > 0 &&
              column(
                'anyone',
                <span className="flex min-h-11 items-center text-base text-ink">{t.anyones}</span>,
                day.anyones,
              )}
            {busy.map(([p, chores]) =>
              column(
                p.id,
                <span className="flex items-center gap-3 text-base text-ink">
                  <Face person={p} size="m" hidden />
                  {p.name}
                </span>,
                chores,
              ),
            )}
          </div>
        ) : (
          <>
            {day.mine.length > 0 && (
              <Group
                title={t.mine}
                end={
                  day.mine.length > 1 && (
                    <Button kind="quiet" onClick={() => setSingle(true)} className="-my-3 -mr-3 text-sm">
                      {t.oneAtATime}
                    </Button>
                  )
                }
              >
                {day.mine.map((c) => row(c))}
              </Group>
            )}
            {day.anyones.length > 0 && <Group title={t.anyones}>{day.anyones.map((c) => row(c, taker(c)))}</Group>}
            {day.others.length > 0 && <Group title={t.others}>{day.others.map((c) => row(c, face(c)))}</Group>}
            {later.length > 0 && <Group title={t.later}>{later.map((c) => row(c, face(c), false))}</Group>}
          </>
        )}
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
