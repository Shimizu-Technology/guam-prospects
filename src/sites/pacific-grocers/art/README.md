# The shelf drawings

Every shelf, product and carton on this site is drawn by the code in this folder. The wrappers are ours: color, shape and pattern, with no brand names and no copied labels.

- `labels.mjs` draws the wrappers as SVG and packs them into one texture file.
- `goods.swift` has the shapes: ribbed cans, bottles, noodle multipacks, rice sacks, jugs and the rest.
- `main.swift` stocks the shelves and sets up each picture. Everything that isn't a featured item is 15% less saturated (`strength`, and `saturation` in `labels.mjs`).
- `trace.metal` renders them with traced light (Mac only, on the GPU).
- `trace.mjs` turns the finished pictures into the flat SVGs in `../traced/`.

The view has one vanishing point, inside the gap. Scaling a product from that point is the same as sliding it forward on the shelf, which is how a typed match arrives.

To redraw:

1. `src/sites/pacific-grocers/art/draw.sh <folder>` draws the full set in about 20 minutes. `draw.sh <folder> 60 8 look` gives a quick look at the shelf.
2. Copy the PNGs to the private image sources as `pacific-grocers/assets-src/art/`. They stay out of git.
3. `ASSET_SOURCES=<private sources> npm run images -- pacific-grocers`
4. `node src/sites/pacific-grocers/art/trace.mjs`

A build without the private images shows the flat SVGs instead.
