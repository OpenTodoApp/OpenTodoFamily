# A link for helpers

## Why

A grandmother who comes on Tuesdays, a babysitter, a neighbour who feeds the cat for a week: they do chores of the home and
buy what is missing, but they have no OpenTodo account and should not need one. Today they exist only as a name.

## What Changes

- Whoever may change people makes a link for someone of the home without an account, for a day, a week or a month, and
  sends it as they like.
- Whoever opens it sees Today and the lists that are for everyone, as that person: what is theirs, what anyone can do. They
  can take a chore, give it back, tick it, and add to, tick on and take off a list. Nothing else.
- The link can be stopped at any time. It ends by itself, when the person is removed, and when whoever made it is no longer
  signed in here.
- A new link for the same person ends the old one.

Advances "Dopo" of `PLAN.md`. Out of scope: helpers who are not in the home, notifications for helpers, meals and cleaning
for them.

## Capabilities

### New Capabilities

- `helpers`: making, opening and ending a link, and what it allows.

### Modified Capabilities

None.

## Impact

`internal/store` (two tables' worth of columns), `internal/server` (four routes, a check on every route), the person sheet,
the app shell for a helper, `SECURITY.md`, `docs/using.md`.
