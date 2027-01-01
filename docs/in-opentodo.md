# What is in OpenTodo

The home is one workspace of your OpenTodo, with ordinary lists, tasks and notes. Change something there and it changes here.
Whatever works with OpenTodo works with your home's lists too, such as its apps, its
[API](https://github.com/OpenTodoApp/OpenTodo/blob/main/docs/api.md) and its
[Home Assistant integration](https://github.com/OpenTodoApp/OpenTodo/blob/main/docs/home-assistant.md). That last one has not
been tried with a home yet: [tell us](https://github.com/OpenTodoApp/OpenTodoFamily/issues) how it goes.

| Here | In OpenTodo |
| --- | --- |
| A chore | a task in **Chores**, with a day and perhaps a repeat |
| A room or area | a section of **Chores** |
| Something to buy, and its aisle | a task in **Shopping**, and its section |
| Who gets it, there or on another list | the task's assignee |
| Another list | a project, shared with whoever sees it |
| Your **Inbox**, under Lists | your tasks without a project, in the home's workspace |
| A person, and a role | a task in **People** |
| A date | a task in **People**, in the section **Dates** |
| A meal | a task with a day in **Meals**, in the section of that mealtime |
| A recipe | a note in **Meals** |

The lists have these names in a home set up in English; in Italian they are Faccende, Spesa, Persone and Pasti. You can rename
them. If you delete one, the app says so and offers to make it again.

## What you add in OpenTodo

It shows here within about ten seconds, when it is in the **home's workspace**. That is the one you chose when you connected the
home; its name is at the top of the sidebar in OpenTodo, and a press on it changes workspace. What is in another workspace, such as **Personal**,
stays out on purpose: Family cannot read it.

- In **Chores**, a task is a chore. Without a date it is there today.
- In another project, it is on that list, under **Lists**.
- Without a project, it is in your **Inbox**, the last of your lists. Only you see it, never the shared tablet. Tick it, rename it or take it off here;
  to make it a chore or something to buy, move it to **Chores** or **Shopping** in OpenTodo. On an account with end-to-end
  encryption it stays in OpenTodo, as only its own apps can read it.

To bring over what you already have in another workspace, choose **Move to workspace…** in a project's menu in OpenTodo, or pick one
of the home's lists in a task's **Project**.

## Meals and recipes

They are in the list **Meals** in OpenTodo: its sections are your meals, what you plan is a task with a day, a recipe is a
note. Choose which meals you plan in Settings, under **The home**, or change the sections there: it is the same. Any note you write in that list
is a recipe here. Put the ingredients in a list, under the heading "Ingredients" if there are other lists too.

The weeks of the last year can be looked at, and planned again. A meal that repeats in OpenTodo, such as pizza every Friday,
is changed there: clearing a week here leaves it.

The server ticks off a meal once its day is over. It goes by its own clock: set [`TZ`](server.md#settings), such as
`TZ=Europe/Rome`, if meals leave OpenTodo too early or too late.

## Shopping

What was ticked shows in the cart for two days, or until someone empties it. In OpenTodo it stays a finished task. A thing
without a section is shown in the aisle that Family finds for it, and has none in OpenTodo until someone moves it.

Mealtimes and aisles with a name that came with the app are shown in the language of whoever reads them. Their name in
OpenTodo stays the one the home was set up with.

## Dates

Birthdays and other dates are in the section **Dates** of the list People in OpenTodo, made with the first one. Each is a
task with a day, and the yearly ones repeat. Once a day is over the server moves a yearly date to the next year and ticks
off the others.

## Stars

With **Settings → The home → Stars for each person** on, a chore's value is the number field **Stars** of Chores (Stelle, Sterne),
made the first time someone turns them on. A chore without a value, or with anything but a whole number from 1 to 10, is
worth 1. When a day of a chore is done, OpenTodo keeps it as a finished task with the value of then, so changing the value
later does not change what was done.

Stars given by hand are a finished chore too, named after what they were for. Stars taken back are one with a number below
zero, from -1 to -10. Nobody's count goes below zero.

Nobody's stars are stored: the app adds them up from the finished chores each time it reads the home. A finished chore
counts for the name in **Who**, else for the account that completed it; for nobody when neither is someone of the home.
"This week" starts on Monday and "this month" on the first, by the server's clock. Deleting finished chores in OpenTodo,
or clearing completed ones, deletes their stars too.

When the stars of some people wait for a yes, a finished chore of theirs has **To confirm** set to `yes` until someone
answers, and does not count until then. "Not yet" opens it again. That is for what is ticked in Family: a chore ticked in
OpenTodo counts at once.

[Rewards](using.md#rewards) are tasks in the section **Rewards** of People, with their price in the number field **Stars**
there. What someone asked for is a task of its own, with their name in **Asked by**, ticked off when someone says yes. What a
person has to spend is added up too: the stars since rewards were turned on, less those of what they had. It never goes below
zero.

The name the home gives to stars, whose wait, and since when there are rewards are settings of Family.

To show stars elsewhere, such as on a Home Assistant dashboard, read the finished tasks of Chores through OpenTodo's API
and add them up the same way.

## Certain days, and days without school

A chore on certain days repeats in OpenTodo's own words, such as `every weekday` or `every monday, thursday`. One that skips
the days without school says `left out` in its field **Holidays**; the server moves it to its first day after them. When they
are is a setting of Family.

One that goes by a school's numbered days has them in its field **School day**, such as `1, 3`, and repeats `every weekday`. The
server moves it to the next of its days, also after someone ticks it in OpenTodo. How many days the school counts, and which
one today is, are settings of Family.

## A missed day, a season, a time of day

A chore whose missed days are over says `is over` in its field **Missed**; shortly after midnight the server moves it to the first of its
days from then on. One for part of the year has the numbers of its months in **Months**, such as `4-10` for April to October, and the server
moves it to its first day in them. **Time of day** is `morning`, `afternoon` or `evening`. One whose stars never wait for a yes
has `no` in **To confirm**. The fields are made when they are first needed.

## Turns and being away

When everyone who takes turns has an account, OpenTodo hands the chore over by itself. As soon as one person has none, the
order is in the field **Turns** of the chore, and this server hands over, also while nobody has the app open.

With [two homes](using.md#two-homes), where someone lives is in the field **Lives in** there, in words you can change: `Mill
Lane`, or `Mill Lane/River Street 7/7 2026-12-21` for seven days each from that day on. The home of a room is in the
field **Home** of its entry in the list Chores.

Whoever is away has the days in the field **Away** in the list People. "Today" is the server's, see [`TZ`](server.md#settings).
