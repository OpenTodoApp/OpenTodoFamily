# Spec Delta

## Purpose

What the shared tablet shows when nobody is using it.

## ADDED Requirements

### Requirement: Readable from the door

After three minutes without a touch or a key, a shared screen of at least 600 pixels SHALL show the time, the day, the next appointment, the last planned meal, and each person with chores left today beside the first of them and how many more there are. It SHALL follow changes by itself. Settings SHALL show it at once when asked.

#### Scenario: From the door
- **WHEN** nobody has touched the tablet for three minutes
- **THEN** the time and who has what fill the screen

#### Scenario: All done
- **WHEN** no chore is left today
- **THEN** it says that all is done

#### Scenario: A personal device
- **WHEN** a phone or a computer is one person's
- **THEN** this never appears

### Requirement: Waking does nothing else

A touch or a key SHALL bring back the screen that was there, and SHALL NOT tick, open or change anything.

#### Scenario: Waking over a chore
- **WHEN** someone touches the resting screen where a chore would be
- **THEN** the app is back and no chore is done

### Requirement: On by day

A shared screen of at least 600 pixels SHALL stay on from 6:00 to 22:00 where the browser allows it. Settings SHALL be able to turn this off for that device.

#### Scenario: At night
- **WHEN** it is 22:00
- **THEN** the tablet may turn itself off as it would without the app

#### Scenario: Turned off
- **WHEN** someone turns it off in Settings
- **THEN** the tablet follows its own settings, also after a reload
