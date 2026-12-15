import { ArrowDown, ArrowUp } from 'lucide-react'
import { useState } from 'react'
import { inSharedOrder } from '../household/order'
import { useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'
import { Face } from '../ui/Face'
import { useSession } from './context'
import { kitchenWords } from './kitchenWords'

/** The order of people on the shared screen: each move is saved at once, with Undo in the sheet itself, as a toast would be under it. */
export function TabletOrder({ onClose }: { onClose: () => void }) {
  const m = useMessages()
  const t = { ...m, ...kitchenWords(m.lang) }
  const [undo, setUndo] = useState<() => void>()
  const { act, household } = useSession()
  const people = inSharedOrder(household.people)
  const move = (at: number, by: -1 | 1) => {
    const order = people.map((p) => p.id)
    ;[order[at], order[at + by]] = [order[at + by], order[at]]
    const back = act({ type: 'orderPeople', order })
    setUndo(() => back)
  }
  const arrow = 'grid size-11 shrink-0 place-items-center rounded-full text-soft disabled:opacity-30'
  return (
    <Sheet title={t.onTheTablet} onClose={onClose}>
      <p className="text-soft">{t.onTheTabletHow}</p>
      <ol className="divide-y divide-line overflow-hidden rounded-card bg-card">
        {people.map((p, i) => (
          <li key={p.id} className="flex min-h-16 items-center gap-3 pr-2 pl-4">
            <Face person={p} size="m" hidden />
            <span className="min-w-0 flex-1 break-words">{p.name}</span>
            <button
              type="button"
              aria-label={t.moveEarlier(p.name)}
              disabled={i === 0}
              onClick={() => move(i, -1)}
              className={arrow}
            >
              <ArrowUp aria-hidden className="size-5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              aria-label={t.moveLater(p.name)}
              disabled={i === people.length - 1}
              onClick={() => move(i, 1)}
              className={arrow}
            >
              <ArrowDown aria-hidden className="size-5" strokeWidth={1.75} />
            </button>
          </li>
        ))}
      </ol>
      <div role="status" className={undo ? 'flex min-h-11 flex-wrap items-center gap-x-2' : 'sr-only'}>
        {undo && (
          <>
            {t.ordered}
            <Button
              kind="quiet"
              onClick={() => {
                undo()
                setUndo(undefined)
              }}
            >
              {t.undo}
            </Button>
          </>
        )}
      </div>
    </Sheet>
  )
}
