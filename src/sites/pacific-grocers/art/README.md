# The shelf drawings

Every shelf, product and carton on this site is drawn by the code in this folder. The wrappers are ours: color, shape and pattern, with no brand names, logos or emblems. The eleven featured items follow the colors and the shape of the real packages in the company's own ads, with a blank plate wherever a name would be.

- `labels.mjs` draws the wrappers as SVG and packs them into one texture file.
- `goods.swift` has the shapes: ribbed cans, bottles, noodle multipacks, rice sacks, jugs and the rest.
- `featured.swift` has the eleven featured items: gold-lidded tins, ribbed cans, film-wrapped six-packs, the tall bottle with juice in it, the drink can and the bowl cleaner.
- `main.swift` stocks the shelves and sets up each picture. Everything that isn't a featured item is 15% less saturated (`strength`, and `saturation` in `labels.mjs`).
- `trace.metal` renders them with traced light (Mac only, on the GPU).
- `trace.mjs` turns the finished pictures into the flat SVGs in `../traced/`.

The view has one vanishing point, inside the gap. Scaling a product from that point is the same as sliding it forward on the shelf, which is how a typed match arrives. Featured items are always lit by the stocked shelf around them, even when they're drawn alone (`solo`).

To redraw:

1. `src/sites/pacific-grocers/art/draw.sh <folder>` draws the full set in about 20 minutes. `draw.sh <folder> 60 8 look` gives a quick look at the shelf. `fill` is one item filling the gap, `mix` is a whole brand in it, `solo` is one of each.
2. Copy the PNGs to the private image sources as `pacific-grocers/assets-src/art/`. They stay out of git.
3. `ASSET_SOURCES=<private sources> npm run images -- pacific-grocers`
4. `node src/sites/pacific-grocers/art/trace.mjs`

A build without the private images shows the flat SVGs instead.
