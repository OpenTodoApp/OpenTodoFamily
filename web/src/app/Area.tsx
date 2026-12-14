import { useState } from 'react'
import { choresOf, whose } from '../household/chores'
import { dayOf, daysBetween } from '../household/days'
import { nameProblem } from '../household/people'
import { every, givenTo, goesWith, intervals, moreOrLess } from '../household/rooms'
import type { Area, Chore, Repeat } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Sheet, TextField } from '../ui/controls'
import { Face, FaceButton, FacePicker } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { Tick } from '../ui/Tick'
import { useOneTap } from '../ui/useOneTap'
import { ChoreForm } from './ChoreForm'
import { useSession } from './context'
import { useChoreActions, WhoDidIt } from './ticking'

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

/** Who looks after an area, and has its chores: nobody, one, or several in turns. */
export function Holders({
  label,
  hint,
  ids,
  onTap,
  disabled,
}: {
  label: string
  hint?: string
  ids: string[]
  onTap: (id: string) => void
  disabled?: (id: string) => boolean
}) {
  const { household } = useSession()
  return (
    <div>
      <h3 className="mb-1 text-sm font-medium text-soft">
        {label}
        {hint && ` · ${hint}`}
      </h3>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1">
        {household.people.map((p) => (
          <FaceButton
            key={p.id}
            aria-pressed={ids.includes(p.id)}
            disabled={disabled?.(p.id)}
            onClick={() => onTap(p.id)}
            face={<Face person={p} size="m" hidden />}
            name={p.name}
          />
        ))}
      </div>
    </div>
  )
}

/** How often something comes back, also when it is not one of the usual intervals. */
export function Often({
  label,
  repeat,
  onChange,
}: {
  label: string
  repeat?: Repeat
  onChange: (days: number) => void
}) {
  const t = useMessages()
  const usual = repeat && !repeat.rule && intervals.includes(repeat.days)
  return (
    <select
      aria-label={label}
      value={usual ? repeat.days : ''}
      onChange={(e) => onChange(Number(e.target.value))}
      className="min-h-11 max-w-38 shrink-0 rounded-xl border border-line bg-card pl-2 text-sm"
    >
      {!usual && <option value="">{!repeat ? t.once : repeat.rule ? t.asInOpenTodo : t.everyDays(repeat.days)}</option>}
      {intervals.map((n) => (
        <option key={n} value={n}>
          {t.everyDays(n)}
        </option>
      ))}
    </select>
  )
}

function AreaChores({ area, onEdit, onAsk }: { area: Area; onEdit: (c: Chore) => void; onAsk: (c: Chore) => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, household, personId, shared, allowed, today } = useSession()
  const { tick } = useChoreActions()
  const oneTap = useOneTap()
  const [title, setTitle] = useState('')
  const chores = choresOf(household, area.id)
  const change = (c: Chore, days: number) => {
    const { id, standIn: _, finished: __, doneAt: ___, ...input } = c
    say(t.changed(c.title), act({ type: 'changeChore', chore: id, input: { ...input, ...moreOrLess(c, days, today) } }))
  }
  return (
    <>
      {chores.length > 0 && (
        <ul className="divide-y divide-line rounded-card bg-card">
          {chores.map((c) => {
            const days = daysBetween(today, c.day)
            const done = c.doneAt && daysBetween(dayOf(new Date(c.doneAt)), today)
            return (
              <li key={c.id} className="flex min-h-14 items-center pr-3">
                <Tick
                  label={t.tick(c.title)}
                  onClick={(e) => {
                    if (!oneTap(e)) return
                    if (shared && whose(c) === null) onAsk(c)
                    else tick(c, whose(c) ?? personId)
                  }}
                />
                <button
                  type="button"
                  aria-haspopup="dialog"
                  disabled={!allowed('chores')}
                  onClick={() => onEdit(c)}
                  className="min-h-14 min-w-0 flex-1 rounded-xl py-2 pr-2 text-left"
                >
                  <span className="block break-words">{c.title}</span>
                  <span className="block text-sm text-soft">
                    {done !== undefined ? t.doneAgo(done) : days > 0 ? t.inDays(days) : t.today}
                  </span>
                </button>
                {allowed('chores') ? (
                  <Often label={t.howOften(c.title)} repeat={c.repeat} onChange={(n) => n && change(c, n)} />
                ) : (
                  c.repeat && !c.repeat.rule && <span className="text-sm text-soft">{t.everyDays(c.repeat.days)}</span>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {allowed('chores') && (
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!title.trim()) return
            const input = givenTo(
              { title: title.trim(), day: today, areaId: area.id, repeat: every(7, false), holderId: null },
              area.holderIds,
            )
            say(t.added(input.title), act({ type: 'addChore', input }))
            setTitle('')
          }}
        >
          <div className="min-w-0 flex-1">
            <TextField
              label={t.anotherThing}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoComplete="off"
              enterKeyHint="done"
            />
          </div>
          <Button type="submit" disabled={!title.trim()} className="min-h-12">
            {t.add}
          </Button>
        </form>
      )}
    </>
  )
}

export function AreaSheet({ area, onClose }: { area: Area; onClose: () => void }) {
  const t = useMessages()
  const { act, household, person, personId, shared, allowed, store } = useSession()
  const [editing, setEditing] = useState(false)
  const [chore, setChore] = useState<{ id: string; asking: boolean }>()
  const [back] = useState(() => () => setChore(undefined))
  const [holding, setHolding] = useState(false)
  const to = person(area.passing?.to)
  const turning = choresOf(household, area.id).some((c) => c.turns && goesWith(c, area.holderIds))
  const below = to ? t.passing(to.name) : turning && t.inTurns
  const opened = household.chores.find((c) => c.id === (chore && store.idNow(chore.id)) && !c.finished)
  if (holding) return <WhoHolds area={area} onClose={() => setHolding(false)} onSaved={onClose} />
  if (editing) return <AreaForm area={area} onClose={onClose} />
  if (opened)
    return chore!.asking ? <WhoDidIt chore={opened} onClose={back} /> : <ChoreForm chore={opened} onClose={back} />
  return (
    <Sheet title={area.name} onClose={onClose}>
      {area.includes && <p className="rounded-card bg-card p-4">{area.includes}</p>}
      <AreaChores
        area={area}
        onEdit={(c) => setChore({ id: c.id, asking: false })}
        onAsk={(c) => setChore({ id: c.id, asking: true })}
      />
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium text-soft">{t.heldBy}</h3>
        <div className="flex min-h-14 items-center gap-3 rounded-card bg-card py-2 pl-4">
          {area.holderIds.length > 0 && (
            <span className="flex shrink-0 -space-x-1.5">
              {area.holderIds.slice(0, 4).map((id) => (
                <Face key={id} person={person(id)!} hidden />
              ))}
            </span>
          )}
          <span className="min-w-0 flex-1 pr-4">
            <span className="block break-words">
              {area.holderIds.map((id) => person(id)!.name).join(', ') || t.noOne}
            </span>
            {below && <span className="block text-sm text-soft">{below}</span>}
          </span>
          {!shared &&
            (to ? (
              area.passing!.from === personId && (
                <Button kind="quiet" onClick={() => act({ type: 'takeBack', area: area.id })}>
                  {t.takeBack}
                </Button>
              )
            ) : (
              <Button kind="quiet" aria-label={t.changeWho} onClick={() => setHolding(true)}>
                {t.change}
              </Button>
            ))}
        </div>
      </section>
      {!shared && allowed('chores') && (
        <Button kind="quiet" onClick={() => setEditing(true)} className="-my-2 -ml-4 self-start">
          {t.changeArea}
        </Button>
      )}
    </Sheet>
  )
}

/** Chooses who looks after an area. Handing mine to someone with an account asks them; the rest is saved. */
function WhoHolds({ area, onClose, onSaved }: { area: Area; onClose: () => void; onSaved: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, person, personId, allowed } = useSession()
  const [ids, setIds] = useState(area.holderIds)
  const added = ids.filter((id) => !area.holderIds.includes(id))
  const removed = area.holderIds.filter((id) => !ids.includes(id))
  const mineTo = added.length === 1 && removed.length === 1 && removed[0] === personId ? person(added[0]) : undefined
  const asked = mineTo && (mineTo.account || !allowed('chores')) ? mineTo : undefined
  const save = () => {
    if (asked) {
      act({ type: 'pass', area: area.id, person: asked.id })
      return onClose()
    }
    const hold = (id: string, on: boolean) => act({ type: 'hold', area: area.id, person: id, on })
    const undos = [...added.map((id) => hold(id, true)), ...removed.map((id) => hold(id, false))]
    if (undos.length) say(t.changed(area.name), () => undos.reverse().forEach((undo) => undo?.()))
    onSaved() // Undo cannot be reached below an open sheet
  }
  return (
    <Sheet title={area.name} onClose={onClose}>
      <Holders
        label={t.heldBy}
        hint={ids.length > 1 ? t.inTurns : undefined}
        ids={ids}
        // Without a say over chores, only oneself, or one person in one's own place.
        disabled={(id) =>
          id !== personId && !allowed('chores') && !(removed.includes(personId) && (!added.length || added[0] === id))
        }
        onTap={(id) =>
          setIds((now) => {
            if (now.includes(id)) return now.filter((p) => p !== id)
            // Back in one's own place, nobody is asked to take it.
            return id === personId && !allowed('chores') ? [...new Set([...area.holderIds, id])] : [...now, id]
          })
        }
      />
      <Button kind="main" onClick={save}>
        {asked ? t.ask(asked.name) : t.save}
      </Button>
    </Sheet>
  )
}

function AreaForm({ area, onClose }: { area: Area; onClose: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, household } = useSession()
  const [name, setName] = useState(area.name)
  const [includes, setIncludes] = useState(area.includes ?? '')
  const [removing, setRemoving] = useState(false)
  const count = choresOf(household, area.id).length
  const remove = (chores: boolean) => {
    act({ type: 'removeArea', area: area.id, chores })
    onClose()
  }
  const problem = nameProblem(household.areas, name, area.id)
  return (
    <Sheet title={t.changeArea} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim() || problem) return
          const given = { name: name.trim(), includes: includes.trim() }
          const undo = act({ type: 'changeArea', area: area.id, ...given })
          if (undo) say(t.changed(given.name), undo)
          onClose()
        }}
      >
        <TextField
          label={t.areaName}
          value={name}
          onChange={(e) => setName(e.target.value)}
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
          {t.save}
        </Button>
        {removing ? (
          <div className="flex flex-col gap-2">
            <p>{t.removeArea(count)}</p>
            <Button onClick={() => remove(true)}>{t.removeBoth}</Button>
            <Button onClick={() => remove(false)}>{t.removeOnly}</Button>
          </div>
        ) : (
          <Button kind="quiet" onClick={() => (count ? setRemoving(true) : remove(true))}>
            {t.remove}
          </Button>
        )}
      </form>
    </Sheet>
  )
}
