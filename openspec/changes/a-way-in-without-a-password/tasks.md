# Tasks

- [x] 1.1 `opentodo.Client.Lend` checks an admin token with `GET /api/v1/me`; `SignOut` deletes it. Verify: contract test with a real OpenTodo.
- [x] 1.2 Setup start and the password check take a token. Verify: server test from setup to an invite link, someone else's token, a full token, an unknown token, nothing in the log.
- [x] 2.1 The setup screen and the password field offer "Use a token instead". Verify: `npm run check`.
- [x] 2.2 Live test with an OpenTodo account that signs in only with single sign-on. Verify: OpenTodo main with SSO-only on and a Dex provider; the account, made by single sign-on, has no password, connects the home and makes an invite link with admin tokens from its own session, and both tokens are gone afterwards.
- [x] 2.3 `SECURITY.md`, `docs/install.md`, `docs/using.md`, `CHANGELOG.md`.
