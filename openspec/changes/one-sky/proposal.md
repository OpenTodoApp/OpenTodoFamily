# One sky over every place

## Why

Today opens on the home under its sky; every other place opened on a grey page with a title. The maintainer asked for the app to look better. Looking at every screen on a phone, a tablet and a computer, that jump was what stood out most, followed by words cut in half on the kitchen tablet and by content that ran into the bar of a phone.

## What Changes

- **The sky and the hills of Today are behind the title of every place**, by day, in the evening and at night, with the thing the place is about on the hill: a calendar, a shopping bag, a pot, a broom, a house. A home with a picture of its own keeps the picture.
- **Cards lift a little off the page** on phones and computers too, as on the kitchen tablet, and what scrolls below the bar of a phone fades out.
- **Calendar**: week or month and "Meals and chores" share one row where they fit. On the kitchen tablet the names of appointments fit their day.
- **Meals**: on a computer the week has the drawings of the dishes, as on a phone.
- **Home**: four faces in a row on a phone.

Out of scope: the screens the apps draw themselves on Android and iOS.

## Capabilities

### New Capabilities

- `home-look`: what is behind the title of a place.

## Impact

`web/` only. Nothing new is stored or asked for. The hills are in `drawings.svg`, which does not count on the first load.
