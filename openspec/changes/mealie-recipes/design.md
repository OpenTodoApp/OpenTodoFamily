# Design

## Where data lives

- A recipe is, as always, a note in the OpenTodo list Meals: "Ingredients" as a list, the steps under "Method", one step per line or numbered line. It stays readable there, also if Family is dropped.
- Family stores the Mealie address and the key, encrypted with `secret.key` like the OpenTodo tokens, and for each imported recipe Mealie's `id` next to the note, so that a second import knows it. Nothing else of Mealie is kept. The key never reaches the browser.

## Mealie's side (checked against Mealie nightly, public demo, 2026-12-15; to confirm against v3.33 in task 1.1)

- `GET /api/app/about`: version, to say whether it answers.
- `GET /api/recipes?page=&perPage=`: paged list with `id`, `slug`, `name`, `image`.
- `GET /api/recipes/{slug}`: `recipeIngredient[]` (`display`, `note`, `quantity`, `unit`, `food`), `recipeInstructions[]` (`title`, `text`, `ingredientReferences`), `recipeServings`, `image`.
- Auth: `Authorization: Bearer <key>`. A Mealie key has no scopes and carries all rights of its user, so the settings text says to use a Mealie user of its own. Family only reads.

## Decisions

- **Ingredients:** the line a person reads is `display` (quantity, unit, food, note as Mealie shows it). Family keeps free text; no unit or food mapping.
- **Steps:** one line per step; a step title becomes the start of its line. Which ingredient belongs to which step is not kept in V1 (the note format has no place for it); it is a candidate for the cooked-from-the-tablet stage.
- **Same name:** Family does not allow two recipes with one name. A recipe whose name exists is skipped, and says so in the summary. It is not renamed and not overwritten.
- **Second import:** a recipe with a known Mealie `id` is skipped, even if Mealie's version changed (V1). Updating is V2.
- **Pictures:** out of scope, as in `meals-and-recipes`.
- **Where the request goes:** Family's server asks Mealie, not the browser. A private address (a Mealie on the same network) is allowed, because it is the address the owner typed, but redirects are not followed to other hosts, and the key is sent only to that address.
- **Opt-in:** the section is in Settings only for whoever may change the home's settings; the shared tablet shows nothing of it.

## Screen

Settings, "Mealie": two fields (address, key), "Check" and "Import recipes". Main action: Import. At 390 px the fields stack; on the tablet it is the same. The word "token" is in the key's help text only, which Settings already allows; it is not on a daily screen.

## Dependencies

None.
