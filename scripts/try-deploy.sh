#!/usr/bin/env bash
# Starts an image the way the templates in deploy/ do, with folders as each platform makes them, and waits until it is
# healthy and knows its setup code.
#   scripts/try-deploy.sh <image>
set -euo pipefail
image=$1
deploy=$(cd "$(dirname "$0")/../deploy" && pwd)
work=$(mktemp -d)
code=try-this-code-1
as_root() { docker run --rm -v "$work:/work" busybox:1.37.0 sh -c "$1"; }
clean() {
  docker rm -f family-try >/dev/null 2>&1 || true
  [ -z "${project:-}" ] || docker compose -p "$project" -f "$work/$project/docker-compose.yml" down -v >/dev/null 2>&1 || true
  as_root 'rm -rf /work/*' && rm -rf "$work"
}
trap clean EXIT

healthy() { # <container> <platform>
  for _ in $(seq 30); do
    if docker exec "$1" "${3:-/opentodofamily}" healthcheck 2>/dev/null; then
      docker logs "$1" 2>&1 | grep -Eq 'OTF_SETUP_CODE|code=' || { echo "$2: does not know its setup code"; docker logs "$1"; exit 1; }
      echo "$2: starts"
      return
    fi
    sleep 1
  done
  echo "$2: does not start"
  docker logs "$1"
  exit 1
}

# <platform> <who owns the folder that the platform makes>
compose() {
  project=$1
  mkdir -p "$work/$project/data"
  as_root "chown $2 /work/$project/data"
  sed -E -e "s#ghcr.io/opentodoapp/opentodofamily:[^ ]+#$image#" -e 's#pull_policy: always#pull_policy: never#' \
    -e "s#/DATA/AppData/\\\$AppID#$work/$project#" -e 's#^( +)container_name: .*#\1container_name: family-try-c#' \
    -e "s#OTF_SETUP_CODE: \"\"#OTF_SETUP_CODE: $code#" "$deploy/$project/docker-compose.yml" >"$work/$project/docker-compose.yml"
  # The proxy in front is Umbrel's own.
  [ "$project" != umbrel ] || sed -i '/^  app_proxy:/,/^$/d' "$work/$project/docker-compose.yml"
  APP_DATA_DIR="$work/$project" APP_PASSWORD=$code OTF_SETUP_CODE=$code TZ=Europe/Rome \
    docker compose -p "$project" -f "$work/$project/docker-compose.yml" up -d --quiet-pull
  service=opentodofamily
  [ "$project" != umbrel ] || service=web
  healthy "$(docker compose -p "$project" -f "$work/$project/docker-compose.yml" ps -q "$service")" "$project"
  docker compose -p "$project" -f "$work/$project/docker-compose.yml" down -v >/dev/null 2>&1
  project=
}
compose casaos 0:0
compose runtipi 0:0
compose umbrel 1000:1000
compose synology 1026:100
compose dokploy 0:0

# The templates that bring OpenTodo along: both start, and Family has handed OpenTodo a setup token.
# <platform> <who owns the folders that the platform makes>
bundle() {
  project=with-$1
  local dir=$work/$project
  mkdir -p "$dir/family" "$dir/opentodo" "$dir/shared"
  as_root "chown $2 /work/$project/family /work/$project/opentodo /work/$project/shared"
  sed -E -e "s#ghcr.io/opentodoapp/opentodofamily:[^ ]+#$image#" -e 's#pull_policy: always#pull_policy: missing#' \
    -e "s#/DATA/AppData/\\\$AppID#$dir#" -e 's#^( +)container_name: (.*)#\1container_name: try-\2#' \
    -e "s#\./(family|opentodo|shared):#$dir/\1:#" "$deploy/with-opentodo/$1/docker-compose.yml" >"$dir/docker-compose.yml"
  APP_DATA_DIR="$dir" TZ=Europe/Rome docker compose -p "$project" -f "$dir/docker-compose.yml" up -d --quiet-pull
  healthy "$(docker compose -p "$project" -f "$dir/docker-compose.yml" ps -q family)" "$1 with OpenTodo"
  for _ in $(seq 30); do
    docker exec "$(docker compose -p "$project" -f "$dir/docker-compose.yml" ps -q opentodo)" /opentodo healthcheck 2>/dev/null && break
    sleep 1
  done
  local has="as_root 'test -s /work/$project/shared/opentodo-setup-token'"
  # Dokploy keeps the folders in volumes of its own.
  [ "$1" != dokploy ] || has="docker run --rm -v ${project}_shared:/s busybox:1.37.0 test -s /s/opentodo-setup-token"
  eval "$has" || { echo "$1 with OpenTodo: no setup token for OpenTodo"; exit 1; }
  echo "$1 with OpenTodo: both start, the token is handed over"
  docker compose -p "$project" -f "$dir/docker-compose.yml" down -v >/dev/null 2>&1
  project=
}
bundle casaos 0:0
bundle runtipi 0:0
bundle synology 1026:100
bundle dokploy 0:0

# Unraid makes the folder for nobody:users and adds the template's own parameters.
mkdir "$work/unraid" && as_root 'chown 99:100 /work/unraid'
read -ra extra < <(sed -n 's#.*<ExtraParams>\(.*\)</ExtraParams>.*#\1#p' "$deploy/unraid/opentodofamily.xml")
docker run -d --name family-try "${extra[@]}" -v "$work/unraid:/data" -e OTF_SETUP_CODE=$code -e OTF_PUBLIC_URL= "$image" >/dev/null
healthy family-try unraid
docker rm -f family-try >/dev/null

# Railway runs it as root, on a volume of root.
docker run -d --name family-try --user 0 -v "$work/railway:/data" -e OTF_SETUP_CODE=$code "$image" >/dev/null
healthy family-try railway
docker rm -f family-try >/dev/null

# Home Assistant writes the options to /data and builds the add-on itself.
mkdir "$work/ha" "$work/addon" && cp "$deploy"/homeassistant/opentodofamily/{Dockerfile,run.sh} "$work/addon/"
sed -i "s#^FROM ghcr.io/opentodoapp/opentodofamily:.* AS#FROM $image AS#" "$work/addon/Dockerfile"
echo "{\"setup_code\": \"$code\"}" >"$work/ha/options.json"
docker build -q -t family-try-addon "$work/addon" >/dev/null
docker run -d --name family-try -v "$work/ha:/data" family-try-addon >/dev/null
healthy family-try 'home assistant' /usr/bin/opentodofamily
