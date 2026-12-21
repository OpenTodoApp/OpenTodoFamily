# The meal plan from Mealie

## Why

A home that plans its meals in Mealie sees a different dinner on the kitchen tablet, which shows Family's own plan. Mealie plans well and has good phone apps; the tablet is where the whole home looks. This is the second step of Mealie as the source and Family as one of its screens (OpenTodoFamily#4), and it builds on `mealie-recipes`.

## What Changes

- With Mealie set up, the days of Mealie's meal plan appear as meals in Meals, in Today and on the kitchen tablet, with the right dish, day and mealtime.
- They are copied into OpenTodo as ordinary meals, so they stay readable there and in the apps that read OpenTodo.
- A refresh when Meals or Today opens, and by a timer on the server, so the tablet is right without anyone opening Meals.
- One way: Mealie is the source and is only read.

Out of scope (V1): writing to Mealie, Mealie's webhooks and notifiers (a timer is enough), plan rules and random picks (they stay in Mealie), servings per entry, week-long entries, the shopping list (`mealie-shopping`). Optional later (V2): two-way, so that a meal moved, cleared or marked as cooked in Family goes back to Mealie; it needs matching and conflict rules and waits for V1.

Needs `mealie-connection` from `mealie-recipes`. Flagged **BREAKING**: none in OpenTodo's layout, but a meal that came from Mealie is marked in OpenTodo (see design), which older Family versions ignore harmlessly. No new minimum OpenTodo version.

## Capabilities

### New Capabilities

- `mealie-meal-plan`: Mealie's planned meals as the home's meals.

### Modified Capabilities

`meals` (in `meals-and-recipes`): a meal may come from Mealie and is then not proposed over, not ticked off by Family's rule, and not edited here (see design).

## Impact

One server route (refresh), a timer on the server, a mark on imported meals. No new dependency.
