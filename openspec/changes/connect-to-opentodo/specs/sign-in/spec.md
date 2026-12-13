# Spec Delta

## Purpose

How a person or a shared tablet gets into the app, stays in, and is signed out.

## ADDED Requirements

### Requirement: Sign in with the OpenTodo account

A person SHALL sign in with the email and password of their OpenTodo account, and with their second factor when the account has one. The password SHALL be used for that sign-in only and SHALL NOT be stored or logged.

#### Scenario: A member of the household
- **WHEN** a member of the connected workspace enters the right email and password
- **THEN** they are in, and what they do from then on is recorded in OpenTodo under their name

#### Scenario: A second factor
- **WHEN** the account has a second factor
- **THEN** the app asks for the code and signs in only with a right one

#### Scenario: Wrong password
- **WHEN** the email or the password is wrong
- **THEN** the app says they do not match, without saying which

#### Scenario: Someone from outside
- **WHEN** an OpenTodo user who is not in the connected workspace signs in
- **THEN** they are refused and nothing about the household is shown

### Requirement: Sign in with a token

A person who has no password SHALL be able to paste an OpenTodo token limited to the household's workspace. A token that reaches further, or only reads, SHALL be refused with the reason.

#### Scenario: A token that reaches too far
- **WHEN** a person pastes a token for their whole account
- **THEN** it is refused, not stored, and the app says which kind to make

### Requirement: Staying in and getting out

A sign-in SHALL last 90 days from its last use. A person SHALL see the devices they are signed in on and be able to sign out any of them. When the last one goes, the app SHALL forget their token.

#### Scenario: A lost phone
- **WHEN** a person signs out their lost phone from another device
- **THEN** the next thing the lost phone asks for is refused and it shows the sign-in screen

#### Scenario: The token was revoked in OpenTodo
- **WHEN** OpenTodo no longer accepts a person's token
- **THEN** the app asks them to sign in again and others are not affected

### Requirement: Too many attempts are slowed down

The app SHALL refuse more than ten failed sign-ins a minute from one address, and say when to try again.

#### Scenario: Guessing
- **WHEN** an eleventh wrong password arrives within a minute from the same address
- **THEN** it is refused without asking OpenTodo
