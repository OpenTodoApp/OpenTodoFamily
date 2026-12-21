# Tasks

- [ ] 1.1 Mealie client: read plan entries for a window (paged). Verify: contract tests against a real Mealie v3.33 or later (entry types, note and recipe entries), and a fake Mealie for errors and an unreachable server.
- [ ] 1.2 Meal from an entry: day, mealtime, dish, Mealie `id` in OpenTodo, left-out types. Verify: unit tests for every scenario; contract tests against OpenTodo; the meal read back in OpenTodo.
- [ ] 2.1 Refresh on open and by a timer, once at a time, removal rules. Verify: Go tests with a fake clock for the timer, two refreshes at once, "already over" and "Mealie not reachable".
- [ ] 2.2 Rules of Family around imported meals: no edit, tick-off, suggestions. Verify: unit tests; browser tests.
- [ ] 3.1 Mark and text on Meals, Today and the tablet at rest. Verify: browser tests in the demo and against a real OpenTodo and Mealie; axe; looked at on phone and tablet, in light and dark.
- [ ] 3.2 Documents and `CHANGELOG.md`, en and it. Verify: the text read against a real set-up.
