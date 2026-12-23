# Install

You need a computer that stays on, with Docker, and five minutes. Using Unraid, Home Assistant, CasaOS,
Synology or the like? [Here is how](platforms.md). Coolify has [its own guide](coolify.md).

## 1. Start it

Make a folder, download the Compose file of the latest release into it, and start it. There is nothing to set first:

```sh
mkdir opentodofamily && cd opentodofamily
curl -LO https://github.com/OpenTodoApp/OpenTodoFamily/releases/latest/download/compose.yaml
docker compose up -d
```

It starts OpenTodo Family on port 8081 and the OpenTodo it works on, on port 8080. Is one of those ports taken? Write
`FAMILY_PORT=8091` or `OPENTODO_PORT=8090` in a file called `.env` there, and start it again.

## 2. Create the home

On a phone or a computer at home, open `http://` and your computer's address on the home network with `:8081`, such as
`http://192.168.1.10:8081`. Choose **Create the home**: your name, email and password make your account, the same one in
OpenTodo Family and in OpenTodo, and you own both. Then look at the lists it is going to make, and that is all.

Everyone else opens the same address. Invite them from **People**; people without an account, such as small children, are
added there too. OpenTodo itself is in **Settings**, under **Use OpenTodo too**, with the same account.

Opening it from outside the home, or through a proxy? Then it first asks for a code that only the server's log has:

```sh
docker compose logs family | grep code=
```

No access to the log? Set `OTF_SETUP_CODE` to a code of your own, of 12 characters or more.

### Already have OpenTodo?

Version 1.18 or later will do. Start only this one, and [connect it](#with-an-opentodo-you-already-have):

```sh
docker run -d --name family --restart unless-stopped -p 8081:8080 \
  -e OTF_PUBLIC_URL=http://192.168.1.10:8081 -e TZ=Europe/Rome -v family:/data \
  ghcr.io/opentodoapp/opentodofamily
```

In Portainer and the like: the image is `ghcr.io/opentodoapp/opentodofamily`, the port 8080, the volume `/data`, and
`OTF_PUBLIC_URL` is the address people open.

### On ZimaOS

You need an OpenTodo of version 1.18 or later. Add a custom app with this Compose file. Replace the address with the one
people will open, and `8919` with any free port of your server:

```yaml
services:
  family:
    image: ghcr.io/opentodoapp/opentodofamily:latest
    container_name: family
    restart: unless-stopped
    ports:
      - "8919:8080"
    environment:
      OTF_PUBLIC_URL: https://family.example.com
      TZ: Europe/London
    volumes:
      - family:/data
volumes:
  family:
```

Keep the volume as it is. If you use a folder such as `/DATA/AppData/opentodofamily` in its place, give it to the app
first: `sudo chown -R 65532:65532 /DATA/AppData/opentodofamily`.

Commands go in the terminal of ZimaOS, or over SSH, with `sudo` in front: `sudo docker logs family 2>&1 | grep code=` shows
the code to connect it.

### Without Docker

Each release also has the server as one file for Linux, `opentodofamily-linux-amd64` or `opentodofamily-linux-arm64`,
and `SHA256SUMS` to check it. You need an OpenTodo of version 1.18 or later. Keep the data in a folder of its own:

```sh
curl -LO https://github.com/OpenTodoApp/OpenTodoFamily/releases/latest/download/opentodofamily-linux-amd64
curl -LO https://github.com/OpenTodoApp/OpenTodoFamily/releases/latest/download/SHA256SUMS
sha256sum -c --ignore-missing SHA256SUMS && chmod +x opentodofamily-linux-amd64
OTF_DATA_DIR=./data OTF_PUBLIC_URL=http://192.168.1.10:8080 TZ=Europe/Rome ./opentodofamily-linux-amd64
```

The code to connect it is in what it prints. The [settings](server.md#settings) are the same. To update, download the new file beside it, check it, stop the server,
move the new file in its place and start it again.

## With an OpenTodo you already have

Open the OpenTodo Family address. It asks for the setup code (from the home network it does not), then where your
OpenTodo is: its address as this server reaches it. You can type it, or choose **Scan the code from OpenTodo** and point
the camera at the code OpenTodo shows in **Settings → Account → Security**, under **Connect an app** (OpenTodo after
1.23.1). The camera works in browsers that read codes, such as Chrome on Android, and only over `https` or on the same
computer; elsewhere, copy the address from there. Sign in with the account that owns the workspace of your home, choose
it, say which of its members live with you, and look at the lists it is going to make there.

The code is in the log:

```sh
docker logs family 2>&1 | grep code=
```

### An account without a password

An OpenTodo account that signs in with single sign-on has no password. It uses tokens instead, made in OpenTodo under
**Settings → API tokens**:

- **To connect the home**, choose **Use a token instead** and give a token with **admin** access. OpenTodo Family uses it
  for this setup only, makes the token it keeps for you (limited to the home's workspace), and deletes the admin token at
  the end. The same works later wherever the password is asked for: sharing a list, adding someone, an invite link.
- **To sign in**, choose **Use a token instead** and give a token limited to the home's workspace, with full access.

## Next

- [Use https](server.md#https), so that phones can install the app, open it without a network and get notifications.
- [Add the people you live with](using.md#people), and [a tablet for the kitchen](using.md#a-screen-for-the-whole-home).
- [Back it up, and keep it up to date](server.md).

Something does not work? [Look here](troubleshooting.md).
