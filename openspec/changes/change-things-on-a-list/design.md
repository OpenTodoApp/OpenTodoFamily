# Design

- **Data:** the title of the task in OpenTodo. It keeps its id, section, position and tick.
- **Who:** whoever sees the list, and the shared tablet on lists for everyone. The server looks for the thing among those the
  person's own token shows, so one on a list they may not see answers as one that does not exist. A helper's link is refused.
- **Main action:** Save, at 390 px and on the tablet. Choosing a section saves a changed name as well.
- **No new dependencies.**
