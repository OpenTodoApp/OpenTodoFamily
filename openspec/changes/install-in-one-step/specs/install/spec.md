# Spec Delta

## ADDED Requirements

### Requirement: The bundle needs nothing typed before it starts

The Compose file of a release, and every template in `deploy/` that starts OpenTodo with Family, SHALL start with no
variables set.

#### Scenario: Started with nothing
- **WHEN** someone runs `docker compose up -d` in a folder with only the release's `compose.yaml`
- **THEN** both servers start, and Family's address in the log opens the setup

#### Scenario: Someone else opens OpenTodo first
- **WHEN** a person on the home network opens OpenTodo before the setup is done and tries to create the first account
- **THEN** OpenTodo asks for the setup token, which only Family has

### Requirement: One setup creates everything

In the bundle, while OpenTodo has no account, Family's setup SHALL create the OpenTodo account, the home's workspace and its
lists, and sign the person in, without opening OpenTodo.

#### Scenario: First person
- **WHEN** Sam opens Family on the home network and enters a name, an email and a password
- **THEN** Sam is on Today, and in OpenTodo there is Sam's account with the home's workspace

#### Scenario: Tapped twice
- **WHEN** Sam taps Create the home twice
- **THEN** one account and one workspace are made

#### Scenario: OpenTodo away
- **WHEN** OpenTodo does not answer during setup
- **THEN** Family says so, keeps what Sam typed, and creates nothing until Try again

### Requirement: The code is for strangers only

A first setup from a private or loopback address, made to a home address, from the app's own page and not through a proxy,
SHALL need no code; any other SHALL need the code from the log or `OTF_SETUP_CODE`.

#### Scenario: From the internet
- **WHEN** a request from a public address starts the setup without the code
- **THEN** Family refuses and says where the code is

#### Scenario: Another page at home
- **WHEN** a page of another site, opened at home, starts the setup, also under a name that leads home
- **THEN** Family asks for the code

#### Scenario: Signed out once connected
- **WHEN** the home is connected and a signed-out request calls a setup route
- **THEN** Family refuses it as today

### Requirement: Connecting to an OpenTodo by scanning

Family started alone SHALL let the first person scan the code OpenTodo shows to connect an app, or type the address.

#### Scenario: Scanned
- **WHEN** Ari scans the code in OpenTodo's Settings with the phone that opened Family
- **THEN** Family fills in OpenTodo's address and asks Ari to sign in

#### Scenario: Not OpenTodo
- **WHEN** the scanned code or the address is not an OpenTodo
- **THEN** Family says so and connects to nothing

### Requirement: Use OpenTodo too

Family's settings SHALL show where the home's OpenTodo is, with a link and a code to scan. The shared tablet SHALL not show it.

#### Scenario: Phone
- **WHEN** Sam opens Settings on a phone
- **THEN** Sam sees "Use OpenTodo too" with the address, and signs in there with the same account
