import { ShoppingBasket } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { cooked, mealOn, recipeOf, suggestions, toBuy } from '../household/meals'
import { daysBetween } from '../household/days'
import type { Day, Recipe } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { DishDrawing } from '../ui/DishDrawing'
import { CheckField, TextField } from '../ui/fields'
import { FacePicker } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { RecipeForm } from './RecipeForm'
import { CardList, labelClass } from '../ui/layout'

// A home with Mealie gets these from a server; the demo has none, and does not carry them.
const MealieParts = import.meta.env.MODE === 'demo' ? null : lazy(() => import('./MealieParts'))

export function useDayName() {
  const t = useMessages()
  const { today } = useSession()
  return (day: Day) => {
    const days = daysBetween(today, day)
    // In another week a weekday alone would not say which one.
    return days === 0 ? t.today : days > 0 && days < 7 ? t.on(days, day) : t.date(day)
  }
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
      <DishDrawing dish={meal.dish} className="mx-auto h-28 w-44" />
      {meal.mealie && MealieParts && (
        <Suspense>
          <MealieParts />
        </Suspense>
      )}
      {cooked(meal.dish) && !meal.mealie && (
        <div>
          <h3 className={`mb-1 ${labelClass}`}>{t.whoCooks}</h3>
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
      {!meal.mealie && (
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
      )}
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
        <CardList>
          {dishes.map((dish) => (
            <li key={dish}>
              <button
                type="button"
                onClick={() => onPick(dish)}
                className="flex min-h-13 w-full items-center gap-3 px-4 py-2 text-left"
              >
                <DishDrawing dish={dish} className="size-9 shrink-0" />
                <span className="min-w-0 break-words">{dish}</span>
              </button>
            </li>
          ))}
        </CardList>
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
/** The ingredients go to the home's list, or to its Mealie list when it chose one. */
function BuyEither({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const { household, toMealie } = useSession()
  const list = household.mealie?.list
  if (list && toMealie && MealieParts)
    return (
      <Suspense>
        <MealieParts buy={{ recipe, list, toMealie }} onClose={onClose} />
      </Suspense>
    )
  return <BuyHere recipe={recipe} onClose={onClose} />
}

function BuyHere({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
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

export const Buy = MealieParts ? BuyEither : BuyHere
