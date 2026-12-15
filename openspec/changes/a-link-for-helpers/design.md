# Design

**The link acts with the token of whoever made it.** OpenTodo knows only accounts. What a helper does is written in OpenTodo
as done by that person, and the chore says the helper's name, as for anyone without an account. So the link works only
while its maker is signed in somewhere here: if they leave, sign out everywhere or OpenTodo refuses their token, it stops.

**A helper's device is a shared screen with a name.** It reads what the kitchen tablet reads, so it never sees a list that is
not for everyone. On top of that the server lets it reach five routes (status, household, photos, live updates, actions and
their undo, signing out) and eight actions (take, give back, tick; add to the shopping list or another list, tick, move or take off an item).
Whatever a helper takes or ticks is theirs, whatever the app sends.

**The secret is in the address after `#`.** Browsers do not send that part, so it is in no server log and no link preview
fetches it. It is stored as a hash, opened with the limit on attempts of every sign-in, and shown once. Each device that
opens it gets its own sign-in, which ends with the link.

**One link per person.** It is easy to say which link is meant, and a lost one is replaced by making a new one.
