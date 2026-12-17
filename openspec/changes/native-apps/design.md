# Design

## Context

Family is a Go server with SQLite and a React web app inside it, installed by each home beside its OpenTodo. Its data
lives in one OpenTodo workspace. OpenTodo already ships native apps built as "one engine, native surfaces"
(`OpenTodoApp/OpenTodo`, `mobile/README.md`): Kotlin and Swift shells around the web app, a versioned bridge, and native
screens behind a device switch.

## Goals / Non-Goals

**Goals:** one app per platform that a person finds in the store, opens in two minutes, and that feels made for the phone
and for the kitchen tablet; no task logic written three times.

**Non-Goals:** an app that works without a Family server; a project-run cloud service.

## Decisions

### D1. The web app is the engine

The rule of OpenTodo holds: no chore, list, meal or turn semantics in Swift or Kotlin. A native screen receives a view (rows,
words already translated, which actions each row allows) and sends intents (`take`, `done`, `notToday`, `add`, `tick`). The
web app applies them through the same code as its own screens, so offline, double taps and Undo behave exactly as on the
web. Where data lives in OpenTodo does not change.

### D2. Built from OpenTodo's shells

Family now shares OpenTodo's server and release calendar, so the apps can be a second app target of OpenTodo's
`mobile/android` and `mobile/ios` instead of a copy, without what Family does not need (biometric unlock, Focus, urgent
alarms). Where the code lives is decided in `app-shells`. Bridge version 2 uses OpenTodo's schema format and
generator, with Family's own views.

### D3. Which screens are native

The screens touched every day: the bar, shopping and lists, Today, the shared tablet's Today and its rest, the week of
meals. A screen becomes native only when the owner has chosen its design (D6) and people who use the app say the web one
is in the way.

### D4. Notifications without a relay

With OpenTodo as the server, the apps use OpenTodo's providers:

- **Android:** UnifiedPush, as OpenTodo's app does.
- **iPhone and iPad:** OpenTodo's iPhone relay (`ios-push-relay`, content-free wake-ups) where the owner turned it on;
  otherwise the daily one as a local notification and the others through background refresh, up to an hour late.

### D5. The shared tablet

"This is the home's tablet" is a choice in the app, kept on the device. It keeps the screen on during the chosen hours
(`isIdleTimerDisabled`, `FLAG_KEEP_SCREEN_ON`), lowers the brightness at night, and offers once the system's own way to
lock the device to one app (Guided Access, app pinning). The app never asks for device-owner rights.

### D6. Design before code

For each native screen: two or three clickable prototypes at 390 px and on the tablet, light and dark; the owner picks one;
the choice goes into Family's Storybook under "Native", with the decision written in `docs/`; then web and native are built
from it.

### D7. Identifiers and stores

- iOS: `app.open-todo.family`, Android: `app.opentodo.family`, display name "OpenTodoFamily".
- TestFlight and Play internal testing from CI on a release tag, as OpenTodo. F-Droid later, if asked.

## Risks / Trade-offs

- **Two apps to keep in step with the web app.** The engine rule keeps them small; CI screenshots of every native screen
  catch drift.
- **iPhone notifications are slow.** Background refresh may run rarely on a phone that is seldom used. The daily one is
  always on time; the two others may wait.
- **No Mac in the project.** iOS builds and screenshots come from CI, devices through TestFlight.

## Open Questions

- Fire tablets (no Play): a side-loaded APK from the releases page?
