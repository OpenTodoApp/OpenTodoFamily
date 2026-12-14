# Design

## Decisions

### D1. Changing the connection needs the server's log

Whoever sets the address receives everybody's tokens. Being signed in is therefore not enough, nor is owning the
workspace: the server writes a code in its log, as at the first start, and only who runs the server can read it. It is
good for fifteen minutes and for one change, and wrong ones count as failed sign-ins.

It must also work when OpenTodo does not answer, because a moved server is the usual reason. So nothing here asks
OpenTodo who is the owner, and the screen that says "no answer" leads here too.

### D2. A new address is the same OpenTodo

The server first asks the new address for its version (1.18 or later), then reads the home there with the person's own
token. Only if the workspace is there is the address kept; everyone stays signed in. Anything else is another OpenTodo,
and needs D3. Plain `http` is accepted only inside the home's network, as for the variable.

### D3. Disconnecting

Ends every sign-in, forgets the workspace and what belongs to it, and starts setup with a new code in the log. Chores that
someone took for one day go back to their usual holder first, if OpenTodo answers. Nothing is deleted in OpenTodo.

### D4. Where it lives

The address is in this server's database, not secret, readable by whoever is signed in. `OTF_OPENTODO_URL` wins over it,
and then Settings says where it was set. Inside Docker that name may mean nothing to a phone, so the link to OpenTodo
uses `OTF_OPENTODO_LINK` when given, and is left out for a name that only servers know.

### D5. Screen

One column of short groups: the person; OpenTodo; notifications; look and language; devices; about; support; sign out. No
pages inside pages. The bar keeps three places: settings are rare. The face at the top says who is signed in on every
screen. A shared screen shows a gear instead, and offers only look, language, about and signing out.

Light and dark follow the device unless chosen here, per device.

### D6. Version

The version of `web/package.json`, and the commit when the build knows it: from git, or from `SOURCE_COMMIT` for an
image, which is built without the repository. Both builds show the same, so the server needs no route for it.

### D7. Support

Plain links, as in OpenTodo: nothing is loaded from those sites, and nothing asks for money unprompted.

### D8. Compose

`compose.yaml` no longer sets the address: one line less to write before starting, and the address given in the app is
one that phones can open too.
