# Weeks of meals

## Why

The week of meals is a tall list: a day without a plan takes as much room as a full one, and a phone shows three days at
a time. Plans change, and a day can only be cleared one dish at a time. What was eaten before last week is not shown at
all, though a good week is worth having again.

## What Changes

- Meals shows one week, Monday to Sunday. A day without a plan takes one line on a phone. Where there is room, the week
  is a table of days and meals.
- A day can be moved, copied or cleared at once, and a week copied or cleared, each with one Undo.
- Weeks to come can be planned, up to four from now, and those of the last year can be looked at.
- A week that is over can be planned again.
- The recipes have a view of their own beside the week.

Out of scope: dragging, templates of weeks, changing what is over, notes on a week, and printing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `meals`: how the week is shown and planned. It is not archived yet, so its other requirements stay in
  `meals-and-recipes`; "the next six days" there is replaced here.

## Impact

One more action and one more route that only reads. No change in OpenTodo, no new dependency.
