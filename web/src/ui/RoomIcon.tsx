import { roomOf } from '../household/drawn'
import { Drawing } from './Drawing'

/** A room, or a part of the home, known by its name. */
export const RoomIcon = ({ name, className = 'size-9' }: { name: string; className?: string }) => (
  <Drawing name={roomOf(name)} className={`shrink-0 ${className}`} />
)
