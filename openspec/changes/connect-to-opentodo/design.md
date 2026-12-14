# Design

## Context

OpenTodo's behaviour below was observed on a throwaway server on 14 December 2026 (`PLAN.md`, section 7). The contract tests of this change turn each observation into a check.

- A password sign-in from a server, without an `Origin` header, works at any address; a member can then make an `otw_` token limited to the workspace, which outlives that session.
- An `otw_` token reads and writes tasks, projects, sections and fields, and lists its workspaces. It cannot share, invite, make groups, use the live stream or the single-occurrence routes.
- A plain completion of a repeating task completes its current day, so two in a row complete two.

## Goals / Non-Goals

**Goals:** one place that knows OpenTodo's API; a server that can be restarted at any time without losing or repeating a change.

**Non-Goals:** a public API; more than one household per server; storing household data.

## Decisions

### D1. Packages

| Package | Knows |
| --- | --- |
| `cmd/opentodofamily` | flags, start, stop, `healthcheck`, `sign-out-all` |
| `internal/opentodo` | OpenTodo's API, and nothing else does |
| `internal/household` | chores, people, areas, shopping; turns OpenTodo's tasks into them |
| `internal/store` | SQLite: sign-ins, encrypted tokens, ids of the prepared lists |
| `internal/server` | routes, policy, cookies, live updates |

Go's standard library serves HTTP. `internal/opentodo` is a small hand-written client for the calls we use; one generated from the OpenAPI file would bring thousands of lines for about fifteen calls.

### D2. Tokens and their key

AES-256-GCM from the standard library, the person's id as additional data so a row cannot be moved to someone else. The key is `OTF_SECRET_KEY_FILE`, or a file created on first start beside the database with mode 0600 and a log line that says to keep it out of the same backup. Requiring the key from the admin would be safer and make every first install fail; this is stated in the install guide.

Sign-in cookies are random 256-bit values stored as SHA-256.

### D3. Sharing asks for the password

Setup shares lists, which an `otw_` token cannot do. Setup therefore does its work inside the session opened by the password, then closes it. No stronger token is kept. A person who signed in with a pasted token cannot run setup.

### D4. Ticks go through one line per chore

A tick carries the chore and the day seen. The server takes a lock for that chore, reads it from OpenTodo, completes it only if its current day is still that one, and otherwise answers "already done". After a timeout it reads again before anything else, so a lost reply is never sent twice blindly.

What remains is a completion made in OpenTodo between that read and that write, a few milliseconds. Closing it needs OpenTodo's occurrence route opened to limited tokens; this change works without it.

### D5. Taking one day of a series

OpenTodo assigns the series. On "take" or "give back", the server first writes a small row in its own database (chore, day, whom to restore) and then changes the assignee. A tick in someone else's name does the same, because OpenTodo copies the fields of a series into the record of its finished day. When the chore's day has moved on, or it is given back, the server restores the holder and deletes the row. A check every 30 seconds does this only while such rows exist, with the token of the person who took it, so it also works with the app closed.

That row is the one fact about the home outside OpenTodo. Losing it leaves a chore with the person who took it, which anyone can see and change.

### D6. Keeping in step

The server polls the household's lists every ten seconds while a device is connected, and sends "something changed" over server-sent events; devices then ask for what they show. A change made through the app is announced at once. Each person's data is read with their own token, so one person's view never reaches another. Polling stops with the last device.

Measured with 5,000 finished chores, about four years of a home: one read takes 0.2 seconds on a desktop computer. OpenTodo has no "open tasks only" filter; asking for one is worth it if a small server turns out slow.

A webhook from OpenTodo would be faster, but setting one up needs more rights than these tokens have, and would make the admin open a path between two servers.

### D7. Where things live in OpenTodo

As section 6 of `PLAN.md`. Names are in the language chosen at setup; the server remembers ids, so renaming a list in OpenTodo breaks nothing. A person without an account is a task in the people list, with "Drawing" and "Colour" fields. A chore's holder is its assignee, or the name in its "Who" field for someone without an account; on a finished chore, "?" says that nobody told who did it.

An area is a section of the chores list. Who holds it, what it includes and a request to hand it over ("Asked": "Ari → Sam") are on a task with the area's name, in a section of its own. A shopping item's quantity is a field of the shopping list.

Names are therefore unique in a household. Text and not a choice, because a choice would have to be kept equal to the people list.

### D8. Settings

| Setting | Default | |
| --- | --- | --- |
| `OTF_OPENTODO_URL` | required | `https`, or `http` on a private address |
| `OTF_PUBLIC_URL` | required | decides the cookie's `Secure` flag and the accepted origin |
| `OTF_DATA_DIR` | `/data` | |
| `OTF_SECRET_KEY_FILE` | in the data directory | D2 |
| `OTF_ADDR` | `:8080` | |

### Dependencies

`modernc.org/sqlite` (BSD-3-Clause), SQLite without C, as OpenTodo uses. Nothing else. Image on distroless static, without root, expected under 30 MB.

### Screens

Sign-in and setup. Each has one action, and setup is three steps: code and sign-in, workspace, what will be created. They follow the prototype's tokens, at 390 px first.

## Risks / Trade-offs

- **OpenTodo changes under us** → Contract tests on every pull request against a pinned version, every night against the newest and `main`.
- **People type their OpenTodo password into another app** → The admin runs both; a pasted token is always possible; the sign-in screen names the OpenTodo address it uses.
- **Reading whole lists gets slow with years of finished chores** → Measured with 5,000 finished chores in the contract tests; if a poll takes over 500 ms, finished chores are read apart, by date.
- **OpenTodo limits sign-ins per address, and all ours come from one** → Our own limit is as strict, and a token lasts until it is revoked, so sign-ins are rare.

## Migration Plan

Nothing to migrate. Removing the app means stopping the container and revoking its tokens in OpenTodo.
