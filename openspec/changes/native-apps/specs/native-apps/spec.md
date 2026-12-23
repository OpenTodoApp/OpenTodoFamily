# Spec Delta

## Purpose

OpenTodo Family as an app on phones and tablets, with the web app as its only engine.

## ADDED Requirements

### Requirement: Found in the store, in by scanning

A person SHALL be able to install OpenTodo Family from the App Store or Google Play and join their home by scanning the code
shown on the shared tablet, without typing an address.

#### Scenario: A partner joins
- **WHEN** Ari installs the app and scans the code on the kitchen tablet
- **THEN** the app opens the home's sign-in, and Ari is on Today after signing in

#### Scenario: No tablet
- **WHEN** the home has no shared tablet
- **THEN** the person can type the address instead

#### Scenario: Not a Family server
- **WHEN** the code or the address leads to something that is not Family
- **THEN** the app says so and connects to nothing

### Requirement: The same home as on the web

Everything a native screen shows or changes SHALL be what the web app shows or changes, offline, on a double tap and on
Undo alike. The shared tablet SHALL show what everyone may see, as in the browser.

#### Scenario: Ticked offline
- **WHEN** Sam ticks milk in a shop without a network and closes the app
- **THEN** the tick reaches the home once when the network returns, as it does on the web

#### Scenario: Double tap
- **WHEN** Bo taps Done twice on the tablet
- **THEN** the chore is done once

#### Scenario: Undo
- **WHEN** Sam taps Undo after taking a chore
- **THEN** the chore is anyone's again, on the phone, on the tablet and in OpenTodo

### Requirement: Every native screen has a web one

A screen drawn natively SHALL also exist in the web app, and anything it cannot do SHALL open the web screen inside the
app.

#### Scenario: A recipe from the week of meals
- **WHEN** Sam taps a dinner on the native week
- **THEN** its recipe opens, as the web page, inside the app, and Back returns to the week

### Requirement: The home's tablet stays on

On a device chosen as the home's tablet, the screen SHALL stay on during the chosen hours and SHALL be dim at night.

#### Scenario: Morning
- **WHEN** it is 7:00 and nobody has touched the tablet for an hour
- **THEN** the tablet at rest is shown, screen on

#### Scenario: Night
- **WHEN** it is after the chosen hours
- **THEN** the screen is dark or dim, and one touch brings the app back

### Requirement: Told, without a third party

The app SHALL tell a person only the three things of `notifications`, with no details on a locked screen, and SHALL use no
service but the platform's own and the home's server.

#### Scenario: Daily, on an iPhone
- **WHEN** Ari's daily hour comes and chores of Ari's are open
- **THEN** Ari's iPhone says so on time, even with the app closed

#### Scenario: Asked, on an iPhone
- **WHEN** Sam asks Ari something
- **THEN** Ari's iPhone says so the next time iOS lets the app look, and the settings say it may take up to an hour
