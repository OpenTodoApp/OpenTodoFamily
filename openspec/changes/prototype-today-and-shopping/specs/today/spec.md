# Spec Delta

## Purpose

The day's chores: on a phone, what is mine and what I could take; on the shared tablet, how the whole home is doing.

## ADDED Requirements

### Requirement: Today starts with what is mine

On a phone, Today SHALL show first the chores of the person using it, then the chores that are anyone's, then what comes later and belongs to others. A group with nothing in it SHALL NOT be shown.

#### Scenario: Opening the app
- **WHEN** a person with two chores opens Today on a phone
- **THEN** those two come first, without scrolling, and the chores that are anyone's come next

#### Scenario: Nothing to do
- **WHEN** nothing is left for today, for me or for anyone
- **THEN** the screen says so in one line and asks for nothing

### Requirement: People take chores

A chore that is anyone's SHALL offer one action, "I'll take it", which makes today's chore belong to the person using the app. It SHALL NOT make later occurrences theirs.

#### Scenario: Taking a chore
- **WHEN** a person taps "I'll take it" on a chore that is anyone's
- **THEN** it moves at once to their own chores, with a way to undo

#### Scenario: Two quick taps
- **WHEN** the person taps "I'll take it" twice quickly
- **THEN** the chore is taken once and nothing else changes

#### Scenario: A daily chore tomorrow
- **WHEN** a person takes a daily chore that is anyone's and finishes it
- **THEN** tomorrow's is anyone's again

### Requirement: Giving a chore back needs no reason

A person SHALL be able to say "I can't today" on their own chore. Today's chore becomes anyone's, later ones stay as they were, and the app SHALL NOT ask why or mark the person.

#### Scenario: I can't today
- **WHEN** a person chooses "I can't today" on a chore of theirs
- **THEN** it appears among the chores that are anyone's, with a way to undo and no mention of who gave it back

### Requirement: Ticking is immediate and forgiving

Ticking SHALL show at once, count once however many times it is tapped within a second, and offer Undo, which puts the chore back exactly as it was.

#### Scenario: A double tap
- **WHEN** a daily chore is tapped twice in a row
- **THEN** today's is done and tomorrow's is untouched

#### Scenario: Undo
- **WHEN** a person ticks a chore and chooses Undo
- **THEN** the chore is back with the same person, in the same place

### Requirement: Late is said calmly

A chore left from an earlier day SHALL say since when in plain words, in the colour of ordinary text. The app SHALL NOT use red, counts of late chores or lost streaks.

#### Scenario: A chore from yesterday
- **WHEN** a chore was due yesterday
- **THEN** it reads "from yesterday" and looks like the others

### Requirement: Done can be explained

A chore MAY carry a short "done means…" text. It SHALL be one tap away and never shown in the list itself.

#### Scenario: What counts as done
- **WHEN** a person opens "Kitchen" and it has such a text
- **THEN** they read what done means; a chore without one shows no empty place for it

### Requirement: The shared tablet shows the home

On the shared tablet, Today SHALL show a column for each person with chores and one for what is anyone's, readable from two metres. Ticking a chore that is anyone's SHALL ask who did it, with one tap on a face.

#### Scenario: Someone without a phone
- **WHEN** a person ticks a chore that is anyone's on the tablet and taps their own face
- **THEN** the chore is done and counts as theirs

#### Scenario: Walking away
- **WHEN** the question of who did it is left unanswered for ten seconds
- **THEN** it closes and the chore is as it was

### Requirement: Adding a chore takes three things

Adding a chore SHALL ask what, who and when, and only what SHALL be required: who starts as anyone and when starts as today.

#### Scenario: The shortest way
- **WHEN** a person types "Take out the glass" and confirms
- **THEN** a chore for today that is anyone's appears
