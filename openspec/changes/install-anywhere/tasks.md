# Tasks

## 1. Server

- [x] 1.1 The address is learned (D1). Verify: a live test connects without one, other origins are refused before and after a restart.
- [x] 1.2 A chosen code (D2). Verify: the same test, and one for a code that is too short.
- [x] 1.3 A folder that is not ours (D3). Verify: a test reads the explanation.

## 2. Templates

- [x] 2.1 `deploy/deploy.json`, `scripts/deploy.mjs` and the check in CI. Verify: a file changed by hand fails.
- [x] 2.2 Unraid, Home Assistant, CasaOS and ZimaOS.
- [x] 2.3 Umbrel, TrueNAS, Runtipi, Synology, Portainer.
- [x] 2.4 Cosmos, Podman, Dokploy, Easypanel, CapRover, Helm, Railway, Render, Fly.io.
- [x] 2.5 Each starts with what the template says, as far as that can be done without the platform.

## 3. Our own stores

- [x] 3.1 Unraid: the template is in `OpenTodoApp/opentodo-unraid`, which Community Applications already reads.
- [x] 3.2 Runtipi: the app is in `OpenTodoApp/opentodo-runtipi`, and that store's tests pass.
- [x] 3.3 Home Assistant: the add-on is in `OpenTodoApp/opentodo-homeassistant-addons`.
- [ ] 3.4 The Home Assistant add-on follows the releases by itself. Until then its folder is copied after each release.

## 4. People

- [ ] 4.1 Somebody installs it on each platform following only its page.
