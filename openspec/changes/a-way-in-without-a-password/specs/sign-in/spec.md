## ADDED Requirements

### Requirement: An admin token in place of the password

Wherever the password of the person who acts is asked for, setup included, an OpenTodo API token with admin access of
that person SHALL be accepted instead. It SHALL be used for that one request or setup only, SHALL NOT be stored or
logged, and SHALL be deleted in OpenTodo at the end, whether the change happened or not.

#### Scenario: Setup with an admin token

- **WHEN** the owner gives the setup code and an admin token of their own, and finishes setup
- **THEN** the home is connected, the owner is signed in with a token limited to its workspace, and the admin token no
  longer works in OpenTodo

#### Scenario: A token that is not an admin token

- **WHEN** a token with full, read or agent access, or an unknown one, is given in place of the password
- **THEN** nothing changes, the answer says that OpenTodo does not accept it or that it has no admin access, and the token
  is left as it is

#### Scenario: Someone else's admin token

- **WHEN** a person gives an admin token of another account to share a list or add someone
- **THEN** nothing changes, and the token is deleted in OpenTodo
