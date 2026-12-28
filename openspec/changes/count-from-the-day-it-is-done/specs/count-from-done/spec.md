# Spec Delta

## Purpose

Lets what is done late come back when it is needed again.

## ADDED Requirements

### Requirement: A daily or weekly chore can count from the last time

Whoever may change chores SHALL be able to choose, for every day and every week, whether the next one is due by the calendar or
that long after the chore was done. It SHALL go by the calendar unless someone chooses otherwise. The shared tablet SHALL
offer the same. A tick made without a network SHALL count from the day it was made. A double tap SHALL count once, and Undo
SHALL bring back the day and the turn.

#### Scenario: A day late, counted from the last time
- **WHEN** daily dishes in turns, due on Friday, are done on Saturday
- **THEN** the next person has them on Sunday

#### Scenario: A day late, by the calendar
- **WHEN** the same dishes go by the calendar
- **THEN** the next person has them on Saturday, in the app at once as in OpenTodo

#### Scenario: Not done yet
- **WHEN** the day passes and nobody did them
- **THEN** they stay with the same person
