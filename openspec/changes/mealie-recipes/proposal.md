# Recipes from Mealie

## Why

A home that already keeps its recipes in Mealie (web import, tags, scaling, very good phone apps) has to copy them by hand into Family's recipes, or live with two collections. Mealie is stronger at keeping recipes; Family is calmer to cook from, on the kitchen tablet. This is the first step of using Mealie as the source and Family as one of several screens on top of it (OpenTodoFamily#3).

## What Changes

- Settings gets an optional "Mealie": its address and a key, nothing else. Without them nothing changes and nothing is contacted.
- "Import from Mealie" copies Mealie's recipes into Meals as ordinary recipes, with their ingredients and their steps.
- Importing again adds what is new and never overwrites a recipe that exists.
- One way: Mealie is only read, and a recipe changed in Family changes only Family's copy.

Out of scope (V1): writing anything to Mealie, keeping the two in step by themselves, the meal plan (`mealie-meal-plan`), the shopping list (`mealie-shopping`), nutrition, ratings, comments and tags, several Mealie servers. Optional later (V2): two-way, so that a recipe written in Family can go to Mealie; it needs matching and conflict rules and waits for V1.

Advances the stage of PLAN.md about the dinner that is cooked from the tablet: steps arrive as steps. No change to how data is laid out in OpenTodo and no new minimum OpenTodo version.

## Capabilities

### New Capabilities

- `mealie-connection`: the address and key of a Mealie server, shared by the three Mealie changes.
- `mealie-recipes`: copying recipes from Mealie into the home's recipes.

### Modified Capabilities

- `recipes`: a recipe may come from Mealie, and then says so in its last line; nothing else about it changes.

## Impact

Two settings and one action; two server routes (check the connection, import); outgoing requests to the one address a person typed. The key is stored encrypted like the other tokens. The Mealie id of a recipe is in its note in OpenTodo, not in Family's database. No new dependency.

Drafted by tioan (OpenTodoFamily#3) and built in this repository.
