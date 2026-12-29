# Spec Delta

## ADDED Requirements

### Requirement: One look in the app and on the page

On a phone, the screens that the app draws itself SHALL use the page's sky, colours, faces and drawings, as the page sends
them, and the sky SHALL reach the top edge of the screen.

#### Scenario: From Today to Calendar
- **WHEN** someone in the app goes from Today, which the app draws, to Calendar, which the page draws
- **THEN** the same sky is behind both titles, up to the top edge

#### Scenario: A page that is scrolled
- **WHEN** the title is scrolled away
- **THEN** the clock stands on the page's colour, and nothing is read through it

### Requirement: Everyone else in the app's Today

The app's Today SHALL show each other person with something to do as a card with up to three drawings and no number. One
tap SHALL open their chores, and another close them.

#### Scenario: What Bo has
- **WHEN** Bo has the table to set
- **THEN** a plate stands beside Bo's name, and a tap shows the chore, which can be ticked

### Requirement: Shopping as tiles in the app

The app's Shopping SHALL show each thing as a tile in the colour of its aisle, with its drawing or its first letter, and
what is in the cart SHALL stay in sight.

#### Scenario: A thing taken by mistake
- **WHEN** someone taps the milk and then the milk in the cart
- **THEN** the milk is back among the tiles

#### Scenario: A home on an older server
- **WHEN** the page does not say drawings or colours
- **THEN** each thing has its first letter, and the ready-made aisles have their colours
