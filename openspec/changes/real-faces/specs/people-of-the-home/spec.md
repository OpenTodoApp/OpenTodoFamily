# Spec Delta

## ADDED Requirements

### Requirement: A photo instead of a drawing

Whoever may change how a person is shown SHALL be able to choose a photo for them, move and enlarge it inside a circle with a finger, a mouse or the keyboard, and take it away again. It SHALL be shown wherever their drawing was. The app SHALL send only the cut square, without anything else the file says. A person without a photo, or whose photo cannot be loaded, SHALL have their drawing.

#### Scenario: A photo of oneself
- **WHEN** Ari chooses a photo, moves it and saves
- **THEN** every device of the home shows it beside what is Ari's, and Undo brings the drawing back

#### Scenario: Not a picture
- **WHEN** the file cannot be read as a picture
- **THEN** the app says so and nothing changes

#### Scenario: Somebody else's
- **WHEN** Sam, or a shared screen, tries to change the photo of Ari, who has an account
- **THEN** the server refuses

### Requirement: Photos stay in the home

The server SHALL give a photo only to a signed-in device, SHALL keep it sealed, and SHALL accept only a square JPEG of at most 512 pixels and 40 KB. Taking a person out SHALL delete their photo; Undo SHALL bring it back. Connecting someone to an account SHALL keep it.

#### Scenario: Without signing in
- **WHEN** somebody asks for the address of a photo without being signed in
- **THEN** they get nothing

#### Scenario: Taken out
- **WHEN** Bo is taken out of the home
- **THEN** the photo is gone from the server
