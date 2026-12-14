# Spec Delta

## ADDED Requirements

### Requirement: The chores are in view

On a phone, Today SHALL show the day's events and meals as one line that opens and closes with a tap. The chores SHALL come right after it and after what asks for an answer. Dates SHALL come last, unless they are today or tomorrow: then they come first.

#### Scenario: A full home on a phone
- **WHEN** a home has a request, events, meals and dates, and a person with chores opens Today on a phone of 390 by 844
- **THEN** the first chore is in view without scrolling

#### Scenario: What the line says
- **WHEN** it is 9:00, Noor has a visit at 11:00, Toni cooks baked pasta for dinner and the glass is collected today
- **THEN** the line says the visit with its time and Noor, the pasta with Toni, and the glass

#### Scenario: Later that day
- **WHEN** the last event is over
- **THEN** the line no longer names it, and opening the day still shows it

#### Scenario: Nothing planned
- **WHEN** the day has no events and no meals planned
- **THEN** there is nothing to open, and the meals can be planned at once

### Requirement: Chores beside the day

On the shared tablet and on a computer, from 1024 pixels of width, Today SHALL show the chores beside the day, which is always open, with the dates below it.

#### Scenario: In the kitchen
- **WHEN** the same home opens Today on the shared tablet
- **THEN** the first chores and the events of the day are in view together, without scrolling

### Requirement: The next days are said once

The chores of the next seven days that belong to a room SHALL be in Cleaning and not in Today. Those without a room SHALL be in Today.

#### Scenario: Thursday
- **WHEN** "Shower" of the bathroom and "Call the school", without a room, are both for Thursday
- **THEN** Cleaning has the first among the next days, and Today the second

### Requirement: Again is asked with the rest

Adding a chore SHALL show how often it comes back without opening anything, starting from just once. In turns SHALL be offered as soon as it comes back.

#### Scenario: Every week
- **WHEN** a person adds "Bins" and chooses every week
- **THEN** the form offers turns, and the chore comes back every week
