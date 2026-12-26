# Spec Delta

## ADDED Requirements

### Requirement: The same sky over every place

Behind the title of every place there SHALL be the sky of Today at that hour, and on its hills what the place is about. It SHALL be a picture only, hidden from screen readers, and the title SHALL read on it with a contrast of at least 4.5 to 1.

#### Scenario: From Today to Meals
- **WHEN** someone goes from Today to Meals in the evening
- **THEN** the evening sky is behind both titles, with a pot on the hill of Meals

#### Scenario: A home with a picture
- **WHEN** the home has chosen a picture
- **THEN** the picture is behind every title and there is no sky

### Requirement: Names of appointments on the kitchen tablet

In the week of the kitchen tablet, a common word such as "Appointment" SHALL NOT be cut in two.

#### Scenario: Seven days side by side
- **WHEN** the kitchen tablet shows a week with "Swimming" and "Appointment"
- **THEN** each is whole, on one line
