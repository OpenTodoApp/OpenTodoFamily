# Tasks

## 1. Server

- [x] 1.1 `personId` on things of Shopping and other lists, and `claimItem` with `was`. Verify: contract tests with a real OpenTodo:
  claiming, giving to another, `taken`, someone who does not see the list, a helper, the shared screen.
- [x] 1.2 What is added again is nobody's, and Undo gives it back. Verify: contract tests, on Shopping and on another list.

## 2. Web

- [x] 2.1 The same rules in the demo and before the server answers. Verify: unit tests.
- [x] 2.2 Faces on tiles and rows, and who gets it in their sheets. Verify: `web/e2e/i-get-it.spec.ts` with axe; looked at at 390 px
  and on the tablet, light and dark.
- [x] 2.3 Two people at once: the second is told who has it. Verify: `web/e2e-live`.

## 3. Apps

- [x] 3.1 The view's `face` and the intent `claim`. Verify: `shell.test.ts`.
- [ ] 3.2 Android and iOS: the face on the tile, holding it, and the action for screen readers. Verify: `ShoppingScreenTest`,
  `FamilyTests`; the jobs of `mobile.yml`.

## 4. Words

- [x] 4.1 English, Italian and German, `docs/using.md`, `CHANGELOG.md`, `SECURITY.md` if anything there changes.
