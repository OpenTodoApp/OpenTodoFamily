# Spec Delta

## Purpose

Lists that only some people of the home see, so that a surprise stays one.

## ADDED Requirements

### Requirement: Who sees it is chosen when it is made

A person SHALL be able to make a list with a name and choose only themselves, some people or everyone. Only themselves SHALL be the first choice. Things SHALL be added, ticked and undone as in Shopping.

#### Scenario: Only me
- **WHEN** Sam makes "Present for Ari" for themselves
- **THEN** it is there at once, without a password

#### Scenario: With someone
- **WHEN** Sam also chooses Noor
- **THEN** the app asks for Sam's OpenTodo password once, and Noor finds the list

#### Scenario: A wrong password
- **WHEN** the password is refused
- **THEN** nothing is made or shared, and the app says so

#### Scenario: Sharing stops halfway
- **WHEN** the connection drops after the first of two people got the list
- **THEN** it is taken back from them, Sam alone has the list, and trying again finishes it without a second list

#### Scenario: Another choice later
- **WHEN** Sam changes a list from everyone to only themselves, with the password
- **THEN** it goes from the other devices and from the shared screen

#### Scenario: Someone joins the home
- **WHEN** a person joined after a list was made for everyone
- **THEN** they get it the next time its maker signs in

#### Scenario: A double tap
- **WHEN** the button is tapped twice, or the request is sent again
- **THEN** there is one list

### Requirement: The others notice nothing

Whoever may not see a list SHALL find no trace of it: in answers, errors, counts and in the news that tells devices to look again. The owner of the workspace is no exception.

#### Scenario: Ari looks
- **WHEN** Ari, who owns the workspace, opens the app or asks the server for the list by its id
- **THEN** there is nothing, and the answer is the same as for a list that does not exist

#### Scenario: News
- **WHEN** Sam ticks something on that list
- **THEN** Ari's devices are not told that anything changed

### Requirement: The shared screen shows what is for everyone

The shared screen SHALL show a list only when it was made for everyone, also when the person who signed it in sees more. When the server does not know who sees a list, the shared screen SHALL NOT show it.

#### Scenario: Sam signed the tablet in
- **WHEN** the tablet was signed in with Sam's account
- **THEN** "Present for Ari" is not on it

#### Scenario: A list made in OpenTodo
- **WHEN** someone makes a list in OpenTodo and shares it with everyone there
- **THEN** it is on their phones and not on the shared screen

### Requirement: Lists have one place

Shopping SHALL be the first of the lists and open first, with the others beside it. Only who made a list SHALL be able to rename it, share it or remove it, and renaming and removing SHALL be undoable.

#### Scenario: A home with only Shopping
- **WHEN** nobody has made another list
- **THEN** Shopping opens with one tap, as before

#### Scenario: Someone else's list
- **WHEN** Ari opens the list that Sam made for everyone
- **THEN** Ari adds and ticks things, and is not offered to rename, share or remove it

### Requirement: Without a network

A person's lists SHALL be there without a network like Shopping, and what is added and ticked SHALL wait in the same way. Making, sharing and removing a list SHALL NOT wait.

#### Scenario: In the store
- **WHEN** Sam ticks the present without a network
- **THEN** it is saved when the network returns

#### Scenario: Sharing without a network
- **WHEN** Sam tries to share a list without a network
- **THEN** nothing is shared and the app says so

### Requirement: Sharing is closed unless signed in

The route that shares a list SHALL need a signed-in person and their password, SHALL count failed attempts like sign-in, and SHALL be refused on the shared screen.

#### Scenario: Signed out
- **WHEN** a request without a sign-in reaches it
- **THEN** it is refused, whether or not the list exists
