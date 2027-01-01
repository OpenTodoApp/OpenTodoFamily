# Spec Delta

## ADDED Requirements

### Requirement: Nothing behind the titles

Whoever may change people SHALL be able to turn off the picture at the top of each page, for the whole home, and to turn it on again. Turned off, no page SHALL have a picture behind its title, neither the home's own nor the drawn one, in the Android and iPhone apps too. The home's own picture SHALL be kept, and the tablet at rest SHALL stay as it is. It SHALL be on until a home turns it off. Undo SHALL put back what was there, and a second tap SHALL do the same as Undo. Offline it SHALL show at once on the device and reach the others later. A shared screen SHALL follow and SHALL NOT offer the choice.

#### Scenario: A plain home
- **WHEN** Ari turns the picture at the top off
- **THEN** every page on every device begins with its title, and nothing is behind it

#### Scenario: The kitchen at rest
- **WHEN** it is off, the home has a picture and nobody touches the tablet for three minutes
- **THEN** the picture still fills the screen

#### Scenario: Back again
- **WHEN** it is turned on again
- **THEN** the home's own picture is behind the titles, or the house and the hills when it has none
