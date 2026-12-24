# Spec Delta

## Purpose

Keeps a chore that goes with school out of the days without it.

## ADDED Requirements

### Requirement: A chore on certain days of the week

Whoever may change chores SHALL be able to choose the days of the week on which a chore comes back. A first day that is not
one of them SHALL become the next one that is.

#### Scenario: Friday
- **WHEN** a chore of Monday to Friday is done on a Friday
- **THEN** it comes back on Monday

### Requirement: Left out in the school holidays

A chore that repeats SHALL be able to be left out in the school holidays. Whoever may change chores SHALL be able to write when
they are, on their own device. A chore left out whose day falls in them SHALL move to its first day after them.

#### Scenario: Christmas
- **WHEN** the holidays are 23 December to 6 January and "Pack the school bag" is done on 22 December
- **THEN** its next day is the first school day from 7 January on

#### Scenario: Written wrong
- **WHEN** the holidays are then changed to begin on 24 December
- **THEN** the chore is on 23 December again
