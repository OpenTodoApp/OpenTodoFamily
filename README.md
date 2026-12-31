<h1 align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="brand/icon-dark.svg"><img src="brand/icon-light.svg" width="96" alt=""></picture>
  <br>OpenTodo Family
</h1>

<p align="center"><strong>The home belongs to everyone. So does remembering it.</strong></p>

<p align="center">Chores, shopping and meals for the people you live with, whoever they are.<br>Free, open source, and on your own server, with <a href="https://github.com/OpenTodoApp/OpenTodo">OpenTodo</a>.</p>

<p align="center">
  <a href="https://demo-family.open-todo.app"><strong>Try the demo</strong></a> ·
  <a href="#install"><strong>Install</strong></a> ·
  <a href="docs/README.md"><strong>Guides</strong></a> ·
  <a href="https://github.com/OpenTodoApp/OpenTodo"><strong>OpenTodo</strong></a> ·
  <a href="https://family.open-todo.app"><strong>Website</strong></a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-blue.svg"></a>
  <a href="https://github.com/OpenTodoApp/OpenTodoFamily/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/OpenTodoApp/OpenTodoFamily/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="https://discord.gg/mmSsuCRduD"><img alt="Discord" src="https://img.shields.io/badge/Discord-join-5865F2?logo=discord&logoColor=white"></a>
  <br>
  <a href="https://github.com/sponsors/pixari"><img alt="Sponsor on GitHub" src="https://img.shields.io/badge/GitHub%20Sponsors-pixari-EA4AAA?logo=githubsponsors&logoColor=white"></a>
  <a href="https://buymeacoffee.com/pixari"><img alt="Buy me a coffee" src="https://img.shields.io/badge/Buy%20me%20a%20coffee-pixari-FFDD00?logo=buymeacoffee&logoColor=black"></a>
</p>

<p align="center">
  <img src="docs/images/together.gif" width="900" alt="Sam's phone beside the tablet in the kitchen. Sam takes the bins and chooses baked pasta for dinner, and both appear on the tablet. Then someone ticks Feed the cat on the tablet.">
</p>

<p align="center">Sam takes the bins and dinner. The kitchen knows.</p>

> [!NOTE]
> **Early work.** It runs and is tested against a real OpenTodo, but it has not lived in a real home yet.
> [Tell us](https://github.com/OpenTodoApp/OpenTodoFamily/issues) what yours would need.

## What it does

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/phones-dark.webp"><img src="docs/images/phones-light.webp" alt="Four phone screens: Today with a house whose windows light up as chores are done, the calendar of the home, the shopping list as drawings by aisle, and the meals of the week"></picture>

- **Today.** What is yours, and what anyone could take. One tap takes it, for today only. Each chore done lights a window of
  the house.
- **One field for anything.** "Dentist for Bo Thursday at 15:30, Kai takes them", "milk, 6 eggs and bread", "bins every
  Monday": write it as you would say it, and it goes where it belongs. It is read on your device, by rules and not by a model.
- **Lists.** Write "milk, 6 eggs and bread": it is sorted by aisle, without duplicates. Pack a suitcase together, or plan a
  present that only you can see.
- **Meals.** Plan the week with the mealtimes your home has, move or clear a day at once, and have a good week again. Say
  who cooks, keep your recipes, and put their ingredients on the shopping list.
- **Calendar.** "Saturday 9:00 · Boiler check", "Sam's climbing, every Friday": the home writes it down once, and says who
  drops off and who picks up if someone needs a lift, and what to bring, ready the day before. It also shows calendars from
  elsewhere, read only, with OpenTodo 1.21.1 or later.
- **Cleaning.** Choose your rooms, and the app proposes what to clean and how often, spreads the first days and remembers
  when the shower was last done. Who looks after a room has its chores, alone or in turns. A chore can have steps, one by one.
- **Dates.** "Luce's birthday, turns 8 · In 12 days". A week before, your phone reminds you of the present, and the list
  of ideas is hidden from Luce.
- **Two homes, if you have them.** Off until you turn it on: who is where on which days, and what there is to do there.

### Fair, without keeping score

Put a chore in turns and the next person is always known. Going away? Say from when until when: others take your turns
and you get them back when you return. Ask someone to look after something, and they can say "not now".

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/details-dark.webp"><img src="docs/images/details-light.webp" width="720" alt="Three phone screens: a recipe with a button that puts it on the shopping list, a sentence that becomes an appointment, and the dates someone is away"></picture>

### One screen for everyone

Any tablet can be the home's. People without a phone or an account, such as small children, are part of the home too and
tick their own chores there.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/kitchen-dark.webp"><img src="docs/images/kitchen-light.webp" width="720" alt="Today on the kitchen tablet: the day in one line, a large card for each person in their colour with a picture for each chore, and the chores anyone can take"></picture>

## Why it is different

- **It is your OpenTodo.** A chore you take here is in your Today there; under All workspaces, beside the rest of your
  life. Chores, lists, meals and recipes are ordinary tasks and notes in one workspace. Stop using this app and they all
  stay, readable.
- **Any home.** A couple, flatmates, three generations, a family you put together yourselves. Nothing assumes who you are to each other.
- **Private.** Your server, no telemetry, nothing loaded from third parties. Notifications are optional and show no details
  on a locked screen.
- **Works in the shop.** Installed over `https`, the list opens without a network and catches up later.

English, Italian and German, light and dark.

## Install

**Just looking?** The [demo](https://demo-family.open-todo.app) needs no account, and what you do there stays in your browser.

**For your home** you need Docker on a computer that stays on, such as a small server or a Raspberry Pi, and about five
minutes. One `docker compose up` starts OpenTodo and OpenTodo Family together, with nothing to set: open it and choose
**Create the home**. Already have OpenTodo 1.18 or later? Start only this one beside it:

```sh
docker run -d --name family --restart unless-stopped -p 8081:8080 \
  -e OTF_PUBLIC_URL=http://192.168.1.10:8081 -v family:/data ghcr.io/opentodoapp/opentodofamily
```

**[Install it with Docker →](docs/install.md)** · **[with Coolify →](docs/coolify.md)** · **[on Unraid, Home Assistant, Synology and more →](docs/platforms.md)** · [all guides](docs/README.md)

## The OpenTodo ecosystem

Four apps you host yourself. Family needs an OpenTodo server; Read and Wall run on their own.

- **[OpenTodo](https://github.com/OpenTodoApp/OpenTodo)**: tasks, notes and a calendar for your day, your home and your team.
- **OpenTodo Family**: chores, shopping and meals for the people you live with, on your OpenTodo.
- **[OpenTodo Read](https://github.com/OpenTodoApp/OpenTodoRead)**: what you follow, and what you keep of it.
- **[OpenTodo Wall](https://github.com/OpenTodoApp/OpenTodoWall)**: everything that belongs together, side by side. The newest, with no release yet.

## Support

OpenTodo and OpenTodo Family are free, with no paid tier, and made by one person. If they make your home a little lighter:

<p>
  <a href="https://github.com/sponsors/pixari"><img height="32" alt="Sponsor on GitHub" src="https://img.shields.io/badge/Sponsor%20on%20GitHub-EA4AAA?style=for-the-badge&logo=githubsponsors&logoColor=white"></a>
  <a href="https://buymeacoffee.com/pixari"><img height="32" alt="Buy me a coffee" src="https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black"></a>
</p>

A star helps others find it. So does telling a friend with a full fridge door.

## Contribute

A Go server with SQLite, and a React app inside it. To start the demo on your computer:

```sh
cd web && npm ci && npm run dev:demo
```

[How to contribute](CONTRIBUTING.md) · [the app](web/README.md) · `scripts/check-go.sh` checks the server · what it should do is written first, in
[openspec/](openspec/) · [the plan](PLAN.md) (in Italian) · [report a security problem](SECURITY.md) ·
[talk to us on Discord](https://discord.gg/mmSsuCRduD)

## License

[AGPL-3.0](LICENSE)
