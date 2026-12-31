#!/usr/bin/env bash
set -euo pipefail

version=$(npm view web-sqlite-js@latest version --prefer-online --registry=https://registry.npmjs.org/)
if [[ -n "${1:-}" && "$version" != "$1" ]]; then
  echo "Expected web-sqlite-js@$1, but npm latest is $version" >&2
  exit 1
fi
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
curl --fail --silent --show-error --location --retry 5 --retry-all-errors \
  --max-time 60 "https://cdn.jsdelivr.net/npm/web-sqlite-js@$version/dist/index.js" -o /dev/null

npm install --workspace=@web-sqlite-js/vitepress-docs --save-exact --ignore-scripts --no-audit \
  "web-sqlite-js@$version"
node scripts/pin-docs.mjs "$version" samples vitepress-docs
