# The kitchen tablet, for everyone

## Why

A family that tries Family keeps OpenTodo's Display Mode for the children's chores: wake the iPad, tap, and each child finds
their own section in big letters, with nothing to get confused by. On Family's shared screen today a request for one adult
("Ari, Toni would like you to look after Kitchen") takes the top, the columns of the people start below the fold, and their
chores are written smaller than on a phone. Other products came to the same answer: Skylight made a separate device for
children that shows one step at a time.

## What Changes

- On the shared screen, one column per person, with large letters, in an order the home chooses once. People with nothing
  left today step aside to a short row of faces.
- Requests between people leave the top of the shared screen: a quiet line under the columns leads to them.
- Tapping a face opens that person's chores one at a time, on the shared screen too, in a fixed order, each with a picture.
  At the end a calm "all done" with their face, and back to everyone after a few seconds.
- Each chore has a picture: guessed from the words of its title, and changed by hand when the guess is wrong.

## Capabilities

### New Capabilities

- `shared-today`: Today on the shared screen.
- `chore-pictures`: a picture for each chore.

### Modified Capabilities

- `one-at-a-time`: also on the shared screen, for the person whose face was tapped, in a fixed order.

## Impact

- The app: the shared Today, One, the chore row and form, Home (the order of people).
- Data: the order of people on the shared screen and a chosen picture are kept in OpenTodo with the home, as everything
  else of the home is. No new server route if both fit in fields that exist already; to be checked first (task 1.1).
- No points, no streak, no sound by default, as for every chore.
