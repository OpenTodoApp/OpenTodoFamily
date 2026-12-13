import { useState } from 'react'
import { addArea, answerArea, passArea, takeBackArea, toggleHolding } from '../household/areas'
import type { Area } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Sheet, TextField } from '../ui/controls'
import { Face, FaceButton, FacePicker } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { newId, useSession } from './context'

/** "Would you look after the kitchen?", for the person asked, or for everyone on a shared screen. */
export function AreaRequests() {
  const t = useMessages()
  const say = useSay()
  const { store, household, person, personId, shared } = useSession()
  const [accepting, setAccepting] = useState<string>()
  const waiting = household.areas.filter((a) => a.passing && (shared || a.passing.to === personId))
  const answer = (area: Area, accepts: boolean) => {
    const { from, to } = area.passing!
    const undo = store.act((h) => answerArea(h, area.id, to, accepts))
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
            className={`flex gap-3 rounded-card bg-card p-4 ${shared ? 'flex-wrap items-center justify-between' : 'flex-col'}`}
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
  const { store, household, person, personId, shared } = useSession()
  const others = household.people.filter((p) => !area.holderIds.includes(p.id))
  const to = person(area.passing?.to)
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
              disabled={shared}
              onClick={() => store.act((h) => toggleHolding(h, area.id, p.id))}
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
            <Button onClick={() => store.act((h) => takeBackArea(h, area.id, personId))}>{t.takeBack}</Button>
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
              onPick={(id) => id && store.act((h) => passArea(h, area.id, personId, id))}
            />
          </div>
        )
      )}
    </Sheet>
  )
}

function AddArea({ onClose }: { onClose: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { store } = useSession()
  const [name, setName] = useState('')
  const [includes, setIncludes] = useState('')
  return (
    <Sheet title={t.newArea} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          say(
            t.added(name.trim()),
            store.act((h) => addArea(h, newId(), name, includes)),
          )
          onClose()
        }}
      >
        <TextField
          label={t.areaName}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          autoComplete="off"
        />
        <TextField
          label={t.includes}
          hint={t.includesHint}
          value={includes}
          onChange={(e) => setIncludes(e.target.value)}
          autoComplete="off"
        />
        <Button kind="main" type="submit" disabled={!name.trim()}>
          {t.add}
        </Button>
      </form>
    </Sheet>
  )
}

export function Home() {
  const t = useMessages()
  const { household, person, personId, shared } = useSession()
  const [open, setOpen] = useState<string>()
  const [adding, setAdding] = useState(false)
  const area = household.areas.find((a) => a.id === open)
  return (
    <div className="flex flex-col gap-8">
      <section>
        <h2 className="mb-3 px-1 text-sm font-medium text-soft">{t.people}</h2>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-x-2 gap-y-4">
          {household.people.map((p) => (
            <li key={p.id} className="flex min-w-0 flex-col items-center gap-1">
              <Face person={p} size="l" hidden />
              <span
                className={`w-full text-center text-sm break-words ${!shared && p.id === personId ? 'font-semibold' : ''}`}
              >
                {!shared && p.id === personId ? t.youAre(p.name) : p.name}
              </span>
            </li>
          ))}
        </ul>
      </section>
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
        {!shared && (
          <Button onClick={() => setAdding(true)} className="self-start">
            {t.newArea}
          </Button>
        )}
      </section>
      {area && <AreaSheet area={area} onClose={() => setOpen(undefined)} />}
      {adding && <AddArea onClose={() => setAdding(false)} />}
    </div>
  )
}
