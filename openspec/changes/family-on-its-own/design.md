# Design

## Context

`internal/opentodo` is the only code that knows OpenTodo's API, with about forty calls. `internal/household` turns tasks,
sections, fields and notes into a home and back, and calls it through `*opentodo.Caller`. `internal/server` calls it for
sign-in, setup and connections. The contract tests run against a real OpenTodo.

## Decisions

### D1. One interface, two places

`household` takes an interface with the calls it uses on lists, tasks, sections, fields and notes. `*opentodo.Caller`
already satisfies it; a new package, `internal/ownhome`, is the second one, on Family's SQLite. Which one a home uses is a
setting written once at setup. A home with a workspace and without that setting, which is every home of today, is on
OpenTodo: nothing is migrated and nothing is guessed.

### D2. The same shapes for now

`ownhome` keeps the shapes `household` reads today: lists, sections, entries with fields, and notes. Tables made for chores
or meals would read better, but while homes of both kinds exist they would mean writing every rule of the home twice, in
about 9,000 lines of `household`. Once no home is on OpenTodo any more, the shapes can change with one migration,
and that is when Family stops being tied to them. Nothing outside `ownhome` and `household` may read these tables, so that
this stays possible.

Alternatives: starting OpenTodo hidden inside Family's container keeps the dependency this change is meant to end. Importing
OpenTodo's packages does not work, as they are internal to it, and would bring its whole data model.

### D3. Repeats and turns

What OpenTodo does when a repeating chore is ticked, `ownhome` must do too: keep the day that was done as a record of its
own, move the chore to its next day, pass the turn, and take it all back on Undo. The rules for days ("every 3 days after
completion", "every weekday", "every month") are taken from OpenTodo's `internal/recurrence`, which has the same licence and
owner, with its tests and a note of where they come from. Ticking is one transaction that carries the day the person saw, so
two taps count once.

### D4. The tests decide whether it is the same

The contract tests of `household` run on both places, from one list. A difference is a fault in `ownhome` unless this
document names it. The differences so far: no calendars read from an address, and no other app that changes the data.

### D5. Accounts

- A person signs in with a name and a password of at least 10 characters. The name is the one in the home, which is already
  unique there. No email: Family sends none, and would only store it.
- Passwords are kept as Argon2id hashes with OpenTodo's parameters. `golang.org/x/crypto` (BSD-3-Clause, no network calls of
  its own; only `argon2` and what it needs are built in) has it; the standard library does not. An attempt for a name that does not exist takes as
  long as one that does, and the limit on attempts stays.
- An account belongs to a person of the home. Someone without an account gets one by opening their link, and stays the same
  person with the same chores and stars.
- A link lets one person in once, for seven days. It is stored as a hash and stands after `#`, like a helper's link.
- Forgotten password: whoever may manage people gives a new link, which ends the person's other sign-ins once it is used.
  If nobody can get in, whoever runs the server uses a code from its log, as when a connection is changed today.

### D6. Who sees what

OpenTodo keeps a person's own lists from others. In a home kept here `ownhome` does: every read and write names the person,
and a list they may not see is answered like one that does not exist. This is decided in one place and tested for each call.
Whoever has the server's disk can read everything; `SECURITY.md` says so.

### D7. Setup and the screens

- The first page has one main action, **Create the home**, with a name and a password. **My home is on OpenTodo** below it
  leads to today's setup. At 390 px it is one column; on the tablet the same column, centred. The rules on who needs the code
  stay (`install-in-one-step` D2).
- **Sign in** asks for name and password. The shared tablet signs in the same way and is then made the home's, as today.
- Settings leave out the OpenTodo connection, "Use OpenTodo too" and calendars from elsewhere.

### D8. Installing

`compose.yaml` of a release goes on starting both servers, because homes of today update with it. The guide and the README
lead with Family alone: one `docker run`, or `compose.alone.yaml`. The templates in `deploy/` that start Family alone need no
change beyond their words.

### D9. Backup

`family.db` now has the home in it, and losing it loses the home. The guide says to copy the data folder with the server
stopped, and the key apart from it. What is deleted stays for thirty days and then goes for good.

## Risks / Trade-offs

- **Two places to keep working until change 2 is done and old homes have moved.** The shared tests carry most of it. No new
  feature may work in only one of them, except calendars.
- **A home made alone cannot use OpenTodo's API, MCP server or Home Assistant integration.** The guide says it before
  someone chooses.
- **An older Family does not open a database that a newer one has changed.** As today, going back needs a backup.
- **Passwords are new ground for this server.** The pull request with them gets a security review of its own.

## Open Questions

- Should the server make a copy of its database by itself every day? It costs space, and saves the home whose owner never
  made one.
- Does the tablet need a sign-in of its own, such as "Kitchen", or is the sign-in of the person who sets it up enough?
