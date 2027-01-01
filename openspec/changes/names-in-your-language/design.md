# Design

- **Names.** The server already has the names it gives in each language (`internal/household/prepare.go`). A section that
  still has one of them, in any language, is sent with `ready`, such as `lunch` or `dairy`. The app replaces the name in
  one place, where every screen takes the household. Two sections with the same name are never shown: then the second keeps
  its own. In OpenTodo the sections stay as they are, readable there.
- **Language.** What was chosen on the device wins. Without it, the app takes the person's from the server, and only then the
  browser's. It is a column of `people`, deleted with their last sign-in. A shared screen and a helper's phone do not
  write it; the screen's language stays on the screen.
- No dependency, and no new screen.
