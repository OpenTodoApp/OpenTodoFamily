# Design

## D1: the address is learned when the home is connected

Every change has to come from the app's own address, so that no other site can make a signed-in browser do something. Without `OTF_PUBLIC_URL` there is nothing to compare with at first. Until a home is connected, only the setup calls are let through from another origin, and they need the setup code, which another site does not know. There is no sign-in yet that could be misused. Connecting stores the origin of that browser, and from then on the check is the same as with a set address.

Trusting the `Host` header instead was considered: a site that points its own name at this server would pass.

`OTF_PUBLIC_URL`, when set, always wins. It is how one moves from `http` at home to `https`.

## D2: a chosen setup code

`OTF_SETUP_CODE` takes the place of the code in the log, also for changing the connection. It needs 12 characters, attempts are limited as before, and it is never logged.

## D3: folders

The image has no root and no shell, and stays so. The server tries to write at the start and says whose folder it must be. Each template uses what its platform offers: a volume, a user, or a first step that hands the folder over.

## D4: templates are written by a script

OpenTodo checks nineteen hand-written templates. Here `deploy/deploy.json` has the facts and `scripts/deploy.mjs` writes the files; CI runs it and fails when something differs. The version is the one in `web/package.json`.
