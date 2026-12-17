## Context

`native-shopping` made the pattern: the page sends a view in words, the app draws it and sends intents back. Today has
more than chores (the week card, requests, dates, the first chores): those stay in the page.

## Goals / Non-Goals

**Goals:** the day's chores drawn by the phone, in the chosen look, with the same actions and Undo as the page.

**Non-Goals:** the week card, requests, near dates and the one-at-a-time view natively; the kitchen tablet (it keeps
the page's columns).

## Decisions

### D1. The chores natively, the rest in the page

The app draws the groups of chores and one card for the day (the next event and tonight's meal, or "The day"). That
card opens the page's own Today, which has all of it, until the person leaves Today. A tap on a chore's name opens its
sheet in the page; when the sheet closes, the app's Today is back.

### D2. Ticks and takes through the page's actions

`tick` and `take` find the chore by id and call the same actions as the page's rows, so whose tick it is, offline and
Undo stay the page's. The last line said (the page's toast) goes into the view as `notice`, and `undo` calls its Undo.

### D3. The look of native Shopping

As `native-shopping` D3: OpenTodo's glow, title, cards with a count, the 24-point ring and the Undo toast; Family's
mark, name and faces, and each chore's picture (the page's own name for it) in the hue of whose it is.

## Risks / Trade-offs

- **Two screens for one day.** Only the chores and the brief are drawn twice; everything else is the page's.
