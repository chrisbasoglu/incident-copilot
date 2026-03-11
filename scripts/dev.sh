#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

exec npx concurrently \
  --names api,worker,frontend \
  --prefix-colors blue,green,yellow \
  "npm run dev --workspace=packages/api" \
  "npm run dev --workspace=packages/worker" \
  "npm run dev --workspace=packages/frontend"
