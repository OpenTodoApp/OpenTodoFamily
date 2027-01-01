# Names in your language

## Why

Someone who chose German still read "Breakfast", "Lunch" and "Dinner" ([#62](https://github.com/OpenTodoApp/OpenTodoFamily/issues/62)):
the home was set up in English, and those names are sections in OpenTodo. Their choice was also gone at every sign-in, as
their browser forgets what a site keeps. This is the everyday comfort of section 4 of [PLAN.md](../../../PLAN.md).

## What Changes

- The mealtimes and aisles that the app itself named are shown in the language of whoever reads them, until someone gives
  one another name. Nothing changes in OpenTodo.
- The language a person chose is remembered with their sign-in, for a device where nothing was chosen.
- Out of scope: what people wrote, such as chores, and the names of lists, people's fields and roles.

## Capabilities

### Modified Capabilities

- `settings`: the language of the app's own names, and a language that comes back.

## Impact

`PUT /api/language`, a column in Family's own database, one more word about a section for the app, and the web app.
