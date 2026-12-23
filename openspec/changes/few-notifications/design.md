# Design

## Decisions

### D1. Web Push with the standard library

The message is encrypted for the one browser (RFC 8291) and signed with the server's key (RFC 8292). The code follows
OpenTodo's, which has the same licence. No new dependency. The service of Apple, Google, Mozilla or Microsoft learns that
this server wrote to that phone, when, and how urgently; not what. The contact in the signature is this project's page, not the home's
address. The topic, which replaces an older notice of the same kind, is sent as base64url: Apple decodes it and refuses
one that is not.

### D2. Only known push services

The browser says where to send, so a signed-in person could make the server call any address. It calls only the services of
the four browser makers, over https, and follows no redirects. Another browser is refused with a sentence that says so.

### D3. Where things live

Household data stays in OpenTodo. Here, per sign-in: the browser's address and keys (encrypted), the language, the time
zone and the hour of the daily one. They go with the sign-in. One browser belongs to one person: turning it on for
someone else removes the first. The signing key is encrypted among the settings.

### D4. Ask again before sending

Ten seconds after a request or an answer the server reads the home as the person who would be told, and sends only if it
is still so. An Undo, "Never mind" or an answer in between sends nothing. The wait is in memory: a restart in those seconds
loses the notice, and the app still shows the request.

Requests written by hand in OpenTodo send nothing.

### D5. Once a day, at an hour the person chose

At that hour, where the phone is, the server reads their home. Chores that are theirs today: one notice. None: silence.
Chores that are anyone's do not count, they are nobody's duty. If OpenTodo is away it tries again during that hour and
then lets the day go. It is written down before it is sent, so a crash loses one rather than sending two.

### D6. Turning it on proves it

The first message is sent while the person waits. If the push service refuses it, nothing is turned on and the screen says
so. Opening the app clears what is still on the lock screen.

### D7. Screen

In Settings, under "Notifications": one button, "Turn on". Then the hour in four chips and "Turn off". An iPhone can do
this only from the Home Screen, and says so there. Nothing asks for permission unprompted. A browser that cannot do it, or a home
without https, shows nothing.

## Risks / Trade-offs

- Whether it arrives on an iPhone with the app closed is not known until it is tried on one → task 3.1.
- A browser can drop its address without a word → the server forgets it at the first refusal, and Settings shows it off.
- A notice stays on the lock screen after the chore is done elsewhere → it names nothing, and goes when the app opens.
