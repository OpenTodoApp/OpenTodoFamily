# Spec Delta

## Purpose

A value in stars for a chore and a count for each person, for homes that ask for it, without a contest.

## ADDED Requirements

### Requirement: Stars are off until the home turns them on

Each person's stars SHALL be off in every home at first. Whoever may change people SHALL be able to turn them on and off
in Settings, on their own device, with Undo. While they are off, no screen, sheet, toast or notice SHALL mention them,
and the server SHALL send no count. Turning them off SHALL keep the values and the finished chores as they are in
OpenTodo, so that turning them on again shows the same count. The shared screen and a helper SHALL NOT turn them on or
off.

#### Scenario: Never turned on
- **WHEN** a home has never turned stars on
- **THEN** no device shows a value, a count or a word about each person's stars

#### Scenario: Turned on
- **WHEN** Toni turns on "Count stars for chores" in Settings
- **THEN** the chore form on every device has "Stars", Today on every phone and computer has "Your stars", and the
  shared screen can open "Stars"

#### Scenario: Turned off and on again
- **WHEN** Toni turns stars off in March and on again in April
- **THEN** in between no device mentions them, and afterwards Bo's count is what it was plus what Bo did meanwhile

#### Scenario: Twice and Undo
- **WHEN** Toni turns stars on twice in a row, then taps Undo
- **THEN** they are on once, and after Undo off again

#### Scenario: Not allowed
- **WHEN** someone whose role does not allow changing people, the shared screen, a helper or anyone signed out sends the switch
- **THEN** it is refused and nothing changes

#### Scenario: OpenTodo cannot be reached
- **WHEN** Toni turns stars on the first time and OpenTodo does not answer
- **THEN** they stay off, and the app says it could not be done

### Requirement: A chore is worth stars

With stars on, whoever may change chores SHALL be able to give a chore a value from 1 to 10 stars. A chore without a
value SHALL be worth 1. Every day of a repeating chore SHALL have the chore's value. Changing a value SHALL NOT change the
stars of a day already done. A change of a chore that does not say its stars SHALL keep them. A value outside 1 to 10
SHALL be refused. Setting a value needs the network, as any change of a chore: without one it SHALL be put back with a
message. Sent twice, it SHALL be set once; Undo SHALL put back the value before.

#### Scenario: Set
- **WHEN** Ari gives "Clean the oven" 8 stars and "Empty the dishwasher" 2
- **THEN** both show their value in the chore form on every device, and in OpenTodo as "Stars"

#### Scenario: Nobody said
- **WHEN** a home turns stars on and its chores have no value
- **THEN** each is worth 1 star, also the days done before stars were on

#### Scenario: Changed later
- **WHEN** Sam did the bins twice for 3 stars, and Ari then changes the value to 5
- **THEN** Sam's count still has 6 for those two days, and the next time gives 5

#### Scenario: A child at the tablet
- **WHEN** Bo's role does not allow changing chores
- **THEN** the shared screen does not offer to change a chore's value, and a change sent from it is refused

### Requirement: Stars go to whoever did the chore

When a chore is done, its stars SHALL go to the person the app names as having done it: on a person's own phone
themselves for a chore that is theirs or anyone's, and the holder of that day for a chore that is someone else's; on the
shared screen the person in whose column or "one at a time" it was ticked, or the person chosen in "Who did it?";
through a helper's link the helper; for a tick made in OpenTodo the person named on the chore, else the account that
ticked. A tick that names nobody SHALL give the stars to nobody. A day skipped or not done SHALL give none. Shopping,
meals, dates and lists SHALL give none. The toast of a tick SHALL say how many stars it gave.

#### Scenario: One's own phone
- **WHEN** Sam takes "Hang the washing", 4 stars, and ticks it
- **THEN** the toast says "Hang the washing: done · 4 stars", and Sam's count has 4 more on every device

#### Scenario: The shared screen
- **WHEN** Bo, who has no account, ticks "Set the table", 2 stars, in Bo's column on the kitchen tablet
- **THEN** Bo's count has 2 more

#### Scenario: Nobody says who
- **WHEN** a chore that is anyone's is ticked on the kitchen tablet and "Someone" is chosen
- **THEN** the chore is done and nobody's count changes

#### Scenario: For someone else
- **WHEN** Ari ticks Bo's "Feed the cat" on Ari's phone
- **THEN** the stars are Bo's

#### Scenario: A helper
- **WHEN** Nonna opens her link, takes the bins and ticks them
- **THEN** the stars are Nonna's, not those of Ari, who made the link

#### Scenario: A turn
- **WHEN** the bins go around Ari, Sam and Bo, it is Ari's turn, Ari gives them back and Sam takes and does them
- **THEN** the stars are Sam's, and whose turn is next is as it would be without stars

#### Scenario: Ticked in OpenTodo
- **WHEN** Sam completes "Water the plants", which is anyone's, in OpenTodo while nobody has this app open
- **THEN** Sam's count has its stars the next time any device reads the home

#### Scenario: Offline
- **WHEN** Luce ticks a chore of 3 stars on Sunday evening without a network, and the phone finds one on Monday
- **THEN** Luce's phone counts the 3 at once, every other device when the tick arrives, once, and they count for the week
  that ended on Sunday

#### Scenario: Twice
- **WHEN** a chore of 3 stars is ticked twice in a row, or its tick is sent twice
- **THEN** the count gains 3

#### Scenario: Undone
- **WHEN** Luce ticks a chore and taps Undo
- **THEN** Luce's count is what it was before

### Requirement: A count for each person, and no contest

With stars on, every phone, computer and shared screen of the home SHALL be able to show, for each person of the home,
their stars of this week (from Monday), of this month, and in all. People SHALL stand in the order the home set for the
shared screen, never in the order of their stars. No screen SHALL show a rank, a first or last place, a difference
between people, a chart, a streak, a sum for the home or an amount of money, and no text SHALL compare one person with
another. Today on a phone and a computer SHALL have one row with the person's own stars of the week, which opens the
sheet. The native apps' Today SHALL show the same in the card of the day. The shared screen SHALL show no stars on
Today's columns or at rest; it SHALL show a person's stars of the week at the end of their chores, and open the same
sheet from the line under the columns. A helper's link SHALL receive and show only the helper's own count.

#### Scenario: The sheet
- **WHEN** Kai opens "Stars" on a phone, and the home's order is Bo, Kai, Ari
- **THEN** it shows Bo, Kai and Ari in that order, each with three numbers and their words, whoever has most

#### Scenario: Nothing yet
- **WHEN** Noor has done nothing since stars were turned on, and never before
- **THEN** Noor's card shows 0, 0 and 0, with no other mark

#### Scenario: A new week
- **WHEN** Monday begins by the server's clock
- **THEN** everyone's "this week" is 0, and month and in all are unchanged

#### Scenario: The kitchen tablet
- **WHEN** Bo finishes the last chore in "one at a time" on the kitchen tablet
- **THEN** it says "All done, Bo" and Bo's stars of the week; Today's columns and the tablet at rest show no number

#### Scenario: The app on a phone
- **WHEN** Sam opens the native app's Today
- **THEN** the card of the day has a line "Your stars" with Sam's stars of the week, and a tap opens the page's Today

#### Scenario: A helper looks
- **WHEN** Nonna opens her link in a home with stars on
- **THEN** she sees her own count, and what the server sends her device has no count of anyone else

#### Scenario: Signed out
- **WHEN** a device that is not signed in asks for the home
- **THEN** it gets no count and no value

### Requirement: Nothing is taken away

A star SHALL leave a count only by Undo of the tick that gave it. No value SHALL be below 1, and no action SHALL take
stars off. Removing a chore SHALL keep the stars of the days it was done. Renaming a person without an account SHALL
keep their stars. A person who leaves the home SHALL no longer be shown, and their finished chores SHALL stay in OpenTodo.

#### Scenario: A chore is removed
- **WHEN** Ari removes "Rake the leaves" after Sam did it three times for 5 stars
- **THEN** Sam's count still has those 15

#### Scenario: A new name
- **WHEN** Bo, who has no account and 40 stars, is renamed "Bobo"
- **THEN** Bobo has 40 stars

#### Scenario: Someone leaves and returns
- **WHEN** Luce is removed from the home and added again a month later
- **THEN** in between "Stars" has no card for Luce, and afterwards Luce's count in all is what it was

### Requirement: Readable in OpenTodo, with no way in of Family's own

A chore's value SHALL be readable in OpenTodo on the chore and on each of its finished days, together with who did it.
Family SHALL NOT offer a route, a token or a file of its own for stars to anything that is not its own app.

#### Scenario: Looked at in OpenTodo
- **WHEN** Ari opens the chores in OpenTodo
- **THEN** "Clean the oven" shows "Stars: 8", and so does each day it was done, with who did it

#### Scenario: Changed in OpenTodo
- **WHEN** someone writes 5 in "Stars" of a chore in OpenTodo
- **THEN** Family shows 5 the next time it reads the home; a value that is not a whole number from 1 to 10 counts as 1

#### Scenario: Home Assistant
- **WHEN** a home wants its stars on a Home Assistant dashboard
- **THEN** it reads them from OpenTodo with an OpenTodo token, as the guide says; asked without a sign-in of this app,
  Family answers that it is not signed in
