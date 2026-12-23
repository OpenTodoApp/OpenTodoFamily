# Design

**D1. One set of drawings, made from the page's.** The page draws with `<use>` from `drawings.svg`, its colours from CSS
variables. The apps get the same shapes as data, not as images: every shape becomes a path of only M, L, C and Z in
absolute numbers (circles, rectangles, arcs and turns resolved by the script), and its colour stays a name where the
page fills one in (`c`, `d`, `l`; the scene's `sky`, `hill`, `tree`...). Each app then needs a few lines to draw it and
no library, and a drawing changed on the web reaches the apps with `node scripts/drawings.mjs`. 60 KB, 18 KB
compressed, in each app; nothing on the web's first load.

**D2. The page still decides.** What is lit, whose mood is what, whether it is evening, whose tiles: the page computes
them as for its own Today (`litWindows`, `useMood`) and sends them. The apps only draw. A home with its own picture
sends no scene, and the apps show none.

**D3. The colours of a drawing.** `d` and `l` are mixed from a person's full colour in Oklab, as the page's `.drawn`
rule does. The full colours come with `places` beside the pale ones, so a new palette on the web needs nothing in the
apps.

**D4. Ticking a tile.** As on the page, the upper half of a tile ticks it and the name opens it. The check fills at
once with a light tap of the phone, and the page's next view takes the tile away; the Undo line stays the page's.

**D5. Not only for children.** The rules of `lived-in-home` hold: only creatures have a face, chores are objects,
words plain. The apps add no words of their own.
