# Real faces

## Why

Someone who uses the app asked for their own picture, or more to choose from. Twenty-four drawings are few for a home of seven, and a small child finds a face before a name.

## What Changes

- A person can have a photo instead of a drawing. It is cut to a circle by hand before it is sent.
- There are 48 drawings instead of 24.

## Capabilities

### Modified Capabilities

- `people-of-the-home`: how a person is shown.

## Impact

The photo is kept by this server, not in OpenTodo: a new table, a new route for signed-in devices, and `photo` in a person. A lost database loses the photos, and the drawings are there again.
