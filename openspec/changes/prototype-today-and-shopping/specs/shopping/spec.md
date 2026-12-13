# Spec Delta

## Purpose

The shopping list everyone adds to, made to be as quick as a message and easy to use with one hand in a store.

## ADDED Requirements

### Requirement: Several items at once

The app SHALL turn one line into several items, splitting at commas and line breaks, and at a final "and" (in Italian "e") only when the line also has a comma. A number at the start of an item SHALL become its quantity.

#### Scenario: A line as people say it
- **WHEN** a person types "latte, 6 uova e pane"
- **THEN** three items appear: latte, uova with the quantity 6, and pane

#### Scenario: One thing with an "and" in it
- **WHEN** a person types "sale e pepe"
- **THEN** one item appears

### Requirement: No duplicates

Adding something already on the list SHALL NOT create a second row. Capitals, accents and extra spaces SHALL make no difference.

#### Scenario: Milk twice
- **WHEN** "latte" is on the list and someone adds "Latte"
- **THEN** there is still one row and the app points to it

#### Scenario: Milk bought last week
- **WHEN** "latte" was ticked earlier and someone adds it
- **THEN** it is back on the list, in the aisle it had

### Requirement: Aisles in the order of the store

Items SHALL be grouped by aisle. A known item goes to its aisle by itself, an unknown one to "Other"; a person can move an item and reorder the aisles, and the app SHALL remember both.

#### Scenario: Teaching an item
- **WHEN** a person moves "tahina" from Other to Pantry
- **THEN** the next time someone adds it, it is in Pantry

### Requirement: One hand in the store

The field to add items SHALL be at the bottom of a phone screen. Ticking SHALL work on the whole row, move the item to the end of the list and offer Undo.

#### Scenario: Ticking with a thumb
- **WHEN** a person holding a 390 px wide phone in one hand taps anywhere on a row
- **THEN** the item is ticked and moves to the end, and the rows above do not jump under the thumb

#### Scenario: A double tap
- **WHEN** a row is tapped twice quickly
- **THEN** the item stays ticked
