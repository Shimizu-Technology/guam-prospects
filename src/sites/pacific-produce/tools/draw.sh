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
"$bin" . "$out" 400 2 desktop/tray contactDesktop/tray listDesktop/tray origin-asia origin-us origin-cans store-wide store-tall
"$bin" . "$out" 400 3 phone/tray contactPhone/tray listPhone/tray fromUs/tray
"$bin" . "$out" 400 5 fromAsia/tray
