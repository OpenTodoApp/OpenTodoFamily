# A way in without a password

## Why

An OpenTodo account that signs in with single sign-on has no password (#1). Such a person can sign in here with a token
limited to the home's workspace, but cannot connect the home, share a list or add someone: those need the password,
because a token limited to a workspace cannot make tokens, share lists or make invite links (design D3 of
`connect-to-opentodo`).

## What Changes

- Wherever the password is asked for, setup included, an admin token can be given instead. OpenTodo lets an account
  make one from its own signed-in session, so single sign-on is enough.
- The server checks that it is an admin token of the person who acts, uses it as it would the password session, and
  deletes it in OpenTodo at the end. It is never stored or logged. Any other token is refused and left as it is.
- Signing in stays as it is: the password, or a pasted token limited to the home's workspace.

Out of scope: a "Sign in with OpenTodo" redirect. It needs OpenTodo to give REST tokens to an OAuth client, which it does
only for its MCP endpoint today.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sign-in`: an admin token in place of the password.

## Impact

`internal/opentodo` (one call), `internal/server` (setup start and the password check), the setup screen and the
password field, `SECURITY.md`, `docs/install.md`, `docs/using.md`.
