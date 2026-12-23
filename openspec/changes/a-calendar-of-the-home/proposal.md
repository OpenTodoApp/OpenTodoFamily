# A calendar of the home

## Why

Family shows calendars that live elsewhere, and only their next seven days. Nobody can write "Boiler check, Saturday at
nine" in it, so the home asks in a chat who is in, at what time, and who goes along.

## What Changes

- The home has a calendar of its own: anyone adds, changes and removes appointments, once or again and again.
- "Calendar" has a place in the bar: a day at a time and the month on a phone, seven days side by side on a wide screen.
  The calendars that are read are in it too.
- An appointment is anyone's: one person's, several people's, or everyone's. Who drops off and who picks up can be said,
  and nobody is asked about it.
- Cleaning leaves the bar and opens from Home.

It is the first step of the direction the owner chose on 23 December 2026: a calendar one can write in, then steps in
order for whoever wants them, then two homes as an option that is off.

Out of scope: two homes, reminders before an appointment, when it ends, changing or leaving out one day of those that
repeat, and writing to Google or any other calendar, which stay read only.

## Capabilities

### New Capabilities

- `appointments`: the home's own calendar.

### Modified Capabilities

- `areas`: Cleaning opens from Home. It is not archived yet, so its other requirements stay in `cleaning-in-the-bar`.

## Impact

Three more actions and one route to read six weeks of the calendars, a section "Appointments" in the list People and two
fields there, all made with the first appointment. No password, nothing to repair, no change in OpenTodo, no new
dependency. A version of this app from before would show such appointments among the people. The web app grows: the limit
in `web/size.mjs` for all of it goes from 196 to 200 KB, and that of the first load stays.
