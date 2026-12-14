import { Plus, Settings, Tablet } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { choresOf } from '../household/chores'
import type { Person } from '../household/types'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { Face } from '../ui/Face'
import { RoomIcon } from '../ui/RoomIcon'
import { useSession } from './context'
import { Gone } from './Gone'
import { AddPerson } from './AddPerson'
import { AreaSheet } from './Area'
import { Dates } from './Dates'
import { PersonSheet } from './PersonSheet'

/** Rarely needed, so it comes when it is first opened. */
const Plan = lazy(() => import('./Plan'))

const faceFrame = 'flex w-full min-w-0 flex-col items-center gap-1 rounded-xl py-1 text-sm'

export function Home() {
  const t = useMessages()
  const { household, person, personId, shared, allowed, store, today } = useSession()
  const roleOf = (p: Person) => household.roles.find((r) => r.id === p.roleId)?.name
  const [looking, setLooking] = useState<string | null>()
  const [open, setOpen] = useState<string>()
  const [planning, setPlanning] = useState(false)
  const mayPlan = !shared && allowed('chores') && !household.missing.includes('chores')
  const area = household.areas.find((a) => a.id === (open && store.idNow(open)))
  const looked = person(looking && store.idNow(looking))
  return (
    <div className={`flex flex-col gap-8 ${shared ? '' : 'lg:grid lg:grid-cols-2 lg:items-start lg:gap-10'}`}>
      <div className="flex flex-col gap-8">
        <section>
          <h2 className="mb-3 px-1 text-sm font-medium text-soft">{t.people}</h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-x-2 gap-y-4">
            {household.people.map((p) => (
              <li key={p.id}>
                {!p.account || (!shared && (p.id === personId || allowed('people'))) ? (
                  <button type="button" aria-haspopup="dialog" onClick={() => setLooking(p.id)} className={faceFrame}>
                    <span className="relative">
                      <Face person={p} size="l" hidden />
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
                    {roleOf(p) && <span className="-mt-1 w-full text-center break-words text-soft">{roleOf(p)}</span>}
                    {p.away && <span className="-mt-1 w-full text-center text-soft">{t.awayDays(p.away)}</span>}
                  </button>
                ) : (
                  <div className={faceFrame}>
                    <Face person={p} size="l" hidden />
                    <span className="w-full text-center break-words">{p.name}</span>
                    {roleOf(p) && <span className="-mt-1 w-full text-center break-words text-soft">{roleOf(p)}</span>}
                    {p.away && <span className="-mt-1 w-full text-center text-soft">{t.awayDays(p.away)}</span>}
                  </div>
                )}
              </li>
            ))}
            {!shared && allowed('people') && !household.missing.includes('people') && (
              <li>
                <button type="button" aria-haspopup="dialog" onClick={() => setLooking(null)} className={faceFrame}>
                  <span className="grid size-14 place-items-center rounded-full border border-dashed border-edge text-soft">
                    <Plus aria-hidden className="size-6" strokeWidth={1.75} />
                  </span>
                  <span className="w-full text-center text-soft">{t.add}</span>
                </button>
              </li>
            )}
          </ul>
        </section>
        <Gone list="people" />
      </div>
      <div className="flex flex-col gap-8">
        <section className="flex flex-col gap-2">
          {household.areas.length > 0 ? (
            <>
              <div className="-my-2 flex min-h-11 items-center justify-between gap-3 px-1 lg:-mt-3">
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
            mayPlan && (
              <div className="flex flex-col items-center gap-4 rounded-card bg-card p-6 text-center">
                <p>{t.planHow}</p>
                <Button kind="main" onClick={() => setPlanning(true)}>
                  {t.makePlan}
                </Button>
              </div>
            )
          )}
        </section>
        <Dates />
        {!shared && (
          <a
            href="#/settings"
            className="-mt-4 flex min-h-11 items-center gap-2 self-start px-1 font-medium text-link active:opacity-80"
          >
            <Settings aria-hidden className="size-5" strokeWidth={1.75} />
            {t.settings}
          </a>
        )}
      </div>
      {looking === null && <AddPerson onClose={() => setLooking(undefined)} />}
      {looked && <PersonSheet person={looked} onClose={() => setLooking(undefined)} />}
      {area && <AreaSheet area={area} onClose={() => setOpen(undefined)} />}
      {planning && (
        <Suspense>
          <Plan onClose={() => setPlanning(false)} />
        </Suspense>
      )}
    </div>
  )
}
