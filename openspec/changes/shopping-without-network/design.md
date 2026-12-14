# Design

## Context

The store of `connect-to-opentodo` already shows changes at once and sends them in order under their own ids. What is
missing is that the queue outlives the page, and that the page itself opens.

## Goals / Non-Goals

**Goals:** a whole trip offline; the app opens at once, also online.
**Non-Goals:** working offline for days; merging changes to chores.

## Decisions

### D1. One small copy in `localStorage`, no database

The last household and the waiting shopping changes are a few kilobytes of JSON, written as a whole. Dexie, planned in
`PLAN.md`, would add 30 KB and an asynchronous start for no gain. If storage is full or forbidden, the app works as
before while it stays open.

The copy is also shown at once when the app opens, before the server has answered.

### D2. Only shopping waits

`addShopping`, `tickItem` and `moveItem` say what should be true, so sending them late or twice is harmless: adding
something that is there changes nothing, and a tick names the wanted state. Everything else depends on who was first and
is put back, also when it stands behind a shopping change in the queue.

Undo of a tick is a tick the other way. Undo of something added or moved takes it out of the queue while it waits.

### D3. A change is recognised however late

The server forgets an action's id after minutes. OpenTodo's `Idempotency-Key` does not, so an item added twice with the
same id is one item even a day later.

### D4. A service worker of our own

About forty lines: the built files are kept at installation, with a list made by the build; the page comes from the
network, or from the copy when nothing answers within three seconds. `/api` is never touched. The page and its files
belong together, because each version has its own cache.

### D5. Screen

One main action stays: the field at the bottom. The line "may be out of date" says in addition that shopping is saved
later while something waits. No mark on single rows: nobody can do anything about it. Same on the tablet.

## Risks / Trade-offs

- Two tabs of one browser share the copy, and the last one to write wins → an open tab still sends its own changes.
- A tick made late wins over a change made at home in between → in a store the person holding the thing is right.
- Data stays on the device until sign-out → `SECURITY.md` says so.
- Without https the app does not open offline, an open page still works → `docs/install.md` says so.
