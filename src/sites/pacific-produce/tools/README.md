# How the pictures are made

The steel is drawn: trays, cans, cartons, containers, the cold store and the name plate are modeled and lit in code. The food is photos of real food, cut out and set into the drawn steel. No generated image goes in. The photos aren't the business's own, and the footer says so.

- `geometry.swift`: distance fields to meshes, and the tray itself
- `can.swift`: an open 10 lb. size can, empty
- `stores.swift`: the letters pressed into the trays, the cold store, the two open containers, the shelf of closed cans and the blank name plate (the name on it is live type)
- `kernel.metal`: the path tracer and the surface of each material, under one warm light from the upper left
- `main.swift`: loads `../tray.json`, renders, and writes PNGs
- `set.py`: matches each photo's light and color to the tray, then adds contact shadows, thrown shadows and a hint of the food's color in the steel. Only the open cans are filled to the wall
- `trace.mjs`: the flat version a build shows when the finished pictures are missing

`../tray.json` holds the compartments and the pressed letters for the renderer and the page alike. Change a compartment there and its foods need setting again.

1. `./draw.sh <output>` needs a Mac with Metal and takes about ten minutes. For a quick look, compile as in the script and pass fewer samples: `pp-art . out 40 1.5 desktop/tray`.
2. `python set.py <cutouts> <output>` needs OpenCV and NumPy. The cutouts, the photos they came from, and each one's page, author and license are kept with the site's private sources, not here.
3. Convert the PNGs to WebP under the private `assets-src/art/`, then run `npm run images -- pacific-produce`.
4. `node trace.mjs <output>` updates `traced.json`.

## The search

`../find.ts` decides what the food list answers, in this order:

1. Foods to leave out, allergies and diets are read by the shared `src/kit/diet.ts`. Those never bring up a food. `LABEL` covers what that file leaves to each site: fat, sugar, salt, and anything only a label could answer.
2. Any other "no" is one nobody here can read, so nothing is listed and the page offers Ask. The kit's `saysNo` and `ALSO_NO` find those. `ABOUT_THE_ORDER` holds the ones that say no to nothing on the list, like "no substitutions".
3. Printed claims, like "96% fat-free" and "25% less salt", find the lines that print them.
4. `find()` matches the rest to names, sizes and states. A search about price, delivery or containers with no food in it is a question.

The question box holds exactly what they typed, a food's own name included (`../ask.tsx`). The plain question is only offered under the box, or opens it when they typed nothing. `leftover` says the rows don't account for every word or number typed, and `several` says there's more than one food. Either one puts the Ask button above the rows. An order is split at line breaks, commas, "and", "&", "+", each new amount, and where a second listed name begins. A part that finds nothing is tried again with only its food words, and if it still finds nothing it goes in `unlisted`, which the page prints as "Also in your question". `leftOut` keeps a food they ruled out ("omit", "avoid", "nothing with") off the page, and "carrots, no celery" shows the carrots only when both are fresh. The page never says "match".

A new way to rule a food out goes in `no.cases.txt`, which the test tries with twelve foods, spelled right and a letter off.

`node find.test.mjs` builds searches from every name, word and size in `../items.json`, tries every ingredient word in the ways people leave it out, puts every food in an order with amounts, dates and a second food, then reads `find.cases.txt`, `hear.cases.txt` and `orders.cases.txt` (whole orders: `order = the first names of its foods | the words named as not found`). Each line of `hear.cases.txt` is `search = kind | matches ~ close`. When a search goes wrong, add it there first. If the shared reader misreads a food to leave out, fix it there, not here.
