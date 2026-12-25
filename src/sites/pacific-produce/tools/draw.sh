#!/bin/bash
# Draws every tray, food, can and rack to PNG at final quality. See README.md.
# Usage: ./draw.sh <output folder>
set -euo pipefail
cd "$(dirname "$0")"
out=${1:?"Usage: ./draw.sh <output folder>"}
mkdir -p "$out"
bin=$(mktemp -d)/pp-art
swiftc -O -swift-version 5 -o "$bin" geometry.swift foods.swift scenes.swift main.swift
foods="wings patties franks fish ham peas corn carrots mixed broccoli grapes watermelon kiwi oranges pineapple rice rigatoni potatoes macaroni"
"$bin" . "$out" 400 3 $(printf 'phone/%s ' $foods)
"$bin" . "$out" 360 2 $(printf 'desktop/%s ' $foods raisins)
"$bin" . "$out" 360 1.6 can-tomato can-peaches can-pineapple-can can-olives can-chili can-cocktail
"$bin" . "$out" 500 2 desktop/tray contactDesktop/tray listDesktop/tray racks-wide racks-tall
"$bin" . "$out" 500 3 phone/tray contactPhone/tray listPhone/tray
