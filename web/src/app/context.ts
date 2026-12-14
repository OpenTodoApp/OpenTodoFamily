import { createContext, useContext, useSyncExternalStore } from 'react'
import type { Doing } from '../household/actions'
import { may, type Permission } from '../household/roles'
import type { CalendarInput } from '../household/calendars'
import type { HouseholdStore } from '../household/store'
import { sees } from '../household/lists'
import type { Day, Meal, Seers } from '../household/types'

/** A password, or what follows it when the account has a second factor. */
export interface Proof {
  password?: string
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

/** Every meal of seven days. The household only has those of the last two weeks. */
export type WeekOfMeals = (from: Day) => Promise<Meal[]>

/** What needs a server, and sometimes a password. The demo has neither. */
export interface WithServer {
  share?: Share
  admit?: Admit
  invite?: Invite
  addCalendar?: AddCalendar
  /** Missing when the household has every week. */
  weekOfMeals?: WeekOfMeals
}

export interface Session extends WithServer {
  store: HouseholdStore
  /** Who is using this device. */
  personId: string
  /** A screen the whole home shares, such as a tablet in the kitchen. */
  shared: boolean
  today: Day
  /** Makes the lists that are gone from OpenTodo again. */
  repair?: () => void
}

export const SessionContext = createContext<Session | null>(null)

export const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.floor(Math.random() * 1e9)}`

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('no session')
  const { store, personId } = session
  const household = useSyncExternalStore(store.subscribe, store.get)
  const person = (id: string | null | undefined) => household.people.find((p) => p.id === id)
  /** Makes a change and gives back how to undo it, or nothing when there was nothing to change. */
  const act = (doing: Doing, id = newId()) => store.act({ ...doing, id }, { me: personId, now: Date.now() })
  /** Whether this person's role allows changing such things; on a shared screen, whether everyone's does. */
  const allowed = (what: Permission) => may(household, personId, session.shared, what)
  const lists = household.lists.filter((l) => sees(l, personId, session.shared))
  const canInvite = household.canInvite && !!session.invite
  return { ...session, canInvite, household, lists, person, act, allowed }
}
