import { Check } from 'lucide-react'
import type { Picture } from '../household/pictures'
import type { Hue } from '../household/types'
import { Drawing } from './Drawing'

/** A chore's drawing on its own; a list with two ticks when no picture fits. */
export const ChoreDrawing = ({ picture, className }: { picture?: Picture; className?: string }) => (
  <Drawing name={`chore-${picture ?? 'note'}`} className={className} />
)

const sizes = { m: 'size-12 rounded-2xl', xl: 'size-40 rounded-[2.5rem]' }

/** A chore's drawing on the pale colour of whose it is; a tick once it is done. */
export function ChorePicture({
  picture,
  hue,
  done,
  size = 'm',
}: {
  picture?: Picture
  hue?: Hue
  done?: boolean
  size?: keyof typeof sizes
}) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center ${sizes[size]} ${done ? 'bg-act text-on-act' : ''}`}
      style={done ? undefined : { background: `var(--${hue ?? 'tint'})` }}
    >
      {done ? (
        <Check className="size-[58%]" strokeWidth={2.5} />
      ) : (
        <ChoreDrawing picture={picture} className="size-[78%]" />
      )}
    </span>
  )
}
