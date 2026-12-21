# Design

## Where data lives

The ingredients land in Mealie's shopping list, not in OpenTodo's Shopping list: that is the point of the choice, and the text next to the setting says so. Family keeps the setting (the id of the Mealie list, or none for Family's own) next to the connection, as configuration, and for each added item nothing. Nothing is kept of what was added; the "already there" check reads Mealie each time.

## Mealie's side (checked against Mealie nightly, public demo, 2026-12-15, and against Mealie v3.33.0 in Docker, 2026-12-21)

- `GET /api/households/shopping/lists`: the home picks one.
- `GET /api/households/shopping/lists/{id}`: the list with its `listItems`, for the "already there" check.
- `POST /api/households/shopping/items/create-bulk`: items with `shoppingListId`, `note` and `quantity` 0. `note` carries the ingredient line as Mealie shows it for an ingredient without a food. The answer names the `createdItems`; an item Mealie merged into one that was there comes back in `updatedItems` and is not Family's to undo.
- `DELETE /api/households/shopping/items?ids=...`: for Undo, only the items just created.
- A Mealie key has no scopes: the user whose key it is can read and write everything in that household. The settings text says to use a Mealie user of its own.

## Decisions

- **Default:** Family's own list. Nothing changes for a home that does nothing.
- **Item text:** the ingredient line of the recipe (`display`, as imported), as a note, with no food, unit or label. Mealie's parser may turn it into a food on its own; Family does not try.
- **Already there:** an item counts as there when its text equals, ignoring case and spaces, an unchecked item on that list. It is skipped. Checked items do not count, so a thing bought yesterday can be bought again.
- **Failure:** nothing is added when Mealie refuses or is not reachable, and the person is told so and that nothing went to either list; no silent fall back to Family's list.
- **Undo:** the action offers Undo while the page is open: it deletes the items that this action created in Mealie, by their ids. That is the one place where Family deletes in Mealie, limited to what it just created. After the page is closed, Mealie's own app is where to remove them.
- **Offline:** the action is not queued: it needs Mealie, so offline it says so, and the home's own list still works.
- **Shared tablet:** the action is the same on the tablet and goes to the chosen destination; the destination cannot be changed there.
- **Leaving out:** the sheet that puts ingredients on the list lets each be left out, as for Family's list. It does not show which are on Mealie's list already: the server skips those and says how many it added.

## Screens

Settings, "Mealie": "Ingredients go to", a choice between Family's list and each of Mealie's lists by name. After the action, the confirmation names the destination ("Added 5 things to Mealie's list").

## Dependencies

None.
