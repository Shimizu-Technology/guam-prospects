#!/bin/bash
# Draws every tray, food, can, container and rack to PNG at final quality. See README.md.
# Usage: SCANS=<folder of scans> ./draw.sh <output folder>
set -euo pipefail
cd "$(dirname "$0")"
out=${1:?"Usage: SCANS=<folder of scans> ./draw.sh <output folder>"}
mkdir -p "$out"
bin=$(mktemp -d)/pp-art
swiftc -O -swift-version 5 -o "$bin" geometry.swift scans.swift foods.swift scenes.swift stores.swift main.swift
foods="franks bacon peppers tomatoes carrots oranges apples bananas rigatoni macaroni"
"$bin" . "$out" 320 2.5 $(printf 'desktop/%s ' $foods) can-peaches can-chili can-tomato can-pears can-olives can-pineapple-can
"$bin" . "$out" 320 1.5 desktop/raisins
"$bin" . "$out" 400 3.5 $(printf 'phone/%s ' $foods)
"$bin" . "$out" 400 4 name origin-cans-phone
"$bin" . "$out" 400 2 desktop/tray contactDesktop/tray listDesktop/tray origin-asia origin-us origin-cans store-wide store-tall
"$bin" . "$out" 400 3 phone/tray contactPhone/tray listPhone/tray
