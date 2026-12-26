# Spec Delta

## Purpose

Keeps chores right in a school year with single days off, and in a school whose days go by number.

## ADDED Requirements

### Requirement: A single day off

Whoever may change chores SHALL be able to write a day without school with one date.

#### Scenario: A teachers' day
- **WHEN** Friday 5 February is written as a day off, and "Pack the school bag" skips the school holidays
- **THEN** done on Thursday 4 February, it comes back on Monday 8 February

### Requirement: The school's days go by number

Whoever may change chores SHALL be able to say, on their own device, how many days the school counts, from 2 to 10, and which
one today is, or the next school day. Monday to Friday SHALL count, and the days without school SHALL NOT.

#### Scenario: Over a weekend and a day off
- **WHEN** Thursday is Day 4 of 5, and Friday is a day off
- **THEN** Monday is Day 5 and Tuesday Day 1

#### Scenario: A day off written late
- **WHEN** today is Day 2, and today is then written as a day off
- **THEN** the next school day is Day 2

### Requirement: A chore on some of those days

In a home whose school counts its days, a chore SHALL be able to come back on some of them. It SHALL be on the next school day with one of
its numbers, also when the days off or the count change.

#### Scenario: Library books
- **WHEN** "Library books" goes with Day 3 and is done on Day 3
- **THEN** it comes back on the next Day 3, whatever weekday that is
