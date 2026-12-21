# Tasks

- [x] 1.1 Mealie client: lists, items of a list, create items in bulk, delete the ones just created. Verify: contract tests against a real Mealie v3.33 or later (a key that can write), and a fake Mealie for refusals and an unreachable server.
- [x] 1.2 Settings: destination and Mealie list, kept with the home's other settings. Verify: unit tests; default Family's list; choice not offered without Mealie.
- [x] 2.1 The action to Mealie: already-there check, bulk add, errors, Undo, one at a time. Verify: Go tests for every scenario of `mealie-shopping`; signed-out and error scenarios of the route; contract tests against a real Mealie.
- [x] 3.1 Settings "Shopping list" and the confirmation text. Verify: browser tests in the demo and against a real OpenTodo and Mealie; axe; looked at on phone and tablet, in light and dark.
- [x] 3.2 Documents and `CHANGELOG.md`, en, it and de, including that Mealie's list is outside OpenTodo. Verify: the text read against a real set-up.
