# The Inbox among the lists

## Why

Someone connected Family to an OpenTodo they already used, and a task they made there did not show here
([#108](https://github.com/OpenTodoApp/OpenTodoFamily/issues/108)). OpenTodo puts a task without a project in the Inbox, and
Family read past it. Writing it a second time is work this takes off them (section 4 of [PLAN.md](../../../PLAN.md)).

## What Changes

- A person's own Inbox of the home's workspace is the last of their lists, while there is something in it.
- The guide says where each thing made in OpenTodo shows, and that other workspaces stay out.
- Out of scope: moving a thing from the Inbox to Chores or Shopping here, adding to the Inbox here, and other workspaces, which
  Family's access does not reach.

## Capabilities

### Modified Capabilities

- `lists`: one more list, for its owner alone.

## Impact

What the server reads already, shown. No new route, setting or dependency, and no change to the data in OpenTodo.
