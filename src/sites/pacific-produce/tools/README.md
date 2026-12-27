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

`../order.ts` reads the shape of an order and `../find.ts` decides what the food list answers, in this order:

1. A search that names a place ("seafood from asia", "US beef") is taken out first by `../places.ts`. No row prints where a food is from, so none is ever a match for it. The page gives the main line the company publishes. Other foods in the same order still show.
2. `../wording.ts` puts a few wordings into words the list knows: "romas" are tomatoes, "mixed bell peppers" are all four colors, "sause" is sauce, "bacon's a pass" is a no, and "NO: corn / YES: carrots, celery" is two lists. It's for matching only. What gets sent is always the buyer's own words.
3. Chat that says nothing about the food goes next (`CHAT`): "its Rosa from the snack bar", "call me back", "hold 2 cases for me". Then headings come off: "Lunch:", "PO 1123", "Item 1", a row of column names. A word before a colon stays when it's a food. " / " splits two foods, and #10 is a can. Brands come off the food, spelled right or a letter off (`../brands.ts`), except where the same words hold a "no". They set `brand`, and the page asks Pacific Produce to confirm it.
4. "One" and "ones" become the food just named (`../ones.ts`): "peppers but not the red ones", "no frozen carrots, fresh ones". When nobody can tell which food that is, nothing is listed.
5. What they swap away or want none of comes out: "substitute turkey for pork", "bananas x0". Then every "no", carried through commas, "and" and "or" to the end of the line, the sentence or the next amount. A refused word is read against every row it could mean, so "no orange" beside bell peppers is the orange pepper. "Fresh only" and "no frozen" take the other kinds off the close rows too.
6. With something refused, that food comes off and the rest stays. When what they refused might be inside a food they want (an allergen, pork, onion, sugar), only produce, plain frozen vegetables and brown rice are still shown, because they are only what they're called, and the made ones are named instead ("You also asked for bacon"). Mixed and processed foods that may hold it (`MAY_HOLD`) go in `held`, and the page names those too. An allergy, a diet or a word that sounds like one shows nothing, and sets `diet`, which is the only time the page says it can't tell from here. Turning down one whole food for another ("I don't want turkey, just ham") isn't about ingredients, so the other food is shown. If that still can't be read, `eachSaid` in `../order.ts` looks for one plain yes or no per food ("lose the celery, keep the carrots").
7. What's left goes through the kit: `dietRequest`, then `saysNo` (with `ALSO_NO` for a few wordings it doesn't know), then `unsureWords`. The last one finds sentences that aren't a plain search or order. Those set `unsure`, and the page shows no row until they tap "Show what we matched". `plainPart` decides what that may list: only the parts of the order that read plainly on their own (`partsToShow` in the kit). A part with the doubt in it is out, and so is every row it names. When the doubt could be about any part ("2 cs bacon, rethinking it"), there's no button, only Ask. Don't add new "no" wordings here. The kit reads our letters only, so any other script or an unfriendly picture ("なし", 🤢) sets `unsure` here too. The kit also reads the shape of a plain ask, so a word it doesn't know rarely holds one back. Don't grow `SCENE`: tell whoever keeps the kit.
8. Printed claims, like "96% fat-free" and "25% less salt", find the lines that print them. "Lean", "low fat" and "healthy" only bring up the lines printed "10% less fat", as close ones.
9. `find()` matches the rest to names, sizes and states. A search about price, delivery or containers with no food in it is a question.
10. Last, `answered` takes every row they turned down out of the matches, the close ones and the exact ones, whatever step let it in.

`exact` holds the rows that say everything typed about that food, amounts aside. Those are "Item" in the message, and the others are "Closest item listed". A part of an order with no row goes in `unlisted`, which the page prints as "Not on this list: eggs, toast". The question box holds exactly what they typed (`../ask.tsx`). `leftover` says the rows don't account for every word or number typed, and `several` says there's more than one food. Either one puts the Ask button above the rows. A word the kit knows from ordinary talk ("tournament", "maybe") is never named as a food, and neither is a food that's on the list. The page never says "match" before they ask to see it.

All of this is about 90 KB zipped, so `../reader.ts` loads it by itself when someone reaches for the search box (`../useReader.ts`). The box never waits for it. If it can't load, the page offers Ask with their words in it.

`node find.test.mjs` builds searches from every name, word and size in `../items.json`, tries every ingredient word in the ways people leave it out, puts every food in an order with amounts, dates and a second food, then swaps and zeroes every row, tries every color and cut with "no" and "and", refuses every food alone and in pairs, tries every kind with "not the X ones" and "X only", checks every brand with a letter wrong and every food with a place in front, and reads the `*.cases.txt` files. `find.cases.txt` and `hear.cases.txt` are single searches, and `orders.cases.txt` holds whole orders (`order = the first names of its foods | the words named as not found`). Each line of `hear.cases.txt` is `search = kind | matches ~ close`. When a search goes wrong, add it there first. If the shared reader misreads a food to leave out, fix it there, not here.
