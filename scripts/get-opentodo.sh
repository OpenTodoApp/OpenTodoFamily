#!/usr/bin/env bash
# Takes the OpenTodo binary for the contract tests out of its published image.
#   scripts/get-opentodo.sh <file> [image]
set -euo pipefail
image=${2:-ghcr.io/opentodoapp/opentodo:1.18.0@sha256:3eaafae612956e48d76264777ebbf210604e297e9b7816ac1c6057086a73e62f}
box=$(docker create "$image")
trap 'docker rm "$box" >/dev/null' EXIT
docker cp "$box:/opentodo" "$1"
echo "$image"
