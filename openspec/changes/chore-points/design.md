# Design

**The version closest to the principles.** The issue asks for a value and a count; it does not ask for a contest. So the
count is a fact a home may look at, and nothing more: people stand in the home's own order, never by points; there is no
"most", "ahead", "behind", crown, bar or chart; no streak; no amount of money; nothing a point buys. A point is never taken
away: the only way one leaves is Undo of the tick that gave it. What it costs is said in the proposal: a number beside a
name invites comparing even when the app does not, and a value teaches that some chores "pay" more. That is why it is off
until a home asks for it, and why the maintainer decides (open questions 1 to 3).

**Off, in one place.** One switch in Settings, "Points for chores", off at first, changed by whoever may change people,
on their own device, as the week card is. It is configuration, so it stays in Family. Off means that no screen, sheet or
toast mentions points, and nothing about them is loaded. The values stay on the chores in OpenTodo; turning it on again
shows the same count as before.

**The value.** A whole number from 1 to 10, or none, in the chore form: "Points", with less and more. A chore without a
value gives nothing, as the issue asks ("optional"). Whoever may change chores sets it, since it is part of the chore; the
shared screen only when everyone may, as for any change to a chore. A ride is a chore and has no value until someone
gives it one.

**Where it lives in OpenTodo.**
- The value is a number field "Points" ("Punti", "Punkte") of the chores, made the first time points are turned on, with
  the token of whoever turns them on. OpenTodo has number fields; Family has only made text fields so far.
- A repeating chore is one entry whose date moves, so its value stays for every day. When a day is finished, OpenTodo
  makes a done entry for that day and copies every field of the chore into it, as they stand with that write. So each
  finished day keeps the value it had, and who did it, and a later change of the value touches no day of the past.
- "Start again" is a text field "Points since" ("Punti dal", "Punkte seit") on the person's entry in People, holding day
  and time, such as `2026-12-20 18:42`. A person with an account and no entry gets one then, as for Away and Place.
- The count itself is not stored. It is added up from the finished chores, which OpenTodo keeps without a time limit
  unless someone deletes them. The server already reads every chore of the home, open and finished, each time it reads
  the home, so the count needs no further call.
All of it is readable in OpenTodo and can be changed there. A value written there that is not a whole number from 1 to
10 counts as none.

**Who gets the points.** The same person the app already names for a finished chore, in "done by", in the count behind
"Can you take it?" and in the week card: the name in "Who" if there is one, else the account that ticked.
- On one's own phone: a chore that is mine or anyone's counts for me. A chore that is someone else's that day counts for
  them, whoever taps: that is how the app ticks today, and it is how an adult ticks for a child.
- On the shared screen: a tick in a person's column, or in their "one at a time", counts for that person. A chore that
  is anyone's asks "Who did it?"; "Someone" gives the points to nobody.
- A person without an account is named in "Who", so the points are theirs. A helper's link ticks with its maker's token
  and the helper's name: the points are the helper's.
- A chore in turns: whoever did it, by the rules above. Whose turn is next does not depend on points.
- Ticked in OpenTodo: a chore whose "Who" names someone counts for them; otherwise for the account that ticked. A tick
  through a public link of OpenTodo has no account, so without a name in "Who" it counts for nobody. A skipped day
  counts for nobody.
- Subtasks, the entries of "Who looks after what", shopping, meals and dates never count.

**The count.** For each person of the home: this week (Monday to Sunday, as rooms in turns and the week card), this
month (the calendar month), and in total, or "since 20 Dec" after Start again. Days begin by the server's clock (`TZ`). A
tick counts for the moment it was made, not when it arrived. The server works it out and sends it with the home, to
phones and the shared screen: the issue asks for a count the household can see. A helper is not the household: a
helper's link gets the helper's own count and nobody else's. The count behind "Can you
take it?" stays what it is, chores and not points, and is still never shown.

**Start again.** On a person's row in "Points", for whoever may change people, on their own device: "Start Bo's count
again?" and one button. Their total then counts from that moment; week and month do not change; no finished chore is
touched. Undo puts the moment before back. Family names no reason: whether something was paid, promised or simply reset is
the family's. A tick made before that moment that arrives after it (a phone without a network) is written one moment
after it, so that it is not lost between two counts.

**The screens.**
- Chore form: one row "Points", none, or 1 to 10. The main action stays Save.
- "Points", a sheet. Its one main action is Start again, on a row, for those who may; everyone else reads. At 390 px:
  one row per person, in the order the home set for the shared screen, face and name, then three numbers with their words
  under them ("12 this week", "40 this month", "73 since 1 Dec"). On the tablet the same rows, larger, two columns of rows
  when there is room. No totals for the home, no sorting.
- Today on a phone: one row at the end of the chores, "Your points: 12 this week", which opens the sheet. With a jar, the
  jar's row comes first. The toast of a tick says the value: "Bins done · 3 points".
- Shared screen: Today's columns show no number, so the kitchen wall is not a scoreboard. The end of one's chores says
  "All done, Bo" and, under it, "12 points this week". The line under the columns gains "Points", which opens the sheet.
- At rest: nothing.

**Offline, twice, Undo.** A tick without a network counts at once on that device, and for everyone when it arrives, for
the time it was made. A double tap is one tick and its points once. Undo of a tick takes its points back; after the
minutes in which Undo works, the points stay, and the finished entry can be removed in OpenTodo. Setting a value, the
switch and Start again need the network, and say so when they fail, as changing a chore does. Sent twice, each is done
once.

**Nothing is taken away, also by accident.**
- A chore that is removed: its finished days are entries of their own and keep their points.
- A person who leaves is no longer in the count; their finished chores stay in OpenTodo, and the count is back if they
  return.
- A person without an account who is renamed, or who gets an account: finished chores keep "the name of then" today, and
  the count goes by name. So with points on, the finished chores that carry points are rewritten with the new name.

**With `stars-together`.** They coexist and do not mix. The jar is the home's, counts ticks, one each, and never shows a
person. Points are a person's, count values, and never show a sum for the home. A home can have either, both or
neither. The jar is still what a home is offered first, as PLAN.md says.

**Home Assistant and "the API".** Family has no public API and gets none. What the issue needs is met by OpenTodo's own:
the chores with their "Points", and the finished chores with "Points", `completed_by`, "Who" and `completed_at`, which
OpenTodo's task list can limit by completion time and time zone. `docs/in-opentodo.md` gets a recipe for a Home Assistant
sensor that adds them up. What does not work this way: there is no ready sum for a person, so whoever reads must add up
and must repeat Family's rules (name before account, Monday, "Points since"); and OpenTodo's Home Assistant integration
shows lists, counts, a calendar and events, not fields, so it needs a sensor of one's own beside it.

**Size.** The sheet, the row and their words load on their own, only when points are on. The count comes with the home.
The limit of the first load is 123 KB.

## Risks / Trade-offs

- A number beside a name is compared, whatever the app says → off at first, no order, no words; task 6.1 asks the homes.
- Finished chores deleted in OpenTodo, by hand or by "Clear completed" in Home Assistant, take their points with them →
  said in `docs/in-opentodo.md`; a stored count would not have this, see open question 5.
- A new person with the name of one who left gets that name's finished chores → Start again on their row.
- A wrong tick found after Undo is over keeps its points → remove the finished entry in OpenTodo.
- A late tick moved to just after Start again is dated a little later than it was made, against the rule of
  `chores-without-network` → only in that case, and only so that no point falls between two counts.
- Anyone can tick a chore for its holder, so points can be given, not only earned → that is today's rule, see open
  question 6.

## Open questions

Each with what this change does now, and the other way.

1. **Per-person numbers at all.** Now: yes, behind the switch. Smaller: only the value, which weights the jar of
   `stars-together`, and no count for a person anywhere.
2. **One word or two.** Now: "points", apart from the jar's stars, which stay one per tick. Other: call them stars, as
   PLAN.md's "stelle personali", and let a chore's value fill the jar too.
3. **Start again, and allowances.** Now: a neutral restart, no money, no reason. Smaller: leave it out; "this month" is
   enough for a monthly allowance, and "mai: paghette" stays untouched.
4. **The shared screen.** Now: no number on the columns, one line at the end of one's chores, the sheet on a tap.
   Smaller: phones only, and for someone without a phone only their own line. A helper's link shows only the helper's
   own count, unlike the rest of what it reads, which is what the kitchen tablet reads.
5. **Where the count is.** Now: counted, not stored, read from OpenTodo with a recipe. Other: Family also writes each
   person's three numbers into fields of their entry in People, which makes Home Assistant one line and costs a write at
   every tick; or OpenTodo's integration gains a sensor, in a change there.
6. **Doing someone else's chore.** Now: the points follow the app's present answer, the holder of that day. Other: with
   points on, a tick of someone else's chore asks "Who did it?", as the shared screen does for a free one.
7. **A chore without a value.** Now: nothing. Other: one point, so that turning points on needs no work.
8. **Who may.** Now: the switch and Start again need "people", the value needs "chores". Other: a third permission, as
   PLAN.md's "approvare premi".

Tried on an OpenTodo built from its `main` (53ce4a95b), with the tokens Family uses, which are limited to the workspace:
- The owner's token and a member's token can both make a number field in the chores. "Points since" can be made in
  People and written on a person's entry with the owner's token.
- Finished days keep their points and who did them after the chore's value is changed, after the chore is removed, and
  after OpenTodo's trash is emptied.
- "Who" on a finished day can be rewritten; its points, the account that ticked and the moment stay.

Tasks 1.1 to 1.3 keep these as contract tests, which also run against the oldest OpenTodo that Family supports. That one
was not tried.
