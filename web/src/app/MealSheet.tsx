import { Plus, ShoppingBasket } from 'lucide-react'
import { useState } from 'react'
import { cooked, mealOn, mealsOf, recipeOf, suggestions, toBuy } from '../household/meals'
import { daysBetween } from '../household/days'
import type { Day, Recipe } from '../household/types'
import { useMessages } from '../i18n'
import { Button, CheckField, Chips, Sheet, TextField } from '../ui/controls'
import { Face, FacePicker } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { RecipeForm } from './RecipeForm'

export function useDayName() {
  const t = useMessages()
  const { today } = useSession()
  return (day: Day) => {
    const days = daysBetween(today, day)
    // In another week a weekday alone would not say which one.
    return days === 0 ? t.today : days > 0 && days < 7 ? t.on(days, day) : t.date(day)
  }
}

/** What a day has to eat: what is planned in rows, and what is still open in one line. */
export function DayMeals({ day, across }: { day: Day; /** Side by side where there is room. */ across?: boolean }) {
  const t = useMessages()
  const { household, person, shared } = useSession()
  const [open, setOpen] = useState<string>()
  const all = mealsOf(household, day)
  const planned = all.filter((m) => m.meal)
  const free = all.filter((m) => !m.meal)
  return (
    <div
      className={`overflow-hidden rounded-card bg-card ${shared ? 'text-lg' : ''} ${across ? 'wide:flex wide:items-stretch' : ''}`}
    >
      {planned.length > 0 && (
        <ul className={`divide-y divide-line ${across ? 'wide:flex wide:flex-1 wide:divide-x wide:divide-y-0' : ''}`}>
          {planned.map(({ id, name, meal }) => {
            const cook = person(meal!.cookId)
            return (
              <li key={id} className={across ? 'wide:min-w-0 wide:flex-1' : ''}>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setOpen(id)}
                  className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left"
                >
                  <span className={`flex min-w-0 flex-1 items-center gap-x-3 ${across ? 'wide:block' : ''}`}>
                    {household.mealtimes.length > 0 && (
                      <span className={`w-20 shrink-0 text-sm break-words text-soft ${across ? 'wide:block' : ''}`}>
                        {name || t.noSection}
                      </span>
                    )}
                    <span className={`min-w-0 flex-1 break-words ${across ? 'wide:block' : ''}`}>{meal!.dish}</span>
                  </span>
                  {cook && <Face person={cook} />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {free.length > 0 && (
        <div
          className={`flex flex-wrap items-center gap-x-1 px-2 ${planned.length ? 'border-t border-line' : 'py-1'} ${across && planned.length ? 'wide:border-t-0 wide:border-l' : ''}`}
        >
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
      {open !== undefined && <MealSheet day={day} mealtime={open} onClose={() => setOpen(undefined)} />}
    </div>
  )
}

/** What there is at a mealtime, and all that follows from it. `among` are others it could be for, when that is open. */
export function MealSheet({
  day,
  mealtime,
  among = [],
  onAnother,
  onClose,
}: {
  day: Day
  mealtime: string
  among?: { id: string; name: string }[]
  onAnother?: (mealtime: string) => void
  onClose: () => void
}) {
  const t = useMessages()
  const say = useSay()
  const dayName = useDayName()
  const { act, household } = useSession()
  const [step, setStep] = useState<'choose' | 'buy' | 'write'>()
  const meal = mealOn(household, day, mealtime)
  const recipe = meal && recipeOf(household, meal.dish)
  const name = household.mealtimes.find((m) => m.id === mealtime)?.name ?? ''
  const when = [dayName(day), name].filter(Boolean).join(' · ')

  if (!meal || step === 'choose')
    return (
      <Choose
        title={<span className="block first-letter:uppercase">{when}</span>}
        mealtime={mealtime}
        question={t.whatsFor(name)}
        before={
          !meal &&
          onAnother &&
          among.length > 1 && (
            <Chips
              label={t.meals}
              options={among.map((m) => ({ value: m.id, label: m.name }))}
              value={mealtime}
              onChange={onAnother}
            />
          )
        }
        onClose={onClose}
        onPick={(dish) => {
          act({ type: 'setMeal', day, mealtime, dish, person: meal?.cookId ?? null })
          setStep(undefined)
        }}
      />
    )
  if (step === 'buy' && recipe) return <Buy recipe={recipe} onClose={onClose} />
  if (step === 'write') return <RecipeForm name={meal.dish} onClose={() => setStep(undefined)} />
  return (
    <Sheet title={meal.dish} onClose={onClose}>
      <p className="-mt-4 text-soft first-letter:uppercase">{when}</p>
      {cooked(meal.dish) && (
        <div>
          <h3 className="mb-1 text-sm font-medium text-soft">{t.whoCooks}</h3>
          <FacePicker
            label={t.whoCooks}
            people={household.people}
            chosen={meal.cookId}
            onPick={(id) =>
              act({ type: 'setMeal', day, mealtime, dish: meal.dish, person: id === meal.cookId ? null : id })
            }
          />
        </div>
      )}
      {recipe && (
        <>
          {recipe.ingredients.length > 0 && (
            <Button kind="main" onClick={() => setStep('buy')} className="flex items-center justify-center gap-2">
              <ShoppingBasket aria-hidden className="size-5" strokeWidth={1.75} />
              {t.toShopping}
            </Button>
          )}
          <a
            href={`#/meals/${recipe.id}`}
            onClick={onClose}
            className="flex min-h-11 items-center justify-center rounded-xl bg-well px-4 py-2 font-medium"
          >
            {t.recipe}
          </a>
        </>
      )}
      {!recipe && cooked(meal.dish) && !household.missing.includes('meals') && (
        <Button onClick={() => setStep('write')}>{t.writeRecipe}</Button>
      )}
      <div className="-my-2 -ml-4 flex flex-wrap">
        <Button kind="quiet" onClick={() => setStep('choose')}>
          {t.somethingElse}
        </Button>
        <Button
          kind="quiet"
          onClick={() => {
            say(t.removed(meal.dish), act({ type: 'removeMeal', day, mealtime }))
            onClose()
          }}
        >
          {t.remove}
        </Button>
      </div>
    </Sheet>
  )
}

/** The home's dishes, or whatever is typed. */
function Choose({
  title,
  mealtime,
  question,
  before,
  onPick,
  onClose,
}: {
  title: React.ReactNode
  mealtime: string
  question: string
  before?: React.ReactNode
  onPick: (dish: string) => void
  onClose: () => void
}) {
  const t = useMessages()
  const { household, today } = useSession()
  const [line, setLine] = useState('')
  const dishes = suggestions(household, today, mealtime, line).slice(0, 8)
  return (
    <Sheet title={title} onClose={onClose}>
      {before}
      <form
        className="flex items-end gap-2 *:first:flex-1"
        onSubmit={(e) => {
          e.preventDefault()
          if (line.trim()) onPick(line)
        }}
      >
        <TextField
          label={question}
          value={line}
          onChange={(e) => setLine(e.target.value)}
          enterKeyHint="done"
          autoComplete="off"
          maxLength={200}
        />
        {line.trim() && (
          <Button kind="main" type="submit" className="min-h-12">
            {t.add}
          </Button>
        )}
      </form>
      {dishes.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-card bg-card">
          {dishes.map((dish) => (
            <li key={dish}>
              <button
                type="button"
                onClick={() => onPick(dish)}
                className="min-h-13 w-full px-4 py-2 text-left break-words"
              >
                {dish}
              </button>
            </li>
          ))}
        </ul>
      )}
      {!line.trim() && (
        <div className="flex flex-wrap gap-2">
          {[t.leftovers, t.eatingOut].map((dish) => (
            <Button key={dish} onClick={() => onPick(dish)}>
              {dish}
            </Button>
          ))}
        </div>
      )}
    </Sheet>
  )
}

/** The ingredients that are not on the list yet; what is at home is left out with a tap. */
export function Buy({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, household } = useSession()
  const [all] = useState(() => toBuy(household, recipe.ingredients))
  const [out, setOut] = useState<string[]>([])
  const missing = all.filter((e) => !e.there)
  const entries = missing.filter((e) => !out.includes(e.name)).map(({ there: _, ...e }) => e)
  return (
    <Sheet title={t.whatToBuy} onClose={onClose}>
      {missing.length > 0 && (
        <div className="divide-y divide-line rounded-card bg-card px-4 *:py-2">
          {missing.map((e) => (
            <CheckField
              key={e.name}
              label={e.name}
              hint={e.quantity}
              on={!out.includes(e.name)}
              set={(on) => setOut(on ? out.filter((n) => n !== e.name) : [...out, e.name])}
            />
          ))}
        </div>
      )}
      {missing.length < all.length && <p>{t.onList(all.filter((e) => e.there).map((e) => e.name))}</p>}
      {missing.length > 0 && (
        <Button
          kind="main"
          disabled={!entries.length}
          onClick={() => {
            say(t.onList(entries.map((e) => e.name)), act({ type: 'addShopping', entries }))
            onClose()
          }}
        >
          {t.toShopping}
        </Button>
      )}
    </Sheet>
  )
}
