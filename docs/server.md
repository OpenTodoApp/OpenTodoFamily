# Running the server

## Settings

| Variable | Default | |
| --- | --- | --- |
| `OTF_PUBLIC_URL` | where you connected the home | the address people open; changes from any other are refused. Set it to move to another, such as from `http` to `https` |
| `OTF_SETUP_CODE` | a new one in the log | the code that setup asks for, if you want to choose it: 12 characters or more |
| `OTF_OPENTODO_URL` | asked in the app | your OpenTodo, as this server reaches it; `http` only inside your network. Set here, it cannot be changed in the app |
| `OTF_OPENTODO_LINK` | the address of OpenTodo | what "Open OpenTodo" opens, when phones reach it at another address than this server |
| `OTF_DATA_DIR` | `/data` | the database and, unless moved, the key |
| `OTF_SECRET_KEY_FILE` | `secret.key` in the data folder | the key that encrypts the stored tokens |
| `OTF_ADDR` | `:8080` | where it listens |
| `TZ` | `UTC` | the time zone of your home, such as `Europe/Rome`: it decides when a day is over |

## https

Only over `https` can phones install the app, open it without a network, keep the screen on in the store, and receive
notifications. Put both servers behind a reverse proxy that has a certificate, and use those `https` addresses in `.env`.
With Caddy:

```
todo.example.com   { reverse_proxy 192.168.1.10:8080 }
family.example.com { reverse_proxy 192.168.1.10:8081 }
```

The proxy must pass on the `Host` and `X-Forwarded-For` headers, as Caddy does, and must not hold back `/api/events`, which
stays open. Coolify does all this by itself.

For notifications the server must be able to reach the internet.

## Change the connection

The face at the top of every screen opens the settings. Under **OpenTodo** are its address, its version and whether it
answers. Two things can be changed there, each with a new code from the server's log, found with
`docker compose logs family | grep code=` (the last one counts):

- **Change the address**, when the same OpenTodo moved. Nobody has to sign in again.
- **Disconnect**, to connect another workspace or another OpenTodo. Everyone signs in again; nothing is deleted in
  OpenTodo.

## Backup

Chores, lists, meals, recipes, dates, people and areas are in OpenTodo: back that up. This server keeps only who is
signed in, which lists it uses, whose each calendar is, people's photos, the colour and picture of the home, and which
chore belongs to which appointment. If its data is lost, set it up again with the same workspace and choose "Use it" for
each list; photos have to be chosen again.

To keep that too, stop the container and copy the volume `/data`. A copy of the database is useless without `secret.key`, so
keep the two apart.

## Update

```sh
docker compose pull && docker compose up -d
```

[What changed](../CHANGELOG.md) is written for each version. To stay on one, write `OPENTODOFAMILY_VERSION=0.3.0` in `.env`.
Started it with `docker run`? Pull the image, remove the container with `docker rm -f family`, and run the same command
again: everything is in the volume.

**Installed before 0.1.0, from a clone?** `git pull`, then the two commands above, in the same folder. Your data stays.

When a new version needs a new list in OpenTodo, it is made the next time the owner of the workspace signs in, or at once
with "Make it" where the app misses it.

## Stop using it

```sh
docker compose rm -sf family
```

Everything stays in OpenTodo, readable there. Revoke the tokens called "OpenTodo Family" or "OpenTodoFamily" in each account's settings.

What the server knows, whom it contacts and what protects it is in [Security](../SECURITY.md).
