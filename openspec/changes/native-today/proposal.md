# Native today: the day's chores drawn by the app on a phone

## Why

Step 3 of `native-apps`. Today is the first screen of every day: it should open at once, scroll as the phone scrolls,
and read well with VoiceOver and TalkBack. The owner chose the look in the canvas "Family come OpenTodo: schermate a
confronto" (OpenTodo's shape, Family's character) and asked for Today next, in the same style as native Shopping.

## What Changes

- On a phone, the app shows Today itself over the page: the home's mark, name and faces, the title and the date, one
  card with what else the day has (the next event, tonight's meal), then the chores in cards: "Yours", "Who can?" with
  "I'll take it", "Also today" with the face of whose it is, "Next days" without a tick, and "Done today". Each chore
  has Family's picture in the colour of whose it is. Tablets and browsers keep the page's screen.
- The page stays the engine (`native-apps` D1): it sends the view (`today(json)`, in the person's language) and does
  what comes back (`tick`, `take`, `chore` for a chore's sheet, `page` for the page's own Today, `undo`) through its
  own actions.
- Bridge v1 gains the capability `today`; nothing changes without it.

## Capabilities

### New Capabilities

- `native-today`: Today on a phone in the app.

## Impact

- `web/src/app/surface.ts`, `web/src/app/todayView.ts` (new), `web/src/app/Today.tsx`, `web/src/app/chores.tsx`,
  `web/src/ui/Toast.tsx`, `web/src/live/shell.ts`.
- `mobile/android` `TodayScreen.kt`, `Kit.kt`, the chore pictures; `mobile/ios` `TodayScreen.swift`; their bridges and
  shells.
