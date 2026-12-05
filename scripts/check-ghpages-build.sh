#!/bin/bash
# Build the site with the same Jekyll core GitHub Pages uses (Jekyll 3.10,
# jekyll-sass-converter 1.5.2, Liquid 4.0.4) and compare the page list with
# the normal Jekyll 4 build. Run before pushing.
# Gems install into .ghpages-check/vendor (gitignored). Output goes to .ghpages-check/site.
set -e
cd "$(dirname "$0")/.."
out=.ghpages-check
export BUNDLE_GEMFILE="$PWD/gemfiles/github-pages.Gemfile" BUNDLE_PATH="$PWD/$out/vendor"
bundle install --quiet
bundle exec jekyll build --source . --destination "$out/site" --quiet
unset BUNDLE_GEMFILE BUNDLE_PATH
bundle exec jekyll build --destination "$out/site4" --quiet
list() { (cd "$1" && find . -type f \( -name '*.html' -o -name '*.md' -o -name '*.txt' -o -name '*.xml' -o -name '*.css' \) | sort); }
if diff <(list "$out/site") <(list "$out/site4") >/dev/null; then
  echo "OK: GitHub Pages build matches the local build's file list."
else
  echo "DIFFERENT file lists:"; diff <(list "$out/site") <(list "$out/site4") || true; exit 1
fi
