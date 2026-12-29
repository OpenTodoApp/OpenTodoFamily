# A text shows as it was written

Proposed in issue #70.

## Why

A recipe's note, a chore's "done means" and a room's "what is in it" are Markdown in OpenTodo. Family showed the source:
`**bold**`, `[text](https://…)` and `- [ ]` as typed, and no link could be opened. An ingredient written with a link went
on the shopping list with its brackets.

## What Changes

- Recipes, "done means" and rooms show headings, emphasis, lists, check lists, quotes, code and links.
- The hand-over card on Today, the shopping list and Mealie's list get the words without the marks.
- A link opens outside the app. A picture is never fetched; it shows as its description.
- The forms keep the source, so nothing changes in OpenTodo.

Out of scope: an editor or a preview, ticking a check list here, tables, mentions, links to tasks and notes, attachments,
and titles, which stay plain as in OpenTodo.

## Capabilities

### New Capabilities

- `text-as-it-was-written`: what was written with Markdown, shown as it was meant.

### Modified Capabilities

None archived yet.

## Impact

No route, setting, dependency or data change. All the JavaScript grows by 2 KB, within its limit. No stage of
[PLAN.md](../../../PLAN.md): it finishes how what is shared with OpenTodo is read.
