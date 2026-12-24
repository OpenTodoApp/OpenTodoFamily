# Spec Delta

## Purpose

Lets a home call stars what it already calls them.

## ADDED Requirements

### Requirement: The home names its stars

With stars on, whoever may change people SHALL be able to give stars a name of up to 20 letters, on their own device, with
Undo. An empty name SHALL be the app's own word. A name SHALL stand beside a number, never in a sentence that needs its
gender or plural.

#### Scenario: Named
- **WHEN** Ari writes "Tokens" and Bo finishes a chore worth 3
- **THEN** the toast says "Tokens: 3" and the kitchen tablet opens "Tokens"

#### Scenario: Taken away
- **WHEN** Ari empties the name
- **THEN** every device says "Stars" in its own language again
