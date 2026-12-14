# Spec Delta

## ADDED Requirements

### Requirement: Cleaning has a place in the bar

The bar SHALL have Cleaning before Meals, on every device. It SHALL show the chores of rooms and areas that are due, those of the next seven days, and all rooms and areas. Whoever may make the cleaning plan SHALL find it there. Home SHALL NOT show the rooms a second time.

#### Scenario: No plan yet
- **WHEN** a home has no rooms and someone who may change chores opens Cleaning
- **THEN** it offers to make the plan

#### Scenario: No plan, on the shared tablet
- **WHEN** a home has no rooms and the shared tablet opens Cleaning
- **THEN** it says that there is no plan yet, and offers nothing that would be refused

#### Scenario: All clean
- **WHEN** nothing of any room is due
- **THEN** it says that all is done for today, above the rooms

### Requirement: Cleaning is in Today too

A due chore of a room SHALL be in Today and in Cleaning. Ticking or taking it in one SHALL change it in the other.

#### Scenario: Ticked in Cleaning
- **WHEN** someone ticks "Shower" in Cleaning
- **THEN** it is done in Today as well, and one Undo brings it back in both

#### Scenario: A chore without a room
- **WHEN** "Take the bins out" belongs to no area
- **THEN** it is in Today and not in Cleaning

#### Scenario: Anyone's, on the shared tablet
- **WHEN** something that is anyone's is ticked in Cleaning on the tablet
- **THEN** it asks who did it, as in Today
