# Spec Delta

## Purpose

Someone who helps in the home now and then, without an account.

## ADDED Requirements

### Requirement: A link is made for someone without an account

Whoever may change people SHALL be able to make a link for a person of the home without an account, valid for a day, a week
or a month, and see until when it is valid. A shared screen and a helper SHALL NOT make one. A new link for the same person
SHALL end the old one and the devices that opened it.

#### Scenario: Nonna comes on Tuesdays
- **WHEN** Ari makes a link for Nonna, for a week, and sends it
- **THEN** Nonna's sheet says until when it is valid

#### Scenario: Not for an account
- **WHEN** someone asks for a link for Sam, who has an account
- **THEN** it is refused

### Requirement: A helper does the things of the day, as themselves

Whoever opens a valid link SHALL see Today and the lists for everyone as that person. They SHALL be able to take, give back
and tick chores, and to add to, tick on and take off lists, always as that person. Every other route and action SHALL be refused by
the server.

#### Scenario: Taking the bins
- **WHEN** Nonna opens the link and takes the bins
- **THEN** the bins are Nonna's, here and in OpenTodo

#### Scenario: Nothing else
- **WHEN** a helper's device asks to add a person, change a chore, see the devices or change the connection
- **THEN** it is refused

### Requirement: A link ends

A link SHALL end when it expires, when it is stopped, when its person is removed, and when its maker is no longer signed in
here; the devices that opened it SHALL be signed out with it. A wrong or ended link SHALL say only that it does not work.

#### Scenario: Stopped
- **WHEN** Ari stops Nonna's link
- **THEN** Nonna's phone is signed out at its next request
