# Design

- Days and weeks are the `days` of a repeat, as in the cleaning plan, so **Count from the day it is done** works for them.
- Months go to OpenTodo in its own words, "every 3 months", as "every month" does. They follow the calendar: a month has no fixed
  number of days to count from.
- The names of the units come from the browser (`Intl.NumberFormat`), with the right plural in each language, so nothing is added
  to the words of the app for them.
- The demo counts months from the date itself, so the 31st of January is the 30th of April three months later.
