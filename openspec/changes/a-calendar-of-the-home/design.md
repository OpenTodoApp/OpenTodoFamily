# Design

**Where it is in OpenTodo.** An appointment is a task with a day and a time in a section "Appointments" of the list
People, as dates are, and for the same reason: a list of its own would need the owner's password in every home. It shows
in OpenTodo's calendar too. The field "For" has the names, "Where" the place, and "Since" the first day of those that
repeat. The task is assigned when it is one person's and they have an account.

**Not as calendar events.** The tokens Family has are limited to one workspace, and OpenTodo refuses changes to calendar
events with them.

**What repeats** is every so many days, counted from the first day, so the app can draw any month without asking. A rule
that only OpenTodo knows, such as "every month", is kept, and shows the next day only.

**When a day is over,** the server moves what repeats to its next day and ticks the rest, as it does with dates. What is
over stays in the calendar for two months.

**Who goes** is a chore, as with the calendars that are read, tied to the appointment by its id. It repeats when the
appointment does, moves with it, and goes to the trash with it. It is one change and one Undo. Someone who may not change
chores changes the appointment alone.

**For anyone who lives together.** Dropping off and picking up is folded behind one line for everybody: the app does not
guess from a role or a missing account who has to be brought. The demo has it for flatmates as well.

**The other calendars.** The household has nine days of them. For other weeks the app asks for six weeks at a time. When
that fails, it says so and the home's own appointments stay.

**Screens.** The one main action is +. At 390 px: the week with dots in people's colours, then the chosen day and the six
after it; or the month with the chosen day below. On the tablet and a computer: seven columns, with the faces above to
look at one person. The prototypes are in the canvas "Calendario di casa".

**The bar** has five places, as many as fit. Cleaning is opened less often than the calendar, and what is due is in Today.
