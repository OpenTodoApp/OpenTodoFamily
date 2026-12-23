# Native lived-in home: the app's Today in the web app's new look

## Why

The web app's Today got its new look in `lived-in-home` (the house whose windows light up, faces drawn with their moods,
chores drawn as objects, the full colours, Familjen Grotesk). On a phone the apps draw Today themselves (`native-today`),
still in the old look, so the app and the web differ on the screen people see most. The owner wants the Android and
iOS apps as polished as OpenTodo's and published in the stores.

## What Changes

- The apps draw Today as the page does: the house behind the day's name and date, the windows lit by the page's count,
  the sky of the hour; my face at the top; the day's pills; mine as large tiles in my full colour, ticked from the
  drawing; a calm card once mine are done; the others as rows with each chore's drawing on the pale colour of whose
  it is; "I'll take it" as the page's button.
- The drawings are the page's: `scripts/drawings.mjs` turns `web/src/assets/drawings.svg` into
  `mobile/shared/drawings/drawings.json` (only M, L, C and Z), which both apps bundle and draw without an SVG library.
  CI fails when the file is not the one the drawings make.
- Bridge v1, additive: a face may carry `drawing` and `mood`; Today's view gains `me`, `scene` (`lit`, `evening`),
  `calm`, a group's `mine`, and a picture's key `note` when none fits; each hue of `places` gains its full colour and
  the ink on it. Old apps read what they knew.
- The title is the day's name, and the line below the date, as the page's.
- The apps carry Familjen Grotesk Bold (SIL OFL 1.1), made from the page's font.
- **Try the demo** on the apps' first screen opens the public demo as a home: the demo page drives the app's bar, Today
  and Shopping, and its settings lead to one's own home. Anyone can look before installing a server, and the stores'
  reviewers need no account.

## Capabilities

### New Capabilities

- `native-lived-in`: the app's Today in the page's look.

## Impact

- `scripts/drawings.mjs` (new), `mobile/shared/drawings/drawings.json` (new), `.github/workflows/mobile.yml`.
- `web/src/app/surface.ts`, `todayView.ts`, `faceOf.ts` (new), `AppToday.tsx`, `Shopping.tsx`, `web/src/live/shell.ts`.
- `mobile/android`: `Drawings.kt` (new), `Kit.kt`, `TodayScreen.kt`, `TabBar.kt`, `ShoppingScreen.kt`, the font; the
  line-icon chore pictures go.
- `mobile/ios`: `Drawings.swift` (new), `TodayScreen.swift`, `TabBar.swift`, `ShoppingScreen.swift`, the font,
  `project.yml`.
