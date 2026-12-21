# Design

## Where data lives

- A planned meal is, as always, a task with a day in the Meals list, in the section of its mealtime. A meal that came from Mealie is a task of the same kind whose description is "From Mealie's meal plan." It stays readable in OpenTodo, also if Family is dropped. No new field.
- A meal is found by its day and mealtime, as everywhere in Family (one dish per meal), so Mealie's entry `id` is not kept: the refresh compares, for each day and mealtime of the window, Mealie's dish with the meal marked as Mealie's.
- Family stores the switch next to the connection (see `mealie-connection`), and nothing else of Mealie.

## Mealie's side (checked against Mealie nightly, public demo, 2026-12-15, and against Mealie v3.33.0 in Docker, 2026-12-21)

- `GET /api/households/mealplans?start_date=&end_date=`: paged entries with `id`, `date`, `entryType` (breakfast, lunch, dinner, side, snack, drink, dessert), `title` and `text` for a note entry, `recipeId` and `recipe` (with `slug`, `name`) for a recipe entry, `position`.
- Only the household of the key's user is visible.

## Decisions

- **Window:** from today to the end of the fourth week from now, as far as `weeks-of-meals` plans ahead. Days that are over are not touched.
- **Dish:** a recipe entry uses the recipe imported from Mealie (matched by its Mealie `id`, then by name); if there is none, the meal is named after the recipe and has no recipe note, and says so. A note entry becomes a meal with that text.
- **Mealtime:** `breakfast`, `lunch` and `dinner` go to the home's mealtime of that name, in any of Family's languages ("Cena", "Abendessen"). A home that plans dinners only, without mealtimes, gets the dinners. Other types (side, snack, drink, dessert), mealtimes the home does not plan, and a second entry for one meal (Mealie allows several, Family has one dish per meal; the first by Mealie's order wins) are left out, and Settings says how many.
- **Mealie is the source:** a meal that came from Mealie is shown as coming from Mealie. Changing, moving or clearing it in Family is not offered, and the server refuses it. One dish per meal stays the rule (`meals-and-recipes`): while the switch is on, a dish that Mealie plans replaces the home's own dish of that day and mealtime. Days and mealtimes that Mealie leaves free are planned in Family as before.
- **Days and weeks:** clearing, copying or moving a day, copying or clearing a week and planning an old week again (`weeks-of-meals`) leave meals from Mealie alone: they are not cleared, not moved, and not copied over. A copy of a meal from Mealie to a free meal becomes the home's own.
- **Family's rules:** the server's tick-off at the end of the day applies as to other meals. Suggestions ("not eaten for longest") count imported meals as eaten.
- **Switched off, or Mealie removed:** the meals already copied stay as ordinary meals and can be changed here again; the mark in their description stays, and means nothing while the switch is off.
- **When:** a refresh when a device reads the home (at most once a minute) and a timer on the server every 15 minutes while the switch is on, with the token of someone in the home, as the tick-off at the end of the day. One refresh at a time. A meal removed in Mealie is removed from Family's plan at the next refresh, only if its day is not over.
- **Webhooks:** Mealie's webhooks would need an inbound route; not in V1.

## Screens

Meals, Today and the tablet at rest show imported meals like any other. The meal's sheet says "Planned in Mealie" in place of the dish field and offers no change. Main action unchanged. Settings, "Mealie": a switch "Meal plan from Mealie", with a line under it when meals were left out.

## Dependencies

None.
