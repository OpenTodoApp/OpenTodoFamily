# Design

## Context

`app-shells` gave the apps bridge v1 and the system's bar (D7). `native-apps` D1: no list semantics in Swift or Kotlin.

## Decisions

### D1. A view and intents

The page sends a `ShoppingSurface` (`web/src/app/surface.ts`): sections of `{id, name, detail}`, what is ticked, the
other lists, the last notice `{text, undo, n}` and the words. It sends it again after every change and `''` when the
screen leaves Shopping. The app sends an intent as a `family-intent` event on `window`, only on the home's origin; the
page checks its shape (`intentOf`) and does it through `act` and `say`, as a tap on its own row would.

### D2. What stays in the page

Making and changing aisles, moving a thing to an aisle and the other lists: rare, and already good in the page. The
chip "Aisles" asks for the page's screen until Shopping is left.

### D3. OpenTodo's shape, Family's character

As OpenTodo's native lists (`Surfaces/List/ListScreen.swift`, `Kit/TaskRow.swift`, `Kit/Check.swift`, `Kit/Tokens.swift`):
the glow at the top of the page, a large title with a muted line under it, each aisle a card of rows (16-point corners,
a soft shadow) under its name and a count, a 24-point ring that fills with the mark when ticked, the pressed row in the
selected fill, and OpenTodo's Undo toast above the bar. Rows are 56 points, a little more than OpenTodo's 48, for a hand
holding a basket. The owner chose this in the canvas "Family come OpenTodo: schermate a confronto", asking that it look
like Family and not only like OpenTodo, so Family keeps its own: the home's mark and name above the title, the faces of
who lives there (a letter on each person's hue), a picture in its hue for each ready-made aisle (the page sends the
aisle's key and hue, the app draws it), and the glow in the home's colour with a warm one.

### D4. Colours and look

The app takes the page's colours from the bar's message (`app-shells` D7, now with `page` and `brand`), so a home's
colour and a chosen look apply to the app's screen too.

## Risks / Trade-offs

- **Two screens for one list.** The page's stays for tablets and browsers; a change to Shopping's behaviour is made once,
  in the page, and reaches the app through the view.
