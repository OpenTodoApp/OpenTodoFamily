# Design

**Sections are OpenTodo's.** A section here is a section of the project there, in the same order. Nothing is kept in our
own store except that the first aisles were made.

**No section is a place.** Once every aisle can be renamed or removed, a section that must stay for what fits nowhere
would be a special case. Things without a section are shown last, under "Other", so removing a section needs no choice:
OpenTodo takes its open things out of it, and nothing is lost. Undo brings the section back and puts in it again the
things that nobody has moved since.

**Aisles know what belongs in them.** A ready-made aisle keeps OpenTodo's fixed word (`aisle`), also when it is renamed,
so "milk" still finds "Fridge". A section of one's own learns from where people put things.

**The first aisles are made once.** Setup makes them in a new list, or in an existing one without sections. A list that
already has sections keeps its own.

**Everyone who sees a list may change its sections**, as they may change what is on it, also on the shared screen: it can
be undone. The name of a list and who sees it stay with its maker.

**Not without a network.** Adding or removing a section depends on what others did meanwhile, so these changes are
refused offline, unlike adding and ticking.
