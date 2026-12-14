# Spec Delta

## ADDED Requirements

### Requirement: Who looks after a room is changed in one place

A room SHALL show who looks after it once, with one way to change it. Nothing SHALL change until it is confirmed, and the button SHALL say whether it asks or saves. Putting one other person who has an account in one's own place SHALL ask them. Any other change SHALL be saved at once, with one Undo. The shared tablet SHALL show who looks after it and offer no change.

#### Scenario: Handing mine over
- **WHEN** Ari and Toni look after the bathroom, and Ari takes their own face off and chooses Kai
- **THEN** the button says "Ask Kai", and until Kai accepts the bathroom stays with Ari and Toni

#### Scenario: One more
- **WHEN** Ari, who may change chores, adds Kai to Ari and Toni
- **THEN** the button says "Save", the three have it in turns, and one Undo brings back the two

#### Scenario: Changing one's mind
- **WHEN** the sheet is closed without confirming
- **THEN** nothing has changed

#### Scenario: Someone who may not change chores
- **WHEN** such a person opens a room they look after
- **THEN** they can leave it or ask someone to take their place, and cannot give it to others
