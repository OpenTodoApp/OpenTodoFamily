# Spec Delta

## ADDED Requirements

### Requirement: A home needs only Family

Family SHALL create a home with no OpenTodo server, from a name and a password, and keep the home's data itself.

#### Scenario: First person
- **WHEN** Sam opens a new Family, enters a name and a password and taps Create the home
- **THEN** Sam is on Today in a home with the first lists, and no address was asked for

#### Scenario: Tapped twice
- **WHEN** Sam taps Create the home twice
- **THEN** there is one home and one account

#### Scenario: Already created
- **WHEN** someone signed out asks to create the home after it exists
- **THEN** Family refuses and shows the way to sign in

### Requirement: A home on OpenTodo stays there

Updating Family SHALL leave a home that is connected to OpenTodo connected, with the same data and sign-ins, and ask for
nothing.

#### Scenario: Updated
- **WHEN** a home made by an earlier release is opened after the update
- **THEN** everyone is still signed in, Today shows what OpenTodo has, and nothing about it was copied or moved

#### Scenario: A new home on OpenTodo
- **WHEN** Sam chooses My home is on OpenTodo in the setup
- **THEN** the setup goes on as before this change

### Requirement: The home works the same in both places

Chores, areas, people, roles, lists, meals, recipes, appointments, dates, stars and rewards SHALL behave in a home of its own
as they do in a home on OpenTodo.

#### Scenario: A repeating chore
- **WHEN** Sam ticks a chore that comes back three days after it is done
- **THEN** it is done today by Sam, and its next day is in three days

#### Scenario: Turns
- **WHEN** Sam ticks a chore that Sam and Bo take in turns
- **THEN** the next one is Bo's, whether or not Bo has an account

#### Scenario: Undo
- **WHEN** Sam ticks a repeating chore and then taps Undo
- **THEN** the chore has its day and its holder back, and no day counts as done

#### Scenario: Ticked twice
- **WHEN** two devices tick the same day of a chore
- **THEN** it counts once

#### Scenario: Without a network
- **WHEN** Sam ticks a chore without a network and the network comes back
- **THEN** it is done once, at the time Sam ticked it

#### Scenario: On the shared tablet
- **WHEN** something changes on a phone
- **THEN** the shared tablet shows it without a reload

### Requirement: Nothing speaks of OpenTodo where there is none

A home of its own SHALL not show settings, messages or actions that need an OpenTodo server.

#### Scenario: Settings
- **WHEN** Sam opens Settings in a home of its own
- **THEN** there is no connection to OpenTodo and no calendar from elsewhere to add

#### Scenario: Appointments
- **WHEN** Sam adds an appointment in a home of its own
- **THEN** it is in the home's calendar as in any home

### Requirement: What is deleted can come back for a while

A home of its own SHALL keep what was deleted for thirty days and then remove it for good.

#### Scenario: Undo a deletion
- **WHEN** Sam deletes a list and taps Undo
- **THEN** the list is back with everything in it
