# How the pictures are made

The steel is drawn: trays, cans, cartons, containers, the cold store and the name plate are modeled and lit in code. The food is photos of real food, cut out and set into the drawn steel. No generated image goes in. The photos aren't the business's own, and the footer says so.

- `geometry.swift`: distance fields to meshes, and the tray itself
- `can.swift`: an open 10 lb. size can, empty
- `stores.swift`: the letters pressed into the trays, the cold store, the two open containers, the shelf of closed cans and the name plate
- `kernel.metal`: the path tracer and the surface of each material, under one warm light from the upper left
- `main.swift`: loads `../tray.json`, renders, and writes PNGs
- `set.py`: matches each photo's light and color to the tray, then adds contact shadows, thrown shadows and a hint of the food's color in the steel. Oatmeal, popcorn and the open cans are filled to the wall with one uncut photo. `crisp` deepens the shadows between the oats so they don't read as one pale patch
- `trace.mjs`: the flat version a build shows when the finished pictures are missing

`../tray.json` holds the compartments and the pressed letters for the renderer and the page alike. Change a compartment there and its foods need setting again.

1. `./draw.sh <output>` needs a Mac with Metal and takes about ten minutes. For a quick look, compile as in the script and pass fewer samples: `pp-art . out 40 1.5 desktop/tray`.
2. `python set.py <cutouts> <output>` needs OpenCV and NumPy. The cutouts, the photos they came from, and each one's page, author and license are kept with the site's private sources, not here.
3. Convert the PNGs to WebP under the private `assets-src/art/`, then run `npm run images -- pacific-produce`.
4. `node trace.mjs <output>` updates `traced.json`.

## The search

`../find.ts` decides what the food list answers, in this order:

1. Foods to leave out, allergies and diets are read by the shared `src/kit/diet.ts`. Those never bring up a food. `LABEL` covers what that file leaves to each site: fat, sugar, salt, and anything only a label could answer.
2. Printed claims, like "96% fat-free" and "25% less salt", find the lines that print them.
3. `find()` matches the rest to names, sizes and states. A search about price, delivery or containers with no food in it is a question.

`message()` writes the draft. When the row already says everything typed, it's one plain question. Otherwise it's their text exactly as typed, with "Can you help with this?" under a few loose words. It never rewrites what someone typed.

`node find.test.mjs` builds searches from every name, word and size in `../items.json`, tries every ingredient word in 24 ways of leaving it out, checks that no typed word is lost from the draft, then reads `find.cases.txt` and `hear.cases.txt`. Each line of `hear.cases.txt` is `search = kind | matches ~ close | missing words`. When a search goes wrong, add it there first. If the shared reader misreads a food to leave out, fix it there, not here.
