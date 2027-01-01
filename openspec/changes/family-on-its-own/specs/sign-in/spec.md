# Spec Delta

## ADDED Requirements

### Requirement: Family's own accounts

In a home of its own a person SHALL sign in with their name and a password kept by Family.

#### Scenario: Right password
- **WHEN** Sam enters their name and password
- **THEN** Sam is on Today, signed in on this device

#### Scenario: Wrong name or password
- **WHEN** someone enters a name that does not exist, or a wrong password
- **THEN** the same message says that they do not match, and it counts as an attempt

#### Scenario: A shared tablet
- **WHEN** Sam signs in on the kitchen tablet and makes it the home's
- **THEN** it shows what everyone may see, as in a home on OpenTodo

### Requirement: Coming in with a link

Whoever may manage people SHALL be able to give a person of the home a link with which they choose a password, once and
within seven days.

#### Scenario: Someone who was there without an account
- **WHEN** Bo, who has chores and stars but no account, opens their link and chooses a password
- **THEN** Bo is signed in as the same Bo, with the same chores and stars

#### Scenario: Used or too old
- **WHEN** someone opens a link that was used, stopped or is older than seven days
- **THEN** Family says that it does not work any more and whom to ask, and shows nothing about the home

#### Scenario: Not allowed
- **WHEN** someone who may not manage people, or the shared tablet, asks for a link
- **THEN** Family refuses

### Requirement: A forgotten password

Family SHALL let a person back in without email: with a new link from someone who manages people, or with a code from the
server's log.

#### Scenario: Someone else helps
- **WHEN** Sam gives Bo a new link and Bo chooses another password
- **THEN** the old password does not work and Bo is signed out on every other device

#### Scenario: Nobody can get in
- **WHEN** the only person who manages people forgot their password and enters the code from the server's log
- **THEN** they choose a new one; a wrong code changes nothing

### Requirement: Changing the password

A person SHALL change their own password with the one they have, never on the shared tablet.

#### Scenario: Changed
- **WHEN** Sam enters the current password and a new one of at least 10 characters
- **THEN** the new one works, the old one does not, and Sam's other devices are signed out
