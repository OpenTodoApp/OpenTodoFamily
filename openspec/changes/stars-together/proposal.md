# Stars, together

## Why

Children like to see their work add up, and a home likes to celebrate together. The usual answer in other products is
points for each person, a ranking and a shop of prizes, which turns the home into a competition and the chores into a
price list: Family has said no to that from the start. PLAN.md has planned "Stelle, insieme" since version 1.1 and has
not built it. A single jar that everyone fills towards something the home chose together gives the pleasure of seeing it
grow, without counting anyone against anyone.

## What Changes

- The home can set one goal: what it is ("Pizza night") and how many stars it takes. Family suggests a number from the
  home's own pace, about a week of its chores.
- Every chore that is done, by anyone, puts one star in the jar: people with or without an account, and helpers.
- The jar shows in Today on every device, small on a phone and large on the shared screen, where a tick sends a star into
  it. It shows how full it is and never who filled it.
- When it is full, the home sees it together; whoever set the goal says when it was had, and the jar empties for the next.
- Without a goal there is no jar anywhere: stars are off until someone sets one.

## Capabilities

### New Capabilities

- `stars-together`: one shared goal, filled by every chore done.

### Modified Capabilities

- None: the shared screen and Today gain the jar, as described in `stars-together`.

## Impact

- The app: Today (phone and shared screen), the tablet at rest, Home (the goal).
- Data: the goal is an entry in a new section "Stars" ("Stelle") of the chores, made the first time a goal is set. The stars
  are not stored: they are counted from the chores done since the goal was set, which OpenTodo already keeps. Not
  **BREAKING**: nothing existing changes, and no new OpenTodo version is needed.
- The first load is at its limit (119.7 of 120 KB): the jar is loaded only when a goal exists.

## Out of scope

- Stars for each person, prizes chosen by one person, a value for each chore, stars taken away: not in this change. Each
  person's stars and a chore's value came with `chore-points` (21 December 2026); prizes and stars taken away stay out.
- More than one goal at a time, stars carried over to the next goal, a history of past goals in Family (they stay in
  OpenTodo as done entries).

Advances PLAN.md section 4, "Stelle, spente all'inizio", the together kind, and iteration 9 of 15 December.
