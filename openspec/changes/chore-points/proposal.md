# Stars for each person

First proposed by tioan in #19 for issue #18 (first written as OpenTodo #2990), as "points". Decided by the maintainer on
21 December 2026: build it, call them stars, off until a home turns it on, everywhere the app is.

> Since 24 December 2026: rewards and a yes for a chore done, both out of scope here, were decided by the maintainer and are
> in the changes `rewards` and `stars-wait-for-a-yes`. Without them turned on, this change holds as written.

## Why

Turns already pass the bins and the bathroom from person to person, but a home cannot see who did how much. Chores
differ in effort, emptying the dishwasher is not cleaning the oven, and with children a simple count is often what keeps
everyone going, or what the family settles an allowance on. Today the only way is a counter outside the app, which knows
nothing of the effort and misses what is ticked elsewhere.

## Decisions this changes

The maintainer chose to override these for the homes that turn stars on, and only for them:

- **PLAN.md, section 4, "Personali" and "Niente soldi":** personal stars exist, and buy nothing in Family: no prize, no
  shop, no approval, no money. What a family does with them outside the app is theirs.
- **PLAN.md, "Da decidere":** decided by this change.
- **PLAN.md, "Mai: carte e paghette":** Family still holds no amount, currency or rate. A family may settle an allowance
  on the count, outside the app.
- **`stars-together`:** "one tick, one star" and "no value for each chore" hold while personal stars are off. With them
  on, a chore is worth its stars everywhere, also in the jar, which still never shows a person.
- **`the-thinking-counts`:** "a number beside a name: never" holds while personal stars are off.
- **`the-kitchen-tablet-for-everyone`:** "nothing to collect" at the end of one's chores holds while personal stars are off.

Kept without exception: no ranking (people are never ordered or compared by stars), no streak, nothing taken away, no
prize, no money in the app, no own API, household data in OpenTodo.

## What Changes

- **Off until a home turns it on**, in Settings, by whoever may change people. A home that does not want stars never
  sees a word about them.
- **A chore is worth 1 to 10 stars**, set in the chore form by whoever may change chores. A chore nobody gave a value is
  worth 1, so turning stars on needs no work.
- **Stars go to whoever did the chore**, by the answer the app already gives to "who did this": people with or without
  an account, helpers, the shared screen, a tick made in OpenTodo.
- **A count for each person:** this week, this month and in all, in the home's own order. No order by stars, no chart,
  no words that compare.
- **Everywhere:** phones, the computer, the kitchen tablet, and the native apps' Today.
- **Readable through OpenTodo:** the value is a number field "Stars" on the chore and on each finished day, with who did
  it. Family adds no route for it.
- **BREAKING: none.** One number field is made in OpenTodo the first time stars are turned on. No new OpenTodo version.

## Capabilities

### New Capabilities

- `chore-points`: a value for a chore in stars, a count for each person, and where both can be read.

### Modified Capabilities

- None in `openspec/specs`. The sentences of the changes named above are amended in their own files.

## Impact

- The app: Settings (the switch), the chore form (the value), Today on a phone and a computer (one row), the toast of a
  tick, a sheet "Stars", the kitchen tablet (a link under the columns, a line at the end of one's chores), the native
  apps' Today (one line in the day's card); every text in English, Italian and German.
- The server: the switch, the value, and the count, worked out from what it already reads. No new route.
- Data in OpenTodo: a number field "Stars" ("Stelle", "Sterne") of the chores. The switch is configuration and stays in
  Family, as the switch of the week card does.
- Docs: `docs/in-opentodo.md`, `docs/using.md`, `PLAN.md`, and the three changes above.
- Size: the sheet and its words load only when stars are on; the limit of all the code goes from 194 to 196 KB.

## Out of scope

- "Start again" for one person's count (in #19): left out of the first version; "this month" is enough for a monthly
  allowance.
- Prizes, a shop, approving anything, screen time, money amounts, a rate per star, an export of what is owed.
- A ranking, a streak, a chart over time, a list of what each person did (it is in OpenTodo), a notification.
- Stars taken away, negative values, stars for shopping, meals, dates or lists.
- A route, token or integration of Family's own. A ready-made sum in OpenTodo's API or its Home Assistant integration
  would be a change there.

Advances PLAN.md section 4, "Stelle, spente all'inizio", the personal kind, which this change settles.
