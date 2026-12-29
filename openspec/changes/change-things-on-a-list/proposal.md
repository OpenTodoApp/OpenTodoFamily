# Things on a list can be changed

Asked for in [#59](https://github.com/OpenTodoApp/OpenTodoFamily/issues/59). It advances the lists of section 4 of
[PLAN.md](../../../PLAN.md).

## Why

A thing on a list other than Shopping could be ticked, moved and taken off, but a wrong word meant removing it and writing it
again.

## What Changes

- **⋯** beside a thing opens it: its name, its section when the list has any, and Remove.
- Without sections there was an **✕** there. Removing now takes two taps, with Undo as before.

## Capabilities

### New Capabilities

- `list-items`: changing what a thing on a list is called.

## Out of scope

- Shopping: there a name also says the aisle and the quantity, and writing it again does the right thing.
- Someone with a helper's link: they add to and tick on lists, and change no names.

## Impact

One more action, `renameItem`. No new route, dependency or setting.
