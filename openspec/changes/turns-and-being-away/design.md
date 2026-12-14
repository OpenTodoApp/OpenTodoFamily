# Design

**Turns are OpenTodo's own when everyone in them has an account.** OpenTodo has "take turns" (`rotation`): then it works
there too, and while this server is off. It only knows accounts, so as soon as one person has none, the names are in the
field "Turns" ("Ari, Bo, Sam") and this server hands over. Which of the two it is, nobody has to know.

**The next one is after who did it.** If Sam does Ari's turn, Sam has had a turn. This is what OpenTodo does, and it needs
no counting.

**A day that was moved is not a turn.** Only a finished day hands over, so this server looks for its record. Skipping a day
in OpenTodo hands over nothing either, as there.

**Away is a field on the person in OpenTodo,** "2026-12-20 – 2026-12-27", readable and possible to change there. One
period at a time: the next holiday is a new one.

**Being away uses the stand-ins that exist.** A chore whose open day falls in the period gets a stand-in: the next in turn
who is here, or nobody. The usual holder is written down, as for "I can't today". Whoever takes such a chore keeps it for
that day, also when the other one comes back early. A chore that does not repeat goes back too.

**One rule, one place.** `arrange` says who has a chore on its open day, from the task, what is written down, the turns and
who is away. Reading shows its answer at once; a change and a look every 30 seconds write it to OpenTodo.

**Who may say it:** oneself, or anyone for a person without an account, also on the shared screen, where they are.
"Today" is this server's, see `TZ` in the install guide.
