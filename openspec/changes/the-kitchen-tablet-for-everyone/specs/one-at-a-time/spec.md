# Spec Delta

## Purpose

Going through one's own chores of today without seeing the others.

## ADDED Requirements

### Requirement: From a face on the shared screen

On the shared screen, a tap on a person's face SHALL open their chores one at a time, also with one chore, each with its
picture. There the chores SHALL come in the order of Today, done and not today SHALL be offered, and later SHALL NOT. A tick
SHALL count as done by that person. This replaces the earlier rule that a shared screen does not offer one at a time.

#### Scenario: Bo at the kitchen tablet
- **WHEN** Bo taps his face on the shared screen and ticks his three chores
- **THEN** they come in the order of Today, each counts as done by Bo, the end says "All done, Bo" with his face, and after
  eight seconds, or a tap, the screen is back to everyone
