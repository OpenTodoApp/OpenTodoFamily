# Bring your chores from another app

If your other app can export a CSV file, or you keep your chores in a spreadsheet, you can bring them all at once. The home's
chores are the list **Chores** in [OpenTodo](in-opentodo.md), so OpenTodo's import does it.

1. Set up Family first, so that the list is there.
2. Make a file like this, with one chore on each line:

   ```csv
   title,project,section,due_date,recurrence,description
   Dishes,Chores,Kitchen,2027-01-02,every day,"Sink empty, hob wiped"
   Vacuum,Chores,Living room,2027-01-04,"every monday, thursday",
   Change the sheets,Chores,Bedroom,2027-01-03,every 2 weeks after completion,
   ```

3. In OpenTodo open **Settings → Data → Import data**, choose the file, and choose your home's workspace. OpenTodo shows what it
   would make before it makes it, and a whole import can be undone.

| Column | In Family |
| --- | --- |
| `title` | the chore |
| `project` | always the name of your list of chores: `Chores`, `Faccende` or `Hausarbeiten` |
| `section` | the room or area; one that is not there is made |
| `due_date` | its next day, as `2027-01-02` |
| `recurrence` | how it comes back: `every day`, `every monday, thursday`, `every 2 weeks`, or `every 2 weeks after completion` to count from when it was done |
| `description` | "Done means" |
| `reminder` | a reminder in OpenTodo, such as `30m before` |

Only `title` and `project` are needed, and a chore without a day is for today. All that OpenTodo reads is in
[its guide](https://github.com/OpenTodoApp/OpenTodo/blob/main/docs/import.md#csv-csv).

**What does not come along:** who does a chore, turns, stars, and what was done before. The chores are anyone's, until
someone takes them or you choose a person here.
