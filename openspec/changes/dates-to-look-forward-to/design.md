# Design

**Where it is in OpenTodo.** A date is a task with a day, in a section "Dates" of the list People, and it repeats every
year if it does. It is called "Luce's birthday" there, so it makes sense in OpenTodo's own calendar too. A list of its own
would have needed the password of the owner in every home that is connected already, as sharing a list does; People is
shared with exactly the right accounts.

**The year is kept beside it.** The task's day is the next one, or it would be overdue for years. The field "Since" has
the day that was typed, which says how many years it has been, and brings 29 February back in a leap year. If someone
moves the task in OpenTodo, its day wins and the year stays.

**A birthday is somebody's.** The field "Birthday of" has the name, and the task is assigned to them when they have an
account, so that a new name there changes nothing here. Grandparents who live elsewhere are only a name.

**When a day is over,** this server moves a yearly date to the next year and ticks one that was once, as it does with
meals. The app works out the next day by itself and does not wait for that.

**OpenTodo may get countdowns of its own** (OpenTodo #847, a flag on a repeating task). These tasks are already what that
needs.

**The present.** The sheet of a birthday opens the form of a new list, with a name and everyone but that person chosen. It
asks for the password like any shared list. It is never for everyone, because the shared tablet shows those.

**Notifications.** At the hour of the daily one, or at nine for a phone that wants none. It says that there is a birthday
in a week and not whose, as it is read on a locked screen.

**Screens.** A row has a drawing, a name and the days that are left. In Today at most two, within two weeks; on the shared
tablet three, within a month, side by side. The sheet has one main button.
