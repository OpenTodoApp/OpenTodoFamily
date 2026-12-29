import { ShoppingBasket, X } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import {
  cooked,
  dishesOf,
  mealOn,
  mealRecipe,
  mostDishes,
  recipeOf,
  suggestions,
  toBuy,
  withDish,
  withoutDish,
} from '../household/meals'
import { plainText } from '../household/plain'
import { daysBetween } from '../household/days'
import type { Day, Recipe } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, IconButton, Sheet } from '../ui/controls'
import { DishDrawing } from '../ui/DishDrawing'
import { CheckField, TextField } from '../ui/fields'
import { FacePicker } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { mealWords } from './mealWords'
import { RecipeForm } from './RecipeForm'
import { CardList, labelClass } from '../ui/layout'

// Only a home with Mealie loads these.
const MealieParts = lazy(() => import('./MealieParts'))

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
  const [step, setStep] = useState<'choose' | 'also' | 'buy' | 'write'>()
  const meal = mealOn(household, day, mealtime)
  const dishes = meal ? dishesOf(household, meal.dish) : []
  const recipe = meal && mealRecipe(household, meal.dish)
  const words = mealWords(t.lang)
  const change = (dish: string, person = meal?.cookId ?? null) => act({ type: 'setMeal', day, mealtime, dish, person })
  const name = household.mealtimes.find((m) => m.id === mealtime)?.name ?? ''
  const when = [dayName(day), name].filter(Boolean).join(' · ')

  if (!meal || step === 'choose' || step === 'also')
    return (
      <Choose
        title={<span className="block first-letter:uppercase">{when}</span>}
        mealtime={mealtime}
        question={step === 'also' ? words.also : t.whatsFor(name)}
        without={step === 'also' ? dishes : []}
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
          change(step === 'also' ? withDish(household, meal!.dish, dish) : dish)
          setStep(undefined)
        }}
      />
    )
  if (step === 'buy' && recipe) return <Buy recipe={recipe} onClose={onClose} />
  if (step === 'write') return <RecipeForm name={meal.dish} onClose={() => setStep(undefined)} />
  return (
    <Sheet title={meal.dish} onClose={onClose}>
      <p className="-mt-4 text-soft first-letter:uppercase">{when}</p>
      {dishes.length === 1 && <DishDrawing dish={meal.dish} className="mx-auto h-28 w-44" />}
      {meal.mealie && (
        <Suspense>
          <MealieParts />
        </Suspense>
      )}
      {dishes.length > 1 && (
        <CardList>
          {dishes.map((dish) => {
            const written = recipeOf(household, dish)
            return (
              <li key={dish} className="flex items-center gap-3 pr-1 pl-4">
                <DishDrawing dish={dish} className="size-9 shrink-0" />
                {written ? (
                  <a
                    href={`#/meals/${written.id}`}
                    onClick={onClose}
                    className="flex min-h-13 min-w-0 flex-1 items-center py-2 break-words underline decoration-line underline-offset-4"
                  >
                    {dish}
                  </a>
                ) : (
                  <span className="flex min-h-13 min-w-0 flex-1 items-center py-2 break-words">{dish}</span>
                )}
                {!meal.mealie && (
                  <IconButton
                    icon={X}
                    label={`${t.remove}: ${dish}`}
                    onClick={() => {
                      say(t.removed(dish), change(withoutDish(household, meal.dish, dish)))
                      onClose() // Undo is behind the sheet
                    }}
                  />
                )}
              </li>
            )
          })}
        </CardList>
      )}
      {cooked(meal.dish) && !meal.mealie && (
        <div>
          <h3 className={`mb-1 ${labelClass}`}>{t.whoCooks}</h3>
          <FacePicker
            label={t.whoCooks}
            people={household.people}
            chosen={meal.cookId}
            onPick={(id) => change(meal.dish, id === meal.cookId ? null : id)}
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
          {dishes.length === 1 && (
            <a
              href={`#/meals/${recipe.id}`}
              onClick={onClose}
              className="flex min-h-11 items-center justify-center rounded-xl bg-well px-4 py-2 font-medium"
            >
              {t.recipe}
            </a>
          )}
        </>
      )}
      {!recipe && dishes.length === 1 && cooked(meal.dish) && !household.missing.includes('meals') && (
        <Button onClick={() => setStep('write')}>{t.writeRecipe}</Button>
      )}
      {!meal.mealie && (
        <div className="-my-2 -ml-4 flex flex-wrap">
          {dishes.length < mostDishes && (
            <Button kind="quiet" onClick={() => setStep('also')}>
              {words.also}
            </Button>
          )}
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
  without,
  before,
  onPick,
  onClose,
}: {
  title: React.ReactNode
  mealtime: string
  question: string
  /** Dishes that are there already. */
  without: string[]
  before?: React.ReactNode
  onPick: (dish: string) => void
  onClose: () => void
}) {
  const t = useMessages()
  const { household, today } = useSession()
  const [line, setLine] = useState('')
  const dishes = suggestions(household, today, mealtime, line)
    .filter((d) => !without.includes(d))
    .slice(0, 8)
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

/** The ingredients go to the home's list, or to its Mealie list when it chose one. */
export function Buy({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const { household, toMealie } = useSession()
  const list = household.mealie?.list
  if (list && toMealie)
    return (
      <Suspense>
        <MealieParts buy={{ recipe, list, toMealie }} onClose={onClose} />
      </Suspense>
    )
  return <BuyHere recipe={recipe} onClose={onClose} />
}

/** The ingredients that are not on the list yet; what is at home is left out with a tap. */
function BuyHere({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, household } = useSession()
  const [all] = useState(() => toBuy(household, recipe.ingredients.map(plainText)))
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
