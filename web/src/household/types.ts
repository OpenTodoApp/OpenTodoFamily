/** A calendar day, `YYYY-MM-DD`, with no time zone. */
export type Day = string

export interface Person {
  id: string
  name: string
  /** The name of a drawing; one the app does not know shows the first letter. */
  icon: string
  hue: Hue
}

export const hues = [
  'red',
  'orange',
  'yellow',
  'lime',
  'green',
  'teal',
  'cyan',
  'blue',
  'indigo',
  'violet',
  'pink',
  'slate',
] as const
export type Hue = (typeof hues)[number]

/** `fixed` counts from the day it was due, `elastic` from the day it was done. */
export interface Repeat {
  days: number
  from: 'fixed' | 'elastic'
}

export interface Chore {
  id: string
  title: string
  /** Who does it every time, or null when it is anyone's. */
  holderId: string | null
  /** The day it is open for. */
  day: Day
  /** Who has only this day: a person, or null when it was given back. */
  standIn?: { personId: string | null }
  repeat?: Repeat
  areaId?: string
  doneMeans?: string
  /** Set when a chore that does not repeat is finished. */
  finished?: boolean
}

export interface Completion {
  choreId: string
  title: string
  day: Day
  personId: string | null
  /** The day it was ticked. */
  on: Day
}

export interface Area {
  id: string
  name: string
  includes?: string
  holderIds: string[]
  /** A request to hand the area over that waits for an answer. */
  passing?: { from: string; to: string }
}

export interface Aisle {
  id: string
  name: string
}

export interface ShoppingItem {
  id: string
  name: string
  quantity?: string
  aisleId: string
  /** When it was ticked, in milliseconds. */
  tickedAt?: number
}

export interface Household {
  id: string
  name: string
  people: Person[]
  chores: Chore[]
  completions: Completion[]
  areas: Area[]
  aisles: Aisle[]
  shopping: ShoppingItem[]
  /** The aisle a person chose for an item, by its `itemKey`. */
  aisleMemory: Record<string, string>
}

/** What an action gives back: the new household, and how to take only that action back. */
export interface Change {
  household: Household
  undo: (current: Household) => Household
}
