# Design

**One main action.** Ticking what is mine, as before. At 390 px my tiles are the largest and the most colourful thing on the screen. On the kitchen tablet it is ticking anyone's row in their column.

**Not only for children.** Three rules keep the look adult, and hold for what comes after:
1. Only creatures have a face, made of two dots and a line: no cheeks, no tongues, no lashes. Things have none, and are offered first.
2. Chores are drawn as the objects they are, never as characters.
3. Words stay plain: no cheering, no exclamation marks, nothing that talks to a child.

**The house has no numbers.** One window for each chore done; the eighth waits until nothing is left. It is the home's, not a person's: nothing tells who lit what, and a chore added later does not put a lit window out while others are left. It starts again every day, so there is nothing to lose. An unlit window is the colour of glass by day, not a gap. It is a picture only (`aria-hidden`): everything it shows is in the words below it.

**A home with its own picture keeps it.** The picture chosen in Settings takes the place of the house, as today.

**Moods.** Computed on the device from the chores of today and the clock (asleep from 22 to 6): nothing is stored or sent. Whoever has nothing to do and did nothing is awake, like whoever still has things to do, so a face never points at anyone. Moods are shown on Today, and on one's own face at the top of any screen.

**Colours.** Each of the twelve colours of people gets a full version, with a dark text on it of at least 4.5 to 1, the same in light and dark. The pale ones stay for everything else. A test keeps the contrast, also of the title on the three skies.

**Where the drawings live.** `web/src/assets/drawings.svg`, one `<symbol>` each, shown with `<use>`. As a file and not as JavaScript it does not count on the first load, and it takes the colours of the page around it. The 67 line icons it replaces leave the JavaScript.

**Letters.** Familjen Grotesk, latin, variable: 19 KB, SIL Open Font License 1.1, no request to anyone. Used for the title of every screen, and on Today for headings and tiles.

**One screen at a time.** Headings change only inside `data-living`, which Today has now. A screen gets the attribute when it is redesigned; when all have it, the attribute goes.

**Motion.** The check pops, the last tick of the day makes the face leap once, a window fades to light. None of it with reduced motion, and none repeats.

**Data.** Nothing new is stored. The names of the drawings are those already in OpenTodo.
