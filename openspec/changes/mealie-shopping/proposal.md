# Ingredients on Mealie's shopping list

## Why

With recipes and the plan coming from Mealie, "Put on the shopping list" still adds to Family's own list, so the home has two lists: Mealie's, used in the shop with its phone apps, and Family's. This is the third step of Mealie as the source and Family as one of its screens (OpenTodoFamily#5), and it builds on `mealie-recipes`.

## What Changes

- An optional setting chooses where "Put on the shopping list" goes: Family's own list (as today) or Mealie's.
- With Mealie's chosen, the ingredients of a recipe or a meal are added to one Mealie shopping list that the home picks, without those that are there already.
- Append only: Family creates items in Mealie and reads that list only to see what is there; it does not change, tick or delete anything.

Out of scope (V1): showing Mealie's list in Family, keeping ticked items in step, Mealie's labels and units, Family's aisles for Mealie's items, several Mealie lists in one home. Optional later (V2): show Mealie's list and keep the ticked state both ways; it needs matching and conflict rules and waits for V1.

This is the one place where V1 writes to Mealie, which breaks the rule of the other two changes ("Mealie is only read") and the principle that household data lives in OpenTodo. It is therefore a separate choice that is off by default: it is the first thing Family puts outside OpenTodo (in Mealie), and it is the reason this change is a separate request. No change to how data is laid out in OpenTodo and no new minimum OpenTodo version. Needs `mealie-connection` and a Mealie key that may write to shopping lists.

Drafted by tioan (OpenTodoFamily#5) and built in this repository.

## Capabilities

### New Capabilities

- `mealie-shopping`: where the ingredients go and what is added to Mealie's list.

### Modified Capabilities

- `meals`: "Ingredients go to Shopping together" has a second destination; each ingredient can still be left out.

## Impact

Two settings (the destination, the Mealie list) and one server route used by the existing action; outgoing writes to the address the owner typed. No new dependency.
