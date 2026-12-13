# Design

## Context

The repository holds only the plan. See `proposal.md` for why the prototype comes first. The specs describe the product, so the prototype must be built in a way stage 2 can keep.

## Goals / Non-Goals

**Goals:**
- Screens good enough to judge on a real phone and tablet.
- Rules for chores, shopping and areas that survive the move to real data.

**Non-Goals:**
- Two devices showing the same data. Each device has its own copy.
- Any data format to keep. Stored sample data can be thrown away at any time.

## Decisions

### D1. The rules are plain functions, apart from screens and storage

`web/src/household/` holds the types and pure functions (`take`, `giveBack`, `tick`, `undo`, `passArea`, `addShopping`). Each takes a household and returns a new one. Screens reach them through one `HouseholdStore` interface.

Stage 2 writes another implementation of that interface against the Family server; the screens stay. Building screens on local state directly would be quicker now and be thrown away later.

### D2. Sample data in the browser, with no server

The store keeps the household in memory and in `localStorage`. No Dexie yet: offline behaviour is stage 3, and a database chosen before the real data exists would be a guess.

### D3. A tick carries the day the person saw

`tick(choreId, day)` does nothing when that day is already done. This makes a double tap harmless by construction rather than by a timer, and it is what the server will need: in OpenTodo two plain completions in a row complete two days (`PLAN.md`, section 7).

### D4. Taking is for one day

A chore has a standing holder (or none) and, for each day, an optional stand-in. "I'll take it" and "I can't today" change only the day. OpenTodo assigns a whole series, so stage 2 maps this to a single occurrence or restores the holder after the tick.

### D5. One app, two layouts

The layout follows a setting, "shared screen", not the width: a large phone or a tablet that belongs to one person stays personal. Main action on the phone: tick or take. Main action on the shared screen: tick, then say who.

| | 390 px | Shared tablet, 1180 × 820 |
| --- | --- | --- |
| Today | one column, bottom navigation, add button | a column per person, sideways scroll past five |
| Text | 17 px, rows of 56 px or more | 24 px or more, rows of 72 px or more |

### D6. A relative of OpenTodo

The owner chose on 14 December 2026 to stay close to OpenTodo: minimal and clear. This replaces the warmer first version.

- Tokens are CSS variables read by Tailwind, with OpenTodo's own neutral and accent values, light and dark. Rows sit in one card per group with hairlines between them. The navigation floats, as on OpenTodo's phone.
- One set of drawings everywhere: Lucide line icons (`lucide-react`, ISC), as OpenTodo uses. People are drawn with it too, in their colour, instead of emoji, so that nothing on the screen comes from a second style.
- Twelve person colours, OpenTodo's hues. The colour fills a soft area behind the drawing; it never carries meaning alone. Text on it is checked at 4.5:1.
- Inter, bundled. 16 px on a phone, 22 px on the shared tablet.

### D7. Words come from message files from the start

Italian and English, with a check that the two have the same keys and that no message holds a family role or the OpenTodo words project, workspace, field, token.

### D8. The demo is a build of the same app

`npm run build:demo` makes a static site: the samples, one line at the top that opens the demo panel (household, person, shared screen, language, start again), and the browser store of D2. The normal build leaves all of it out, checked by a test on the built files. OpenTodo's demo runs a server with a sandbox per visitor; here nothing needs a server, so there is nothing to abuse, clean up or limit.

The address can carry the choice (`?sample=flatmates&as=sam&shared=1`), so a link can open a given view. The site is served with the product's strict content policy. Putting it on demo-family.open-todo.app needs the owner's hosting and DNS.

### Where the data will live in OpenTodo

Nothing is stored there in this change. The mapping is section 6 of `PLAN.md`; D3 and D4 are the two places where the model must not assume what OpenTodo does.

### Dependencies

| | Licence | Why |
| --- | --- | --- |
| React, React DOM | MIT | the screens; as OpenTodo |
| Vite, TypeScript, Tailwind | MIT, Apache-2.0, MIT | build only |
| Vitest, Testing Library, Playwright, axe | MIT, MIT, Apache-2.0, MPL-2.0 | tests only |
| Inter | OFL-1.1 | bundled typeface |

First load stays under 120 KB of compressed JavaScript.

## Risks / Trade-offs

- **People are polite about a prototype** → The test watches what they do, with no explanation and no questions until the end.
- **Made-up data looks better than real life** → The samples include long names, a chore from last week, an empty day and a list of forty items.
- **The prototype quietly becomes the product** → It never connects to anything, its storage is declared disposable, and the demo says what it is.
- **A list that splits "and" wrongly** → The rule splits only when there is also a comma, and Undo removes everything the line added.
