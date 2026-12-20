# Chore points

## Why

Issue #18 (first written as OpenTodo #2990): turns already pass the bins and the bathroom from person to person, but a
home cannot see who did how much. Chores differ in effort, emptying the dishwasher is not cleaning the oven, and with
children a simple count of points is often what keeps everyone going, or what the family settles an allowance on. Today
the only way is a counter outside the app, which knows nothing of the effort and misses what is ticked elsewhere.

## Decisions this would change

This change cuts across things the project has decided. They are named here so that the answer is a choice, not an
accident.

- **PLAN.md, "Da decidere":** personal stars are undecided, because they contradict the "no" to points that buy prizes.
  This change decides them in one form: each person's points are counted and shown, and buy nothing in Family. There is no
  prize, no shop, no approval, no screen time, no money.
- **PLAN.md, "Niente soldi" and "Mai: carte e paghette":** kept to the letter, Family holds no amount, currency or rate.
  But "Start again" exists so that a family can settle something outside the app, and an allowance is the usual thing.
  Whether that is still inside "mai" is the maintainer's call (open question 3).
- **`stars-together`:** it rejects a value for each chore ("a chore is worth what it pays") and says that no screen of
  Family shows how much any person added. With points on, both would be true of the jar only.
- **`the-thinking-counts`:** its out of scope says "a score, a ranking, a number beside a name: never, also not in
  Settings". With points on, a home that asked for it sees a number beside each name.
- **`the-kitchen-tablet-for-everyone`:** the end of one's chores has "nothing to collect". With points on, it gains one
  line.

Kept without exception: no ranking (people are never ordered or compared by points), no streak, nothing taken away, no
own API, household data in OpenTodo.

## What Changes

- **Off until a home turns it on.** A home that does not want points never sees a word about them.
- **A value on a chore**, from 1 to 10 or none, set by whoever may change chores. Every day of a repeating chore has it.
- **Points go to whoever did the chore**, by the answer the app already gives to "who did this": people with or without
  an account, helpers, the shared screen, a tick made in OpenTodo.
- **A count for each person:** this week, this month and in total, the same for everyone in the home to see, in the
  home's own order, as plain numbers. No order by points, no chart, no words that compare.
- **"Start again"** for one person: their total counts from now. Nothing is deleted, the week and the month stay.
- **Readable through OpenTodo**, which is where Home Assistant already reads: the value is a number on the chore and on
  each finished day, with who did it. Family adds no route for it.
- **BREAKING: none.** Two fields are made in OpenTodo the first time they are needed. No new OpenTodo version.

## Capabilities

### New Capabilities

- `chore-points`: a value for a chore, a count for each person, and where both can be read.

### Modified Capabilities

- None in `openspec/specs`. The sentences of the changes named above would be amended when this one is accepted (task 5.1).

## Impact

- The app: Settings (the switch), the chore form (the value), Today and the end of one's chores (one line), a new sheet
  "Points", a person's sheet ("Start again"); every text in English, Italian and German.
- The server: the count, worked out from what it already reads, and three actions on the existing route. No new route.
- Data in OpenTodo: a number field "Points" on the chores, a text field "Points since" on the people. The switch is
  configuration and stays in Family, as the switch of the week card does.
- Docs: `docs/in-opentodo.md` (the fields, and how to read the count from OpenTodo), `docs/using.md`, `PLAN.md`.
- The first load has a limit of 123 KB: the sheet and its words load only when points are on.

## Out of scope

- Prizes, a shop, approving anything, screen time, money amounts, a rate per point, an export of what is owed.
- A ranking, a streak, a chart over time, a list of what each person did (it is in OpenTodo), a notification.
- Points taken away, negative values, points for shopping, meals, dates or lists.
- Points that fill the jar of `stars-together`: the jar stays one tick, one star (open question 2).
- A route, token or integration of Family's own. A ready-made sum in OpenTodo's API or in its Home Assistant
  integration would be a change there.

Advances PLAN.md section 4, "Stelle, spente all'inizio", the personal kind, which this change would settle.
