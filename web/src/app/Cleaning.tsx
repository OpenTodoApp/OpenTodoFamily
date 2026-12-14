import { lazy, Suspense, useState } from 'react'
import { choresOf, dayFor, whose } from '../household/chores'
import type { Chore } from '../household/types'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { Face } from '../ui/Face'
import { RoomIcon } from '../ui/RoomIcon'
import { AreaSheet } from './Area'
import { Group, useChoreRows } from './chores'
import { useSession } from './context'
import { Gone } from './Gone'

/** Rarely needed, so it comes when it is first opened. */
const Plan = lazy(() => import('./Plan'))

/** What the rooms need now and soon, and the rooms themselves. Today has the same chores, among the others. */
export function Cleaning() {
  const t = useMessages()
  const { household, person, personId, shared, allowed, store, today } = useSession()
  const { row, face, taker, around } = useChoreRows()
  const [open, setOpen] = useState<string>()
  const [planning, setPlanning] = useState(false)
  const mayPlan = !shared && allowed('chores') && !household.missing.includes('chores')
  const area = household.areas.find((a) => a.id === (open && store.idNow(open)))
  const ofRooms = (chores: Chore[]) => chores.filter((c) => household.areas.some((a) => a.id === c.areaId))
  const day = dayFor(household, personId, today)
  const due = ofRooms([...day.mine, ...day.anyones, ...day.others])
  const later = ofRooms(day.later)
  return around(
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8 lg:*:min-w-0 lg:*:flex-1 *:empty:hidden">
      <div className="flex flex-col gap-6">
        {due.length > 0 && (
          <Group title={t.today}>{due.map((c) => row(c, !shared && whose(c) === null ? taker(c) : face(c)))}</Group>
        )}
        {household.areas.length > 0 && due.length === 0 && (
          <p className="rounded-card bg-card p-6 text-center text-soft">{t.empty}</p>
        )}
        {later.length > 0 && <Group title={t.later}>{later.map((c) => row(c, face(c), false))}</Group>}
      </div>
      <div className="flex flex-col gap-6">
        <Gone list="chores" />
        <section className="flex flex-col gap-2">
          {household.areas.length > 0 ? (
            <>
              <div className="-my-2 flex min-h-11 items-center justify-between gap-3 px-1 lg:-mt-3 lg:-mb-3">
                <h2 className="text-sm font-medium text-soft">{t.areas}</h2>
                {mayPlan && (
                  <Button kind="quiet" onClick={() => setPlanning(true)} aria-label={t.newRooms} className="-mr-4">
                    {t.add}
                  </Button>
                )}
              </div>
              <ul className="divide-y divide-line overflow-hidden rounded-card bg-card">
                {household.areas.map((a) => {
                  const chores = choresOf(household, a.id)
                  return (
                    <li key={a.id}>
                      <button
                        type="button"
                        onClick={() => setOpen(a.id)}
                        className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left"
                      >
                        <RoomIcon name={a.name} />
                        <span className="min-w-0 flex-1">
                          <span className="block break-words">{a.name}</span>
                          {(a.passing || chores.length > 0) && (
                            <span className="block text-sm text-soft">
                              {a.passing
                                ? t.passing(person(a.passing.to)!.name)
                                : t.toDo(chores.filter((c) => c.day <= today).length)}
                            </span>
                          )}
                        </span>
                        <span className="flex shrink-0 -space-x-1.5">
                          {a.holderIds.length ? (
                            a.holderIds.slice(0, 4).map((id) => <Face key={id} person={person(id)!} />)
                          ) : (
                            <span className="text-soft">{t.noOne}</span>
                          )}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          ) : (
            <div className="flex flex-col items-center gap-4 rounded-card bg-card p-6 text-center">
              <p>{mayPlan ? t.planHow : t.noPlan}</p>
              {mayPlan && (
                <Button kind="main" onClick={() => setPlanning(true)}>
                  {t.makePlan}
                </Button>
              )}
            </div>
          )}
        </section>
      </div>
      {area && <AreaSheet area={area} onClose={() => setOpen(undefined)} />}
      {planning && (
        <Suspense>
          <Plan onClose={() => setPlanning(false)} />
        </Suspense>
      )}
    </div>,
  )
}
