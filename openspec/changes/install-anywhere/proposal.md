# Install anywhere

## Why

OpenTodo is in the app stores of many home servers. OpenTodo Family can only be installed by hand, and three things stop it in such a store: it needs its address before it starts, its setup code is only in a log that some platforms hide, and it stops without a useful word when its folder belongs to someone else.

## What Changes

- The address people open does not have to be set: it is the one where the home was connected.
- The setup code can be chosen among the settings of the platform.
- A folder that cannot be written is explained, with the command that puts it right.
- One template per platform in `deploy/`, made from one list of facts, so that they cannot say different things.

- The app is in the project's own stores beside OpenTodo: Unraid's Community Applications, Runtipi and Home Assistant.

Sending the app to somebody else's catalogue needs the owner's yes each time. Out of scope: an image that runs as root.

## Capabilities

### New Capabilities

- `install`: what the server needs to start, and how the first person proves that they run it.

### Modified Capabilities

None.

## Impact

The settings, the check of the origin during setup, and a new folder `deploy/` with a script that writes it. No new dependency, and nothing changes for those who set an address.
