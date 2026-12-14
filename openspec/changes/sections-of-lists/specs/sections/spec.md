# Spec Delta

## Purpose

The parts of a list, such as the aisles of the shop, as each home wants them.

## ADDED Requirements

### Requirement: Sections are the home's own

Whoever sees a list SHALL be able to add, rename, remove and reorder its sections, in Shopping and in every other list. The same sections SHALL be in OpenTodo. Two sections of one list SHALL NOT have the same name.

#### Scenario: An aisle of one's own
- **WHEN** a person adds the aisle "For the cat" and puts the biscuits in it
- **THEN** they are there for everyone, and go there by themselves next time

#### Scenario: A ready-made aisle with another name
- **WHEN** "Dairy and eggs" is renamed "Fridge"
- **THEN** milk that is added for the first time still goes there

#### Scenario: A suitcase
- **WHEN** a person adds "Clothes" to the list "Suitcase" and puts the socks in it
- **THEN** the socks are under "Clothes", and what has no section is last, under "Other"

#### Scenario: The same name
- **WHEN** a section gets a name that is there already
- **THEN** it is refused, and the app says why

#### Scenario: A list that someone may not see
- **WHEN** they ask the server to change its sections
- **THEN** the answer is the same as for a list that does not exist

### Requirement: Removing a section loses nothing

The things of a removed section SHALL stay on the list, under "Other". Undo SHALL bring the section back with its things, except those that were moved since.

#### Scenario: Removed and undone
- **WHEN** "Drinks" is removed with water in it, and that is undone
- **THEN** water was under "Other", and is in "Drinks" again

### Requirement: A start that does not come back

A new home SHALL start with nine aisles in Shopping. An aisle that was removed SHALL stay removed, also when setup runs again. A list that had sections before setup SHALL keep them as they are.

#### Scenario: Setup runs again
- **WHEN** "Frozen" was removed and setup runs again
- **THEN** there is no "Frozen"

### Requirement: The demo is the visitor's own

The demo SHALL say that its home is only the visitor's, and that it starts again every day. What one visitor does SHALL NOT be seen by another.

#### Scenario: Two visitors
- **WHEN** two people use the demo at the same time
- **THEN** neither sees what the other adds
