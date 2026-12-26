# How the pictures are made

The steel is drawn: trays, cans, cartons, containers, the cold store and the name plate are modeled and lit in code. The food is photos of real food, cut out and set into the drawn steel. No generated image goes in. The photos aren't the business's own, and the footer says so.

- `geometry.swift`: distance fields to meshes, and the tray itself
- `can.swift`: an open 10 lb. size can, empty
- `stores.swift`: the letters pressed into the trays, the cold store, the two open containers, the shelf of closed cans and the name plate
- `kernel.metal`: the path tracer and the surface of each material, under one warm light from the upper left
- `main.swift`: loads `../tray.json`, renders, and writes PNGs
- `set.py`: matches each photo's light and color to the tray, then adds contact shadows, thrown shadows and a hint of the food's color in the steel. Oatmeal, popcorn and the open cans are filled to the wall with one uncut photo
- `trace.mjs`: the flat version a build shows when the finished pictures are missing

`../tray.json` holds the compartments and the pressed letters for the renderer and the page alike. Change a compartment there and its foods need setting again.

1. `./draw.sh <output>` needs a Mac with Metal and takes about ten minutes. For a quick look, compile as in the script and pass fewer samples: `pp-art . out 40 1.5 desktop/tray`.
2. `python set.py <cutouts> <output>` needs OpenCV and NumPy. The cutouts, the photos they came from, and each one's page, author and license are kept with the site's private sources, not here.
3. Convert the PNGs to WebP under the private `assets-src/art/`, then run `npm run images -- pacific-produce`.
4. `node trace.mjs <output>` updates `traced.json`.

## The search

`../find.ts` decides what the food list answers. `find()` matches foods to words. `hear()` sits in front of it and works out what kind of search it is: foods, a question with a food in it, a question with none, a diet word the records can't answer, or something too vague to search.

`node find.test.mjs` checks both. It builds a search from every name, word and published size, puts every diet word beside every food, then reads `find.cases.txt` and `hear.cases.txt`. When someone types something that goes wrong, add it to `hear.cases.txt` first. Run the test after any change to `../items.json` or `../find.ts`.
