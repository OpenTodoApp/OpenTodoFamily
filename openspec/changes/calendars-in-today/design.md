# Design

**OpenTodo reads the calendars.** It already fetches, repeats and stores them, with rules for which addresses a server may
open. A person adds a calendar with their own token and shares it with the home's workspace; from then on everyone's token
reads its events. This server keeps no event and opens no address.

**The address stays with whoever added it.** It is often all that protects a calendar. OpenTodo tells it only to them, the
app shows it to nobody, and it is in no copy on a phone. Only they can rename or remove the calendar, and it goes when they leave.

**Whose it is, is kept here.** "This calendar is Bo's" means nothing in OpenTodo, so it is in this server's own store, by
the calendar's id. Anyone may say it on their own phone: it only decides which face is beside the events. When Bo gets an account, it
follows; when someone leaves, their calendar has no face.

**Adding waits for the answer.** An address is easily wrong, so it is not shown as done before OpenTodo has read it. A
calendar that cannot be read the first time is not added, and the form says so, with the address still in it.

**Times.** An event with a time zone is sent as a moment and shown in the device's time; one without ("08:00, wherever you
are") as it is written; a whole day as a day. The device decides what "today" is, as for chores. A week is sent, so that a
phone without a network still has tomorrow.

**Quiet when it cannot be.** Events are an extra: if OpenTodo refuses or does not answer for them, the home opens without.
`calendars` is then null, and Settings does not offer any.
