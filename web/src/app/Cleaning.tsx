import { lazy, Suspense, useState } from 'react'
import { dayFor, whose } from '../household/chores'
import type { Chore } from '../household/types'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { Empty, Section, SectionAction } from '../ui/layout'
import { AreaSheet } from './Area'
import { Group, useChoreRows } from './chores'
import { useSession } from './context'
import { Gone } from './Gone'
import { Rooms } from './Rooms'

/** Rarely needed, so it comes when it is first opened. */
const Plan = lazy(() => import('./Plan'))

/** The rooms first, as tiles, then what they need now and soon. Today has the same chores, among the others. */
export function Cleaning() {
  const t = useMessages()
  const { household, personId, shared, allowed, store, today } = useSession()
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
            <Rooms onOpen={setOpen} />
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
