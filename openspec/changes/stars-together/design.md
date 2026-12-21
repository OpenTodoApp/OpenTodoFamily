# Design

**One jar, no names in it.** The only number on screen is the home's: "23 of 40". There is no list of who put what in, not
even in a detail sheet, and no chart over time. What each person did is in OpenTodo's own history, as it is already; Family
does not add it up.

**One tick, one star.** A value for each chore would have to be agreed, argued about and kept fair, and would teach
that a chore is worth what it pays. So every chore counts one, large or small, and the home only agrees on the size of the
jar. A ride to school counts as any chore. Shopping, meals and dates do not count: they are not chores. Amended on
21 December 2026: a home that turns on each person's stars (`chore-points`) gives chores a value of 1 to 10, and then a
chore puts its value in the jar, so that a star is the same thing everywhere. The jar still never shows a person. The
goal's entry reuses the field "Stars" of the chores for how many it takes, and is never counted as a chore done.

**The size, suggested.** When a goal is set, Family proposes how many stars: the chores the home did in the last seven days,
rounded to the nearest five, at least ten. A new home without history gets twenty. It can be changed: a home that wants a
longer goal makes it larger. A jar that fills in about a week keeps children interested; one that takes months does not.

**Where it lives in OpenTodo.** The goal is an undated entry in a section "Stars" ("Stelle") of the chores project, as "Who
looks after what" is: its title is the goal, a text field "Stars" ("Stelle") holds how many, and the moment it was made is
when counting starts. Section and field are made the first time a goal is set, with the token of the person who sets it.
When the goal has been had, the entry is completed, and stays readable in OpenTodo as a done entry. The stars are counted,
not stored: the chores completed since the goal was made, each finished occurrence of a repeating chore once. Chores
never write anything about stars, so nothing is lost if the goal goes away.

**Off unless there is a goal.** There is no setting. Without a goal, no jar is shown anywhere, and nothing about stars
is loaded. Stopping a goal before it is full asks once, and is undone with Undo.

**Who sets it.** Whoever may change the home's chores, from Home, on their own device. The shared screen shows the jar
but does not set, change or end a goal, as it does not set the order of people.

**The screens.** The one main action is not on the jar: it is ticking a chore, which the jar only answers.
- Phone, 390 px: a single row at the end of Today's chores, with a small jar, the goal and "23 of 40". A tap opens the goal;
  for those who may change it, with Change and Stop. The row gains one when a chore is ticked, without moving anything else.
- Shared screen: a jar in the bar under the columns, beside the faces of those who are done, large enough to read from the
  table, filled in proportion. A tick on the tablet sends one star from the row to the jar, for 600 ms; with reduced motion
  the number changes and nothing moves.
- At rest: one line, "Pizza night: 23 of 40", with the rest of the day.
- Full: the jar glows softly and says "Pizza night: you did it". No sound unless the home turned sounds on. On the device
  of whoever may end it: "We had it", which completes the goal and offers to set the next one.

**Offline, twice, Undo.** A chore ticked without a network counts at once on that device, and in the home's jar when it
arrives. A double tap is one tick and one star, as the server already drops the second. Undo of a tick takes its star
back: that is Undo, not a punishment, and it is the only way a star leaves the jar.

**Size.** The jar and its words load on their own, only when a goal exists; the count is part of what the server sends,
so the first load grows by the count only.

## Open question

Whether a person's own token can make the section and field and complete the entry (as for "Place" on people, it should).
Task 1.1 checks it against a real OpenTodo.
