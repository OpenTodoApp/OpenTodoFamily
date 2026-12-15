# Tasks

## Stage A: the words, the suggestion, given back

- [x] 1.1 The words: a unit test over both languages, and any text that fails it rewritten. Verify: `npm test`.
- [x] 1.2 Who a free chore is suggested to, as a function of the household, the day and the time: midday, away, given
  back, equal counts, several chores. Verify: unit tests for every scenario.
- [x] 1.3 The suggestion in Today: first in "Who can?", with "Can you take it?", "I'll take it" and "Not today", on the
  suggested person's phone only; "Not today" kept on the device until the day ends. Verify: browser tests for suggested,
  taken with Undo, not today, the shared screen; axe; looked at at 390 px, light and dark, English and Italian; the
  first load within its limit.
- [x] 1.4 Stories of the suggestion in the workbench. Verify: `npm run stories:check`.

## Stage B: rooms in turns

- [x] 2.1 The field "In turns" on a room's entry, the turn on Monday, passing by hand. Verify: Go tests against a real
  OpenTodo; browser tests for Monday and passed by hand.

## Stage C: the week, at a glance

- [ ] 3.1 Who added something: decided, `created_by` from OpenTodo (design.md); the OpenTodo change is a pull request
  there, and the card shows with an OpenTodo that has it.
- [x] 3.2 The card, its sentence, "I'll take something", "Thank you", closed, off. Verify: browser tests for every scenario;
  axe; a screen reader says the shares in words; the card's code loaded only on its days.
- [ ] 3.3 Two or three homes use it for three weeks: whoever carried the load says it is lighter, and nobody says they felt
  judged. Needs people.
