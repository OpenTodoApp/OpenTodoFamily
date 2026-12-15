# Spec Delta

## Purpose

Going through one's own chores of today without seeing the others.

## ADDED Requirements

### Requirement: One chore fills the screen

With two or more chores of one's own today, Today SHALL offer to go through them one at a time. The screen SHALL show one chore with its room and what done means, how many there are, and three ways on: done, later, and not today. It SHALL show no other chore. A shared screen SHALL offer it only from a person's face (change `the-kitchen-tablet-for-everyone`).

#### Scenario: Done
- **WHEN** Ari marks the first of two as done
- **THEN** the second fills the screen, the first is done for everyone, and Undo brings it back

#### Scenario: Later
- **WHEN** Ari chooses later on the first of two
- **THEN** the second comes, then the first again, and nothing has changed for the others

#### Scenario: The end
- **WHEN** nothing of Ari's is left
- **THEN** the screen says so calmly, and one tap leads back to Today

#### Scenario: Someone else was faster
- **WHEN** the chore on the screen is done by someone else meanwhile
- **THEN** the next one takes its place
