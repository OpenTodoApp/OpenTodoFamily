# A lived-in home

## Why

Family works, but it looks like many other list apps: grey pages, white cards, thin line icons. Nobody would recognise it without its name. The maintainer asked for an app that is beautiful, modern and unmistakably Family, looked at eight interactive prototypes, and chose the look "a lived-in home", starting from Today.

Families are not only homes with children. The look must please two adults or four flatmates as much as it pleases someone who cannot read yet.

## What Changes

- **A house at the top of Today.** Each chore done lights one of its windows, whoever did it; when nothing is left, all of them are lit. The sky follows the time of day, and in dark mode it is night.
- **Drawings instead of line icons**, for the faces of people and for chores. The names OpenTodo keeps do not change, so nobody has to choose again.
- **Faces with a mood**: awake, happy when their part of today is done, asleep at night. Only creatures have eyes; the other 32 drawings (a leaf, a mountain, a cup) are plain, come first when choosing, and a photo stays a photo.
- **Mine as large tiles in my full colour**, with the drawing and a check. What anyone can take is a list with one button for each.
- **Letters for titles**: Familjen Grotesk, kept with the app like Inter.

Out of scope: the bar at the bottom and its places, the layout of the other screens (they get the new faces, drawings and title letters only), the apps' own Today and Shopping on Android and iOS, and the app's icon. The later steps of the plan (one field to add anything, shopping, meals, the tablet at rest) are changes of their own. It advances stage 1 of PLAN.md (Today).

## Capabilities

### Modified Capabilities

- `today`: the house, the faces' moods, my chores as tiles, what anyone can take as a list.

## Impact

Only the app. Nothing on the server or in OpenTodo, no new action, no new dependency. Two new files that come once and stay offline: the drawings (49 KB, 9 KB compressed) and the letters (19 KB).
