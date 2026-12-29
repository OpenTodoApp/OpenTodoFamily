## ADDED Requirements

### Requirement: Time format is chosen per device

Settings SHALL offer 24-hour time and 12-hour time on personal devices and the shared tablet. The app SHALL default to
24-hour time and keep the chosen format after it is closed. Appointments, ride times, and the tablet clock SHALL use
that format. Selecting a format SHALL apply immediately without a network. Choosing the same format twice SHALL have the
same effect as choosing it once. A person SHALL be able to switch back in Settings.

#### Scenario: First visit
- **WHEN** the device has no saved format and shows an afternoon appointment
- **THEN** the time appears as 18:15

#### Scenario: Return to a device using 12-hour time
- **WHEN** someone chooses 12-hour time and later reopens the app on that device
- **THEN** an appointment at 18:15 appears as 6:15 PM in English, including on the shared tablet
- **AND** other devices keep their own format

#### Scenario: The week by person
- **WHEN** someone views the People calendar with 12-hour time selected
- **THEN** each person's appointment and ride times use 12-hour time
- **AND** entries are still ordered by time within each day

#### Scenario: The kitchen clock at noon and midnight
- **WHEN** the shared tablet uses 12-hour time
- **THEN** the clock shows 12:00 PM at noon and 12:00 AM at midnight in English
