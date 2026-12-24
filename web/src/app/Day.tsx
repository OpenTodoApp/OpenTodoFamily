import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useMessages } from '../i18n'
import { Events } from './Events'
import { useSession } from './context'
import { DayMeals } from './DayMeals'
import { useDayline, useNow } from './useDayline'
import { headingClass } from '../ui/layout'

/**
 * What the day has, besides chores: one line that opens where there is one column, all of it beside the chores.
 * As a `strip`, above the columns of a shared screen, it stays one line at any width until it is opened.
 */
export function DayCard({ strip = false, bare = false }: { strip?: boolean; bare?: boolean }) {
  const t = useMessages()
  const { today } = useSession()
  const { events, plansMeals, next, allDay, meal } = useDayline(useNow())
  const folds = !bare && (events.length > 0 || !!meal)
  // A day that had nothing to fold stays open when it gets its first meal, whose sheet is still in use.
  const [open, setOpen] = useState(!folds)
  if (!events.length && !plansMeals) return null

  const brief = [
    next && { key: 'event', above: [next.from, next.who?.name], text: next.title },
    meal && { key: 'meal', above: [meal.name, meal.cook?.name], text: meal.dish },
  ].filter((b) => !!b)
  return (
    <section aria-label={t.theDay} className="flex flex-col gap-2">
      {!strip && <h2 className={`hidden px-1 ${headingClass} lg:block`}>{t.theDay}</h2>}
      <div className="overflow-hidden rounded-card bg-card">
        {folds && (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className={`flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left ${strip ? '' : 'lg:hidden'}`}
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
                    {allDay.map((e) => e.event.title).join(', ')}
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
          className={`divide-y divide-line ${folds ? `border-t border-line ${strip ? '' : 'lg:border-t-0'}` : ''} ${folds && !open ? (strip ? 'hidden' : 'hidden lg:block') : ''}`}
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
