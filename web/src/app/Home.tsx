import { Plus, Settings, Tablet } from 'lucide-react'
import { useState } from 'react'
import { nameProblem } from '../household/people'
import type { Area, Person } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Sheet, TextField } from '../ui/controls'
import { Face, FaceButton, FacePicker } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { Gone } from './Gone'
import { AddPerson } from './AddPerson'
import { PersonSheet } from './PersonSheet'

/** "Would you look after the kitchen?", for the person asked, or for everyone on a shared screen. */
export function AreaRequests() {
  const t = useMessages()
  const say = useSay()
  const { act, household, person, personId, shared } = useSession()
  const [accepting, setAccepting] = useState<string>()
  const waiting = household.areas.filter((a) => a.passing && (shared || a.passing.to === personId))
  const answer = (area: Area, accepts: boolean) => {
    const { from, to } = area.passing!
    const undo = act({ type: 'answer', area: area.id, person: to, on: accepts })
    say(accepts ? t.isYours(area.name, person(to)!.name) : t.staysWith(area.name, person(from)!.name), undo)
  }
  const asked = waiting.find((a) => a.id === accepting)
  return (
    <>
      {waiting.map((area) => {
        const from = person(area.passing!.from)!
        const to = person(area.passing!.to)!
        return (
          <section
            key={area.id}
            className={`flex gap-3 rounded-card bg-card p-4 flex-col wide:flex-row wide:flex-wrap wide:items-center wide:justify-between`}
          >
            <div className="flex items-center gap-3">
              <Face person={from} size="m" hidden />
              <div className="min-w-0">
                <p>{shared ? t.askedOther(from.name, to.name, area.name) : t.asked(from.name, area.name)}</p>
                {area.includes && <p className="text-soft">{area.includes}</p>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button kind="main" onClick={() => (shared ? setAccepting(area.id) : answer(area, true))}>
                {t.accept}
              </Button>
              <Button onClick={() => answer(area, false)}>{t.notNow}</Button>
            </div>
          </section>
        )
      })}
      {asked && (
        <Sheet title={t.whoAreYou} onClose={() => setAccepting(undefined)}>
          <FacePicker
            label={t.whoAreYou}
            people={household.people}
            onPick={(id) => {
              if (id === asked.passing!.to) answer(asked, true)
              setAccepting(undefined)
            }}
          />
        </Sheet>
      )}
    </>
  )
}

function AreaSheet({ area, onClose }: { area: Area; onClose: () => void }) {
  const t = useMessages()
  const { act, household, person, personId, shared, allowed } = useSession()
  const [editing, setEditing] = useState(false)
  const others = household.people.filter((p) => !area.holderIds.includes(p.id))
  const to = person(area.passing?.to)
  if (editing) return <AreaForm area={area} onClose={onClose} />
  return (
    <Sheet title={area.name} onClose={onClose}>
      {area.includes && <p className="rounded-card bg-card p-4">{area.includes}</p>}
      <div>
        <h3 className="mb-1 text-sm font-medium text-soft">{t.heldBy}</h3>
        <div role="group" aria-label={t.heldBy} className="flex flex-wrap gap-1">
          {household.people.map((p) => (
            <FaceButton
              key={p.id}
              aria-pressed={area.holderIds.includes(p.id)}
              disabled={shared || (p.id !== personId && !allowed('chores'))}
              onClick={() => act({ type: 'hold', area: area.id, person: p.id, on: !area.holderIds.includes(p.id) })}
              face={<Face person={p} size="m" hidden />}
              name={p.name}
            />
          ))}
        </div>
      </div>
      {to ? (
        <div className="flex flex-col gap-2">
          <p>{t.passing(to.name)}</p>
          {!shared && area.passing!.from === personId && (
            <Button onClick={() => act({ type: 'takeBack', area: area.id })}>{t.takeBack}</Button>
          )}
        </div>
      ) : (
        !shared &&
        area.holderIds.includes(personId) &&
        others.length > 0 && (
          <div>
            <h3 className="mb-1 text-sm font-medium text-soft">{t.pass}</h3>
            <FacePicker
              label={t.pass}
              people={others}
              onPick={(id) => id && act({ type: 'pass', area: area.id, person: id })}
            />
          </div>
        )
      )}
      {!shared && allowed('chores') && (
        <Button kind="quiet" onClick={() => setEditing(true)} className="-my-2 -ml-4 self-start">
          {t.change}
        </Button>
      )}
    </Sheet>
  )
}

/** Adds an area, or changes the one it is given. */
function AreaForm({ area, onClose }: { area?: Area; onClose: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, household } = useSession()
  const [name, setName] = useState(area?.name ?? '')
  const [includes, setIncludes] = useState(area?.includes ?? '')
  const [removing, setRemoving] = useState(false)
  const problem = nameProblem(household.areas, name, area?.id)
  return (
    <Sheet title={area ? t.changeArea : t.newArea} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim() || problem) return
          const given = { name: name.trim(), includes: includes.trim() }
          const undo = act(area ? { type: 'changeArea', area: area.id, ...given } : { type: 'addArea', ...given })
          if (undo) say(area ? t.changed(given.name) : t.added(given.name), undo)
          onClose()
        }}
      >
        <TextField
          label={t.areaName}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus={!area}
          autoComplete="off"
          error={problem && t.errors[problem]}
        />
        <TextField
          label={t.includes}
          hint={t.optional}
          value={includes}
          onChange={(e) => setIncludes(e.target.value)}
          autoComplete="off"
        />
        <Button kind="main" type="submit" disabled={!name.trim() || !!problem}>
          {area ? t.save : t.add}
        </Button>
        {area &&
          (removing ? (
            <div className="flex flex-col gap-2">
              <p>{t.removeArea}</p>
              <Button
                onClick={() => {
                  act({ type: 'removeArea', area: area.id })
                  onClose()
                }}
              >
                {t.remove}
              </Button>
            </div>
          ) : (
            <Button kind="quiet" onClick={() => setRemoving(true)}>
              {t.remove}
            </Button>
          ))}
      </form>
    </Sheet>
  )
}

const faceFrame = 'flex w-full min-w-0 flex-col items-center gap-1 rounded-xl py-1 text-sm'

export function Home() {
  const t = useMessages()
  const { household, person, personId, shared, allowed, store } = useSession()
  const roleOf = (p: Person) => household.roles.find((r) => r.id === p.roleId)?.name
  const [looking, setLooking] = useState<string | null>()
  const [open, setOpen] = useState<string>()
  const [adding, setAdding] = useState(false)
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
          {household.areas.length > 0 && <h2 className="px-1 text-sm font-medium text-soft">{t.areas}</h2>}
          <ul className="divide-y divide-line overflow-hidden rounded-card bg-card">
            {household.areas.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => setOpen(a.id)}
                  className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block break-words">{a.name}</span>
                    {a.passing && (
                      <span className="block text-sm text-soft">{t.passing(person(a.passing.to)!.name)}</span>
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
            ))}
          </ul>
          {!shared && allowed('chores') && !household.missing.includes('chores') && (
            <Button onClick={() => setAdding(true)} className="self-start">
              {t.newArea}
            </Button>
          )}
        </section>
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
      {adding && <AreaForm onClose={() => setAdding(false)} />}
    </div>
  )
}
