# Spec Delta

## Purpose

A chore that people do one after the other, without anyone keeping count.

## ADDED Requirements

### Requirement: A chore can go around

A chore that repeats SHALL be possible to give to two or more people in an order, with or without an account. It SHALL show whose turn it is and who follows. When its day is done, here or in OpenTodo, the next day SHALL be the turn of whoever follows the one who did it.

#### Scenario: The bins
- **WHEN** the bins go around Ari, Sam and Bo every week, and Ari has done them
- **THEN** next week they are Sam's, in Sam's OpenTodo too, and then Bo's, who has no account

#### Scenario: Someone else did it
- **WHEN** it is Ari's turn and Sam does it
- **THEN** next it is Bo's turn

#### Scenario: Finished in OpenTodo
- **WHEN** the day is ticked in OpenTodo while nobody has this app open
- **THEN** the next one has the next day within a minute

#### Scenario: Only the date was moved
- **WHEN** someone moves the bins from Monday to Tuesday
- **THEN** it is still the same person's turn

#### Scenario: Undo
- **WHEN** a tick is undone
- **THEN** the day and the turn are as before

#### Scenario: Set in OpenTodo
- **WHEN** someone sets who takes turns on a chore there
- **THEN** it is shown here in the same order
