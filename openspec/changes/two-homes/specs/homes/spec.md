# Spec Delta

## Purpose

Who is where, for people who live in two homes.

## ADDED Requirements

### Requirement: Two homes are an option

A household SHALL have one home until someone who may change people turns on two and names them. Until then nothing about it SHALL be shown outside of that setting. Turning it off SHALL hide it everywhere and lose nothing.

#### Scenario: Never turned on
- **WHEN** a household does not use it
- **THEN** Home, Today, the calendar and the people's sheets have nothing about homes

#### Scenario: Off and on again
- **WHEN** someone turns it off, and on again a month later
- **THEN** the names and where everyone lives are as before

#### Scenario: Another name
- **WHEN** a home gets another name
- **THEN** everyone lives where they lived, also in what OpenTodo shows

### Requirement: Where someone lives

Each person SHALL be able to live in one home, in the other, in both, or have nothing said about it. For both, a rhythm SHALL come round again from a day on, and single days SHALL be changeable. Everyone SHALL be able to say it of themselves, and whoever may change people of anyone, each with one Undo.

#### Scenario: A week each
- **WHEN** Bo is in one home from Monday for a week, and then a week in the other
- **THEN** every second Monday Bo goes to the first one

#### Scenario: Holidays
- **WHEN** someone taps two days in a row
- **THEN** Bo is in the other home on those two days, and the rhythm goes on as if nothing had been changed

#### Scenario: On the kitchen tablet
- **WHEN** someone opens a person there
- **THEN** where they live cannot be changed

### Requirement: Who is where

Home SHALL show who is in which home today and until when. The calendar SHALL show for each day where those are who go between the two, and on the day they go, that they do. Today SHALL say it on the day before and on the day itself. A helper's link SHALL NOT be told any of it.

#### Scenario: The day before
- **WHEN** Bo goes to the other home tomorrow
- **THEN** Today says so, on the phones and on the kitchen tablet
