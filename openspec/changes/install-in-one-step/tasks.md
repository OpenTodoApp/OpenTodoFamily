# Tasks

## 1. OpenTodo

- [ ] 1.1 OpenTodo `companion-setup` released (setup token from a file, the code to connect an app). Verify: its tasks; the
  release notes name it.

## 2. Server

- [x] 2.1 Make and hand over the setup token (D1). Verify: Go tests for a first start, a restart, an existing file and the file
  removed once OpenTodo has an owner.
- [x] 2.2 No code from private addresses (D2). Verify: tests for loopback, private, public and a forwarded header that lies.
- [x] 2.3 Create the home (D3). Verify: live test against a fresh OpenTodo: one account, one workspace, a double tap, OpenTodo away.

## 3. App

- [x] 3.1 Setup screen "Create the home" and the scan of OpenTodo's code (companion-setup 2.1). Verify: browser test; looked at on phone and tablet, light and dark.
- [x] 3.2 "Use OpenTodo too" in Settings. Verify: browser test; absent on the shared screen.

## 4. Bundle and guide

- [x] 4.1 `compose.yaml` and the bundles in `deploy/with-opentodo/`, with no variables. Verify: CI starts `compose.yaml` from an empty folder and creates the home (`scripts/try-compose.sh`), and starts each bundle (`scripts/try-deploy.sh`).
- [ ] 4.2 `docs/install.md` and the README. Verify: a person who has not installed Family before follows it, with the owner.
