#!/usr/bin/env bash
# Prints what CHANGELOG.md says about a version; fails when it says nothing.
#   scripts/release-notes.sh 0.1.0
set -euo pipefail
notes=$(awk -v v="$1" '/^## /{on = ($2 == v); next} on' "$(dirname "$0")/../CHANGELOG.md")
[ -n "${notes//[[:space:]]/}" ] || { echo "CHANGELOG.md has nothing about $1" >&2; exit 1; }
echo "$notes"
echo
echo "**[Install it](https://github.com/OpenTodoApp/OpenTodoFamily/blob/main/docs/install.md)**, or update with \`docker compose pull && docker compose up -d\`."
