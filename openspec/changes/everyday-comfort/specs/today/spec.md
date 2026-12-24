# Spec Delta

## ADDED Requirements

### Requirement: Done is seen and reached

A chore to do SHALL show an empty circle, and a check only once it is done. The sheet of a chore that is due and has no steps SHALL offer Done as its main action.

#### Scenario: From the sheet
- **WHEN** someone opens "Hang the washing" and taps Done
- **THEN** it is done, with Undo

### Requirement: The day opens

On a phone, each appointment and meal in the line of the day SHALL open what it names.

#### Scenario: Dinner
- **WHEN** someone taps "Baked pasta"
- **THEN** the meal opens, with who cooks

#### Scenario: A helper
- **WHEN** a helper taps an appointment
- **THEN** nothing they may not change is offered

### Requirement: The next days are in Calendar

Today SHALL NOT have its own way to the next seven days, except for a helper, who has no Calendar.

#### Scenario: An old link
- **WHEN** someone opens a saved page of the seven days
- **THEN** it still opens
