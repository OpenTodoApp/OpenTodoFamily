import type { Change, Household } from './types'

/** The colours a home can have. The first is what it has until it chooses. The server has the same list. */
export const colours = [
  'green',
  'lagoon',
  'sky',
  'indigo',
  'lavender',
  'rose',
  'brick',
  'clay',
  'honey',
  'graphite',
] as const
export type Colour = (typeof colours)[number]

/** What is missing stays as it is; an empty picture is none. */
export interface LookInput {
  colour?: Colour
  picture?: string
}

export function setLook(h: Household, input: LookInput): Change {
  const { colour = h.colour, picture = h.picture } = input
  return {
    household: { ...h, colour, picture },
    undo: (now) => ({ ...now, colour: h.colour, picture: h.picture }),
  }
}
