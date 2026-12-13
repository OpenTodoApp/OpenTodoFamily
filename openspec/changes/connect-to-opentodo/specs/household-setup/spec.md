# Spec Delta

## Purpose

Connecting the app to one OpenTodo workspace and preparing what it needs there, once.

## ADDED Requirements

### Requirement: The first person connects the household

Until a household is connected, the app SHALL show only setup, which SHALL need a one-time code printed in the server's log. Setup SHALL let a person sign in and choose among the workspaces they own, never the personal one.

#### Scenario: A stranger finds a new server
- **WHEN** someone without the code opens a server that is not set up
- **THEN** they can see that it is not set up and can do nothing else

#### Scenario: No workspace yet
- **WHEN** the person owns no workspace besides the personal one
- **THEN** the app says to create one in OpenTodo and to come back

### Requirement: Setup prepares the workspace once

Setup SHALL create the lists the app needs, under names a person understands in OpenTodo, and share them with the workspace's members. It SHALL show what it will create before doing it. Running it again SHALL NOT create anything twice.

#### Scenario: Interrupted halfway
- **WHEN** setup stops after creating some of the lists and is run again
- **THEN** it finishes with one of each

#### Scenario: A list with that name exists
- **WHEN** the workspace already has a list called "Shopping"
- **THEN** the app asks whether to use it or make another, and changes nothing in it until told

### Requirement: A missing list is said plainly

When a list the app needs is deleted or archived in OpenTodo, the app SHALL say which one and offer to a person who manages the household to restore or recreate it. The other screens SHALL keep working.

#### Scenario: Shopping was deleted
- **WHEN** the shopping list is deleted in OpenTodo
- **THEN** Shopping says so, and Today works as before
