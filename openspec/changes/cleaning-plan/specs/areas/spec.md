# Spec Delta

## ADDED Requirements

### Requirement: A cleaning plan in three steps

Whoever may change chores SHALL be able to add rooms with what to clean in them: first which rooms, then what and how often, then who. Ready-made rooms SHALL propose things with a usual interval, and every proposal SHALL be possible to leave out or change. A room with any other name SHALL be possible too. The whole plan SHALL be one change with one Undo.

#### Scenario: A first plan
- **WHEN** someone chooses Kitchen and Bathroom, leaves out the oven, and confirms
- **THEN** both rooms are there with their other things, on every phone and in OpenTodo, and one Undo removes them all

#### Scenario: A room that is there already
- **WHEN** the home has an area called Kitchen without chores, and a plan has Kitchen
- **THEN** the things are added to that one, and Undo leaves it as it was

#### Scenario: Tapped twice
- **WHEN** the same plan reaches the server twice
- **THEN** every room and every thing is there once

#### Scenario: Without a network
- **WHEN** someone confirms a plan without a network
- **THEN** the app says so, and nothing is left half made

#### Scenario: Who may not
- **WHEN** a person whose role does not allow changing chores, or a shared screen, sends a plan to the server
- **THEN** it is refused, and they see no button for it

#### Scenario: Signed out
- **WHEN** a device that is signed out sends a plan
- **THEN** it is refused like any other change

### Requirement: The first days are spread

The first days of a plan SHALL be spread over the next four weeks, so that no day has much more to do than the others. A home SHALL be able to name one cleaning day; what comes back every week or more SHALL then always fall on it, in whole weeks. What comes back more often SHALL not be bound to it.

#### Scenario: Twelve things
- **WHEN** a plan has twelve things, none of them daily
- **THEN** today has at most two of them

#### Scenario: Saturday
- **WHEN** a home cleans on Saturday, and the fridge comes back about every month
- **THEN** it is on a Saturday every four weeks, also after it was cleaned on a Sunday

### Requirement: A room says how it is

Home SHALL say of each area with chores whether all is well or how many are to do. Opening it SHALL show its chores, the next one first, each with when it was last done, if ever, and how often it comes back. There a chore SHALL be possible to tick, also before its day, and whoever may change chores SHALL be able to change how often, and to add one by writing its name. No text SHALL blame anyone for what is late.

#### Scenario: When was that?
- **WHEN** the shower was cleaned five days ago, here or in OpenTodo
- **THEN** the Bathroom says so beside it

#### Scenario: More often
- **WHEN** something last done five days ago changes from every two weeks to every week
- **THEN** it comes back in two days, and Undo puts the old day back

#### Scenario: Before its day
- **WHEN** someone ticks a thing that is due in three days and comes back every week
- **THEN** it comes back a week from today

#### Scenario: On the shared tablet
- **WHEN** something that is anyone's is ticked in a room on the tablet
- **THEN** it asks who did it, as in Today

### Requirement: Chores follow who looks after the room

The chores of an area that go with it SHALL be anyone's when nobody looks after it, one person's when one does, and in turns when several do. Changing who looks after it SHALL change those chores, with one Undo. A chore that was given to somebody else SHALL stay theirs.

#### Scenario: Somebody joins
- **WHEN** Ari looks after the Bathroom and Bo is added
- **THEN** its things go round between Ari and Bo, and it is still Ari's turn

#### Scenario: Given on purpose
- **WHEN** the mirror in Ari's Bathroom was given to Sam, and Bo takes Ari's place
- **THEN** the mirror is still Sam's

#### Scenario: Handed over with turns
- **WHEN** Sam and Ari take turns in the Kitchen, and Sam hands it to Bo, who accepts
- **THEN** Bo has Sam's place in the turns

### Requirement: A room goes with or without its chores

Removing an area that has chores SHALL ask whether they go too or stay without an area.

#### Scenario: The guest room is gone
- **WHEN** someone removes a room with its chores
- **THEN** neither is in the app, and the chores are in OpenTodo's trash
