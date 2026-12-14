# Design

**A room is an area.** Areas already have a name, who looks after them and chores. A second idea beside them would have to
be explained. "Pets" and "Bills" are made the same way, by writing a name.

**Where it is in OpenTodo.** A room is a section of Chores, and who looks after it is a task under "Who looks after what",
as before. A thing to clean is a task in that section that repeats "every 14 days after completion". Anyone can read and
change it there, and turns are OpenTodo's own when everyone has an account.

**Counted from when it was done.** A shower cleaned three days late needs the next cleaning a week after that, not four
days after. Homes with a cleaning day are the exception: what comes back every week or more then keeps to whole weeks
from that day, or it would drift away from Saturday with the first Sunday.

**The first days are chosen, not all today.** The things that come back most often get a place first, each on the day that
has least to do so far, within the next four weeks. The phone decides and sends the days, so what is shown at once is
what is kept.

**Chores follow the room when they went with it.** A chore whose person is exactly who looks after the room gets the new
one. A chore that was given to somebody on purpose stays theirs. One rule covers taking a room, leaving it, adding a
second person, and handing it over.

**Several people means turns.** A plan has to say whose turn it is, and "one of you two" is how nothing gets done. Chores
from before that are anyone's in a room with several people stay so.

**When it was last done** is the time of the last finished record of the chore, which the server already reads. It is one
number for each chore, and not a list of every time.

**All or nothing.** If OpenTodo refuses one thing of a plan, what was made is removed again. When OpenTodo does not
answer, the same request is sent again and continues, because each thing has its own key.

**Screens.** The plan is a sheet with one main button at the bottom, the same on a phone and wider on a computer. It is
loaded after Today, like the other screens, which keeps the first load small. The shared tablet shows the rooms, ticks things and changes how often, as it can with any
chore; it does not add or remove rooms, which is so today.
