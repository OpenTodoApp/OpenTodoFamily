import { ArrowLeft, Pencil, Plus, ShoppingBasket } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { findRecipes } from '../household/meals'
import type { Recipe } from '../household/types'
import { useMessages } from '../i18n'
import { Button, TextField } from '../ui/controls'
import { useSession } from './context'
import { Buy } from './MealSheet'
import { Gone } from './Gone'
import { RecipeForm } from './RecipeForm'
import { useScreenOn } from './useScreenOn'
import { Week } from './Week'

/** The week, and the home's recipes. `at` is `recipes`, or the recipe in the address. */
export function Meals({ at }: { at?: string }) {
  const { household, store } = useSession()
  const id = at && store.idNow(at)
  const recipe = household.recipes.find((r) => r.id === id)
  useEffect(() => {
    // Once the server has named a new recipe, the address should outlive this page.
    if (id && id !== at) history.replaceState(null, '', `#/meals/${id}`)
  }, [id, at])
  if (household.missing.includes('meals')) return <Gone list="meals" />
  if (recipe) return <OneRecipe recipe={recipe} />
  return (
    <div className="@container">
      {at === 'recipes' ? <Recipes views={<Views now="recipes" />} /> : <Week views={<Views now="week" />} />}
    </div>
  )
}

/** The two views of this place. */
function Views({ now }: { now: 'week' | 'recipes' }) {
  const t = useMessages()
  const views = [
    ['week', '#/meals', t.week],
    ['recipes', '#/meals/recipes', t.recipes],
  ] as const
  return (
    <nav aria-label={t.meals} className="flex w-full rounded-xl bg-well p-1 @2xl:mr-4 @2xl:w-auto">
      {views.map(([view, href, text]) => (
        <a
          key={view}
          href={href}
          aria-current={view === now ? 'page' : undefined}
          className="flex min-h-11 flex-1 items-center justify-center rounded-lg px-5 font-medium text-soft aria-[current]:bg-card aria-[current]:text-ink"
        >
          {text}
        </a>
      ))}
    </nav>
  )
}

/** From here on looking is faster than reading them all. */
const many = 6

function Recipes({ views }: { views: ReactNode }) {
  const t = useMessages()
  const { household } = useSession()
  const [line, setLine] = useState('')
  const [adding, setAdding] = useState(false)
  const found = findRecipes(household, line)
  return (
    <section className="flex flex-col gap-3">
      <div className="flex min-h-11 flex-wrap items-center justify-end gap-y-1">
        {views}
        <h2 className="sr-only">{t.recipes}</h2>
        <Button kind="quiet" onClick={() => setAdding(true)} className="-mr-3 flex items-center gap-1.5 @2xl:ml-auto">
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
              <a href={`#/meals/${r.id}`} className="flex min-h-13 items-center px-4 py-2">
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
      <a href="#/meals/recipes" className="-my-3 flex min-h-11 items-center gap-1.5 self-start text-link">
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
            if (removed) location.hash = '#/meals/recipes'
          }}
        />
      )}
    </article>
  )
}
