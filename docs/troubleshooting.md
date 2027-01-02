# When something does not work

## Starting

**"cannot write to /data."** The folder of your server that holds the data belongs to someone else. The message has the
command that puts it right. A Docker volume does not have this problem.

## Connecting the home

**Where is the code?** In the log of this server: `docker compose logs family | grep code=`. It is new at each start, so the
last one counts. Once the home is connected there is none. You can choose your own with
[`OTF_SETUP_CODE`](server.md#settings).

**"There is no OpenTodo at this address, as far as the server can see."** This server has to reach OpenTodo, not only your
browser. `localhost` is the container itself: use the computer's address, such as `http://192.168.1.10:8080`.

**"On the internet the address must begin with https."** Plain `http` is accepted only for an address in your own network.

**"This OpenTodo is too old."** It must be 1.18 or later.

**"You do not own a workspace yet."** Setup needs the account that made the workspace. Make one in OpenTodo, or let its owner
do this step.

## Signing in

**"Open the app at its own address."** It answers only where the home was connected, or at `OTF_PUBLIC_URL`. Changed the
address, or moved to https? Set [`OTF_PUBLIC_URL`](server.md#settings) to the new one and start again.

**"This account is not part of this home."** Being in the workspace is not enough. Someone in the home adds the person, in
[Home → Add](using.md#people).

**"OpenTodo does not let this account in yet."** Open OpenTodo with that account first: it may ask for something, such as a
new password.

**"Too many attempts."** Ten wrong ones in a minute. Wait one.

**Signed out by itself.** A sign-in ends after 90 days without use, or when its token is revoked in OpenTodo.

**A sign-in in front of the server, such as Authelia, oauth2-proxy, Cloudflare Access or Pangolin.** When it ends, the browser
shows it, also while the app is open, and leads back to the app afterwards. The Android and iPhone apps open no other address, so
they need a way to the server without it.

## Every day

**"Open the app at its own address."** Changes are accepted only from the address in `OTF_PUBLIC_URL`, `http` or `https`
included. Open that one, or correct it and start the server again.

**"Not saved: OpenTodo does not answer."** This server is up, and cannot reach OpenTodo. Settings says whether it answers.
Did it move? [Change the address](server.md#change-the-connection).

**A change appears only after a while on other devices.** Something in front of the server holds back `/api/events`. See
[https](server.md#https).

**Meals or chores change day at the wrong hour.** Set [`TZ`](server.md#settings) to your time zone.

**"There is no list for meals in OpenTodo", or another list is missing.** Choose **Make it**, or let the owner of the workspace
sign in again.

**I cannot add rooms or people.** Your role may not allow it, or the device is set to the whole home.

**No calendars in Settings.** They need [OpenTodo 1.21.1 or later](using.md#other-calendars).

## Phones

**It cannot be installed, or does not open without a network.** Both need [https](server.md#https).

**I ticked a chore without a network, and the others do not see it.** It is sent when that phone has the app open with a
network. Signing out there before that drops it.

**No notifications.** They need https too, and on an iPhone the app opened from the Home Screen. Turn them on in Settings on
that phone. The server must be able to reach the internet.

## Still stuck?

[Open an issue](https://github.com/OpenTodoApp/OpenTodoFamily/issues) or ask on [Discord](https://discord.gg/mmSsuCRduD).
Say which versions you have: they are in Settings. Before you share a log, take out the line with the code.
