# Spec Delta

## Purpose

Lets a chore be there when it makes sense: today and not twice, in its months, at its time of day.

## ADDED Requirements

### Requirement: A missed day can be over

Whoever may change chores SHALL be able to say that a missed day of a chore is over at midnight. The chore SHALL then be open on
the first of its days from today on, with none of its steps done, for whoever had it. No star SHALL be taken and nothing
SHALL say that it was missed. This SHALL be offered for chores whose next day follows from the calendar, and be off at first.

#### Scenario: Feed the cat
- **WHEN** nobody fed the cat on Monday
- **THEN** on Tuesday it is there once, on phones and on the shared tablet, and once ticked it comes back on Wednesday

#### Scenario: Friday's school bag
- **WHEN** a chore of Monday to Friday was missed on Friday
- **THEN** it is not there on Saturday, and comes back on Monday

#### Scenario: A phone without a network
- **WHEN** Bo ticks Monday's on Monday without a network and the phone sends it on Tuesday
- **THEN** Monday is done, with its stars, and Tuesday's is still to do

#### Scenario: Ticked just after midnight
- **WHEN** a screen still shows Monday's and it is ticked on Tuesday, also twice
- **THEN** Tuesday's is done once, and Undo opens it again

### Requirement: Part of the year

A chore that repeats SHALL be able to be for some months of the year, from the first day of one to the last of another, also
over New Year. Outside them it SHALL wait for the first of its days in them.

#### Scenario: The lawn
- **WHEN** "Mow the lawn" is for April to October and is done at the end of October
- **THEN** its next day is in April

### Requirement: Time of day

A chore SHALL be able to be for the morning, the afternoon or the evening. Lists of today SHALL show them in this order, on
phones and on the shared tablet, then those for any time, and say it under the name.

#### Scenario: Nobody said
- **WHEN** no chore has a time of day
- **THEN** lists are in the order they had

### Requirement: No yes needed

Where some people's stars wait for a yes, a chore SHALL be able to say that it needs none. Its stars SHALL then count at once for
everyone.

#### Scenario: Brushing teeth
- **WHEN** Bo's stars wait, "Brush teeth" needs no yes, and Bo ticks it and "Make the bed" on the shared tablet
- **THEN** the stars of "Brush teeth" count, and those of "Make the bed" wait

### Requirement: Only whoever may change chores

A change of any of these SHALL go the way of every change to a chore.

#### Scenario: Signed out
- **WHEN** it is sent without a sign-in
- **THEN** it is refused and nothing changes

#### Scenario: Months that are none
- **WHEN** a month outside 1 to 12 or an unknown time of day is sent
- **THEN** it is refused and nothing changes
