# Tasks

## 1. Against a real OpenTodo

- [ ] 1.1 A number field "Points" on the chores and a text field "Points since" on People, made and written with a
  person's own token. Verify: a contract test writes and reads both, with the owner's token and a member's.
- [ ] 1.2 A finished day keeps its value and who did it: after the chore's value is changed, after the chore is removed,
  and after OpenTodo's trash is emptied. Verify: a contract test for each of the three.
- [ ] 1.3 The name on a finished day can be rewritten. Verify: a contract test renames a person without an account and
  reads their finished days.

## 2. Server

- [ ] 2.1 The switch, kept with the configuration; the field made when it is first turned on. Verify: Go tests for on,
  off, Undo, sent twice, not allowed, shared screen, helper, signed out and OpenTodo not answering.
- [ ] 2.2 The value in the chore: read, set, changed, kept by Undo and by a change of a ride; anything but 1 to 10 reads
  as none. Verify: Go tests, and each change tried by someone who may not.
- [ ] 2.3 The count, sent with the home only when points are on: week, month and total or since, by the same person the
  app names for a finished chore. Verify: Go tests for every scenario of "Points go to whoever did the chore", for
  Monday, the first of a month, a server in another time zone, a removed chore, a person who left, and a helper's link, which
  gets only its own count.
- [ ] 2.4 Start again, with Undo and a late tick written after it. Verify: Go tests for each scenario, and a test against
  a real OpenTodo with a tick made before and sent after.
- [ ] 2.5 Renaming, and becoming an account, rewrite the finished chores that carry points. Verify: a Go test, failing
  without the change.
- [ ] 2.6 No route was added. Verify: the test that lists every route passes unchanged.

## 3. App

- [ ] 3.1 The switch in Settings and "Points" in the chore form. Verify: browser tests; looked at on phone and tablet,
  light and dark, in English, Italian and German.
- [ ] 3.2 The sheet "Points" and Start again. Verify: browser tests for order, zero, not allowed and Undo; axe; looked at
  at 390 px and on a tablet, light and dark.
- [ ] 3.3 The row in Today, the toast, the line at the end of one's chores on the shared screen, nothing at rest. Verify:
  browser tests, including offline, twice and Undo; looked at on phone and tablet, light and dark.
- [ ] 3.4 No word that compares. Verify: a unit test reads the texts about points in every language and fails on a
  list of words (first, last, most, more than, behind, ahead, winner, and their Italian and German forms).
- [ ] 3.5 The first load stays within its limit, and with points off nothing about them is loaded. Verify:
  `npm run size`; a browser test that the sheet's code is not asked for while points are off.

## 4. Docs

- [ ] 4.1 `docs/in-opentodo.md`: the two fields, how the count is added up, what deleting finished chores does, and a
  Home Assistant sensor that reads the count from OpenTodo. Verify: the sensor is run against a real OpenTodo and shows
  the number that "Points" shows.
- [ ] 4.2 `docs/using.md` and `CHANGELOG.md`. Verify: read by someone who did not write them.

## 5. The decisions

- [ ] 5.1 Once the maintainer has answered the open questions: PLAN.md ("Da decidere", section 6), and the sentences of
  `stars-together`, `the-thinking-counts` and `the-kitchen-tablet-for-everyone` named in the proposal. Verify:
  `openspec validate --all --strict`.

## 6. Proof

- [ ] 6.1 Two homes use it for two weeks, one with children. Nobody says they felt ranked, and nobody asks the app who
  has most. Needs people.
