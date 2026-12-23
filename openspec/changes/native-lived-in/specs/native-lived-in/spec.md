## ADDED Requirements

### Requirement: The app's Today looks like the page's

On a phone, the app's Today SHALL show the house, the faces and the drawings that the page's Today shows, from what the
page sends.

#### Scenario: The house
- **WHEN** two chores are done today and the home has no picture of its own
- **THEN** the app's Today shows the house behind the day's name with two windows lit

#### Scenario: A home with its own picture
- **WHEN** the home has a picture of its own
- **THEN** the app's Today shows no house

#### Scenario: Faces
- **WHEN** Ari's face is a cat
- **THEN** the app draws the cat in Ari's colour, asleep at night and happy once all of Ari's chores are done

#### Scenario: Mine as tiles
- **WHEN** Ari has two chores today
- **THEN** they are two tiles in Ari's colour, each with its drawing, and a tap on the drawing ticks it

#### Scenario: All mine done
- **WHEN** Ari has done all of Ari's chores today
- **THEN** the app shows a calm card in Ari's colour that says so

### Requirement: The demo in the app

The apps' first screen SHALL offer the public demo, and the demo SHALL be drawn in the app as a home of one's own is.

#### Scenario: Tried first
- **WHEN** someone taps "Try the demo" on the app's first screen
- **THEN** the demo home opens with the app's own bar, Today and Shopping

#### Scenario: Then one's own
- **WHEN** they tap "Open another home" in the demo's settings
- **THEN** the app's first screen is back, to type their home's address

### Requirement: The apps' drawings are the page's

The drawings the apps carry SHALL be made from the page's drawings, and CI SHALL fail when they are not.

#### Scenario: A drawing changed on the web
- **WHEN** a drawing in `drawings.svg` changes and `drawings.json` is not made again
- **THEN** the `mobile.yml` check fails
