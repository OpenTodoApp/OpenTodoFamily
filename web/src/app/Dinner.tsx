import { ArrowLeft, Pencil, Plus, ShoppingBasket } from 'lucide-react'
import { useEffect, useState } from 'react'
import { findRecipes, week } from '../household/dinner'
import type { Day, Recipe } from '../household/types'
import { useMessages } from '../i18n'
import { Button, TextField } from '../ui/controls'
import { Face } from '../ui/Face'
import { useSession } from './context'
import { Buy, DinnerSheet, useDayName } from './DinnerSheet'
import { Gone } from './Gone'
import { RecipeForm } from './RecipeForm'
import { useScreenOn } from './useScreenOn'

/** The next days, and the home's recipes. `at` is the recipe in the address. */
export function Dinner({ at }: { at?: string }) {
  const { household, store } = useSession()
  const id = at && store.idNow(at)
  const recipe = household.recipes.find((r) => r.id === id)
  useEffect(() => {
    // Once the server has named a new recipe, the address should outlive this page.
    if (id && id !== at) history.replaceState(null, '', `#/dinner/${id}`)
  }, [id, at])
  if (household.missing.includes('dinner')) return <Gone list="dinner" />
  if (recipe) return <OneRecipe recipe={recipe} />
  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:*:min-w-0 lg:*:flex-1">
      <Week />
      <Recipes />
    </div>
  )
}

function Week() {
  const t = useMessages()
  const dayName = useDayName()
  const { household, person, today } = useSession()
  const [open, setOpen] = useState<Day>()
  return (
    <section aria-label={t.nextDinners}>
      <ul className="divide-y divide-line overflow-hidden rounded-card bg-card">
        {week(household, today).map(({ day, dinner }) => {
          const cook = person(dinner?.cookId)
          return (
            <li key={day}>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setOpen(day)}
                className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left"
              >
                <span className="w-24 shrink-0 text-sm text-soft first-letter:uppercase">{dayName(day)}</span>
                {dinner ? (
                  <span className="min-w-0 flex-1 break-words">{dinner.dish}</span>
                ) : (
                  <span className="flex-1 text-soft">
                    <Plus role="img" aria-label={t.choose} className="size-5" strokeWidth={1.75} />
                  </span>
                )}
                {cook && <Face person={cook} />}
              </button>
            </li>
          )
        })}
      </ul>
      {open && <DinnerSheet day={open} onClose={() => setOpen(undefined)} />}
    </section>
  )
}

/** From here on looking is faster than reading them all. */
const many = 6

function Recipes() {
  const t = useMessages()
  const { household } = useSession()
  const [line, setLine] = useState('')
  const [adding, setAdding] = useState(false)
  const found = findRecipes(household, line)
  return (
    <section className="flex flex-col gap-3">
      <div className="-my-2 flex min-h-11 items-center justify-between">
        <h2 className="px-1 text-sm font-medium text-soft">{t.recipes}</h2>
        <Button kind="quiet" onClick={() => setAdding(true)} className="-mr-3 flex items-center gap-1.5">
          <Plus aria-hidden className="size-4" strokeWidth={2} />
          {t.newRecipe}
        </Button>
      </div>
      {household.recipes.length >= many && (
        <TextField
          label={t.findRecipe}
          type="search"
          value={line}
          onChange={(e) => setLine(e.target.value)}
          autoComplete="off"
        />
      )}
      {found.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-card bg-card">
          {found.map((r) => (
            <li key={r.id}>
              <a href={`#/dinner/${r.id}`} className="flex min-h-13 items-center px-4 py-2">
                <span className="min-w-0 break-words">{r.name}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {!found.length && (
        <p className="rounded-card bg-card p-6 text-center text-soft">{line.trim() ? t.notFound : t.noRecipes}</p>
      )}
      {adding && <RecipeForm onClose={() => setAdding(false)} />}
    </section>
  )
}

/** Notes may come from OpenTodo, with its marks for bold and headings. */
const plain = (text: string) =>
  text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/(\*\*|__)(?=\S)(.+?)\1/g, '$2')
    .replace(/\\([\\`*_{}[\]()#+\-.!>~|])/g, '$1')

function OneRecipe({ recipe }: { recipe: Recipe }) {
  const t = useMessages()
  useScreenOn()
  const [open, setOpen] = useState<'buy' | 'change'>()
  return (
    <article className="flex flex-col gap-5">
      <a href="#/dinner" className="-my-3 flex min-h-11 items-center gap-1.5 self-start text-link">
        <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
        {t.recipes}
      </a>
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 pt-1.5 text-xl font-semibold break-words">{recipe.name}</h2>
        <button
          type="button"
          aria-label={t.changeNamed(recipe.name)}
          onClick={() => setOpen('change')}
          className="grid size-11 shrink-0 place-items-center rounded-full text-soft"
        >
          <Pencil aria-hidden className="size-5" strokeWidth={1.75} />
        </button>
      </div>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
        {recipe.ingredients.length > 0 && (
          <section className="flex flex-col gap-3 sm:w-72 sm:shrink-0">
            <h3 className="px-1 text-sm font-medium text-soft">{t.ingredients}</h3>
            <ul className="divide-y divide-line rounded-card bg-card">
              {recipe.ingredients.map((i, n) => (
                <li key={`${n} ${i}`} className="px-4 py-2.5 break-words">
                  {plain(i)}
                </li>
              ))}
            </ul>
            <Button onClick={() => setOpen('buy')} className="flex items-center justify-center gap-2">
              <ShoppingBasket aria-hidden className="size-5" strokeWidth={1.75} />
              {t.toShopping}
            </Button>
          </section>
        )}
        {recipe.text && (
          <section className="flex min-w-0 flex-col gap-3">
            <h3 className="px-1 text-sm font-medium text-soft">{t.method}</h3>
            <p className="max-w-prose px-1 leading-relaxed break-words whitespace-pre-line">{plain(recipe.text)}</p>
          </section>
        )}
      </div>
      {open === 'buy' && <Buy recipe={recipe} onClose={() => setOpen(undefined)} />}
      {open === 'change' && (
        <RecipeForm
          recipe={recipe}
          onClose={(removed) => {
            setOpen(undefined)
            if (removed) location.hash = '#/dinner'
          }}
        />
      )}
    </article>
  )
}
