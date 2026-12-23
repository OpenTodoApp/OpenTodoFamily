# App shells: OpenTodo Family on the App Store and Google Play

## Why

Step 1 of `native-apps`. A home wants an app it finds in the store, a kitchen tablet that stays on without a browser's
permission, and notifications on an iPhone without first adding a page to the Home Screen. The web app already does
everything else, so the first app is a frame around it.

## What Changes

- `mobile/android` (Kotlin, AndroidX only, no third-party code) and `mobile/ios` (Swift and SwiftUI, no third-party code):
  each opens the home's own Family server in a web view. The web app is never bundled; a new version of Family reaches the
  apps without a store release.
- **First start:** the home's address, checked to answer as Family before it is kept, and "I don't have it yet", a link
  to the install guide. Settings → "Add a phone" shows the address as a QR code; the iPhone and iPad app scan it
  (VisionKit), any camera opens it in the browser. Android has no system scanner without Google's services, so there the
  address is typed or pasted, whole links included.
- **The bridge, version 1** (`window.familyShell`), small and versioned: `painted`, `keepScreenOn`, `allowNotifications`,
  `scheduleDaily`, `notify`, `clearNotifications`, `backgroundDone`, `changeServer`. Without it the web app behaves as in a
  browser.
- **Notifications without a third party.** The server keeps a device's notices in an inbox instead of sending them through
  a push service; the app reads it in the background (Android about every 30 minutes, iOS when iOS allows) by running the
  web app hidden. The daily one is scheduled by the app on the device at the chosen hour, so it is on time, and only for a
  day with chores of that person; it is taken back once they are done.
- **The home's tablet:** the screen stays on while the web app holds a screen lock, the same rule as in the browser.
- Builds of both apps in CI on every change to `mobile/`; a signed build and the store upload on a release tag once the
  owner has added the keys.
- Store listings in Italian and English, icons from `brand/`.

Not **BREAKING**: no change to how data is laid out in OpenTodo, no new minimum OpenTodo version, no new environment
variable.

Advances stage 0.4 of `PLAN.md` ("si installa ovunque") on phones and tablets.

## Out of scope

- Native screens (steps 3 to 7 of `native-apps`), widgets, the share sheet.
- Opening without a network on iOS: WebKit offers the service worker only to app-bound domains, which a store app cannot
  list for every home. The Android app opens from the service worker as the browser does.
- UnifiedPush and Apple's push service (design D2).

## Capabilities

### New Capabilities

- `app-shells`: the apps as a frame, the bridge and notifications through the inbox.

### Modified Capabilities

None: `notifications` gains an inbox as one more kind of device.

## Impact

- `internal/push`, `internal/store`, `internal/server/notify.go`: inbox targets and `GET /api/notifications/inbox`.
- `web/src/live/shell.ts`, `notifications.ts`, `Live.tsx`, `Settings.tsx`.
- `mobile/`, `.github/workflows/mobile.yml`, `docs/apps.md`.
