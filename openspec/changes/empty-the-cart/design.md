# Design

- **The cart** is what was ticked in the last two days and after the moment it was last emptied. That moment is a setting of
  Family. In OpenTodo each thing stays a finished task, so its aisle is remembered and it can be offered again.
- The button is at the foot of the cart when it is open, and always once nothing is left to buy, at 390 px and on the tablet.
  A helper does not have it.
- **Aisles** are found by the app, which has the words for it. OpenTodo cannot tell a thing nobody placed from one that
  somebody wants in no aisle, so Family keeps the ids of the latter. The aisle found is only shown; a person who moves
  the thing writes it in OpenTodo, as before.
- No dependency.
