# Install

You need a computer that stays on, with Docker, and ten minutes. Using Unraid, Home Assistant, CasaOS,
Synology or the like? [Here is how](platforms.md). Coolify has [its own guide](coolify.md).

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
the code for step 3.

## 2. Prepare OpenTodo

Open the OpenTodo address and create your account; it asks for the setup token you chose. Then create a workspace for
your home. You can invite whoever lives with you there, or later from OpenTodoFamily. People without an account, such as
small children, are added in OpenTodoFamily.

## 3. Connect the home

Open the OpenTodoFamily address. It asks for a code that only the server's log has:

```sh
docker compose logs family | grep code=   # or: docker logs family 2>&1 | grep code=
```

No access to the log? Set `OTF_SETUP_CODE` to a code of your own, of 12 characters or more.

Then it asks where your OpenTodo is: give the address you opened in step 2. Sign in with your OpenTodo account, choose the
workspace, say which of its members live with you, and look at the lists it is going to make there. That is all.

Everyone else opens the same address and signs in with their own account.

### An account without a password

An OpenTodo account that signs in with single sign-on has no password. It uses tokens instead, made in OpenTodo under
**Settings → API tokens**:

- **To connect the home**, choose **Use a token instead** and give a token with **admin** access. OpenTodoFamily uses it
  for this setup only, makes the token it keeps for you (limited to the home's workspace), and deletes the admin token at
  the end. The same works later wherever the password is asked for: sharing a list, adding someone, an invite link.
- **To sign in**, choose **Use a token instead** and give a token limited to the home's workspace, with full access.

## Next

- [Use https](server.md#https), so that phones can install the app, open it without a network and get notifications.
- [Add the people you live with](using.md#people), and [a tablet for the kitchen](using.md#a-screen-for-the-whole-home).
- [Back it up, and keep it up to date](server.md).

Something does not work? [Look here](troubleshooting.md).
