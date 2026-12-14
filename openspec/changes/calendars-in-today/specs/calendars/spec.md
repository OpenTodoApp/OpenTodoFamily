# Spec Delta

## Purpose

What the home's calendars say about today, where everyone looks.

## ADDED Requirements

### Requirement: Today says what there is

Today SHALL show the events of the home's calendars that touch this day: whole days first, then by time, each with its
time, its title, its place if it has one, and the face of the person whose calendar it is. Without events it SHALL show
nothing. A shared screen SHALL show the same.

#### Scenario: The dentist
- **WHEN** Bo's calendar has "Dentist" today at 15:30
- **THEN** everyone's Today, and the tablet in the kitchen, has "15:30 Dentist" with Bo's face

#### Scenario: Another time zone
- **WHEN** an event is written in the time of another place
- **THEN** it shows at the time it has where the device is

#### Scenario: Over midnight
- **WHEN** an event began yesterday and ends today at 10:00
- **THEN** today it says "until 10:00"

#### Scenario: Several days
- **WHEN** the school trip is from Monday to Wednesday
- **THEN** it shows as a whole day on each of the three, and not on Thursday

### Requirement: The home's calendars

In Settings a person SHALL be able to add a calendar by its address, with a name, and say whose it is or that it is
everyone's. A calendar that cannot be read SHALL NOT be added, and the app SHALL say so. Anyone with an account SHALL be
able to change whose it is; only the person who added it SHALL be able to rename and remove it, with Undo. A shared screen
SHALL offer none of this.

#### Scenario: A wrong address
- **WHEN** someone adds an address that has no calendar
- **THEN** the form says that nothing can be read there, and no calendar is added

#### Scenario: Someone else's
- **WHEN** Sam opens the calendar that Ari added
- **THEN** Sam can say whose it is, and cannot rename or remove it

### Requirement: The address is a secret

The app SHALL NOT show a calendar's address to anyone after it was added, nor keep it on this server or on a device.

#### Scenario: Looking for it
- **WHEN** Sam's phone reads the home
- **THEN** there is no address in what it gets

### Requirement: Nothing without OpenTodo

Where OpenTodo has no shared calendars, has them switched off or does not answer about them, the home SHALL work as before
and say nothing about calendars.

#### Scenario: An older OpenTodo
- **WHEN** the home is on OpenTodo 1.18.0
- **THEN** Today and Settings are as they were
