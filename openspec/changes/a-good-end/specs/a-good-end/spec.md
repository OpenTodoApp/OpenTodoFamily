# Spec Delta

## Purpose

A calm sign that something is done.

## ADDED Requirements

### Requirement: The tick is seen

Ticking a chore in Today or Cleaning SHALL fill its circle before the row goes, for no more than 300 milliseconds. It SHALL happen at once for who prefers less motion. A second tap meanwhile SHALL do nothing.

#### Scenario: A double tap
- **WHEN** someone taps the circle twice
- **THEN** one chore is done

### Requirement: The end of the day

When no chore is left today and something was done, Today and the tablet at rest SHALL show the faces of those who did something, each once and without a number, next to the words that all is done.

#### Scenario: Two people
- **WHEN** Ari did three chores and Bo one, and nothing is left
- **THEN** both faces are there, alike

#### Scenario: Nobody said who
- **WHEN** the only chore was ticked by "someone else"
- **THEN** there are the words alone
