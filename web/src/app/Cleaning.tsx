import { lazy, Suspense, useState } from 'react'
import { choresOf, dayFor, whose } from '../household/chores'
import type { Chore } from '../household/types'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { Face } from '../ui/Face'
import { Empty, Section, SectionAction } from '../ui/layout'
import { RoomIcon } from '../ui/RoomIcon'
import { AreaSheet } from './Area'
import { Group, useChoreRows } from './chores'
import { useSession } from './context'
import { Gone } from './Gone'

/** Rarely needed, so it comes when it is first opened. */
const Plan = lazy(() => import('./Plan'))

/** The rooms first, as tiles, then what they need now and soon. Today has the same chores, among the others. */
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
        <Gone list="chores" />
        {household.areas.length > 0 ? (
          <Section
            title={t.areas}
            action={
              mayPlan && (
                <SectionAction onClick={() => setPlanning(true)} aria-label={t.newRooms}>
                  {t.add}
                </SectionAction>
              )
            }
          >
            <ul aria-label={t.areas} className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
              {household.areas.map((a) => {
                const chores = choresOf(household, a.id)
                const detail = a.passing
                  ? t.passing(person(a.passing.to)!.name)
                  : chores.length > 0 && t.toDo(chores.filter((c) => c.day <= today).length)
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() => setOpen(a.id)}
                      className="relative flex size-full min-h-32 flex-col gap-3 rounded-card bg-card p-3 text-left active:opacity-80"
                    >
                      <span className="grid size-11 place-items-center rounded-xl bg-well">
                        <RoomIcon name={a.name} className="size-6 text-ink" />
                      </span>
                      <span className="min-w-0 px-1">
                        <span className="block font-semibold break-words">{a.name}</span>
                        <span className="block text-sm text-soft">{detail || t.toDo(0)}</span>
                      </span>
                      <span className="absolute top-3 right-3 flex -space-x-1.5">
                        {a.holderIds.length ? (
                          a.holderIds.slice(0, 3).map((id) => <Face key={id} person={person(id)!} />)
                        ) : (
                          <span className="py-1 text-sm text-soft">{t.noOne}</span>
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </Section>
        ) : (
          <Empty
            action={
              mayPlan && (
                <Button kind="main" onClick={() => setPlanning(true)}>
                  {t.makePlan}
                </Button>
              )
            }
          >
            {mayPlan ? t.planHow : t.noPlan}
          </Empty>
        )}
      </div>
      <div className="flex flex-col gap-6">
        {due.length > 0 && (
          <Group title={t.today}>{due.map((c) => row(c, !shared && whose(c) === null ? taker(c) : face(c)))}</Group>
        )}
        {household.areas.length > 0 && due.length === 0 && <Empty>{t.empty}</Empty>}
        {later.length > 0 && <Group title={t.later}>{later.map((c) => row(c, face(c), false))}</Group>}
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
