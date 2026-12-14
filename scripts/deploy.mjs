#!/usr/bin/env node
// Writes the templates in deploy/ from deploy/deploy.json and the version in web/package.json.
//   node scripts/deploy.mjs            writes them
//   node scripts/deploy.mjs --check    fails when one differs (CI)
//   node scripts/deploy.mjs --digest sha256:…   notes the digest of the released image first, which Umbrel asks for
// The files under deploy/ that are not listed here are written by hand; the check looks at their variables and image.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const root = join(import.meta.dirname, '..')
const facts = join(root, 'deploy/deploy.json')
const d = JSON.parse(readFileSync(facts, 'utf8'))
const { version } = JSON.parse(readFileSync(join(root, 'web/package.json'), 'utf8'))
const [option, value] = process.argv.slice(2)
if (option === '--digest') {
  if (!/^sha256:[0-9a-f]{64}$/.test(value ?? '')) throw new Error('a digest looks like sha256:…')
  d.digest = { version, sha256: value.slice(7) }
  writeFileSync(facts, `${JSON.stringify(d, null, 2)}\n`)
}

const { id, image, port, hostPort, variables: v, repository: repo } = d
const guide = (section) => `${repo}/blob/main/docs/platforms.md#${section}`
/** A release, for stores that offer updates themselves. */
const fixed = `${image}:${version}`
/** Moves with each release, for platforms that look for a newer image. */
const moving = `${image}:latest`
const json = (o) => `${JSON.stringify(o, null, 2)}\n`
const q = JSON.stringify // a JSON string is a YAML and TOML string too
const names = Object.keys(v)
const note = '# Written by scripts/deploy.mjs.\n'
const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const default_ = (n) => (n === 'TZ' ? 'UTC' : '')
const health = `["CMD", "/${id}", "healthcheck"]`
const hard = `    read_only: true
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
`
const healthcheck = `    healthcheck:
      test: ${health}
      interval: 30s
      timeout: 5s
      start_period: 10s
      retries: 3
`
/** A first container that gives a folder of the host to the app's user: the image has no root and no shell. */
const giveFolder = (source) => `  ${id}-init:
    image: busybox:1.37.0
    user: "0:0"
    command: ["chown", "-R", "${d.user}", "/data"]
    network_mode: none
    restart: "no"
    volumes:
      - ${source}:/data
`
const after = `    depends_on:
      ${id}-init:
        condition: service_completed_successfully
`

const files = {
  'unraid/opentodofamily.xml': `<?xml version="1.0"?>
<Container version="2">
  <Name>${d.name}</Name>
  <Repository>${moving}</Repository>
  <Registry>${repo}/pkgs/container/${id}</Registry>
  <Network>bridge</Network>
  <Privileged>false</Privileged>
  <Support>${repo}/issues</Support>
  <Project>${repo}</Project>
  <Overview>${xml(`${d.description} ${d.first}`)}</Overview>
  <Category>Productivity: Tools:</Category>
  <WebUI>http://[IP]:[PORT:${port}]/</WebUI>
  <Icon>${d.icon}</Icon>
  <ExtraParams>--user 99:100 --read-only --cap-drop ALL --security-opt no-new-privileges</ExtraParams>
  <Requires>OpenTodo 1.18 or later, for example from Community Applications. Leave Use Tailscale off: the image has no shell.</Requires>
  <Config Name="Web UI port" Target="${port}" Default="${hostPort}" Mode="tcp" Description="The port people open." Type="Port" Display="always" Required="true" Mask="false">${hostPort}</Config>
  <Config Name="Data" Target="/data" Default="/mnt/user/appdata/${id}" Mode="rw" Description="The sign-ins and the key that protects them. The home itself is in OpenTodo." Type="Path" Display="always" Required="true" Mask="false">/mnt/user/appdata/${id}</Config>
${names
  .filter((n) => n !== 'TZ') // Unraid gives its own to every container
  .map((n) => `  <Config Name="${v[n].label}" Target="${n}" Default="" Mode="" Description="${xml(v[n].text)}" Type="Variable" Display="always" Required="false" Mask="${n === 'OTF_SETUP_CODE'}"/>`)
  .join('\n')}
</Container>
`,

  'casaos/docker-compose.yml': `${note}name: ${id}
services:
${giveFolder('/DATA/AppData/$AppID/data')}  ${id}:
    image: ${fixed}
    container_name: ${id}
${after}    restart: unless-stopped
    network_mode: bridge
    ports:
      - target: ${port}
        published: "${hostPort}"
        protocol: tcp
    environment:
${names.map((n) => `      ${n}: ${n === 'TZ' ? '$TZ' : '""'}`).join('\n')}
    volumes:
      - type: bind
        source: /DATA/AppData/$AppID/data
        target: /data
${hard}${healthcheck}    deploy:
      resources:
        reservations:
          memory: 32M
    x-casaos:
      envs:
${names.map((n) => `        - container: ${n}\n          description:\n            en_US: ${q(v[n].text)}`).join('\n')}
      ports:
        - container: "${port}"
          description:
            en_US: Web UI port
      volumes:
        - container: /data
          description:
            en_US: The sign-ins and the key that protects them. The home itself is in OpenTodo.
x-casaos:
  id: app.open-todo.${id}
  main: ${id}
  index: /
  port_map: "${hostPort}"
  scheme: http
  icon: ${d.icon}
  title:
    en_US: ${d.name}
  tagline:
    en_US: ${q(d.tagline)}
  description:
    en_US: ${q(d.description)}
  tips:
    before_install:
      en_US: ${q(`You need an OpenTodo, version 1.18 or later. Set OTF_SETUP_CODE to a code of your own before installing, or find one in the log. ${d.first}`)}
  author: OpenTodo
  developer: OpenTodo
  category: Productivity
  architectures:
    - amd64
    - arm64
  version: "${version}"
  website: ${repo}
  repo: ${repo}
  support: ${repo}/issues
  docs: ${guide('casaos-and-zimaos')}
`,

  'umbrel/docker-compose.yml': `${note}version: "3.7"

services:
  app_proxy:
    environment:
      APP_HOST: ${id}_web_1
      APP_PORT: ${port}
      # Everyone at home has an account of their own here, and phones cannot pass the Umbrel login.
      PROXY_AUTH_ADD: "false"

  web:
    image: ${fixed}${d.digest.version === version ? `@sha256:${d.digest.sha256}` : ''}
    # Umbrel's folders belong to this user.
    user: "1000:1000"
    restart: on-failure
    stop_grace_period: 1m
    environment:
      # Umbrel shows it as the app's password.
      OTF_SETUP_CODE: \${APP_PASSWORD}
      TZ: \${TZ:-UTC}
    volumes:
      - \${APP_DATA_DIR}/data:/data
${hard}`,
  'umbrel/umbrel-app.yml': `${note}manifestVersion: 1
id: ${id}
category: files
name: ${d.name}
version: "${version}"
tagline: ${q(d.tagline)}
description: ${q(`${d.description}\n\n\nThe password that Umbrel shows is the setup code: the app asks for it once, when you connect your home.`)}
releaseNotes: ""
developer: OpenTodo
website: ${repo}
dependencies: []
repo: ${repo}
support: ${repo}/issues
port: ${hostPort}
gallery: []
path: ""
defaultUsername: ""
deterministicPassword: true
submitter: OpenTodo
submission: ""
`,

  'runtipi/docker-compose.yml': `${note}services:
${giveFolder('${APP_DATA_DIR}/data')}  ${id}:
    image: ${fixed}
    restart: unless-stopped
${after}    environment:
${names.map((n) => `      ${n}: \${${n}:-${default_(n)}}`).join('\n')}
    volumes:
      - \${APP_DATA_DIR}/data:/data
${hard}${healthcheck}    x-runtipi:
      is_main: true
      internal_port: ${port}
x-runtipi:
  schema_version: 2
`,
  'runtipi/config.json': json({
    name: d.name,
    id,
    available: true,
    exposable: true,
    dynamic_config: true,
    port: hostPort,
    tipi_version: 1,
    version,
    categories: ['utilities'],
    short_desc: d.tagline,
    description: `${d.description} ${d.first}`,
    author: 'OpenTodo',
    source: repo,
    website: repo,
    form_fields: [
      {
        type: 'random',
        label: v.OTF_SETUP_CODE.label,
        hint: 'The app asks for it when you connect your home.',
        min: 16,
        env_variable: 'OTF_SETUP_CODE',
      },
      { type: 'url', label: v.OTF_PUBLIC_URL.label, hint: v.OTF_PUBLIC_URL.text, required: false, env_variable: 'OTF_PUBLIC_URL' },
    ],
    supported_architectures: ['arm64', 'amd64'],
    min_tipi_version: '4.7.0',
  }),

  'synology/docker-compose.yml': `${note}# Synology DSM 7.2 or later, Container Manager: Project, path /volume1/docker/${id}.
# Before you build, create the folder data in that path. user is the uid:gid of the DSM account it belongs to: 1026:100 is
# the first account that DSM makes. ${guide('synology')}
services:
  ${id}:
    image: ${moving}
    container_name: ${id}
    pull_policy: always
    user: "1026:100"
    restart: unless-stopped
    ports:
      - "${hostPort}:${port}"
    environment:
${names.map((n) => `      # ${v[n].text}\n      ${n}: "${default_(n)}"`).join('\n')}
    volumes:
      - ./data:/data
${hard}${healthcheck}`,

  'portainer/portainer-template.json': json({
    version: '3',
    templates: [
      {
        type: 1,
        title: d.name,
        name: id,
        description: d.summary,
        categories: ['Productivity'],
        platform: 'linux',
        logo: d.icon,
        image: moving,
        restart_policy: 'unless-stopped',
        ports: [`${hostPort}:${port}/tcp`],
        volumes: [{ container: '/data' }],
        env: names.map((n) => ({ name: n, label: v[n].label, description: v[n].text, default: default_(n) })),
        note: `${d.first} <a href="${guide('portainer')}" target="_blank">Guide</a>`,
      },
    ],
  }),

  'cosmos/cosmos-compose.json': json({
    'cosmos-installer': {
      'post-install': [
        {
          type: 'warning',
          name: 'setupCode',
          label: `Open {RootProtocol}://{Hostnames.{StaticServiceName}.{StaticServiceName}.host} and connect your home. It asks for this setup code: {Passwords.0}`,
        },
      ],
    },
    minVersion: '0.22.23',
    services: {
      '{ServiceName}': {
        image: moving,
        container_name: '{ServiceName}',
        restart: 'unless-stopped',
        environment: ['OTF_SETUP_CODE={Passwords.0}', 'OTF_PUBLIC_URL=', 'TZ=UTC'],
        labels: {
          'cosmos-force-network-secured': 'true',
          'cosmos-auto-update': 'true',
          'cosmos-persistent-env': names.join(', '),
          'cosmos-icon': d.icon,
        },
        volumes: [{ source: '{ServiceName}-data', target: '/data', type: 'volume' }],
        routes: [
          {
            name: '{ServiceName}',
            description: 'Expose {ServiceName} to the web',
            useHost: true,
            target: `http://{ServiceName}:${port}`,
            mode: 'SERVAPP',
            Timeout: 14400000,
            ThrottlePerMinute: 12000,
            BlockCommonBots: true,
            SmartShield: { Enabled: true },
          },
        ],
      },
    },
  }),

  'podman/opentodofamily.container': `${note}# A Podman Quadlet (Podman 4.6 or later). ${guide('podman')}

[Unit]
Description=${d.name}
Wants=network-online.target
After=network-online.target

[Container]
ContainerName=${id}
Image=${moving}
AutoUpdate=registry
PublishPort=${hostPort}:${port}
Volume=${id}.volume:/data
# The image has no shell: as an array it is run directly.
HealthCmd=["/${id}", "healthcheck"]
HealthInterval=30s
HealthTimeout=5s
HealthStartPeriod=10s
HealthRetries=3
ReadOnly=true
NoNewPrivileges=true
DropCapability=all
${names.map((n) => `# ${v[n].text}\nEnvironment=${n}=${default_(n)}`).join('\n')}

[Service]
Restart=always
TimeoutStartSec=900

[Install]
WantedBy=default.target
`,
  'podman/opentodofamily.volume': `[Volume]\nLabel=app=${id}\n`,

  'dokploy/docker-compose.yml': `${note}services:
  ${id}:
    image: ${fixed}
    restart: unless-stopped
    expose:
      - ${port}
    environment:
${names.map((n) => `      - ${n}=\${${n}:-${default_(n)}}`).join('\n')}
    volumes:
      - ${id}-data:/data
${hard}${healthcheck}
volumes:
  ${id}-data:
`,
  'dokploy/template.toml': `${note}[variables]
main_domain = "\${domain}"
setup_code = "\${password:24}"

[config]
mounts = []

[[config.domains]]
serviceName = "${id}"
port = ${port}
host = "\${main_domain}"

[config.env]
OTF_SETUP_CODE = "\${setup_code}"
OTF_PUBLIC_URL = ""
TZ = "UTC"
`,
  'dokploy/meta.json': json({
    id,
    name: d.name,
    version,
    description: d.summary,
    logo: 'opentodofamily.svg',
    links: { github: repo, website: repo, docs: guide('dokploy') },
    tags: ['productivity', 'self-hosted'],
  }),

  'easypanel/index.ts': `// Written by scripts/deploy.mjs.
import { Output, randomString, Services } from "~templates-utils";
import { Input } from "./meta";

export function generate(input: Input): Output {
  const services: Services = [];
  services.push({
    type: "app",
    data: {
      serviceName: input.appServiceName,
      env: [\`OTF_SETUP_CODE=\${randomString(24)}\`, "OTF_PUBLIC_URL=https://$(PRIMARY_DOMAIN)", "TZ=UTC"].join("\\n"),
      source: { type: "image", image: input.appServiceImage },
      domains: [{ host: "$(EASYPANEL_DOMAIN)", port: ${port} }],
      mounts: [{ type: "volume", name: "data", mountPath: "/data" }],
    },
  });
  return { services };
}
`,
  'easypanel/meta.yaml': `${note}name: ${d.name}
description: ${q(d.description)}
instructions: ${q(`The setup code is OTF_SETUP_CODE in the service's Environment tab. ${d.first} When the domain changes, change OTF_PUBLIC_URL too.`)}
changeLog: []
links:
  - label: Github
    url: ${repo}
contributors:
  - name: OpenTodo
    url: ${repo}
schema:
  type: object
  required:
    - appServiceName
    - appServiceImage
  properties:
    appServiceName:
      type: string
      title: App Service Name
      default: ${id}
    appServiceImage:
      type: string
      title: App Service Image
      default: ${fixed}
benefits: []
features: []
tags:
  - Productivity
`,

  'caprover/opentodofamily.yml': `${note}captainVersion: 4
services:
    $$cap_appname:
        image: ${image}:$$cap_version
        environment:
            OTF_SETUP_CODE: $$cap_setup_code
            OTF_PUBLIC_URL: $$cap_public_url
            TZ: $$cap_tz
        volumes:
            - $$cap_appname-data:/data
        caproverExtra:
            containerHttpPort: '${port}'
caproverOneClickApp:
    variables:
        - id: $$cap_version
          label: Version
          defaultValue: '${version}'
          description: ${q(`Releases are listed at ${repo}/releases`)}
          validRegex: /^[0-9]+\\.[0-9]+\\.[0-9]+$/
        - id: $$cap_setup_code
          label: Setup code
          defaultValue: $$cap_gen_random_hex(24)
          description: ${q(v.OTF_SETUP_CODE.text)}
          validRegex: /^(.{12,})?$/
        - id: $$cap_public_url
          label: Address
          description: ${q(v.OTF_PUBLIC_URL.text)}
          validRegex: /^(https?:\\/\\/\\S+)?$/
        - id: $$cap_tz
          label: Time zone
          defaultValue: UTC
          description: ${q(v.TZ.text)}
    instructions:
        start: ${q(d.description)}
        end: ${q(`Enable HTTPS for $$cap_appname first, then open https://$$cap_appname.$$cap_root_domain. The setup code is $$cap_setup_code. ${d.first}`)}
    displayName: ${d.name}
    isOfficial: false
    description: ${q(d.summary)}
    documentation: ${guide('caprover')}
`,

  'helm/opentodofamily/Chart.yaml': `${note}apiVersion: v2
name: ${id}
description: ${q(d.summary)}
type: application
version: ${version}
appVersion: "${version}"
kubeVersion: ">=1.23.0-0"
home: ${repo}
icon: ${d.icon}
sources:
  - ${repo}
annotations:
  artifacthub.io/license: AGPL-3.0-only
`,

  'railway/template.json': json({
    $comment: 'Railway has no template file to import: this is what is entered in its template composer.',
    name: d.name,
    description: d.summary,
    icon: d.icon,
    category: 'Other',
    service: {
      name: d.name,
      source: { image: moving },
      healthcheckPath: '/healthz',
      replicas: 1,
      networking: { http: true, targetPort: port },
      volume: { mountPath: '/data' },
      variables: [
        { name: 'OTF_SETUP_CODE', value: '${{secret(24)}}', description: v.OTF_SETUP_CODE.text },
        { name: 'OTF_PUBLIC_URL', value: '', description: v.OTF_PUBLIC_URL.text },
        { name: 'TZ', value: 'UTC', description: v.TZ.text },
        { name: 'PORT', value: `${port}`, description: 'Where the app listens. Do not change it.' },
        { name: 'RAILWAY_RUN_UID', value: '0', description: "Railway's volumes can only be written by root." },
      ],
    },
  }),

  'render/render.yaml': `${note}# One web service with a disk, which needs a paid instance type. ${guide('render')}
services:
  - type: web
    name: ${id}
    runtime: image
    image:
      url: ${moving}
    plan: 0.5c-512mb
    healthCheckPath: /healthz
    disk:
      name: ${id}-data
      mountPath: /data
      sizeGB: 1
    envVars:
      - key: PORT
        value: "${port}"
      # Shown under Environment.
      - key: OTF_SETUP_CODE
        generateValue: true
      - key: OTF_PUBLIC_URL
        fromService:
          name: ${id}
          type: web
          envVarKey: RENDER_EXTERNAL_URL
      - key: TZ
        value: UTC
`,

  'fly/fly.toml': `${note}# ${guide('flyio')}
kill_signal = "SIGTERM"
kill_timeout = "30s"

[build]
  image = "${moving}"

[env]
  TZ = "UTC"
  # The setup code is a secret: fly secrets set OTF_SETUP_CODE=...

[mounts]
  source = "${id}_data"
  destination = "/data"
  initial_size = "1gb"

[http_service]
  internal_port = ${port}
  force_https = true
  # Notifications and the turns of chores need a server that runs.
  auto_stop_machines = "off"
  auto_start_machines = true
  min_machines_running = 1

  [[http_service.checks]]
    method = "GET"
    path = "/healthz"
    interval = "30s"
    timeout = "5s"
    grace_period = "10s"

[[vm]]
  size = "shared-cpu-1x"
  memory = "256mb"
`,

  'homeassistant/opentodofamily/config.yaml': `${note}name: ${d.name}
version: "${version}"
slug: ${id}
description: ${q(d.summary)}
url: ${repo}
arch:
  - aarch64
  - amd64
init: false
ports:
  ${port}/tcp: ${hostPort}
ports_description:
  ${port}/tcp: The address people open
webui: http://[HOST]:[PORT:${port}]/
backup: cold
options: {}
schema:
  setup_code: password?
  public_url: url?
`,
  'homeassistant/opentodofamily/translations/en.yaml': `${note}configuration:
  setup_code:
    name: ${v.OTF_SETUP_CODE.label}
    description: ${q(v.OTF_SETUP_CODE.text)}
  public_url:
    name: ${v.OTF_PUBLIC_URL.label}
    description: ${q(v.OTF_PUBLIC_URL.text)}
network:
  ${port}/tcp: The address people open
`,
  'homeassistant/opentodofamily/Dockerfile': `${note}# The app's own image has no shell, and the options of an add-on are read by one.
FROM ${fixed} AS app

FROM ghcr.io/home-assistant/base:3.24
COPY --from=app /${id} /usr/bin/${id}
COPY run.sh /run.sh
ENV OTF_ADDR=:${port} OTF_DATA_DIR=/data
EXPOSE ${port}
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD ["/usr/bin/${id}", "healthcheck"]
CMD ["/run.sh"]
`,

  'truenas/opentodofamily/ix_values.yaml': `${note}images:
  image:
    repository: ${image}
    tag: "${version}"
  container_utils_image:
    repository: ghcr.io/truenas/containers/container-utils
    tag: "1.1.2@sha256:6ddfdc314af9d18cfacb836ad266ef0ed91fecaa3686b20be72e464972860c08"

consts:
  app_container_name: ${id}
  perms_container_name: permissions
`,
  'truenas/opentodofamily/app.yaml': `${note}app_version: ${version}
capabilities: []
categories:
- productivity
changelog_url: ${repo}/releases
description: ${q(d.summary)}
home: ${repo}
host_mounts: []
icon: ${d.icon}
keywords:
- chores
- shopping
- family
lib_version: 2.3.17
lib_version_hash: b02a8040f1971a601638300b595bbd5b72f0664ba13fdf7759c212867caeed24
maintainers:
- email: dev@truenas.com
  name: truenas
  url: https://www.truenas.com/
name: ${id}
run_as_context:
- description: Container [${id}] can run as any non-root user and group.
  gid: 568
  group_name: Host group is [apps]
  uid: 568
  user_name: Host user is [apps]
screenshots: []
sources:
- ${repo}
title: ${d.name}
train: community
version: 1.0.0
`,
  'truenas/opentodofamily/item.yaml': `${note}categories:
- productivity
icon_url: ${d.icon}
screenshots: []
tags:
- chores
- shopping
- family
`,
}

if (option !== '--check') {
  for (const [name, text] of Object.entries(files)) {
    const file = join(root, 'deploy', name)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, text)
  }
  console.log(`${Object.keys(files).length} files in deploy/ for ${version}`)
} else {
  const wrong = []
  for (const [name, text] of Object.entries(files)) {
    let now
    try {
      now = readFileSync(join(root, 'deploy', name), 'utf8')
    } catch {
      /* missing */
    }
    if (now !== text) wrong.push(`deploy/${name} is not what scripts/deploy.mjs writes: run it`)
  }
  const known = [...names, 'OTF_ADDR', 'OTF_DATA_DIR', 'OTF_OPENTODO_URL', 'OTF_OPENTODO_LINK', 'OTF_SECRET_KEY_FILE']
  for (const entry of readdirSync(join(root, 'deploy'), { recursive: true, withFileTypes: true })) {
    const file = join(entry.parentPath, entry.name)
    if (!entry.isFile() || /\.(png|svg|jpg)$/.test(file)) continue
    const text = readFileSync(file, 'utf8')
    for (const [name] of text.matchAll(/OTF_[A-Z_]+/g))
      if (!known.includes(name)) wrong.push(`${file}: the server does not know ${name}`)
    if (/OPENTODO_[A-Z]/.test(text.replace(/OTF_OPENTODO_/g, ''))) wrong.push(`${file}: has a variable of OpenTodo`)
  }
  if (wrong.length) {
    console.error(wrong.join('\n'))
    process.exit(1)
  }
  console.log(`deploy/ agrees on ${version}`)
}
