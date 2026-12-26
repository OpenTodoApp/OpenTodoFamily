# Spec Delta

## ADDED Requirements

### Requirement: The house in Home

When the home has rooms, Home SHALL show them as one house, with the name of the home on its roof. Each room SHALL say in words how much there is to do, and open with one tap. Light SHALL only repeat what the words say, and nothing SHALL mark a room as late.

#### Scenario: A room in order
- **WHEN** nothing is left to do today in the bathroom
- **THEN** its light is on and it says so in words

#### Scenario: A home with no rooms yet
- **WHEN** the home has no rooms
- **THEN** Home shows its people and the way to Cleaning, without a house

### Requirement: Appointments before the rest

On a phone, Calendar SHALL show appointments larger than the meals and chores of the same day, in the colour of the one person they belong to.

#### Scenario: A day with both
- **WHEN** a day has the dentist for Bo, a lunch and two chores
- **THEN** the dentist is a full line in Bo's colour, and the others are small and below it

### Requirement: Others at a glance

On a phone, Today SHALL show for each other person with something to do up to three drawings of it, and no number. One tap SHALL open their list, and another close it.

#### Scenario: What Bo has
- **WHEN** Bo has the table to set
- **THEN** a plate stands beside Bo's name before anyone taps
