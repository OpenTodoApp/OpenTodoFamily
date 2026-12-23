import type { Person } from '../household/types'
import type { Mood } from '../ui/Face'
import { hasMoods, isFaceIcon } from '../ui/icons'
import type { FaceSurface } from './surface'

/** A person as the apps draw them: their drawing, with its mood when it is a creature, or else their first letter. */
export const faceOf = (p: Person, mood?: (id: string) => Mood): FaceSurface => ({
  name: p.name,
  letter: [...p.name][0] ?? '',
  hue: p.hue,
  ...(isFaceIcon(p.icon) && { drawing: p.icon, ...(hasMoods(p.icon) && { mood: mood?.(p.id) ?? 'awake' }) }),
})
