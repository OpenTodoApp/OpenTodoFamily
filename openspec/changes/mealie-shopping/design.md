# Design

## Where data lives

The ingredients land in Mealie's shopping list, not in OpenTodo's Shopping list: that is the point of the choice, and the text next to the setting says so. Family keeps in OpenTodo only the setting's two values (destination, list id), next to the other home settings, and for each added item nothing. Nothing is kept of what was added; the "already there" check reads Mealie each time.

## Mealie's side (checked against Mealie nightly, public demo, 2026-12-15; to confirm against v3.33 in task 1.1)

- `GET /api/households/shopping/lists`: the home picks one.
- `GET /api/households/shopping/items?queryFilter=shoppingListId=...`: what is on the list, for the "already there" check.
- `POST /api/households/shopping/items/create-bulk`: items with `shoppingListId`, `note` and `quantity`. `note` carries the ingredient line as Mealie shows it for an ingredient without a food.
- A Mealie key has no scopes: the user whose key it is can read and write everything in that household. The settings text says to use a Mealie user of its own.

## Decisions

- **Default:** Family's own list. Nothing changes for a home that does nothing.
- **Item text:** the ingredient line of the recipe (`display`, as imported), as a note, with no food, unit or label. Mealie's parser may turn it into a food on its own; Family does not try.
- **Already there:** an item counts as there when its text equals, ignoring case and spaces, an unchecked item on that list. It is skipped. Checked items do not count, so a thing bought yesterday can be bought again.
- **Failure:** nothing is added when Mealie refuses or is not reachable, and the person is told so and that nothing went to either list; no silent fall back to Family's list.
- **Undo:** the action offers Undo while the page is open: it deletes the items that this action created in Mealie, by their ids. That is the one place where Family deletes in Mealie, limited to what it just created. After the page is closed, Mealie's own app is where to remove them.
- **Offline:** the action is not queued: it needs Mealie, so offline it says so, and the home's own list still works.
- **Shared tablet:** the action is the same on the tablet and goes to the chosen destination; the destination cannot be changed there.

## Screens

Settings, "Shopping list": a choice of two ("Family's list", "Mealie's list") and, for the second, a pick of the Mealie list. After the action, the confirmation names the destination ("Added 5 things to Mealie's list").

## Dependencies

None.
