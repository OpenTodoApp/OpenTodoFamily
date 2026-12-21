# Spec Delta

## ADDED Requirements

### Requirement: Ingredients go to the list the home chose

When the home chose one of Mealie's lists, the ingredients of a dish SHALL go there instead of to Shopping, with the same sheet: each ingredient SHALL still be possible to leave out, and Undo SHALL take back what was added.

#### Scenario: Two left out
- **WHEN** baked pasta has five ingredients, two are left out, and Mealie's list is chosen
- **THEN** three go to Mealie's list, none to Shopping, and Undo takes the three away

#### Scenario: Family's list chosen
- **WHEN** the home chose Family's list
- **THEN** the ingredients go to Shopping as before, each in its aisle
