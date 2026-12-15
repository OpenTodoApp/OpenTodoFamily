# Spec Delta

## Purpose

The load of a home made visible and easy to hand over, without scores.

## ADDED Requirements

### Requirement: A person's part is not "help"

No text of Family, in any language it has, SHALL call what a person of the home does "help". "Help" SHALL be used only
for someone from outside the home who helps now and then.

#### Scenario: Checked
- **WHEN** the tests run
- **THEN** they fail if any English text has "help" or any Italian text has "aiut", other than those about the link for
  helping

### Requirement: A free chore is suggested to one person

From 12:00 on a day, each chore that is anyone's on that day and still free SHALL be suggested to one person: among those
of the home with an account who are not away and did not give it back that day, the one with the fewest chores done in
the last fourteen days; equal counts by the order of people on the kitchen tablet. With several free chores, each next
one SHALL go to the next such person. Only that person SHALL see the suggestion, on their own Today. No screen SHALL show
the count, that a chore was suggested to someone else, or that a suggestion was refused.

#### Scenario: Suggested
- **WHEN** at 12:30 "Take the bins out" is anyone's and free, and Sam did 3 chores in two weeks, Ari 11 and Noor 7
- **THEN** Sam's Today shows "Take the bins out" first in "Who can?", with "Can you take it?", "I'll take it" and "Not
  today"; Ari's and Noor's Today show it in "Who can?" as before, with nothing more

#### Scenario: Before midday
- **WHEN** it is 11:59
- **THEN** no chore is suggested to anyone

#### Scenario: Taken
- **WHEN** Sam taps "I'll take it"
- **THEN** the chore is Sam's for the day, as with Take, with Undo

#### Scenario: Not today
- **WHEN** Sam taps "Not today"
- **THEN** the suggestion goes from Sam's phone until the next day, the chore stays anyone's, and it is not suggested to
  anyone else that day

#### Scenario: Away
- **WHEN** Sam is away
- **THEN** nothing is suggested to Sam, and the next person is asked instead

#### Scenario: Many free chores
- **WHEN** three chores are free at midday, and Sam, Noor and Ari did 3, 7 and 11 chores
- **THEN** one is suggested to each of them, the first to Sam

#### Scenario: The shared screen
- **WHEN** a chore is suggested to Sam
- **THEN** the kitchen tablet shows the chore in "Who can?" as before, with nothing about Sam

#### Scenario: No notification
- **WHEN** a chore is suggested to Sam
- **THEN** no phone is told, and the daily notice does not count it as Sam's

### Requirement: Given back is not suggested back

A chore given back with "I can't today" SHALL become anyone's for that day, as before, and SHALL NOT be suggested to whoever
gave it back. Nobody SHALL be asked why.

#### Scenario: Given back
- **WHEN** Ari gives back "Hang the washing", which is Ari's turn, and Sam did fewest chores
- **THEN** at midday it is suggested to Sam, never to Ari, and the next time the turn is as it would have been

### Requirement: A room in turns

Whoever may change the home's chores SHALL be able to put a room in turns: the people, in order. Every Monday the next of
them SHALL hold the room, and their Today SHALL say it once. Passing the room by hand SHALL move the turn to whoever takes
it. Taking the room out of turns SHALL leave it with whoever holds it.

#### Scenario: Monday
- **WHEN** the kitchen is in turns for Ari, Sam and Noor, and Ari held it last week
- **THEN** on Monday Sam holds it, and Sam's Today says "This week the kitchen is yours" once

#### Scenario: Passed by hand
- **WHEN** Sam passes the kitchen to Noor on Wednesday, and Noor accepts
- **THEN** Noor holds it, and the next Monday it goes to Ari

### Requirement: The week, at a glance

From Sunday 18:00 to Monday 23:59, Today on the phone of each person with an account SHALL show the week of the home in a
card: a shape of doing and a shape of thinking, each in parts by person in their colours, with no number and no name
written; one sentence about the home, never about a person; "I'll take something" and "Thank you"; and a way to close
it. It SHALL NOT show on the shared screen. Nothing on it SHALL need to be done. Whoever may change the home SHALL be able
to turn it off for the home in Settings.

#### Scenario: Sunday evening
- **WHEN** Ari opens Family on Sunday at 19:00
- **THEN** the card is at the top of Today, and a screen reader says the shares in words, without numbers

#### Scenario: Closed
- **WHEN** Ari closes it
- **THEN** it does not come back to Ari's phone that week

#### Scenario: I'll take something
- **WHEN** Sam taps "I'll take something", and the kitchen weighed most
- **THEN** Sam is offered the kitchen with one tap, which asks whoever holds it, as any request

#### Scenario: Thank you
- **WHEN** Sam thanks Ari
- **THEN** Ari's Today says "Sam says thank you" the next time it opens, once, and no phone is told

#### Scenario: Off
- **WHEN** Toni turns the card off in Settings
- **THEN** no phone of the home shows it

#### Scenario: The tablet
- **WHEN** it is Sunday at 19:00
- **THEN** the shared screen shows nothing of it
