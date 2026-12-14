# Cleaning has its own place

## Why

The cleaning plan was made in Home, below the people. Its owner looked for it in Today and did not find it.

## What Changes

- The bar has a place called Cleaning, after Lists and before Meals.
- It shows what there is to clean now, the next days, and the rooms and areas, which move there from Home.
- What is to clean stays in Today too, ticked in either place.

It changes where the `cleaning-plan` change put the rooms, at the owner's request.

## Capabilities

### Modified Capabilities

- `areas`: where rooms are, and what is shown beside them. It is not archived yet, so its other requirements stay in
  `cleaning-plan`.

## Impact

Only the app: no new action, no change on the server but the address that one notification opens, none in OpenTodo.
