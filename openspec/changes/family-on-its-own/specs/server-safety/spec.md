# Spec Delta

## ADDED Requirements

### Requirement: Passwords cannot be read back

Family SHALL keep only a slow, salted hash of a password, and SHALL never write a password, a link or a code for one person
to a log or an answer after it was made.

#### Scenario: A copy of the database
- **WHEN** someone gets a copy of the database
- **THEN** it has no password and no link that can be used

### Requirement: A person's own lists are theirs

In a home of its own the server SHALL decide for every read and change whether the person may see the list.

#### Scenario: A list that is someone else's
- **WHEN** Sam, who manages the home, asks for a list that Bo shares with nobody
- **THEN** the answer is the same as for a list that does not exist

#### Scenario: The shared tablet
- **WHEN** the shared tablet reads the home
- **THEN** it gets only the lists that are for everyone

#### Scenario: Signed out
- **WHEN** a request without a sign-in asks for anything about the home
- **THEN** Family refuses and says nothing about it
