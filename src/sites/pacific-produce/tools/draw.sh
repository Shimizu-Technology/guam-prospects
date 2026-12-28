#!/bin/bash
# Draws every tray, the open can, the containers and the cold store to PNG at final quality. See README.md.
# Usage: ./draw.sh <output folder>
set -euo pipefail
cd "$(dirname "$0")"
out=${1:?"Usage: ./draw.sh <output folder>"}
mkdir -p "$out"
bin=$(mktemp -d)/pp-art
swiftc -O -swift-version 5 -o "$bin" geometry.swift can.swift stores.swift main.swift
"$bin" . "$out" 400 2.5 can
"$bin" . "$out" 400 4 name origin-cans-phone
# Drawn four times as big as it's shown, so the ribs and rims come out smooth.
"$bin" . "$out" 400 8 origin-cans
"$bin" . "$out" 400 2 desktop/tray contactDesktop/tray listDesktop/tray origin-asia origin-us store-wide store-tall
"$bin" . "$out" 400 3 phone/tray contactPhone/tray listPhone/tray fromAsia/tray fromUs/tray
