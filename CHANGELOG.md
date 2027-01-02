# Changelog

What changed for the people who use or run OpenTodo Family. Versions follow [Semantic Versioning](https://semver.org);
until 1.0, a new 0.x may need a step, and it is written here.

## Unreleased

- **Behind a sign-in of its own, the app asks for it again.** When a sign-in in front of the server (Authelia, oauth2-proxy,
  Cloudflare Access, Pangolin and the like) has ended, the browser shows it. The app used to open with what it last knew and say
  that there is no connection, until its data was cleared in the browser.
- **No picture at the top, if you prefer.** **Picture at the top of each page**, in Settings under Your home, takes the house and
  the hills away from every page, or your own picture. The kitchen tablet at rest keeps its picture.
- **Empty the cart.** Back from the shop, one button puts away what you bought, with Undo. It is at the foot of the cart.
- **Things from elsewhere find their aisle.** What Home Assistant or OpenTodo adds to Shopping without a section shows where your
  home last had it, or where the app would put it.
- **Meals and aisles in your language.** Breakfast, lunch, dinner and the aisles the app came with are in the language you
  chose, also in a home set up in another one. Names of your own stay as you wrote them.
- **Your language comes back** when you sign in on a browser that forgets it.
- **Bring your chores from another app** with a CSV file: there is [a guide](docs/bring-chores.md).
- **OpenTodo Wall among your other apps.** When Wall is on the list in your OpenTodo, its icon is there with the others.
- **The demo leads to the website.** The line at the top of the demo has a link to family.open-todo.app. A home does not show it.
- **A missed day can be over.** A chore can say **A missed day is over at midnight**: the cat that nobody fed yesterday is to
  feed once today, not twice, and Friday's school bag is not there on Saturday. Off until you choose it, for each chore.
- **Chores for part of the year.** Under **More**, a chore that comes back can be **Only part of the year**, such as the lawn from
  April to October. Outside its months it waits for the next ones.
- **Morning, afternoon, evening.** A chore can have a time of day. Today shows the morning first.
- **A chore that needs no yes.** Where someone's stars wait for a yes, a chore can leave that out, such as brushing teeth once
  it is a habit.
- **Time format.** Choose 12-hour or 24-hour time for appointments, rides, and the kitchen clock in Settings on each
  device. The default is 24-hour.
- **I’ll get it.** Say who gets a thing on Shopping or on a list you share: hold it, or press **Change**, and tap a face.
  Everyone sees it there, it is still to get, and a tap puts it in the cart as before. In the Android and iPhone apps holding
  a thing makes it yours at once. Added again the next time, it is nobody's.
- **Several dishes for a meal.** In a meal, **Another dish** puts one beside what is there, such as pesto with the spaghetti.
  Each opens its own recipe, and **Put on the shopping list** has the ingredients of all.
- **The Android and iPhone apps have the new look too.** Today and Shopping, which the apps draw themselves, now have the
  sky up to the top edge, whose it is in colour, everyone else as a card that opens, and shopping as drawn tiles with the
  cart in sight. The places at the bottom have their names.
- **A chore comes back as often as you like.** Under **Again**, **Every…** takes any number of days, weeks or months.
- **Home is your house, room by room.** Under its roof each room has the colour of who looks after it, and its light is on
  when nothing is left to do. A tap opens the room, and the people of the home stand in front.
- **Days are easier to read on a phone.** In Calendar an appointment has the colour of whose it is, with meals and chores
  small below it. In Meals each day is a card with its dish drawn large. Today shows what everyone else has before you tap.
- **Warmer colours** by day, a blue night, and round buttons. A home that chose its own colour keeps it.
- **The same sky over every place.** The sky and hills of Today are now behind the title of Calendar, Lists, Meals, Home,
  Cleaning and Settings, by day, in the evening and at night. A home with its own picture keeps it. On the kitchen tablet
  the names of appointments are no longer cut in two, and on a computer the week of meals has its drawings.
- **Your other apps, one press away.** OpenTodo and OpenTodo Read are at the foot of the menu on a computer, and at the top of
  Settings on a phone. The app adds itself to the list that OpenTodo keeps for each person, so they show it too. The list
  needs the next OpenTodo; before it, only OpenTodo is there. The kitchen tablet and a helper's link show none.
- **What you write shows as you wrote it.** Bold, lists, check lists, quotes and links in recipes, “Done means” and
  rooms appear as such, not as Markdown signs. Links open outside the app, pictures are never fetched, and the shopping
  list gets the words only.
- **Several lines stay several lines** in “Done means” and in what a room has in it. Changing them here used to join what
  was written in OpenTodo into one line.
- **Less to look for, every day.** **+** is on every screen, and the places in the bar never move. What the day has opens
  from its line in Today. A chore can be finished from its sheet too, and one that is still to do has an empty circle.
- **Shopping finishes the word:** what your home buys often is offered while you write, and the field stays where it is
  after each thing. More things fit on the screen.
- **The calendar has meals and chores as well,** and takes the place of the seven days that opened from Today. **Meals and
  chores** leaves them out. An appointment says whose it is, and on a computer the week uses the whole screen.
- **Meals begins with today** on a phone, with the days before one tap away. Ideas for open days are on the tablet too.
  Another meal for a day is behind its **⋯**.
- **Settings are three pages:** you and this device, the home, and about. Home shows the next three dates and what there
  is to clean.
- **On the kitchen tablet** what nobody has comes first, and whoever has finished keeps their place until the tablet rests.
- **The name is OpenTodo Family, in two words,** like OpenTodo Read: in the app, the guides, the stores of home servers and the
  phone apps. Nothing to do when you update: addresses, the Docker image, settings and data stay as they are. An app on
  your phone from before this version still opens your home; to add a new home with it, update it first. In OpenTodo, new
  sign-ins are listed as "OpenTodo Family" and earlier ones keep the old name.
- **Things on a list can be changed.** **⋯** beside a thing on a list of your own gives it another name; removing it is there
  too.
- **Every day, or a day after it was done.** A chore of every day or every week can count from the day it is done, so that
  dishes washed a day late are not due again at once.
- **The kitchen tablet says since when** a chore waits, such as "from yesterday", and how many of its steps are done, as the
  phone does.
- **The image has a `stable` tag** from this release on, as OpenTodo's has. Here it is the same as `latest`: the newest
  release. Nothing to change.
- **Notifications work on an iPhone, an iPad and in Safari on a Mac.** Apple refused the first one, so
  they stayed off, with "400 Bad Request" in the log. After updating, turn them on in Settings. When Apple refuses one,
  the log now says why.
- **Linux binaries in every release,** as OpenTodo and OpenTodo Read have: `opentodofamily-linux-amd64` and
  `opentodofamily-linux-arm64`, with a `SHA256SUMS` file to check them, for running it without Docker
  ([how](docs/install.md#without-docker)). The Docker image stays as it is.
- **The iPhone app's pages cannot be inspected from a Mac.** A Mac the phone trusts could open the app's pages with
  Safari's developer tools and act in the home. Now only a build made for development allows it, as in the other apps.
- **Rewards for stars, if your home wants them.** With stars on, Settings can turn on **Rewards**: a list the home writes,
  each with its price. Someone asks for one, on their phone or on the kitchen tablet, and someone else in the home says yes.
  Only then are the stars spent. Off until you turn it on, and never about money
  ([how](docs/using.md#rewards)).
- **Stars can wait for a yes.** Choose whose, in Settings. What those people tick is done at once, and its stars count when
  someone else says it was really done; "Not yet" puts the chore back.
- **Call stars what you like,** such as tokens or beans: Settings has the name.
- **Stars by hand,** for something that was on no list: from everyone's stars, with a word for what it was. The same
  place takes some back when something was counted wrong ([how](docs/using.md#today)).
- **A chore on certain days of the week,** such as Monday to Friday, and one that skips the days without school. Write those in
  Settings: the holidays, and single days off through the year.
- **For schools that count Day 1 to Day 5:** a chore can come back on some of those days, such as library books on Day 3. A
  day off moves the ones that follow ([how](docs/using.md#certain-days-and-days-without-school)).
- **Dinner in the calendar says what there is.** An appointment called like one of your meals shows the dish planned for it,
  from Family or from Mealie.
- **A column for each person in the calendar.** **People**, beside Week and Month, has a row for each day, so you see who has
  what and when, and who takes whom ([how](docs/using.md#the-calendar)).

## 0.8.0 - 2026-12-23

Nothing to do when you update. Cleaning is in Home now, and the calendar has its place in the bar.

- **A home that looks like one.** Today opens on a house: each chore done lights a window, whoever did it, and when
  nothing is left the whole house is lit. It has no numbers and starts again every day. Your chores are large tiles in
  your colour, and what anyone can take is a list with one button each.
- **Write it as you would say it.** + on Today opens one field for anything: "Dentist for Bo Thursday at 15:30, Kai takes
  them" becomes an appointment, "milk, 6 eggs and bread" goes on Shopping, "lasagne on Friday, Toni cooks" in the week,
  "bins every Monday" is a chore. You see what will be added first, and one tap puts a wrong guess right. It is read on
  your device, in Italian, English and German.
- **A calendar the home writes itself.** Calendar is a place in the bar now: add an appointment for one person, several or
  everyone, once or every week or two, and say who drops off and who picks up if someone needs a lift. A phone shows a day
  at a time or the month, the kitchen tablet seven days side by side, with your dates and the other calendars in it.
  Appointments are tasks in OpenTodo's list People
  ([how](https://github.com/OpenTodoApp/OpenTodoFamily/blob/main/docs/using.md#the-calendar)).
- **What to bring.** An appointment can say it, one thing per line, and the day before the bag is a chore with a tick for
  each thing. It comes back with the appointment, and with two homes there is one for each change
  ([how](https://github.com/OpenTodoApp/OpenTodoFamily/blob/main/docs/using.md#the-calendar)).
- **Steps in order, for whoever wants them.** Closing the home, a room for guests, the start of the day: a chore can have
  steps now, shown one by one or all together. The last one finishes the chore, and tomorrow it begins with the first
  again. They are the subtasks of the chore in OpenTodo.
- **Shopping for the store.** Large tiles with a drawing of each thing, in the colour of its aisle: a tap puts it in the
  cart, which stays in sight at the bottom. Change, or a long press, moves a thing to another aisle or takes it off.
- **Meals begins with tonight,** and a day with nothing yet offers one of your own dishes: "Meatballs? Yes".
- **Two homes, if you have them.** Turn it on in Settings, name both, and say for each person whether they live in one, in
  the other or in both, with a rhythm and the days on which it is otherwise. Home, the calendar and Today then say who is
  where. Without it nothing changes
  ([how](https://github.com/OpenTodoApp/OpenTodoFamily/blob/main/docs/using.md#two-homes)).
- **Each of two homes has its rooms.** Say where a room is, and its chores are for whoever is there: Today shows those of
  the home where you are, and a turn of someone in the other home goes to the next one until they are back. A tablet can
  be told which home it is in.
- **The kitchen tablet at rest** shows the house with its windows, and in the evening what comes tomorrow. Cleaning, Home
  and your dates have the new drawings too.
- **New drawings for people and chores**, under the names you already chose, so there is nothing to choose again.
  Animals are happy when their part is done and sleep at night; a leaf, a mountain, a cup and the other things have no
  face, for who prefers it plain.
- **The apps look the same.** On a phone, the Android and iOS apps draw Today with the same house, faces and drawings,
  your chores as tiles you tick from the drawing, with a light tap of the phone. **Try the demo** on their first screen
  opens the demo home, so you can look before you install anything.
- **Family has its own website**, [family.open-todo.app](https://family.open-todo.app), with the guides on it. **Guide** in
  Settings opens them there.
- **Mealie in the demo.** The demo has a pretend Mealie in Settings, to try importing recipes, the meal plan and
  sending ingredients to its list.

## 0.7.0 - 2026-12-22

Nothing to do when you update.

- **Mealie, if you use it.** In Settings, a home can connect its Mealie and import its recipes, take its meal plan
  as the home's meals (on the kitchen tablet too), and send ingredients to one of its shopping lists. Each is off until
  chosen, and nothing asks Mealie before it is connected. Drafted by tioan. See [Mealie](docs/mealie.md).
- **Today puts you first.** On your phone, your chores come first, in your colour, with how many are left. The picture
  of a chore is its tick. The day (appointments, meals, rides) is a line of pills at the top that opens into the whole
  day. Chores nobody took are "Up for grabs", as tiles you can take with one tap, and everyone else's chores are behind
  their faces. On the kitchen tablet each person is a column with their colour at the top, and the columns wrap instead
  of scrolling sideways.
- **Clearer words and calmer details.** "Next days" is now "Coming up", the Home link to the tablet's order says what it
  does ("Order on the kitchen tablet"), and the demo says plainly that it is a demo home. Chores for the coming days show
  their picture too, so Today and Cleaning read the same. In Meals, days already gone are quieter. Up for grabs tiles fill
  the row, and the list names in Lists fade at the edge when there are more to the right.
- **Settings, in the order you need them:** you first (your face, language, light or dark), then this device, then the
  home (its look, meals, calendars, the week, OpenTodo), then about. The week's setting says itself in one line.
- **A chore says how it goes.** Its sheet shows the turns as faces, whose turn first, and who did it the last three
  times, never as a count.
- **Cleaning starts from the rooms**, as tiles with their picture, who looks after them and what they need; today's and
  the coming days' chores follow.
- **An OpenTodo account without a password can connect the home.** One that signs in with single sign-on gives a token
  with admin access instead, at setup and wherever the password is asked for. It is used once and deleted at the end
  ([how](https://github.com/OpenTodoApp/OpenTodoFamily/blob/main/docs/install.md#an-account-without-a-password)).
- **Family speaks German**, besides English and Italian: choose it in Settings, under you. Thanks to andreas-becker.
- **Stars for each person, if a home wants them.** Off until someone turns them on in Settings. Then each chore is worth 1
  to 10 stars, and whoever does it gets them: Today says yours of the week, and opens everyone's, this week, this month
  and in all, in the home's order, never as a ranking. Also on the kitchen tablet and in the apps. Stars buy nothing in
  the app ([how](https://github.com/OpenTodoApp/OpenTodoFamily/blob/main/docs/using.md#today)). Proposed by tioan (#18).
- **On Unraid, Runtipi and Home Assistant, beside OpenTodo.** Family is in the same Runtipi store and add-on repository,
  and in the Unraid templates that Community Applications reads
  ([how](https://github.com/OpenTodoApp/OpenTodoFamily/blob/main/docs/platforms.md)).

## 0.6.0 - 2026-12-17

Nothing to do when you update: keep the `compose.yaml` you have. The new one is for new homes.

- **Installed in one step.** The `compose.yaml` of this release needs nothing set: `docker compose up -d`, then open
  Family from home and choose **Create the home**. Your name, email and password make the account in Family and in
  OpenTodo, and the home's workspace, with no code to look up. Family hands OpenTodo its first setup token in a folder
  the two share, and removes it once the home has its owner.
- From the home network the setup asks for no code. From outside, or through a proxy, it still does.
- **Use OpenTodo too**, in Settings, opens the OpenTodo of the home, with the same account.
- **Scan the code from OpenTodo** on the setup's address step, where the browser can read one with the camera. OpenTodo
  shows the code from its version after 1.23, in Settings, Security, Connect an app.
- Templates that start OpenTodo beside Family, for CasaOS, ZimaOS, Runtipi, Synology and Dokploy, in
  `deploy/with-opentodo/`.

## 0.5.0 - 2026-12-16

Nothing to do when you update.

- Headings, rows, empty places and buttons look and behave the same on every screen: an action beside a heading,
  such as Add, has one size everywhere, and a place with nothing in it always says so the same way.
- **From midday, a chore nobody took is offered to one person.** It goes to whoever did fewest chores in the last two
  weeks, and only they see it, first in "Who can?", with "Can you take it?": "I'll take it" or "Not today". Nobody else
  sees it, nobody sees a number, and the kitchen tablet shows nothing of it. A chore given back with "I can't today" is
  never offered back to whoever gave it.
- **A room can go a week each.** In the room's sheet, with two people or more, "A week each" gives all of it to one person
  each week, from noticing to doing, and it changes hands on Monday by itself, also with nobody's app open. Whoever has
  it is told once in Today. Handing it over by hand goes on from whoever took it.
- **The week, at a glance.** On Sunday evening and Monday, a card at the top of Today on each phone shows how the week
  was shared, as two shapes in the colours of the home's people: what was done, and what was thought of (chores, things
  to buy and meals that someone added). No numbers, no names written, one sentence about the home, never about a person.
  "I'll take something" offers to look after the room that weighed most, and whoever has it answers; "Thank you" is
  said once in the other person's Today. It is never on the shared screen, and it can be turned off in Settings. It needs
  an OpenTodo that says who added a task; with an older one it does not show.
- The offer of a free chore now counts the last two weeks also in a home on a server, not only the last days.
- The app loads less at first: no list of what each screen needs ahead, as a home keeps every file on the device.

## 0.4.0 - 2026-12-15

- **The kitchen tablet is for everyone, also those who do not read well yet.** Each person has a large column with their
  face, and each chore a picture and a row that is ticked with one touch. Someone who is done steps aside to a row of
  faces, requests wait under the columns, and the line of the day folds into one line above them.
- **A face on the tablet starts One at a time** for that person, and comes back to everyone by itself at the end.
- **Each chore has a picture,** guessed from its title in English or Italian, or from its room. Choose another in the
  chore's form, under More.
- **Home → On the kitchen tablet** chooses the order of people there. Without one, those without an account come first.
- On the shopping list, what you picked up is **In the cart**, no longer "Taken" as if it were a chore.
- A birthday says, under its field, that it wants the day someone was born, and that Family counts down to the next one.

Nothing to do when you update.

## 0.3.0 - 2026-12-15

- **Chores can be ticked without a network.** The tick is kept on the device, also when the app is closed, and counts from
  the moment you made it.
- **A list shows what was ticked in the last two days.** The rest is behind Show all, and Use it again still takes all of it.
- **An icon opens the page it was saved from,** such as Meals or one list, and a device can have more than one.
- What was ticked without a network is still sent after an update of the app.
- **Easier to install:** the address no longer has to be set before the start, the setup code can be chosen with
  `OTF_SETUP_CODE`, and a folder that cannot be written is explained.
- **Templates** for Unraid, Home Assistant, CasaOS and ZimaOS, Umbrel, TrueNAS, Runtipi, Synology, Portainer and nine more
  platforms: [how to use them](https://github.com/OpenTodoApp/OpenTodoFamily/blob/main/docs/platforms.md).
- **Calendars** work with OpenTodo 1.21.1. When reading them is off there, Settings says who can turn it on, and where.
- **A link for helpers:** someone of the home without an account, such as a grandmother or a babysitter, opens Today and the
  lists with it for a day, a week or a month, and can take, tick and add things there. [More](https://github.com/OpenTodoApp/OpenTodoFamily/blob/main/docs/using.md#someone-who-helps-now-and-then).
- The turn goes on also when a new chore is finished in OpenTodo the moment it was added.

Nothing to do when you update. Calendars need OpenTodo 1.21.1 or later, with calendar feeds turned on there.

## 0.2.0 - 2026-12-14

- **Today starts with the chores.** The day is one line on a phone and opens with a tap; on a tablet or a computer it is
  beside them. The next days of rooms are in Cleaning only.
- **One at a time:** your chores one by one, with nothing else on the screen.
- **The next days:** a week of dates, appointments, meals and chores, from the calendar at the top of Today.
- **The tablet at rest:** untouched for three minutes, it shows the time, what is next, dinner and who has what. It stays on
  from 6 to 22; Settings can turn that off.
- **Photos of people,** cut to a circle on your device, and 48 drawings instead of 24.
- **Your home's own look:** ten colours, and a picture behind the titles and on the tablet at rest.
- **Use a list again:** the suitcase for the next trip, with one tap.
- A tick can be seen before its chore goes, and a finished day shows who did something, without a count.
- **Who takes, who picks up:** tap an appointment and choose. Each is a chore of that day, and moves with the appointment.
- **One way to change who looks after a room.** Handing yours to someone asks them first.
- A new chore shows how often it comes back, without opening More.
- **Meals by the week**, Monday to Sunday: short on a phone, a table on a larger screen, and up to four weeks ahead.
- **Move, copy or clear a whole day**, and copy or clear a week, each with one Undo.
- **The weeks before**, back to a year ago. A good one can be planned again with one tap.
- Recipes have a view of their own in Meals.
- **Cleaning has its own place**, before Meals: what is due, what comes next, and the rooms. It is in Today as well.
- **A cleaning plan in three steps:** which rooms, what and how often, who. The first days are spread, and there can be a
  cleaning day.
- **Rooms say how they are,** and when each thing was last done. Several people who look after a room take turns, and its
  chores follow when someone else takes over.
- Today says which room a chore belongs to.
- **[Guides](docs/README.md)** for using the app, running the server, Coolify, and what to do when something does not work.
- **Dates to look forward to:** birthdays, trips and school plays, with the days that are left. The nearest are in Today,
  all of them in Home.
- **A birthday** says how old someone will be, leads to a list for the present that they do not see, and is told a week
  before to phones with notifications on, except theirs.

Nothing to do when you update. Calendars, and with them who takes and who picks up, need an OpenTodo after 1.20.0.

## 0.1.0 - 2026-12-14

The first release, and early work: it is tested against a real OpenTodo, and has not lived in a real home yet.

- **Today:** what is yours and what anyone could take, on your phone and on a screen for the whole home.
- **Chores** that repeat, go round in turns, and find someone else while you are away.
- **Shopping** sorted by aisle, also without a network, and lists that everyone or only some can see.
- **Meals** for the days ahead, with who cooks, and recipes whose ingredients go on the shopping list.
- **Home:** people with and without an account, who looks after what, and roles if you want any.
- **Notifications**, off until you turn them on, with no details on a locked screen.
- **Calendars** in Today, with an OpenTodo after 1.20.0. Older ones cannot share calendars yet.
- English and Italian, light and dark.

It needs OpenTodo 1.18 or later. The image is for amd64 and arm64.
