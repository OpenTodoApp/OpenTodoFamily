# Install

You need a computer that stays on, with Docker, and ten minutes.

## 1. Start both servers

Make a folder and download the Compose file of the latest release into it:

```sh
mkdir opentodofamily && cd opentodofamily
curl -LO https://github.com/OpenTodoApp/OpenTodoFamily/releases/latest/download/compose.yaml
```

Write a file called `.env` there. Replace `192.168.1.10` with your computer's address on the home network, and the
password with one of your own, of 16 characters or more:

```sh
OPENTODO_ADDRESS=http://192.168.1.10:8080
FAMILY_ADDRESS=http://192.168.1.10:8081
OPENTODO_SETUP_TOKEN=choose-a-long-password
```

```sh
docker compose up -d
```

Is one of those ports taken? Change it in the address, and add `OPENTODO_PORT` or `FAMILY_PORT` with the same number.

### Already have OpenTodo?

Version 1.18 or later will do. Start only this one, and go on with step 3:

```sh
docker run -d --name family --restart unless-stopped -p 8081:8080 \
  -e OTF_PUBLIC_URL=http://192.168.1.10:8081 -e TZ=Europe/Rome -v family:/data \
  ghcr.io/opentodoapp/opentodofamily
```

In Coolify, Portainer and the like: the image is `ghcr.io/opentodoapp/opentodofamily`, the port 8080, the volume `/data`,
and `OTF_PUBLIC_URL` is the address people open.

## 2. Prepare OpenTodo

Open the OpenTodo address and create your account; it asks for the setup token you chose. Then create a workspace for
your home. You can invite whoever lives with you there, or later from OpenTodoFamily. People without an account, such as
small children, are added in OpenTodoFamily.

## 3. Connect the home

Open the OpenTodoFamily address. It asks for a code that only the server's log has:

```sh
docker compose logs family | grep code=   # or: docker logs family 2>&1 | grep code=
```

Then it asks where your OpenTodo is: give the address you opened in step 2. Sign in with your OpenTodo account, choose the workspace, say which of its members live with you, and look at the lists it is going to make there. That is all.

Everyone else opens the same address and signs in with their own account.

## People, later

Everything is under **Home**:

- **Add** offers the members of the workspace who are not in the home yet. The first time, the owner of the workspace gives
  their OpenTodo password, because the lists are shared with that person.
- **Invite with a link**, in the same place, is for someone who is not in the workspace. When they have accepted, add them.
- Someone without an account who gets their first phone: open them, **Connect an account**. What they look after stays.
- **Remove** closes the way into this app. To take someone out of the workspace too, do it in OpenTodo.

## From outside your home, and as an app

Only over `https` can phones install the app, open it without a network, keep the screen on in the store, and receive
notifications. Put both servers behind a reverse proxy that has a certificate, and use those `https` addresses in `.env`. With Caddy:

```
todo.example.com   { reverse_proxy 192.168.1.10:8080 }
family.example.com { reverse_proxy 192.168.1.10:8081 }
```

The proxy must pass on the `Host` and `X-Forwarded-For` headers, as Caddy does, and must not hold back
`/api/events`, which stays open.

Each person turns notifications on for their own phone, in the app's settings. On an iPhone, add the app to the Home
Screen first and open it from there. The server must be able to reach the internet for them.

## Change the connection

The face at the top of every screen opens the settings. Under **OpenTodo** are its address, its version and whether it
answers. Two things can be changed there, each with a new code from the server's log, found as in step 3 (the last one
counts):

- **Change the address**, when the same OpenTodo moved. Nobody has to sign in again.
- **Disconnect**, to connect another workspace or another OpenTodo. Everyone signs in again; nothing is deleted in
  OpenTodo.

## Settings of the server

| Variable | Default | |
| --- | --- | --- |
| `OTF_PUBLIC_URL` | required | the address people open; changes from any other are refused |
| `OTF_OPENTODO_URL` | asked in the app | your OpenTodo, as this server reaches it; `http` only inside your network. Set here, it cannot be changed in the app |
| `OTF_OPENTODO_LINK` | the address of OpenTodo | what "Open OpenTodo" opens, when phones reach it at another address than this server |
| `OTF_DATA_DIR` | `/data` | the database and, unless moved, the key |
| `OTF_SECRET_KEY_FILE` | `secret.key` in the data folder | the key that encrypts the stored tokens |
| `OTF_ADDR` | `:8080` | where it listens |

## Backup

Chores, shopping, meals, recipes, people and areas are in OpenTodo: back that up. This server keeps only who is signed in, which
lists it uses, and whose each calendar is. If its data is lost, set it up again with the same workspace and choose "Use it" for each list.

A copy of the database is useless without `secret.key`, so keep the two apart.

## Update

```sh
docker compose pull && docker compose up -d
```

[What changed](../CHANGELOG.md) is written for each version. To stay on one, write `OPENTODOFAMILY_VERSION=0.1.0` in `.env`.
Started it with `docker run`? Pull the image, remove the container with `docker rm -f family`, and run the same command
again: everything is in the volume.

**Installed before 0.1.0, from a clone?** `git pull`, then the two commands above, in the same folder. Your data stays.

When a new version needs a new list in OpenTodo, it is made the next time the owner of the workspace signs in, or at once
with "Make it" where the app misses it.

## Meals and recipes

They are in the list **Meals** in OpenTodo: its sections are your meals, what you plan is a task with a day, a recipe is a
note. Choose which meals you plan in Settings, or change the sections there: it is the same. Any note you write in that list
is a recipe here. Put the ingredients in a list, under the heading "Ingredients" if there are other lists too.

The weeks of the last year can be looked at, and planned again. A meal that repeats in OpenTodo, such as pizza every Friday,
is changed there: clearing a week here leaves it.

The server ticks off a meal once its day is over. It goes by its own clock: set `TZ` in `.env`, such as
`TZ=Europe/Rome`, if meals leave OpenTodo too early or too late.

## Dates

Birthdays and other dates are in the section **Dates** of the list People in OpenTodo, made with the first one. Each is a
task with a day, and the yearly ones repeat. Once a day is over the server moves a yearly date to the next year and ticks
off the others.

## Turns and being away

When everyone who takes turns has an account, OpenTodo hands the chore over by itself. As soon as one person has none, the
order is in the field **Turns** of the chore, and this server hands over, also while nobody has the app open.

Whoever is away has the days in the field **Away** in the list People. "Today" is the server's, see `TZ` above.

## Calendars

They need an OpenTodo that can share calendars, which comes after 1.20.0. With an older one, Settings does not mention them.

In **Settings → Calendars**, add a calendar by its address, often called secret or iCal address and ending in `.ics`, and say
whose it is. OpenTodo reads it, usually once an hour, and everyone here sees its events in Today. Nothing is ever written to it.

The address stays with the person who added it, in their OpenTodo account: nobody else sees it, and the calendar goes when
they leave the workspace. One shared with the workspace in OpenTodo itself shows here too. OpenTodo does not open addresses
in your own network unless its owner allows it, in **Settings → Integrations → Webhooks**.

## Stop using it

```sh
docker compose rm -sf family
```

Everything stays in OpenTodo, readable there. Revoke the tokens called "OpenTodoFamily" in each account's settings.
