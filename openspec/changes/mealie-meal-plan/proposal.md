# The meal plan from Mealie

## Why

A home that plans its meals in Mealie sees a different dinner on the kitchen tablet, which shows Family's own plan. Mealie plans well and has good phone apps; the tablet is where the whole home looks. This is the second step of Mealie as the source and Family as one of its screens (OpenTodoFamily#4), and it builds on `mealie-recipes`.

## What Changes

- A switch of its own, off by default, once Mealie is set up: "Meal plan from Mealie".
- With it on, the days of Mealie's meal plan appear as meals in Meals, in Today and on the kitchen tablet, with the right dish, day and mealtime. A meal from Mealie is changed in Mealie, not here.
- They are copied into OpenTodo as ordinary meals, so they stay readable there and in the apps that read OpenTodo.
- A refresh when Meals or Today opens, and by a timer on the server, so the tablet is right without anyone opening Meals.
- One way: Mealie is the source and is only read.

Out of scope (V1): writing to Mealie, Mealie's webhooks and notifiers (a timer is enough), plan rules and random picks (they stay in Mealie), servings per entry, week-long entries, the shopping list (`mealie-shopping`). Optional later (V2): two-way, so that a meal moved, cleared or marked as cooked in Family goes back to Mealie; it needs matching and conflict rules and waits for V1.

Needs `mealie-connection` from `mealie-recipes`. No change to how data is laid out in OpenTodo: a meal from Mealie is marked in its description (see design), which older Family versions ignore harmlessly. No new minimum OpenTodo version.

Drafted by tioan (OpenTodoFamily#4) and built in this repository.

## Capabilities

### New Capabilities

- `mealie-meal-plan`: Mealie's planned meals as the home's meals.

### Modified Capabilities

- `meals`: a meal may come from Mealie and is then not changed here, also not by the actions on a day or a week (see design).

## Impact

One setting (the switch), a timer on the server and a refresh when the home is read, a mark on imported meals. No new dependency.
