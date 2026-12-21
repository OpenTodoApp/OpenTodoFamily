# Spec Delta

## Purpose

The one place where a home says which Mealie it may read, so that every Mealie feature asks the same server with the same key.

## ADDED Requirements

### Requirement: Nothing happens until it is set

Family SHALL NOT contact any Mealie server unless a person who may change the home's settings has typed an address and a key.

#### Scenario: Never set up
- **WHEN** a home has no Mealie address
- **THEN** no request to any Mealie is made, and no Mealie word is on any daily screen

### Requirement: Check the connection

Settings SHALL be able to check the address and key, and say in plain words whether Mealie answered, which version it is and whether the key was accepted.

#### Scenario: Right address and key
- **WHEN** a person chooses Check with a correct address and key
- **THEN** it says that Mealie answered, with its version, and that the key is accepted

#### Scenario: Wrong key
- **WHEN** the key is refused
- **THEN** it says the key was refused, and nothing is saved as working

#### Scenario: Mealie does not answer
- **WHEN** the address cannot be reached, or answers with something that is not Mealie
- **THEN** it says so, and the typed values stay in the form

#### Scenario: Signed out
- **WHEN** the check is asked without a signed-in person
- **THEN** the server refuses it and nothing is contacted

### Requirement: The key is kept safe

The key SHALL be stored encrypted, SHALL NOT be sent back to any browser, and SHALL be shown only as set or not set.

#### Scenario: Looking at Settings again
- **WHEN** a person opens Mealie in Settings after saving
- **THEN** the address is shown, the key is shown as set, and the key itself is not in the page or in any response

### Requirement: Taking it away

A person who may change the settings SHALL be able to remove the address and key, which stops every Mealie feature at once and leaves what was copied in OpenTodo as it is.

#### Scenario: Removed
- **WHEN** the address and key are removed
- **THEN** no further request goes to Mealie, and the imported recipes are still in Meals

#### Scenario: On the shared tablet
- **WHEN** the screen is the shared tablet
- **THEN** it shows no Mealie settings and cannot change them
