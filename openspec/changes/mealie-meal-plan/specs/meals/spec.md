# Spec Delta

## ADDED Requirements

### Requirement: Meals planned in Mealie are changed there

While the meal plan from Mealie is on, a meal that came from Mealie SHALL NOT be changed, moved or cleared in Family, alone or with a day or a week, and suggestions SHALL count it as eaten on its day like any other.

#### Scenario: Clearing a week
- **WHEN** someone clears this week, and Mealie planned Thursday's dinner
- **THEN** Thursday's dinner stays, and the other meals of the days not over are cleared

#### Scenario: Moving a day
- **WHEN** someone moves Thursday, which has a dinner from Mealie, to Friday
- **THEN** Thursday's dinner from Mealie stays on Thursday

#### Scenario: Suggested
- **WHEN** baked pasta came from Mealie for dinner three weeks ago
- **THEN** it is offered for dinner as a dish that was eaten three weeks ago

#### Scenario: Switched off
- **WHEN** the meal plan from Mealie is switched off
- **THEN** the meals it brought can be changed here like any other
