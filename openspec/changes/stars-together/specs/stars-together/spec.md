# Spec Delta

## Purpose

One goal for the whole home, filled by every chore done.

## ADDED Requirements

### Requirement: One goal, set by the home

Whoever may change the home's chores SHALL be able to set one goal: a name and how many stars it takes, with a suggested
number from the chores done in the last seven days. They SHALL be able to change it, and to stop it, with Undo. Without a
goal, no screen SHALL show anything about stars. The shared screen SHALL NOT set, change or stop a goal.

#### Scenario: Set
- **WHEN** Toni sets "Pizza night" in Home, and the home did 37 chores in the last week
- **THEN** Family suggests 35 stars, and after saving, every device shows a jar for "Pizza night" at 0 of 35

#### Scenario: No goal
- **WHEN** a home has never set a goal
- **THEN** no device shows a jar, a star or a word about them

#### Scenario: Not allowed
- **WHEN** someone who may not change chores tries to set a goal, or anyone signed out does
- **THEN** it is refused, nothing changes, and the app says they may not

#### Scenario: OpenTodo cannot be reached
- **WHEN** Toni saves a goal and OpenTodo does not answer
- **THEN** the goal is not shown as set, and the app says it could not be saved and to try again

### Requirement: Every chore done is one star

Each chore done since the goal was set SHALL add one star, whoever did it: people with an account, people without one and
helpers. A chore given back or not done SHALL add none. Undo of a tick SHALL take its star back. Shopping, meals and dates
SHALL NOT count.

#### Scenario: Ticked
- **WHEN** Bo ticks "Set the table" on the shared screen
- **THEN** the jar shows one star more on every device, and on the shared screen a star travels from the row to the jar

#### Scenario: Offline
- **WHEN** Ari ticks a chore on a phone without a network
- **THEN** the jar on that phone shows one more at once, and every other device when the tick arrives, once

#### Scenario: Twice
- **WHEN** a chore is ticked twice in a row
- **THEN** the jar gains one star

#### Scenario: Undone
- **WHEN** Luce ticks a chore and taps Undo
- **THEN** the jar has the stars it had before

### Requirement: The jar shows the home, never a person

The jar SHALL show the goal and how full it is, and SHALL NOT show, anywhere in Family, how many stars any person added,
a ranking or a history over time. On a phone it SHALL be one row at the end of Today's chores; on the shared screen a jar
under the columns, readable from a metre away; at rest, one line. With reduced motion, nothing SHALL move.

#### Scenario: Looked at closely
- **WHEN** Kai opens the goal on a phone
- **THEN** it shows "Pizza night", 23 of 35 and, for those who may, Change and Stop; it does not show who added what

### Requirement: Full, and had

When the jar is full, every device SHALL say so together. Whoever may change chores SHALL be able to say it was had, which
ends the goal, keeps it in OpenTodo as done, empties the jar and offers to set the next goal. Stars past the goal SHALL NOT
carry over.

#### Scenario: Full
- **WHEN** the 35th star goes in
- **THEN** the shared screen and every phone show "Pizza night: you did it", without a sound unless the home turned sounds on

#### Scenario: Had
- **WHEN** Toni taps "We had it"
- **THEN** the jar goes away on every device, and Toni is offered to set the next goal
