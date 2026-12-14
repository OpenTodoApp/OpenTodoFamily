import { useState } from 'react'
import { whose } from '../household/chores'
import { daysBetween } from '../household/days'
import { inOrder } from '../household/turns'
import type { Chore } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'
import { Face } from '../ui/Face'
import { ChoreForm } from './ChoreForm'
import { useSession } from './context'
import { useChoreActions } from './ticking'

/** A chore, and what can be done with it. */
export default function ChoreSheet({ chore, onClose }: { chore: Chore; onClose: () => void }) {
  const t = useMessages()
  const { person, personId, household, today, shared, allowed } = useSession()
  const actions = useChoreActions()
  const [editing, setEditing] = useState(false)
  const owner = person(whose(chore))
  const area = household.areas.find((a) => a.id === chore.areaId)
  const days = daysBetween(today, chore.day)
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
        <p className="-mt-3 text-soft">
          {t.nextTurns(
            inOrder(chore)
              .slice(1)
              .flatMap((id) => person(id)?.name ?? []),
          )}
        </p>
      )}
      {chore.doneMeans && (
        <div className="rounded-card bg-card p-4">
          <h3 className="mb-1 text-sm font-medium text-soft">{t.doneMeans}</h3>
          <p className="whitespace-pre-line">{chore.doneMeans}</p>
        </div>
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
