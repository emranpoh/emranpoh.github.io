#!/bin/bash
# Checks to run before the site goes live (.git/hooks/pre-push runs this on pushes to master).
#   scripts/check-site.sh            check the current commit (HEAD)
#   scripts/check-site.sh <commit>   check that commit
# Builds the commit in a clean copy with GitHub Pages' own Jekyll (scripts/check-ghpages-build.sh),
# so uncommitted edits are not checked by mistake, then opens every page in headless Chrome
# (scripts/check-site.mjs). Exits 1 if anything fails.
set -euo pipefail
repo="$(cd "$(dirname "$0")/.." && pwd)"
sha="$(git -C "$repo" rev-parse "${1:-HEAD}")"
work="$repo/.ghpages-check/push-${sha:0:7}"

rm -rf "$work"; mkdir -p "$work" "$repo/.ghpages-check/vendor"
trap 'rm -rf "$work"' EXIT
git -C "$repo" archive "$sha" | tar -x -C "$work"
# Reuse installed gems and node packages instead of installing them again.
mkdir -p "$work/.ghpages-check"
ln -s "$repo/vendor" "$work/vendor"
ln -s "$repo/node_modules" "$work/node_modules"
ln -s "$repo/.ghpages-check/vendor" "$work/.ghpages-check/vendor"
[ -d "$repo/.bundle" ] && ln -s "$repo/.bundle" "$work/.bundle"

echo "Checking ${sha:0:7}: build with GitHub Pages' Jekyll..."
bash "$work/scripts/check-ghpages-build.sh"

echo "Checking ${sha:0:7}: every page in headless Chrome..."
node "$repo/scripts/check-site.mjs" "$work/.ghpages-check/site"
