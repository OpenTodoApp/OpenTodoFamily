# Tasks

## 1. Foundation

- [x] 1.1 Create `web/` with Vite, React, TypeScript strict and Tailwind, and `README.md` with the three commands to install, run and test. Verify: `npm ci && npm run build` in `web/` on a clean clone.
- [x] 1.2 formatting, lint (oxlint) and the type check behind `npm run check`. Verify: it passes, and fails on a file with an unused variable.
- [x] 1.3 Colours, type, spacing and bundled Inter as tokens (design D6). Verify: a unit test computes the contrast of every text and person colour pair, light and dark, at 4.5:1 or more.
- [x] 1.4 Message files in Italian and English with the key and word check (design D7), part of `npm run check`. Verify: the check fails on a missing key and on a family role.

## 2. The rules

- [x] 2.1 Household types, `HouseholdStore` and the three sample households (design D1, D2). Verify: unit tests load each sample; the list covers one to twelve people.
- [x] 2.2 `take`, `giveBack`, `tick`, `undo` (design D3, D4). Verify: unit tests for every scenario of the `today` spec that changes data, the double tap and tomorrow's chore included.
- [x] 2.3 Parsing and adding shopping items, aisles and their memory. Verify: unit tests for every scenario of the `shopping` spec except the two about touch.
- [x] 2.4 Holding, passing, accepting, refusing and taking back an area. Verify: unit tests for every scenario of the `areas` spec that changes data.

## 3. The phone

- [x] 3.1 Navigation (Today, Shopping, Home), faces and the demo panel (design D8). Verify: Playwright at 390 px reaches each screen and changes person from the panel.
- [x] 3.2 Today: groups, take, give back, tick, undo, "done means…", the empty day. Verify: Playwright follows the `today` scenarios; screenshots in light and dark, looked at.
- [x] 3.3 Adding a chore. Verify: Playwright adds one with only its title.
- [x] 3.4 Shopping: add at the bottom, aisles, ticking the whole row. Verify: Playwright adds "latte, 6 uova e pane" and double taps a row; screenshots with forty items, looked at.
- [x] 3.5 Home: people, areas, passing an area. Verify: Playwright passes an area as one person and accepts it as another; screenshots with twelve people, looked at.

## 4. The shared tablet

- [x] 4.1 Today as columns, with "who did it?" (design D5). Verify: Playwright at 1180 × 820 ticks a chore that is anyone's as a person, and lets the question close by itself; screenshots in light and dark, looked at. Reading it from two metres on a real tablet is part of 6.1.
- [x] 4.2 Areas on the tablet. Verify: Playwright accepts an area after tapping the right face.

## 5. Ready to be judged

- [x] 5.1 Accessibility on every screen: axe, keyboard, reduced motion, targets of 44 px or more. Verify: Playwright with axe reports no violation, light and dark.
- [x] 5.2 The size limit of design "Dependencies" in `npm run check`. Verify: it passes, and fails with the limit set to 1 KB.
- [x] 5.3 CI for pull requests: `npm run check`, unit tests, build, Playwright, pull request title. Verify: the workflow's commands pass locally; the first run on GitHub waits for the repository to be published.

- [x] 5.4 `npm run build:demo` and a container that serves it with a strict content policy. Verify: Playwright runs against the container with no request to another host and with the network cut; a test finds no sample in the normal build.
- [ ] 5.5 The demo at demo-family.open-todo.app. Verify: it opens on a phone; needs the owner's hosting and DNS.

## 6. The household test

- [ ] 6.1 Put it on a real phone and a real tablet on the home network. Verify: the owner opens both and says the look is right.
- [ ] 6.2 At least one person who has never heard of it gets a phone and two requests, "we are out of milk" and "take something off the list for today", with no other word. Verify: they finish both without help. What they did, not what they said, is written down without their names in `docs/household-test.md`.
- [ ] 6.3 Decide what to change in the screens, and repeat 6.2 if it is much. Verify: the decision and its reason are in `docs/household-test.md`.
