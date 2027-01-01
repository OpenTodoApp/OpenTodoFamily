/** A calendar day, `YYYY-MM-DD`, with no time zone. */
export type Day = string

export interface Away {
  from: Day
  to: Day
}

/** One of the two homes, whatever its name is. */
export type Which = 'a' | 'b'

/** The names of the two homes of people who live in two. */
export type Homes = Record<Which, string>

/** Where someone lives: in one home, or in both, on days that come round again. */
export interface Stay {
  /** Missing for someone who goes between the two. */
  home?: Which
  /** From this day they are in `first`, for as many days as the first of `runs`, then in the other, and so on. */
  from?: Day
  first?: Which
  runs?: number[]
  /** Days on which it is otherwise, both included; the last one that has a day wins. */
  changes?: { from: Day; to: Day; home: Which }[]
}

export interface Person {
  id: string
  name: string
  /** The name of a drawing; one the app does not know shows the first letter. */
  icon: string
  hue: Hue
  /** Shown instead of the drawing: an address, or the picture itself before it has one. */
  photo?: string
  /** Has an OpenTodo account: the name is decided there. */
  account: boolean
  /** Missing without a role; a role that is gone stays as an id that stands for nothing. */
  roleId?: string
  /** The days on which they do nothing here, both included. */
  away?: Away
  /** With two homes, where they live; missing while nobody said. */
  stay?: Stay
  /** Where the home put them on the shared screen, from 1. */
  place?: number
}

/** Has an account next to this home, and was not added to it. */
export interface Outsider extends Person {
  /** Has the home's lists already, so that adding them needs no password. */
  ready: boolean
}

/** A name the family chose, and what its people may change. */
export interface Role {
  id: string
  name: string
  /** People and roles. */
  people: boolean
  /** Chores and areas. */
  chores: boolean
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
  /** OpenTodo's own words, when days cannot say it: "every month". */
  rule?: string
}

/** One of the things that make up a chore. Its title tells it apart. */
export interface Step {
  title: string
  done?: boolean
}

export interface Chore {
  id: string
  title: string
  /** Who does it every time, or null when it is anyone's. */
  holderId: string | null
  /** The day it is open for. */
  day: Day
  /** Who has only this day: a person, or null when it was given back. */
  standIn?: { personId: string | null; /** The app chose, because the usual one is away. */ away?: boolean }
  /** The people who do it one after the other. `holderId` is then whose turn it is. */
  turns?: string[]
  repeat?: Repeat
  areaId?: string
  doneMeans?: string
  /** What it is made of, in order. */
  steps?: Step[]
  /** A drawing someone chose; without one the app guesses from the title. */
  picture?: string
  /** The appointment it belongs to: bringing someone there, or back, or getting ready what they bring. */
  ride?: { eventId: string; way: 'there' | 'back' | 'bag' }
  /** When it was last done, in milliseconds. */
  doneAt?: number
  /** Set when a chore that does not repeat is finished. */
  finished?: boolean
  /** What it is worth, 1 to 10; without, it counts as 1 when the home has stars on. */
  stars?: number
  /** Left out while school is closed: it waits for the first of its days after the holidays. */
  notInHolidays?: boolean
  /** The numbers of the days of the school it goes by. */
  schoolDays?: number[]
  /** A day nobody did is over at midnight, instead of waiting. */
  missedOver?: boolean
  /** The part of the year it is for; missing for all of it. */
  season?: Season
  /** Missing for any time. */
  daypart?: Daypart
  /** Its stars never wait for someone's yes. */
  noYes?: boolean
}

/** From the first of one month to the end of another, 1 to 12, also over New Year. */
export interface Season {
  from: number
  to: number
}

export type Daypart = 'morning' | 'afternoon' | 'evening'

/** What each person's chores were worth: since Monday, since the first of the month, and in all. Never a ranking. */
export interface Stars {
  week: Record<string, number>
  month: Record<string, number>
  total: Record<string, number>
  /** What the home calls them; missing for the app's own word. */
  name?: string
  /** The people whose stars wait for someone's yes. */
  waitFor?: string[]
  /** Days done whose stars still wait, the oldest first. */
  waiting?: WaitingStars[]
  /** Those taken back by hand this month, the latest first. */
  taken?: TakenStars[]
}

/** Stars that someone took back from a person; the title says why. */
export interface TakenStars {
  id: string
  title: string
  personId: string
  at: number
  stars: number
}

/** How a school counts its days: `count` of them, over and over. The first school day from `from` on is number `day`. */
export interface SchoolDays {
  count: number
  from: Day
  day: number
}

/** A day of a chore that is done, and whose stars wait for a yes. */
export interface WaitingStars {
  id: string
  choreId: string
  title: string
  day: Day
  personId: string
  /** When it was ticked, in milliseconds. */
  at: number
  stars: number
}

/** Something the home offers for stars. */
export interface Reward {
  id: string
  name: string
  stars: number
  /** The name of a drawing. */
  icon?: string
}

/** A reward someone asked for, at the price of then; `at` is when they had it. */
export interface Wish extends Reward {
  personId: string
  at?: number
}

/** What stars can be spent on. A person's own stars are theirs until someone else says yes. */
export interface Rewards {
  list: Reward[]
  asked: Wish[]
  /** The latest, the newest first. */
  had: Wish[]
  /** What each person has to spend, also what is kept for their wishes. */
  left: Record<string, number>
}

export interface Completion {
  choreId: string
  title: string
  day: Day
  personId: string | null
  /** When it was ticked, in milliseconds. */
  at: number
}

export interface Area {
  id: string
  name: string
  includes?: string
  holderIds: string[]
  /** A request to hand the area over that waits for an answer. */
  passing?: {
    from: string
    to: string
    /** The other one asked to take it, and whoever holds it answers. */
    offered?: boolean
  }
  /** Which of the two homes it is in; missing for both. */
  home?: Which
  /** In turns week by week: its people in turn order, turned so that whose week it is follows from the date. */
  weekly?: string[]
}

/** A part of a list, such as an aisle of the store, or a mealtime. */
export interface Section {
  id: string
  name: string
  /** What a ready-made aisle has, such as "produce", also under another name; empty for a section of one's own. */
  key: string
  /** Which ready-made aisle or mealtime it is, while nobody gave it another name: each reads it in their language. */
  ready?: string
}

export interface ShoppingItem {
  id: string
  name: string
  quantity?: string
  /** Empty for what is in no aisle. */
  sectionId: string
  /** Someone put it in no aisle; otherwise nobody placed it yet. */
  loose?: boolean
  /** When it was ticked, in milliseconds. */
  tickedAt?: number
  /** Who gets it: its assignee in OpenTodo. */
  personId?: string | null
}

/** Who besides its maker sees a list. `with` is null when OpenTodo knows and does not say. */
export interface Seers {
  with: string[] | null
  everyone: boolean
}

export interface ListItem {
  id: string
  name: string
  sectionId?: string
  /** When it was ticked, in milliseconds. */
  tickedAt?: number
  /** Who gets it: its assignee in OpenTodo. */
  personId?: string | null
}

/** A list besides Shopping. */
export interface List extends Seers {
  id: string
  name: string
  /** Who made it, and alone can change its name, who sees it, or remove it. */
  by: string
  sections: Section[]
  items: ListItem[]
}

/** What there is to eat at a mealtime of a day. Each has one dish. */
export interface Meal {
  day: Day
  /** Empty when nobody said which, or the id of one that was removed. */
  mealtimeId: string
  dish: string
  /** Null while nobody said who cooks. */
  cookId: string | null
  /** It comes from Mealie's meal plan, and is changed there. */
  mealie?: boolean
}

/** How the home makes a dish. It belongs to the meals that have its name. */
export interface Recipe {
  id: string
  name: string
  ingredients: string[]
  text: string
}

/** One that the home looks at. Its address is never sent here. */
export interface Calendar {
  id: string
  name: string
  /** Whose it is, or null when it is everyone's. */
  personId: string | null
  /** Whether whoever asks added it. */
  mine: boolean
}

/** `from` and `to` are days for a whole day, `to` being the day after; else times, in the device's zone or ending in Z. */
export interface CalendarEvent {
  id: string
  calendarId: string
  title: string
  place?: string
  from: string
  to: string
}

/** Something in the home's own calendar. */
export interface Appointment {
  id: string
  title: string
  place?: string
  /** The first one when it repeats. */
  day: Day
  /** As on a clock, `17:00`; missing for the whole day. */
  time?: string
  repeat?: Repeat
  /** Whose it is; nobody named means everyone. */
  people: string[]
}

/** A day to look forward to. */
export interface HomeDate {
  id: string
  /** What it is, or whose birthday. */
  name: string
  /** The first one when it is yearly, such as the day of birth. */
  day: Day
  yearly: boolean
  birthday: boolean
  /** Whose birthday it is, if they are in the home. */
  personId: string | null
}

export interface Household {
  id: string
  name: string
  /** Who owns the workspace, and can always change everything. */
  ownerId: string
  people: Person[]
  /** The two homes, when someone turned them on; missing for everyone else. */
  homes?: Homes
  /** Which of the two a shared screen is in, or both; missing on a person's own device, which goes where they go. */
  here?: Which | 'both'
  outside: Outsider[]
  /** Whether whoever asks may invite others. */
  canInvite: boolean
  roles: Role[]
  chores: Chore[]
  completions: Completion[]
  areas: Area[]
  aisles: Section[]
  shopping: ShoppingItem[]
  lists: List[]
  /** Those of the last days and all that are planned, and of older ones the last of each dish. */
  meals: Meal[]
  /** The meals the home plans, such as breakfast. */
  mealtimes: Section[]
  recipes: Recipe[]
  /** Null when the OpenTodo of this home does not share any. */
  calendars: Calendar[] | null
  /** This OpenTodo could read calendars, if its owner turned that on. */
  calendarsOff?: boolean
  /** Those of these days. */
  events: CalendarEvent[]
  /** The home's own calendar, also with some that are over. */
  appointments: Appointment[]
  dates: HomeDate[]
  /** The home's own colour; one the app does not know is as none. */
  colour?: string
  /** The home's own picture: an address, or the picture itself before it has one. */
  picture?: string
  /** The home wants no picture behind the titles. */
  plain?: boolean
  /** The aisle a person chose for an item, by its `itemKey`. */
  aisleMemory: Record<string, string>
  /** Lists that are gone from OpenTodo. */
  missing: ('chores' | 'people' | 'shopping' | 'meals' | 'roles')[]
  /** How the work was shared lately, from the server; never shown as numbers. Missing on a shared screen. */
  load?: Load
  /** "Thank you" for this person, of the last days. In a home kept in the browser, also for others: `to` says whom. */
  thanks?: { id: string; from: string; at: number; to?: string }[]
  /** The home turned the week at a glance off. */
  weekCardOff?: boolean
  /** What the home uses its Mealie for; missing without one. `list` is where ingredients go, or none for Shopping. */
  mealie?: { plan: boolean; list?: string }
  /** Each person's stars, by person id, when the home turned them on (OpenSpec change chore-points). */
  stars?: Stars
  /** Missing when the home has not turned rewards on (OpenSpec change rewards). */
  rewards?: Rewards
  /** When school is closed, both days included, in their order. */
  holidays?: Away[]
  /** How the school counts its days; missing when it goes by the week (OpenSpec change school-day-rotation). */
  schoolDays?: SchoolDays
}

/** Counts by person, never shown as numbers: they choose whom a free chore is offered to, and draw the week. */
export interface Load {
  /** Chores each person did in the fourteen days before today; a home kept in the browser counts its own. */
  lately?: Record<string, number>
  /** The week looked back on; missing when OpenTodo does not say who adds things. */
  week?: Week
}

/** Monday to Sunday: the one that ends this Sunday, or on a Monday the one before. */
export interface Week {
  from: Day
  /** Chores done, things bought and ticked, meals cooked, by person. */
  doing: Record<string, number>
  /** What was added: chores, things to buy and on lists, meals planned, by person. */
  thinking: Record<string, number>
  /** How much was done and added in each room, by area. */
  rooms: Record<string, number>
}

/** What an action gives back: the new household, and how to take only that action back. */
export interface Change {
  household: Household
  undo: (current: Household) => Household
}
