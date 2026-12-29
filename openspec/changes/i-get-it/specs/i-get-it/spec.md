# Spec Delta

## Purpose

Lets people share out a list without ticking what is not done.

## ADDED Requirements

### Requirement: A thing on a list can be somebody's

Whoever sees Shopping, or another list that several people see, SHALL be able to say who gets an open thing, themselves or another
person with an account who sees that list, to change it and to take it back, with Undo. It SHALL be the assignee in OpenTodo. It
SHALL NOT tick the thing, give it a day, or change who sees the list.

#### Scenario: In the store
- **WHEN** Ari says that they get the milk
- **THEN** Sam sees Ari's face on the milk without doing anything, and the milk is still to get

#### Scenario: Somebody who does not see the list
- **WHEN** a list is shared with Sam only
- **THEN** nobody but its maker and Sam is offered

#### Scenario: Only my list
- **WHEN** nobody else sees a list
- **THEN** the app does not ask who

### Requirement: Nobody loses a thing without a word

When somebody else has said they get a thing since the screen showed it, the app SHALL leave it with them and say so.

#### Scenario: At the same moment
- **WHEN** Ari and Sam both see the milk as nobody's and say that they get it, Ari first
- **THEN** it is Ari's, and Sam is told that someone else has it now

### Requirement: The quick way stays quick

A tap SHALL put a thing in the cart, whoever has it, and adding things SHALL not ask who.

#### Scenario: Sam finds Ari's milk
- **WHEN** Sam taps the milk that is Ari's
- **THEN** it is in the cart

### Requirement: The next time starts with nobody

A ticked thing that is added again SHALL be nobody's. One that was ticked by mistake and is put back SHALL still be whose it was.

#### Scenario: Next week
- **WHEN** the milk that Ari got last week is put on the list again
- **THEN** it is nobody's

#### Scenario: The wrong one
- **WHEN** Sam ticks Ari's milk by mistake and puts it back
- **THEN** it is still Ari's

### Requirement: The apps on phones do it too

Shopping in the Android and iPhone apps SHALL show whose a thing is, and SHALL let the person say that they get it, or do not, also
with a screen reader.

#### Scenario: One hand
- **WHEN** Ari holds the milk
- **THEN** Ari's face is on it for everyone, and holding it again takes it away
