# Empty the cart, and aisles for what comes from elsewhere

## Why

A home that fills Shopping from Home Assistant wrote a script for two things the app should do
([#89](https://github.com/OpenTodoApp/OpenTodoFamily/issues/89)): take what was bought out of the cart at once, and put things
in their aisle. This takes work off whoever does the shopping (section 4 of [PLAN.md](../../../PLAN.md)).

## What Changes

- **Empty the cart** puts away all that is in it, with Undo. Without it things leave after two days, as before.
- A thing that was added elsewhere, without an aisle, shows in the one where the home last had it, or else in the one the app
  guesses, as if it was written here.
- Out of scope: a history of what was bought, suggestions of what may be missing, and the button on the Shopping that the
  phone apps draw themselves (there it is behind **Aisles**, which opens the page's).

## Capabilities

### Modified Capabilities

- `shopping`: the cart, and the aisle of things from elsewhere.

## Impact

An action, two settings in Family's own database, and Shopping in the web app.
