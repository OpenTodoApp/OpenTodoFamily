## ADDED Requirements

### Requirement: The cart can be emptied

Whoever is not a helper SHALL be able to take everything out of the cart at once, on the shared tablet too. The things SHALL
stay finished in OpenTodo. Undo SHALL bring back what was in the cart, except what is on the list again. Emptying an empty
cart SHALL do nothing. Without a network it SHALL be done here at once and sent later, after the ticks before it.

#### Scenario: Back from the shop
- **WHEN** Ari ticked the last thing and presses **Empty the cart**
- **THEN** the cart is gone for everyone, and a line offers Undo

#### Scenario: Milk again
- **WHEN** Sam adds milk after the cart was emptied
- **THEN** milk is to buy once, in the aisle where it was

### Requirement: Things from elsewhere find their aisle

A thing that came to Shopping without an aisle SHALL be shown where the home last had a thing of that name, or else where the
app would put it. A thing that someone put in no aisle SHALL stay in none.

#### Scenario: From Home Assistant
- **WHEN** Home Assistant adds "milk" without a section
- **THEN** it is with the dairy, on phones and on the tablet

#### Scenario: In none, on purpose
- **WHEN** Sam moves it to "Other"
- **THEN** it stays there, also the next time it is bought, until someone moves it
