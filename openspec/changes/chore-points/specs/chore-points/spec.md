# Spec Delta

## Purpose

A value for a chore and a count for each person, for homes that ask for it, without a contest.

## ADDED Requirements

### Requirement: Points are off until the home turns them on

Points SHALL be off in every home at first. Whoever may change people SHALL be able to turn them on and off in Settings,
on their own device, with Undo. While they are off, no screen, sheet, toast or notice SHALL mention points. Turning them
off SHALL keep the values and the finished chores as they are in OpenTodo, so that turning them on again shows the same
count. The shared screen and a helper SHALL NOT turn them on or off.

#### Scenario: Never turned on
- **WHEN** a home has never turned points on
- **THEN** no device shows a value, a count or a word about points

#### Scenario: Turned on
- **WHEN** Toni turns on "Points for chores" in Settings
- **THEN** the chore form on every device has "Points", and every phone and shared screen can open "Points"

#### Scenario: Turned off and on again
- **WHEN** Toni turns points off in March and on again in April
- **THEN** in between no device mentions them, and afterwards Bo's total is what it was plus what Bo did meanwhile

#### Scenario: Not allowed
- **WHEN** someone whose role does not allow changing people, the shared screen, a helper or anyone signed out sends the switch
- **THEN** it is refused and nothing changes

#### Scenario: OpenTodo cannot be reached
- **WHEN** Toni turns points on and OpenTodo does not answer
- **THEN** points stay off, and the app says it could not be done and to try again

### Requirement: A chore can have a value

With points on, whoever may change chores SHALL be able to give a chore a value, a whole number from 1 to 10, or none.
Every day of a repeating chore SHALL have the chore's value. A chore without a value SHALL give no points. Changing a
value SHALL NOT change the points of a day that is already done. The shared screen SHALL set a value only when everyone
in the home may change chores. Setting a value needs the network: without one it SHALL be put back with a message. Sent
twice, it SHALL be set once; Undo SHALL put back the value before.

#### Scenario: Set
- **WHEN** Ari gives "Clean the oven" 8 points and "Empty the dishwasher" 2
- **THEN** both show their value in the chore form on every device, and in OpenTodo as "Points"

#### Scenario: A repeating chore
- **WHEN** "Take the bins out" repeats every week and has 3 points
- **THEN** every week it gives 3 points to whoever does it

#### Scenario: Changed later
- **WHEN** Sam did the bins twice for 3 points, and Ari then changes the value to 5
- **THEN** Sam's count still has 6 for those two days, and the next time gives 5

#### Scenario: A child at the tablet
- **WHEN** Bo's role does not allow changing chores
- **THEN** the shared screen shows a chore's value and does not offer to change it, and a change sent from it is refused

#### Scenario: Without a network
- **WHEN** Ari sets a value on a phone without a network
- **THEN** the value goes back to what it was, with a message

### Requirement: Points go to whoever did the chore

When a chore with a value is done, its points SHALL go to the person the app names as having done it: on a person's own
phone themselves for a chore that is theirs or anyone's, and the holder of that day for a chore that is someone else's;
on the shared screen the person in whose column or "one at a time" it was ticked, or the person chosen in "Who did it?";
through a helper's link the helper; for a tick made in OpenTodo the person named on the chore, else the account that
ticked. A tick that names nobody SHALL give the points to nobody. A chore given back, skipped or not done SHALL give
none. Shopping, meals, dates and lists SHALL give none.

#### Scenario: One's own phone
- **WHEN** Sam takes "Hang the washing", 4 points, and ticks it
- **THEN** Sam's count has 4 more on every device

#### Scenario: The shared screen
- **WHEN** Bo, who has no account, ticks "Set the table", 2 points, in Bo's column on the kitchen tablet
- **THEN** Bo's count has 2 more

#### Scenario: Nobody says who
- **WHEN** a chore that is anyone's is ticked on the kitchen tablet and "Someone" is chosen
- **THEN** the chore is done and nobody's count changes

#### Scenario: For someone else
- **WHEN** Ari ticks Bo's "Feed the cat" on Ari's phone
- **THEN** the points are Bo's

#### Scenario: A helper
- **WHEN** Nonna opens her link, takes the bins and ticks them
- **THEN** the points are Nonna's, not those of Ari, who made the link

#### Scenario: A turn
- **WHEN** the bins go around Ari, Sam and Bo, it is Ari's turn, Ari gives them back and Sam takes and does them
- **THEN** the points are Sam's, and whose turn is next is as it would be without points

#### Scenario: A ride
- **WHEN** "Bring Kai to football" was given 2 points and Noor ticks it
- **THEN** Noor's count has 2 more; a ride nobody gave a value gives none

#### Scenario: Ticked in OpenTodo
- **WHEN** Sam completes "Water the plants", which is anyone's, in OpenTodo while nobody has this app open
- **THEN** Sam's count has its points the next time any device reads the home

#### Scenario: Offline
- **WHEN** Luce ticks a chore of 3 points on Sunday evening without a network, and the phone finds one on Monday
- **THEN** Luce's phone counts the 3 at once, every other device when the tick arrives, once, and they count for the week
  that ended on Sunday

#### Scenario: Twice
- **WHEN** a chore of 3 points is ticked twice in a row, or its tick is sent twice
- **THEN** the count gains 3

#### Scenario: Undone
- **WHEN** Luce ticks a chore and taps Undo
- **THEN** Luce's count is what it was before

### Requirement: A count for each person, and no contest

With points on, every phone and shared screen of the home SHALL be able to show, for each person of the home, their points of this week
(Monday to Sunday), of this month, and in total or since their count was started again. People SHALL stand in the order
the home set for the shared screen, never in the order of their points. No screen SHALL show a rank, a first or last
place, a difference between people, a chart, a streak, a sum for the home or an amount of money, and no text SHALL
compare one person with another. On a phone, Today SHALL have one row with the person's own points of the week, which
opens the sheet. The shared screen SHALL show no points on Today's columns or at rest; it SHALL show a person's points of
the week at the end of their chores, and open the same sheet on a tap. A helper's link SHALL receive and show only the
helper's own count.

#### Scenario: The sheet
- **WHEN** Kai opens "Points" on a phone, and the home's order is Bo, Kai, Ari
- **THEN** it shows Bo, Kai and Ari in that order, each with three numbers and their words, whoever has most

#### Scenario: Nothing yet
- **WHEN** Noor has done no chore with a value
- **THEN** Noor's row shows 0, 0 and 0, with no other mark

#### Scenario: A new week
- **WHEN** Monday begins by the server's clock
- **THEN** everyone's "this week" is 0, and month and total are unchanged

#### Scenario: The kitchen tablet
- **WHEN** Bo finishes the last chore in "one at a time" on the kitchen tablet
- **THEN** it says "All done, Bo" and Bo's points of the week; Today's columns and the tablet at rest show no number

#### Scenario: A helper looks
- **WHEN** Nonna opens her link in a home with points on
- **THEN** she sees her own count, and what the server sends her device has no count of anyone else

#### Scenario: Signed out
- **WHEN** a device that is not signed in asks for the home
- **THEN** it gets no count and no value

### Requirement: Nothing is taken away

A point SHALL leave a count only by Undo of the tick that gave it. No value SHALL be below 1, and no action SHALL take
points off. Removing a chore SHALL keep the points of the days it was done. Renaming a person without an account, or
giving them an account, SHALL keep their points. A person who leaves the home SHALL no longer be shown, and their
finished chores SHALL stay in OpenTodo.

#### Scenario: A chore is removed
- **WHEN** Ari removes "Rake the leaves" after Sam did it three times for 5 points
- **THEN** Sam's count still has those 15

#### Scenario: A new name
- **WHEN** Bo, who has no account and 40 points, is renamed "Bobo"
- **THEN** Bobo has 40 points

#### Scenario: Someone leaves and returns
- **WHEN** Luce is removed from the home and added again a month later
- **THEN** in between "Points" has no row for Luce, and afterwards Luce's total is what it was

### Requirement: A count can start again

Whoever may change people SHALL be able to start one person's count again, from that person's row in "Points", on their
own device, after being asked once. From then on that person's third number SHALL count from that moment and say since
when. Their week and month, everyone else's count and every finished chore SHALL stay as they are. Family SHALL NOT ask
or keep a reason or an amount. Undo SHALL put back the moment before. Sent twice, it SHALL start again once. It needs
the network. A tick made before that moment that arrives after it SHALL count after it. The shared screen and a helper
SHALL NOT start a count again.

#### Scenario: Started again
- **WHEN** Toni starts Bo's count again on 20 December, when Bo has 12 this week, 40 this month and 73 in total
- **THEN** Bo's row says 12 this week, 40 this month and 0 since 20 December, and nobody else's row changes

#### Scenario: Undo
- **WHEN** Toni taps Undo
- **THEN** Bo's row says 73 in total again

#### Scenario: A tick that was waiting
- **WHEN** Bo ticked a chore of 5 points on a phone without a network before Toni started the count again, and it
  arrives the day after
- **THEN** Bo has 5 since 20 December

#### Scenario: A tick undone afterwards
- **WHEN** Bo ticks a chore, Toni starts Bo's count again, and Bo then taps Undo
- **THEN** the chore is to do again, and Bo still has 0 since that moment

#### Scenario: Not allowed
- **WHEN** Kai, whose role does not allow changing people, the shared screen, a helper or anyone signed out sends it
- **THEN** it is refused and no count changes

#### Scenario: OpenTodo cannot be reached
- **WHEN** Toni starts Bo's count again and OpenTodo does not answer
- **THEN** Bo's count is unchanged, and the app says it could not be done and to try again

### Requirement: Readable in OpenTodo, with no way in of Family's own

A chore's value SHALL be readable in OpenTodo on the chore and on each of its finished days, together with who did it,
and when a count was started again on that person's entry. Family SHALL NOT offer a route, a token or a file of its own
for points to anything that is not its own app.

#### Scenario: Looked at in OpenTodo
- **WHEN** Ari opens the chores in OpenTodo
- **THEN** "Clean the oven" shows "Points: 8", and so does each day it was done, with who did it

#### Scenario: Changed in OpenTodo
- **WHEN** someone writes 5 in "Points" of a chore in OpenTodo
- **THEN** Family shows 5 the next time it reads the home; a value that is not a whole number from 1 to 10 counts as none

#### Scenario: Home Assistant
- **WHEN** a home wants its points on a Home Assistant dashboard
- **THEN** it reads them from OpenTodo with an OpenTodo token, as the guide says; asked without a sign-in of this app,
  Family answers that it is not signed in
