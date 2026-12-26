#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
npm --prefix .. run build
npm run build
npx --yes wrangler@4.155.0 deploy "$@"
