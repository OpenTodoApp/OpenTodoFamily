# Spec Delta

## ADDED Requirements

### Requirement: The week at a glance

Meals SHALL show one week, from Monday to Sunday, and SHALL open on this one with today in view. On a phone a day without a plan SHALL take one line. Where there is room, days and meals SHALL form a table. Planning SHALL be possible for any meal from today to the end of the fourth week from now.

#### Scenario: Two free days
- **WHEN** nothing is planned for Wednesday and Friday
- **THEN** each takes one line on a phone, and a tap on it leads to the choice for one of its meals

#### Scenario: Next week
- **WHEN** someone goes to the next week and chooses soup for its Monday's dinner
- **THEN** that is in OpenTodo on that Monday, and on every phone

### Requirement: A whole day at once

A day SHALL be possible to clear, to copy to another day, and, unless it is over, to move to another day, each with one Undo. Moving to a day with a plan SHALL swap the two. Copying SHALL only fill meals that are free.

#### Scenario: Plans change
- **WHEN** Thursday with lunch and dinner is moved to Saturday, which has a breakfast
- **THEN** Saturday has that lunch and dinner, Thursday has that breakfast, and Undo brings both back

#### Scenario: Copied
- **WHEN** Monday with lunch and dinner is copied to Tuesday, which has a dinner
- **THEN** Tuesday gets the lunch and keeps its own dinner

#### Scenario: Changed meanwhile
- **WHEN** someone clears a day while somebody else has just chosen another dinner for it
- **THEN** that new dinner stays, and the rest is cleared

### Requirement: A whole week at once

A week SHALL be possible to copy to the next one and to clear, each with one Undo. In this week only today and the days after SHALL be cleared. What repeats in OpenTodo SHALL stay.

#### Scenario: Everyone is ill
- **WHEN** this week is cleared on Wednesday
- **THEN** Monday and Tuesday still say what was eaten, and the other days are free

### Requirement: The weeks before

The weeks of the last year SHALL be possible to look at, and SHALL NOT be changed there. One SHALL be possible to plan again, as a whole or a day of it, with the same cooks as far as they are in the home. Only meals that are free and not over SHALL be filled.

#### Scenario: That was a good week
- **WHEN** someone plans the week before last again on a Monday, with Tuesday's dinner already chosen
- **THEN** this week has its dishes, except for Tuesday's dinner, and one Undo takes them away

#### Scenario: Without a network
- **WHEN** an older week is opened without a network
- **THEN** the page says so, and shows it when asked again with one

#### Scenario: Someone from outside
- **WHEN** a person who is not in the home asks the server for a week
- **THEN** they are refused as for the household itself

### Requirement: Recipes beside the week

The recipes SHALL have a view of their own in Meals, one tap from the week.

#### Scenario: Back from a recipe
- **WHEN** someone opens a recipe from the list and goes back
- **THEN** they see the recipes again
