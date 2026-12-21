# The thinking counts

## Why

In a home, the person who wanted an app like this usually ends up assigning, reminding and then doing what is left. The
research for PLAN.md found it again and again, and a user of r/ProductivityApps put it plainly: "anyone can take it"
quietly becomes the same person every time, and "the person remembering everything may also end up reminding everyone
to claim something, which is the same job with a dashboard". Apps count who does things; the weight is in who thinks of
them: noticing that the milk is gone, writing the list, deciding the meals, asking, reminding. Family already says no to
blame, rankings and streaks. It can go one step further and make that load visible, and easy to hand over, without
becoming a scoreboard and without asking anyone to organise a meeting.

## What Changes

- **The words.** Nothing in Family calls a person's part of the home "help". A test keeps it so.
- **"Can you take it?"** A chore that is anyone's and still free at midday is suggested, quietly, to one person: the one
  who did fewest chores in the last two weeks, among those who are home. Only that person sees it, on their own phone,
  with "I'll take it" and "Not today". Nobody else sees that it was suggested, and no number is ever shown.
- **"I can't today", fairly.** A chore given back already becomes anyone's for the day; now it is not suggested back to
  whoever gave it, and it is suggested to someone else as above. Nobody is asked why.
- **Rooms in turns.** A room can change hands by itself every week, so that its thinking moves too: who looks after the
  meals or the shopping this week has all of it, from noticing to finishing.
- **The week, at a glance.** On Sunday evening and Monday a card at the top of Today, on each person's phone, shows the
  week of the home: two shapes, doing and thinking, in the colours of its people, without numbers or names written, one
  sentence about the home, "I'll take something" and "Thank you". It needs no meeting, nothing has to be done, and it goes
  away by itself. It can be turned off.

## Capabilities

### New Capabilities

- `the-thinking-counts`: the load of a home made visible and easy to hand over, without scores.

### Modified Capabilities

- None: Today, the rooms and Settings gain what is described in `the-thinking-counts`.

## Impact

- The app: Today (the suggestion, the card), the chore sheet, Cleaning and a room's sheet (turns), Settings (the card
  on or off), every text in English and Italian (the words).
- Data: the suggestion is worked out on each device from what it already has, and stored nowhere. A room in turns is a
  field on the room's entry in "Who looks after what". The card needs to know who added things, which OpenTodo does not
  give Family today: see the open question in design.md. Not **BREAKING**.
- The first load is at its limit (120.0 of 120 KB): the card is loaded only on the days it shows.

## Out of scope

- A score, a ranking, a number beside a name, a history by person, an export: never, also not in Settings. Amended on
  21 December 2026: a home that turns on each person's stars (`chore-points`) sees a number of stars beside each name,
  in the home's order; a ranking, a history by person and an export stay out.
- Rewards, stars for a person (that is `stars-together`, which counts the home only).
- Anything on the shared screen: the suggestion and the card are on a person's own phone only.
- A new kind of notification: the three of `few-notifications` stay the only ones.

Advances PLAN.md iteration 6 ("I quindici minuti della settimana"), which becomes the card that needs no meeting.
