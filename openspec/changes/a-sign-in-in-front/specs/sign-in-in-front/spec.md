# Spec Delta

## Purpose

Lets people back in when something in front of the server asks for a sign-in of its own.

## ADDED Requirements

### Requirement: A sign-in in front of the server is shown

When something in front of the server answers with a sign-in, in place or at another address, the browser SHALL show it and not the
page the app kept, on the shared tablet too. Afterwards the app SHALL open as before.

#### Scenario: Opened the next morning
- **WHEN** the proxy's sign-in ended overnight and Ari opens the app
- **THEN** Ari sees the proxy's sign-in, and after it the home

#### Scenario: While the app is open
- **WHEN** the proxy's sign-in ends and the app asks the server for something
- **THEN** the page opens again and shows the sign-in

#### Scenario: The sign-in keeps failing
- **WHEN** the page comes back and the server's answers still do not
- **THEN** the page does not open again by itself within a minute

#### Scenario: Family's own sign-in ended
- **WHEN** the server itself says that Ari is signed out
- **THEN** the app shows its own sign-in, as before

### Requirement: No network is still no network

Without a network, or when the server is away, the app SHALL open with what it kept. A tick that met the proxy's sign-in SHALL be
kept and sent once afterwards, like one made offline.

#### Scenario: In the store
- **WHEN** there is no network
- **THEN** the shopping list opens as it was last seen

#### Scenario: A tick meets the sign-in
- **WHEN** Sam ticks a chore just after the proxy's sign-in ended
- **THEN** the chore is done once Sam has signed in again and the app is open
