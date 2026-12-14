# Spec Delta

## Purpose

The few things worth a notification, said without details.

## ADDED Requirements

### Requirement: Only three things are told

A person's phone SHALL be told when someone asks them to look after an area, when their own request is answered, and once a day when chores of theirs are open. It SHALL NOT be told anything else.

#### Scenario: Asked
- **WHEN** Sam asks Ari to look after the kitchen
- **THEN** within a minute Ari's phone says that someone asks something, and a tap opens the request

#### Scenario: Answered on the shared screen
- **WHEN** Bo, who has no account, accepts on the tablet what Sam asked
- **THEN** Sam's phone says that there is an answer

#### Scenario: Someone ticks, shops or makes a list
- **WHEN** anything else changes in the home
- **THEN** no phone is told

### Requirement: Never about something already settled

A notice SHALL be sent only if it is still true at that moment.

#### Scenario: Undo
- **WHEN** Sam undoes the request, or takes it back, within ten seconds
- **THEN** Ari's phone stays silent

#### Scenario: All done
- **WHEN** the daily hour comes and Ari's chores are done
- **THEN** Ari's phone stays silent

#### Scenario: Sent twice
- **WHEN** the same request reaches the server twice
- **THEN** one notice is sent

#### Scenario: OpenTodo is away
- **WHEN** OpenTodo does not answer at the daily hour
- **THEN** the server tries again within that hour, sends at most one, and after it none until the next day

### Requirement: No details

A notice SHALL NOT contain the name of a person, chore, area or list, nor a count, and the push service SHALL NOT be able to read it.

#### Scenario: A locked phone on the table
- **WHEN** a notice arrives
- **THEN** whoever reads it learns only that there is something to open

### Requirement: Each phone decides

Notifications SHALL be off until a person turns them on, on that phone, and SHALL end when they turn them off or sign out. The hour of the daily one SHALL be theirs to choose, "Never" included.

#### Scenario: Turning on
- **WHEN** Ari turns them on
- **THEN** a first notice arrives, and the settings show the hour

#### Scenario: It does not work
- **WHEN** the push service refuses the first notice
- **THEN** they stay off and the app says so

#### Scenario: iPhone in the browser
- **WHEN** Ari opens the settings in Safari on an iPhone, not from the Home Screen
- **THEN** the app says to add it to the Home Screen first

#### Scenario: Signed out
- **WHEN** Ari signs out, or signs this phone out from another device
- **THEN** it is told nothing more

#### Scenario: Someone else uses the phone
- **WHEN** Sam signs in on the phone where Ari had turned them on, and turns them on
- **THEN** it is told what concerns Sam only

#### Scenario: Without a network
- **WHEN** Ari turns them on without a network
- **THEN** nothing is turned on and the app says so

### Requirement: The shared screen has none

A shared screen SHALL NOT offer notifications, and the server SHALL refuse to send any there.

#### Scenario: The tablet asks
- **WHEN** the shared screen asks the server to turn them on
- **THEN** it is refused

### Requirement: The server writes only to push services

The routes SHALL need a signed-in person, and the server SHALL send only to the push services of known browsers.

#### Scenario: Not signed in
- **WHEN** a request without a sign-in reaches them
- **THEN** it is refused

#### Scenario: Another address
- **WHEN** a signed-in person gives an address inside the home network
- **THEN** it is refused, and nothing is sent there
