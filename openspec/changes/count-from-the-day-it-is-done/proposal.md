# Count from the day it is done

Asked for in [#64](https://github.com/OpenTodoApp/OpenTodoFamily/issues/64). It advances the chores of section 4 of
[PLAN.md](../../../PLAN.md).

## Why

Every day and every week went by the calendar only. Dishes missed on Friday and washed on Saturday were due again on Saturday,
now for the next person.

## What Changes

- With **Every day** or **Every week**, a chore can **Count from the day it is done**. Off unless someone chooses it, and
  chores that are there stay as they are.
- A chore made this way in OpenTodo, or proposed by Family, shows as Every day or Every week with that choice on.
- The app shows the next day of a late chore as OpenTodo sets it: done a day late, today's is still to do.

## Capabilities

### New Capabilities

- `count-from-done`: a daily or weekly chore that counts from the last time.

## Out of scope

- Certain days of the week, every month and the numbered school days, which are about the calendar.

## Impact

The chore's form and the demo. OpenTodo already has the rule ("every day after completion").
