# Design

## Where data lives

- A recipe is, as always, a note in the OpenTodo list Meals: "Ingredients" as a list, the steps under "Method", one step per line or numbered line. It stays readable there, also if Family is dropped.
- Family stores the Mealie address and the key, encrypted with `secret.key` like the OpenTodo tokens: configuration, as `openspec/config.yaml` allows. Nothing else of Mealie is kept in Family's database, and the key never reaches the browser.
- What a second import must know lives in OpenTodo, in the note: its last line is `From Mealie: <address>/g/<group>/r/<slug>`, the recipe's page in Mealie. A person can read it and open it, and Family shows it as part of the recipe's text, as it does with any line it does not know. Removing the line makes the recipe the home's own.

## Mealie's side (checked against Mealie nightly, public demo, 2026-12-15, and against Mealie v3.33.0 in Docker, 2026-12-21)

- `GET /api/app/about`: version, to say whether it answers (needs no key).
- `GET /api/users/self`: whether the key is accepted, and the group's slug for the links.
- `GET /api/recipes?page=&perPage=`: paged list with `id`, `slug`, `name`, `image`.
- `GET /api/recipes/{slug}`: `recipeIngredient[]` (`display`, `note`, `quantity`, `unit`, `food`), `recipeInstructions[]` (`title`, `text`, `ingredientReferences`), `recipeServings`, `image`.
- Auth: `Authorization: Bearer <key>`. A Mealie key has no scopes and carries all rights of its user, so the settings text says to use a Mealie user of its own. Family only reads.

## Decisions

- **Ingredients:** the line a person reads is `display` (quantity, unit, food, note as Mealie shows it). Family keeps free text; no unit or food mapping.
- **Steps:** one numbered line per step under "Method"; a step title becomes the start of its line ("2. Oven: Bake 20 minutes"). Which ingredient belongs to which step is not kept in V1 (the note format has no place for it); it is a candidate for the cooked-from-the-tablet stage.
- **Same name:** Family does not allow two recipes with one name. A recipe whose name exists is skipped, and says so in the summary. It is not renamed and not overwritten.
- **Second import:** a recipe whose link is in a note already (same slug) is skipped, even if Mealie's version changed (V1). Updating is V2. A recipe renamed in Mealie has a new slug and a new name, and comes as a new one. A recipe deleted here is in OpenTodo's trash, which OpenTodo does not list, so it comes again; keeping a list of them in Family would be household data outside OpenTodo.
- **Pictures:** out of scope, as in `meals-and-recipes`.
- **Where the request goes:** Family's server asks Mealie, not the browser. A private address (a Mealie on the same network) is allowed, because it is the address the owner typed. Like the OpenTodo client, the Mealie client follows no redirect, sends the key only to that address, and gives up after a timeout. Mealie is the first server other than OpenTodo that Family talks to; it is contacted only once an address is set.
- **Who:** the section is for whoever may change the home's people (the permission the home's other settings use), never on the shared tablet.
- **Opt-in:** the shared tablet shows nothing of it.

## Screen

Settings, "Mealie": while it is not set, one row that opens a sheet with two fields (address, key) and "Connect", which checks before it saves. Once set: the address and Mealie's version, "Import recipes" (the main action), the switches of `mealie-meal-plan` and `mealie-shopping`, and "Disconnect". At 390 px the fields stack; on the tablet it is the same. The word "token" is in the key's help text only, which Settings already allows; it is not on a daily screen.

## Dependencies

None.
