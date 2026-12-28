# Spec Delta

## Purpose

The way from OpenTodo Family to the person's other apps of the family, and from them to it.

## ADDED Requirements

### Requirement: The person's other apps are one press away

On a person's own device the app SHALL show the person's other apps of the family, OpenTodo first: on a computer as icons at the foot of the rail, and where there is no rail as rows with icon and name at the top of Settings. Each SHALL be an ordinary link named after its app, with the host added when the same app is there twice. An app this version does not know SHALL be left out, and without another app there SHALL be nothing. The shared screen and a helper's link SHALL show none.

#### Scenario: On a phone
- **WHEN** Ari, who also has Read, opens Settings on a phone
- **THEN** OpenTodo and OpenTodo Read are rows under Ari's name, and each opens in the same tab

#### Scenario: On a computer
- **WHEN** Ari opens the app on a computer
- **THEN** the rail ends with the icons of OpenTodo and OpenTodo Read

#### Scenario: The kitchen tablet
- **WHEN** the device is the whole home's
- **THEN** it shows no other app, and nothing about Ari's is sent to it

#### Scenario: Signed out
- **WHEN** someone who is not signed in, or who came with a helper's link, asks the server for the apps
- **THEN** it refuses

### Requirement: The app is on each person's list

The server SHALL put the app's own address on the list in OpenTodo of each person who is signed in, when they sign in and open the app, when the address changes and once a day, with that person's token. When a person's last device is signed out, when they are taken out of the home and when the home is disconnected, it SHALL take the app off their list. None of this SHALL make signing in or out fail, and one the person removed in OpenTodo SHALL stay removed.

#### Scenario: Sam signs in
- **WHEN** Sam signs in and opens the app
- **THEN** OpenTodo and Read show OpenTodo Family to Sam, and to nobody else

#### Scenario: Signed out while OpenTodo is silent
- **WHEN** Sam signs out on the last device and OpenTodo does not answer
- **THEN** Sam is signed out, and can remove the app in OpenTodo's settings

### Requirement: The list is there without OpenTodo

The server SHALL keep the last list it read for a person, for as long as they are signed in, and SHALL show it when OpenTodo does not answer. An OpenTodo that has no such list SHALL be the only app shown, where a phone can open it.

#### Scenario: OpenTodo is away
- **WHEN** Ari opens the app while OpenTodo does not answer
- **THEN** the apps of the last list are there

#### Scenario: An OpenTodo from before the list
- **WHEN** OpenTodo has no list of apps
- **THEN** only OpenTodo is shown, and the rest of the app works as before
