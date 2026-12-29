# Spec Delta

## Purpose

Lets whoever sees a list put a wrong word right.

## ADDED Requirements

### Requirement: A thing on a list can get another name

Whoever sees a list other than Shopping SHALL be able to rename the things on it that are still to do, also on the shared tablet
when the list is for everyone. The thing SHALL keep its section and its place. Saving the same name twice SHALL change
nothing more. Undo SHALL bring the earlier name back. Without a network the change SHALL wait on the device and be sent later.

#### Scenario: A wrong word
- **WHEN** a person opens "3 shirts" on the list "Bags", writes "4 shirts" and saves
- **THEN** everyone who sees the list sees "4 shirts" in the same place, and OpenTodo does too

#### Scenario: A name that is there already
- **WHEN** the new name is that of another thing on the list
- **THEN** it cannot be saved, and the app says why

#### Scenario: A list that someone may not see
- **WHEN** they ask the server to rename a thing on it
- **THEN** the answer is the same as for a thing that does not exist

#### Scenario: A helper's link
- **WHEN** a device with a helper's link asks the server to rename a thing
- **THEN** it is refused
