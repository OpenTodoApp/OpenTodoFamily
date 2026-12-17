# Design

## Context

Family's setup today (`connect-to-opentodo`, `install-anywhere`): a code (log or `OTF_SETUP_CODE`), OpenTodo's address
(`OTF_OPENTODO_URL` or typed), a sign-in with an OpenTodo account, the workspace, the people. OpenTodo's own first start
accepts a first account from a private address without a code, or requires `OPENTODO_SETUP_TOKEN` when set.

## Decisions

### D1. Family owns the bundle's setup token

At first start Family writes 32 random bytes to `/shared/opentodo-setup-token` (mode 0600, owner 65532) unless the file
exists. OpenTodo reads it through `OPENTODO_SETUP_TOKEN_FILE`. So nobody on the home network can claim OpenTodo first
while Family is starting: the first account needs the token, and only Family has it. The token stops mattering once
OpenTodo has an owner; Family deletes the file then.

### D2. Who may run the guided setup

Family accepts the first setup without a code when the request comes from a private or loopback address and no home is
connected, the same rule OpenTodo uses. From a public address the code is still required. `OTF_SETUP_CODE` keeps working.

### D3. One setup, two shapes

Family asks OpenTodo (`GET /api/v1/auth/status`) whether it has accounts:
- none, and Family holds the token: "Create your home" (name, email, password), then Family registers the owner, makes
  the workspace and continues as today's setup;
- some: today's sign-in, choose the workspace.

The screen's one main action is "Create the home" (or "Sign in"). At 390 px it is one column; on the tablet the same column,
centred.

### D4. Where OpenTodo is for people

Inside the bundle Family calls `http://opentodo:8080`. For "Use OpenTodo too" it shows the host people opened Family at, with
OpenTodo's published port (8080 by default, `OTF_OPENTODO_LINK` to override, which exists today).

### D5. Data

Nothing new in OpenTodo's layout. Family stores whether it created the OpenTodo owner, to word the settings.

## Risks / Trade-offs

- A private address is not proof of running the server (a guest on the Wi-Fi). It is the same trust OpenTodo gives its
  first account, and the window closes when the first person finishes.
- The shared volume is one more thing in the Compose file, but nothing to type.
