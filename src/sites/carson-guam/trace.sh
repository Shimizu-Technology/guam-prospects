#!/bin/sh
# Trace the two original illustrations into lighter poster prints for builds
# without the private full-color artwork. Run here with the source folder.
set -eu
temp=$(mktemp -d)
trap 'rm -r "$temp"' EXIT
for name in street loads; do
  width=1800
  if [ "$name" = loads ]; then width=880; fi
  node --input-type=module -e 'import sharp from "sharp"; await sharp(process.argv[1]).resize(+process.argv[2]).toFile(process.argv[3])' "$1/revised/$name.png" "$width" "$temp/$name.png"
  uv run --with vtracer==1.1.0 python -c 'import sys, vtracer as v
v.convert_file(sys.argv[1], sys.argv[2], v.Config(filter_speckle=7, color_precision=5, layer_difference=32, path_precision=0))' "$temp/$name.png" "$name.svg"
  sed -E -i "" 's/width="([0-9]+)" height="([0-9]+)"/viewBox="0 0 \1 \2" &/' "$name.svg"
  if [ "$name" = street ]; then
    sed -i "" 's/width="1800" height="600"/width="2172" height="724" preserveAspectRatio="none"/' "$name.svg"
  fi
done
