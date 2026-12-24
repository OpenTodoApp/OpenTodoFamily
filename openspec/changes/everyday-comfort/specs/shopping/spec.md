# Spec Delta

## ADDED Requirements

### Requirement: The word is finished

While someone writes in Shopping, up to a few things that begin that way SHALL be offered: first those the home has bought, then common ones in the language of the app, never one that is on the list already. A tap SHALL add it with the number that was written. Nothing SHALL be sent anywhere to find them.

#### Scenario: Two at once
- **WHEN** someone writes "salt, 2 wat" and taps water
- **THEN** salt and two of water are on the list, and the field is empty and ready

### Requirement: The field stays

Adding a thing SHALL NOT move the page, and the field SHALL stay in sight.

#### Scenario: Ten things
- **WHEN** someone adds one thing after the other
- **THEN** the field is where it was

### Requirement: Aisles side by side

Tiles SHALL follow each other without a new row for each aisle, with the name of an aisle above its first tile.

#### Scenario: Small aisles
- **WHEN** two aisles have one thing each
- **THEN** both are on the same row, each under its name
