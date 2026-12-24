# Days off, and the days of a school that counts 1 to 5

Asked for by a parent who uses Family with two children, and approved by the maintainer on 24 December 2026.

## Why

Some schools have single days off through the year, on other dates every year. And some do not go by the week: their days are
Day 1 to Day 5, over and over, and a day off moves all that follow. The library is on Day 3, whatever weekday that is.

## What Changes

- A single day off is written with one date. The home writes them all at the start of the year.
- The home can say how many days its school counts, and which one today is.
- A chore can come back on some of those days, such as Day 3.

## Capabilities

### New Capabilities

- `school-day-rotation`: single days off, and chores on the numbered days of school.

## Impact

- A field "School day" on the chores that go by it, made when it is first needed. Those chores repeat "every weekday" in OpenTodo, and
  Family moves them to their next day, as it does for the holidays.
- How many days, and where the count stands, is a setting of Family. One action, no new route, nothing fetched from elsewhere.
- Size, for the three changes of this day: 128 KB first (from 126) and 244 KB in all (from 239).

## Out of scope

- Reading the days off out of a PDF, a spreadsheet or a calendar.
- Two schools with different counts or days off in one home.
