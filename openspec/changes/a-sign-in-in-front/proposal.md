# A sign-in in front of the server

## Why

Some homes put Family behind a reverse proxy with a sign-in of its own. When that sign-in ends, the app opens with what it kept and
says that there is no connection, and never shows the sign-in: whoever is at the door has to clear the site's data to get in
again. OpenTodo had a similar problem ([OpenTodo#2813](https://github.com/OpenTodoApp/OpenTodo/issues/2813)).

## What Changes

- A page that the proxy answers with its sign-in reaches the browser, in place of the kept page.
- When the sign-in ends while the app is open, the page opens again by itself, once a minute at most, and shows it.
- Without a network, or when the server is away, the app opens with what it kept, as before.

Out of scope: the Android and iPhone apps, which keep every other address out (`app-shells`) and refuse such a server at their
first start; a setting, or anything about one proxy in particular.

## Capabilities

### New Capabilities

- `sign-in-in-front`: what the app does when something in front of the server asks for a sign-in.

## Impact

The service worker and the one function that calls the server. No route, setting or dependency, and no change in OpenTodo. It is a
repair of stage 3 of [PLAN.md](../../../PLAN.md), the app without a network.
