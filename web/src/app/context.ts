import { createContext, useContext, useMemo, useSyncExternalStore } from 'react'
import type { Doing } from '../household/actions'
import { may, type Permission } from '../household/roles'
import type { CalendarInput, OnDay } from '../household/calendars'
import type { HouseholdStore } from '../household/store'
import { sees } from '../household/lists'
import { inWords } from '../household/sections'
import { useMessages } from '../i18n'
import type { Kind } from '../household/sentence'
import type { CalendarEvent, Day, Household, Meal, Seers } from '../household/types'
import { onHere, readHere } from './here'
import type { FamilyApp } from '../live/api'
import type { Surface } from './surface'

/** A password, or what follows it when the account has a second factor, or an admin token for an account without one. */
export interface Proof {
  password?: string
  token?: string
  challenge?: string
  code?: string
  recovery?: boolean
}

export interface Sharing extends Seers, Proof {
  /** Of this change; a new list is found by it afterwards. */
  id: string
  /** Missing for a new list, which then needs a `name`. */
  list?: string
  name?: string
}
/** Asks for a second factor with a challenge, and throws an error with a `code` when it is refused. */
export type Share = (sharing: Sharing) => Promise<{ challenge?: string }>

/** Brings people with an account into the home; see `Admission` on the server. */
export type Admit = (admission: { people: string[]; as: string } & Proof) => Promise<{ challenge?: string }>
/** Makes a link that lets one person in. */
export type Invite = (proof: Proof) => Promise<{ challenge?: string; link?: string }>

/** Lets OpenTodo read a calendar for everyone. Throws an error with a `code` when it cannot. */
export type AddCalendar = (input: CalendarInput & { address: string }) => Promise<void>

/** Puts lines on the home's Mealie list, without those on it; `undo` takes away exactly what was added. */
export type ToMealie = (lines: string[]) => Promise<{ added: number; there: number; undo: () => void }>

/** Every meal of seven days. The household only has those of the last two weeks. */
export type WeekOfMeals = (from: Day) => Promise<Meal[]>

/** What the home's calendars have in the six weeks from a day on. The household only has these days. */
export type EventsFrom = (from: Day) => Promise<CalendarEvent[]>

/** The links for helpers: until when each is valid, and the ways to make and stop one. */
export interface HelperLinks {
  list: () => Promise<{ person: string; until: number }[]>
  make: (person: string, days: 1 | 7 | 30) => Promise<{ link: string; until: number }>
  end: (person: string) => Promise<void>
}

/** What needs a server, and sometimes a password. The demo has neither. */
export interface WithServer {
  helpers?: HelperLinks
  share?: Share
  admit?: Admit
  invite?: Invite
  addCalendar?: AddCalendar
  toMealie?: ToMealie
  /** Missing when the household has every week. */
  weekOfMeals?: WeekOfMeals
  /** Missing when the household has every day. */
  eventsFrom?: EventsFrom
  /** The person's other apps of the family; none on a shared screen or for a helper. */
  apps?: FamilyApp[]
}

export interface Session extends WithServer {
  store: HouseholdStore
  /** Who is using this device. */
  personId: string
  /** A screen the whole home shares, such as a tablet in the kitchen. */
  shared: boolean
  /** Opened with a helper's link: the person has no account, and does only the things of the day. */
  helper?: boolean
  today: Day
  /** Makes the lists that are gone from OpenTodo again. */
  repair?: () => void
  /** The app on a phone draws Shopping itself. */
  surface?: Surface
}

export const SessionContext = createContext<Session | null>(null)

export const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.floor(Math.random() * 1e9)}`

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('no session')
  const { store, personId } = session
  const kept = useSyncExternalStore(store.subscribe, store.get)
  const here = useSyncExternalStore(onHere, readHere)
  const { shared } = session
  // A person's own device goes where they go; a screen on the wall has to be told.
  const { ready } = useMessages()
  const household = useMemo(
    () => inWords(shared && kept.homes ? { ...kept, here } : kept, ready),
    [shared, kept, here, ready],
  )
  const person = (id: string | null | undefined) => household.people.find((p) => p.id === id)
  /** Makes a change and gives back how to undo it, or nothing when there was nothing to change. */
  const act = (doing: Doing, id = newId()) =>
    store.act({ ...doing, id }, { me: personId, now: Date.now(), shared: session.shared || !!session.helper })
  /** Whether this person's role allows changing such things; on a shared screen, whether everyone's does. */
  const allowed = (what: Permission) => !session.helper && may(household, personId, session.shared, what)
  const lists = household.lists.filter((l) => sees(l, personId, session.shared))
  const canInvite = household.canInvite && !!session.invite
  return { ...session, canInvite, household, lists, person, act, allowed }
}

/** What this person may add from the + of Today; nothing for a helper. */
export function useMayAdd(): Kind[] {
  const { household, helper, allowed } = useSession()
  if (helper) return []
  const there = (list: Household['missing'][number]) => !household.missing.includes(list)
  return [
    ...(allowed('chores') && there('chores') ? (['chore'] as const) : []),
    ...(there('people') ? (['appointment'] as const) : []),
    ...(there('shopping') ? (['shopping'] as const) : []),
    ...(there('meals') ? (['meal'] as const) : []),
  ]
}

/** Whether an event opens for this person. Nobody is brought to a day of bins. */
export function useMayOpen() {
  const { helper, allowed } = useSession()
  return ({ appointment, event, personId }: OnDay) =>
    appointment ? !helper : allowed('chores') && (event.from.length > 10 || !!personId)
}
