#!/usr/bin/env bash
# Starts compose.yaml from an empty folder, as docs/install.md says, with nothing set, and creates the home from this
# computer: OpenTodo gets its owner and a workspace, the setup token is gone, and the owner can sign in to OpenTodo.
#   scripts/try-compose.sh <image of Family> [image of OpenTodo]
set -euo pipefail
image=$1
todo=${2:-ghcr.io/opentodoapp/opentodo:stable}
root=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
project=family-try-compose
family=18081
opentodo=18080
sed -e "s#ghcr.io/opentodoapp/opentodofamily:[^ ]*#$image#" -e "s#ghcr.io/opentodoapp/opentodo:stable#$todo#" \
  "$root/compose.yaml" >"$work/compose.yaml"
run() { FAMILY_PORT=$family OPENTODO_PORT=$opentodo docker compose -p "$project" -f "$work/compose.yaml" "$@"; }
clean() {
  run down -v >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap clean EXIT
run up -d --quiet-pull --pull missing

up() { # <url>
  for _ in $(seq 60); do
    curl -fs "$1" >/dev/null 2>&1 && return
    sleep 1
  done
  echo "compose: $1 does not answer"
  run logs
  exit 1
}
up "http://localhost:$family/healthz"
up "http://localhost:$opentodo/"

has_token() { docker run --rm -v "${project}_shared:/s" busybox:1.37.0 test -s /s/opentodo-setup-token; }
has_token || { echo "compose: Family made no setup token for OpenTodo"; run logs; exit 1; }

password=try-compose-$RANDOM-$RANDOM
body=$(printf '{"setupCode":"","name":"Anna","email":"anna@example.com","password":"%s","lang":"it"}' "$password")
status=$(curl -s -o "$work/create.json" -w '%{http_code}' -X POST -H 'Content-Type: application/json' \
  -H "Origin: http://localhost:$family" --data "$body" "http://localhost:$family/api/setup/create")
[ "$status" = 200 ] || { echo "compose: Create the home answered $status: $(cat "$work/create.json")"; run logs; exit 1; }
echo "compose: the home is created, with no code"

! has_token || { echo "compose: the setup token is still there"; exit 1; }
status=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' \
  -H "Origin: http://localhost:$opentodo" --data "{\"email\":\"anna@example.com\",\"password\":\"$password\"}" \
  "http://localhost:$opentodo/api/v1/auth/login")
[ "$status" = 200 ] || { echo "compose: signing in to OpenTodo answered $status"; exit 1; }
echo "compose: the owner signs in to OpenTodo"
