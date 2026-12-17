# Native shopping: the shopping list drawn by the app on a phone

## Why

Step 4 of `native-apps`. Shopping is used with one hand, standing in a shop, often with a weak network. A screen drawn by
the phone itself answers at once, has the system's own text field and keyboard, and reads well with VoiceOver and
TalkBack. Chosen as S2 ("A una mano") in the prototypes of the canvas "App Family: barra e schermate native", built as
the recommended option while the owner looks at the others.

## What Changes

- On a phone, the app shows Shopping itself over the page, in the look of OpenTodo's native lists: the title, the other
  lists as chips, what is left, each aisle a card of rows (52 points), "In the cart" below, the field at the bottom, and a line with Undo for the last thing
  done. Tablets and browsers keep the page's screen.
- The page stays the engine (`native-apps` D1): it sends the view (`shopping(json)`, words already in the person's
  language), and the app sends intents back (`tick`, `add`, `undo`, `open` a list, `page` for the page's own screen, used
  for the aisles). The page does each through the same code as its own screen, so offline, Undo and the server's
  answers are the same.
- Bridge v1 gains the capability `shopping`; nothing changes without it.

## Capabilities

### New Capabilities

- `native-shopping`: the shopping list on a phone in the app.

## Impact

- `web/src/app/surface.ts` (new), `web/src/app/Shopping.tsx`, `web/src/live/shell.ts`.
- `mobile/android` `ShoppingScreen.kt`, `mobile/ios` `ShoppingScreen.swift`, their bridges and shells.
- No server change, no new dependency.
