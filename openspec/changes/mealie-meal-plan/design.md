# Design

## Where data lives

- A planned meal is, as always, a task with a day in the Meals list, in the section of its mealtime. A meal that came from Mealie is a task of the same kind, with Mealie's entry `id` in the field Family already uses for its own bookkeeping, so that a second read knows it. It stays readable in OpenTodo, also if Family is dropped.
- Family stores nothing more of Mealie than the connection (see `mealie-connection`).

## Mealie's side (checked against Mealie nightly, public demo, 2026-12-15; to confirm against v3.33 in task 1.1)

- `GET /api/households/mealplans?start_date=&end_date=`: paged entries with `id`, `date`, `entryType` (breakfast, lunch, dinner, side, snack, drink, dessert), `title` and `text` for a note entry, `recipeId` and `recipe` (with `slug`, `name`) for a recipe entry, `position`.
- Only the household of the key's user is visible.

## Decisions

- **Window:** from yesterday to four weeks ahead, as long as Meals plans ahead. Older meals are not touched.
- **Dish:** a recipe entry uses the recipe imported from Mealie (matched by its Mealie `id`, then by name); if there is none, the meal is named after the recipe and has no recipe note, and says so. A note entry becomes a meal with that text.
- **Mealtime:** `breakfast`, `lunch` and `dinner` go to the home's meal of that name when it plans one. Other types (side, snack, drink, dessert) and meals the home does not plan are left out, and Settings says how many.
- **Mealie is the source:** a meal that came from Mealie is shown as coming from Mealie. Changing or clearing it in Family is not offered, and the text says to do it in Mealie. A meal of the home's own on the same day and mealtime stays and is shown beside it.
- **Family's rules:** the server's tick-off at the end of the day applies as to other meals. Suggestions ("not eaten for longest") count imported meals as eaten.
- **When:** a refresh when Meals or Today opens (at most once a minute) and a timer on the server every 15 minutes while Mealie is set up. A meal removed in Mealie is removed from Family's plan at the next refresh, only if it was not ticked off already.
- **Webhooks:** Mealie's webhooks would need an inbound route; not in V1.

## Screens

Meals, Today and the tablet at rest show imported meals like any other, with a small mark for Mealie. Main action unchanged. At 390 px the mark is an icon with a text alternative.

## Dependencies

None.
