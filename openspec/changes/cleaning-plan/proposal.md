# Cleaning plan

## Why

Keeping a home clean is mostly remembering: which room, which thing, when it was last done. Today every chore has to be
added one by one, with a date and a repeat hidden under "More", and nothing says when the shower was last cleaned. So
one person keeps it all in their head.

## What Changes

- A home makes its cleaning plan in three steps: which rooms, what and how often, who. Ready-made rooms propose what to
  clean. One Undo takes the whole plan back.
- The first days are spread, so that nobody finds everything on the first one. A home with a cleaning day can say which.
- Home says of each room whether all is well or how many things there are to do. A room lists its things, when each was
  last done and how often it comes back, and all of that can be changed there.
- Who looks after a room has its chores: nobody, one person, or several in turns. Changing who changes the chores that
  went with the room.
- Removing a room can remove its chores too.
- Today says which room a chore belongs to.

A room is an area, so nothing new has to be understood or kept. It comes after
version 1.1 of PLAN.md, at the owner's request.

Out of scope: scores and rankings, photos, times of day, how long something takes, and plans that depend on the season.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `areas`: how they are made, what they show, and that chores follow who looks after them. It is not archived yet, so its
  other requirements stay in `prototype-today-and-shopping`.
- `today`: a chore says its room.

## Impact

One new action that adds rooms with their chores, and a time on each chore that was done before. No change in OpenTodo,
no new dependency. The form for a single new area goes away: a plan with one room does the same.
