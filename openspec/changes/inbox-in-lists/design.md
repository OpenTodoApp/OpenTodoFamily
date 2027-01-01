# Design

- **Where it lives.** Tasks without a project in OpenTodo, which belong to one person there. A person's token reaches the home's
  workspace only, so nothing of another workspace arrives.
- **The list** has the fixed id `inbox` and is no project: the server refuses to rename, share, divide, remove or add to it. It is
  left out of the week at a glance, which is about the home.
- **Who sees it.** Only its owner, on their own devices. The server does not send it to a shared screen or a helper's link,
  and refuses a change to its things from there.
- **Ticked things** are sent for two days, as on Shopping: an Inbox can hold years of them.
- **Encrypted accounts.** Titles that only OpenTodo's apps can read are left out.
- **The screen** is that of any list, at 390 px and on a computer, without the field to add, the sections and **Use it again**. Its
  main action is the tick. Its name is OpenTodo's own word for it in each language.
