# Shopping without a network

## Why

Stores have no signal. A list that stops working between the shelves sends people back to paper and chat.

## What Changes

- The app opens without a network and shows the home as it was.
- Adding, ticking and moving things to buy works without a network, and is saved when it returns.
- Everything else still says plainly that it was not saved.
- The screen stays on while someone is shopping, where the browser allows it.

Advances stage 3 of `PLAN.md`. Out of scope: chores without a network (two people would take the same one), push
notifications, a real trip to a store (stage 3's own proof, done by people).

## Capabilities

### New Capabilities

- `shopping-offline`: what works without a network, and what happens when it returns.

### Modified Capabilities

None.

## Impact

Web app only: the store that talks to the server, a service worker, a copy of the household in the browser. No new
dependency. Opening without a network needs https (or localhost), which browsers require for service workers.
