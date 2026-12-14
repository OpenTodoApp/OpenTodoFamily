# Spec Delta

## Purpose

Ticking a chore without a network, and what happens when it returns.

## ADDED Requirements

### Requirement: A ticked chore is not lost

A tick that the server has not confirmed SHALL be kept on the device, also when the app is closed, and SHALL be sent when the app is open and the server answers. It SHALL finish the day that the person saw, once, however often it is sent.

#### Scenario: Closed too soon
- **WHEN** someone ticks a chore without a network, closes the app and opens it later with a network
- **THEN** the chore is done for everyone, for the day they saw

#### Scenario: The answer is lost
- **WHEN** the server finished a repeating chore but its answer never came, and the tick is sent again
- **THEN** only that day is done, and the next one is still to do

#### Scenario: Somebody was first
- **WHEN** somebody else finished the same day before the tick arrives
- **THEN** the chore stays done by that person, and nothing else changes

### Requirement: It counts from when it was done

A tick sent late SHALL be recorded at the time it was made. A time in the future, or more than seven days back, SHALL be brought to the nearest allowed time.

#### Scenario: The next morning
- **WHEN** a chore that repeats five days after the last time is ticked in the evening and sent the next morning
- **THEN** its next date is five days after the evening

### Requirement: Undo is honest

Undoing a tick that was never sent SHALL leave the chore as it was. Undoing one that the server may have received SHALL put the chore back there too, or SHALL say that it stays done.

#### Scenario: Changed their mind offline
- **WHEN** someone ticks a chore without a network and chooses Undo
- **THEN** the chore is to do, also after the network returns

### Requirement: The rest needs the network

Taking, passing on, moving, adding and changing a chore SHALL NOT wait for the network. If they cannot be sent, the app SHALL put them back and say so. A tick of a chore that was put back SHALL go with it.

#### Scenario: Taking without a network
- **WHEN** someone takes a chore without a network
- **THEN** it goes back to how it was, with a message
