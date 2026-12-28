# Your other apps

## Why

Who runs OpenTodo, OpenTodo Family and OpenTodo Read goes from one to the other by bookmarks. The maintainer chose on
2026-12-27, on prototypes, a row of icons at the foot of the sidebar of every app. OpenTodo keeps the list once per person
(its `your-apps` spec); Family puts itself on it and shows it.

## What Changes

- Family puts its own address on the list of each person who is signed in, with their token: when they sign in, when the
  address changes and once a day. When they sign out on their last device, it takes itself off.
- On a computer the rail ends with the person's other apps, OpenTodo first, as icons. On a phone they are rows at the top
  of the settings, each with its name.
- The kitchen tablet and a helper's link show none: they are nobody's own.
- Without an answer from OpenTodo, the last list is shown. An OpenTodo without the list is shown alone.

## Out of scope

- Opening the installed app of a phone instead of its address.
- Writing or ordering the list here: that is in OpenTodo's settings.
- A new minimum OpenTodo version: the list is used when it is there.

## Impact

- Outside the stages of PLAN.md, for the whole family of apps; nothing changes in how the home's data is laid out in OpenTodo.
- `internal/server/yourapps.go`, `internal/opentodo/apps.go`, one column in Family's own database, `web/src/app/YourApps.tsx`.
- `SECURITY.md`: a person's token now also reads and writes their list of apps.
