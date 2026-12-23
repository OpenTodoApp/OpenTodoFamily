# Spec Delta

## ADDED Requirements

### Requirement: The house lights up

Today SHALL show a house at the top, under the name of the day and the date. One window SHALL be lit for each chore done today, whoever did it, up to all but one; when nothing of today is left, all SHALL be lit. The house SHALL say no number and no name, and SHALL start again each day. Offline, a tick lights its window at once; a double tap lights one; Undo puts it out.

#### Scenario: One more
- **WHEN** nothing is done yet and Ari ticks "Hang the washing"
- **THEN** one window is lit, and Undo puts it out

#### Scenario: Nothing left
- **WHEN** the last chore of today is ticked, or the day has none
- **THEN** every window is lit

#### Scenario: Time of day
- **WHEN** it is 18:00, or the device is in dark mode
- **THEN** the sky is that of the evening, or of the night

#### Scenario: The shared tablet
- **WHEN** the home opens Today on the shared tablet
- **THEN** the same house is at the top, with the same windows lit

#### Scenario: A home with a picture
- **WHEN** a picture of the home was chosen in Settings
- **THEN** the picture is at the top instead of the house

### Requirement: Faces and drawings

A person without a photo SHALL be shown as the drawing they chose, in their colour. Creatures SHALL have a face; things SHALL have none and SHALL be offered first. On Today a creature SHALL be happy when its person did something today and has nothing left, asleep from 22:00 to 6:00, and awake otherwise. No face SHALL show that something is missing. The shared tablet shows the same.

#### Scenario: My part is done
- **WHEN** Ari, a cat, ticks the last of their chores at 10:00
- **THEN** Ari's face is happy, at the top and beside "Your part is done"

#### Scenario: Someone who would rather not be an animal
- **WHEN** Sam chooses the leaf
- **THEN** it is shown without eyes, at any time

#### Scenario: Chosen before
- **WHEN** a home chose its drawings before this change
- **THEN** everyone has the same drawing and colour, drawn anew

## MODIFIED Requirements

### Requirement: Mine first, in my colour

On a phone and on a computer, Today SHALL show my chores of today first, after what asks for an answer: my name with how many are left, then one tile for each in my full colour. The upper part of a tile, with the drawing and a check, SHALL tick it; its title SHALL open it. When none are left and I ticked at least one today, a card in my colour SHALL say my part is done; what I did is under "Done today".

#### Scenario: Two left
- **WHEN** Ari has "Pick up the parcel" and "Hang the washing" today, nobody asks for anything, and Ari opens Today on a phone of 390 by 844
- **THEN** "Ari, 2 things left" is above two tiles in Ari's colour, both in view without scrolling

#### Scenario: The last one
- **WHEN** Ari ticks the last of them
- **THEN** the card says "Your part is done", the chore is under "Done today", and Undo brings it back

#### Scenario: The shared tablet
- **WHEN** the same home opens Today on the shared tablet
- **THEN** there are no tiles: each person has a column with a band in their full colour

### Requirement: Up for grabs

Chores of anyone's SHALL be under "Up for grabs", each a row with its picture, its title, its room and one button to take it. A chore suggested to me at midday SHALL come first with its question, as before. On the shared tablet a tap on one asks who did it, as before.

#### Scenario: Taking one
- **WHEN** Ari taps "I'll take it" on "Empty the dishwasher"
- **THEN** it becomes a tile of Ari's, and Undo gives it back to anyone
