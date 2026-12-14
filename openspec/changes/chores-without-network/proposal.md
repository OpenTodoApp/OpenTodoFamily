# Chores without a network

## Why

A chore ticked on a slow network is lost when the app is closed before the server has answered. The person saw it done; later it is back. After that nobody trusts the app, and somebody has to remember everything again.

## What Changes

- Ticking a chore without a network works, and is kept until the server has it, also when the app is closed.
- It counts from when the person ticked it, not from when it arrived.
- Taking, passing on and moving a chore still need the network, and still say so when they fail.

Out of scope: adding or changing chores without a network; sending while the app is closed.

## Capabilities

### New Capabilities

- `chores-offline`: ticking a chore without a network, and what happens when it returns.

### Modified Capabilities

None. `shopping-offline` keeps its rules for lists.

## Impact

The store that talks to the server, and the tick on the server, which learns when it was made. Nothing changes in OpenTodo, and there is no new dependency.
