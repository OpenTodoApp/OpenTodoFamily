import { ArrowDown, ArrowUp } from 'lucide-react'
import { useState } from 'react'
import { inSharedOrder } from '../household/order'
import { useMessages } from '../i18n'
import { IconButton, Sheet } from '../ui/controls'
import { SheetStatus } from '../ui/SheetStatus'
import { CardList } from '../ui/layout'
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
  return (
    <Sheet title={t.onTheTablet} onClose={onClose}>
      <p className="text-soft">{t.onTheTabletHow}</p>
      <CardList ordered>
        {people.map((p, i) => (
          <li key={p.id} className="flex min-h-16 items-center gap-3 pr-2 pl-4">
            <Face person={p} size="m" hidden />
            <span className="min-w-0 flex-1 break-words">{p.name}</span>
            <IconButton icon={ArrowUp} label={t.moveEarlier(p.name)} disabled={i === 0} onClick={() => move(i, -1)} />
            <IconButton
              icon={ArrowDown}
              label={t.moveLater(p.name)}
              disabled={i === people.length - 1}
              onClick={() => move(i, 1)}
            />
          </li>
        ))}
      </CardList>
      <SheetStatus line={undo && { text: t.ordered, undo }} onUndo={() => setUndo(undefined)} />
    </Sheet>
  )
}
