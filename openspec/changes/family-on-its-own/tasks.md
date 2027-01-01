# Tasks

Each numbered group is a pull request of its own. Nothing a person sees changes before group 4.

## 1. One interface

- [ ] 1.1 `household` uses an interface instead of `*opentodo.Caller` (D1). Verify: no change in behaviour, all tests and the contract tests pass.
- [ ] 1.2 The contract tests take the place they run on. Verify: they still run against a real OpenTodo in CI.

## 2. The home's own store

- [ ] 2.1 Lists, sections, entries, fields and notes in SQLite, with deletions kept for thirty days (D2, D9). Verify: the contract tests without repeats pass on both places.
- [ ] 2.2 Repeats, records of done days, turns and Undo (D3). Verify: OpenTodo's own cases for repeats pass, and every contract test on both places.
- [ ] 2.3 Who sees what (D6). Verify: a test for every call with a list of someone else's.
- [ ] 2.4 Devices learn of a change at once. Verify: live test with two devices.

## 3. Accounts

- [ ] 3.1 Names, passwords, attempts and changing a password (D5). Verify: Go tests, also that an unknown name takes as long as a known one.
- [ ] 3.2 Links to come in, a forgotten password, the code from the log. Verify: tests for used, old and stopped links, and for someone without an account who becomes one.
- [ ] 3.3 A security review of the diff, and `SECURITY.md` in the same pull request. Verify: its findings are fixed; the test of all routes covers the new ones.

## 4. Setup and screens

- [ ] 4.1 Create the home, My home is on OpenTodo, Sign in, the link's page, Change password (D7), in English, Italian and German. Verify: browser tests; looked at on phone and tablet, light and dark.
- [ ] 4.2 Leave out what needs OpenTodo. Verify: a browser test that no screen of a home of its own names it.
- [ ] 4.3 The Android and iPhone apps sign in to such a home. Verify: tried on both, with the native Today and Shopping.

## 5. Homes of today

- [ ] 5.1 Homes made by 0.1.0 and by the latest release open unchanged (D1). Verify: the live tests in CI that do this today, with the new version.

## 6. Installing and guides

- [ ] 6.1 `compose.alone.yaml` and the words of the templates (D8). Verify: CI starts it from an empty folder and creates a home.
- [ ] 6.2 README, `docs/install.md`, `docs/server.md` with the backup, `docs/privacy.md`, and what a home alone does not have. Verify: a person installs Family following only the guide.
- [ ] 6.3 The rule on where the home's data lives, in `AGENTS.md`, `CONTRIBUTING.md` and `openspec/config.yaml`. Verify: they agree with this change.
