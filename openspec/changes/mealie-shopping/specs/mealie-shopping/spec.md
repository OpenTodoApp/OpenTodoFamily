# Spec Delta

## Purpose

Where the ingredients of a recipe or a meal go when someone chooses "Put on the shopping list".

## ADDED Requirements

### Requirement: The home chooses where

Settings SHALL let whoever may change the home's settings choose Family's own list or Mealie's for "Put on the shopping list", and SHALL offer Mealie's only when Mealie is set up. The default SHALL be Family's own list.

#### Scenario: Nothing chosen
- **WHEN** a home never opens this setting
- **THEN** the ingredients go to Family's own list as before

#### Scenario: Mealie not set up
- **WHEN** a home has no Mealie address
- **THEN** the choice is not offered

#### Scenario: Choosing Mealie's list
- **WHEN** the home chooses Mealie's list and picks one of Mealie's lists by name
- **THEN** the next "Put on the shopping list" goes to that list

### Requirement: Ingredients are added, not duplicated

With Mealie's list chosen, the action SHALL add each ingredient to that list as an item, except those that are on it unchecked already, and SHALL say where they went and how many were added.

#### Scenario: A recipe with five ingredients
- **WHEN** a recipe with five ingredients is put on the list, and two are there unchecked
- **THEN** three items are added to Mealie's list, and the confirmation says "Added 3 things to Mealie's list"

#### Scenario: Bought yesterday
- **WHEN** an ingredient is on the list only as checked
- **THEN** it is added again

#### Scenario: A meal
- **WHEN** the action is used on a planned meal with a recipe
- **THEN** the ingredients of that recipe are added, and a meal without a recipe adds nothing and says so

### Requirement: It fails without a trace

If Mealie refuses or does not answer, nothing SHALL be added to any list, and the person SHALL be told.

#### Scenario: Mealie is down
- **WHEN** Mealie is not reachable
- **THEN** nothing is added to Mealie's list or to Family's, and the message says that Mealie did not answer

#### Scenario: Key refused or may not write
- **WHEN** the key is refused
- **THEN** nothing is added and the message says the key was refused

#### Scenario: Signed out
- **WHEN** the action is asked without a signed-in person
- **THEN** the server refuses it and nothing is contacted

### Requirement: Once, and with Undo

The action SHALL ignore a second tap while it runs, and SHALL offer one Undo that removes exactly the items it created.

#### Scenario: Double tap
- **WHEN** the button is tapped twice quickly
- **THEN** each ingredient is added once

#### Scenario: Undo
- **WHEN** a person chooses Undo right after adding three things
- **THEN** those three items are removed from Mealie's list and nothing else is

#### Scenario: Offline
- **WHEN** the phone has no network
- **THEN** the action says it needs Mealie and adds nothing

### Requirement: Nothing else is touched

Family SHALL NOT change, tick or delete any item of Mealie's lists, apart from what it just created and can Undo.

#### Scenario: Ticked in Mealie
- **WHEN** someone ticks an item in Mealie's app
- **THEN** Family's screens are unchanged and nothing is written back
