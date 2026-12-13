# Spec Delta

## Purpose

A public place to try the app, at demo-family.open-todo.app, with no account and nothing to lose.

## ADDED Requirements

### Requirement: Trying it needs nothing

The demo SHALL open on a sample household, ready to use, with no account, email or installation. It SHALL say in one line that it is a demo, and let the visitor change household, person and shared screen.

#### Scenario: A first visit
- **WHEN** someone opens the demo on a phone
- **THEN** they see Today with chores in it and can take one at once

### Requirement: Each visitor has their own copy

What a visitor does SHALL stay in their browser and SHALL NOT be sent anywhere. The sample SHALL start anew each day, or when the visitor asks.

#### Scenario: Two visitors
- **WHEN** two people try the demo at the same time
- **THEN** neither sees what the other does

#### Scenario: Without a network
- **WHEN** the demo is open and the network goes
- **THEN** everything on the screen keeps working

### Requirement: The product has no demo in it

A household's own installation SHALL NOT show the demo's line, its samples or its panel.

#### Scenario: A real home
- **WHEN** the app is built for a household
- **THEN** none of the sample households is in it
