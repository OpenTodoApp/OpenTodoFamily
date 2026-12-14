import { ChevronDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { eventsOn } from '../household/calendars'
import { mealsOf } from '../household/meals'
import { useMessages } from '../i18n'
import { Events } from './Calendars'
import { useSession } from './context'
import { DayMeals } from './MealSheet'

/** The time, to the minute. */
function useNow() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])
  return now
}

/** What the day has, besides chores: one line that opens where there is one column, all of it beside the chores. */
export function DayCard() {
  const t = useMessages()
  const { household, person, today } = useSession()
  const now = useNow()
  const events = eventsOn(household, today)
  const plansMeals = !household.missing.includes('meals')
  const meal = plansMeals ? mealsOf(household, today).findLast((m) => m.meal) : undefined
  const folds = events.length > 0 || !!meal
  // A day that had nothing to fold stays open when it gets its first meal, whose sheet is still in use.
  const [open, setOpen] = useState(!folds)
  if (!events.length && !plansMeals) return null

  const coming = events.filter((e) => e.event.from.length === today.length || Date.parse(e.event.to) > now)
  const next = coming.find((e) => e.from)
  const allDay = coming.filter((e) => !e.from).map((e) => e.event.title)
  const brief = [
    next && { key: 'event', above: [next.from, person(next.personId)?.name], text: next.event.title },
    meal && { key: 'meal', above: [meal.name, person(meal.meal!.cookId)?.name], text: meal.meal!.dish },
  ].filter((b) => !!b)
  return (
    <section aria-label={t.theDay} className="flex flex-col gap-2">
      <h2 className="hidden px-1 text-sm font-medium text-soft lg:block">{t.theDay}</h2>
      <div className="overflow-hidden rounded-card bg-card">
        {folds && (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left lg:hidden"
          >
            {open || (!brief.length && !allDay.length) ? (
              <span className="flex-1">{t.theDay}</span>
            ) : (
              <span className="min-w-0 flex-1">
                {brief.length > 0 && (
                  <span className="flex gap-4">
                    {brief.map(({ key, above, text }) => (
                      <span key={key} className="min-w-0 flex-1 basis-0">
                        <span className="block truncate text-sm text-soft">{above.filter(Boolean).join(' · ')} </span>
                        <span className="line-clamp-2 break-words">{text} </span>
                      </span>
                    ))}
                  </span>
                )}
                {allDay.length > 0 && (
                  <span className={brief.length ? 'block truncate text-sm text-soft' : 'block break-words'}>
                    {allDay.join(', ')}
                  </span>
                )}
              </span>
            )}
            <ChevronDown
              aria-hidden
              className={`size-5 shrink-0 text-soft ${open ? 'rotate-180' : ''}`}
              strokeWidth={1.75}
            />
          </button>
        )}
        <div
          className={`divide-y divide-line ${folds ? 'border-t border-line lg:border-t-0' : ''} ${folds && !open ? 'hidden lg:block' : ''}`}
        >
          <Events events={events} />
          {plansMeals && (
            <section aria-label={t.meals}>
              <DayMeals day={today} />
            </section>
          )}
        </div>
      </div>
    </section>
  )
}
