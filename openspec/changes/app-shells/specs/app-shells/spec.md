# Spec Delta

## ADDED Requirements

### Requirement: The app opens the home

The app SHALL open the home's own Family server, chosen at the first start, and SHALL keep every other address out of it.

#### Scenario: First start
- **WHEN** Ari opens the app for the first time and types the home's address
- **THEN** the app checks that the address is a Family server and opens its sign-in

#### Scenario: By the code
- **WHEN** Sam opens Settings on the kitchen tablet, and Ari scans its "Add a phone" code with the iPhone app
- **THEN** the app checks the address in the code and opens the home's sign-in

#### Scenario: Not Family
- **WHEN** the address answers but is not Family, or does not answer
- **THEN** the app says which, and keeps nothing

#### Scenario: Not encrypted
- **WHEN** the address is `http` and not on the home's own network
- **THEN** the app refuses it

#### Scenario: A link to elsewhere
- **WHEN** a recipe links to a website
- **THEN** it opens in the browser, not in the app

#### Scenario: The server is off
- **WHEN** the app opens and the server does not answer
- **THEN** the app says so, with Try again, and opens what it has once the server is back

### Requirement: Notifications in the app

A person SHALL be able to turn notifications on in the app's settings, and get the same three as in a browser, with no
service between the home's server and the phone.

#### Scenario: Turned on
- **WHEN** Ari turns notifications on in the app and allows them
- **THEN** a first one says that notifications will arrive here

#### Scenario: Daily
- **WHEN** Ari's hour is 8 and Ari has a chore open today
- **THEN** at 8 the phone says there is something today, even with the app closed and no network

#### Scenario: Done before the hour
- **WHEN** Ari finishes today's chores at 7
- **THEN** nothing is said at 8

#### Scenario: Asked
- **WHEN** someone asks Ari to take over an area
- **THEN** Ari's phone says so the next time the app looks, up to about half an hour on Android and longer on an iPhone

#### Scenario: Signed out
- **WHEN** the inbox is read without a sign-in
- **THEN** the server answers 401 and empties nothing

#### Scenario: The shared tablet
- **WHEN** the shared tablet asks for its inbox
- **THEN** the server refuses, as for every notification route

### Requirement: The tablet stays on in the app

The app SHALL keep the screen on exactly when the web app would in a browser that allows it.

#### Scenario: By day
- **WHEN** the tablet at rest is shown at 10:00 with "stays on" chosen
- **THEN** the screen does not turn off

#### Scenario: At night
- **WHEN** it is 23:00
- **THEN** the screen turns off as the device's settings say

### Requirement: The bar on a phone

On a phone the app SHALL show the home's places in the system's own bar at the bottom, and the page SHALL then show
none; on a tablet the page's rail SHALL stay.

#### Scenario: Opened
- **WHEN** Ari opens the app on a phone and taps Lists in the bar
- **THEN** Lists opens, the bar shows it as the open place, and the page shows no bar of its own

#### Scenario: A new chore
- **WHEN** Today is open in the app on a phone
- **THEN** the round + is beside the bar, and a tap on it opens a new chore

#### Scenario: In the person's language and look
- **WHEN** the page is in Italian and its look is dark while the phone's is light
- **THEN** the bar says "Oggi", "Liste" and the rest, in the page's dark colours

#### Scenario: Signed out
- **WHEN** the page leaves the home, to sign in again or because the server does not answer
- **THEN** the bar is gone

#### Scenario: A tablet
- **WHEN** the app runs on a tablet
- **THEN** the page's rail is shown, as in a browser
