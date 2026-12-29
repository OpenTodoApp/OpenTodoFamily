# Spec Delta

## Purpose

Lets a chore come back as often as the home needs it.

## ADDED Requirements

### Requirement: A chore comes back every so many days, weeks or months

The chore form SHALL take a whole number from 1 and days, weeks or months, up to what OpenTodo takes: 999 days or
months, or 142 weeks. Days and weeks SHALL be able to count from the day
the chore is done; months SHALL follow the calendar, on the last day of a shorter month.

#### Scenario: Every ten days
- **WHEN** someone sets a chore to every 10 days
- **THEN** once done on its day it is due 10 days later

#### Scenario: Every three months
- **WHEN** a chore of 14 January comes back every 3 months and is done
- **THEN** it is due on 14 April

### Requirement: A rhythm that is there can be changed

A chore that comes back every so many days, weeks or months SHALL open on that number. A rule of OpenTodo the app has no words for
SHALL stay as it is unless someone chooses another.

#### Scenario: From the cleaning plan
- **WHEN** someone opens a chore that comes back every 60 days, counted from when it is done
- **THEN** the form says 60 days, counted from the day it is done
