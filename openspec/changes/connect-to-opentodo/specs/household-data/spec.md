# Spec Delta

## Purpose

Chores, shopping, people and areas are the household's OpenTodo data, read and changed so that both apps always agree.

## ADDED Requirements

### Requirement: One chore, two apps

A chore taken, given back, ticked or added in either app SHALL be the same chore in the other. Taking a chore with an OpenTodo account SHALL assign it there.

#### Scenario: The thread
- **WHEN** a person takes a chore on their phone and later ticks it in OpenTodo
- **THEN** it was in their Today in OpenTodo, and the shared tablet shows it done

#### Scenario: Someone without an account
- **WHEN** a chore is ticked on the tablet as a person without an account
- **THEN** OpenTodo shows that person's name on the finished chore

### Requirement: A tick counts once

A tick SHALL apply to the day the person saw. The same tick sent again, or by two people at once through the app, SHALL complete that day only.

#### Scenario: Two people at once
- **WHEN** two people tick today's dishes in the app at the same moment
- **THEN** today's is done once, tomorrow's is open, and neither sees an error

#### Scenario: A reply that got lost
- **WHEN** the app sends a tick again because no reply came
- **THEN** nothing more is completed

### Requirement: Taking is for one day

Taking or giving back a repeating chore SHALL leave its later days as they were, however the chore is finished.

#### Scenario: Finished in OpenTodo
- **WHEN** a person takes today's chore, which is anyone's, and ticks it in OpenTodo
- **THEN** the next one is anyone's again within a minute, also when no one has the app open

### Requirement: Other devices follow

A change made in the app SHALL reach the other open devices within two seconds, and one made in OpenTodo within fifteen. A device that was asleep SHALL catch up when it is opened.

#### Scenario: The tablet in the kitchen
- **WHEN** someone ticks a chore on a phone
- **THEN** the tablet shows it without being touched

### Requirement: When OpenTodo cannot be reached

The app SHALL keep showing the last known state, marked as not up to date, and SHALL NOT pretend that a change was saved.

#### Scenario: A tick while OpenTodo is down
- **WHEN** a person ticks a chore and OpenTodo does not answer
- **THEN** the tick goes back and the app says it was not saved

### Requirement: Readable in OpenTodo

Everything the app writes SHALL make sense to a person reading it in OpenTodo: names instead of codes, and nothing hidden in a text.

#### Scenario: Leaving the app
- **WHEN** the household stops using the app
- **THEN** chores, shopping, people and who holds what are all still there to read and use in OpenTodo
