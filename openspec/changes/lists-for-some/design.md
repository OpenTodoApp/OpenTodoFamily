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

A token cannot say who sees a list, so the server remembers the ids of lists that it shared with everyone itself.
Anything else stays off the shared screen. Wrong in the safe direction: a list shared in OpenTodo is missing there.

Whoever joins the home later gets those lists when the owner of each list signs in next.

### D4. News

Today a change wakes every device of the home. A change to one of these lists must wake only its maker's devices; the
others who see it follow with the ten-second look, which compares what each person may see.

### D5. Screen

Lists are on the Shopping screen: their names above the field's list, Shopping first, "New list" last. With no other
list, only "New list" is there, small. One main action stays: the field at the bottom.

## Open question for the owner

Should lists live inside Shopping, as here, or have a place of their own in the bar? Inside keeps three places in the bar
and is right for presents; a place of their own is better if homes keep many lists.

## Risks / Trade-offs

- Who sees a list cannot be shown afterwards, only that it is shared → the person who made it can look in OpenTodo.
- A phone left open shows the surprise to whoever picks it up → the app cannot help there.
