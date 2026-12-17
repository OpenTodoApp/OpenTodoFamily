import type { MouseEvent } from 'react'
import type { Picture } from '../household/pictures'
import type { Hue } from '../household/types'
import { ChorePicture } from './ChorePicture'

/** A chore's picture that is also its tick: it fills with a check for the moment before the chore goes. */
export const PictureTick = ({
  label,
  picture,
  hue,
  done,
  onClick,
}: {
  label: string
  picture?: Picture
  hue?: Hue
  done?: boolean
  onClick: (e: MouseEvent) => void
}) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="grid size-14 shrink-0 place-items-center rounded-2xl active:scale-95 motion-safe:transition-transform"
  >
    <span className={done ? 'pops' : ''}>
      <ChorePicture picture={picture} hue={hue} done={done} />
    </span>
  </button>
)
