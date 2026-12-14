# Spec Delta

## Purpose

Who is in the home, with an OpenTodo account or without, and how they get in and out.

## ADDED Requirements

### Requirement: Members are in the home once added

A member of the workspace SHALL be in the home only after a person added them. Until then they SHALL NOT be able to sign in, SHALL NOT be shown among the people, and SHALL NOT get the home's lists. The owner of the workspace SHALL always be in.

#### Scenario: Setup
- **WHEN** the owner connects a workspace with three other members and unticks one
- **THEN** two of them are in the home, and the third has none of its lists

#### Scenario: Someone who was not added
- **WHEN** a member of the workspace who was not added signs in
- **THEN** they are refused, and nothing about the home is shown

#### Scenario: A home from before
- **WHEN** a home that was set up earlier is opened with this version
- **THEN** everyone who was in is still in, and whoever joins the workspace later is not

#### Scenario: Someone leaves the workspace
- **WHEN** Mia, who was in the home, leaves the workspace in OpenTodo and comes back
- **THEN** Mia could not sign in meanwhile, and is in the home with that account only after being added again

### Requirement: Adding someone with an account

Whoever may change people SHALL be offered the members who are not in the home. When the lists have not reached someone, only the owner of the workspace SHALL be able to add them, with their password.

#### Scenario: A new member
- **WHEN** the owner picks Kai and gives the right password
- **THEN** Kai is in the home, has its lists, and can sign in

#### Scenario: Back again
- **WHEN** someone who was removed is added again
- **THEN** no password is asked, and their chores, looks and role are as before

#### Scenario: Not the owner
- **WHEN** someone else wants to add a member whom the lists have not reached
- **THEN** the app says who can do it

#### Scenario: A wrong password
- **WHEN** the password is wrong
- **THEN** nobody is added, and the app says so

### Requirement: Inviting

Whoever may invite to the workspace in OpenTodo SHALL get a link to send, with their password. The app SHALL say that the person is added to the home after they accepted.

#### Scenario: A link for a flatmate
- **WHEN** the owner makes a link and the flatmate opens it and creates an account
- **THEN** the flatmate is offered under "Add"

### Requirement: Removing someone with an account

Whoever may change people SHALL be able to remove someone with an account, except themselves and the owner of the workspace. All devices signed in as that person SHALL be signed out at once, and what was theirs SHALL be anyone's. Their account and membership in OpenTodo SHALL stay.

#### Scenario: Someone moves out
- **WHEN** Ari removes Sam
- **THEN** Sam's phone shows the sign-in page, signing in is refused, and Sam is still a member of the workspace

#### Scenario: A mistake
- **WHEN** it is undone
- **THEN** Sam is in the home with everything that was theirs, and signs in again

#### Scenario: Editing the list in OpenTodo
- **WHEN** Sam, who was removed, adds themselves to the list "People" in OpenTodo
- **THEN** they are still not in the home

### Requirement: From a name to an account

Whoever may change people SHALL be able to connect someone without an account to a member who is not in the home. Open chores, areas, role, drawing and colour SHALL stay theirs. There SHALL be one person in the end, also when it was interrupted and done again.

#### Scenario: The first phone
- **WHEN** Bo, who has the dishes every day and the area "Pets", is connected to the account "Bo R"
- **THEN** the home has one "Bo R" with the dishes, the pets and the turtle, who can sign in

#### Scenario: The same name
- **WHEN** a member is added whose name someone without an account already has
- **THEN** it is refused, and the app says that the name is there already
