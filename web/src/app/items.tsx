import { Check } from 'lucide-react'
import { useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { foodOf } from '../household/drawn'
import { AddInput } from '../ui/AddInput'
import { chip } from '../ui/controls'
import { Drawing } from '../ui/Drawing'
import { Gets } from './Gets'

/** A thing on a list: tapping anywhere ticks it, and one small button at the end does the rest. */
export function ItemRow({
  mark,
  name,
  detail,
  who,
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
  /** The id of who gets it. */
  who?: string | null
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
        {who && <Gets id={who} className="ml-auto" />}
      </button>
      {children}
    </li>
  )
}

/** The field of a list, above it: what is typed goes on the list. */
export function AddField({
  label,
  onAdd,
  offer,
}: {
  label: string
  onAdd: (line: string) => boolean
  /** What the line may become: one tap puts it on the list. */
  offer?: (line: string) => { name: string; line: string }[]
}) {
  const [line, setLine] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const add = (text: string) => onAdd(text) && setLine('')
  const offered = offer?.(line) ?? []
  return (
    <div ref={box} className="flex flex-col gap-2">
      <AddInput label={label} value={line} onChange={setLine} onAdd={() => add(line)} large />
      {offered.length > 0 && (
        <ul aria-label={label} className="flex flex-wrap gap-2">
          {offered.map(({ name, line: whole }) => {
            const food = foodOf(name)
            return (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => {
                    add(whole)
                    box.current?.querySelector('input')?.focus()
                  }}
                  className={`${chip} rounded-full ${food ? 'pl-2.5' : ''}`}
                >
                  {food && <Drawing name={`food-${food}`} className="size-7" />}
                  <span className="first-letter:uppercase">{name}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
