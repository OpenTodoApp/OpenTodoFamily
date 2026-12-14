# Spec Delta

## Purpose

Getting someone to an appointment and back.

## ADDED Requirements

### Requirement: Saying who

Whoever may change chores SHALL be able to choose, for an appointment, who drops off and who picks up: a person, anyone, or
nobody at all. The person whose calendar it is SHALL not be offered. Saving SHALL make one chore for each, on the day the
appointment begins or ends, and one Undo SHALL take all of it back. An appointment for the whole day in a calendar of nobody
SHALL offer nothing.

#### Scenario: The dentist
- **WHEN** someone says that Ari drops Bo off at the dentist's and anyone picks Bo up
- **THEN** Ari has one chore that day and "Who can?" has the other, each with the appointment's time

#### Scenario: A change of plan
- **WHEN** another person is chosen later, or nobody
- **THEN** the same chore changes hands, or goes, and none is there twice

#### Scenario: A role without chores
- **WHEN** someone's role may not change chores
- **THEN** they see who takes and who picks up, and cannot change it

### Requirement: It is seen at the appointment

The appointment SHALL say who drops off and who picks up, and SHALL ask when it is anyone's.

#### Scenario: In the kitchen
- **WHEN** Ari takes and nobody has said who picks up
- **THEN** the appointment says that Ari drops off, and asks who picks up

### Requirement: The chores follow

When an appointment moves to another day, its open chores SHALL move by as many days, without anyone having the app open. A
chore that someone moved meanwhile SHALL stay. An appointment that is not there any more SHALL leave its chores as they are.

#### Scenario: One of a series is called off
- **WHEN** this week's swimming lesson is cancelled, and next week's is not
- **THEN** its chores stay where they are

#### Scenario: A week later
- **WHEN** the dentist moves the appointment from Monday to Tuesday
- **THEN** both chores are on Tuesday
