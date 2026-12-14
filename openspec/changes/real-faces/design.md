# Design

**Cut on the device.** The app sends a square of 256 pixels, and nothing else of the picture: not its size, its place or when it was taken. This is also why the server needs no image tools.

**In this server's database, sealed** with its key like the tokens, so that a copy of the database alone shows nobody.

**An address of its own for each photo,** with its hash, kept by the browser for good. The household would otherwise carry all photos at each change. Only signed-in devices get them.

**One change, one Undo.** The photo is part of how a person is shown, next to drawing and colour. These stay underneath, for when the photo is taken away or cannot be loaded.

**No crop by software.** Finding a face needs a model; a finger is quicker and right.
