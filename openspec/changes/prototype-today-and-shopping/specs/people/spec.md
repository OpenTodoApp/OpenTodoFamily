# Spec Delta

## Purpose

How the members of a household are shown and told apart, without assuming who they are to each other.

## ADDED Requirements

### Requirement: A person is a name, a drawing and a colour

The app SHALL show each person by name, drawing and colour, and SHALL NOT ask for or show gender, age or kinship. Wherever a colour stands for a person, their emoji or name SHALL be there too.

#### Scenario: Telling people apart without colour
- **WHEN** someone who cannot tell two people's colours apart looks at a chore
- **THEN** the drawing or the name still says whose it is

#### Scenario: A screen reader
- **WHEN** a screen reader reaches a person's drawing
- **THEN** it reads the person's name, not what is drawn

### Requirement: Any household fits

The app SHALL work for a household of any make-up, from one person to twelve, and its own text SHALL NOT name a family role or assume who does what.

#### Scenario: Two flatmates and three generations
- **WHEN** the same screens show a home of two flatmates and a home of three generations
- **THEN** no text, picture or layout needs to change between them

#### Scenario: Twelve people on a phone
- **WHEN** a household has twelve people and the screen is 390 px wide
- **THEN** everyone can be reached and nothing is cut off or overlaps
