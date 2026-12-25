# How the pictures are drawn

Everything is modeled and lit in code. No photo or generated image goes in. The apples and bananas start from 3D scans of real fruit; every other shape and surface is written here.

- `geometry.swift`: distance fields to meshes, and the small physics step that lets food settle in a compartment
- `foods.swift`: each food's shape and how it is served
- `scans.swift`: reads the scanned fruit
- `scenes.swift`: the open 10 lb. cans
- `stores.swift`: the cold store, the two open containers, the shelf of plain cans and the name plate
- `kernel.metal`: the path tracer and the surface of each material, under one warm light from the upper left
- `main.swift`: loads `../tray.json`, renders, and writes PNGs

`../tray.json` holds the compartments for the renderer and the page alike. Change a compartment there and its foods need drawing again.

1. Download two scans from Poly Haven as glTF with 2K textures, one folder each: [`food_apple_01`](https://polyhaven.com/a/food_apple_01) by Oliver Harries and [`bananas`](https://polyhaven.com/a/bananas) by Alexander Shulha. Both are CC0 (public domain).
2. `SCANS=<their folder> ./draw.sh <output>` needs a Mac with Metal and takes about an hour. For a quick look, compile as in the script and pass fewer samples: `pp-art . out 60 1.5 desktop/franks`.
3. Convert the PNGs to WebP under the site's private `assets-src/art/`, then run `npm run images -- pacific-produce`.
4. `node trace.mjs <output>` updates `traced.json`, the flat version a build shows when the private images are missing.
