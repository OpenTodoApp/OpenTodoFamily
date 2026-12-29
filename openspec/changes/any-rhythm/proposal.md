# Any rhythm

Asked in [#78](https://github.com/OpenTodoApp/OpenTodoFamily/issues/78).

## Why

A chore could come back every day, every week, about every two weeks, every month or on certain days. Every ten days or every three
months had to be set in OpenTodo.

## What Changes

- The chore form has **Every…**, with a number and days, weeks or months.
- A chore that has such a rhythm already, from the cleaning plan or from OpenTodo, opens on it and can be changed.

## Capabilities

### New Capabilities

- `any-rhythm`: a chore that comes back every so many days, weeks or months.

## Out of scope

- The third Friday of the month, and the other rules of OpenTodo: they stay as they are when the chore is changed here.
- The one field that reads a sentence, and appointments.

## Impact

The app only. The server already takes these rules, and OpenTodo counts the days.
