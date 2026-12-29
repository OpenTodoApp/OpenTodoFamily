# I'll get it

Asked in [#72](https://github.com/OpenTodoApp/OpenTodoFamily/issues/72).

## Why

Two people in the same store look for the same milk, because nothing says that one of them is on their way to it. Ticking it early
is no answer: it is not in the cart yet. A list for a party has the same gap over several days.

## What Changes

- A thing on Shopping, or on another list that several people see, can be somebody's before it is ticked. Their face is on it.
- Holding a tile in Shopping, or **⋯** on another list, says who. In the apps, holding a tile makes it mine, and holding it again
  gives it back.
- Someone else's is never taken away without a word: the app says who has it.
- What is bought and comes back for the next trip is nobody's again.

A tap still puts a thing in the cart, whoever has it, and nobody has to say anything.

## Capabilities

### New Capabilities

- `i-get-it`: who gets or does a thing on a list.

## Out of scope

- People without an account. OpenTodo assigns only to accounts, and only to those who see the list.
- A helper's link: it shows the faces and cannot say who.
- Days, reminders and notifications of our own. What needs a day is a chore.
- "Only mine": a list is short enough to look at.

## Impact

One field more in what the server sends, one new action, and Shopping on the web, Android and iOS. No new route, no dependency and
nothing new for people to set up. An app that is not updated yet shows Shopping as before.
