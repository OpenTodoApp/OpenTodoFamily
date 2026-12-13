import { createContext, useContext, useSyncExternalStore } from 'react'
import type { HouseholdStore } from '../household/store'
import type { Day } from '../household/types'

export interface Session {
  store: HouseholdStore
  /** Who is using this device. */
  personId: string
  /** A screen the whole home shares, such as a tablet in the kitchen. */
  shared: boolean
  today: Day
}

export const SessionContext = createContext<Session | null>(null)

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('no session')
  const household = useSyncExternalStore(session.store.subscribe, session.store.get)
  const person = (id: string | null | undefined) => household.people.find((p) => p.id === id)
  return { ...session, household, person }
}

export const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`
