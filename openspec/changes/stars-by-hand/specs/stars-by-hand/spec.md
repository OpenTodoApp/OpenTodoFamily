# Spec Delta

## Purpose

Counts what someone did that was on no list, and puts right what was counted wrong.

## ADDED Requirements

### Requirement: Stars given by hand

With stars on, whoever may say yes to the stars of others SHALL be able to give a person 1 to 10 stars, saying what for. They
SHALL count at once, also for rewards, and what it was for SHALL be among what is done today.

#### Scenario: The dishwasher
- **WHEN** Sam gives Bo 2 stars for "Emptied the dishwasher"
- **THEN** Bo has 2 more stars this week, this month, in all and to spend, and Today says that Bo did it

#### Scenario: On the kitchen tablet
- **WHEN** the stars are opened on a shared screen, with a helper's link, or by someone whose own stars wait
- **THEN** there is no way to give or take back, and the server refuses it

### Requirement: Stars taken back by hand

The same people SHALL be able to take back 1 to 10 stars, saying why. It SHALL NOT take more than the person has to spend, or has in all in a home
without rewards. A count SHALL never be below zero. The reason SHALL stand under the person's stars until the month ends. The app
itself SHALL never take stars.

#### Scenario: Counted twice
- **WHEN** Sam takes 2 stars back from Bo for "Counted twice"
- **THEN** Bo has 2 fewer, and "Counted twice" stands under Bo's stars

#### Scenario: More than there are
- **WHEN** Bo has 1 star to spend and Sam takes back 2
- **THEN** nothing changes, and Sam reads that there are not enough
