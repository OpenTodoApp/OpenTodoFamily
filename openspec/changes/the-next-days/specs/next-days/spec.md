# Spec Delta

## Purpose

What the seven days after today have, together.

## ADDED Requirements

### Requirement: A week in one place

Today SHALL lead to the next seven days, on every device. Each day SHALL have its name and date and, in this order, its dates, its appointments, the meals that are planned and its chores with whose they are. A day with nothing SHALL say so in one line. A chore, a meal and a date SHALL open as they do elsewhere; no chore SHALL be ticked here.

#### Scenario: Tomorrow
- **WHEN** tomorrow has leftovers for lunch and the fridge to clean, which is Toni's
- **THEN** the first day says both, with Toni's face

#### Scenario: A birthday
- **WHEN** Luce's birthday is in five days
- **THEN** the fifth day begins with it

#### Scenario: A quiet day
- **WHEN** a day has nothing
- **THEN** it says so, and the days stay seven

#### Scenario: Over midnight
- **WHEN** the screen stays open past midnight
- **THEN** it begins with the new tomorrow
