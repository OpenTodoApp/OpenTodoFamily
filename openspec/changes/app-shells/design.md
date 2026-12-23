# Design

## Context

`native-apps` D1 (the web app is the engine) and D2 (copied from OpenTodo's shells) hold. OpenTodo's shells are 64,000
lines because they carry widgets, native surfaces and alarms; Family's first app needs none of that, so the shells are
written small, with OpenTodo's rules and its tested patterns (setup check, origin lock, launch hold, hidden run).

## Decisions

### D1. A web view on the home's origin

Android: `WebView` with DOM storage, service worker and a file chooser (people's photos); iOS: `WKWebView` on the default
data store. Navigation stays on the configured origin; any other `http(s)`, `mailto:` or `tel:` opens in the system. A
certificate that the system does not trust is refused, never bypassed. `http` only for a local address
(`localhost`, `.local`, private IPv4), said on screen. The launch screen stays until the web app calls `painted()`, at
most five seconds. If the server does not answer, a screen says so with Try again.

### D2. Notifications through an inbox (replaces `native-apps` D4)

UnifiedPush would make every grandparent install a second app (ntfy) and let the server call any address on the
internet; Apple's push needs a key per app that cannot be given to every home. So an app registers a target
`inbox:<random id>` with the same `PUT /api/notifications`. The server never sends to it: `tell` appends the notice to the
device's inbox (at most 20, a week at most), and `GET /api/notifications/inbox` returns and empties it. Nothing leaves the
home's server.

The app reads it by running the web app hidden at `/?shell-run=1` (Android: WorkManager, every 30 minutes with a network;
iOS: `BGAppRefreshTask`). The web app reads the inbox, passes the notices to `notify` and calls `backgroundDone()`; the
app gives up after 25 seconds. The notices are the server's own words, which name nobody.

The daily one would be late that way, so the server skips `daily` for an inbox and the web app hands the app
`scheduleDaily({hour, title, days})`: today and tomorrow, each only when the person has a chore open then (the server's
`HasChores` rule, in TypeScript). The app replaces what it had scheduled. When the last chore of today is done, today
leaves the list and its notification is taken back.

### D3. Screen on

The web app's two screen locks (`useScreenOn`, `useStaysOn`) use `navigator.wakeLock`, which web views do not offer. The
web app installs a small stand-in for it when the app lists `screen`: `keepScreenOn(true)` while at least one lock is held.
Android: `FLAG_KEEP_SCREEN_ON`; iOS: `isIdleTimerDisabled`. Same hours, same setting, nothing new to learn.

### D4. Where data lives

Nothing new in OpenTodo. Family's database gains the inbox rows of a device (kind and time only), deleted when read, when
the device turns notifications off or signs out. The apps keep the address, the scheduled daily notification and nothing
else; the web view keeps what the browser kept.

### D5. Builds

No Mac and no Android SDK in the project's own machines: CI builds both. `mobile.yml` builds and tests on every change to
`mobile/` (Android: debug APK, unit tests, lint; iOS: XcodeGen, simulator build, tests). On a `v*` tag it builds signed
ones when the secrets are there, uploads to TestFlight and to Play internal testing, and attaches the APK to the release.
The Xcode project is generated from `project.yml` in CI and not committed.

### D6. Identifiers

As `native-apps` D7: iOS `app.open-todo.family`, Android `app.opentodo.family` (debug `.debug`), name "OpenTodo Family",
shown as "Family" under the icon.

### D7. The bar on a phone is OpenTodo's

On a phone the app draws the places as OpenTodo's apps draw theirs (`OpenTodo/Frame/TabBar.swift`, its Android frame): a
floating capsule 12 points in from the sides and 8 above the system's bar, the open place in the home's colour on a raised
pill, and on Today the round + (64 points) beside it. The owner asked for the apps to look like OpenTodo's; this replaces
prototype B (the system's tab bar) of the canvas "App Family: barra e schermate native". Icons are SF Symbols on iOS and
the web app's Lucide icons on Android, icons only as in OpenTodo, each read out by its name; the open one is in the
page's `link` colour. The page draws no bar: it lists
`bar` in the capabilities, and the page sends `places(json)` with the places, their labels in its language, the open one,
the name of + where there is one, its colours as `#rrggbb` and each of its hues as a ground and an ink (for faces and
pictures on the app's screens), again whenever any of them changes and with no places
when it leaves the home. A tap sets `location.hash` to `#/<id>`, only for an id the page sent, only on the home's origin;
+ is the intent `newChore`. The bar steps aside for the keyboard and follows the page's look, also when it differs from
the system's. Tablets keep the page's floating rail with + below it: no `bar` there, nothing changes.

## Risks / Trade-offs

- **Late notices.** iOS decides when a background run happens; "someone asks you" may wait an hour or more on a phone that
  is rarely used. The daily one is on time. The settings say so.
- **A web view is not a browser.** Pages behave as in the installed web app; whatever differs is a bug of the shell.
