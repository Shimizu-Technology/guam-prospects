#!/bin/sh
# Rebuilds IDI's two subset fonts in src/sites/idi/fonts/ from the Fontsource packages.
# Archivo italic keeps only the width (100–125%) and weight (700–900) ranges the site sets;
# Newsreader keeps weights 400–600. Both keep Latin-1 plus typographic punctuation.
# Subsetting saves about 86 KB before the hero paints (Lighthouse mobile).
# Needs fonttools and brotli: python3 -m pip install fonttools brotli
set -eu
OUT=src/sites/idi/fonts
TMP=$(mktemp -d)
UNICODES="U+0020-007E,U+00A0-00FF,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026,U+2022,U+2190-2193,U+2212"

fonttools varLib.instancer node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-italic.woff2 \
  wdth=100:125 wght=700:900 -o "$TMP/archivo.ttf" -q
pyftsubset "$TMP/archivo.ttf" --unicodes="$UNICODES" --flavor=woff2 \
  --layout-features='kern,liga,calt,tnum,case' --output-file="$OUT/archivo-italic-subset.woff2"

fonttools varLib.instancer node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2 \
  wght=400:600 -o "$TMP/newsreader.ttf" -q
pyftsubset "$TMP/newsreader.ttf" --unicodes="$UNICODES" --flavor=woff2 \
  --layout-features='kern,liga,calt,onum,lnum,tnum' --output-file="$OUT/newsreader-subset.woff2"

rm -rf "$TMP"
ls -la "$OUT"/*.woff2
