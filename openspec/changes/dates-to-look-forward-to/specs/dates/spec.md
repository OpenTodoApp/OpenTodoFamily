# Spec Delta

## Purpose

The days that a home looks forward to, and how many are left.

## ADDED Requirements

### Requirement: A home has dates

Anyone in the home, also on the shared tablet, SHALL be able to add, change and remove a date, each with one Undo. It SHALL be a birthday, of someone in the home or of anyone else by name, or something else with a name, which happens once or every year.

#### Scenario: A trip
- **WHEN** someone adds "Seaside" for a day in 26 days
- **THEN** every phone says that it is in 26 days, and OpenTodo has it on that day

#### Scenario: Tapped twice
- **WHEN** the same new date reaches the server twice
- **THEN** it is there once

#### Scenario: Not a day
- **WHEN** a date without a name, or with a day that does not exist, reaches the server
- **THEN** it is refused, and nothing changes

#### Scenario: Without a network or signed out
- **WHEN** someone adds a date without a network, or with a device that is signed out
- **THEN** the app says so, and no date is left half made

### Requirement: The days that are left

A date SHALL say how many days are left, tomorrow and today by name. A yearly one SHALL count to the next time, and SHALL say how many years it will be when the first year is known. One that happens once SHALL disappear when its day is over.

#### Scenario: Eight years old
- **WHEN** Luce was born on 26 December 2018 and it is 14 December 2026
- **THEN** the birthday is in 12 days, and says that Luce turns 8

#### Scenario: The day after
- **WHEN** it is 27 December
- **THEN** it counts to the next year, also in OpenTodo, where nothing is overdue

#### Scenario: 29 February
- **WHEN** someone was born on 29 February
- **THEN** their birthday is on 28 February in a year without that day, and on 29 February in a leap year

### Requirement: The nearest in Today

Today SHALL show at most two dates on a phone, and only those within two weeks. The shared tablet SHALL show at most three, within a month. Home SHALL show all, the nearest first.

#### Scenario: Nothing soon
- **WHEN** the nearest date is in two months
- **THEN** Today on a phone says nothing of it, and Home has it

### Requirement: A present is a surprise

A birthday SHALL lead to a list of ideas for the present. A new one SHALL start with everyone chosen except that person, and SHALL never be shown on the shared tablet. The person themselves and the shared tablet SHALL NOT see that there could be one.

#### Scenario: For Luce
- **WHEN** Ari opens Luce's birthday, asks for the list and confirms with the password
- **THEN** the others with an account see it, and the tablet does not

#### Scenario: It is there already
- **WHEN** someone who sees that list opens the birthday again
- **THEN** it leads to the same list

### Requirement: A birthday belongs to a person

A birthday of someone in the home SHALL follow their name, and SHALL stay when they leave.

#### Scenario: A new name
- **WHEN** Bo, who has no account, is renamed Bobbie
- **THEN** the birthday is Bobbie's, here and in OpenTodo
