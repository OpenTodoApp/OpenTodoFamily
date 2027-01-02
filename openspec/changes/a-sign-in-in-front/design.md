# Design

**How it is known.** By what the server never does, not by the name of a proxy. It sends no call and no page of the app elsewhere,
answers the app's page with no 401 or 403, and gives a 401 of its own a code. So a redirect, or a 401 without a code, is from
something in front of it. Calls ask for JSON, so that a proxy that knows the difference answers 401 and not its page.

**The page.** The service worker answers only `/`, the one address of the app, and hands a redirect, 401 or 403 to the browser.
Other addresses are left to the browser: the way back from a sign-in is often on the app's own host (`/oauth2/callback`), sets a
cookie there, and may take longer than the three seconds the app waits for a network.

**A call.** It counts as not delivered, like one without a network, so a ticked chore is kept and sent after the sign-in. The page
then opens again, as it does for a part that a new version replaced, with the same limit of once a minute.

**A call answered with 403 and a page** stays a refusal: a firewall in front of the server may block one change that way, and
the change would wait for ever.

Nothing is stored in OpenTodo. No dependency, and no new screen.
