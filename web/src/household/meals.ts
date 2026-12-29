import { aisleOf } from './aisles'
import { addDays, mondayOf } from './days'
import { itemKey, parseThing, type Placed } from './shopping'
import type { Change, Day, Meal, Household, Recipe } from './types'

const nothing = (household: Household): Change => ({ household, undo: (h) => h })
const tidy = (text: string) => text.trim().replace(/\s+/g, ' ')

/** Meals without cooking, in every language a home may have used. They are no dishes to suggest. */
const noCooking = new Set(['leftovers', 'eating out', 'avanzi', 'fuori casa', 'cena fuori'])
export const cooked = (dish: string) => !noCooking.has(itemKey(dish))

/** The seven days of a week, from its Monday. `away` counts weeks from this one. */
export const week = (today: Day, away = 0): Day[] =>
  Array.from({ length: 7 }, (_, i) => addDays(mondayOf(today), away * 7 + i))
/** How many weeks can be planned after this one, and how many before it can be looked at. */
export const weeksAhead = 4
export const weeksBack = 51

export const recipeOf = (h: Household, dish: string) => h.recipes.find((r) => itemKey(r.name) === itemKey(dish))

/** Between the dishes of one meal, which is one task in OpenTodo: "Spaghetti + Pesto". */
const plus = ' + '
/** As many as fit a table, and a line. */
export const mostDishes = 6

/** What a meal is made of. A recipe that has the sign in its own name is one dish. */
export const dishesOf = (h: Household, meal: string): string[] =>
  recipeOf(h, meal) ? [meal] : meal.split(plus).map(tidy).filter(Boolean)

/** The meal with one more dish, or without one of them. */
export const withDish = (h: Household, meal: string, dish: string) =>
  [...withoutDish(h, meal, dish).split(plus), tidy(dish)].filter(Boolean).join(plus)
export const withoutDish = (h: Household, meal: string, dish: string) =>
  dishesOf(h, meal)
    .filter((d) => itemKey(d) !== itemKey(dish))
    .join(plus)

/** The meal with another name for one of its dishes. */
const renamed = (meal: string, from: string, to: string) => {
  const swap = (d: string) => (itemKey(d) === itemKey(from) ? to : d)
  return swap(meal) === meal ? meal.split(plus).map(swap).join(plus) : to
}

/** All there is to buy for a meal: its recipes as one. */
export function mealRecipe(h: Household, meal: string): Recipe | undefined {
  const all = dishesOf(h, meal).flatMap((d) => recipeOf(h, d) ?? [])
  return all.length < 2 ? all[0] : { id: '', name: meal, text: '', ingredients: all.flatMap((r) => r.ingredients) }
}

/** Where a meal shows: at its mealtime, or at none once that was removed. */
const timeOf = (h: Household, meal: Meal) => (h.mealtimes.some((m) => m.id === meal.mealtimeId) ? meal.mealtimeId : '')
export const mealOn = (h: Household, day: Day, mealtime: string) =>
  h.meals.find((m) => m.day === day && timeOf(h, m) === mealtime)

/** The usual names of the first, second and third meal of a day, in every language a home may have used. */
const mealNames = [
  ['breakfast', 'colazione', 'fruhstuck'],
  ['lunch', 'pranzo', 'mittagessen'],
  ['dinner', 'supper', 'cena', 'abendessen', 'abendbrot'],
]
/** What a home may say besides, when it eats at home. */
const besides = /\b(family|house|time|in famiglia|di casa|a casa)\b|[^\p{L}\d ]/gu
const mealKey = (name: string) => itemKey(itemKey(name).replace(besides, ''))

/** What is planned for an appointment that is itself one of the home's meals, such as "Dinner". */
export function mealAt(h: Household, title: string, day: Day): Meal | undefined {
  const key = mealKey(title)
  const same = mealNames.find((names) => names.includes(key)) ?? [key]
  const time = h.mealtimes.find((m) => same.includes(mealKey(m.name)))
  // A home without mealtimes plans dinners.
  return time ? mealOn(h, day, time.id) : !h.mealtimes.length && same === mealNames[2] ? mealOn(h, day, '') : undefined
}

/** What a day has in the order of the home, and last what has no mealtime. A home without any plans one thing a day. */
export function mealsOf(h: Household, day: Day): { id: string; name: string; meal?: Meal }[] {
  const all = h.mealtimes.map(({ id, name }) => ({ id, name, meal: mealOn(h, day, id) }))
  const other = mealOn(h, day, '')
  return other || !all.length ? [...all, { id: '', name: '', meal: other }] : all
}

/** Says what there is; undefined leaves it open. Undo does nothing once someone has changed it. */
function put(h: Household, day: Day, mealtime: string, next: Meal | undefined): Change {
  const was = mealOn(h, day, mealtime)
  const swap = (x: Household, meal: Meal | undefined): Household => {
    const now = mealOn(x, day, mealtime)
    return { ...x, meals: [...x.meals.filter((m) => m !== now), ...(meal ? [meal] : [])] }
  }
  return { household: swap(h, next), undo: (now) => (mealOn(now, day, mealtime) === next ? swap(now, was) : now) }
}

export function setMeal(h: Household, { day, mealtimeId, dish, cookId }: Meal): Change {
  const was = mealOn(h, day, mealtimeId)
  const name = tidy(dish)
  if (!name || was?.mealie || (was?.dish === name && was.cookId === cookId)) return nothing(h)
  if (mealtimeId && !h.mealtimes.some((m) => m.id === mealtimeId)) return nothing(h)
  return put(h, day, mealtimeId, { day, mealtimeId, dish: name, cookId })
}

/** A meal from Mealie is changed there, alone or with a day or a week. */
export const removeMeal = (h: Household, day: Day, mealtime: string): Change => {
  const was = mealOn(h, day, mealtime)
  return was && !was.mealie ? put(h, day, mealtime, undefined) : nothing(h)
}

/** One of many meals that change together. `was` is the dish that was seen there; an empty `dish` takes it away. */
export interface MealChange {
  day: Day
  mealtime: string
  was: string
  dish: string
  person: string | null
}

/** A meal that is not as it was seen any more is left alone. */
export function setMeals(h: Household, changes: MealChange[]): Change {
  const undos: Change['undo'][] = []
  let next = h
  for (const { day, mealtime, was, dish, person } of changes) {
    if ((mealOn(next, day, mealtime)?.dish ?? '') !== was) continue
    const cookId = h.people.some((p) => p.id === person) ? person : null
    const change = dish ? setMeal(next, { day, mealtimeId: mealtime, dish, cookId }) : removeMeal(next, day, mealtime)
    if (change.household === next) continue
    next = change.household
    undos.push(change.undo)
  }
  return { household: next, undo: (now) => undos.reduceRight((x, undo) => undo(x), now) }
}

const become = (day: Day, mealtime: string, was?: Meal, next?: Meal): MealChange => ({
  day,
  mealtime,
  was: was?.dish ?? '',
  dish: next?.dish ?? '',
  person: next?.cookId ?? null,
})

export const clearDays = (h: Household, days: Day[]): MealChange[] =>
  days.flatMap((day) => mealsOf(h, day).flatMap(({ id, meal }) => (meal ? [become(day, id, meal)] : [])))

/** Two days change places. */
export const swapDays = (h: Household, a: Day, b: Day): MealChange[] =>
  [...h.mealtimes.map((m) => m.id), ''].flatMap((id) => {
    const [one, other] = [mealOn(h, a, id), mealOn(h, b, id)]
    return one || other ? [become(a, id, one, other), become(b, id, other, one)] : []
  })

/** Fills what is free on the days `to` with what there is on `from`, which may be a week from long ago. */
export const copyDays = (h: Household, from: Household, pairs: { from: Day; to: Day }[]): MealChange[] =>
  pairs.flatMap((p) =>
    mealsOf(from, p.from).flatMap(({ id, meal }) =>
      meal && !mealOn(h, p.to, id) ? [become(p.to, id, undefined, meal)] : [],
    ),
  )

/** Where a week that is over is planned again: here, or from Friday in the next one. */
export const againIn = (today: Day) => (week(today).indexOf(today) < 4 ? 0 : 1)

/** The home's dishes that a line finds, by name or ingredient. */
function found(h: Household, dish: string, line: string) {
  const wanted = itemKey(line)
  return itemKey(dish).includes(wanted) || !!recipeOf(h, dish)?.ingredients.some((i) => itemKey(i).includes(wanted))
}

/**
 * What the home could eat at a mealtime: first what it had then or has never had, so that breakfast does not begin with
 * lasagne, and of those the longest ago. Without a line to look for, what is planned for these days is left out.
 */
export function suggestions(h: Household, today: Day, mealtime: string, line = ''): string[] {
  const all = new Map<string, { dish: string; last: Day; fits: boolean }>()
  for (const meal of h.meals) {
    const { day } = meal
    for (const dish of dishesOf(h, meal.dish)) {
      if (!cooked(dish)) continue
      const known = all.get(itemKey(dish))
      const fits = timeOf(h, meal) === mealtime || !!known?.fits
      all.set(itemKey(dish), known && known.last > day ? { ...known, fits } : { dish, last: day, fits })
    }
  }
  for (const { name } of h.recipes)
    all.set(itemKey(name), { last: '', fits: true, ...all.get(itemKey(name)), dish: name })
  return [...all.values()]
    .filter(({ dish, last }) => (line.trim() ? found(h, dish, line) : last < today))
    .sort((a, b) => +b.fits - +a.fits || a.last.localeCompare(b.last) || a.dish.localeCompare(b.dish))
    .map((d) => d.dish)
}

export const findRecipes = (h: Household, line: string): Recipe[] =>
  h.recipes.filter((r) => found(h, r.name, line)).sort((a, b) => a.name.localeCompare(b.name))

/** The ingredients as things to buy, without what is only for the cook: "2 onions, sliced (or a leek)". */
export function toBuy(h: Household, ingredients: string[]): (Placed & { there: boolean })[] {
  const open = new Set(h.shopping.filter((i) => i.tickedAt === undefined).map((i) => itemKey(i.name)))
  const seen = new Map<string, Placed & { there: boolean }>()
  return ingredients.flatMap((line) => {
    const text = line
      .replace(/\(.*?\)/g, ' ')
      .replace(/,(?!\d).*$|\s(?:q\.?\s?b\.?|to taste)\s*$/i, '')
      .replace(/\s+/g, ' ')
      .trim()
    const entry = parseThing(text)
    const key = itemKey(entry.name)
    if (!key) return []
    const before = seen.get(key)
    if (before) {
      // Two dishes with onions need the onions of both.
      before.quantity = [before.quantity, entry.quantity].filter(Boolean).join(' + ') || undefined
      return []
    }
    const thing = { ...entry, sectionId: aisleOf(h, key), there: open.has(key) }
    seen.set(key, thing)
    return [thing]
  })
}

export type RecipeInput = Omit<Recipe, 'id'>

const clean = (r: RecipeInput): RecipeInput => ({
  name: tidy(r.name),
  ingredients: r.ingredients.map(tidy).filter(Boolean),
  text: r.text.trim(),
})
const taken = (h: Household, name: string, except?: string) => {
  const there = recipeOf(h, name)
  return !!there && there.id !== except
}
/** Whether a recipe can have this name. `except` is the one that is being changed. */
export const nameFree = (h: Household, name: string, except?: string) => !taken(h, name, except)

export function addRecipe(h: Household, id: string, input: RecipeInput): Change {
  const recipe = { id, ...clean(input) }
  if (!recipe.name || taken(h, recipe.name)) return nothing(h)
  return {
    household: { ...h, recipes: [...h.recipes, recipe] },
    undo: (now) => ({ ...now, recipes: now.recipes.filter((r) => r.id !== id) }),
  }
}

/** The meals of that dish get its new name too. */
export function changeRecipe(h: Household, id: string, input: RecipeInput): Change {
  const before = h.recipes.find((r) => r.id === id)
  const after = { id, ...clean(input) }
  if (!before || !after.name || taken(h, after.name, id)) return nothing(h)
  const swap = (x: Household, from: Recipe, to: Recipe): Household => ({
    ...x,
    recipes: x.recipes.map((r) => (r === from ? to : r)),
    meals: from.name === to.name ? x.meals : x.meals.map((d) => ({ ...d, dish: renamed(d.dish, from.name, to.name) })),
  })
  return {
    household: swap(h, before, after),
    undo: (now) => (now.recipes.includes(after) ? swap(now, after, before) : now),
  }
}

export function removeRecipe(h: Household, id: string): Change {
  const before = h.recipes.find((r) => r.id === id)
  if (!before) return nothing(h)
  return {
    household: { ...h, recipes: h.recipes.filter((r) => r !== before) },
    undo: (now) => ({ ...now, recipes: [...now.recipes, before] }),
  }
}
