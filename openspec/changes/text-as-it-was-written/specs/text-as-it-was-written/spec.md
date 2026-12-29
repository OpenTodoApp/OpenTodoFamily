# Spec Delta

## Purpose

Lets a home read what it wrote with Markdown, in Family or in OpenTodo, without reading the signs.

## ADDED Requirements

### Requirement: A text of the home is shown as it was written

A recipe's ingredients and method, a chore's "done means" and a room's "what is in it" SHALL show headings, emphasis,
lists, check lists, quotes, code and links as such, on a person's device and on the shared tablet. Anything else,
HTML too, SHALL stay readable as text. The boxes of a check list SHALL show what is ticked and SHALL NOT be tickable.

#### Scenario: Done means
- **WHEN** Ari writes a list with a bold word and a link in a chore's "done means"
- **THEN** the chore shows a list, the word in bold and the link, on every device

#### Scenario: Something the app does not know
- **WHEN** a recipe written in OpenTodo has a table
- **THEN** its lines are shown as they were typed

### Requirement: A link opens outside, and nothing is fetched

A web or mail address in a text SHALL be a link that opens outside the app. No other address SHALL be a link. The app
SHALL NOT fetch a picture: it shows the picture's description, as a link where the picture is on the web.

#### Scenario: A picture in a recipe
- **WHEN** a recipe's note has a picture attached in OpenTodo
- **THEN** Family shows the picture's description and asks no server for it

### Requirement: Where there is one line or a name, only the words are shown

The card that hands a room over, on a person's device and on the shared tablet, and the names put on the shopping list
or on Mealie's list from a recipe SHALL be the words without the marks. Adding to a list SHALL work offline, on a double
tap and with Undo as before.

#### Scenario: An ingredient with a link
- **WHEN** Bo puts "200 g [flour](https://example.org)" on the shopping list
- **THEN** the list has "flour", 200 g

### Requirement: Reading a text changes nothing

The forms SHALL hold the text as it was written, marks and line breaks included, and showing it SHALL NOT change what
OpenTodo keeps.

#### Scenario: Changing something else
- **WHEN** Ari gives the dishes to Sam, and "done means" has a list
- **THEN** OpenTodo still has the list as it was written
