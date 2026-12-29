# Native house of rooms: Today, Shopping and the bar of the apps in the web app's look

## Why

`one-sky` and `house-of-rooms` changed the web app: one sky behind every title, warm colours, whose it is in colour, round
controls, and Shopping as tiles in the colour of their aisle. On a phone the apps draw Today, Shopping and the bar
themselves (`native-today`, `native-shopping`, `native-lived-in`), so the same home had two looks one tap apart. The owner
asked for the same look in the Android and iOS apps.

## What Changes

- The sky begins behind the clock, over the app's own screens and over the page's (the page says its colour while it is at
  its top). Once it is scrolled away, the page's colour is there.
- Today: the house at the right and the title in its own sky; what the day has in the colour of whose it is, with their
  face; an empty circle on my tiles, filled when ticked; "I'll take it" as a quiet round button; everyone else as a card
  each, with up to three drawings and no number, that opens their chores.
- Shopping: the hills and the shopping behind the title; three tiles in a row in the colour of their aisle, each thing
  drawn; the cart in sight above the field, a tap puts a thing back. It replaces OpenTodo's list look there.
- The bar: each place's name under its picture, the open one on the pale brand, as the page's bar. It replaces the
  icons-only bar of `native-shopping` D3.
- Bridge v1, additive: `places` gains the colours `tint` and `sky`; Today's `day` entries gain `face`, a group `people`;
  Shopping gains `me`, `scene`, a section's `hue`, an item's `drawing`. Old apps read what they knew; a new app with an
  older home falls back to letters, its own aisle colours and rows.
- The apps' colours before the page has said its own are the page's warm ones.

## Capabilities

### New Capabilities

- `native-house-of-rooms`: Today, Shopping and the bar of the apps in the page's look.

## Impact

- `web/src/app/surface.ts`, `todayView.ts`, `AppToday.tsx`, `Shopping.tsx`, `web/src/live/shell.ts`.
- `mobile/android`: `Kit.kt`, `Drawings.kt`, `TodayScreen.kt`, `ShoppingScreen.kt`, `TabBar.kt`, `Insets.kt`,
  `MainActivity.kt`, colours; the aisles' line icons go.
- `mobile/ios`: `Kit.swift` (new), `Drawings.swift`, `TodayScreen.swift`, `ShoppingScreen.swift`, `TabBar.swift`,
  `ShellView.swift`, colours.
- No new dependency, route or request.
