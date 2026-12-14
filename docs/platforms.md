# Install on a home server or a hosting platform

Each section needs two things: an OpenTodo, version 1.18 or later, which most of these platforms have in their own store, and
the file from [`deploy/`](../deploy). Versions before 0.3 do not work with these files.

**The setup code.** The app asks for it once, when you connect your home. Where a platform does not make one, choose your
own, of 12 characters or more, in `OTF_SETUP_CODE`. Leave it empty and a new one is in the log at each start.

**The address.** Open the app at the address you will keep, best with `https`, and connect the home there. From then on it
answers only there. To move later, set `OTF_PUBLIC_URL` to the new address.

**Where OpenTodo is.** The app asks for its address as *this server* reaches it. `localhost` does not work: use the address of
the machine, such as `http://192.168.1.10:8080`.

Not in the list, or something is wrong? [Tell us](https://github.com/OpenTodoApp/OpenTodoFamily/issues). Each of these
starts in our tests as far as that can be done without the platform; [the table](../deploy/README.md) says which were tried
on a real one.

## Unraid

1. In the terminal of Unraid:
   `wget -P /boot/config/plugins/dockerMan/templates-user https://raw.githubusercontent.com/OpenTodoApp/OpenTodoFamily/main/deploy/unraid/opentodofamily.xml`
2. **Docker → Add Container**, and choose **opentodofamily** under Template.
3. Set a **Setup code**, then **Apply**. Open the Web UI.

## Home Assistant

It runs as an add-on, on Home Assistant OS or Supervised, and has a page of its own, not one in the sidebar.

1. Copy the folder `deploy/homeassistant/opentodofamily` to `/addons` of your Home Assistant, for example with the Samba add-on.
2. **Settings → Add-ons → Add-on store**, the menu, **Check for updates**. It is under *Local add-ons*: install it. It is built
   on your machine, which takes a minute.
3. Under **Configuration** set a **Setup code**, start it, and choose **Open Web UI**.

Home Assistant's own backups include it.

## CasaOS and ZimaOS

1. Copy [`casaos/docker-compose.yml`](../deploy/casaos/docker-compose.yml).
2. **App Store → Custom Install → Import**, and paste it. Write `opentodofamily` where it says `$AppID`.
3. Set `OTF_SETUP_CODE`, install, and open it on port 8419.

## Umbrel

It is not in Umbrel's store yet. Until then it needs a community store: a repository with an `umbrel-app-store.yml` and the
folder `deploy/umbrel`. The password that Umbrel shows for the app is the setup code.

## TrueNAS

It is not in the catalogue yet. Use **Apps → Discover → Custom App → Install via YAML** with
[`synology/docker-compose.yml`](../deploy/synology/docker-compose.yml). Put a dataset in the place of `./data`, and
`user: "568:568"`, which is the user *apps*, with write access to it.

## Runtipi

It is not in the store yet. In an app store of your own, the folder `deploy/runtipi` goes to `apps/opentodofamily`. Runtipi makes
the setup code: it is in the settings of the app.

## Synology

1. In File Station make the folder `docker/opentodofamily`, and `data` in it.
2. **Container Manager → Project → Create**: that path, and the content of
   [`synology/docker-compose.yml`](../deploy/synology/docker-compose.yml).
3. Set `OTF_SETUP_CODE`. `user` must be the account that owns the folder: `id` over SSH shows its numbers.
4. Open port 8419 of your NAS.

## Portainer

**Settings → App Templates**, and as the URL
`https://raw.githubusercontent.com/OpenTodoApp/OpenTodoFamily/main/deploy/portainer/portainer-template.json`. The app is then under
**Templates → Application**. That replaces the list you had: to keep it, use **Stacks** with the
[Compose file for Synology](../deploy/synology/docker-compose.yml), without `user` and with a volume in the place of `./data`.

## Cosmos

**ServApps → Import Compose file** with [`cosmos/cosmos-compose.json`](../deploy/cosmos/cosmos-compose.json). It makes the setup code,
and shows it after the installation.

## Podman

Copy both files of [`deploy/podman`](../deploy/podman) to `/etc/containers/systemd/`, or `~/.config/containers/systemd/` without root.
Set `OTF_SETUP_CODE` in the first one. Then `systemctl daemon-reload` and `systemctl start opentodofamily`, with `--user` without
root.

## Dokploy

**Create Service → Compose**, and paste [`dokploy/docker-compose.yml`](../deploy/dokploy/docker-compose.yml). Under **Environment** set
`OTF_SETUP_CODE`. Under **Domains** add one for port 8080, with https, and open that.

## Easypanel

**Service → App**: the image `ghcr.io/opentodoapp/opentodofamily:latest`, a volume on `/data`, a domain for port 8080, and
`OTF_SETUP_CODE` under Environment. [`deploy/easypanel`](../deploy/easypanel) is for their list of templates.

## CapRover

**Apps → One-Click Apps → Template**, and paste [`caprover/opentodofamily.yml`](../deploy/caprover/opentodofamily.yml). Turn on HTTPS for the
app before you connect your home. The setup code is shown at the end.

## Kubernetes

```sh
git clone https://github.com/OpenTodoApp/OpenTodoFamily
helm install home OpenTodoFamily/deploy/helm/opentodofamily --set env.TZ=Europe/Rome
```

It prints how to read the setup code. The address comes from `ingress.host`.

## Railway

**New → Docker Image**: `ghcr.io/opentodoapp/opentodofamily:latest`, a volume on `/data`, a domain for port 8080, and the variables of
[`railway/template.json`](../deploy/railway/template.json).

## Render

**New → Blueprint** with a repository of your own that has [`render/render.yaml`](../deploy/render/render.yaml) at its top. A disk needs a paid
instance. Render makes the setup code: it is under Environment.

## Fly.io

```sh
curl -LO https://raw.githubusercontent.com/OpenTodoApp/OpenTodoFamily/main/deploy/fly/fly.toml
fly launch --copy-config --no-deploy
fly secrets set OTF_SETUP_CODE=choose-a-long-code
fly deploy --ha=false
```

## Coolify

It has [a guide of its own](coolify.md).
