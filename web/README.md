# Web app

```sh
npm ci              # install
npm run dev:demo    # the demo, reloading as you edit
npm run check       # format, types, lint, both builds and their size
npm test            # the household's rules, the store, colours and words
npm run e2e         # the demo in a browser
npm run e2e:live    # the app on a real server and a real OpenTodo
npm run house       # keeps such a home running to look at: http://127.0.0.1:5181
```

- `src/household`: the rules, as plain functions, and the list of everything a person can do (`actions.ts`).
- `src/app`: the screens. They change the household only through `HouseholdStore`.
- `src/live`: a real home: sign-in, setup, and the store that talks to the server.
- `src/demo`: the sample households; left out of a home's build.

The browser tests use the browser at `CHROMIUM_PATH` when set, else Playwright's own (`npx playwright install chromium`).
The last two need `OTF_TEST_OPENTODO`, an OpenTodo binary: `../scripts/get-opentodo.sh <file>` fetches one.
