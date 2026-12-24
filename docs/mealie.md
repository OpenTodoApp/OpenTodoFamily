# Mealie

A home that keeps its recipes and meal plan in [Mealie](https://mealie.io) can use it with Family. Nothing of it is on
until someone sets it up, and Family asks no Mealie before that.

## Connect

1. In Mealie, make a user for Family, in the household whose recipes you want. A key can do everything its user can,
   so a user of its own keeps the rest of your Mealie apart.
2. As that user: profile → **API Tokens**, make a token and copy it.
3. In Family: **Settings → The home → Mealie → Connect Mealie**, with Mealie's address (such as `https://mealie.example.com`, or
   `http://192.168.1.20:9925` in the home network) and the token.

Only someone whose role may change the home's people sees this, and never on the shared screen. Family's server talks to
Mealie, not the phone: the token is kept encrypted with `secret.key`, is never sent back to a browser, and goes only to
that address. On the internet the address must begin with https.

## Three things, each on its own

- **Import recipes** copies Mealie's recipes into Meals, as notes in OpenTodo with "Ingredients" and "Method". The last
  line of each is a link to the recipe in Mealie: that is how the next import knows it, so it adds only what is new. A
  recipe whose name the home has already is left out. One Undo takes back a whole import. A recipe changed in Family
  changes only Family's copy; one deleted here comes back with the next import, so delete it in Mealie too.
- **Meal plan from Mealie** makes the breakfasts, lunches and dinners planned in Mealie the home's meals, from today to
  four weeks ahead, also on the kitchen tablet. Family reads the plan every 15 minutes and when someone opens it. Such a
  meal is changed in Mealie: Family shows it and does not offer to change it, and the actions on a day or a week leave
  it alone. Mealie's dish takes the place of one planned here for the same meal. Snacks, sides and a second dish for
  one meal are left out, and Settings says how many. Turned off, the meals stay as ordinary ones.
- **Ingredients go to** one of Mealie's shopping lists instead of Family's Shopping. What is on that list and not
  ticked is not added again. This is the one thing Family writes to Mealie, and the list then lives in Mealie, not in
  OpenTodo. Undo deletes exactly what was added.

## Disconnect

**Settings → The home → Mealie → Disconnect** forgets the address and the token. Recipes and meals that came from Mealie stay in
OpenTodo as the home's own.
