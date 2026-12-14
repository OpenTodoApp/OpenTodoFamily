import { Check } from 'lucide-react'
import type { MouseEvent } from 'react'

/** The round button that says something is done. */
export const Tick = ({
  label,
  done,
  onClick,
}: {
  label: string
  /** Filled, for the moment before it goes. */
  done?: boolean
  onClick: (e: MouseEvent) => void
}) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="group grid size-14 shrink-0 place-items-center rounded-full"
  >
    <span
      aria-hidden
      className={`grid size-6 place-items-center rounded-full border-[1.5px] group-active:border-act group-active:bg-act group-active:text-on-act ${done ? 'pops border-act bg-act text-on-act' : 'border-edge text-transparent'}`}
    >
      <Check className="size-4" strokeWidth={2.5} />
    </span>
  </button>
)
