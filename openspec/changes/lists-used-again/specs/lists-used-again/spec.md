# Spec Delta

## Purpose

Using a list more than once.

## ADDED Requirements

### Requirement: One tap starts over

A list other than Shopping with ticked things SHALL offer to use it again. Doing so SHALL make every ticked thing to do, SHALL keep those that are still open, and SHALL make none twice. One Undo SHALL tick them again. It SHALL work without a network.

#### Scenario: The next trip
- **WHEN** all things of the suitcase are ticked and someone uses it again
- **THEN** all of them are to do, for everyone who sees the list, with their sections

#### Scenario: A mistake
- **WHEN** they choose Undo
- **THEN** the same things are ticked again, and the others are as they were
