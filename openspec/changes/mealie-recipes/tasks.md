# Tasks

- [x] 1.1 Mealie client: check, list recipes (paged), read one recipe. Verify: contract tests against a real Mealie v3.33 or later (shapes of `recipeIngredient`, `recipeInstructions`, `image`), and a fake Mealie for errors, redirects and a refused key.
- [x] 1.2 Connection settings: address and key, stored encrypted, never sent back. Verify: Go tests for storage and for the key not being in any response; signed-out and error scenarios of every new route.
- [x] 2.1 Import on the server: recipe to note, steps and ingredients, skipped names, link to Mealie as the note's last line, interruption. Verify: contract tests against OpenTodo for every scenario of `mealie-recipes`; notes read back in OpenTodo.
- [x] 2.2 Undo of one import. Verify: unit and contract tests; the home's own recipes untouched.
- [x] 3.1 Settings "Mealie": fields, Check, Import, summary, Undo. Verify: browser tests in the demo and against a real OpenTodo and Mealie; axe; looked at on phone and tablet, in light and dark; absent on the shared tablet.
- [x] 3.2 Documents: `docs/` page for Mealie (which key to make, why a user of its own), `CHANGELOG.md`, translations en, it and de. Verify: the text read against a real set-up.
