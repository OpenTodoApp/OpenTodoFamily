# Spec Delta

## ADDED Requirements

### Requirement: + on every screen

In the browser, whoever may add something SHALL find + in the same place on every screen, and the places of the bar SHALL NOT move from one screen to another. + SHALL begin with what the screen is for: an appointment in Calendar, a meal in Meals, things to buy in Shopping.

#### Scenario: In Shopping
- **WHEN** someone opens + in Lists and writes a word nobody knows
- **THEN** it is a thing to buy, and one tap makes it something else

#### Scenario: A helper
- **WHEN** a helper opens the app
- **THEN** there is no +

### Requirement: What is said can be undone at hand

What was just done SHALL be said right above the bar on a phone, as wide as the bar, with Undo.

#### Scenario: Ticking
- **WHEN** someone ticks a chore low on the screen
- **THEN** the message and Undo are above the bar and cover no button of it
