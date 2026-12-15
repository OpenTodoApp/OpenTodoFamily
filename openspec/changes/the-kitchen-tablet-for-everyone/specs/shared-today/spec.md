# Spec Delta

## Purpose

Today on the shared screen, for the people who use it most: those without a phone of their own.

## ADDED Requirements

### Requirement: One large column per person

On the shared screen, Today SHALL show one column for each person who has chores left today, with their face and name at
the top, and their chores in large letters, each row a tap target at least 64 pixels high: the whole row ticks the chore,
not only a small circle. The titles SHALL NOT be smaller
than on a phone. Columns SHALL NOT be narrower than what their titles need to be read; with more people than fit, they
SHALL scroll sideways. People with nothing left today SHALL be shown as a row of faces.

#### Scenario: A tablet in landscape
- **WHEN** five people have chores, on a tablet 1180 pixels wide
- **THEN** four columns are seen whole, the fifth is reached by scrolling sideways, and no title is cut

#### Scenario: Nothing left
- **WHEN** Luce ticks her last chore
- **THEN** her column leaves, and her face joins the row of those who are done

### Requirement: The home chooses the order

Whoever manages the home SHALL be able to set the order of people on the shared screen in Home, with Undo, by buttons that
move a person earlier or later, which work by touch, keyboard and screen reader alike. Without an order,
people without an account SHALL come first, then the others, each group by name.

#### Scenario: Moved
- **WHEN** Toni moves Bo before Luce in Home
- **THEN** the shared screen shows Bo's column before Luce's

### Requirement: Requests under the columns

On the shared screen, requests between people SHALL NOT come before the columns. A line under them SHALL say how many there
are and for whom, and SHALL open them to be answered as now.

#### Scenario: A request waiting
- **WHEN** Toni asked Ari to look after the kitchen
- **THEN** the shared screen shows the columns first, and under them "1 request for Ari", which opens the request
