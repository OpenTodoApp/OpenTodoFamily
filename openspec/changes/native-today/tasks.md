## 1. Web app

- [x] 1.1 `TodaySurface`, the `today` capability and the intents `take` and `chore`. Verify: `shell.test.ts`.
- [x] 1.2 Today sends the view and acts on the intents through its own actions. Verify: `e2e-live/app.spec.ts`
  ("Today is the app's").

## 2. Apps

- [x] 2.1 Android `TodayScreen.kt`. Verify: `TodayScreenTest`, `BridgeTest`; the `Android` job of `mobile.yml`.
- [x] 2.2 iOS `TodayScreen.swift`. Verify: `TodayTests`; the `iOS` job of `mobile.yml`.
- [ ] 2.3 A morning with the owner on real phones. Verify: each scenario once.

## 3. Kitchen tablet

- [x] 3.1 The shared screen takes the same look in the page: the glow, cards that lift, a firmer title (`index.css`).
  Verify: before and after shots at 1194 px, light and dark.
