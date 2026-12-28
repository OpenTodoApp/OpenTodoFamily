# Spec Delta

## Purpose

Tells the kitchen what has been waiting, without blame.

## ADDED Requirements

### Requirement: The shared Today says since when a chore waits

Under a chore of an earlier day the shared tablet SHALL say since when, in the words and the ordinary colour of the phone. A chore
of today SHALL say nothing about its day.

#### Scenario: Left from yesterday
- **WHEN** the dishes of yesterday were not done
- **THEN** the tablet says "from yesterday" under them, with the room if they have one

#### Scenario: Due today
- **WHEN** a chore is due today
- **THEN** nothing about its day is under it
