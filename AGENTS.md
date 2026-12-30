# Working on OpenTodo Family

The home's app in the OpenTodo ecosystem: a Go server with SQLite and a React app inside it, on one workspace of an
OpenTodo server, with thin Android and iOS apps in `mobile/`. AGPL-3.0. It follows OpenTodo
(https://github.com/OpenTodoApp/OpenTodo) in look, security and conventions; when in doubt, do what OpenTodo does, and
read its code rather than guess. Its own look, for people who do not use a task manager, is the exception. The plan is
[PLAN.md](PLAN.md) (in Italian); the human guide is [CONTRIBUTING.md](CONTRIBUTING.md).

## The bar

Simple purpose, simple architecture, simple design, simple implementation. A feature must take work off someone, or it
stays out. No blame: no ranking, no streak to lose, no red overdue. A screen that needs an explanation is redesigned.

## Non-negotiables

1. **Specs before behaviour.** A change starts as an OpenSpec change (`/opsx:propose`, `/opsx:apply`). Constraints are in
   `openspec/config.yaml`; validate with `npx @fission-ai/openspec@1.14.0 validate --all --strict`.
2. **The home's data lives in OpenTodo**, readable there. Family stores only sign-ins, encrypted tokens and settings. It
   has no public API, MCP server or command line of its own: those are OpenTodo's.
3. **Every route needs a sign-in**, except those listed as public in the code with a reason; a test checks them all.
   Tokens never reach the browser.
4. **No telemetry, no third-party requests, no new required variable.**
5. **Any home.** No assumption about who people are to each other: no preset number of adults or children, no gender, no
   kinship.
6. **Keep it small.** A dependency needs an AGPL-compatible licence and no network calls of its own; the pull request
   names it and its size. `npm run size` keeps the app within its budget.

## On every change

- In `web/`: `npm run check`, `npm test`, `npm run e2e`, `npm run stories:check`. What each does: [web/README.md](web/README.md).
- The server: `scripts/check-go.sh`; with `OTF_TEST_OPENTODO` naming an OpenTodo binary (`scripts/get-opentodo.sh`), the
  contract tests run too.
- `deploy/` is written by `node scripts/deploy.mjs` from `deploy/deploy.json`; never edit those files by hand.
- Text people read is in `web/src/i18n/`, in English, Italian and German.
- A change a person sees: look at it at 390 px and on the tablet, light and dark, and attach the shots to the pull request.
- A change to signing in, tokens, routes or what the server contacts updates [SECURITY.md](SECURITY.md) in the same pull request.
- A change to what people do updates the guides in `docs/`.
- Changelog: a line under "Unreleased" in `CHANGELOG.md`, for the people who use or run it.
- The name is "OpenTodo Family", in two words. `OpenTodoFamily` is only the repository, the image and file names.
- Merge `main` into a branch only to resolve a conflict: each push runs every check again, on runners all the
  repositories share. A branch that is only behind merges as it is.
- Pull request titles follow Conventional Commits (`feat(today): take a chore`).
