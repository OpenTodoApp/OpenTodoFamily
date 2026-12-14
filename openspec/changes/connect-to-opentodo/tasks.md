# Tasks

## 1. The server stands up

- [x] 1.1 Go module, settings (design D8), start and clean stop, `/healthz`, `healthcheck`. Verify: `go test ./...`; a missing or wrong setting stops the start with a sentence that names it.
- [x] 1.2 Route policy: every route declares who may call it. Verify: a test fails for a route without a policy, and one calls every route signed out.
- [x] 1.3 Security headers, origin check, size limits, error shape, logs without secrets. Verify: tests for the `server-safety` scenarios of the hostile page and the error; a test greps the captured log for a planted password and token.
- [x] 1.4 Serve the built web app from the binary. Verify: a test fetches the page and an asset with the right cache headers.
- [x] 1.5 `go vet`, `staticcheck`, `gofmt` and `govulncheck` behind one script, also run by CI. Verify: the script passes and fails on a badly formatted file.

## 2. Keys and sign-ins

- [x] 2.1 SQLite store with numbered migrations. Verify: tests open an empty and an existing database.
- [x] 2.2 Encrypted tokens and the key file (design D2). Verify: tests for the stolen database, the lost key, a row moved to another person, and the file's mode.
- [x] 2.3 Sign-in sessions: create, last use, expiry, list, sign out. Verify: tests with a fixed clock, no `time.Now()` in the logic.

## 3. Talking to OpenTodo

- [x] 3.1 A script that starts a throwaway OpenTodo with two members and one outsider, from a pinned image or a given binary. Verify: it starts, seeds and cleans up, twice in a row.
- [x] 3.2 Client: sign in, second factor, make and revoke a token, workspaces, lists, sections, fields, tasks. No redirects, 15-second limit. Verify: unit tests against a fake server, the redirect included.
- [x] 3.3 Contract tests: one for each observation in design "Context". Verify: they pass against the throwaway server, and each fails when its expectation is turned around.

## 4. The household's data

- [x] 4.1 Turn tasks into chores, people, areas and shopping, and back (design D7). Verify: table tests, odd data made by hand in OpenTodo included; a contract test reads what was written.
- [x] 4.2 Ticks (design D4). Verify: contract tests with twenty ticks at once, a lost reply and a chore that repeats after completion; each completes one day.
- [x] 4.3 Taking and giving back one day (design D5). Verify: contract tests finish a taken chore in the app and directly in OpenTodo; the next day is anyone's; the server is restarted in between.
- [x] 4.4 Shopping through OpenTodo's reusable list; areas and handing over. Verify: contract tests for the data scenarios of the `shopping` and `areas` specs.
- [x] 4.5 Polling and live updates (design D6). Verify: a contract test measures both limits of "Other devices follow"; one person never receives another's data; polling stops with the last device.
- [x] 4.6 Speed with 5,000 finished chores. Verify: the time of one poll is printed by the test and written in the design if it changes the approach.

## 5. Getting in

- [x] 5.1 Sign-in routes: password, second factor, token, devices, sign out, limit of attempts. Verify: contract tests for every `sign-in` scenario.
- [x] 5.2 Setup routes: code, workspaces, preview, prepare, resume (design D3). Verify: contract tests for every `household-setup` scenario, with a stop after each step.
- [x] 5.3 Dockerfile and an example Compose file with both servers. Verify: the image builds, runs without root on a read-only file system, and passes its health check; its size is printed.
- [x] 5.4 `docs/install.md` and `SECURITY.md` with a one-page threat model. Verify: the Compose file is started by following the guide word for word.

## 6. Joining the screens

- [x] 6.1 Sign-in and setup screens. Verify: Playwright goes from an empty server to Today at 390 px; screenshots in light and dark, looked at.
- [x] 6.2 A `HouseholdStore` that talks to the server, with changes shown at once and put back when refused. Verify: unit tests of the store (lost reply, refusal, undo, an item without its id yet) and Playwright against the real server, OpenTodo stopped and started in between.
- [x] 6.3 The thread: phone, OpenTodo, tablet. Verify: a Playwright test with three browsers follows the first scenario of `household-data`.
- [ ] 6.4 A push notification on a real iPhone, with the app on the home screen and closed. Verify: it arrives, or `PLAN.md` says what changes.
