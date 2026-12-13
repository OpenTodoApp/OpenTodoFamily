# Web app

```sh
npm ci           # install
npm run dev      # the demo, reloading as you edit
npm run check    # format, types, lint, demo build and its size
npm test         # the household's rules, colours and words
npm run e2e      # the screens in a browser
```

`src/household` holds the rules, as plain functions. `src/app` holds the screens, which change the household only
through `HouseholdStore`. `src/demo` holds the sample households and is left out of a home's build.

`npm run e2e` uses the browser at `CHROMIUM_PATH` when set, else Playwright's own (`npx playwright install chromium`).
With `BASE_URL` it tests a site that is already running.
