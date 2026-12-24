import { ChevronRight, MonitorSmartphone, Plus, Settings, Tablet } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import type { Person } from '../household/types'
import { useMessages } from '../i18n'
import { Drawing } from '../ui/Drawing'
import { Face } from '../ui/Face'
import { quiet, Section } from '../ui/layout'
import { RoomIcon } from '../ui/RoomIcon'
import { useSession } from './context'
import { Gone } from './Gone'
import { AddPerson } from './AddPerson'
import { Dates } from './Dates'
import { PersonSheet } from './PersonSheet'
import { TabletOrder } from './TabletOrder'

const WhoIsWhere = lazy(() => import('./homes').then((m) => ({ default: m.WhoIsWhere })))

const faceFrame = 'flex w-full min-w-0 flex-col items-center gap-1.5 rounded-xl py-1'

export function Home() {
  const t = useMessages()
  const { household, person, personId, shared, allowed, store, today } = useSession()
  /** Chores of the rooms that are for today. */
  const waiting = household.chores.filter(
    (c) => !c.finished && c.day <= today && household.areas.some((a) => a.id === c.areaId),
  ).length
  const roleOf = (p: Person) => household.roles.find((r) => r.id === p.roleId)?.name
  const [looking, setLooking] = useState<string | null>()
  const [ordering, setOrdering] = useState(false)
  const looked = person(looking && store.idNow(looking))
  return (
    <div className={`flex flex-col gap-8 ${shared ? '' : 'lg:grid lg:grid-cols-2 lg:items-start lg:gap-10'}`}>
      <div className="flex flex-col gap-8">
        <Section title={t.people}>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] wide:grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-x-2 gap-y-4">
            {household.people.map((p) => (
              <li key={p.id}>
                {!p.account || (!shared && (p.id === personId || allowed('people'))) ? (
                  <button type="button" aria-haspopup="dialog" onClick={() => setLooking(p.id)} className={faceFrame}>
                    <span className="relative">
                      <Face person={p} size="xl" hidden />
                      {!p.account && (
                        <span
                          role="img"
                          aria-label={t.withoutAccount}
                          className="absolute -right-1 -bottom-0.5 grid size-6 place-items-center rounded-full border border-line bg-card text-soft"
                        >
                          <Tablet aria-hidden className="size-3.5" strokeWidth={1.75} />
                        </span>
                      )}
                    </span>
                    <span className={`w-full text-center break-words ${p.id === personId ? 'font-semibold' : ''}`}>
                      {!shared && p.id === personId ? t.youAre(p.name) : p.name}
                    </span>
                    {roleOf(p) && (
                      <span className="-mt-1.5 w-full text-center text-sm break-words text-soft">{roleOf(p)}</span>
                    )}
                    {p.away && (
                      <span className="-mt-1.5 w-full text-center text-sm text-soft">{t.awayDays(p.away)}</span>
                    )}
                  </button>
                ) : (
                  <div className={faceFrame}>
                    <Face person={p} size="xl" hidden />
                    <span className="w-full text-center break-words">{p.name}</span>
                    {roleOf(p) && (
                      <span className="-mt-1.5 w-full text-center text-sm break-words text-soft">{roleOf(p)}</span>
                    )}
                    {p.away && (
                      <span className="-mt-1.5 w-full text-center text-sm text-soft">{t.awayDays(p.away)}</span>
                    )}
                  </div>
                )}
              </li>
            ))}
            {!shared && allowed('people') && !household.missing.includes('people') && (
              <li>
                <button type="button" aria-haspopup="dialog" onClick={() => setLooking(null)} className={faceFrame}>
                  <span className="grid size-20 place-items-center rounded-full border border-dashed border-edge text-soft">
                    <Plus aria-hidden className="size-6" strokeWidth={1.75} />
                  </span>
                  <span className="w-full text-center text-soft">{t.add}</span>
                </button>
              </li>
            )}
          </ul>
          {!shared && allowed('people') && household.people.length > 1 && (
            <button type="button" aria-haspopup="dialog" onClick={() => setOrdering(true)} className={quiet}>
              <MonitorSmartphone aria-hidden className="size-5" strokeWidth={1.75} />
              {t.onTheTablet}
            </button>
          )}
        </Section>
        {household.homes && (
          <Suspense>
            <WhoIsWhere />
          </Suspense>
        )}
        <Gone list="people" />
      </div>
      <div className="flex flex-col gap-8">
        <a href="#/cleaning" className="flex flex-col gap-3 rounded-card bg-card p-4">
          <span className="flex items-center gap-3">
            <Drawing name="chore-brush-cleaning" className="size-12 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block font-display text-xl leading-tight font-bold tracking-tight">{t.cleaning} </span>
              {household.areas.length > 0 && <span className="text-soft">{t.toDo(waiting)}</span>}
            </span>
            <ChevronRight aria-hidden className="size-4 shrink-0 text-soft" strokeWidth={1.75} />
          </span>
          {household.areas.length > 0 && (
            <span aria-hidden className="flex gap-2 overflow-hidden">
              {household.areas.slice(0, 5).map((a) => (
                <span key={a.id} className="grid size-13 shrink-0 place-items-center rounded-2xl bg-page">
                  <RoomIcon name={a.name} className="size-10" />
                </span>
              ))}
            </span>
          )}
        </a>
        <Dates />
        {!shared && (
          <a href="#/settings" className={`-mt-4 ${quiet}`}>
            <Settings aria-hidden className="size-5" strokeWidth={1.75} />
            {t.settings}
          </a>
        )}
      </div>
      {looking === null && <AddPerson onClose={() => setLooking(undefined)} />}
      {ordering && <TabletOrder onClose={() => setOrdering(false)} />}
      {looked && <PersonSheet person={looked} onClose={() => setLooking(undefined)} />}
    </div>
  )
}
