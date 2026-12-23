# Native apps: OpenTodo Family for iPhone, iPad and Android

## Why

Family is a web app, and in a home that shows. The kitchen tablet goes dark when the browser lets it, and nobody can lock
it to the app. On an iPhone a notification arrives only if the app was added to the Home Screen first, and a partner or a
grandparent looks for "OpenTodo Family" in the App Store, not for an address. The shopping list is used with one hand, in a
shop, often without a network: that is where a web view feels least like a phone.

OpenTodo answered the same questions with "one engine, native surfaces" (OpenTodo change `native-surfaces`): the web app
stays the only brain, the screens used every day are drawn natively, everything else is the web app inside a native frame.
Family follows the same plan, and reuses what OpenTodo already built: the shells, the bridge version 2 contract and the
store pipelines.

## What Changes

- **Two servers, two repositories, one install.** Decided on 2026-12-17: Family keeps its own server and repository, so
  its releases do not wait on OpenTodo's CI. "Install Family" starts OpenTodo and Family together (the `compose.yaml` of
  today, and the Umbrel and PikaPods templates); a home that already has OpenTodo starts only Family beside it. The apps'
  first start asks "Do you already have OpenTodo Family?": yes, scan the tablet's code or type the address; no, a link to
  the install guide, which starts both. The app's settings offer "Use OpenTodo too": the address of the home's OpenTodo,
  with a link and a QR code, where the same account signs in.
- **A new capability, `native-apps`.** An app for iPhone, iPad and Android phones and tablets. The web app stays the engine:
  it computes what a screen shows and applies every change. A native screen draws a view the web app computed and sends
  intents; it never calls the server and never holds a token. Every native screen has a web equivalent.
- **The steps, in order:**
  1. `app-shells`: the frame on both platforms. The web app hosted from the home's own server, a first start that scans
     the QR code on the tablet, the shared tablet (screen on during the chosen hours, dim at night, a hint to lock the
     device to the app), notifications, sharing text and links into a list, and builds to TestFlight and Play from CI.
  2. `app-bridge`: bridge version 2 in the web app (views and intents), on OpenTodo's contract.
  3. `native-bar`: the tab bar on the phone and the rail on the tablet, with the add button.
  4. `native-shopping`: lists and shopping.
  5. `native-today`: Today on the phone.
  6. `native-shared-today`: Today on the shared tablet, one at a time, and the tablet at rest.
  7. `native-meals`: the week of meals.
- **How a screen is chosen.** Before a native screen is built, its design is chosen by the owner from two or three
  clickable prototypes, then recorded in Family's Storybook under "Native", then built for web and native together.

Not **BREAKING**: no change to how data is laid out in OpenTodo, no new minimum OpenTodo version, no new environment
variable. The server gains only what notifications need (step 1).

Advances stage 0.4 of `PLAN.md` ("si installa ovunque") on phones and tablets.

## Out of scope

- A second engine: chores, lists, meals, turns, stars and translations stay in the web app.
- Native recipes, cleaning, dates, people, roles and settings: they stay web inside the app.
- Widgets, reading aloud, Siri and watches: after the steps above, each by its own change.
- A push relay run by the project: notifications use what each platform offers without one (design D4).
- Removing the web screens: browsers and the installed web app keep them.

## Capabilities

### New Capabilities

- `native-apps`: what the apps are and the guarantees every native screen keeps.

### Modified Capabilities

None in this change. The steps modify `notifications` and `at-rest`.

## Impact

- Planning only in this change: `openspec/changes/native-apps/`, `PLAN.md`.
- The steps add `mobile/android` (Kotlin, Jetpack Compose, AndroidX only), `mobile/ios` (Swift, SwiftUI, no third-party
  code), `mobile/contract`, `web/src/shell/`, and store workflows in `.github/workflows/`.
- The owner registers the app identifiers, creates the App Store Connect and Play Console apps and adds the signing keys
  as repository secrets.
