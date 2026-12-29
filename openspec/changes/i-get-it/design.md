# Design

## Context

Measured on OpenTodo 1.21.1, or in its API guide where it says so:

| | |
| --- | --- |
| Assigning a thing of Shopping to someone of the home | works, with the token the app has |
| Assigning to someone who does not see the list | refused, 400 `not_a_member` (API guide) |
| On a list never shared | only its owner can have a thing (API guide) |
| A ticked thing that is added again (`reuse`) | comes back **with who had it last time** |
| Assigning to someone else | tells them in OpenTodo's own notifications (API guide) |

## Decisions

### D1. OpenTodo's assignee, and nothing of ours

A claim is the task's `assignee_id`, so it is the same in both apps, and OpenTodo decides who may have what. Family stores nothing.
A person without an account cannot have a thing: a name in a field, as chores have, would need a field in every list, and OpenTodo
would show it as text.

### D2. One action that knows what was seen

`{type: "claimItem", item, person, was}`: who should have it, or null for nobody, and who had it on the screen. Under the lock that
ticking uses, the server refuses with `taken` when somebody else has it now. The app then shows whose it is. Choosing another face
when one is there is a decision, and passes, because `was` says it was seen.

It is not in what a helper may do. A shared screen may, for anyone. There is no new route.

### D3. It needs the network

Adding and ticking wait on the phone without a network. A claim does not: one that nobody else can see is worse than none. The app
says that it was not saved, as for a chore that is taken.

### D4. A new trip starts with nobody

What comes back by being added again, or with **Use it again**, loses who had it. Undo gives it back with the rest. Unticking does
not: that is a mistake put right, and the thing is still theirs. Something that is still to get and is added again keeps its person.

A thing that comes back in OpenTodo itself keeps the last person, until OpenTodo clears it too. Clearing it when it is ticked would
avoid that and lose who did it, which is worth knowing on the list of a party.

### D5. Who is offered

On Shopping, everyone in the home with an account. On another list, its maker and those it is shared with. When it was shared in
OpenTodo, which does not say with whom, only oneself. On a list that only I see, nothing is offered.

### D6. The gesture

The tap stays what it is: in the cart. In a store that is most of what happens, and a question there would slow everyone down.

- **Shopping in the browser and on the tablet:** holding a tile already opens it. Faces come first there, and one tap on a face says
  who and closes it. **Change** leads to the same, for whoever does not know about holding.
- **The apps:** holding a tile makes it mine at once, or gives it back, with Undo. Giving it to another person is in the page's
  screen, behind **Aisles**.
- **Other lists:** the face is at the end of the row, and **⋯** has the faces.

The face stands in the corner of the tile and is read out: "milk, Ari gets it". Colour alone never says it.

### D7. The apps

`ItemSurface` gets an optional `face`, as the rows of Today have, and there is one more intent, `claim` with the item's id. The
page decides what it means. Kotlin and Swift draw the face and send the hold, and know nothing about who may have what. Screen
readers get it as an action of the tile, since holding is not something everyone can do.

## Risks / Trade-offs

- Holding is not in sight. **Change** and the ⋯ of other lists are, and the guide says it.
- Two claims at the very same moment, one in Family and one in OpenTodo: the last one stands, as for everything in OpenTodo.
- `house-of-rooms` and `native-lived-in` just changed these screens → this starts from them.
