import { useState } from 'react'
import { whose } from '../household/chores'
import { dayOf, daysBetween } from '../household/days'
import { inOrder } from '../household/turns'
import type { Chore } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'
import { Face } from '../ui/Face'
import { ChoreForm } from './ChoreForm'
import { useSession } from './context'
import { useChoreActions } from './ticking'
import { Card, labelClass, Section } from '../ui/layout'

/** A chore, and what can be done with it. */
export default function ChoreSheet({ chore, onClose }: { chore: Chore; onClose: () => void }) {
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
      {chore.doneMeans && (
        <Card>
          <h3 className={`mb-1 ${labelClass}`}>{t.doneMeans}</h3>
          <p className="whitespace-pre-line">{chore.doneMeans}</p>
        </Card>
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
