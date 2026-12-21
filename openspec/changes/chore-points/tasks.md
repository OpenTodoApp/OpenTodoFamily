# Tasks

## 1. Against a real OpenTodo

- [x] 1.1 A number field "Stars" on the chores, made and written with a person's own token. Verify: `TestStars` makes it
  by turning stars on and writes values through the chore form's path, against OpenTodo 1.21.1, the oldest Family supports.
- [x] 1.2 A finished day keeps its value and who did it after the chore's value is changed and after the chore is
  removed. Verify: `TestStars`.
- [x] 1.3 The name on a finished day can be rewritten. Verify: `TestStars` renames Bo, who has no account, and Bo keeps
  the stars.

## 2. Server

- [x] 2.1 The switch, kept with the configuration; the field made when it is first turned on. Verify: `TestStars` for
  off at first, on, twice, Undo, off and on again, and the shared screen; the server's action list refuses it for a helper
  as for every action not in `helperDoes`.
- [x] 2.2 The value in the chore: read, set, changed, kept by a change that does not say, refused out of range; anything
  but 1 to 10 written in OpenTodo reads as none, which is worth 1. Verify: `TestStarsIn`, `TestStars`.
- [x] 2.3 The count, sent with the home only when stars are on: week, month and in all, by the same person the app names
  for a finished chore. Verify: `TestStarsWeekAndMonth` (Monday, the first of the month, a skipped day, someone not of
  the home) and `TestStars` (own tick, for someone else, nobody, ticked in OpenTodo, twice, Undo, removed chore, new name,
  helper's link with its own count only, shared screen).
- [x] 2.4 Renaming rewrites the finished chores that carry stars. Verify: `TestStars`.
- [x] 2.5 No route was added. Verify: the server's route tests pass unchanged.

## 3. App

- [x] 3.1 The switch in Settings and "Stars" in the chore form. Verify: `e2e/stars.spec.ts`; looked at on phone and
  tablet, light and dark, in English and Italian.
- [x] 3.2 The sheet "Stars". Verify: `e2e/stars.spec.ts` with axe; looked at at 390 px and on a tablet, light and dark.
- [x] 3.3 The row in Today, the toast, the line on the shared screen, the end of one's chores, the native apps' card of
  the day, nothing at rest. Verify: `e2e/stars.spec.ts` and `src/household/stars.test.ts` (at once, twice, Undo, one for
  none, nobody).
- [x] 3.4 No word that compares. Verify: `src/household/stars.test.ts` reads the words about stars in every language and
  fails on a list of words (first, last, most, more than, behind, ahead, winner, best, rank, and their Italian and German
  forms).
- [x] 3.5 The first load stays within its limit, and with stars off their code is not loaded. Verify: `npm run size`
  (122.7 of 123 KB first; all raised from 194 to 196 KB).

## 4. Docs

- [x] 4.1 `docs/in-opentodo.md`: the field, how the count is added up, what deleting finished chores does. Verify: read
  against `internal/household/stars.go`.
- [x] 4.2 `docs/using.md` and `CHANGELOG.md`. Verify: read by someone who did not write them.

## 5. The decisions

- [x] 5.1 PLAN.md (section 4, "Da decidere", "Mai", section 6), and the sentences of `stars-together`,
  `the-thinking-counts` and `the-kitchen-tablet-for-everyone`. Verify: `openspec validate --all --strict`.

## 6. Proof

- [ ] 6.1 Two homes use it for two weeks, one with children. Nobody says they felt ranked, and nobody asks the app who
  has most. Needs people.
