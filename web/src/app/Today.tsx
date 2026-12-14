import { Check } from 'lucide-react'
import { useState } from 'react'
import { dayFor, whose } from '../household/chores'
import type { Chore, Person } from '../household/types'
import { useMessages } from '../i18n'
import { Face } from '../ui/Face'
import { Events } from './Calendars'
import { NearDates } from './Dates'
import { DayMeals } from './MealSheet'
import { AreaRequests } from './Area'
import { FirstChores } from './FirstChores'
import { Gone } from './Gone'
import { Group, useChoreRows } from './chores'
import { useSession } from './context'

function Meals() {
  const t = useMessages()
  const { household, today } = useSession()
  if (household.missing.includes('meals')) return null
  return (
    <section aria-label={t.meals}>
      <DayMeals day={today} across />
    </section>
  )
}

export function Today() {
  const t = useMessages()
  const { household, personId, person, today, shared, allowed } = useSession()
  const { row, face, taker, around } = useChoreRows()
  const [starting] = useState(household.chores.length === 0 && !household.missing.includes('chores'))
  const day = dayFor(household, personId, today)
  const due = [...day.mine, ...day.anyones, ...day.others]
  const column = (key: string, title: React.ReactNode, chores: Chore[]) => (
    <div key={key} className="w-40 shrink-0 grow basis-40 snap-start">
      <Group title={title}>{chores.map((c) => row(c))}</Group>
    </div>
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
    <div className="flex flex-col gap-6">
      <AreaRequests />
      <Gone list="chores" />
      <NearDates />
      <Events />
      <Meals />
      {starting && allowed('chores') && <FirstChores />}
      {due.length === 0 && !(starting && allowed('chores')) && (
        <p className="rounded-card bg-card p-6 text-center text-soft">{t.empty}</p>
      )}
      {shared ? (
        <div className="-mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-2">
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
        // On a computer what is mine or could be is on the left, the rest beside it.
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8 lg:*:min-w-0 lg:*:flex-1 *:empty:hidden">
          <div className="flex flex-col gap-6">
            {day.mine.length > 0 && <Group title={t.mine}>{day.mine.map((c) => row(c))}</Group>}
            {day.anyones.length > 0 && <Group title={t.anyones}>{day.anyones.map((c) => row(c, taker(c)))}</Group>}
          </div>
          <div className="flex flex-col gap-6">
            {day.others.length > 0 && <Group title={t.others}>{day.others.map((c) => row(c, face(c)))}</Group>}
            {day.later.length > 0 && <Group title={t.later}>{day.later.map((c) => row(c, face(c), false))}</Group>}
            {done}
          </div>
        </div>
      )}
      {shared && done}
    </div>,
  )
}
