# Tasks

## 1. Server

- [x] 1.1 The tick accepts when it was made, within the limits of D3. Verify: tests against a real OpenTodo for a fixed and an "after the last time" repeat, the next morning, a clock in the future and one ten days back.
- [x] 1.2 A tick sent again after the server has forgotten its id. Verify: a test shows one day done, also when somebody else did it first.

## 2. App

- [x] 2.1 Ticks are kept, sent in order and dropped with a chore that is put back (D1, D2). Verify: store tests, each failing without the change.
- [x] 2.2 Undo of a tick that was never sent, and of one without an answer (D4). Verify: store tests for both, and for an undo the server no longer knows.
- [x] 2.3 The line about being out of date speaks of chores too, in Italian and English. Verify: looked at on a phone and a tablet, light and dark.

## 3. Proof

- [x] 3.1 Two devices and a real server: tick offline, close the app, the other device ticks another chore, open again. Verify: both are done once, with the right times.
- [x] 3.2 The first load stays under 120 KB. Verify: the size check in CI.
- [x] 3.3 `docs/using.md`, `docs/troubleshooting.md`, `SECURITY.md` and `CHANGELOG.md` say what is kept and for how long.
- [ ] 3.4 On a real phone in airplane mode. Verify: a person ticks, closes, opens with the network, and it is done.
