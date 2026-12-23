# Spec Delta

## ADDED Requirements

### Requirement: Made for the store

Shopping SHALL show each thing as a tile with its drawing, its name and how many, under the name of its aisle; a thing without a drawing SHALL show its first letter. A tap SHALL put it in the cart and a double tap SHALL take one thing only. The cart SHALL stay in sight with how many things are in it and the last ones, open to all of them, and a tap SHALL put one back. Where a thing goes and taking it off SHALL be behind Change or a long press. The other lists keep their rows.

#### Scenario: A thing is taken
- **WHEN** someone taps Milk
- **THEN** it leaves its aisle and is in the cart, with Undo; offline too

#### Scenario: Many in the cart
- **WHEN** ten things are in the cart
- **THEN** it shows the last four, and all ten once it is opened

#### Scenario: A helper
- **WHEN** a helper opens Shopping
- **THEN** they can take and add things, and Change is not there
