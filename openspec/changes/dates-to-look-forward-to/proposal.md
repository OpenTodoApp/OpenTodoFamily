# Dates to look forward to

## Why

"How many days until my birthday?" is asked in every home with children, and the answer is in one person's head. So is
the present that should have been bought a week ago.

## What Changes

- A home keeps its dates: birthdays, and anything else, once or every year.
- Today shows the nearest ones with the days that are left. Home shows them all.
- A birthday knows how old someone will be, and leads to a list of ideas for the present that they do not see.
- Phones with notifications on are told of a birthday a week before, except that of the person themselves.

It comes after version 1.1 of PLAN.md, at the owner's request.

Out of scope: times of day, reminders that can be set for each date, other calendars than the ordinary one, and taking
birthdays from a phone's contacts. Appointments stay in calendars.

## Capabilities

### New Capabilities

- `dates`: the dates a home looks forward to.

### Modified Capabilities

- `notifications`: a fourth thing is told. It is not archived yet, so its other requirements stay in `few-notifications`.

## Impact

Three more actions, a section "Dates" in the list People and two fields there, all made when the first date is added. No
password, nothing to repair in homes that are there already, no change in OpenTodo, no new dependency. A version of this
app from before would show such dates among the people.
