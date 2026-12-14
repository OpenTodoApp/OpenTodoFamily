# Design

**Two chores, and nothing new to learn.** They are in Today, in the next days and in "one at a time", can be given back, taken
and ticked, and remind like any other. OpenTodo shows them as tasks.

**The link is kept by this server.** In OpenTodo it would be an unreadable field on every task. If it is lost, two ordinary
chores are left. The time is not written into the chore but read from the appointment, so it is always the current one.

**A chore follows its appointment once.** The link remembers on which day the chore was put. If somebody has moved the chore
since, it is theirs and stays. An appointment that is out of sight, deleted or too far ahead, changes nothing: the two cannot be
told apart, and removing a chore by mistake is worse than leaving one.

**A moved appointment is found by its `uid`.** OpenTodo makes the id of an event from its time, so it is another one after a
move. When an appointment is gone, its calendar and `uid` are looked for over three months: found once, it has moved; found more
often, it is a series, and what is left are other appointments.

**Not for bin days.** An appointment that lasts all day in a calendar of nobody in particular offers nothing.
