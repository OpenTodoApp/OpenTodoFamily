# Design

**OpenTodo's own rule.** "every weekday" and "every monday, thursday" already repeat there, so the days hold also without
Family.

**The day moves.** A chore whose day falls in the holidays gets its first day after them, as a task with a day. No hidden state:
OpenTodo shows the same day.

**Holidays that change.** When they get shorter or go, a chore that waited for them comes back to the first of its days that
they had taken. One that was given another day by hand stays there.

**Only where it is of use.** The checkbox shows with "On certain days", or once the home has written holidays.
