## ADDED Requirements

### Requirement: Today in the app on a phone

On a phone the app SHALL show the day's chores itself, with what the page sends, and SHALL do nothing to a chore but
tell the page what the person did.

#### Scenario: Ticked
- **WHEN** Ari taps the ring of "Water the basil" in the app's Today
- **THEN** it moves to "Done today" and a line says so, with Undo

#### Scenario: Undo
- **WHEN** Ari taps Undo on that line
- **THEN** "Water the basil" is back in its group

#### Scenario: Taken
- **WHEN** Ari taps "I'll take it" beside a chore that is anyone's
- **THEN** the chore is Ari's

#### Scenario: A chore's sheet
- **WHEN** Ari taps the name of a chore
- **THEN** its sheet opens in the page, and once it is closed the app's Today is back

#### Scenario: The rest of the day
- **WHEN** Ari taps the card of the day
- **THEN** the page's Today opens, with the week, requests and dates, until Ari leaves it

#### Scenario: A tablet
- **WHEN** the app runs on a tablet
- **THEN** Today is the page's, as in a browser
