import { Fragment, lazy, Suspense, useState, type ReactNode } from 'react'
import { usualHolder } from '../household/chores'
import { dishDrawing, foodOf } from '../household/drawn'
import { eventOf } from '../household/drawnEvents'
import { pictureOf } from '../household/pictures'
import { ways } from '../household/rides'
import { insteadOf, readSentence, type Kind, type Read } from '../household/sentence'
import type { Repeat } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { Drawing } from '../ui/Drawing'
import { Face } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { addWords } from './addWords'
import { useMayAdd, useSession } from './context'
import { useDayName } from './MealSheet'
import { mealWords } from './mealWords'
import { useTimeLabel } from './timeFormat'

const ChoreForm = lazy(() => import('./ChoreForm').then((m) => ({ default: m.ChoreForm })))
const AppointmentSheet = lazy(() => import('./AppointmentSheet'))

const nameOf = (read: Read) => (read.kind === 'meal' ? read.dish : 'title' in read ? read.title : '')
function drawingOf(read: Read): string {
  if (read.kind === 'chore') return `chore-${pictureOf(read) ?? 'note'}`
  if (read.kind === 'appointment') return `event-${eventOf(read.title)}`
  return read.kind === 'meal' ? dishDrawing(read.dish) : 'chore-shopping-cart'
}

/**
 * One field for anything: a sentence becomes a chore, an appointment, things to buy or a meal while it is written, and
 * shows what will be added. It is read on this device, and nothing is kept before Add.
 */
export default function AddSheet({
  start,
  onClose,
}: {
  /** What it is taken for until someone says otherwise: on Shopping, things to buy. */
  start?: Kind
  onClose: () => void
}) {
  const m = useMessages()
  const t = { ...m, ...addWords(m.lang) }
  const say = useSay()
  const { act, allowed, household, person, personId, shared, today } = useSession()
  const kinds = useMayAdd()
  const [text, setText] = useState('')
  const [kind, setKind] = useState(start)
  const [details, setDetails] = useState(false)
  const [now] = useState(() => new Date().toTimeString().slice(0, 5))
  const read = readSentence(
    text,
    { household, lang: m.lang, today, now, me: shared ? undefined : personId },
    kinds,
    kind,
  )
  const instead = read && insteadOf(household, read)
  // What comes from Mealie is changed there.
  const ready = !!read && !(read.kind === 'shopping' && !read.entries.length) && !instead?.mealie

  if (details && read?.kind === 'chore')
    return (
      <Suspense>
        <ChoreForm start={read} onClose={onClose} />
      </Suspense>
    )
  if (details && read?.kind === 'appointment')
    return (
      <Suspense>
        <AppointmentSheet start={read} day={read.day} onClose={onClose} />
      </Suspense>
    )

  const add = () => {
    if (!read || !ready) return
    if (read.kind === 'shopping') {
      say(t.onList(read.entries.map((e) => e.name)), act({ type: 'addShopping', entries: read.entries }))
    } else if (read.kind === 'meal') {
      const { day, mealtime, dish, cookId } = read
      say(t.added(dish), act({ type: 'setMeal', day, mealtime, dish, person: cookId }))
    } else if (read.kind === 'chore') {
      const { title, day, repeat, areaId } = read
      const holderId = read.holderId ?? usualHolder(household, areaId ?? '')
      say(t.added(title), act({ type: 'addChore', input: { title, day, holderId, repeat, areaId } }))
    } else {
      const { title, day, time, repeat, people } = read
      const names = people.flatMap((id) => person(id)?.name ?? [])
      const whom = names.length ? new Intl.ListFormat(m.lang).format(names) : undefined
      const rides = (allowed('chores') ? ways : []).flatMap((way) => {
        const who = read.rides[way]
        return who ? [{ way, title: t.goesChore[way](title, whom), person: who }] : []
      })
      say(t.added(title), act({ type: 'addAppointment', plan: { title, place: '', day, time, repeat, people, rides } }))
    }
    onClose()
  }

  const one = household.people.find((p) => shared || p.id !== personId)
  const other = household.people.find((p) => p !== one && p.id !== personId) ?? household.people.find((p) => p !== one)
  const examples = t
    .forInstance(one?.name ?? '', other?.name ?? '')
    .filter(([k, , alone]) => kinds.includes(k as Kind) && (alone || (one && other)))
  return (
    <Sheet title={t.addAnything} onClose={onClose}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <textarea
          aria-label={t.what}
          placeholder={t.asYouSay}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
            e.preventDefault()
            add()
          }}
          autoFocus
          autoComplete="off"
          enterKeyHint="done"
          rows={2}
          maxLength={500}
          className="field-sizing-content min-h-21 w-full resize-none rounded-card bg-card px-4 py-3 font-display text-2xl leading-tight font-bold tracking-tight placeholder:text-soft"
        />
        {read ? (
          <>
            {kinds.length > 1 && (
              <Chips
                small
                label={t.kind}
                value={read.kind}
                onChange={setKind}
                options={kinds.map((k) => ({ value: k, label: t.kinds[k] }))}
              />
            )}
            <Preview read={read} instead={instead && t.insteadOf(instead.dish)} />
            <div className="flex gap-2">
              <Button kind="main" type="submit" disabled={!ready} className="min-h-13 flex-1">
                {t.add}
              </Button>
              {(read.kind === 'chore' || read.kind === 'appointment') && (
                <Button onClick={() => setDetails(true)} className="min-h-13">
                  {t.details}
                </Button>
              )}
            </div>
          </>
        ) : (
          <ul className="flex flex-col gap-2">
            {examples.map(([k, example]) => (
              <li key={k}>
                <button
                  type="button"
                  onClick={(e) => {
                    setText(example)
                    setKind(k as Kind)
                    e.currentTarget.form?.querySelector('textarea')?.focus()
                  }}
                  className="flex min-h-13 w-full items-center gap-3 rounded-card bg-card px-4 py-2 text-left"
                >
                  <Drawing
                    name={{ appointment: 'event-day', shopping: 'food-milk', meal: 'dish-pasta' }[k] ?? 'chore-trash-2'}
                    className="size-8 shrink-0"
                  />
                  {example}
                </button>
              </li>
            ))}
          </ul>
        )}
      </form>
    </Sheet>
  )
}

const Piece = ({ children }: { children: ReactNode }) => (
  <li className="flex min-h-10 items-center gap-2 rounded-full bg-card px-3.5 py-1 has-aria-hidden:pl-1">
    {typeof children === 'string' ? <span className="first-letter:uppercase">{children}</span> : children}
  </li>
)

/** What will be added, as the home will see it. */
function Preview({ read, instead }: { read: Read; instead?: string }) {
  const m = useMessages()
  const timeLabel = useTimeLabel()
  const t = { ...m, ...addWords(m.lang) }
  const { allowed, household, person } = useSession()
  const { cooks } = mealWords(m.lang)
  const dayName = useDayName()
  const again = (r?: Repeat) => r && <Piece>{t.everyDays(r.days)}</Piece>
  const face = (id: string | null | undefined, text?: (name: string) => string) => {
    const p = person(id)
    return (
      p && (
        <Piece key={p.id}>
          <Face person={p} hidden />
          {text?.(p.name) ?? p.name}
        </Piece>
      )
    )
  }
  if (read.kind === 'shopping')
    return (
      <ul aria-live="polite" className="flex flex-wrap gap-2 rounded-card bg-tint p-3">
        {read.entries.map((e, n) => {
          const food = foodOf(e.name)
          return (
            <li key={n} className="flex min-h-12 items-center gap-2 rounded-xl bg-card px-3 py-1">
              {food && <Drawing name={`food-${food}`} className="size-9" />}
              <span className="font-medium break-words first-letter:uppercase">{e.name}</span>
              {e.quantity && <span className="text-soft">{e.quantity}</span>}
            </li>
          )
        })}
      </ul>
    )
  const holder = read.kind === 'chore' ? (read.holderId ?? usualHolder(household, read.areaId ?? '')) : undefined
  const whose = person(read.kind === 'appointment' ? read.people[0] : read.kind === 'meal' ? read.cookId : holder)
  const area = read.kind === 'chore' && household.areas.find((a) => a.id === read.areaId)
  const mealtime = read.kind === 'meal' && household.mealtimes.find((x) => x.id === read.mealtime)
  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-3 rounded-card p-4"
      style={{ background: `var(--${whose?.hue ?? 'tint'})` }}
    >
      <div className="flex items-center gap-4">
        <Drawing name={drawingOf(read)} className="h-18 w-20 shrink-0" />
        <p className="min-w-0 font-display text-2xl leading-tight font-bold tracking-tight break-words">
          {nameOf(read)}
        </p>
      </div>
      <ul className="flex flex-wrap gap-2">
        {read.kind === 'chore' && (face(holder) || <Piece>{t.anyone}</Piece>)}
        {read.kind === 'appointment' && read.people.map((id) => face(id))}
        <Piece>{dayName(read.day)}</Piece>
        {read.kind === 'appointment' && read.time && <Piece>{timeLabel(read.time)}</Piece>}
        {read.kind !== 'meal' && again(read.repeat)}
        {area && <Piece>{area.name}</Piece>}
        {mealtime && <Piece>{mealtime.name}</Piece>}
        {read.kind === 'meal' && face(read.cookId, cooks)}
        {read.kind === 'appointment' &&
          allowed('chores') &&
          ways.map((way) => read.rides[way] && <Fragment key={way}>{face(read.rides[way], t.goes[way])}</Fragment>)}
        {instead && <Piece>{instead}</Piece>}
      </ul>
    </div>
  )
}
