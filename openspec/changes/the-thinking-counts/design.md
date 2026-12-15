# Design

**Seen by one, never by the room.** A suggestion is between Family and one person. It shows on that person's phone and
nowhere else: not on the shared screen, not on the phones of the others, not in a sheet. Asked in front of everyone,
"Can you?" becomes pressure; asked alone, it is an offer that costs nothing to refuse.

**Who is asked.** At midday, local time of the device, each chore that is anyone's on that day and still free is
suggested to one person: among the people of the home with an account (the others have no phone of their own to see it),
who are not away, and who did not give that chore back today, the one with the fewest chores done in the last fourteen
days. Equal counts go by the order of people on the kitchen tablet, then by name. When there are several free chores, the
first goes to the first person, the next to the one after, so one person does not get them all. The count is never
shown, anywhere: it only chooses.

**Worked out, not stored.** Every phone has the chores, the completions of the last two weeks, who is away and who gave
what back. So each works out the same suggestion by itself, with no server, no field in OpenTodo and nothing to sync.
"Not today" is kept on that device only, until the end of the day: the chore stays anyone's, it is not suggested to
anyone else that day, and nobody learns it was refused.

**Where it shows.** On the suggested person's Today, the chore stays in "Who can?", first, with one line under it: "Can
you take it?" and two buttons, "I'll take it" and "Not today". Taking it is the existing Take, with its Undo. The row is
not tinted, not marked, not counted.

**"I can't today."** It stays as it is: the chore is anyone's for that day, and nobody is asked why. What changes is that
the suggestion skips whoever gave it back. A chore in turns goes back to its turn the next time, as today.

**No notification.** The three notifications of `few-notifications` stay the only ones. A suggested chore is not "a chore
of theirs", so the daily notice does not count it.

**The words.** No screen says "help" for what a person of the home does: "your part", "can you take it?", "I'll take
it". "Help" is used only for someone from outside who helps now and then, as in "Link for helping". A unit test reads
both languages and fails on any other.

**Rooms in turns.** "A week each" ("Una settimana a testa") in a room's sheet. Its people are written, in turn order, in
the field "Turns" of the room's entry in "Who looks after what", turned so that whose week it is follows from the date
alone: the one at the place of the week, counted in Mondays since 5 January 1970. Nothing else is remembered, and the
app and the server work it out the same. The server's regular settling gives the room, with its chores, to whose week it
is, so it changes on Monday also with nobody's app open; a room someone was asked to take waits for the answer. Joining
or leaving the room joins or leaves the turns; passing it by hand goes on from whoever took it. Today says it once a week,
on that device: "This week it's yours: Kitchen".

**The week, at a glance.** From Sunday 18:00 to Monday 23:59, a card at the top of Today on every phone with an account,
never on the shared screen. Inside:
- Two shapes side by side, "Doing" and "Thinking", each a bar of coloured parts, one per person, in their colour, as wide
  as their share of the week. No numbers, no names written; a screen reader says the shares in words ("mostly Ari, some
  Sam"), not in numbers.
- One sentence about the home, never about a person: "The thinking was mostly in one place this week."; "The week was
  shared well." It never says who did less.
- "I'll take something": the room that weighed most, offered to this person with one tap, as a Pass to themselves that
  its holder answers as any request.
- "Thank you": choose one person, who gets "Ari says thank you" in their Today on their next opening. Not a notification.
- A cross to close it; closed, it does not come back that week. If nobody touches it, it is gone on Monday night.
- Off in Settings for the whole home by whoever may change the home; on at first, with a line saying it can be turned off.

**Doing and thinking.** Doing is the chores done and the things bought. Thinking is what was added or decided: chores,
things on the shopping list and the other lists, meals planned, requests made, rooms passed. Things done on the shared
screen by someone without an account count for the home, and for nobody.

**Who added something.** Family knows who ticked a chore (OpenTodo's `completed_by`), but not who added a chore, an
item or a meal. Decided: OpenTodo sends `created_by` on a task, stamped by its server, as it stamps `completed_by`; this
is asked of OpenTodo in a change of its own. Family reads it when it is there. The server sends the week only when some
task says who made it: with an older OpenTodo there is no week, and no card, rather than half a picture.

**The counts.** The server counts, and sends them with the home as `load`: the chores each person did in the fourteen
days before today (whom a free chore is offered to; the home it sends has only the last days of finished chores), and
for the week looked back on, doing, thinking and the rooms by how much happened in them. A shared screen gets none of
it. The app never shows them as numbers.

**"I'll take something" and "Thank you".** The first is an offer: a request to hand the area over in the other
direction, written "Ari ← Sam" in "Asked", that whoever holds the room answers as any request, and that is told as one.
"Thank you" is kept by the server for eight days, and said once on the other person's phone; it is no notification.

**The first load.** The suggestion is a few lines in Today's code. The card and its words are loaded only on the days it
shows.
