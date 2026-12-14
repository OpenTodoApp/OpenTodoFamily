# Settings

## Why

The owner looked for the connection to OpenTodo and did not find it: the address is only in a file on the server, the demo
has no settings at all, and nothing says who is signed in or which version runs.

## What Changes

- Settings is a screen, the same in the demo and in a home. It opens from the person's own face, at the top of every
  screen, and from Home.
- It shows who is signed in, the connection to OpenTodo, light or dark, language, notifications, devices, the version,
  the project's links, and how to support it: Buy Me a Coffee and GitHub Sponsors, as in OpenTodo.
- The address of OpenTodo can be given in the app: at setup, and later in Settings. `OTF_OPENTODO_URL` becomes optional;
  when it is set it wins, as before.
- A home can be disconnected, to connect another workspace or another OpenTodo.

Out of scope: changing the OpenTodo account here, moving data between two OpenTodo servers, What's new.

## Capabilities

### New Capabilities

- `settings`: what is there, for whom, and how the connection is changed safely.

### Modified Capabilities

None archived yet. This replaces the settings sheet of `connect-to-opentodo`.

## Impact

Server (three routes, one more in setup), app shell, colours, build (a version), compose file and guide. No new dependency.
