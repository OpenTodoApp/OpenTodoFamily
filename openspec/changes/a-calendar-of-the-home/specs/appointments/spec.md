# Spec Delta

## Purpose

The calendar that a home writes itself.

## ADDED Requirements

### Requirement: A home writes its appointments

Anyone in the home, also on the shared tablet, SHALL be able to add, change and remove an appointment, each with one Undo. It SHALL have a name and a day, and MAY have a time, a place, people, and a repetition of a week or two. Without people it SHALL be everyone's. A helper SHALL only read it.

#### Scenario: Boiler check
- **WHEN** someone adds "Boiler check" for Saturday at 9:00 and names nobody
- **THEN** every phone and the tablet have it on Saturday as everyone's, and so does OpenTodo

#### Scenario: Tapped twice
- **WHEN** the same new appointment reaches the server twice
- **THEN** it is there once

#### Scenario: Not an appointment
- **WHEN** one without a name, with a day or a time that does not exist, or for someone who is not in the home reaches the server
- **THEN** it is refused, and nothing changes

#### Scenario: Without a network or signed out
- **WHEN** someone adds one without a network, or with a device that is signed out
- **THEN** the app says so, and nothing is left half made

### Requirement: What repeats

An appointment that repeats SHALL be on each of its days, also those that are over. Changing or removing it SHALL change all of them, and the app SHALL say so before.

#### Scenario: Another weekday
- **WHEN** climbing is every Friday and someone moves one of them to Saturday
- **THEN** it is every Saturday

#### Scenario: The day after
- **WHEN** the day of an appointment is over
- **THEN** nothing is overdue in OpenTodo: what repeats is on its next day there, and the rest is ticked

### Requirement: Looking at the calendar

The calendar SHALL show the home's appointments, its dates and the calendars it reads, by week and by month. A phone SHALL show one day after the other, and the shared tablet and a computer seven days side by side. The colour SHALL be that of the person, and the name SHALL be written too.

#### Scenario: Next month
- **WHEN** someone goes to another month
- **THEN** it has the home's appointments at once, and those of the other calendars as soon as OpenTodo answers

#### Scenario: The other calendars do not answer
- **WHEN** OpenTodo does not give them
- **THEN** the calendar says so, and still shows the home's own

#### Scenario: Asked by a stranger
- **WHEN** a device that is signed out asks for the calendars of a month
- **THEN** it gets nothing

### Requirement: Who goes along

An appointment MAY say who drops off and who picks up, a person or anyone. The app SHALL ask only when someone wants to say it, whoever the appointment is for. Each SHALL be a chore on that day, which repeats, moves and disappears with the appointment.

#### Scenario: To the station
- **WHEN** Ari takes a train on Thursday and Sam says that they drop Ari off
- **THEN** Sam has that chore on Thursday, and the appointment says it

#### Scenario: Removed
- **WHEN** the appointment is removed
- **THEN** its chores are gone too, and one Undo brings all of it back
