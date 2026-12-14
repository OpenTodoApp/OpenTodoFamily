import { eventsOn } from '../household/calendars'
import { coming } from '../household/dates'
import { addDays } from '../household/days'
import { mealsOf } from '../household/meals'
import { useMessages } from '../i18n'
import { Events } from './Calendars'
import { useChoreRows } from './chores'
import { useSession } from './context'
import { DatesOn } from './Dates'
import { DayMeals } from './DayMeals'

/** The seven days after today, with all that the home has for each. */
export default function Days() {
  const t = useMessages()
  const { household, today } = useSession()
  const { row, face, around } = useChoreRows()
  const dates = coming(household, today)
  return around(
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] items-start gap-x-5 gap-y-6">
      {Array.from({ length: 7 }, (_, i) => {
        const day = addDays(today, i + 1)
        const events = eventsOn(household, day)
        const there = dates.filter((d) => d.on === day)
        const meals = mealsOf(household, day).some((m) => m.meal)
        const chores = household.chores.filter((c) => !c.finished && c.day === day)
        const empty = !events.length && !there.length && !meals && !chores.length
        return (
          <section key={day} className="flex flex-col gap-2">
            <h2 className="flex items-baseline gap-2 px-1">
              <span className="font-semibold first-letter:uppercase">{t.on(i + 1, day)}</span>{' '}
              <span className="text-sm text-soft">{t.dayMonth(day)}</span>
            </h2>
            <div className="divide-y divide-line overflow-hidden rounded-card bg-card">
              {empty && <p className="px-4 py-3 text-soft">{t.nothing}</p>}
              <DatesOn dates={there} />
              <Events events={events} />
              {meals && <DayMeals day={day} planned />}
              {chores.length > 0 && (
                <ul className="divide-y divide-line">{chores.map((c) => row(c, face(c), false, false))}</ul>
              )}
            </div>
          </section>
        )
      })}
    </div>,
  )
}
