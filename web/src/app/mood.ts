import { dayFor, doers, whose } from '../household/chores'
import type { Mood } from '../ui/Face'
import { useSession } from './context'
import { useNow } from './useDayline'

/** Everyone sleeps at night; whoever did something today and has nothing left is happy; anyone else is just awake. */
export function useMood() {
  const { household, personId, today } = useSession()
  const hour = new Date(useNow()).getHours()
  const day = dayFor(household, personId, today)
  const busy = new Set([...day.mine, ...day.others].map(whose))
  const did = new Set(doers(household, today).map((p) => p.id))
  return (id: string): Mood => (hour >= 22 || hour < 6 ? 'asleep' : did.has(id) && !busy.has(id) ? 'happy' : 'awake')
}
