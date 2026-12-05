#!/usr/bin/env bash
# Make small grid-tile copies of every image in assets/images/projects/.
# Tiles show at most ~400 px wide, so thumbs are 800 px wide (2x screens).
# Run again after adding images. Only rebuilds thumbs that are missing or older.
set -euo pipefail
cd "$(dirname "$0")/.."
src=assets/images/projects; out=assets/images/thumbs; mkdir -p "$out"
for f in "$src"/*.webp "$src"/*.png "$src"/*.jpg "$src"/*.jpeg; do
  [ -e "$f" ] || continue
  name=$(basename "${f%.*}").webp; t="$out/$name"
  [ "$t" -nt "$f" ] && continue
  w=$(sips -g pixelWidth "$f" | awk '/pixelWidth/{print $2}')
  if [ "$w" -gt 800 ]; then cwebp -quiet -q 78 -resize 800 0 "$f" -o "$t"; else cwebp -quiet -q 78 "$f" -o "$t"; fi
  # keep the original if the thumb isn't smaller
  if [ "$(stat -f%z "$t")" -ge "$(stat -f%z "$f")" ] && [[ "$f" == *.webp ]]; then cp "$f" "$t"; fi
  ${PROGRESS_ID:+progress step "$PROGRESS_ID" 1 "$name" >/dev/null}
done
