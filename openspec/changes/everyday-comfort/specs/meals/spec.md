# Spec Delta

## ADDED Requirements

### Requirement: This week begins with today

On a phone the days before today SHALL be folded, one tap away, and the meal shown large SHALL NOT be repeated in the row of today.

#### Scenario: Wednesday
- **WHEN** it is Wednesday
- **THEN** the first row is Wednesday, and Earlier this week opens Monday and Tuesday

### Requirement: One button per row

A row SHALL have one button, and whoever cooks in a column of their own. Another meal for a day SHALL be behind the ⋯ of that day.

#### Scenario: A second dish
- **WHEN** someone opens ⋯ of Friday
- **THEN** it offers to add a meal

### Requirement: Ideas on a wide screen

The table of the week SHALL offer an idea for a coming day without its main meal, with Yes.

#### Scenario: On the tablet
- **WHEN** Friday has no dinner and someone taps Yes
- **THEN** the dish is planned, with Undo
