# One field for anything, and the new look everywhere

## Why

Adding something means knowing first where it lives: a chore behind the +, an appointment in Calendar, milk in Lists, dinner in Meals, each with its own form. Whoever thinks of something has one hand free and a sentence in their head. And since Today got its new look (`lived-in-home`), the other screens look like another app.

The maintainer chose the look from the prototypes and asked to go on with all the next steps of the plan.

## What Changes

- **The + of Today opens one field.** A sentence written as one would say it becomes a chore, an appointment, things to buy or a meal while it is written, and shows what will be added. One tap puts a wrong guess right, Details opens the full form with what was understood, and Undo takes it back. It is read on the device, in Italian, English and German; nothing is sent anywhere.
- **Shopping is made for the store**: large tiles with a drawing of each thing, in the colour of its aisle. A tap puts it in the cart, which stays in sight at the bottom; a tap there puts it back. The field is above the list and no longer covers it, and the small button on every row is gone.
- **Meals begins with tonight**, large, with who cooks. A day that has nothing yet shows one of the home's own dishes as an idea: "Meatballs? Yes".
- **Cleaning, Home and the dates** get the drawings and title letters; German names of rooms are understood too.
- **The tablet at rest** shows the hour, the house with today's windows, and from 20:00 what comes tomorrow.

Out of scope: children's routines, the apps' own screens on Android and iOS, widgets. It advances stage 1 of PLAN.md.

## Capabilities

### New Capabilities

- `add-anything`: one field on Today that understands a sentence.

### Modified Capabilities

- `shopping`: tiles, the cart, changing a thing.
- `meals`: tonight, ideas for open days, drawings.
- `rest`: the house and tomorrow.
- `cleaning`: rooms as drawings.

## Impact

Only the app: the actions exist already (`addAppointment` from `a-calendar-of-the-home`). 65 more drawings in the file that is loaded once. No dependency, no setting, nothing on the server or in OpenTodo. The apps' + opens the same field.
