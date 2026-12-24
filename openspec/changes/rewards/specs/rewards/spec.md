# Spec Delta

## Purpose

Lets a home agree on what stars are worth, and spend them with someone else's yes.

## ADDED Requirements

### Requirement: Rewards are off until the home turns them on

With stars on, whoever may change people SHALL be able to turn rewards on and off on their own device. While off, no screen
SHALL mention them. Stars SHALL count for rewards from the first time they are turned on, and turning them off and on again
SHALL keep what each person has.

#### Scenario: Turned on
- **WHEN** a home that has used stars for months turns rewards on
- **THEN** everyone has 0 to spend, and the next chore adds to it

### Requirement: The home writes its list

Whoever may change people SHALL be able to add, change and remove rewards on their own device, each with a name, a price from
1 to 999 and a drawing, with Undo.

#### Scenario: A new price
- **WHEN** Bo has asked for "Pizza" at 20 and Ari changes its price to 30
- **THEN** Bo's wish still costs 20

### Requirement: Asking keeps the stars

A person SHALL be able to ask for a reward for themselves on their own device or a helper's link, and for anyone on the shared
screen, when they have the stars that no other wish of theirs keeps. They SHALL be able to take it back.

#### Scenario: Not enough
- **WHEN** Bo has 7 stars and the reward costs 10
- **THEN** it says "3 to go" and cannot be asked for

#### Scenario: Two wishes
- **WHEN** Bo has 12 stars and has asked for something that costs 10
- **THEN** 2 are left for another wish

### Requirement: Someone else answers

Whoever may say yes to others SHALL see the wishes of others in Today on their own device. Yes SHALL spend the stars, "Not now"
SHALL leave them, both with Undo. Nobody SHALL answer their own wish.

#### Scenario: Yes
- **WHEN** Ari says yes to Bo's "Pizza" at 20
- **THEN** Bo has 20 stars less to spend, "Pizza" is among what Bo had, and Bo's count of the week is as before

#### Scenario: One's own
- **WHEN** Ari asks for a reward
- **THEN** Ari does not see it among what waits for an answer, and a yes sent for it is refused
