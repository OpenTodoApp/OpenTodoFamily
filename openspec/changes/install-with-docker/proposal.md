# Install with Docker

## Why

OpenTodo Family can be installed only by cloning its repository and building it, which takes minutes, memory and Git.
OpenTodo is one image to download. Someone who reads about this app should be able to have it the same way.

## What Changes

- Every release publishes an image, `ghcr.io/opentodoapp/opentodofamily`, for amd64 and arm64, with what it contains and
  where it was built on record.
- A release carries the Compose file. Installing is that file, a small `.env` and `docker compose up -d`; updating is
  `docker compose pull`.
- A release starts from a tag on `main` and only after every check has passed on that commit.
- The first one is 0.1.0.

Out of scope: packages other than the container image, templates for Coolify, Umbrel and others, updates by themselves.

## Capabilities

### New Capabilities

- `installation`: what a release publishes and what someone needs to install and update.

### Modified Capabilities

None.

## Impact

`compose.yaml`, a release workflow, the install guide and the README. The app does not change. No new dependency.
