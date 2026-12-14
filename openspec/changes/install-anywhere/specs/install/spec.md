## ADDED Requirements

### Requirement: The address does not have to be set
The server SHALL start without the address people open, and SHALL use the one where the home is connected.

#### Scenario: Connected without an address
- **WHEN** someone with the setup code connects the home at some address
- **THEN** that address is the app's own, also after a restart
- **AND** changes asked for by any other origin are refused

#### Scenario: Before that
- **WHEN** no home is connected and no address is set
- **THEN** nothing but setup answers, and setup needs the code

#### Scenario: A set address
- **WHEN** `OTF_PUBLIC_URL` is set
- **THEN** it is the only one accepted, whatever was learned before

### Requirement: The setup code can be chosen
The server SHALL accept a setup code of at least 12 characters from its settings instead of making one.

#### Scenario: A chosen code
- **WHEN** `OTF_SETUP_CODE` is set
- **THEN** setup takes it, and the log does not show it

#### Scenario: Too short
- **WHEN** it has fewer than 12 characters
- **THEN** the server does not start, and says why

### Requirement: A folder that cannot be written is explained
The server SHALL say which folder it cannot write to, as which user, and what to run.

#### Scenario: A folder of the host
- **WHEN** the data folder belongs to another user
- **THEN** the server stops with that explanation

### Requirement: Templates agree
Every platform template in the repository SHALL have the same image, port, folder and settings, and the version of the release.

#### Scenario: One was changed by hand
- **WHEN** a template differs from what the facts give
- **THEN** CI fails and names the file
