# Spec Delta

## Purpose

The home's own colour and picture.

## ADDED Requirements

### Requirement: A colour for the home

Whoever may change people SHALL be able to choose one of ten colours in Settings. Every device SHALL follow within seconds, in light and dark. Text SHALL have a contrast of at least 4.5 to 1 in each. The colours that stand for people SHALL stay the same. A shared screen SHALL NOT offer the choice.

#### Scenario: Everyone follows
- **WHEN** Ari chooses Sky
- **THEN** Sam's phone and the kitchen tablet turn blue, and Undo turns them back

#### Scenario: Not allowed
- **WHEN** someone whose role may not change people, or a shared screen, asks for it
- **THEN** the server refuses

### Requirement: A picture of the home

Whoever may change people SHALL be able to choose a picture and take it away. It SHALL be behind the title of each screen, veiled so that the text reads over any picture, and SHALL fill the tablet at rest behind white text. The app SHALL scale it on the device and send nothing else the file says. Only signed-in devices SHALL get it. A picture that cannot be loaded SHALL leave the app as it is without one.

#### Scenario: In the kitchen
- **WHEN** the home has a picture and nobody touches the tablet for three minutes
- **THEN** the picture fills the screen, with the time and who has what on it

#### Scenario: Taken away
- **WHEN** the picture is taken away
- **THEN** it is gone from every device and from the server
