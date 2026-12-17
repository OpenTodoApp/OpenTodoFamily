import { Check } from 'lucide-react'
import { useState, type MouseEvent, type ReactNode } from 'react'
import { AddInput } from '../ui/AddInput'

/** A thing on a list: tapping anywhere ticks it, and one small button at the end does the rest. */
export function ItemRow({
  mark,
  name,
  detail,
  tickedAt,
  lit,
  oneTap,
  onTick,
  children,
}: {
  /** Finds the row again after something was added. */
  mark?: string
  name: string
  detail?: string
  tickedAt?: number
  lit?: boolean
  /** Of the whole list: the next row slides under the finger. */
  oneTap: (e: MouseEvent) => boolean
  onTick: (on: boolean) => void
  children?: ReactNode
}) {
  const ticked = tickedAt !== undefined
  return (
    <li data-item={mark} className={`flex min-h-13 items-center ${lit ? 'bg-well' : ''}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={ticked}
        onClick={(e) => {
          // A second tap within a second is the same tap.
          if (!oneTap(e) || (ticked && Date.now() - tickedAt < 1000)) return
          onTick(!ticked)
        }}
        className="flex min-h-13 min-w-0 flex-1 items-center gap-3 px-4 py-2 text-left"
      >
        <span
          aria-hidden
          className={`grid size-6 shrink-0 place-items-center rounded-full border-[1.5px] ${ticked ? 'border-soft bg-soft text-page' : 'border-edge text-transparent'}`}
        >
          <Check className="size-4" strokeWidth={2.5} />
        </span>
        <span className={`min-w-0 break-words ${ticked ? 'text-soft line-through' : ''}`}>{name}</span>
        {detail && <span className="ml-auto shrink-0 pl-2 text-soft">{detail}</span>}
      </button>
      {children}
    </li>
  )
}

/** The field at the bottom: what is typed goes on the list. */
export function AddField({ label, onAdd }: { label: string; onAdd: (line: string) => boolean }) {
  const [line, setLine] = useState('')
  return (
    <div className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] px-4 py-2 wide:bottom-0 wide:left-28 wide:pb-4 barred:bottom-[env(safe-area-inset-bottom)]">
      <div className="mx-auto max-w-2xl">
        <AddInput label={label} value={line} onChange={setLine} onAdd={() => onAdd(line) && setLine('')} floating />
      </div>
    </div>
  )
}
