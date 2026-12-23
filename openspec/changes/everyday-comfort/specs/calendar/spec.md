# Spec Delta

## ADDED Requirements

### Requirement: Meals and chores

The week in Calendar SHALL show the meals and chores of each day after its appointments when Meals and chores is on: from the start on a phone, off on a wide screen until someone turns it on. The device SHALL remember it. Rides and bags belong to their appointment and SHALL NOT be repeated.

#### Scenario: Turned off
- **WHEN** someone turns it off and opens the app again
- **THEN** only appointments and dates are there

#### Scenario: Opening one
- **WHEN** someone taps a chore
- **THEN** the chore opens

### Requirement: Whose it is

An appointment that is open SHALL say whose it is, with faces and names.

#### Scenario: For two
- **WHEN** an appointment is for Bo and Luce
- **THEN** both are there before the time

### Requirement: The whole width

On a computer the week SHALL use the width and the height of the window.

#### Scenario: A large window
- **WHEN** the window is 1440 px wide
- **THEN** seven days fill it
