# Spec Delta

## ADDED Requirements

### Requirement: One field for anything

The + of Today SHALL open one field. What is written there SHALL be shown, before it is added, as a chore, an appointment, things to buy or a meal, with the day, the hour, how often, the people and who takes them, as far as the sentence says. Only what this person may add SHALL be offered, and a helper SHALL see no +. Adding SHALL say what was added, with one Undo for all of it. Words SHALL be read on the device, in the language of the app, without any request.

#### Scenario: An appointment with a lift
- **WHEN** someone writes "dentist for Bo Thursday at 15:30, Kai takes them"
- **THEN** it shows an appointment "Dentist" for Bo on the next Thursday at 15:30 that Kai drops off, and Add makes the appointment and Kai's chore

#### Scenario: Things to buy
- **WHEN** someone writes "milk, 6 eggs and bread"
- **THEN** three things go on Shopping, each in its aisle

#### Scenario: The guess is wrong
- **WHEN** the sentence was read as a meal and someone taps Chore
- **THEN** it is a chore, and nothing they wrote is lost

#### Scenario: Not understood
- **WHEN** nothing in the sentence is known
- **THEN** it is a chore for today with the sentence as its name

#### Scenario: Something is planned there already
- **WHEN** Friday has a dinner and someone writes another one for Friday
- **THEN** it says which one it takes the place of, before it is added

#### Scenario: On the shared tablet
- **WHEN** someone writes "I cook" on the screen that everyone shares
- **THEN** nobody is named as the cook, as the screen does not know who writes

#### Scenario: Offline
- **WHEN** there is no connection
- **THEN** the sentence is read all the same; whether it can be saved follows the rules of what it becomes
