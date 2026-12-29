# Chores that follow the day and the season

Asked for by a parent who runs their home's chores in an app of their own, and approved by the maintainer on 29 December
2026 (issue #85).

## Why

The cat that nobody fed yesterday is not to feed twice today. The lawn is not to mow under snow. Teeth are for the morning,
and once brushing them is a habit nobody has to say yes to it any more.

## What Changes

- A chore can say that a missed day is over at midnight.
- A chore that comes back can be for part of the year, from one month to another.
- A chore can be for the morning, the afternoon or the evening, and lists show it in that order.
- Where some people's stars wait for a yes, a chore can say that it needs none.

## Capabilities

### New Capabilities

- `chores-of-the-moment`: missed days, parts of the year and of the day, and chores that need no yes.

## Impact

- Three text fields on Chores in OpenTodo, each made when it is first needed: "Missed", "Months" and "Time of day". A chore that
  needs no yes has `no` in "To confirm". Chores that say nothing stay as they are, and no newer OpenTodo is needed.
- No new route, no setting, nothing fetched from elsewhere.

## Out of scope

- A few optional chores picked at random each day.
- Seasons that begin in the middle of a month.
- Bringing chores in from another app (#84).
