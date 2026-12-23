# Spec Delta

## Purpose

What a release publishes, and what someone needs to install and update.

## ADDED Requirements

### Requirement: Installed without building

A release SHALL publish a container image for amd64 and arm64 that anyone can download without an account, and the Compose file that starts it beside OpenTodo. Installing SHALL need neither Git nor a build.

#### Scenario: A computer with Docker and nothing else
- **WHEN** someone downloads the Compose file of the latest release, writes their two addresses and a password in `.env` and starts it
- **THEN** OpenTodo and OpenTodo Family run, and the home can be connected in the browser

#### Scenario: OpenTodo is already there
- **WHEN** someone who runs OpenTodo starts only the image, with the address people open
- **THEN** it asks for the address of their OpenTodo

#### Scenario: A small computer
- **WHEN** it is started on an arm64 computer, such as a Raspberry Pi with a 64-bit system
- **THEN** the same command works

### Requirement: Updated with a download

A new release SHALL replace the old one by downloading it and starting again, and SHALL keep the home connected and everyone signed in.

#### Scenario: Update
- **WHEN** the new image is downloaded and started on the same volume
- **THEN** nobody has to connect the home or sign in again

### Requirement: Only what was checked is released

An image SHALL be published only from a commit of `main` on which every check has passed, with the version that the app shows in its settings. The names that people follow, `X.Y`, `stable` and `latest`, SHALL move only after the image has started on both processors.

#### Scenario: A check fails
- **WHEN** a version is tagged and a check fails
- **THEN** no image is published

#### Scenario: The tag and the app disagree
- **WHEN** a tag names another version than the app
- **THEN** nothing is released
