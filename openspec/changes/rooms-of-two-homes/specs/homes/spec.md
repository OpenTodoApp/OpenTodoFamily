# Spec Delta

## ADDED Requirements

### Requirement: A room is in one of two homes

With two homes on, whoever may change chores SHALL be able to say of a room that it is in one of them, or in both, with one Undo. Its chores SHALL be in that home. With one home nothing of this SHALL be shown, and it SHALL come back when there are two again.

#### Scenario: Another name for the home
- **WHEN** the home gets another name
- **THEN** its rooms are still in it

### Requirement: Whoever is there does it

When a chore of one home is due and the person whose it is goes between the homes and is in the other one that day, it SHALL go to the next in turn who is there, or be anyone's, and SHALL come back when they are there. Someone who lives in one home only SHALL keep the chores they were given in the other. A free chore SHALL NOT be suggested to someone in the other home.

#### Scenario: A turn
- **WHEN** it is Sam's turn for the bathroom by the river, and Sam is on the hill until Sunday
- **THEN** Ari, who is by the river, has it until Sunday, and Sam's turn comes back on Monday

### Requirement: Today is where one is

Today SHALL show a person their own chores, and of the others those of the home they are in that day. A shared screen SHALL show both homes until someone says in its settings in which one it is.

#### Scenario: The tablet by the river
- **WHEN** the tablet is told that it is by the river
- **THEN** it does not show what there is to do on the hill
