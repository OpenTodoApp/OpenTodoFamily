#!/usr/bin/env bash
# Starts a release binary on its own, in an empty data folder, and waits until it is healthy.
#   scripts/check-binary.sh <binary>
set -euo pipefail
bin=$(realpath "$1")
data=$(mktemp -d)
export OTF_DATA_DIR=$data OTF_ADDR=127.0.0.1:18080 OTF_PUBLIC_URL=http://127.0.0.1:18080 OTF_OPENTODO_URL=http://127.0.0.1:9
"$bin" >"$data/log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true; wait "$server" 2>/dev/null || true; rm -rf "$data"' EXIT
for _ in $(seq 30); do
  "$bin" healthcheck 2>/dev/null && echo "$(basename "$bin"): starts" && exit 0
  kill -0 "$server" 2>/dev/null || break
  sleep 1
done
cat "$data/log"
exit 1
