# Security

Found a problem? Please report it privately through
[GitHub's form](https://github.com/OpenTodoApp/OpenTodoFamily/security/advisories/new), not in a public issue.

## What there is to protect

This server holds, for each person signed in, a token that can read and change **one workspace** of their OpenTodo
account, their list of apps there, and the language they chose. It holds no password and no household data: that is in OpenTodo.

## Who could want it, and what stops them

| | |
| --- | --- |
| **Someone on the internet** who finds the address | Every route needs a sign-in, except those listed as public in the code with a reason; a test checks them all. Ten failed attempts a minute per address. A new server can be set up only with the code in its log. |
| **Another website** open in someone's browser | Changes are accepted only from the app's own address. The cookie is `HttpOnly` and `SameSite`, and `Secure` over https. A strict content policy; nothing is loaded from elsewhere; no framing. |
| **Someone with a copy of the database** | Tokens are encrypted and tied to their person; sign-ins are stored as hashes. The key is a separate file. |
| **Someone with the whole disk** | Has the key too, and so the tokens. Keep the key elsewhere with `OTF_SECRET_KEY_FILE`, and revoke the tokens in OpenTodo if it happens. |
| **A member of the home** who would send everyone's access elsewhere | The address of OpenTodo is changed, and the home disconnected, only with a code from the server's log, new each time; a wrong one sends nothing anywhere. Set `OTF_OPENTODO_URL` and the app cannot change the address at all. |
| **An OpenTodo user from outside the home** | Refused at sign-in, and nothing about the home is shown. So is a member of the workspace who was not added to the home, or was removed: who is in is kept here, not in OpenTodo, where they could change it. |
| **Someone who was removed from the home** | Signed out everywhere at once. They still have the home's lists **in OpenTodo** until someone takes them out of the workspace there; the app says so. |
| **Whoever stands at the shared screen** | Can do daily things for the home. Cannot sign out other devices, change areas, or add people. Making the screen one person's own needs a sign-in; the server has no other way back. |
| **Whoever has a helper's link** | Can do what a shared screen does for one person without an account, and less: take, tick and give back chores, ask for a reward for that person, and add to and tick on lists, nothing else, on any route. The link is shown once and stored as a hash, is in the address after `#` so that no server or preview sees it, and ends after a day, a week or a month, when it is stopped, and when its maker is no longer signed in. What it does, OpenTodo records as done by its maker. |
| **A member of the home** | Acts with their own token, so OpenTodo's own rules decide. They can also open OpenTodo, where everything shared with them can be changed, their role included: roles keep a home tidy, they do not keep anyone out. |

With the same token the app puts its own address on that person's list of apps in OpenTodo, and reads the list to show the
others on their own devices, never on the shared screen or to a helper. An address from the list becomes a link only when it
is http or https without credentials, a query or a fragment (`internal/opentodo/apps.go`); the server never opens it.

The server contacts the OpenTodo address it was given, the one being tried when someone with the code changes it, and, for phones where someone turned notifications on, the push
service of that browser: Apple's, Google's, Mozilla's or Microsoft's, and no other address. It follows no redirects. There
is no telemetry.

## Lists that only some people see

OpenTodo keeps them: this server reads for each person with that person's token, so it never has for someone what they
may not see, the owner of the workspace included. Others are not told that anything changed, and asking for such a list
gets the same answer as for one that does not exist. The shared screen shows only lists that were shared with everyone
here. What this cannot do:

- Leaving someone out **in OpenTodo** of a list that is for everyone reaches the shared screen only when the list's maker
  signs in here again. Change it here instead, and it goes at once.
- Whoever picks up an unlocked phone sees what its person sees.
- Whoever runs either server can read its database.

## Notifications

They are off until a person turns them on, on that phone, and end when they sign out there. The words name no person,
chore, area or list, because they are read on a locked screen. They are encrypted for that one browser. Its push service
still learns that this server wrote to that phone, and when. The browser's address and keys are stored encrypted.

## Good to know

- Each browser keeps a copy of the home, and the ticks that wait to be sent, so that the app works without a network. Signing out there removes it. Signing a
  lost phone out from another device ends its access, but the copy goes only when that phone is online again with the
  app open.
- Signing out on a person's last device forgets their token here. The token itself **stays valid in OpenTodo** until it
  is revoked there, or until the person signs in again: an access token is not allowed to revoke itself.
- Disconnecting the home forgets all tokens here in the same way: revoke those called "OpenTodo Family" or "OpenTodoFamily" in OpenTodo.
- The password is used once to sign in to OpenTodo, and that session is closed at the end. Setup keeps it open for at
  most fifteen minutes, in memory; if this server is stopped meanwhile, it ends when OpenTodo lets it expire.
- An account without a password gives an admin token in its place. It is checked to be an admin token of that person,
  used like the password session, never stored or logged, and deleted in OpenTodo at the end. If this server is stopped
  meanwhile, or OpenTodo does not answer the deletion, the log says so: delete it in OpenTodo's settings.
- On plain `http` inside a home network, whoever controls that network can read what passes. Use https if that matters.
