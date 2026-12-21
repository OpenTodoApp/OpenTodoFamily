# Spec Delta

## Purpose

Recipes kept in Mealie, copied into the home's recipes so that Family can cook from them.

## ADDED Requirements

### Requirement: Import the recipes

"Import recipes" SHALL copy every recipe of the Mealie household into Meals, each with its name, its ingredients and its steps, and then say how many were added and how many were skipped and why.

#### Scenario: First import
- **WHEN** a Mealie with 40 recipes is imported into a home with none
- **THEN** Meals has 40 recipes with ingredients and steps, readable as notes in OpenTodo, and the summary says 40 added

#### Scenario: A recipe with no steps
- **WHEN** a Mealie recipe has ingredients and no steps
- **THEN** it is imported with the ingredients and an empty method, and is not skipped

### Requirement: Nothing of the home's own is lost

An import SHALL NOT change, rename or remove a recipe that is in the home already.

#### Scenario: Same name
- **WHEN** Mealie has "Baked pasta" and the home has its own "Baked pasta"
- **THEN** the home's recipe is untouched, "Baked pasta" is listed as skipped because the name exists, and meals planned with it still use the home's own

#### Scenario: Second import
- **WHEN** the import is run again after two recipes were added in Mealie
- **THEN** only those two are added, and a recipe changed in Family in the meantime is not changed

#### Scenario: Deleted here
- **WHEN** an imported recipe is deleted in Family and the import is run again
- **THEN** it comes back, as OpenTodo does not list what is in its trash; a recipe the home does not want is deleted in Mealie too

#### Scenario: Deleted in Mealie
- **WHEN** a recipe that was imported is deleted in Mealie
- **THEN** the home's copy stays

### Requirement: It can fail without harm

An import that is interrupted or refused SHALL leave Meals as it was, or with the recipes imported so far, each whole, and SHALL say what happened.

#### Scenario: Mealie stops halfway
- **WHEN** Mealie stops answering after 12 of 40 recipes
- **THEN** the 12 are in Meals and complete, the summary says 12 added and that it stopped, and running it again adds the rest

#### Scenario: Not set up, or key refused
- **WHEN** Import is chosen with no address, or with a refused key
- **THEN** nothing is added and the reason is said in plain words

#### Scenario: Signed out
- **WHEN** the import is asked without a signed-in person
- **THEN** the server refuses it and nothing is contacted

### Requirement: Once, and with Undo

Import SHALL ignore a second tap while it runs and SHALL offer one Undo that removes exactly the recipes that this import added.

#### Scenario: Double tap
- **WHEN** Import is tapped twice quickly
- **THEN** it runs once, and each recipe is added once

#### Scenario: Undo
- **WHEN** a person chooses Undo after an import that added 40 recipes
- **THEN** those 40 are removed and the home's own recipes are not

#### Scenario: Offline
- **WHEN** the phone has no network
- **THEN** Import is not offered, and Settings says that it needs a network

### Requirement: Mealie is only read

Family SHALL NOT create, change or delete anything in Mealie.

#### Scenario: Changed in Family
- **WHEN** an imported recipe is edited in Family
- **THEN** Mealie's recipe is the same as before
