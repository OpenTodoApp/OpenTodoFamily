import { ArrowLeft, Pencil, Plus, ShoppingBasket } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { findRecipes } from '../household/meals'
import type { Recipe } from '../household/types'
import { useMessages } from '../i18n'
import { Button, IconButton } from '../ui/controls'
import { DishDrawing } from '../ui/DishDrawing'
import { TextField } from '../ui/fields'
import { Segmented } from '../ui/Segmented'
import { CardList, Empty, quiet, Row, Section } from '../ui/layout'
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
  return (
    <Segmented
      label={t.meals}
      current={now}
      views={[
        { value: 'week', href: '#/meals', text: t.week },
        { value: 'recipes', href: '#/meals/recipes', text: t.recipes },
      ]}
      className="w-full @2xl:mr-4 @2xl:w-auto"
    />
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
        <CardList>
          {found.map((r) => (
            <li key={r.id}>
              <Row
                href={`#/meals/${r.id}`}
                start={<DishDrawing dish={r.name} className="size-10 shrink-0" />}
                title={r.name}
              />
            </li>
          ))}
        </CardList>
      )}
      {!found.length && <Empty>{line.trim() ? t.notFound : t.noRecipes}</Empty>}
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
      <a href="#/meals/recipes" className={`-my-3 ${quiet}`}>
        <ArrowLeft aria-hidden className="size-5" strokeWidth={1.75} />
        {t.recipes}
      </a>
      <div className="flex items-center gap-4">
        <DishDrawing dish={recipe.name} className="h-20 w-24 shrink-0" />
        <h2 className="min-w-0 flex-1 font-display text-3xl leading-none font-bold tracking-tight break-words">
          {recipe.name}
        </h2>
        <IconButton
          icon={Pencil}
          label={t.changeNamed(recipe.name)}
          aria-haspopup="dialog"
          onClick={() => setOpen('change')}
        />
      </div>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
        {recipe.ingredients.length > 0 && (
          <Section title={t.ingredients} level={3} className="sm:w-72 sm:shrink-0">
            <CardList>
              {recipe.ingredients.map((i, n) => (
                <li key={`${n} ${i}`} className="px-4 py-2.5 break-words">
                  {plain(i)}
                </li>
              ))}
            </CardList>
            <Button onClick={() => setOpen('buy')} className="flex items-center justify-center gap-2">
              <ShoppingBasket aria-hidden className="size-5" strokeWidth={1.75} />
              {t.toShopping}
            </Button>
          </Section>
        )}
        {recipe.text && (
          <Section title={t.method} level={3} className="min-w-0">
            <p className="max-w-prose px-1 leading-relaxed break-words whitespace-pre-line">{plain(recipe.text)}</p>
          </Section>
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
