import { aisleOf } from './aisles'
import { addDays } from './days'
import { itemKey, parseThing, type Placed } from './shopping'
import type { Change, Day, Dinner, Household, Recipe } from './types'

const nothing = (household: Household): Change => ({ household, undo: (h) => h })
const tidy = (text: string) => text.trim().replace(/\s+/g, ' ')

/** Evenings without cooking, in every language a home may have used. They are no dishes to suggest. */
const noCooking = new Set(['leftovers', 'eating out', 'avanzi', 'cena fuori'])
export const cooked = (dish: string) => !noCooking.has(itemKey(dish))

/** How many evenings can be planned, with tonight. */
export const ahead = 7

export const dinnerOn = (h: Household, day: Day) => h.dinners.find((d) => d.day === day)
export const recipeOf = (h: Household, dish: string) => h.recipes.find((r) => itemKey(r.name) === itemKey(dish))

export const week = (h: Household, today: Day): { day: Day; dinner?: Dinner }[] =>
  Array.from({ length: ahead }, (_, i) => addDays(today, i)).map((day) => ({ day, dinner: dinnerOn(h, day) }))

/** Says what a day's dinner is; undefined leaves it without. Undo does nothing once someone has changed it. */
function put(h: Household, day: Day, next: Dinner | undefined): Change {
  const was = dinnerOn(h, day)
  const swap = (x: Household, dinner: Dinner | undefined): Household => ({
    ...x,
    dinners: [...x.dinners.filter((d) => d.day !== day), ...(dinner ? [dinner] : [])],
  })
  return { household: swap(h, next), undo: (now) => (dinnerOn(now, day) === next ? swap(now, was) : now) }
}

export function setDinner(h: Household, { day, dish, cookId }: Dinner): Change {
  const was = dinnerOn(h, day)
  const name = tidy(dish)
  if (!name || (was?.dish === name && was.cookId === cookId)) return nothing(h)
  return put(h, day, { day, dish: name, cookId })
}

export const removeDinner = (h: Household, day: Day): Change => (dinnerOn(h, day) ? put(h, day, undefined) : nothing(h))

/** The home's dishes that a line finds, by name or ingredient. */
function found(h: Household, dish: string, line: string) {
  const wanted = itemKey(line)
  return itemKey(dish).includes(wanted) || !!recipeOf(h, dish)?.ingredients.some((i) => itemKey(i).includes(wanted))
}

/**
 * What the home could eat, the longest ago first and what was never made before that. Without a line to look for, what
 * is planned for these days is left out.
 */
export function suggestions(h: Household, today: Day, line = ''): string[] {
  const all = new Map<string, { dish: string; last: Day }>()
  for (const { dish, day } of h.dinners) {
    const last = all.get(itemKey(dish))?.last ?? ''
    if (cooked(dish) && day >= last) all.set(itemKey(dish), { dish, last: day })
  }
  for (const { name } of h.recipes) all.set(itemKey(name), { dish: name, last: all.get(itemKey(name))?.last ?? '' })
  return [...all.values()]
    .filter(({ dish, last }) => (line.trim() ? found(h, dish, line) : last < today))
    .sort((a, b) => a.last.localeCompare(b.last) || a.dish.localeCompare(b.dish))
    .map((d) => d.dish)
}

export const findRecipes = (h: Household, line: string): Recipe[] =>
  h.recipes.filter((r) => found(h, r.name, line)).sort((a, b) => a.name.localeCompare(b.name))

/** The ingredients as things to buy, without what is only for the cook: "2 onions, sliced (or a leek)". */
export function toBuy(h: Household, ingredients: string[]): (Placed & { there: boolean })[] {
  const open = new Set(h.shopping.filter((i) => i.tickedAt === undefined).map((i) => itemKey(i.name)))
  const seen = new Set<string>()
  return ingredients.flatMap((line) => {
    const text = line
      .replace(/\(.*?\)/g, ' ')
      .replace(/,(?!\d).*$|\s(?:q\.?\s?b\.?|to taste)\s*$/i, '')
      .replace(/\s+/g, ' ')
      .trim()
    const entry = parseThing(text)
    const key = itemKey(entry.name)
    if (!key || seen.has(key)) return []
    seen.add(key)
    return [{ ...entry, sectionId: aisleOf(h, key), there: open.has(key) }]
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

/** The dinners of that dish get its new name too. */
export function changeRecipe(h: Household, id: string, input: RecipeInput): Change {
  const before = h.recipes.find((r) => r.id === id)
  const after = { id, ...clean(input) }
  if (!before || !after.name || taken(h, after.name, id)) return nothing(h)
  const swap = (x: Household, from: Recipe, to: Recipe): Household => ({
    ...x,
    recipes: x.recipes.map((r) => (r === from ? to : r)),
    dinners:
      from.name === to.name
        ? x.dinners
        : x.dinners.map((d) => (itemKey(d.dish) === itemKey(from.name) ? { ...d, dish: to.name } : d)),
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
