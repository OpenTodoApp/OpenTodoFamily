# Spec Delta

## Purpose

What a chore is made of, for whoever does not want to keep it in mind.

## ADDED Requirements

### Requirement: A chore can have steps

Whoever may change chores SHALL be able to give any chore up to 30 steps in order, change them and take them away, with one Undo. The form SHALL NOT show them until someone asks for them. A step written twice SHALL be kept once.

#### Scenario: Closing the home
- **WHEN** someone adds "Close the home" with the ready-made steps
- **THEN** the chore says how many are done, on every phone and on the tablet

#### Scenario: Changed halfway
- **WHEN** two steps are ticked and someone puts the steps in another order
- **THEN** the two are still ticked

### Requirement: Going through the steps

"One at a time" SHALL show one step after the other, and the chore's sheet all of them. The last step SHALL finish the chore, and Undo SHALL bring it back with the steps as they were.

#### Scenario: Two people
- **WHEN** Sam ticks two steps on a phone
- **THEN** the kitchen tablet goes on with the third

#### Scenario: Tapped twice
- **WHEN** a step is ticked twice
- **THEN** it is ticked, and the next one is not

#### Scenario: Without a network
- **WHEN** a step is ticked without a network
- **THEN** the phone shows it, and sends it later if that day of the chore is still open

### Requirement: Every day from the first step

A chore that repeats SHALL begin with none of its steps done, on every day.

#### Scenario: Next evening
- **WHEN** "Close the home" was finished yesterday
- **THEN** today none of its steps is ticked

#### Scenario: A phone that is behind
- **WHEN** a phone still shows yesterday and someone ticks a step there
- **THEN** today's steps stay as they are
