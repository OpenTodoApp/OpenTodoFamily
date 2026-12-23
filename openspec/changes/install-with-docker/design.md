# Design

## The image is built once, then named

The workflow pushes the version's own name, such as `0.1.0`, starts that very image on both processors, and only then points
`0.1`, `stable` and `latest` at the same digest. `stable` is the name OpenTodo uses for its last release, whose own
`latest` follows main; here the two are the same. A release that does not start is never what `latest` means.

Both architectures come from one machine: the web app and the Go server are cross-compiled, and the last stage only copies.
Emulation is used just to start the arm64 one.

## A tag releases

Someone who may push tags releases. The workflow refuses a tag that is not on `main`, that differs from the version in
`web/package.json`, or that `CHANGELOG.md` says nothing about. It runs the whole of CI again, by calling it.

Not chosen: releasing on every merge. Homes would be told to update daily.

## The Compose file follows `latest`

`docker compose pull` then updates. A pinned version would need an edit of the file at each release, which nobody at home
does. Whoever wants to choose writes `OPENTODOFAMILY_VERSION=0.1.0` in `.env`. OpenTodo follows its own `stable`, which it
recommends.

Both ports can be changed in `.env`: 8080 is often taken.
