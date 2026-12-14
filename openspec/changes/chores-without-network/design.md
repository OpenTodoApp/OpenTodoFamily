# Design

## Context

`shopping-without-network` keeps changes to lists in the browser and left chores out, because two people would take the same one. That holds for taking a chore. It does not hold for ticking: a tick names the day that the person saw, and the server ignores one for a day that is already done.

## Goals / Non-Goals

**Goals:** no tick is lost or counted twice; the next date is right.
**Non-Goals:** working offline for days; taking chores without a network; background sending, which iPhones do not offer.

## Decisions

### D1. Only the tick joins what waits

`tick` is kept like a change to a list. Everything else about chores depends on who was first and is put back as today, with its message.

### D2. A tick waits only for a chore the server knows

A chore just added, or just made from an appointment, has an id of the app's own until the server answers. If adding it is put back, its tick goes too, with the same message. Kept alone it would name nothing, and the server would silently ignore it.

### D3. The tick says when it was made

The server writes the time it hears of a tick. Made in the evening and sent in the morning, it would count for the wrong day, and a chore that repeats some days after the last time would move. The action carries the time. OpenTodo keeps that time, but counts the next date from the moment it hears of the tick, so the server corrects the date of a chore that repeats a number of days after the last time. The server takes it unless it lies in the future or more than seven days back; then it uses the nearest allowed time, because a phone's clock may be wrong.

### D4. Undo depends on what the server may have heard

- Never sent: the tick leaves the queue.
- Sent, with no answer: the server may have it. The tick stays, and its undo waits behind it.

The server remembers how to undo for minutes only. If that has passed, the app says that the chore stays done. It does not guess, since the next day may already be somebody else's.

### D5. Somebody else did it first

The day is done, the tick changes nothing, and the chore shows who did it first. No message: for the home, the chore is done.

### D6. Screen

Nothing new on the rows. The line that says the home may be out of date already says that lists are saved later; it says so for chores too.

## Risks / Trade-offs

- A chore undone at home while a phone with the same tick is offline is done again when that phone returns → the person did say that they did it, and Undo is there.
- Ticks stay on the device until sent → when the sign-in ends they follow the same rule as changes to lists, and go only with the same person.
- The kept copy is shared by two tabs, and the last one to write wins → as for lists.
