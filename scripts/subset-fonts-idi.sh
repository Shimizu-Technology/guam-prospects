#!/bin/sh
# Rebuilds IDI's subset fonts in src/sites/idi/fonts/ from the Fontsource packages.
# Anybody italic keeps only the width range (75–130) and the one weight (800) the site sets;
# Azeret Mono keeps weights 500–600; Newsreader keeps weights 400–600. All keep Latin-1 plus
# typographic punctuation. Subsetting keeps the bytes down before the board paints (Lighthouse mobile).
# Needs fonttools and brotli: python3 -m pip install fonttools brotli
set -eu
OUT=src/sites/idi/fonts
TMP=$(mktemp -d)
UNICODES="U+0020-007E,U+00A0-00FF,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026,U+2022,U+2190-2193,U+2212"

fonttools varLib.instancer node_modules/@fontsource-variable/anybody/files/anybody-latin-wdth-italic.woff2 \
  wdth=75:130 wght=800 -o "$TMP/anybody.ttf" -q
pyftsubset "$TMP/anybody.ttf" --unicodes="$UNICODES" --flavor=woff2 \
  --layout-features='kern,liga,ccmp,locl,tnum' --output-file="$OUT/anybody-italic-subset.woff2"

fonttools varLib.instancer node_modules/@fontsource-variable/azeret-mono/files/azeret-mono-latin-wght-normal.woff2 \
  wght=500:600 -o "$TMP/azeret.ttf" -q
pyftsubset "$TMP/azeret.ttf" --unicodes="$UNICODES" --flavor=woff2 \
  --layout-features='kern,liga,calt,ccmp,locl,tnum' --output-file="$OUT/azeret-mono-subset.woff2"

fonttools varLib.instancer node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2 \
  wght=400:600 -o "$TMP/newsreader.ttf" -q
pyftsubset "$TMP/newsreader.ttf" --unicodes="$UNICODES" --flavor=woff2 \
  --layout-features='kern,liga,calt,onum,lnum,tnum' --output-file="$OUT/newsreader-subset.woff2"

rm -rf "$TMP"
ls -la "$OUT"/*.woff2
