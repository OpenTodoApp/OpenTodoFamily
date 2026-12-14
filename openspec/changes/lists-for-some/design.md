# Design

## Context

Measured on OpenTodo 1.18.0 with a token limited to the workspace:

| | |
| --- | --- |
| Making a project | works; nobody else sees it, the owner of the workspace included |
| Sharing it, or removing someone | 403 `token_restricted` |
| Reading who sees a project | 403 `token_restricted` |

## Decisions

### D1. OpenTodo keeps the secret, not we

A list is a project. Each person is read with their own token, so what they may not see never reaches our server on their
behalf. Nothing of ours has to filter, and nothing of ours can forget to. The one exception is the shared screen (D3).

### D2. Only me first

It needs no password, and it is the surprise in most homes. Choosing others opens a password session, shares, and closes
it, as setup does, second factor included.

### D3. What the shared screen may show is written down

A token cannot say who sees a list, so the server remembers with whom it shared each one. The shared screen shows only
those it shared with everyone itself. What it does not know stays off the shared screen: a list shared in OpenTodo is
missing there.

A list that was never shared says so to its owner's token, and that wins over what is written down. When its maker signs
in, the server compares the rest with OpenTodo: whoever was left out there stays out, and whoever joined the home since
gets what is for everyone.

### D4. News

A change used to wake every device of the home, which tells the others that something happened. Now the server looks at
the home once for each person who is looking, and wakes only those for whom something changed. A shared screen counts as
a viewer of its own, because it is shown less than its person's phone.

### D5. Sharing is all or nobody

Sharing with three people is three calls. When one fails, those already made are taken back, so nobody finds a list that
its maker thinks is private. Taking someone off is never taken back: that is the safe direction. Sending the same change
again goes on from there and makes no second list.

### D6. Screen

Decided by the owner: a suitcase does not belong under Shopping. The bar's second place is "Lists": Shopping is the first
of them and opens at once, the others stand beside it in one row, "New list" last. The bar keeps three places. A small
lock marks what only this person sees, for when the phone is handed to someone.

Other lists have no aisles and no quantities. What is ticked stays at the bottom, so that a suitcase is packed again by
tapping.

## Risks / Trade-offs

- Every other project of the workspace shows up as a list → the workspace is the home's, and OpenTodo decides who sees it.
- Someone left out in OpenTodo, of a list that Family shared with everyone, still has it on the shared screen until its
  maker signs in again → written in `SECURITY.md`.
- Who sees a list that was shared in OpenTodo is not known → nothing is said about it, and choosing here sets it right.
- A phone left open shows the surprise to whoever picks it up → the app cannot help there.
