# How the tray is drawn

Everything on the tray is modeled and lit in code. No photo, texture or generated image goes in.

- `geometry.swift`: distance fields to meshes, and the small physics step that lets food settle in a compartment
- `foods.swift`: each food's shape and how it is served
- `scenes.swift`: trays, cans and cold store racks
- `kernel.metal`: the path tracer and the surface of each material, under one warm light from the upper left
- `main.swift`: loads `../tray.json`, renders, and writes PNGs

`../tray.json` holds the compartments for the renderer and the page alike. Change a compartment there and its foods need drawing again.

1. `./draw.sh <folder>` needs a Mac with Metal and takes over an hour. For a quick look, compile as in the script and pass fewer samples: `pp-art . out 60 2 desktop/wings`.
2. Convert the PNGs to WebP under the site's private `assets-src/art/`, then run `npm run images -- pacific-produce`.
3. `node trace.mjs <folder>` updates `traced.json`, the flat version a build shows when the private images are missing.
