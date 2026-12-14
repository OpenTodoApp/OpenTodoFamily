# Spec Delta

## Purpose

Who may change how the home is arranged, in the family's own words, for homes that want to say so.

## ADDED Requirements

### Requirement: Roles are the family's own

A role SHALL have a free name and say whether its people may change people and roles, and whether they may change chores and areas. A home SHALL start without roles and SHALL work the same when there are none. A new role SHALL be able to start from a ready-made one, which only fills in the form.

#### Scenario: A ready-made role
- **WHEN** a person adds a role, chooses "Guest" and changes its name or permissions
- **THEN** the role is made with what the form says, and nothing was made before that

#### Scenario: A home without roles
- **WHEN** nobody has made a role
- **THEN** everyone can do everything, and no screen of every day mentions roles

#### Scenario: A first role
- **WHEN** a person makes the role "Little ones" for Bo without any permission
- **THEN** Bo has it, and everyone else can do what they could before

#### Scenario: A role in use
- **WHEN** someone has a role
- **THEN** the role cannot be removed, so that nobody gains permissions by it

### Requirement: The server decides

A change that a person's role does not allow SHALL be refused by the server, and the app SHALL NOT offer it. Taking, giving back and ticking chores, shopping, answering a request and one's own drawing SHALL always be allowed.

#### Scenario: Someone who may not change chores
- **WHEN** a person whose role does not allow it sends a new chore, also without a network in between or sent twice
- **THEN** it is refused each time and nothing changes

#### Scenario: One's own role
- **WHEN** a person who may not change people tries to change their own role
- **THEN** it is refused

#### Scenario: A role that is gone
- **WHEN** a role was deleted in OpenTodo while someone had it
- **THEN** that person may change neither people nor chores until they get another role or none

### Requirement: Nobody is locked out

Whoever owns the workspace SHALL always be able to change everything, whatever their role.

#### Scenario: The owner takes a role without permissions
- **WHEN** the owner has such a role
- **THEN** they can still change people and roles

### Requirement: The shared screen does what everyone may do

The shared screen SHALL change chores only when everyone in the home may, because it does not know who stands there. It SHALL NOT change people, roles or areas.

#### Scenario: A child at the tablet
- **WHEN** one person's role does not allow changing chores
- **THEN** the tablet offers to tick chores and not to change or add them

### Requirement: Undo

Making, changing, giving and removing a role SHALL be undoable like any other change.

#### Scenario: The wrong person
- **WHEN** a role was given to the wrong person and Undo is tapped
- **THEN** that person has the role they had before, or none
