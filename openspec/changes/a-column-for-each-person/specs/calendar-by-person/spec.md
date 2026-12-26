# Spec Delta

## Purpose

Shows at a glance who has what, and when.

## ADDED Requirements

### Requirement: A column for each person

In a home of two or more, the calendar SHALL offer the week with a row for each day and a column for each person, on phones,
on the shared tablet and on a computer. An appointment SHALL be in the column of each person it is for, and say who else it
is for. What is for the whole home SHALL be there once, across the columns. The names and the days SHALL stay in sight
while someone scrolls.

#### Scenario: Two at the cinema
- **WHEN** an appointment is for Luce and Ari
- **THEN** it is in both columns, each with the face of the other

#### Scenario: Boiler check
- **WHEN** an appointment names nobody
- **THEN** it is across the columns of that day, and in nobody's

#### Scenario: On a phone
- **WHEN** Kai opens it on their own phone, in a home of six
- **THEN** Kai's column is the first, and the others are a swipe away

#### Scenario: On the shared tablet
- **WHEN** a home of six opens it on the kitchen tablet
- **THEN** all six columns are there, in the order of the shared screen

### Requirement: Who goes along is busy too

Whoever drops someone off or picks them up SHALL have it in their own column, at its time and different to look at from an
appointment of theirs. When it is still anyone's, the appointment SHALL ask who.

#### Scenario: Taken to an appointment
- **WHEN** Noor has an appointment at 11:00 and Kai drops Noor off
- **THEN** Kai's column says at 11:00 that they drop Noor off

### Requirement: Adding where there is room

A tap on an empty place SHALL open a new appointment for that person on that day, and a tap on the day one for everyone.
What happens without a network, on a second tap and on Undo SHALL be as in the other views. A helper SHALL not have the
calendar, as before.

#### Scenario: Thursday, for Luce
- **WHEN** someone taps the empty place of Luce on Thursday
- **THEN** the new appointment already says Luce and Thursday

### Requirement: Meals and chores beside it

Meals and chores SHALL be hidden at first, and each device SHALL keep its choice. When shown, each SHALL be in the column of
whoever cooks or has it, and across the columns when it is nobody's.

#### Scenario: Setting the table
- **WHEN** someone turns on meals and chores, and Bo has to set the table on Wednesday
- **THEN** it is in Bo's column on Wednesday
