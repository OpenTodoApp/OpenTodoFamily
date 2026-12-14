# Meals and recipes

## Why

"What's for dinner?" is asked every day, by everyone, usually at the worst moment. The answer needs three things the app
almost has: what this home eats, who cooks, and what is missing from the cupboard.

## What Changes

- The home says which meals it plans: breakfast, lunch, dinner, or its own, in its own order, in Settings.
- Today says what there is to eat and who cooks, or asks.
- A new place, Meals: the next seven days, and the home's recipes.
- Choosing a dish starts from what the home has not eaten for a while. "Leftovers" and "Eating out" are answers too.
- A recipe is a note in OpenTodo: its ingredients, and how to make it.
- The ingredients of a dish go to Shopping together, without those that are there already.

Out of scope: times of day, several dishes as separate entries in one meal, servings and sums, pictures, recipes from a web address, a cupboard, and suggestions from an AI.

## Capabilities

### New Capabilities

- `meals`: which meals the home plans, what there is, on which day, and who cooks.
- `recipes`: how the home makes its dishes.

### Modified Capabilities

None archived yet. Setup makes one more list, which `household-setup` allows.

## Impact

A fourth list in OpenTodo, read and written with each person's own token; a fourth place in the bar; five actions. No new
dependency, no new route.
