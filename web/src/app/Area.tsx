import { lazy, Suspense, useState } from 'react'
import { choresOf, inputOf, whose } from '../household/chores'
import { dayOf, daysBetween } from '../household/days'
import { nameProblem } from '../household/people'
import { every, givenTo, goesWith, intervals, moreOrLess } from '../household/rooms'
import type { Area, Chore, Repeat, Which } from '../household/types'
import { type Lang, useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'
import { CheckField, TextField } from '../ui/fields'
import { fromThisWeek } from '../household/weekly'
import { Face, FaceButton } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { PictureTick } from '../ui/Tick'
import { pictureOf } from '../household/pictures'
import { useOneTap } from '../ui/useOneTap'
import { ChoreForm } from './ChoreForm'
import { useSession } from './context'
import { useChoreActions, WhoDidIt } from './ticking'
import { Card, CardList, labelClass } from '../ui/layout'

const RoomHome = lazy(() => import('./homes').then((m) => ({ default: m.RoomHome })))

/** The words of a room in turns, apart: only this sheet needs them. */
export const weekWords = (lang: Lang) => {
  const list = (names: string[]) => new Intl.ListFormat(lang).format(names)
  if (lang === 'de')
    return {
      weekly: 'Eine Woche pro Person',
      weeklyHint: 'Jede Woche gehört alles einer Person: bemerken, daran denken, machen. Wechsel ist am Montag.',
      order: ([first, ...rest]: string[]) => `Diese Woche ${first}, dann ${list(rest)}`,
    }
  if (lang === 'ru')
    return {
      weekly: 'По неделе на человека',
      weeklyHint: 'Каждую неделю всё у одного человека: заметить, помнить, сделать. Смена в понедельник.',
      order: ([first, ...rest]: string[]) => `На этой неделе ${first}, потом ${list(rest)}`,
    }
  return lang === 'it'
    ? {
        weekly: 'Una settimana a testa',
        weeklyHint: 'Ogni settimana tutto a una persona: notarlo, ricordarlo, farlo. Cambia il lunedì.',
        order: ([first, ...rest]: string[]) => `Questa settimana ${first}, poi ${list(rest)}`,
      }
    : {
        weekly: 'A week each',
        weeklyHint: 'Each week all of it is one person’s: noticing, remembering, doing. It changes on Monday.',
        order: ([first, ...rest]: string[]) => `This week ${first}, then ${list(rest)}`,
      }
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
      <h3 className={`mb-1 ${labelClass}`}>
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
    say(
      t.changed(c.title),
      act({ type: 'changeChore', chore: c.id, input: { ...inputOf(c), ...moreOrLess(c, days, today) } }),
    )
  }
  return (
    <>
      {chores.length > 0 && (
        <CardList>
          {chores.map((c) => {
            const days = daysBetween(today, c.day)
            const done = c.doneAt && daysBetween(dayOf(new Date(c.doneAt)), today)
            return (
              <li key={c.id} className="flex min-h-14 items-center pr-3">
                <PictureTick
                  label={t.tick(c.title)}
                  picture={pictureOf(c, area.name)}
                  hue={household.people.find((p) => p.id === whose(c))?.hue}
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
        </CardList>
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
  const { act, household, person, personId, shared, allowed, store, today } = useSession()
  const [editing, setEditing] = useState(false)
  const [chore, setChore] = useState<{ id: string; asking: boolean }>()
  const [back] = useState(() => () => setChore(undefined))
  const [holding, setHolding] = useState(false)
  // Who is asked, and who may take the request back.
  const to = person(area.passing && (area.passing.offered ? area.passing.from : area.passing.to))
  const asker = area.passing && (area.passing.offered ? area.passing.to : area.passing.from)
  const turning = choresOf(household, area.id).some((c) => c.turns && goesWith(c, area.holderIds))
  const week = area.weekly && weekWords(t.lang).order(fromThisWeek(area.weekly, today).map((id) => person(id)!.name))
  const below = to ? t.passing(to.name) : (week ?? (turning && t.inTurns))
  const opened = household.chores.find((c) => c.id === (chore && store.idNow(chore.id)) && !c.finished)
  if (holding) return <WhoHolds area={area} onClose={() => setHolding(false)} onSaved={onClose} />
  if (editing) return <AreaForm area={area} onClose={onClose} />
  if (opened)
    return chore!.asking ? <WhoDidIt chore={opened} onClose={back} /> : <ChoreForm chore={opened} onClose={back} />
  return (
    <Sheet title={area.name} onClose={onClose}>
      {area.includes && <Card>{area.includes}</Card>}
      <AreaChores
        area={area}
        onEdit={(c) => setChore({ id: c.id, asking: false })}
        onAsk={(c) => setChore({ id: c.id, asking: true })}
      />
      <section className="flex flex-col gap-2">
        <h3 className={`${labelClass}`}>{t.heldBy}</h3>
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
              asker === personId && (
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
  const { act, person, personId, allowed, today } = useSession()
  const w = weekWords(t.lang)
  const [was] = useState(() => (area.weekly ? fromThisWeek(area.weekly, today) : area.holderIds))
  const [ids, setIds] = useState(was)
  const [weekly, setWeekly] = useState(!!area.weekly)
  // Who may change the chores decides the turns; anyone else joins or leaves them, as they would hold a room.
  const turnsByHand = allowed('chores') && (weekly || !!area.weekly)
  const added = ids.filter((id) => !was.includes(id))
  const removed = was.filter((id) => !ids.includes(id))
  const mineTo = added.length === 1 && removed.length === 1 && removed[0] === personId ? person(added[0]) : undefined
  const asked = mineTo && (mineTo.account || !allowed('chores')) ? mineTo : undefined
  const save = () => {
    if (turnsByHand) {
      const undo = act({ type: 'setWeekly', area: area.id, order: weekly ? ids : [] })
      if (undo) say(t.changed(area.name), undo)
      return onSaved()
    }
    if (asked && !area.weekly) {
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
        hint={ids.length > 1 && !weekly ? t.inTurns : undefined}
        ids={ids}
        // Without a say over chores, only oneself, or one person in one's own place.
        disabled={(id) =>
          id !== personId && !allowed('chores') && !(removed.includes(personId) && (!added.length || added[0] === id))
        }
        onTap={(id) =>
          setIds((now) => {
            if (now.includes(id)) return now.filter((p) => p !== id)
            // Back in one's own place, nobody is asked to take it.
            return id === personId && !allowed('chores') ? [...new Set([...was, id])] : [...now, id]
          })
        }
      />
      {allowed('chores') && (ids.length > 1 || weekly) && (
        <CheckField label={w.weekly} hint={w.weeklyHint} on={weekly} set={setWeekly} />
      )}
      {weekly && ids.length > 1 && (
        <p className="-mt-2 text-sm text-soft">{w.order(ids.map((id) => person(id)!.name))}</p>
      )}
      <Button kind="main" onClick={save}>
        {asked && !area.weekly ? t.ask(asked.name) : t.save}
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
  const [home, setHome] = useState<Which | ''>(area.home ?? '')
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
          const given = { name: name.trim(), includes: includes.trim(), ...(household.homes && { home }) }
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
        {household.homes && (
          <Suspense>
            <RoomHome value={home} onChange={setHome} />
          </Suspense>
        )}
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
