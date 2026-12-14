# Design

**Who is in the home is ours to keep.** Everything else about people is a task in OpenTodo, but every member can edit
those tasks, also one who was just removed. So the ids are in our own store. Who has no account is in the list "People",
as before.

**A home that exists keeps its people.** Without a saved choice, the first reading saves the members of that moment.
Whoever leaves the workspace is dropped from the choice, and is not in again when they come back.

**The password, when OpenTodo wants it.** An access token cannot share a list or invite. So adding someone whom the
lists have not reached asks for the password of the workspace's owner, uses it once and closes the session, as sharing a
list does. Someone who was in before has the lists still: one tap is enough, for anyone whose role allows it.

**Removing is only from here.** Their devices are signed out and cannot sign in again. The lists stay with them in
OpenTodo, since taking them away needs the password, and may not be wanted: the app says so. The owner of the workspace
cannot be removed, and nobody removes themselves. A screen that was signed in with their account is signed out too.

**A link, and then one more step.** An invite link works with and without an account and can be sent any way people like,
so there is no second way by email. OpenTodo does not tell us who used which link, and sharing the lists needs the owner
anyway: whoever accepted is offered under "Add".

**From a name to an account.** The entry in "People" gets the account as its assignee, so looks and role stay. Open
chores and areas are written with the account's name. It can be repeated after an interruption. It has no Undo.
