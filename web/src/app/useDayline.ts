import { useEffect, useState } from 'react'
import { eventsOn } from '../household/calendars'
import { mealsOf } from '../household/meals'
import { useSession } from './context'
import { useTimeLabel } from './timeFormat'

/** The time, to the minute. */
export function useNow(every = 60_000) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), every)
    return () => clearInterval(timer)
  }, [every])
  return now
}

/** The day in short: what is next, what lasts all day, and the last meal that is planned. */
export function useDayline(now: number) {
  const { household, person, today } = useSession()
  const timeLabel = useTimeLabel()
  const events = eventsOn(household, today)
  const plansMeals = !household.missing.includes('meals')
  const meal = plansMeals ? mealsOf(household, today).findLast((m) => m.meal) : undefined
  const left = events.filter((e) => e.event.from.length === today.length || Date.parse(e.event.to) > now)
  const next = left.find((e) => e.from)
  return {
    events,
    plansMeals,
    next: next && {
      on: next,
      from: timeLabel(next.from!),
      title: next.event.title,
      who: person(next.personId ?? next.people[0]),
    },
    allDay: left.filter((e) => !e.from),
    meal: meal && { id: meal.id, name: meal.name, dish: meal.meal!.dish, cook: person(meal.meal!.cookId) },
  }
}
