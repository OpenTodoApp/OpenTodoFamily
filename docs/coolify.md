# Install with Coolify

You need a Coolify server, a domain that points to it, and an OpenTodo 1.18 or later. No OpenTodo yet? Install it first, with
[its guide for Coolify](https://github.com/OpenTodoApp/OpenTodo/blob/main/docs/self-hosting/coolify.md), and make a
workspace for your home there.

## 1. Add it

In your project, choose **+ New → Docker Compose**, the one without a Git repository, and paste this:

```yaml
services:
  family:
    image: ghcr.io/opentodoapp/opentodofamily:latest
    restart: unless-stopped
    environment:
      - SERVICE_URL_FAMILY_8080
      - OTF_PUBLIC_URL=${SERVICE_URL_FAMILY}
      - TZ=${TZ:-Europe/Rome}
    volumes:
      - family-data:/data
    read_only: true
    cap_drop: [ALL]
    security_opt: ['no-new-privileges:true']

volumes:
  family-data:
```

`SERVICE_URL_FAMILY_8080` tells Coolify to send the domain to port 8080, and Coolify fills in `SERVICE_URL_FAMILY` with that
domain. Change the time zone if yours is another.

### From the Git repository instead

This builds the newest code, before it is released, so it can change under you.

1. Choose **+ New → Public Repository**, with `https://github.com/OpenTodoApp/OpenTodoFamily` and the branch `main`.
2. Choose the build pack **Docker Compose**, and write `/coolify.yaml` as its location. The `compose.yaml` that Coolify
   proposes is for a computer at home: it starts an OpenTodo too, and stops for want of `.env`.

## 2. Give it a domain

Under **Compose resources** open **Family**, then **Manage Domains**. Replace the address Coolify made up with yours, such as
`https://family.example.com`. Does the old one end in `:8080`? Keep that at the end of yours: it is the port inside the
container, and people open the address without it. Save, and deploy or restart the service.

In **Environment Variables**, `SERVICE_URL_FAMILY` must now be the address people open, without a port. Keep one domain: the
app accepts changes only from that one.

## 3. Connect the home

1. Open the domain. The app asks for a code.
2. Open the **Logs** of the service and look for `code=`. The code is new at each start, so the last one counts.
3. Give the address of your OpenTodo, such as `https://todo.example.com`: the one you open yourself, also when it runs on
   the same Coolify.
4. Sign in with the OpenTodo account that owns the workspace, choose the workspace, and say who lives with you.

Everyone else opens the same address and signs in with their own account.

## Update

Choose the restart that pulls the latest image, in the menu beside the restart button. **Restart current version** keeps the
one you have.
[What changed](../CHANGELOG.md) is written for each version.

To stay on one version, write it in the Compose file in place of `latest`, such as `opentodofamily:0.1.0`.

## Back up

The volume `family-data` has the database and the key that opens it. What it holds, and how little is lost without it, is in
[Running the server](server.md#backup). Let Coolify stop the container while it copies the volume. Your chores, lists and
meals are in OpenTodo: that is the backup that matters.

## If something is wrong

- **502, or No Available Server, after importing the repository.** In **Manage Domains**, set **Internal port** to `8080` and
  deploy again.
- **No Available Server.** The domain works, and no healthy container is behind it. Just started it? Wait a minute. Otherwise
  look in the logs: `OTF_PUBLIC_URL is missing` or `must be an address with nothing after the host` means that the domain
  is missing, has no `https://`, or that there are two. Correct it, then stop the service and deploy it.
- **"required variable FAMILY_ADDRESS is missing a value".** That is `compose.yaml` of the repository. The
  location must be `/coolify.yaml`.
- **"Open the app at its own address."** You opened another address than `SERVICE_URL_FAMILY` in **Environment
  Variables**. After changing the domain, restart the service.
- **It asks for the code again after each deploy.** The volume is missing: check that `/data` is under **Persistent Storages**.
- **"There is no OpenTodo at this address, as far as the server can see."** This server has to reach it too. Open the same
  address from the **Terminal** of your Coolify server, with `curl -I`.

More in [When something does not work](troubleshooting.md).
