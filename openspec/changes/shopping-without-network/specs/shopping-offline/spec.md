# Spec Delta

## Purpose

A whole trip to the store without a network, with nothing lost and nothing pretended.

## ADDED Requirements

### Requirement: The app opens without a network

Once a person has used the app on a device over https, it SHALL open there without a network, show the home as it was last known, and say that it may be out of date. The shared tablet SHALL do the same.

#### Scenario: Opened between the shelves
- **WHEN** a person opens the app in a store without a signal
- **THEN** the list is there, with the line that it may be out of date

#### Scenario: Never signed in
- **WHEN** nobody has signed in on the device
- **THEN** the app says that the home does not answer, and shows nothing of any home

### Requirement: Shopping goes on

Without a network a person SHALL be able to add, tick, put back and move things to buy, and undo it. These changes SHALL survive closing the app, and SHALL be saved in order and once when the network returns, without being asked.

#### Scenario: A whole trip
- **WHEN** a person ticks ten things and adds one without a network, closes the app and opens it again at home
- **THEN** everyone sees the ten things ticked and the new one, each once

#### Scenario: A reply that got lost
- **WHEN** a change arrived but its answer did not, and it is sent again
- **THEN** it counts once

#### Scenario: Someone at home adds to the list
- **WHEN** another person adds bread while the first one is offline
- **THEN** once the network is back both see the bread, and what was ticked in the store stays ticked

#### Scenario: Both put milk on the list
- **WHEN** one person adds milk without a network and another adds it at home
- **THEN** there is one row for milk

### Requirement: Nothing else is pretended

A change to chores, areas or people made without a network SHALL go back and say that it was not saved.

#### Scenario: A chore ticked in the store
- **WHEN** a person ticks a chore without a network
- **THEN** the tick goes back and the app says so, and the shopping changes wait on

### Requirement: The copy belongs to the person

The copy on the device SHALL be removed when the person signs out. When the server has ended the sign-in, the home SHALL no longer be shown, and shopping changes still waiting SHALL be saved only after the same person signs in again.

#### Scenario: Another person signs in
- **WHEN** a different person signs in on the device
- **THEN** nothing of the first person's copy or waiting changes is used

### Requirement: The screen stays on in the store

While Shopping is open and was touched within the last five minutes, the screen SHALL stay on where the browser allows it.

#### Scenario: Looking for the tahini
- **WHEN** a person walks for two minutes with Shopping open
- **THEN** the list is still lit
