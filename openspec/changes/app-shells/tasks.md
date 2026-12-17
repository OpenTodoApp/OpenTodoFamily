# Tasks

## 1. Server

- [x] 1.1 Inbox targets: `inbox:` endpoints are kept, never sent; `GET /api/notifications/inbox` returns and empties them;
  `daily` skipped for an inbox. Verify: `go test ./internal/...` (signed out, shared tablet, read twice, browser device).

## 2. Web app

- [x] 2.1 `shell.ts`: the bridge, `painted`, the wake lock stand-in, background runs. Verify: `npm test` (`shell.test.ts`).
- [x] 2.2 Notifications through the app: on, off, inbox read, daily handed over. Verify: `npm test`; `npm run check`.

## 3. Apps

- [x] 3.1 Android: setup, web view, launch hold, offline screen, notifications, background run, screen on. Verify: the
  `Android` job of `mobile.yml` (build, unit tests, lint).
- [x] 3.2 iOS: the same. Verify: the `iOS` job of `mobile.yml` (simulator build and tests).
- [x] 3.3 Store listings, icons, privacy texts in Italian and English. Verify: files under `mobile/*/store`.
- [ ] 3.4 On a real iPhone, iPad, Android phone and tablet, with the owner. Verify: each scenario of `app-shells` once.
- [x] 3.5 The bar on a phone (D7): `places` in the bridge, the page's bar and + moved, the apps' bars. Verify:
  `e2e-live/app.spec.ts`; `TabBarTest`; `PlacesTests`.

## 4. Release

- [ ] 4.1 The owner's part (`native-apps` 1.2). Verify: a tag gives a TestFlight build and a Play internal build.
