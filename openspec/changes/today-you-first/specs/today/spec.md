# Spec Delta

## ADDED Requirements

### Requirement: Mine first, in my colour

On a phone and on a computer, Today SHALL show my chores of today first, after what asks for an answer, on a card in my colour with my face and how many are left. When none are left and I ticked at least one today, the card SHALL say my part is done; what I did is under "Done today".

#### Scenario: Two left
- **WHEN** Ari has "Pick up the parcel" and "Hang the washing" today and opens Today on a phone of 390 by 844
- **THEN** a card in Ari's colour says "Yours today" and "2 things left", and both chores are in view without scrolling

#### Scenario: The last one
- **WHEN** Ari ticks the last of them
- **THEN** the card says "Your part is done", the chore is under "Done today", and Undo brings it back

#### Scenario: The shared tablet
- **WHEN** the same home opens Today on the shared tablet
- **THEN** there is no "Yours" card: each person has a column with a band in their colour

### Requirement: The picture is the tick

Every chore of Today SHALL show its picture in the colour of whose it is, or the home's pale green when it is anyone's, and a tap on the picture SHALL tick it. A double tap SHALL tick it once. Offline, the tick is kept and sent later, as before.

#### Scenario: Ticking by the picture
- **WHEN** Ari taps the picture of "Hang the washing"
- **THEN** it fills with a check for a moment, the chore is done, and the message offers Undo

### Requirement: The day as pills

On a phone, Today SHALL show the next event that is not over, the meal still to come and what lasts all day as pills in one line, without anything to open. With no event and no meal planned, the meals to plan SHALL be offered as before.

#### Scenario: What the pills say
- **WHEN** it is 9:00, Noor has a visit at 11:00, Toni cooks baked pasta for dinner and the glass is collected today
- **THEN** one pill says the visit with 11:00 and Noor's face, one the pasta with Toni's, and one the glass

### Requirement: Up for grabs

Chores of anyone's SHALL be under "Up for grabs", each with its picture, its title, its room and one button to take it. A chore suggested to me at midday SHALL come first with its question, as before. On the shared tablet a tap on one asks who did it, as before.

#### Scenario: Taking one
- **WHEN** Ari taps "I'll take it" on "Empty the dishwasher"
- **THEN** it moves to Ari's card, and Undo gives it back to anyone

### Requirement: Everyone else behind faces

Other people's chores of today SHALL be under "Everyone else" as a row of faces of those who have some, in the home's order; the chores of the chosen face SHALL be shown below. No count, ring or order SHALL say who has more.

#### Scenario: Looking at Luce
- **WHEN** Ari taps Luce's face
- **THEN** "Feed the cat" is shown, and it can be ticked

### Requirement: Columns that wrap

On the shared tablet the columns of people SHALL wrap to a new row instead of scrolling sideways, and a title SHALL wrap between words.

#### Scenario: Four people in the kitchen
- **WHEN** Bo, Luce, Ari and Kai have chores and the tablet is 1180 pixels wide
- **THEN** their columns are all in view, and "Go with Noor to the appointment" breaks only between words
