# Spec Delta

## Purpose

One place for who is here, how the app is connected, and what can be chosen.

## ADDED Requirements

### Requirement: Who is signed in is visible

Every screen SHALL show the face of the person signed in, and it SHALL open Settings, which says their name and email. A shared screen SHALL show no person there.

#### Scenario: Sam picks up a phone
- **WHEN** the phone is signed in as Ari
- **THEN** Ari's face is at the top, and Settings says Ari's name and email

### Requirement: A device is for one person or for the whole home

Sign-in and setup SHALL NOT ask what the device is for: it starts as the person's own. In Settings a person SHALL be able to give it to the whole home at any time; what only they may see SHALL leave the device, and notifications SHALL end there. Giving it back to one person SHALL need a new sign-in, because anyone may be standing in front of it.

#### Scenario: A tablet for the kitchen
- **WHEN** Sam signs in on a tablet and chooses "The whole home" in Settings
- **THEN** it shows a column for each person, and Sam's own lists are gone from it

#### Scenario: Taken back
- **WHEN** someone chooses "Me" on that tablet
- **THEN** it asks them to sign in, and shows nothing of Sam's before

### Requirement: The connection can be seen

Settings SHALL show the home's name, the address of OpenTodo, its version and whether it answers, with a link to open it where a phone can.

#### Scenario: OpenTodo is away
- **WHEN** OpenTodo does not answer
- **THEN** Settings opens and says so

### Requirement: Signing in says where

The sign-in page SHALL name the OpenTodo whose account it asks for, when that has an address outside the server's own network of containers. Otherwise it SHALL say only "OpenTodo".

#### Scenario: A phone that was never here
- **WHEN** someone opens the sign-in page of a home at todo.example.com
- **THEN** it says "With your account at todo.example.com"

#### Scenario: A name only the server knows
- **WHEN** the server finds OpenTodo at "http://opentodo:8080" and no link was set
- **THEN** that name is in neither the page nor the answer

### Requirement: The address can be given and changed in the app

Setup SHALL ask for the address of OpenTodo when the server was started without one. A signed-in person SHALL be able to change it with a code from the server's log. The shared screen SHALL NOT offer it.

#### Scenario: OpenTodo moved
- **WHEN** Ari gives the new address and the right code
- **THEN** it is kept, and nobody has to sign in again

#### Scenario: Another OpenTodo
- **WHEN** the new address does not have this home
- **THEN** nothing changes and the app says so

#### Scenario: Not an OpenTodo, too old, or plain http on the internet
- **WHEN** such an address is given
- **THEN** nothing changes and the app says which of these it is

#### Scenario: A wrong code
- **WHEN** the code is wrong
- **THEN** nothing is sent to the new address

#### Scenario: Set on the server
- **WHEN** the server was started with the address in its settings
- **THEN** the app shows it, says where it is set, and refuses to change it

#### Scenario: Signed out
- **WHEN** a request without a sign-in reaches these routes
- **THEN** it is refused

#### Scenario: Without a network
- **WHEN** the phone has no network
- **THEN** nothing changes and the app says so

### Requirement: A home can be disconnected

With the same kind of code a person SHALL be able to disconnect the home. Everyone SHALL be signed out and setup SHALL start again; everything SHALL stay in OpenTodo.

#### Scenario: Another workspace
- **WHEN** Ari disconnects and goes through setup with another workspace
- **THEN** the app shows that one, and the first is untouched in OpenTodo

#### Scenario: Sent twice
- **WHEN** the request is sent again
- **THEN** it is refused, because nobody is signed in any more

### Requirement: Look and language are chosen per device

A person SHALL be able to choose light, dark or as the device, and the language. The choice SHALL stay after the app is closed.

#### Scenario: Dark tablet
- **WHEN** dark is chosen on a device set to light
- **THEN** the app is dark there, also after reopening, and other devices do not change

### Requirement: About and support

Settings SHALL show the version, and link to the source, the guide, where to report a problem, the community, Buy Me a Coffee and GitHub Sponsors. Nothing SHALL be loaded from those sites.

#### Scenario: The demo
- **WHEN** someone opens Settings in the demo
- **THEN** all of this is there, and the connection says that the demo has none
