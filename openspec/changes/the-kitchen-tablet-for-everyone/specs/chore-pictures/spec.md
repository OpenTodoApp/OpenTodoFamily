# Spec Delta

## Purpose

A picture for each chore, so that it can be found before it is read.

## ADDED Requirements

### Requirement: A picture for each chore

Each chore SHALL show a picture, from the same set of drawings as the faces. Without a choice, it SHALL be guessed from the
words of the title in English and Italian; without a match, the picture of its room; without a room, a plain mark. Anyone
who may change the chore SHALL be able to choose another in the chore's form, with Undo, and the choice SHALL be the same on
every device. Pictures SHALL be shown where a chore is found by someone who may not read well: on the shared screen, one at
a time, and in the form. A phone's rows SHALL stay as they are.

#### Scenario: Guessed
- **WHEN** a chore is called "Empty the dishwasher" or "Svuota la lavastoviglie"
- **THEN** it shows the drawing for dishes

#### Scenario: Chosen
- **WHEN** Toni chooses the drawing of a plant for "Giardino del nonno"
- **THEN** every device shows the plant for that chore
