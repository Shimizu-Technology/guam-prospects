# How the pictures are made

The steel is drawn: trays, cans, cartons, containers, the cold store and the name plate are modeled and lit in code. The food is photos of real food, cut out and set into the drawn steel. No generated image goes in. The photos aren't the business's own, and the footer says so.

- `geometry.swift`: distance fields to meshes, and the tray itself
- `can.swift`: an open 10 lb. size can, empty
- `stores.swift`: the letters pressed into the trays, the cold store, the two open containers, the shelf of closed cans and the name plate
- `kernel.metal`: the path tracer and the surface of each material, under one warm light from the upper left
- `main.swift`: loads `../tray.json`, renders, and writes PNGs
- `set.py`: matches each photo's light and color to the tray, then adds contact shadows, thrown shadows and a hint of the food's color in the steel. Popcorn and the open cans are filled to the wall with one uncut photo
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

`message()` is the draft: exactly what they typed, with nothing added. Only an item's own name, or an empty search, gets the plain question instead. `leftover` says the rows don't account for every word or number typed, and `several` says there's more than one food. Either one puts the Ask button above the rows. The page never says "match".

`node find.test.mjs` builds searches from every name, word and size in `../items.json`, tries every ingredient word in the ways people leave it out, puts every food in an order with amounts, dates and a second food, checks that the draft is what was typed, then reads `find.cases.txt` and `hear.cases.txt`. Each line of `hear.cases.txt` is `search = kind | matches ~ close`. When a search goes wrong, add it there first. If the shared reader misreads a food to leave out, fix it there, not here.
