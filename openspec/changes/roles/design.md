# Design

## Decisions

### D1. Where it lives in OpenTodo

A role is a task with its name in the section "Roles" of the people list, with a field "May": `people, chores`. A
person's role is its name in the field "Role" of their entry. Both are readable and can be changed there.

### D2. No role, no limits

A permission is something a role takes away. Homes that want no roles need no decision, and someone who joins later is
not stuck. The other way round would put a question before every newcomer.

A name that stands for no role takes everything away: a deleted role must not open what it closed.

### D3. Said honestly: these are rules of this app

Every member can edit the lists in OpenTodo, and so their role. Making the people list read-only there would need
the owner's password at every change of a person. `SECURITY.md` says what roles are and are not for.

### D4. Two permissions

"People" and "chores" are the two things that go wrong when anyone changes them. Holding an area oneself stays free;
putting it on someone else is arranging, and needs "chores".

### D5. Screens

Everything starts from a person: their sheet shows the roles as chips, with "New role" at the end. One main action per
sheet. On the Home screen the role stands under the name, small. The tablet shows it and changes nothing.

## Risks / Trade-offs

- Someone who has not been given a role can do everything → it is the state before roles, and the Home screen shows it.
