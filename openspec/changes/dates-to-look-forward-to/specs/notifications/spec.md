# Spec Delta

## ADDED Requirements

### Requirement: A birthday is told a week before

Phones with notifications on SHALL be told once, seven days before a birthday, that there is one, without saying whose. The person whose birthday it is SHALL NOT be told. It SHALL come at the hour of the daily one, or at nine where that is "Never".

#### Scenario: Time for a present
- **WHEN** Luce's birthday is in seven days, and Ari's phone has its daily hour
- **THEN** it says that there is a birthday in a week, also when Ari has no chores that day

#### Scenario: One's own
- **WHEN** it is Ari's own birthday in seven days
- **THEN** Ari's phone stays silent about it
