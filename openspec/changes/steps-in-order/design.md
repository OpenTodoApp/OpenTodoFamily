# Design

**Where they are in OpenTodo.** Each step is a subtask of the chore, in its order, and its title tells it apart: a chore
has each title once. So the app sends the steps as lines of text, a step that keeps its title keeps its tick, and nothing
needs an id before the server has named it.

**Beginning again.** OpenTodo 1.21 opens the subtasks of a repeating task again when the task moves on, if the task says so
(`reopen_subtasks`), also when it was finished in OpenTodo. Older ones refuse the field. There Family opens them itself
when the chore is ticked in Family.

**The last step** is the tick of the chore: one action, one Undo, and it says who did it. OpenTodo then finishes the steps
that are left. Undo puts every step back as it was before.

**Without a network** a step waits as a tick does. It names the day the person saw, so one that arrives after the day is
done changes nothing.

**Steps are not chores.** They count neither for the stars nor in the week at a glance.

**Screens.** The one main action at 390 px is "Done", under the step in large letters. In the form, steps are behind one
line until someone wants them, and are written one per line, so that putting them in order is moving a line.
On the kitchen tablet a tap on a face goes through that person's chores, and now through their steps.
