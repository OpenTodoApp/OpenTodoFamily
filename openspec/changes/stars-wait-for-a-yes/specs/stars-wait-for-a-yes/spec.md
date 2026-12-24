# Spec Delta

## Purpose

Lets someone else confirm that a chore was really done before its stars count.

## ADDED Requirements

### Requirement: The home chooses whose stars wait

Whoever may change people SHALL be able to choose, on their own device, the people whose stars wait. They SHALL NOT choose
themselves, and someone whose stars wait SHALL NOT change the choice. When someone is no longer among them, their waiting
stars SHALL count.

#### Scenario: Nobody chosen
- **WHEN** a home has chosen nobody
- **THEN** every tick gives its stars at once and nobody is asked anything

#### Scenario: Taken off
- **WHEN** Bo has 3 stars waiting and Ari takes Bo off the list
- **THEN** Bo has the 3 stars

### Requirement: A tick waits, the chore does not

A chore ticked for someone whose stars wait SHALL be done at once for the home, its turns and its next day. Its stars SHALL
NOT count until someone says yes. When the one who ticks may say yes, on their own device, they SHALL count at once.

#### Scenario: On the kitchen tablet
- **WHEN** Bo ticks "Set the table" on the shared screen
- **THEN** it leaves Bo's column, the toast says that it waits for a yes, and Bo's count is as before

#### Scenario: Ticked by someone who says yes
- **WHEN** Ari ticks the same chore for Bo on Ari's phone
- **THEN** Bo has the stars

### Requirement: Someone else says yes

Whoever may change chores, and is not among those who wait, SHALL see what waits in Today on their own device and SHALL be
able to say yes to one or to all, or "Not yet", each with Undo. The shared screen and a helper's link SHALL NOT.

#### Scenario: Yes
- **WHEN** Ari says yes
- **THEN** the stars count for the day the chore was done

#### Scenario: Not yet
- **WHEN** Ari says "Not yet"
- **THEN** the chore is to do again, for Bo, and no star was given

#### Scenario: Not allowed
- **WHEN** Bo, the shared screen or a helper sends a yes
- **THEN** it is refused and nothing changes
