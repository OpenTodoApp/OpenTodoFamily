# Spec Delta

## Purpose

What there is to eat, and who cooks, for the home as a whole.

## ADDED Requirements

### Requirement: The home says which meals it plans

A new home SHALL start with breakfast, lunch and dinner. In Settings, anyone SHALL be able to add meals, from some that are ready or with a name of their own, rename them, order them and remove them, with Undo. The same meals SHALL be the sections of the list "Meals" in OpenTodo.

#### Scenario: Only dinner
- **WHEN** a home removes breakfast and lunch
- **THEN** Today and the week only show dinner

#### Scenario: A snack for after school
- **WHEN** someone adds "Snack" with one tap and moves it before dinner
- **THEN** every day has a snack between lunch and dinner, on every phone and in OpenTodo

#### Scenario: Removed with something planned
- **WHEN** lunch is removed while soup is planned for Thursday's lunch
- **THEN** Thursday still shows the soup, without a meal, and Undo brings both back

### Requirement: Today says what there is to eat

Today SHALL show the day's meals that are planned, with the dish and who cooks, and SHALL offer to plan the others. On the shared screen it SHALL be readable from across the room.

#### Scenario: Chosen
- **WHEN** Sam cooks baked pasta for dinner today
- **THEN** Today says "Dinner", "Baked pasta" with Sam's face, on every phone and on the tablet

#### Scenario: Not chosen
- **WHEN** nobody has chosen a dinner
- **THEN** Today offers "Dinner", and a tap leads to the choice

### Requirement: Planning a meal

Anyone SHALL be able to choose a dish for any meal of today or the next six days, with or without a cook, change it and take it away, with Undo. A meal of a day SHALL have one dish. The same plan SHALL be in OpenTodo.

#### Scenario: A dish without a recipe
- **WHEN** someone types "Soup from the freezer" for Thursday's lunch
- **THEN** that is Thursday's lunch, and nothing else is asked

#### Scenario: Two people choose at once
- **WHEN** two phones choose a dish for the same meal
- **THEN** there is one dish in the end, the same for everyone

#### Scenario: Chosen in OpenTodo
- **WHEN** someone adds a task with a day to the section "Lunch" there
- **THEN** it is that day's lunch here

#### Scenario: The day after
- **WHEN** the day of a meal is over
- **THEN** it is not overdue in OpenTodo, and counts as eaten

### Requirement: Suggestions come from the home

The choice SHALL offer the home's dishes, those that were this meal before or never were any first, and among them the one eaten longest ago. It SHALL NOT offer what is planned for the days shown. It SHALL always offer leftovers and eating out. It SHALL use nothing from outside the home.

#### Scenario: Not for a while
- **WHEN** lasagne was dinner three weeks ago and soup was dinner yesterday
- **THEN** lasagne is offered for dinner before soup

#### Scenario: Breakfast
- **WHEN** the home has had porridge for breakfast and lasagne for dinner
- **THEN** porridge is offered for breakfast before lasagne

### Requirement: Ingredients go to Shopping together

For a dish with a recipe, its ingredients SHALL go to Shopping at once, each in its aisle and with its quantity. What is on the list already SHALL be shown and not added again. Each one SHALL be possible to leave out.

#### Scenario: Some are there
- **WHEN** baked pasta needs pasta, tomatoes and cheese, and tomatoes are on the list
- **THEN** pasta and cheese are added with one tap, and Undo takes both away

### Requirement: A home that planned dinners only

What a home of an earlier version has planned SHALL be kept as dinner.

#### Scenario: The owner signs in again
- **WHEN** a home with a list "Dinner" gets the new version and its owner signs in
- **THEN** it has breakfast, lunch and dinner, and every dish is where it was, as dinner
