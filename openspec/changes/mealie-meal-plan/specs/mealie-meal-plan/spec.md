# Spec Delta

## Purpose

Meals planned in Mealie, shown as the home's meals on every screen, including the kitchen tablet.

## ADDED Requirements

### Requirement: The plan of Mealie is the plan

With Mealie set up and its meal plan switched on, each entry of Mealie's meal plan inside the window SHALL be a meal of the same day and mealtime in Meals, in Today and on the shared tablet. The switch SHALL be off by default.

#### Scenario: Dinner planned in Mealie
- **WHEN** Mealie has "Baked pasta" for Thursday's dinner
- **THEN** Thursday's dinner in Family is "Baked pasta", also on the tablet at rest, and it is a meal in OpenTodo

#### Scenario: A note entry
- **WHEN** Mealie has a note "Takeaway" for Friday's dinner
- **THEN** Friday's dinner in Family is "Takeaway", without a recipe

#### Scenario: A recipe that was not imported
- **WHEN** Mealie plans a recipe that Family does not have
- **THEN** the meal is named after the recipe, has no recipe to open, and says it is not imported

#### Scenario: A mealtime the home does not plan
- **WHEN** Mealie has a snack and the home plans breakfast, lunch and dinner
- **THEN** the snack is not added and Settings says that one meal was left out

#### Scenario: Two dinners in Mealie
- **WHEN** Mealie has two entries for Thursday's dinner
- **THEN** the first in Mealie's order is Thursday's dinner, and Settings says that one meal was left out

#### Scenario: Mealie not set up, or the switch off
- **WHEN** a home has no Mealie address, or has not switched the meal plan on
- **THEN** meals behave as before and no meal plan is read

### Requirement: Mealie stays the source

A meal that came from Mealie SHALL NOT be changed, moved or cleared in Family, and SHALL say that it comes from Mealie.

#### Scenario: Trying to change one
- **WHEN** a person opens an imported meal
- **THEN** it says that it comes from Mealie and is changed there, and offers no edit

#### Scenario: A meal of the home's own on the same meal
- **WHEN** the home planned soup for Thursday's lunch, and Mealie plans baked pasta for it
- **THEN** Thursday's lunch is baked pasta, one dish as always

#### Scenario: A free meal
- **WHEN** Mealie plans nothing for Friday's lunch
- **THEN** anyone can choose Friday's lunch in Family as before

#### Scenario: A week copied
- **WHEN** someone copies this week to the next, where Mealie plans Tuesday's dinner
- **THEN** Tuesday's dinner stays Mealie's, and the other free meals are filled

#### Scenario: On the shared tablet
- **WHEN** the screen is the shared tablet
- **THEN** it shows imported meals like the others and offers no way to change them

### Requirement: It follows Mealie

The server SHALL read Mealie's plan when a device reads the home, at most once a minute, and by itself every fifteen minutes while the switch is on, so that the tablet is right when nobody opens Meals.

#### Scenario: Changed in Mealie
- **WHEN** dinner is changed in Mealie at four
- **THEN** the tablet shows the new dinner within fifteen minutes, with no one touching it

#### Scenario: Removed in Mealie
- **WHEN** a meal that was imported is removed from Mealie's plan before its day
- **THEN** it is removed from Family's plan at the next read

#### Scenario: Already over
- **WHEN** a meal whose day is over is removed in Mealie
- **THEN** it stays, as a meal that was eaten

#### Scenario: Mealie does not answer
- **WHEN** Mealie is not reachable
- **THEN** the meals already there stay, nothing is removed, and Settings says when Mealie last answered

#### Scenario: Switched on by someone signed out
- **WHEN** the switch is changed without a signed-in person
- **THEN** the server refuses it and nothing is contacted

#### Scenario: Switched on from the shared tablet
- **WHEN** the shared tablet asks to change the switch
- **THEN** the server refuses it

### Requirement: One meal once

A refresh that runs twice at once, or a meal read again, SHALL NOT create a second meal, and offline the plan SHALL be the one last seen.

#### Scenario: Two refreshes together
- **WHEN** two phones open Today at the same moment
- **THEN** each Mealie entry is one meal

#### Scenario: Offline
- **WHEN** the phone has no network
- **THEN** it shows the plan it saw last, and nothing is lost

### Requirement: Nothing to undo, and a way out

A refresh is not something a person does, so it SHALL offer no Undo. Turning the switch off or removing the Mealie address SHALL stop it and SHALL leave the meals already copied as ordinary meals, which can be changed here again.

#### Scenario: Mealie taken away
- **WHEN** the Mealie address and key are removed
- **THEN** no further refresh happens, and the meals already in Meals stay as they are in OpenTodo

#### Scenario: Wrong plan copied
- **WHEN** a person sees meals they did not want from Mealie
- **THEN** they are removed in Mealie, and the next refresh removes them here

### Requirement: Mealie is only read

Family SHALL NOT create, change or delete anything in Mealie.

#### Scenario: A meal ticked off in Family
- **WHEN** a meal is ticked off at the end of the day
- **THEN** Mealie's plan is the same as before
