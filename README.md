<picture><source srcset="brand/icon-dark.svg" media="(prefers-color-scheme: dark)"><img src="brand/icon-light.svg" width="96" alt=""></picture>

# OpenTodoFamily

The home belongs to everyone, and so does remembering it. A simple app for people who live together, using a workspace
of your own [OpenTodo](https://github.com/OpenTodoApp/OpenTodo) server.

- **Today**: what is yours, and what anyone could take. One tap takes it, for today only.
- **Shopping**: write "milk, 6 eggs and bread" and it is sorted by aisle, and the aisles are yours to change. No duplicates.
- **Lists**: a suitcase for everyone, or a present that only you see. Whoever may not see a list finds no trace of it.
- **Home**: who lives here, with or without an account, and who looks after what.
- **Notifications**, if you want them: someone asks you, someone answers, and once a day if you have chores. No details on
  a locked screen.

Everything is kept in OpenTodo, so a chore taken here is in that person's Today there, and the tablet in the kitchen
shows when it is done. Stop using this app and it all stays, readable.

**Early work.** It runs, and has not yet lived in a real home. [Install it](docs/install.md) ·
[Security](SECURITY.md) · what comes next is in [PLAN.md](PLAN.md) (in Italian) and `openspec/changes/`.

Try it at [demo-family.open-todo.app](https://demo-family.open-todo.app), where nothing leaves your browser, or on your
computer:

```sh
cd web && npm ci && npm run dev:demo
```

## Support

OpenTodo and OpenTodoFamily are free and made by one person. If they help you:
[GitHub Sponsors](https://github.com/sponsors/pixari) · [Buy me a coffee](https://buymeacoffee.com/pixari)

## Work on it

[web/README.md](web/README.md) for the app, `scripts/check-go.sh` for the server.
