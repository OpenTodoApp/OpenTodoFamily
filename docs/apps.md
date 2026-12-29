# The apps

OpenTodo Family for Android phones and tablets, iPhone and iPad. Each app opens your home's own server: what you see is the
same app as in the browser, with what only an app can do.

- **First start:** on an iPhone or iPad, tap **Scan the code** and point it at Settings → The home → Add a phone on any device that
  is already in (the kitchen tablet, a partner's phone). Or type your home's address, as in the browser (for example
  `family.example.com`); a whole link works too. The app checks that it is OpenTodo Family before it keeps it. Plain
  `http` works only for an address on your home's network. A phone's camera opens the same code in the browser.
- **On a phone:** the places are in a floating bar at the bottom, as in OpenTodo's app, with + to add anything beside it on Today. On a
  tablet they stay in the rail on the left, as in the browser.
- **Today and Shopping on a phone** are drawn by the app, in the home's colours with its name and faces at the top. Today
  has the day's chores with their pictures; the card of the day opens the page's Today, with the week, requests and
  dates. Shopping has big rows for one hand, a picture for each ready-made aisle and the field at the bottom; **Aisles**
  opens the page's own Shopping, to make and change aisles, or to say that someone else gets a thing; holding a thing makes it
  yours, or no longer. Both have Undo for the last tap.
- **Notifications:** Settings → Notifications, on each phone. The daily one is kept on the phone and arrives on time; the
  other two arrive when the app looks at your server: about every half hour on Android, when iOS allows on an iPhone.
  Nothing goes through Google's or Apple's push services, or anyone else's.
- **The kitchen tablet:** Settings → This device is for → The whole home. The screen stays on from 6 to 22. To keep the
  tablet in the app, use the system's own lock: Guided Access on an iPad (Settings → Accessibility), App pinning on
  Android (Settings → Security).
- **Another home:** Settings → Open another home. Everything of the first home leaves the device.

## Where they come from

| | Store | Without a store |
| --- | --- | --- |
| Android | Google Play, not yet | build it with Gradle, below |
| iPhone, iPad | App Store, not yet | build it with Xcode, below |

## Building them

The code is in `mobile/`: `mobile/android` (Kotlin, AndroidX only) and `mobile/ios` (Swift and SwiftUI, no third-party
code). CI builds and tests both on every change (`.github/workflows/mobile.yml`).

```sh
# Android: JDK 21 and the Android SDK (platform 36, build tools 36.0.0)
cd mobile/android && ./gradlew :app:testDebugUnitTest :app:assembleDebug
adb install app/build/outputs/apk/debug/app-debug.apk   # "Family", beside the store app

# iOS: a Mac with Xcode 16 and XcodeGen (brew install xcodegen)
cd mobile/ios && xcodegen generate && open Family.xcodeproj   # pick your team, then Run
```

## Releasing (the owner)

A tag `v*` builds signed apps and sends them to testers, once these repository secrets exist (Settings → Secrets and
variables → Actions). Without them the tag still builds and tests, and the workflow says what is missing.

| Secret | What |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | the upload key, `base64 -w0 release.jks` |
| `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` | its passwords and alias |
| `PLAY_SERVICE_ACCOUNT_JSON` | a Play Console service account with release rights on `app.opentodo.family` |
| `APP_STORE_CONNECT_KEY_P8_BASE64`, `APP_STORE_CONNECT_KEY_ID`, `APP_STORE_CONNECT_ISSUER_ID` | an App Store Connect API key (App Manager); the `.p8` as Apple gives it or in base64 |
| `APPLE_TEAM_ID` | the team that owns `app.open-todo.family` |

The signed `.aab` and `.apk` are attached to the GitHub release. Secrets added after a tag: run the Apps workflow by hand
(Actions → Apps → Run workflow) with the release, such as `v0.8.0`, to sign and send that release.

Once, by hand: register the identifiers (`app.open-todo.family` at Apple, `app.opentodo.family` at Google), create the two
apps in App Store Connect and Play Console, upload the first Android bundle by hand (Play needs one before the API can
upload), and fill in the listings from `mobile/android/store` and `mobile/ios/store`, the data-safety form
(`data-safety.md`). Reviewers need no account: **Try the demo** on the first screen opens the demo home. The privacy
policy is [privacy.md](privacy.md); the answers for each console are in `mobile/android/store/play-review.md` and
`mobile/ios/store/review.md`, and the screenshots come from the Apps workflow (artifacts `android-screenshots` and
`ios-screenshots`).
