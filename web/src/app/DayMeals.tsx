import { Plus } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { mealsOf } from '../household/meals'
import type { Day } from '../household/types'
import { useMessages } from '../i18n'
import { Face } from '../ui/Face'
import { time, timed } from './Events'
import { useSession } from './context'

const MealSheet = lazy(() => import('./MealSheet').then((m) => ({ default: m.MealSheet })))

/** What a day has to eat: what is planned in rows, and what is still open in one line. */
export function DayMeals({
  day,
  planned: only,
}: {
  day: Day
  /** Without those that are still open. */ planned?: boolean
}) {
  const t = useMessages()
  const { household, person, helper } = useSession()
  const [open, setOpen] = useState<string>()
  const all = mealsOf(household, day)
  const planned = all.filter((m) => m.meal)
  const free = only || helper ? [] : all.filter((m) => !m.meal)
  return (
    <div>
      {planned.length > 0 && (
        <ul className="divide-y divide-line">
          {planned.map(({ id, name, meal }) => {
            const cook = person(meal!.cookId)
            return (
              <li key={id}>
                <button
                  type="button"
                  aria-haspopup={helper ? undefined : 'dialog'}
                  disabled={helper}
                  onClick={() => setOpen(id)}
                  className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left disabled:opacity-100"
                >
                  <span className={timed}>
                    {household.mealtimes.length > 0 && <span className={time}>{name || t.noSection}</span>}
                    <span className="min-w-0 flex-1 break-words">{meal!.dish}</span>
                  </span>
                  {cook && <Face person={cook} />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {free.length > 0 && (
        <div className={`flex flex-wrap items-center gap-x-1 px-2 ${planned.length ? 'border-t border-line' : 'py-1'}`}>
          {free.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-haspopup="dialog"
              aria-label={name ? t.plan(name) : t.choose}
              onClick={() => setOpen(id)}
              className="flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-soft"
            >
              <Plus aria-hidden className="size-4" strokeWidth={1.75} />
              {name || t.choose}
            </button>
          ))}
        </div>
      )}
      {open !== undefined && (
        <Suspense>
          <MealSheet day={day} mealtime={open} onClose={() => setOpen(undefined)} />
        </Suspense>
      )}
    </div>
  )
}
