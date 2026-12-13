# Spec Delta

## Purpose

Parts of the home that people hold as a whole, so that remembering moves together with doing.

## ADDED Requirements

### Requirement: An area can be held

An area SHALL have a name and MAY have a short text on what it includes. One person, several people or no one SHALL be able to hold it. New chores in a held area SHALL start as its holder's; with several holders or none they start as anyone's.

#### Scenario: A held area
- **WHEN** Sam holds Laundry and someone adds a chore to it
- **THEN** the chore starts as Sam's, and can still be changed

#### Scenario: A home without areas
- **WHEN** a household has made no area
- **THEN** no screen mentions areas, apart from the place where one is made

### Requirement: Handing over needs a yes

A person SHALL be able to pass an area they hold to someone else. It SHALL move only when the other person accepts, together with its open chores, and until then everything stays with whoever holds it.

#### Scenario: Accepting
- **WHEN** Ari passes Kitchen to Sam and Sam accepts
- **THEN** Sam holds Kitchen and its open chores, and Ari sees none of them as theirs

#### Scenario: Not now
- **WHEN** Sam answers "not now"
- **THEN** Ari still holds Kitchen, and the app gives the answer without comment

#### Scenario: Changing one's mind
- **WHEN** Ari takes the request back before Sam answers
- **THEN** the request disappears for Sam

### Requirement: The tablet shows who holds what

The shared tablet SHALL show areas and who holds them. Accepting an area there SHALL first ask for a tap on the face of the person it was passed to.

#### Scenario: Accepting on the tablet
- **WHEN** an area is waiting for Sam and Sam taps their face and accepts
- **THEN** the area is Sam's
