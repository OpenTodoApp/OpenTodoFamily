## ADDED Requirements

### Requirement: Shopping in the app on a phone

On a phone the app SHALL show Shopping itself, with what the page sends, and SHALL do nothing to the list but tell the
page what the person did.

#### Scenario: Ticked in the shop
- **WHEN** Ari taps "milk" in the app's Shopping
- **THEN** milk moves to "In the cart" and a line says so, with Undo

#### Scenario: Undo
- **WHEN** Ari taps Undo on that line
- **THEN** milk is back where it was

#### Scenario: Added
- **WHEN** Ari types "milk, 6 eggs" in the field at the bottom and sends it
- **THEN** milk and eggs are on the list, in their aisles

#### Scenario: Aisles
- **WHEN** Ari taps "Aisles"
- **THEN** the page's Shopping opens, with its aisles, until Ari leaves it

#### Scenario: Another list
- **WHEN** Ari taps the chip of another list
- **THEN** that list opens in the page

#### Scenario: A tablet
- **WHEN** the app runs on a tablet
- **THEN** Shopping is the page's, as in a browser
