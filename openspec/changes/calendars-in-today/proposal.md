# Calendars in Today

## Why

Half of what a home has to know today is in some calendar: the dentist, the school trip, the bins. It is on one phone,
and the others ask.

## What Changes

- Today says what there is, when, and for whom: "15:30 · Dentist" with Bo's face. Also on the shared screen.
- Settings has the home's calendars: add one by its address, say whose it is, or that it is everyone's, and remove it.
- They are read, never written.

Out of scope: adding or changing events, a month view, calendars that need a sign-in (Google, Microsoft, iCloud accounts),
notifications about events, and several people for one calendar.

## Capabilities

### New Capabilities

- `calendars`: what the home's calendars say about today.

## Impact

Needs an OpenTodo with shared calendars (its change `workspace-calendars`, after 1.18.0). With an older one, or one whose
owner switched calendar feeds off, nothing about calendars shows and the rest works as before. One table, three actions,
no new dependency, no new route. This server never opens a calendar's address: OpenTodo does.
