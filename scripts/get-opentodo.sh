#!/usr/bin/env bash
# Takes the OpenTodo binary for the contract tests out of its published image.
#   scripts/get-opentodo.sh <file> [image]
set -euo pipefail
image=${2:-ghcr.io/opentodoapp/opentodo:1.20.0@sha256:96beddd882fb73783fc7ee0fa34b43b918cbb02bf2ed905a5e0a9d8a6e3302dc}
box=$(docker create "$image")
trap 'docker rm "$box" >/dev/null' EXIT
docker cp "$box:/opentodo" "$1"
echo "$image"
