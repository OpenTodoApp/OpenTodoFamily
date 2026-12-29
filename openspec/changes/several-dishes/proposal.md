# Several dishes for a meal

Asked in [#73](https://github.com/OpenTodoApp/OpenTodoFamily/issues/73).

## Why

A meal had one dish. Who combines spaghetti with pesto one day and with bolognese another had to write every combination as a dish
of its own, which then had no recipe.

## What Changes

- **Another dish** in a meal adds one beside those that are there, and each can be taken away.
- Each dish opens its recipe, is proposed on its own, and the shopping list gets the ingredients of all.

It takes the place of "a meal of a day SHALL have one dish" in `meals-and-recipes`.

## Capabilities

### New Capabilities

- `several-dishes`: a meal of more than one dish.

## Out of scope

- A cook for each dish: a meal has one.
- A second entry for one meal in Mealie's plan, which is still left out.

## Impact

The app, and in the server the new name of a recipe.
