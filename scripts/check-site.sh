#!/bin/bash
# Checks to run before the site goes live (.git/hooks/pre-push runs this on pushes to master).
#   scripts/check-site.sh            check the current commit (HEAD)
#   scripts/check-site.sh <commit>   check that commit
# Builds the commit in a clean copy the same way the GitHub build does (.github/workflows/pages.yml:
# Jekyll 4 from the Gemfile, then PostCSS minify), so uncommitted edits are not checked by mistake,
# then opens every page in headless Chrome (scripts/check-site.mjs). Exits 1 if anything fails.
set -euo pipefail
repo="$(cd "$(dirname "$0")/.." && pwd)"
sha="$(git -C "$repo" rev-parse "${1:-HEAD}")"
work="$repo/.site-check/push-${sha:0:7}"

rm -rf "$work"; mkdir -p "$work"
trap 'rm -rf "$work"' EXIT
git -C "$repo" archive "$sha" | tar -x -C "$work"
# Reuse installed gems and node packages instead of installing them again.
ln -s "$repo/vendor" "$work/vendor"
ln -s "$repo/node_modules" "$work/node_modules"
[ -d "$repo/.bundle" ] && ln -s "$repo/.bundle" "$work/.bundle"

echo "Checking ${sha:0:7}: build (Jekyll 4 + CSS minify, as on GitHub)..."
(cd "$work" && JEKYLL_ENV=production bundle exec jekyll build --destination "$work/_site" --quiet \
  && NODE_ENV=production npx postcss _site/assets/css/main.css -o _site/assets/css/main.css)

echo "Checking ${sha:0:7}: every page in headless Chrome..."
node "$repo/scripts/check-site.mjs" "$work/_site"
