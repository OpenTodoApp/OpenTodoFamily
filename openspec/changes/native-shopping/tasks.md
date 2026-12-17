# Tasks

## 1. Web app

- [x] 1.1 `surface.ts`, Shopping sends the view and does the intents; `intentOf` in `shell.ts`. Verify:
  `e2e-live/app.spec.ts` ("Shopping is the app's"); `shell.test.ts`.

## 2. Apps

- [x] 2.1 Android `ShoppingScreen.kt`. Verify: `ShoppingScreenTest`; the `Android` job of `mobile.yml`.
- [x] 2.2 iOS `ShoppingScreen.swift`. Verify: `ShoppingTests`; the `iOS` job of `mobile.yml`.
- [ ] 2.3 A real shop trip with one hand and no network, with the owner. Verify: each scenario once.

## 3. Family's character

- [x] 3.1 The page sends the home's name, its faces and each ready-made aisle's key and hue; the bar's message sends the
  hues. Verify: `tsc`; `e2e-live/app.spec.ts`.
- [x] 3.2 Android and iOS draw them in OpenTodo's shape (glow, cards with counts, toast) with an icons-only bar. Verify:
  `ShoppingScreenTest`, `TabBarTest`, `ShoppingTests`, `PlacesTests`; the `Android` and `iOS` jobs of `mobile.yml`.
