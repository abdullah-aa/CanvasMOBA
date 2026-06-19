#!/usr/bin/env bash
# Publish the Vite build output into the committed pages/ directory that
# GitHub Pages serves from. Run after `vite build`.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [ ! -d dist ]; then
  echo "error: dist/ not found — run the build first" >&2
  exit 1
fi

rm -rf pages
mkdir -p pages
cp -R dist/. pages/
touch pages/.nojekyll
echo "Copied dist/ -> pages/"
