# Sections of lists

## Why

The aisles of Shopping can be reordered, but not renamed, added or removed, and other lists have none. In OpenTodo every
list can have sections, and the two apps show the same lists.

## What Changes

- Sections can be added, renamed, removed and reordered, in Shopping (its aisles) and in every other list.
- Things of any list can be put in a section. What has no section is last, under "Other".
- A new home still starts with nine aisles. They are only a start: one that was removed stays removed.
- "Other" is no longer a section in OpenTodo, but what has none, as there.
- The demo says that its home is the visitor's own and starts again every day.

Out of scope: colours and icons of sections, several shops with an order each, and a demo with a server behind it.

## Capabilities

### New Capabilities

- `sections`: the parts of a list, and who may change them.

### Modified Capabilities

None archived yet. This replaces the order of the aisles in `prototype-today-and-shopping`, and the sentence "Other lists
have no aisles" in `lists-for-some`.

## Impact

Household rules in the app and on the server, setup, Shopping and the other lists. No new dependency, no new route.
