# Chores on school days

Asked for by someone who uses Family with two children, and approved by the maintainer on 24 December 2026.

## Why

"Pack the school bag" is not for Saturday, nor for the holidays. Today it is there every day, and someone removes it and puts
it back.

## What Changes

- A chore can come back "On certain days" of the week. Monday to Friday is chosen at first.
- A chore that repeats can be "Not in the school holidays".
- Settings has the school holidays, as pairs of days.

## Capabilities

### New Capabilities

- `school-days`: chores on certain days of the week, and left out in the school holidays.

## Impact

- A field "Holidays" on the chores that skip them, made when it is first needed. The rule of the days is OpenTodo's own.
- When the holidays are is a setting of Family. One action, no new route, nothing fetched from elsewhere.

## Out of scope

- Holidays by country or school, which would need a source outside the home.
