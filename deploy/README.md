# Templates for platforms

How to use them: [docs/platforms.md](../docs/platforms.md).

`deploy.json` has the facts, and `node scripts/deploy.mjs` writes the files from it and from the version in `web/package.json`. CI
fails when one was changed by hand. Written by hand are the options of TrueNAS (`questions.yaml`, `templates/`), the Helm
chart's `values.yaml` and `templates/`, and the add-on's `run.sh` and `apparmor.txt`; CI checks that the server knows their
variables.

After a release, `node scripts/deploy.mjs --digest sha256:…` notes the digest of the image, which Umbrel asks for.

It is in three stores of ours, beside OpenTodo. After a release:

| Store | What to do |
| --- | --- |
| [Unraid](https://github.com/OpenTodoApp/opentodo-unraid) | Nothing, unless the template changed: copy `unraid/opentodofamily.xml` to `templates/` |
| [Runtipi](https://github.com/OpenTodoApp/opentodo-runtipi) | Merge the pull request that Renovate opens there |
| [Home Assistant](https://github.com/OpenTodoApp/opentodo-homeassistant-addons) | Copy `homeassistant/opentodofamily` there |

**Sending the app to a store or a catalogue needs the owner's yes, each time.**

| Platform | Started in CI as the platform would | Tried on a real one |
| --- | --- | --- |
| Unraid | yes | no |
| Home Assistant | the add-on's image, without AppArmor | no |
| CasaOS, ZimaOS | yes | no |
| Umbrel | without its proxy | no |
| Runtipi | yes | no |
| Synology | yes | no |
| Dokploy | yes | no |
| CasaOS, Runtipi, Synology, Dokploy with OpenTodo (`with-opentodo/`) | both start, Family hands OpenTodo its setup token | no |
| Railway | as root, on a volume of root | no |
| Helm | linted and rendered | no |
| TrueNAS, Portainer, Cosmos, Podman, Easypanel, CapRover, Render, Fly.io | read only | no |
