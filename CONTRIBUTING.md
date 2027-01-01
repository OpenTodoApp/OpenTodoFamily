# Contributing to OpenTodo Family

Family is in the OpenTodo ecosystem and follows OpenTodo's rules; this page is the short form for this repository.
[AGENTS.md](AGENTS.md) is what AI agents read on every task, and holds the rules in full.

## Start it

```sh
cd web && npm ci && npm run dev:demo
```

That is the demo, with made-up people and no server. `npm run house` keeps a real home running, with a real OpenTodo:
[web/README.md](web/README.md) says what it needs.

## Ground rules

- **Specs first.** A change in what people can do starts as an OpenSpec change under `openspec/changes/<name>/`. A fix that
  keeps behaviour the same does not need one.
- **The home's data stays in OpenTodo**, readable there.
- **Private by default.** No telemetry, no third-party scripts or fonts.
- **Small footprint.** A dependency needs an AGPL-compatible licence and no network calls of its own.

## Workflow

A new idea starts in [Discussions](https://github.com/OpenTodoApp/OpenTodo/discussions/categories/ideas), shared by the OpenTodo apps, where people vote for it. One that is picked
becomes an issue here, and that is the moment to build it. Bugs go straight to the issues.

1. Plan the change, or say in the pull request why it needs no spec.
2. Build it. Add a line under "Unreleased" in [CHANGELOG.md](CHANGELOG.md).
3. Run the checks: in `web/`, `npm run check`, `npm test` and `npm run e2e`; for the server, `scripts/check-go.sh`.
4. Open the pull request with a Conventional Commits title, and with shots at 390 px and on the tablet, in light and dark,
   for anything a person sees.

## Checks in CI

| Check | Runs |
| --- | --- |
| Web | `npm audit` of what ships, prettier, tsc, oxlint, both builds and their size, vitest, the demo in a browser, every story with the WCAG 2.2 AA rules |
| Server | gofmt, `go vet`, staticcheck, govulncheck, `go test` against a real OpenTodo |
| Whole | the app on a real server and a real OpenTodo, and homes made by earlier releases |
| Image | builds the container and the demo, scans both for known vulnerabilities, starts them read-only, tries the templates in `deploy/` |
| Specs | `openspec validate --all --strict` |
| Apps | the Android and iOS apps, when `mobile/` changes |
| Security scans | CodeQL (Go, TypeScript) and gosec, results on the Security tab |

## Releasing

In a pull request: the version in `web/package.json` and its lock file, `node scripts/deploy.mjs`, and the lines under
"Unreleased" in `CHANGELOG.md` moved to a section for the version. Once it is merged, a tag `vX.Y.Z` on main publishes the
image, the Linux binaries with `SHA256SUMS`, and the release (`.github/workflows/release.yml`). The phone apps: [docs/apps.md](docs/apps.md#releasing-the-owner).

## Security and conduct

Vulnerabilities are reported privately: [SECURITY.md](SECURITY.md). Everyone follows the
[code of conduct](CODE_OF_CONDUCT.md).
