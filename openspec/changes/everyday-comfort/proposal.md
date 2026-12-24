# Everyday comfort

## Why

The maintainer used the web app and found it beautiful, and its use still to be refined. A review of every screen on a phone, a tablet and a computer found 22 places where a hand has to look for something, something moves, or the same thing is said twice.

## What Changes

- **Everyday gestures**: + on every screen, places that never move, an empty circle until a chore is done, Done in the sheet of a chore, the lines of the day open what they name, an appointment says whose it is, and Undo appears right above the bar.
- **Today and Shopping**: a lower house on phones, a smaller request, one full colour per screen for what is yours. Shopping keeps its field in place, offers what the home buys often, and puts aisles beside each other.
- **One place for the next days**: Calendar has meals and chores too, and Today loses its calendar button. A helper, who has no Calendar, keeps it.
- **Meals** begins with today on phones, says dinner once, and has ideas on wide screens too.
- **Home and Settings**: Cleaning says what is due, dates show three and count no further than 60 days, and Settings are three pages.
- **The kitchen tablet**: what nobody has comes first, and whoever has finished keeps their place until the tablet rests.

Out of scope: the screens the apps draw themselves on Android and iOS, and where their own + is shown.

## Capabilities

### New Capabilities

- `everyday-gestures`: what works the same on every screen.

### Modified Capabilities

- `today`, `shopping`, `calendar`, `meals`, `dates`, `settings`, `shared-today`.

## Impact

Only the web app. No dependency, nothing new on the server or in OpenTodo. The app grows to 124.4 KB for the first screen and 229.6 KB in all, so the limits go from 123 and 226 KB to 125 and 231 KB. Addresses kept: `#/settings` is the first page, and `#/today/days` still opens.
