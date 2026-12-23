## 1. Drawings

- [x] 1.1 `scripts/drawings.mjs` and `mobile/shared/drawings/drawings.json`; `--check` in `mobile.yml`. Verify: each
  drawing drawn back from the file matches the SVG within anti-aliasing.

## 2. Web app

- [x] 2.1 The view's `me`, `scene`, `calm`, `mine`, faces with `drawing` and `mood`, full colours in `places`. Verify:
  `e2e-live/app.spec.ts` ("Today is the app's").

- [x] 2.2 The demo passes the app's bar and surface, and "Open another home" in its settings. Verify:
  `e2e/app.spec.ts`.

## 3. Apps

- [x] 3.1 Android `Drawings.kt`, `TodayScreen.kt`, faces in Shopping. Verify: `TodayScreenTest`, `TabBarTest`; the
  `Android` job of `mobile.yml`.
- [x] 3.2 iOS `Drawings.swift`, `TodayScreen.swift`, faces in Shopping. Verify: `TodayTests`, `PlacesTests`; the `iOS`
  job of `mobile.yml`.
- [x] 3.3 "Try the demo" on the first screen of both apps; the stores' review notes say so.
- [ ] 3.4 Screenshots of both apps at a phone's size, light and dark. Verify: the `screenshots` job of `mobile.yml`.
- [ ] 3.5 A morning with the owner on real phones. Verify: each scenario once.
