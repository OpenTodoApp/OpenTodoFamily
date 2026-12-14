# Spec Delta

## Purpose

How the home makes its dishes, kept as notes that can also be read without this app.

## ADDED Requirements

### Requirement: A recipe is a note in OpenTodo

A recipe SHALL be a name, ingredients and a text, kept as one note in OpenTodo with headings that a person understands. A change in either app SHALL be in the other. Parts of a note that the app does not know SHALL be shown as text and SHALL NOT be lost.

#### Scenario: Written here
- **WHEN** someone writes a recipe with three ingredients
- **THEN** OpenTodo has a note with that name, a list of three under "Ingredients", and the text under "Method"

#### Scenario: Written there
- **WHEN** someone writes a note in the list "Dinner" in OpenTodo, with a list and some lines about a grandmother
- **THEN** it is a recipe here, with those ingredients and those lines

#### Scenario: Changed here
- **WHEN** an ingredient is added here to that recipe
- **THEN** the lines about the grandmother are still in the note

### Requirement: Finding and reading one

Recipes SHALL be found by name or ingredient. An open recipe SHALL keep the screen on while it is used, and SHALL be readable without a network once the app has seen it.

#### Scenario: What to do with the courgettes
- **WHEN** someone searches "courgette"
- **THEN** every recipe with courgettes is listed

### Requirement: Changing a recipe

Anyone in the home SHALL be able to add, change and remove recipes, with Undo. Two recipes SHALL NOT have the same name. A new name SHALL follow to the dinners of that dish.

#### Scenario: A better name
- **WHEN** "Pasta" is renamed "Baked pasta"
- **THEN** Thursday's dinner is "Baked pasta", and it still counts when it was last eaten

#### Scenario: Removed
- **WHEN** a recipe is removed that is planned for tonight
- **THEN** tonight's dinner stays, without a recipe
