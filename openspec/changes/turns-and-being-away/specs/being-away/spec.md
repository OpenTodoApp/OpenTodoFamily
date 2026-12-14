# Spec Delta

## Purpose

Some days without someone, arranged by saying so once.

## ADDED Requirements

### Requirement: Saying that one is away

A person SHALL be able to say from which day until which day they are away, change it, and end it early. For someone without an account anyone in the home SHALL be able to, also on the shared screen. Everyone SHALL see it.

#### Scenario: A week at the sea
- **WHEN** Sam says they are away from Saturday to Saturday
- **THEN** everyone sees it at Sam's face, and it is written at Sam's entry in OpenTodo

#### Scenario: Not for someone else
- **WHEN** Ari wants to say it for Sam, who has an account
- **THEN** it is not possible

### Requirement: The home goes on

A chore whose open day falls in those days SHALL go to the next one in turn who is here, or be anyone's when it has no turns. Whatever falls outside them SHALL NOT change.

#### Scenario: Turns
- **WHEN** it would be Sam's turn with the bins while they are away
- **THEN** it is Bo's, and the week after the one after Bo

#### Scenario: What only they do
- **WHEN** Sam waters the plants every day and is away
- **THEN** each of those days anyone can take them

### Requirement: Everything goes back

When the days are over, or are ended early, what was theirs SHALL be theirs again without anyone doing anything. What someone has taken meanwhile SHALL stay with them for that day.

#### Scenario: Back early
- **WHEN** Sam ends it on Wednesday, and Ari has taken the plants that day
- **THEN** the plants are Ari's today and Sam's from tomorrow

#### Scenario: A parcel
- **WHEN** a chore that does not repeat was Sam's and nobody did it meanwhile
- **THEN** it is Sam's when they are back
