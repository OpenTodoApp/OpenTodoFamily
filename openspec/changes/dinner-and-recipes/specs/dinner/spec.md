# Spec Delta

## Purpose

What is for dinner, and who cooks, for the home as a whole.

## ADDED Requirements

### Requirement: Today says what is for dinner

Today SHALL show tonight's dish and who cooks, or ask when nothing was chosen. On the shared screen it SHALL be readable from across the room.

#### Scenario: Chosen
- **WHEN** Sam cooks baked pasta tonight
- **THEN** Today says "Baked pasta" with Sam's face, on every phone and on the tablet

#### Scenario: Not chosen
- **WHEN** nobody has chosen
- **THEN** Today asks "What's for dinner?", and a tap leads to the choice

### Requirement: Choosing a dinner

Anyone SHALL be able to choose a dish for tonight or any of the next six days, with or without a cook, change it and take it away, with Undo. A day SHALL have one dinner. The same dinner SHALL be in OpenTodo.

#### Scenario: A dish without a recipe
- **WHEN** someone types "Soup from the freezer" for Thursday
- **THEN** that is Thursday's dinner, and nothing else is asked

#### Scenario: Two people choose at once
- **WHEN** two phones choose a dish for the same evening
- **THEN** there is one dinner in the end, the same for everyone

#### Scenario: Chosen in OpenTodo
- **WHEN** someone adds a task with a day to the list "Dinner" there
- **THEN** it is that day's dinner here

#### Scenario: The day after
- **WHEN** the day of a dinner is over
- **THEN** it is not overdue in OpenTodo, and counts as eaten

### Requirement: Suggestions come from the home

The choice SHALL offer the home's dishes, the one eaten longest ago first, and SHALL NOT offer what is planned for the days shown. It SHALL always offer leftovers and eating out. It SHALL use nothing from outside the home.

#### Scenario: Not for a while
- **WHEN** lasagne was three weeks ago and soup was yesterday
- **THEN** lasagne is offered before soup

### Requirement: Ingredients go to Shopping together

For a dish with a recipe, its ingredients SHALL go to Shopping at once, each in its aisle and with its quantity. What is on the list already SHALL be shown and not added again. Each one SHALL be possible to leave out.

#### Scenario: Some are there
- **WHEN** baked pasta needs pasta, tomatoes and cheese, and tomatoes are on the list
- **THEN** pasta and cheese are added with one tap, and Undo takes both away
