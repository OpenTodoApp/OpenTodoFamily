import { useState } from 'react'
import { eventsOn } from '../household/calendars'
import { useSession } from './context'
import { OpenEvent } from './Events'
import { MealSheet } from './MealSheet'

/** What a pill of today opens: the event with this id, or else the meal. */
export default function PillSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const { household, today } = useSession()
  const [event] = useState(() => eventsOn(household, today).find((e) => e.event.id === id))
  return event ? <OpenEvent on={event} onClose={onClose} /> : <MealSheet day={today} mealtime={id} onClose={onClose} />
}
