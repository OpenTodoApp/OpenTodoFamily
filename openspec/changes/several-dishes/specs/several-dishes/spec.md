# Spec Delta

## Purpose

Lets a home put a meal together from its own dishes.

## ADDED Requirements

### Requirement: A meal can have several dishes

Whoever can plan meals SHALL be able to add a dish to a meal, up to six, and to take one away, with Undo. The meal SHALL stay one
task in OpenTodo, with a plus between the dishes. The same dish SHALL not be there twice.

#### Scenario: Spaghetti and pesto
- **WHEN** a dinner is spaghetti and someone adds pesto
- **THEN** the week, Today and OpenTodo say "Spaghetti + Pesto"

#### Scenario: From Mealie
- **WHEN** a meal is planned in Mealie
- **THEN** nothing can be added to it here

### Requirement: Each dish is one of the home's own

Each dish SHALL open its own recipe, be proposed on its own for other days, and follow the new name of its recipe. The shopping
list SHALL be offered the ingredients of all dishes, with the amounts of both when two need the same thing.

#### Scenario: Garlic in both
- **WHEN** one dish needs 1 garlic and the other 2
- **THEN** the shopping list is offered garlic once, "1 + 2"
