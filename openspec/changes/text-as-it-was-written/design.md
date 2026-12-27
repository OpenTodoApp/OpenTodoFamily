# Design

**OpenTodo's parser, shorter.** `ui/markdown.ts` is a copy of OpenTodo's `web/src/lib/markdown.ts` (713deb680, AGPL-3.0)
without tables, mentions, links into the app and attachments. No dependency: `react-markdown` alone is about 37 KB
compressed, and the whole app is 249. What the copy does not know stays readable as text.

**Data, then elements.** The parser returns plain data and `ui/MarkdownView.tsx` makes elements in Family's classes. There
is no HTML string anywhere, so HTML in a text is text. Only http(s) and mailto addresses are links, with OpenTodo's `rel`.
No element loads an address.

**Words without marks are apart.** `household/plain.ts` is a few replacements, so that Today, which is in the first load,
does not bring the parser with it.

**The data stays where it is.** Descriptions of tasks and recipe notes in OpenTodo, read and written as before.

**On screen.** Nothing to press is added: the main action of each sheet and page stays. The text takes the size and colour
it had, at 390 px and on the tablet. Lines of a list stay left aligned where the text around them is centred (one thing at
a time).

**Size.** First load is 128.6 KB, all JavaScript 251.1 KB. Both limits stay.
