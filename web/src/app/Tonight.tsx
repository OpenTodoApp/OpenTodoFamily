import { useState } from 'react'
import { mealOn, suggestions } from '../household/meals'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { DishDrawing } from '../ui/DishDrawing'
import { Face } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { mealWords } from './mealWords'

/** The last meal of today, large, with who cooks; still open, one of the home's own dishes as an idea. */
export function Tonight({ mealtime, onOpen }: { mealtime: { id: string; name: string }; onOpen: () => void }) {
  const m = useMessages()
  const t = { ...m, ...mealWords(m.lang) }
  const say = useSay()
  const { act, household, person, today } = useSession()
  const [at, setAt] = useState(0)
  const meal = mealOn(household, today, mealtime.id)
  const when = [t.today, mealtime.name].filter(Boolean).join(' · ')
  const title = 'font-display text-3xl leading-none font-bold tracking-tight break-words'
  const card =
    'flex w-full flex-col items-center gap-4 rounded-[1.75rem] p-5 text-center @md:flex-row @md:gap-8 @md:px-8 @md:text-left'
  if (meal) {
    const cook = person(meal.cookId)
    return (
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={onOpen}
        className={card}
        style={
          cook
            ? { background: `var(--${cook.hue}-full)`, color: `var(--on-${cook.hue}-full)` }
            : { background: 'var(--yellow)' }
        }
      >
        <DishDrawing dish={meal.dish} className="h-32 w-48 shrink-0" />
        <span className="flex min-w-0 flex-col items-center gap-2 @md:items-start">
          <span className="font-medium">{when}</span>
          <span className={title}>{meal.dish}</span>
          {cook && (
            <span className="mt-1 flex items-center gap-2 font-medium">
              <Face person={cook} size="m" onFull hidden />
              {t.cooks(cook.name)}
            </span>
          )}
        </span>
      </button>
    )
  }
  const ideas = suggestions(household, today, mealtime.id)
  const idea = ideas[at % ideas.length]
  return (
    <div className={`${card} bg-tint`}>
      <DishDrawing dish={idea ?? ''} className="h-32 w-48 shrink-0" />
      <div className="flex min-w-0 flex-col items-center gap-3 @md:items-start">
        <p className="font-medium">{when}</p>
        {idea ? (
          <>
            <p aria-live="polite" className={title}>
              {t.idea(idea)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                kind="main"
                aria-label={t.yesTo(idea, t.today)}
                onClick={() =>
                  say(
                    t.added(idea),
                    act({ type: 'setMeal', day: today, mealtime: mealtime.id, dish: idea, person: null }),
                  )
                }
                className="min-w-20"
              >
                {t.yes}
              </Button>
              {ideas.length > 1 && (
                <Button onClick={() => setAt(at + 1)} className="bg-card">
                  {t.another}
                </Button>
              )}
              <Button kind="quiet" aria-haspopup="dialog" onClick={onOpen}>
                {t.choose}
              </Button>
            </div>
          </>
        ) : (
          <Button kind="main" aria-haspopup="dialog" onClick={onOpen}>
            {t.whatsFor(mealtime.name)}
          </Button>
        )}
      </div>
    </div>
  )
}
