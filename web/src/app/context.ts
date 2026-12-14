import { createContext, useContext, useSyncExternalStore } from 'react'
import type { Doing } from '../household/actions'
import { may, type Permission } from '../household/roles'
import type { HouseholdStore } from '../household/store'
import { sees } from '../household/lists'
import type { Day, Seers } from '../household/types'

export interface Sharing extends Seers {
  /** Of this change; a new list is found by it afterwards. */
  id: string
  /** Missing for a new list, which then needs a `name`. */
  list?: string
  name?: string
  password?: string
  challenge?: string
  code?: string
  recovery?: boolean
}
/** Asks for a second factor with a challenge, and throws an error with a `code` when it is refused. */
export type Share = (sharing: Sharing) => Promise<{ challenge?: string }>

export interface Session {
  store: HouseholdStore
  /** Who is using this device. */
  personId: string
  /** A screen the whole home shares, such as a tablet in the kitchen. */
  shared: boolean
  today: Day
  /** Opens what concerns this device; the demo has nothing there. */
  openSettings?: () => void
  /** Makes the lists that are gone from OpenTodo again. */
  repair?: () => void
  /** Says who sees a list in OpenTodo; the demo has no OpenTodo and needs no password. */
  share?: Share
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
  return { ...session, household, lists, person, act, allowed }
}
