# Proposal

## Why

The plan rests on one bet: someone who has never seen the app can add milk and take a chore without help. That has to be tested before any work on sign-in, sync or an OpenTodo connection, because a wrong answer changes every screen after it.

## What Changes

- A clickable web app with made-up households, opened on a real phone and a real tablet on the home network.
- **Today**: what is mine, what is anyone's, what comes later; take a chore, give it back, tick it, undo.
- **Shopping**: several items typed at once, aisles, ticking in the store.
- **Areas**: who holds which part of the home, and handing one over to someone who accepts.
- **Demo**: the same app as a static site for demo-family.open-todo.app, where each visitor has their own copy in the browser.
- **People**: the household as faces with a name, a drawing and a colour, and a "who is using this" switch that stands in for sign-in.
- A look close to OpenTodo's, minimal and clear, in light and dark.
- Three sample households that differ a lot: two flatmates, a home of three generations, and a person who lives between two homes.

## Out of Scope

- Anything that talks to OpenTodo, a server, accounts, sign-in or notifications (stage 2 and later).
- Working offline in a store and keeping two devices in step (stage 3).
- Editing roles, permissions and visibility, inviting people (stage 4).
- Dinner and stars (version 1.1).
- A release to install. The public demo is the only way to see this, and it says it is a demo.

## Plan

Stage 1 of `PLAN.md`. The household test in `tasks.md` blocks a public release, not the work on later stages.

## Capabilities

### New Capabilities
- `today`: the day's chores as one person, or the whole home on the shared tablet, sees them, and what can be done with each.
- `shopping`: the shared shopping list, from adding items to ticking them in the store.
- `areas`: parts of the home that people hold and hand over.
- `demo`: the public place to try the app.
- `people`: how the members of a household are shown and told apart.

### Modified Capabilities
<!-- None. -->

## Impact

- A new `web/` app (React, TypeScript, Vite, Tailwind). No server, no Go code and no change to OpenTodo.
- The requirements describe the product, not the prototype, so stage 2 keeps them and replaces only where the data comes from.
