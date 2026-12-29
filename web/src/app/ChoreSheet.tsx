import { Check } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { whose } from '../household/chores'
import { dayOf, daysBetween } from '../household/days'
import { inOrder } from '../household/turns'
import type { Chore } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'
import { Face } from '../ui/Face'
import { ChoreForm } from './ChoreForm'
import { useSession } from './context'
import { stepWords } from './stepWords'
import { useChoreActions } from './ticking'
import { Card, labelClass, Section } from '../ui/layout'
import { Markdown } from '../ui/MarkdownView'

const One = lazy(() => import('./One'))

/** A chore, and what can be done with it. */
export default function ChoreSheet({
  chore,
  onTick,
  onClose,
}: {
  chore: Chore
  /** Finishes it, as its row does. */
  onTick: () => void
  onClose: () => void
}) {
  const t = useMessages()
  const { person, personId, household, today, shared, allowed } = useSession()
  const actions = useChoreActions()
  const [editing, setEditing] = useState(false)
  const owner = person(whose(chore))
  const area = household.areas.find((a) => a.id === chore.areaId)
  const days = daysBetween(today, chore.day)
  /** Who did it, the last three times: how the home learns how it goes, never a score. */
  const lately = household.completions
    .filter((c) => c.choreId === chore.id)
    .sort((a, b) => b.at - a.at)
    .slice(0, 3)
  const [walking, setWalking] = useState(false)
  if (walking)
    return (
      <Suspense>
        <One only={chore.id} onClose={onClose} />
      </Suspense>
    )
  if (editing) return <ChoreForm chore={chore} onClose={onClose} />
  return (
    <Sheet title={chore.title} onClose={onClose}>
      <div className="flex items-center gap-3">
        {owner && <Face person={owner} hidden />}
        <p>
          {[owner?.name ?? t.anyone, area?.name, days > 0 ? t.on(days, chore.day) : undefined]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
      {chore.turns && (
        <Section title={t.inTurns} level={3}>
          <ol aria-label={t.inTurns} className="flex flex-wrap gap-x-4 gap-y-2">
            {inOrder(chore).map((id, i) => (
              <li
                key={id}
                aria-current={i === 0 || undefined}
                className="flex items-center gap-2 aria-current:font-semibold"
              >
                <Face person={person(id)!} hidden />
                {person(id)?.name}
              </li>
            ))}
          </ol>
        </Section>
      )}
      {lately.length > 0 && (
        <Section title={t.lately} level={3}>
          <ol aria-label={t.lately} className="flex flex-col gap-2">
            {lately.map((c) => (
              <li key={c.at} className="flex items-center gap-2">
                {person(c.personId) && <Face person={person(c.personId)!} hidden />}
                {person(c.personId)?.name ?? t.anyone} · {t.doneAgo(daysBetween(dayOf(new Date(c.at)), today))}
              </li>
            ))}
          </ol>
        </Section>
      )}
      {chore.steps && (
        <Steps
          chore={chore}
          open={days <= 0}
          onWalk={() => setWalking(true)}
          onLast={() => {
            onTick()
            onClose()
          }}
        />
      )}
      {chore.doneMeans && (
        <Card>
          <h3 className={`mb-1 ${labelClass}`}>{t.doneMeans}</h3>
          <Markdown source={chore.doneMeans} />
        </Card>
      )}
      {days <= 0 && !chore.steps && whose(chore) !== null && (
        <Button
          kind="main"
          onClick={() => {
            onTick()
            onClose()
          }}
          className="flex items-center justify-center gap-2"
        >
          <Check aria-hidden className="size-5" strokeWidth={2.5} />
          {t.finished}
        </Button>
      )}
      {!shared && days <= 0 && whose(chore) === personId && (
        <Button
          onClick={() => {
            actions.giveBack(chore)
            onClose()
          }}
        >
          {t.cannot}
        </Button>
      )}
      {!shared && days <= 0 && whose(chore) === null && (
        <Button
          kind="main"
          onClick={() => {
            actions.take(chore)
            onClose()
          }}
        >
          {t.take}
        </Button>
      )}
      {allowed('chores') && (
        <Button kind="quiet" onClick={() => setEditing(true)} className="-my-2 -ml-4 self-start">
          {t.change}
        </Button>
      )}
    </Sheet>
  )
}

/** The steps of a chore, each with its tick; the last one finishes the chore. */
function Steps({
  chore,
  open,
  onWalk,
  onLast,
}: {
  chore: Chore
  /** It is due: a later day has not begun. */
  open: boolean
  onWalk: () => void
  onLast: () => void
}) {
  const m = useMessages()
  const t = stepWords(m.lang)
  const { act } = useSession()
  const steps = chore.steps!
  const left = steps.filter((s) => !s.done).length
  return (
    <Section title={t.steps} level={3}>
      <ol aria-label={t.steps} className="divide-y divide-line rounded-card bg-card">
        {steps.map((s, i) => (
          <li key={s.title}>
            <label className="flex min-h-13 items-center gap-3 px-4 py-2">
              <input
                type="checkbox"
                checked={!!s.done}
                disabled={!open}
                onChange={() => {
                  if (left === 1 && !s.done) onLast()
                  else act({ type: 'tickStep', chore: chore.id, day: chore.day, name: s.title, on: !s.done })
                }}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className={`grid size-7 shrink-0 place-items-center rounded-full border text-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-current ${s.done ? 'border-act bg-act text-on-act' : 'border-edge text-soft'}`}
              >
                {s.done ? <Check className="size-4" strokeWidth={2.5} /> : i + 1}
              </span>
              <span className={`min-w-0 flex-1 break-words ${s.done ? 'text-soft' : ''}`}>{s.title}</span>
            </label>
          </li>
        ))}
      </ol>
      {open && left > 0 && (
        <Button onClick={onWalk} className="w-full">
          {t.stepByStep}
        </Button>
      )}
    </Section>
  )
}
