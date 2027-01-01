# Family on its own

## Why

Family keeps everything about a home in a workspace of an OpenTodo server. So a home needs a second server, an OpenTodo
account for each person who signs in, and a Family that can only grow as far as OpenTodo's tasks and notes reach. People who
do not use a task manager get nothing back for that.

The owner decided on 2027-01-01: **a home's data always lives in Family**, as Read keeps its own, and OpenTodo is something
a person connects. Family can then grow in its own direction. This replaces the rule that the home's data lives in OpenTodo.

It takes three changes, each released when it works:

1. **`family-on-its-own`, this one:** a new home needs only Family.
2. **Homes on OpenTodo move over:** Family copies the home in, and what is in OpenTodo stays there.
3. **Connect your OpenTodo:** each person connects their own. Their chores show there, and a tick counts in both places.

## What Changes

- **Create the home with nothing else running.** One container. The first page asks for a name and a password, and the home
  is ready.
- **Family keeps the home's data**: chores, areas, people, roles, lists, meals, recipes, appointments, dates, stars and
  rewards, in the database it already has.
- **Family has accounts of its own**: a name and a password. Someone who manages people lets others in with a link, and gives
  a new link to whoever forgot their password.
- **A home on OpenTodo stays as it is.** Updating moves nothing and asks nothing: same data, same sign-ins. Setup still offers
  "My home is on OpenTodo".
- Words that name OpenTodo leave the screens of a home that does not use it.

Not **BREAKING** for a home that is connected: its data in OpenTodo and the oldest OpenTodo it works with do not change.

Advances a new stage of `PLAN.md`, "Family da sola".

## Out of scope

- Moving a connected home into Family, and connecting a person's OpenTodo to a home kept here: changes 2 and 3. Until
  change 2 a home stays where it was made.
- Calendars read from an address. A home of its own has its own appointments, and does not offer the others yet.
- An API, MCP server or command line. A home kept here cannot be reached by OpenTodo's; whether Family needs its own is
  asked in the public discussion first.
- Passkeys, single sign-on, a second factor and email.
- New features that OpenTodo's shapes did not allow.

## Capabilities

### New Capabilities

- `home-on-its-own`: creating a home without OpenTodo, and what Family then keeps and does itself.

### Modified Capabilities

- `sign-in`: accounts that are Family's own, links to come in, and a forgotten password.
- `server-safety`: what is at stake now that the server holds the home.

## Impact

`internal/household` (through one interface), a new package for the home's store, `internal/store`, sign-in and setup routes
and screens, `compose` files and `deploy/`, `SECURITY.md`, `docs/`, `AGENTS.md` and `openspec/config.yaml`. One new
dependency, `golang.org/x/crypto`, for Argon2id.
