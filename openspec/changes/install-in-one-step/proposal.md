# Install in one step

## Why

Installing Family today takes a `.env` with three lines (two addresses and a setup token), a code that only the server's
log shows, an OpenTodo account and a workspace made by hand in OpenTodo, and then OpenTodo's address typed again in
Family. Each step is reasonable; together they lose the people Family is for. The owner asked on 2026-12-17 to solve this
before the apps: one command or one click, no variables, and the same for a home that already runs OpenTodo.

## What Changes

- **The bundle starts with no settings.** `docker compose up -d` on the Compose file of a release, with no `.env`. The
  same holds for the templates in `deploy/with-opentodo/` (CasaOS, Runtipi, Synology, Dokploy) and for PikaPods. Umbrel's
  proxy shows one port per app, so there Family stays a template on its own.
  - Family makes OpenTodo's setup token itself at first start and hands it over in a volume the two share (OpenTodo reads it
    with `OPENTODO_SETUP_TOKEN_FILE`, OpenTodo change `companion-setup`).
  - Family reaches OpenTodo inside the bundle (`OTF_OPENTODO_URL=http://opentodo:8080`), so nobody types its address.
  - Neither address has to be set: Family learns its own where the home is set up (`install-anywhere`), and OpenTodo is
    reached on the same host at its port.
- **One guided setup, in Family.** In the bundle, while OpenTodo has no account, Family's first page asks for a name, an
  email and a password. Family creates that OpenTodo account with the token, makes the home's workspace and its lists, and
  signs the person in. OpenTodo is never opened during setup.
- **No code from the log on the home network.** As OpenTodo does, a first setup from a private address (the home network)
  needs no code; from a public address it still needs the code in the log or `OTF_SETUP_CODE`.
- **"I already have OpenTodo."** Family started alone asks for OpenTodo: scan the code OpenTodo shows in Settings → Connect
  an app (OpenTodo change `companion-setup`), or type the address; then sign in and pick the workspace, as today.
- **"Use OpenTodo too."** Family's settings show the home's OpenTodo address, a link and a code to scan, for whoever wants
  all of OpenTodo with the same account.
- The install guide shrinks to the command, the address to open and the https page.

Not **BREAKING**: no change to how data is laid out in OpenTodo. The bundle needs an OpenTodo that reads
`OPENTODO_SETUP_TOKEN_FILE`; a Family started beside an older OpenTodo works as today.

Advances stage 0.4 of `PLAN.md` ("si installa ovunque": the setup code and the address).

## Out of scope

- Https without a domain: phones still need https for the web app's install, notifications and offline use; the native
  apps (`native-apps`) do not.
- Moving homes that are already connected: nothing changes for them.
- Accounts without an email.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `install`: what a home needs to type to start (nothing in the bundle), and how the first person proves they run it.

## Impact

`compose.yaml`, `deploy/` templates, the setup routes and screens, the settings screen, `docs/install.md`. No new
dependency. Needs OpenTodo with `companion-setup` for the bundle and for the code to scan.
