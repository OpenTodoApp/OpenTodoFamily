# People of the home

## Why

Two kinds of people use the app: those with an OpenTodo account, and those without one who use the shared screen. Today
every member of the workspace is in the home whether they live there or not, a new one has to be invited in OpenTodo, and
someone without an account can never get one without starting again.

## What Changes

- One place to add people: those with an account are picked from the workspace, the others get a name and a drawing.
- A member of the workspace is in the home only once someone added them. Setup asks who is, with everyone ticked.
- Someone with an account can be removed from the home. Their account and their lists in OpenTodo stay.
- A link invites someone to the workspace, without leaving the app.
- Someone without an account can get one, and keeps their chores, areas, role and looks.

A home that exists already keeps everyone it has.

Out of scope: accounts of our own, passwords for children, inviting by email address, and removing anyone from OpenTodo.

## Capabilities

### New Capabilities

- `people-of-the-home`: who is in the home, and how they get in and out.

### Modified Capabilities

None archived yet. This replaces "share them with the workspace's members" in `household-setup` and "a member of the
connected workspace" in `sign-in`: both now mean those who were added to the home.

## Impact

Household rules on both sides, setup, sign-in, the Home screen, two new routes, one new setting in our store. No new
dependency.
