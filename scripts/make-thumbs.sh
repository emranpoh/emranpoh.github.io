#!/usr/bin/env bash
# Make small grid-tile copies of every image in assets/images/projects/.
# Tiles show at most 183 px wide (measured 16 Dec 2026, all pages, 390-2560 px), so thumbs are 400 px wide (2x screens).
# Run again after adding images. Only rebuilds thumbs that are missing or older.
set -euo pipefail
cd "$(dirname "$0")/.."
src=assets/images/projects; out=assets/images/thumbs; mkdir -p "$out"
for f in "$src"/*.webp "$src"/*.png "$src"/*.jpg "$src"/*.jpeg; do
  [ -e "$f" ] || continue
  name=$(basename "${f%.*}").webp; t="$out/$name"
  [ "$t" -nt "$f" ] && continue
  w=$(sips -g pixelWidth "$f" | awk '/pixelWidth/{print $2}')
  if [ "$w" -gt 400 ]; then cwebp -quiet -q 78 -resize 400 0 "$f" -o "$t"; else cwebp -quiet -q 78 "$f" -o "$t"; fi
  # keep the original if the thumb isn't smaller
  if [ "$(stat -f%z "$t")" -ge "$(stat -f%z "$f")" ] && [[ "$f" == *.webp ]]; then cp "$f" "$t"; fi
  ${PROGRESS_ID:+progress step "$PROGRESS_ID" 1 "$name" >/dev/null}
done
