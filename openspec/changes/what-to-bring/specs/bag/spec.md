# bag

## ADDED Requirements

### Requirement: What to bring to an appointment

An appointment SHALL be able to have things to bring. They SHALL be a chore with one step for each thing, open the day before
the appointment, or on its day when that is today. It SHALL be of the person the appointment is for when that is one, and
otherwise anyone's.

#### Scenario: Swimming tomorrow

- **WHEN** someone adds "Swimming" on Tuesday for Bo, with "towel" and "goggles" to bring
- **THEN** on Monday Bo has the chore "Bag for Swimming" with two steps

#### Scenario: Nothing to bring

- **WHEN** someone empties what to bring
- **THEN** the chore is gone, and one Undo brings back it and what it had

#### Scenario: An app from before

- **WHEN** an app that does not know of bags changes the appointment
- **THEN** the bag stays

### Requirement: It goes along

The bag SHALL move with its appointment, unless someone gave it another day, and go to the trash with it. When the appointment
comes again, the bag SHALL be open for that time with nothing ticked, also when it was not finished.

#### Scenario: Every week

- **WHEN** swimming is every Tuesday and only the towel was packed for this one
- **THEN** once Tuesday is over the bag is open for next Monday, and the towel is not ticked

### Requirement: The bag for the other home

With two homes, someone whose days in each follow a rhythm SHALL be able to have a bag, open the day before each change.

#### Scenario: 2, 2 and 3 days

- **WHEN** Bo goes to the other home on Wednesday and back on Friday
- **THEN** Bo's bag is open on Tuesday, and then on Thursday

#### Scenario: No rhythm any more

- **WHEN** someone says that Bo now lives in one home
- **THEN** the bag is gone, and Undo brings it back
