#!/usr/bin/env bash
# Build the submission zip. Leaves out what the brief excludes (node_modules, .eve,
# .output, .env.local), every secret file, runtime state, build output, and the
# large leftovers we don't ship (synthetic training images, the stopped fine-tune).
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-../expo-aftermath.zip}"
rm -f "$OUT"
zip -rq "$OUT" . \
  -x 'node_modules/*' '*/node_modules/*' '.eve/*' '.output/*' '.git/*' \
  -x '.env' '.env.*' \
  -x 'ml/*' 'data/textures/*' 'data/runtime/*' 'data/runtime-*.log' 'data/cards_*.log' 'web/dist/*' \
  -x 'data/cards/train/*' \
  -x 'data/cards/test/*.jpg' 'data/cards/test/*.png' 'data/cards/test2/*.jpg' 'data/cards/test2/*.png' \
  -x 'data/cards/test/images/*' 'data/cards/test2/images/*' \
  -x '.DS_Store' '*/.DS_Store' 'reports/evals/*.log' 'data/cards/real/photos/*' 'research_notes/*' 'data/runtime-*.log'
# .env.example is the one env file that belongs in the zip (names only, no values).
zip -q "$OUT" .env.example
# Refuse to ship if a secret slipped in.
if unzip -l "$OUT" | awk '{print $4}' | grep -E '(^|/)\.env($|\.local|\.production)' ; then echo "secret file in zip" >&2; exit 1; fi
if unzip -p "$OUT" 2>/dev/null | grep -aqE 'AIza[0-9A-Za-z_-]{30}|sk_[0-9a-f]{20}|[0-9]{8,10}:AA[0-9A-Za-z_-]{30,}'; then echo "key-like string in zip" >&2; exit 1; fi
echo "$OUT: $(du -h "$OUT" | cut -f1), $(unzip -l "$OUT" | tail -1 | awk '{print $2}') files"
