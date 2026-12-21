# Design

Builds on tioan's design in #19, with the maintainer's answers of 21 December 2026 to its eight open questions:

| | Question | Answer |
| --- | --- | --- |
| 1 | Numbers for each person at all | Yes, behind the switch |
| 2 | One word or two | Stars, one word: a chore's value is its stars, for the person and for the jar |
| 3 | Start again | Not in the first version |
| 4 | The shared screen | Yes, and every other place the app is: not phones only |
| 5 | Where the count is | Counted, not stored |
| 6 | Doing someone else's chore | The app's present answer: the holder of that day |
| 7 | A chore without a value | One star |
| 8 | Who may | The switch needs "people", the value needs "chores" |

**The version closest to the principles.** The count is a fact a home may look at, and nothing more: people stand in the
home's own order, never by stars; there is no "most", "ahead", "behind", crown, bar or chart; no streak; no amount of
money; nothing a star buys. A star is never taken away: the only way one leaves is Undo of the tick that gave it. A number
beside a name invites comparing even when the app does not, and a value teaches that some chores are worth more: that is
why it is off until a home asks for it.

**Off, in one place.** One switch in Settings, "Count stars for chores", in a group "Stars for each person", off at
first, changed by whoever may change people, on their own device, as the week card is. It is configuration, so it stays
in Family's own store. Off means that no screen, sheet or toast mentions stars, the server sends no count, and the
sheet's code is not loaded. The values stay on the chores in OpenTodo; turning it on again shows the same count as
before.

**The value.** A whole number from 1 to 10, in the chore form, as "Stars" with a minus and a plus, shown only with stars
on. A chore nobody gave a value is worth 1. Whoever may change chores sets it, since it is part of the chore. A change of
a chore that does not say its stars (an older app, a ride, the plan of the rooms) leaves them as they are.

**Where it lives in OpenTodo.**
- The value is a number field "Stars" ("Stelle", "Sterne") of the chores, made the first time stars are turned on, with
  the token of whoever turns them on. A chore without it, or with anything but a whole number from 1 to 10, is worth 1.
- A repeating chore is one entry whose date moves, so its value stays for every day. When a day is finished, OpenTodo
  makes a done entry for that day and copies every field into it, as they stand with that write. So each finished day
  keeps the value it had and who did it, and a later change of the value touches no day of the past.
- The count itself is not stored. It is added up from the finished chores, which OpenTodo keeps without a time limit
  unless someone deletes them. The server already reads every chore of the home, open and finished, each time it reads
  the home, so the count needs no further call.

All of it is readable in OpenTodo and can be changed there.

**Who gets the stars.** The same person the app already names for a finished chore, in "Done", in the count behind "Can
you take it?" and in the week card: the name in "Who" if there is one, else the account that ticked.
- On one's own phone: a chore that is mine or anyone's counts for me. A chore that is someone else's that day counts for
  them, whoever taps: that is how the app ticks today, and how an adult ticks for a child.
- On the shared screen: a tick in a person's column, or in their "one at a time", counts for that person. A chore that is
  anyone's asks "Who did it?"; "Someone" gives the stars to nobody.
- A person without an account is named in "Who", so the stars are theirs. A helper's link ticks with its maker's token
  and the helper's name: the stars are the helper's.
- A chore in turns: whoever did it. Whose turn is next does not depend on stars.
- Ticked in OpenTodo: the name in "Who", else the account that ticked. A skipped day counts for nobody.
- Subtasks, the entries of "Who looks after what", shopping, meals and dates never count.

**The count.** For each person of the home: this week (from Monday), this month (from the first) and in all. Days begin
by the server's clock (`TZ`). A tick counts for the moment it was made, which an offline tick keeps. The server works it
out and sends it with the home, to phones, computers and the shared screen. A helper's link gets the helper's own count
and nobody else's. The count behind "Can you take it?" stays what it is, chores and not stars, and is still never shown.

**The screens.** One star drawing everywhere, filled, in the yellow of the person hues (`--on-yellow`).
- Settings: the switch, with one line under it: "Each chore is worth 1 to 10 stars, for whoever does it."
- Chore form: one row "Stars", minus, the number, plus. The main action stays Add or Save.
- Today, on a phone and a computer: one row "Your stars · 12 this week", above "Done"; on a computer it stands in the
  right column. It opens the sheet.
- The sheet "Stars": everyone has a card, in the order the home set for the shared screen: face and name, then three
  numbers with their words under them ("12 this week", "40 this month", "73 in all"). One column of cards, the same at
  390 px and on a tablet, in the sheet's own width. No total for the home, no sorting. It has no main action: it is read.
- The toast of a tick: "Bins: done · 3 stars".
- Shared screen: Today's columns show no number, so the kitchen wall is not a scoreboard. The line under the columns gains
  "Stars", which opens the sheet. The end of one's chores in "one at a time" says "All done, Bo" and, under it, "12 stars
  this week".
- The native apps' Today: one line in the card of the day, "Your stars · 12 stars this week"; tapped, the page's Today,
  where the row opens the sheet. The apps need no new code for it: the line is one more of the day's lines the page sends.
- At rest: nothing.

**Offline, twice, Undo.** A tick without a network counts at once on that device, and for everyone when it arrives, for
the time it was made. A double tap is one tick and its stars once. Undo of a tick takes its stars back; after the minutes
in which Undo works, the stars stay, and the finished entry can be removed in OpenTodo. Setting a value and the switch
need the network, and say so when they fail, as changing a chore does. Sent twice, each is done once.

**Nothing is taken away, also by accident.**
- A chore that is removed: its finished days are entries of their own and keep their stars.
- A person who leaves is no longer in the count; their finished chores stay in OpenTodo, and the count is back if they
  return.
- A person without an account who is renamed: with stars on, the finished chores that name them are rewritten with the
  new name, so the stars stay theirs. One who gets an account with the same name keeps them, since "Who" names them.

**With `stars-together`.** Not built yet. When it is, the jar is the home's and never shows a person, and the personal
count never shows a sum for the home. With personal stars on, a chore puts its value in the jar, so that a star is the
same thing everywhere; with them off, one tick is one star, as that change says. The jar's goal entry, in the chores
project, reuses the same "Stars" field for how many it takes, and is never counted as a chore done.

**Home Assistant and "the API".** Family has no public API and gets none. OpenTodo's own has the chores with "Stars", and
the finished chores with "Stars", `completed_by`, "Who" and `completed_at`. `docs/in-opentodo.md` says how to add them
up. There is no ready sum for a person, so whoever reads must repeat Family's rules (name before account, Monday, 1 for
none).

**Size.** The sheet, the row and their words load on their own, only when stars are on; the first load gains one word per
language for the toast. The limit of all the code goes from 194 to 196 KB (195.9 with this change).

## Risks / Trade-offs

- A number beside a name is compared, whatever the app says → off at first, no order, no words that compare; a unit
  test fails on such words in any language; task 6.1 asks the homes.
- Finished chores deleted in OpenTodo, by hand or by "Clear completed", take their stars with them → said in
  `docs/in-opentodo.md`.
- A new person with the name of one who left gets that name's finished chores → rare; the name can be changed.
- A wrong tick found after Undo is over keeps its stars → remove the finished entry in OpenTodo.
- Anyone can tick a chore for its holder, so stars can be given, not only earned → that is today's rule.
- Without "Start again", a family that settles something counts by the month → enough for the first version; it can come
  later as its own change.
