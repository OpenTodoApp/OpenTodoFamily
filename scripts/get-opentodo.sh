#!/usr/bin/env bash
# Takes the OpenTodo binary for the contract tests out of its published image.
#   scripts/get-opentodo.sh <file> [image]
set -euo pipefail
image=${2:-ghcr.io/opentodoapp/opentodo:1.21.1@sha256:a053d895dc991ae4b26a8bc0741a1d7c45b8be57742d6e7942c2fc232dd23c14}
box=$(docker create "$image")
trap 'docker rm "$box" >/dev/null' EXIT
docker cp "$box:/opentodo" "$1"
echo "$image"
