# Install

You need a computer that stays on, with Docker, and ten minutes.

## 1. Start both servers

```sh
git clone https://github.com/OpenTodoApp/OpenTodoFamily.git
cd OpenTodoFamily
```

Write a file called `.env` there. Replace `192.168.1.10` with your computer's address on the home network, and the
password with one of your own:

```sh
OPENTODO_ADDRESS=http://192.168.1.10:8080
FAMILY_ADDRESS=http://192.168.1.10:8081
OPENTODO_SETUP_TOKEN=choose-a-long-password
```

```sh
docker compose up -d --build
```

Already have OpenTodo, version 1.18 or later? Take the `opentodo` service out of `compose.yaml`; its two lines in `.env`
can go.

## 2. Prepare OpenTodo

Open the OpenTodo address and create your account; it asks for the setup token you chose. Then create a workspace for
your home, and invite whoever lives with you and wants an account. People without one, such as small children, are
added later in OpenTodoFamily.

## 3. Connect the home

Open the OpenTodoFamily address. It asks for a code that only the server's log has:

```sh
docker compose logs family | grep code=
```

Then it asks where your OpenTodo is: give the address you opened in step 2. Sign in with your OpenTodo account, choose the workspace, and look at the lists it is going to make there. That is all.

Everyone else opens the same address and signs in with their own account. Whoever joins the workspace later finds the
lists the next time its owner signs in.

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

Chores, shopping, people and areas are in OpenTodo: back that up. This server keeps only who is signed in and which
lists it uses. If its data is lost, set it up again with the same workspace and choose "Use it" for each list.

A copy of the database is useless without `secret.key`, so keep the two apart.

## Update

```sh
git pull && docker compose up -d --build
```

## Stop using it

```sh
docker compose rm -sf family
```

Everything stays in OpenTodo, readable there. Revoke the tokens called "OpenTodoFamily" in each account's settings.
