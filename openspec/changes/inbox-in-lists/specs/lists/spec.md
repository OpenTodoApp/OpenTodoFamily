## ADDED Requirements

### Requirement: A person's Inbox is one of their lists

What a person put in no project in the home's workspace of OpenTodo SHALL show under **Lists** as **Inbox**, after the other
lists, while there is something in it. Only that person SHALL see it: never the shared tablet, a helper or anyone else of the
home. They SHALL be able to tick, rename and take off a thing, each with Undo; done twice it SHALL change nothing more, and
without a network a tick SHALL be sent later, as on other lists. The Inbox itself SHALL NOT be renamed, shared, divided,
removed or added to here. Titles that OpenTodo keeps end-to-end encrypted SHALL be left out.

#### Scenario: Made in OpenTodo
- **WHEN** Sam adds "Call the bank" in OpenTodo, in the home's workspace, without a project
- **THEN** it is in Sam's Inbox under **Lists** without loading the page again

#### Scenario: Nobody else's
- **WHEN** Ari, the shared tablet or a helper looks at the lists
- **THEN** there is no trace of Sam's Inbox

#### Scenario: Another workspace
- **WHEN** Sam adds a task in their personal workspace
- **THEN** it does not show here

#### Scenario: Nothing left
- **WHEN** Sam's Inbox has nothing in it
- **THEN** there is no Inbox among the lists
