# Spec Delta

## ADDED Requirements

### Requirement: A recipe from Mealie says so

A recipe imported from Mealie SHALL be an ordinary recipe whose note ends with a line that links to the recipe in Mealie. Family SHALL show that line as part of the recipe's text, and SHALL treat a recipe without it as the home's own.

#### Scenario: Read in OpenTodo
- **WHEN** someone opens an imported recipe in OpenTodo
- **THEN** it has "Ingredients", "Method", and a last line "From Mealie:" with the address of the recipe in Mealie

#### Scenario: Changed here
- **WHEN** an imported recipe gets another ingredient in Family
- **THEN** the line with the link is still there, and Mealie's recipe is unchanged

#### Scenario: Made the home's own
- **WHEN** someone deletes the line with the link
- **THEN** the recipe is the home's own, and the next import skips it only if its name is taken
