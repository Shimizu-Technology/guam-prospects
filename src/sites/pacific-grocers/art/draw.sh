#!/bin/bash
# Builds the renderer and draws the pictures. Usage: ./draw.sh <output folder> [samples] [pixels per cm] [what...]
set -euo pipefail
cd "$(dirname "$0")"
out=${1:?"Usage: ./draw.sh <output folder>"}; shift
mkdir -p "$out"
[ -f "$out/labels.bin" ] && [ "$out/labels.bin" -nt labels.mjs ] || node labels.mjs "$out"
bin="$out/shelf-art"
[ -f "$bin" ] && [ "$bin" -nt goods.swift ] && [ "$bin" -nt featured.swift ] && [ "$bin" -nt main.swift ] || swiftc -O -swift-version 5 -o "$bin" goods.swift featured.swift main.swift
if [ $# -ge 3 ]; then "$bin" . "$out" "$out" "$@"; exit; fi
"$bin" . "$out" "$out" 700 14 wide
"$bin" . "$out" "$out" 700 15 phone
"$bin" . "$out" "$out" 500 24 fill mix solo
"$bin" . "$out" "$out" 600 11 week
"$bin" . "$out" "$out" 600 13 week:phone
