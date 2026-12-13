# Spec Delta

## Purpose

The server holds the keys to a home's data. This is what it refuses and what it never reveals.

## ADDED Requirements

### Requirement: Closed unless declared open

Every route SHALL need a signed-in person unless it is declared public with a reason. Only the app's files, the health check, sign-in and setup are public.

#### Scenario: Signed out
- **WHEN** a request without a sign-in reaches any other route
- **THEN** it is refused, with the same answer whether or not the thing exists

### Requirement: Tokens stay on the server

An OpenTodo token SHALL be stored encrypted, with the key kept apart from the database, and SHALL NOT appear in an answer, a log or an error.

#### Scenario: A stolen database
- **WHEN** someone copies the database without the key
- **THEN** they can use no token and no sign-in found in it

#### Scenario: A lost key
- **WHEN** the server starts with a database whose key is missing or wrong
- **THEN** it refuses to start and says what to do, and changes nothing

### Requirement: Other sites cannot act

A change SHALL be accepted only from the app's own pages. The app SHALL load nothing from another site and SHALL NOT be shown inside another site's page.

#### Scenario: A hostile page
- **WHEN** a page on another site sends a change with the person's browser
- **THEN** it is refused and nothing changes

### Requirement: The server calls only OpenTodo

The server SHALL contact only the configured OpenTodo address and SHALL NOT follow it elsewhere.

#### Scenario: A redirect
- **WHEN** OpenTodo's address answers with a redirect to another host
- **THEN** the server does not follow it and no token is sent there

### Requirement: The server decides

What a person may see or change SHALL be decided by the server on every request. An error SHALL carry a short code and a plain sentence, never internal details.

#### Scenario: Something outside the household
- **WHEN** a signed-in person asks for a task that is not in one of the household's lists
- **THEN** the answer is the same as for one that does not exist
