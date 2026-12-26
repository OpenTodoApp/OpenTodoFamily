# Spec Delta

## Purpose

Shows what there is to eat where the home has put the meal in its day.

## ADDED Requirements

### Requirement: The dish on an appointment that is a meal

An appointment, of the home or of another calendar, whose title is the name of one of the home's mealtimes or a usual name for
it SHALL say the dish that is planned for that mealtime on that day, in Today and in the Calendar. One with nothing planned, and one whose title
says more, SHALL stay as it is.

#### Scenario: Dinner at half past six
- **WHEN** the calendar has "Dinner" at 18:30 and lasagne is planned for dinner
- **THEN** the appointment says "Lasagne" under "Dinner"

#### Scenario: Dinner with someone
- **WHEN** the calendar has "Dinner with Noor"
- **THEN** it does not say what is planned at home
