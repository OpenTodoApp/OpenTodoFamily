# Proposal

## Why

The reason to build this app is that a chore taken here is the same chore in OpenTodo. That thread, from a phone to OpenTodo and back to the shared tablet, has to work before more screens are added, and the server part of it does not depend on how the prototype's screens are judged.

## What Changes

- A Go server that serves the web app and is the only part that talks to OpenTodo.
- Sign-in with an OpenTodo email and password, second factor included, or with a pasted token. Each person gets their own token limited to the household's workspace, kept encrypted on the server.
- First-run setup: the admin signs in, picks the workspace, and the app prepares the lists it needs there.
- Today, Shopping and Areas on real data, through the store interface the prototype already uses.
- Changes reach other open devices without a reload.
- Contract tests against a real OpenTodo server.

## Out of Scope

- Working offline, and the queue of changes made without a network (stage 3).
- Inviting people, editing roles, per-list visibility and notifications (stage 4). Setup shares the household's lists with every current member of the workspace.
- Single sign-on and passkeys, beyond pasting a token.
- Publishing an image.

## Plan

Stage 2 of `PLAN.md`. It does not wait for the household test of `prototype-today-and-shopping`: what that test teaches changes screens, and the screens stay apart from the server.

## Capabilities

### New Capabilities
- `sign-in`: how a person or a shared tablet gets in, stays in and is signed out.
- `household-setup`: connecting the app to one workspace and preparing it.
- `household-data`: how chores, shopping, people and areas are read from and written to OpenTodo, and kept in step.
- `server-safety`: what the server refuses and what it never reveals.

### Modified Capabilities
<!-- None: `today`, `shopping`, `areas` and `people` keep their requirements. -->

## Impact

- New Go module at the repository root, `cmd/opentodofamily` and `internal/`; a Dockerfile; a second CI job.
- Needs an OpenTodo server; the minimum version is fixed by the contract tests.
- Two settings are required, OpenTodo's address and the app's own public address. No change to OpenTodo.
