# Few notifications

## Why

Sam asks Ari to look after the kitchen, and Ari finds out only when they happen to open the app. Whoever has a chore today
has to remember to look.

## What Changes

- A phone can be told three things, and no others: someone asks you something, someone answered you, and once a day that
  there are chores of yours.
- What arrives names nobody and nothing: no chore, no area, no list, no count. The app says the rest once it is open.
- Off until a person turns it on, on each phone. The shared screen has none.

Advances stage 4 of `PLAN.md`. Out of scope: news about lists and shopping, chores that others finish, chores that are
anyone's, quiet hours, email, notices for people without an account.

## Capabilities

### New Capabilities

- `notifications`: what a phone is told, when, and what it never says.

### Modified Capabilities

None.

## Impact

Server, service worker, settings. The server now also contacts the push service of the browser a person chose. No new
dependency. Needs https, as browsers demand.
