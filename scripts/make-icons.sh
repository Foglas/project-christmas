#!/usr/bin/env bash
# Regenerates build/icon.png (macOS, 1024²) and build/icon.ico (Windows) from the SVG masters.
# Needs: rsvg-convert (librsvg2-bin), icotool (icoutils); optipng is optional.
#   sudo apt-get install -y librsvg2-bin icoutils optipng
set -euo pipefail

cd "$(dirname "$0")/../build"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

render() { rsvg-convert -w "$2" -h "$2" -o "$3" "$1"; }

# macOS: full design, rounded square rx 228. electron-builder derives the .icns.
render icon.svg 1024 icon.png

# Windows: full design down to 48 px, simplified design at 32 px and below (both rx 120).
for s in 256 128 64 48; do render icon-win.svg "$s" "$tmp/$s.png"; done
for s in 32 24 16; do render icon-win-small.svg "$s" "$tmp/$s.png"; done

if command -v optipng >/dev/null; then optipng -quiet -o5 icon.png "$tmp"/*.png; fi

# 256 px is stored as PNG inside the .ico (Vista+), the rest as BMP.
icotool -c -o icon.ico --raw="$tmp/256.png" \
  "$tmp/128.png" "$tmp/64.png" "$tmp/48.png" "$tmp/32.png" "$tmp/24.png" "$tmp/16.png"

echo "Wrote build/icon.png and build/icon.ico"
