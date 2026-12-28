# Design

## Where the data lives

- The list is in the person's OpenTodo account, readable and changed there. Family keeps the last answer beside the
  person's sign-in (`people.apps`), which goes when they sign out everywhere or get a new token.
- `GET /api/apps` answers from what is kept for ten minutes, then asks OpenTodo and waits at most three seconds. A silent
  OpenTodo is not asked again before another ten minutes, so opening the app stays quick.
- The hourly round says the address again for everyone for whom a day has passed, also when they do not open the app.

## Who sees it

- A person's own device only. The shared screen gets an empty list without asking OpenTodo; a helper's link is refused, as
  on every route that is not for helpers.

## Links

- An address becomes a link only when it is http or https, without credentials, a query or a fragment: the same rules as
  OpenTodo's list. The server never opens one. The browser opens them in the same tab, without a referrer.
- When the list does not say where OpenTodo is, its icon leads where a phone finds it as far as this server knows, and is
  not there when only the server knows the address.

## Screens

- Computer: icons of 24 px, 48 px high, one over the other at the foot of the rail. The places stay in the middle.
- Phone (390 px): rows on one card in Settings, under the person. The app on a phone draws its own bar and shows the same rows.
- Tablet of the home: nothing.

No new dependency.
