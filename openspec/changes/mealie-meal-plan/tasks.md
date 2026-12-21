# Tasks

- [x] 1.1 Mealie client: read plan entries for a window (paged). Verify: contract tests against a real Mealie v3.33 or later (entry types, note and recipe entries), and a fake Mealie for errors and an unreachable server.
- [x] 1.2 Meal from an entry: day, mealtime, dish, the mark in the description, left-out types and second entries. Verify: unit tests for every scenario; contract tests against OpenTodo; the meal read back in OpenTodo.
- [x] 2.1 Refresh on open and by a timer, once at a time, removal rules. Verify: Go tests with a fake clock for the timer, two refreshes at once, "already over" and "Mealie not reachable".
- [x] 2.2 Rules of Family around imported meals: no edit, day and week actions, tick-off, suggestions. Verify: unit tests; browser tests.
- [x] 3.1 The switch in Settings, and the meal's sheet for a meal from Mealie. Verify: browser tests in the demo and against a real OpenTodo and Mealie; axe; looked at on phone and tablet, in light and dark.
- [x] 3.2 Documents and `CHANGELOG.md`, en, it and de. Verify: the text read against a real set-up.
