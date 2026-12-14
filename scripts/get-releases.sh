#!/usr/bin/env bash
# Takes released servers out of their images, to test that a home made by them opens: the first one and the newest.
#   scripts/get-releases.sh <folder>
set -euo pipefail
mkdir -p "$1"
for version in 0.1.0 latest; do
  box=$(docker create --pull always "ghcr.io/opentodoapp/opentodofamily:$version")
  docker cp "$box:/opentodofamily" "$1/$version"
  docker rm "$box" >/dev/null
done
