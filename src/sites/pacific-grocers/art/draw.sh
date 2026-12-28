#!/bin/bash
# Builds the renderer and draws the pictures. Usage: ./draw.sh <output folder> [samples] [pixels per cm] [what...]
set -euo pipefail
cd "$(dirname "$0")"
out=${1:?"Usage: ./draw.sh <output folder>"}; shift
mkdir -p "$out"
newer() { local made=$1; shift; [ -f "$made" ] || return 1; for f in "$@"; do [ "$made" -nt "$f" ] || return 1; done; }
# our own fonts, as outlines the wrappers can print
fonts=../../../../node_modules
newer "$out/type" type.swift || swiftc -O -swift-version 5 -o "$out/type" type.swift
newer "$out/type.json" "$out/type" || "$out/type" "$out/type.json" \
  changa=$fonts/@fontsource/changa-one/files/changa-one-latin-400-normal.woff2 \
  tall=$fonts/@fontsource/big-shoulders-display/files/big-shoulders-display-latin-900-normal.woff2 \
  wide=$fonts/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2:800:112
newer "$out/labels.json" labels.mjs || node labels.mjs "$out"
bin="$out/shelf-art"
newer "$bin" goods.swift featured.swift food.swift main.swift || swiftc -O -swift-version 5 -o "$bin" goods.swift featured.swift food.swift main.swift
# the food first, because the wrappers carry pictures of it
newer "$out/food-lemonade.png" food.swift || "$bin" . "$out" "$out" 700 28 food:{vienna,chicken,treet,premium,potted,stew,punch,melon,mango,lemonade}
newer "$out/labels.bin" labels.mjs "$out"/food-*.png || node labels.mjs "$out"
if [ $# -ge 3 ]; then "$bin" . "$out" "$out" "$@"; exit; fi
"$bin" . "$out" "$out" 700 14 wide
"$bin" . "$out" "$out" 700 15 phone
"$bin" . "$out" "$out" 700 28 clear
"$bin" . "$out" "$out" 500 24 fill mix solo
# the six-packs are the widest things on Featured items, so they are drawn larger
"$bin" . "$out" "$out" 500 36 solo:armour-vienna-original solo:armour-vienna-chicken
"$bin" . "$out" "$out" 600 11 week
"$bin" . "$out" "$out" 600 13 week:phone
