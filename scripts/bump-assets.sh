#!/bin/sh
# Stamp each edition's local assets so a cached file never breaks newer markup.
set -eu
cd "$(dirname "$0")/.."
for page in . playful; do
  (
    cd "$page"
    for file in styles.css main.js; do
      hash=$(shasum "$file" | cut -c1-8)
      sed -i '' -E "s#\"$file(\\?v=[a-f0-9]+)?\"#\"$file?v=$hash\"#" index.html
      echo "$page/$file?v=$hash"
    done
  )
done
