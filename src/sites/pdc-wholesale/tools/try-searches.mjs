#!/usr/bin/env node
/**
 * Runs what chefs and store buyers type through the real search and prints the first results.
 * Exits with an error when a search finds the wrong thing.
 *   node src/sites/pdc-wholesale/tools/try-searches.mjs ["a search" "another"]
 */
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { outputFiles } = await build({ stdin: { contents: 'export * from "./find"; export * from "./asks";', resolveDir: site }, bundle: true, format: "esm", write: false });
const { askBrand, askCut, askItem, askSource, change, findItems, namedBrand } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);
const { items } = JSON.parse(fs.readFileSync(path.join(site, "catalog.json"), "utf8"));

/** In these, nothing is listed and nothing may be counted. What's near goes under its own heading. */
const name = (want) => ({ near: want, why: "name" });
const close = (want) => ({ near: want, why: "close" });
const size = (want) => ({ near: want, why: "size" });
const ITEM = "Is this available, and what’s the case price?";

/**
 * What's typed, and what the first result has to be. null: nothing comes up. "brand": PDC names it, with no items.
 * Third: where cutting has to lead, or { not, says, asks }: what may not be counted, and what the message has to say.
 */
const TRIES = [
  ["m&m", /M&M/], ["m&ms", /M&M/], ["rib eye", /Ribeye/], ["rib-eye", /Ribeye/], ["jalapeño", /Jalapeno/], ["jalepeno", /Jalapeno/],
  ["avacado", /Avocado/], ["tomatoe", /Tomato/], ["brocolli", /Broccoli\b/], ["brocoli", /Broccoli\b/], ["chiken", /Chicken/], ["rasberry", /Raspberry/, { not: /Topps/ }],
  ["aspargus", /Asparagus/], ["strawbery", /Strawberr/, { not: /Yogurt|Gum/ }], ["bannana", /Banana/], ["galungong", /Galunggong/], ["lapulapu", /Lapu Lapu/], ["rabbitfish", /Rabbit Fish/],
  ["timtam", /Tim Tam/], ["king's", /King's Hawaiian/, { not: /Mushroom|Bar/ }], ["eggs", /Eggs/], ["t-bone", null], ["fries", null], ["french fries", null],
  ["napa", /Cabbage Chinese/], ["napa cabbage", /Cabbage Chinese/], ["kalamansi", name(/Calamansi/)], ["dinanche", /Denanche/], ["siganid", /Rabbit Fish/],
  ["scallion", /Onion Green/], ["scallions", /Onion Green/], ["burger", /Patties/], ["beef patty", /Patties/], ["chicken wings", /Wings|Drumette/], ["drumettes", /Drumette/],
  ["milk-bone", "brand"], ["Milk Bone", "brand"], ["meow mix", "brand"], ["boss coffee", "brand"], ["suntory", "brand"], ["milk", /Cal Sunshine Homogenized Milk/],
  ["shrimp 16/20", /Shrimp 16\/20/], ["shrimp", /Shrimp/], ["pork belly", /Pork Belly/], ["bok choy", /Bokchoy/], ["green beans", /Beans/], ["oxtail", /Oxtail/], ["ox tail", /Oxtail/],
  ["rice 50 lb", /Calrose/], ["russet potatoes", /Potato Russet/], ["romaine", /Romaine/], ["mahi mahi", /Mahi/], ["hot dogs", /Franks/], ["ny strip", /Striploin/],
  ["corn on the cob", /Corn on the Cob/], ["ice cream gallon", /Ice Cream/], ["portion mayo", /PC Mayonnaise/], ["sherbert", /Sherbet/], ["portabella", /Portobello/], ["prime hydration", /Hydration/],
  ["bananas", /Bananas/], ["coconut water", /Coconut Water/], ["violet crumble", /Violet Crumble/], ["pork spareribs", /Spareribs/], ["coca cola", null], ["truffle oil", null], ["beer", null], ["spam", null], ["clams", null], ["milkfish", null],
  ["chicken thighs", /^(?!Ground).*Thigh/], ["thighs", /^(?!Ground).*Thigh/], ["wings", /Party Wings|Midjoint/], ["prime", /^PRIME/], ["oj", /Pure Orange Juice/], ["orange juice", /Orange Juice/],
  ["heavy cream", /Whipping Cream/], ["sushi rice", close(/Calrose/)], ["pet food", "brand"], ["dog food", "brand"], ["cat food", "brand"], ["cheese slices", /American Cheese/], ["sliced cheese", /Cheese/],
  ["oat milk", /Oat Milk/], ["chocolate milk", null], ["pork wings", /Pork Shank/], ["ground chicken", /Ground Chicken/], ["prime pork", /Seaboard/],
  ["butter", name(/./)], ["bacon", name(/./)], ["sour cream", name(/./)], ["sugar", name(/./)], ["salt", name(/./)], ["honey", name(/./)], ["peanut butter", name(/./)], ["coconut", name(/./)], ["tortillas", name(/./)],
  ["ham", /Ham Hocks|Chopped Ham/], ["chopped romaine", /Romaine/, /romaine.*how=dice/], ["shredded cabbage", /Cabbage/, /how=shred/], ["sliced onions", /Onion/, /how=shred/], ["diced onion", /Onion/, /how=dice/],
  ["shredded lettuce", /Lettuce/, /how=shred/], ["peeled garlic", /^Garlic/, /how=trim/], ["peeled potatoes", /Potato/, /how=trim/], ["sliced mushrooms", /Mushroom/, /how=shred/], ["diced tomatoes", /Tomato/, /how=dice/],
  ["diced jalapenos", /Jalapeno/, /how=dice/], ["cole slaw", /Cabbage/, /how=shred/], ["cubed beef", /Beef/, /how=dice/], ["ground chuck", /Chuck/, /how=grind/], ["burger blend", /Ground Beef/, /how=grind/], ["ground beef 80/20", /Ground Beef/],
  ["diced chicken", /Diced/, /breast/], ["ribeye", /Ribeye/, /ribeye/], ["romaine", /Romaine/, /romaine/], ["duck", /Duck/, /Duck/], ["chicken breast", /Chicken Breast/, /breast/], ["pork loin", /Pork Loin/, /loin/], ["pork shoulder", /Pork Butt/, /butt/],
  ["kalbi", /Short Ribs/, /^\S*item=Beef short ribs$/], ["steak", /Ribeye|Striploin/], ["sliced turkey", close(/Turkey/)], ["turkey breast", close(/Turkey/)], ["lamb chops", close(/Lamb/)], ["wings 40 lb", /Wings/], ["whole chicken", /Whole Fryer/], ["leg quarters", /Leg Quarters/], ["boneless thighs", /Thighs Boneless/, /thighs, boneless/],
  ["whole milk", /Homogenized/], ["2% milk", /Reduced Fat Milk/], ["almond milk", close(/Oat Milk/)], ["case of eggs", /Eggs/], ["cheese", /Lucerne .*(Cheese|Cheddar)/], ["cheddar", /Cheddar/], ["shredded cheese", close(/Cheese/)], ["yogurt", /Yogurt/], ["cream", /Whipping Cream/],
  ["strawberries", /Strawberry/], ["frozen fruit", /Frozen/], ["frozen vegetables", /Mity Fresh/], ["fresh fruit", /Apple/], ["vegetables", /Asparagus/], ["melon", /Cantaloupe/], ["herbs", /Basil/], ["chili", /Pepper/], ["carrots", /^Carrots/], ["garlic", /^Garlic/], ["lemon", /^Lemon/], ["orange", /^Orange/], ["mint", /^Mint/], ["corn", /Corn on the Cob/],
  ["hot sauce", /Hot Sauce/], ["mayo", /Mayonnaise/], ["ketchup packets", /Ketchup/], ["soy sauce", /Soy Sauce/], ["ranch", /Ranch/], ["burger buns", /Hamburger/], ["hot dog buns", close(/Hamburger|Rolls/)], ["sliced bread", close(/Bread/)], ["bagels", /Bagels/],
  ["ahi", close(/Tuna/)], ["fresh fish", /Hasa Hasa/], ["lobster tails", /Lobster Tail/], ["peeled shrimp", /PND/], ["head on shrimp", /Head On/], ["scallops", null], ["beef bones", null], ["salmon", null], ["squid", null],
  ["coffee", /Coffee/], ["iced coffee", close(/Coffee/)], ["lemonade", /OKF .*Lemonade/], ["water", name(/Coconut Water/)], ["energy drink", null], ["sprite", null], ["juice", /Juice/], ["chips", /Chips/], ["potato chips", close(/Chips/)], ["chocolate", /Musketeers/], ["gallon ice cream", /1 gal/], ["popsicles", /Popsicle/],
  ["flour", null], ["olive oil", null], ["cooking oil", null], ["napkins", null], ["paper towels", null], ["to go boxes", null], ["jasmine rice", close(/Calrose/)], ["noodles", null], ["tofu", null], ["kimchi", null], ["cucumber", null], ["parmesan", null],
  // Third grader's list: whole numbers, words that only sit in a name, and the message each one starts.
  ["rice 5 lb", /Calrose.*8 × 5 lb/, { not: /50 lb|15 lb/ }], ["rice 15lb", /1 × 15 lb/, { not: /50 lb/ }], ["rice 25 lb", size(/Calrose/), { says: /Searched for: rice 25 lb/, asks: /“rice 25 lb”.*in that size/ }], ["rice 500 lb", size(/Calrose/)],
  ["shrimp 30/40", size(/Shrimp/), { says: /Searched for: shrimp 30\/40/ }], ["shrimp 8/12", /8\/12/, { not: /13\/15|16\/20/ }], ["16-20 shrimp", /16\/20/], ["21/25 shrimp", /21\/25/], ["shrimp 20 lb", size(/Shrimp/)],
  ["lemon 115", /Lemon \[115/, { not: /140/ }], ["lemons 140 ct", /Lemon \[140/], ["orange 88", /Orange \[88/, { not: /113/ }], ["russet 70 ct", /Russet \[70/], ["russet 55 ct", /50–60/], ["5x5 tomato", /5x5/, { not: /Roma/ }], ["6x6 tomato", size(/Tomato/)],
  ["ground beef 73/27", /73%/], ["80/20 ground beef", /80%/, { not: /73%/ }], ["90/10 ground beef", size(/Ground Beef/)], ["1 lb ground turkey", /Norbest/], ["chicken thighs 40 lb", /Wayne Farms/, { not: /Tray Pack/ }], ["leg quarters 20 lb", /Tyson/], ["eggs 30 dozen", /Eggs/], ["eggs 15 dozen", size(/Eggs/), { says: /eggs 15 dozen/ }],
  ["half gallon milk", /Homogenized/], ["gallon milk", size(/Homogenized/), { says: /gallon milk/ }], ["milk 64 oz", /Homogenized/], ["3 musketeers", /3 Musketeers/], ["5 gum", /5 Gum/], ["100% orange juice", /100% Orange Juice/], ["coconut water 1 l", /Pulp \[12 × 1 L/, { not: /17\.5/ }], ["30 lb strawberries", /1 × 30 lb/],
  ["chicken", /Chicken/, { not: /Turtle|Heartland|Ice Cream/ }], ["corn", /Corn on the Cob/, { not: /Turtle/ }], ["strawberry", /Strawberry/, { not: /Skittles|OKF|Gum|Yogurt/ }], ["watermelon", /^Watermelon/, { not: /Radish|Gum|OKF/ }], ["orange", /^Orange/, { not: /Bell Pepper|OKF/ }], ["apple", /^Apple/, { not: /Juice|O'Sour/ }], ["grapes", /^Grapes/, { not: /Tomato|Juice/ }],
  ["cherry", name(/Cherry/)], ["cherry tomato", /Tomato Cherry/], ["dragon fruit", /Dragon Fruit/], ["dragon", name(/Dragon/)], ["passion fruit", /Passion Fruit/, { not: /Juicy Fruit/ }], ["rabbit", name(/Rabbit Fish/)], ["oysters", /Oysters Whole/, { not: /Mushroom/ }], ["oyster mushroom", /King Oyster/], ["steak", /Ribeye|Striploin/, { not: /Wasabi/ }],
  ["milk", /Homogenized/, { not: /Oat|Duds|M&M/ }], ["cream", /Whipping/, { not: /Cream Cheese|Ice Cream/ }], ["garlic", /^Garlic/, { not: /Denanche|Heartland/ }], ["tomato", /^Tomato/, { not: /Ketchup/ }], ["bread", /Wheat Bread/, { not: /Garlic Bread/ }], ["fried chicken", name(/Ice Cream|Chicken/)], ["calamansi", name(/Calamansi Hot Sauce/)], ["cookies", /Arnott/, { not: /Lalasweet|Lucerne/ }], ["wings", /Wings/, { not: /Pork/ }], ["pork", /Pork/, { not: /Beef/ }],
  ["duck", /Duck/, { says: /Item: Duck HOFO\nPack: 30 lb \/ 6 ct$/, asks: ITEM }], ["ribeye", /Ribeye/, { says: /^Item: Sukarne Beef Ribeye Frozen$/, asks: /how is it packed/ }], ["scallion", /Onion Green/, { says: /Searched for: scallion/ }], ["2% milk", /Reduced Fat/, { says: /Searched for: 2% milk/, asks: ITEM }], ["ny strip", /Striploin/, { says: /^Item: Beef NY Striploin Chilled$/ }],
  ["tanigue", /Tanigue/, { says: /Order rule: 1 week ahead, 25 lb or more, can be mixed/, asks: /How soon can you get this/ }], ["wahoo", /Tanigue/], ["pork butt boneless 10 cases", /10\+ Cases/, { says: /Pack: Full Case 10\+ Cases/, asks: /fewer than 10 cases/ }], ["sushi rice", close(/Calrose/), { says: /Searched for: sushi rice/, asks: /looking for “sushi rice”.*closest/ }], ["brocolli", /Broccoli/, { says: /^Item: Broccoli Crown$/ }],
  ["king crab", close(/Dungeness/)], ["prime rib", close(/Ribeye/)], ["brown eggs", close(/Eggs/)], ["blue cheese", close(/Chees|Cheddar/)], ["chicken tenders", close(/Nuggets/)], ["whole wheat bread", close(/Wheat Bread/)], ["coffee beans", null], ["black beans", null], ["black pepper", null], ["ground pepper", null], ["root beer", null], ["ginger ale", null], ["ice cubes", null], ["rock salt", null], ["cat litter", null], ["7up", null], ["bacon bits", null], ["rum", null], ["wine", null], ["foil", null], ["gloves", null], ["garlic powder", null], ["fish sauce", null], ["oyster sauce", null], ["tomato paste", null], ["corn starch", null], ["beef jerky", null], ["rice cooker", null], ["milk powder", null], ["chicken broth", null], ["pancake mix", null],
  ["ribeye 10 oz", size(/Ribeye/), /item=Beef ribeye&size=10 oz&for=ribeye 10 oz/], ["sliced onions", /Onion/, /for=sliced onions/], ["whiskas", null], ["tuna steaks", close(/Tuna Loin/)], ["peanut m&ms", /Peanut Candy/], ["sliced ham", close(/Chopped Ham/)], ["beef tenderloin", null], ["prime 500 ml", /PRIME/], ["8/12 shrimp head on", /8\/12 \(Head On\)/], ["mackerel", /Mackerel/], ["orange soda", null], ["gummy bears", null], ["snapper", null], ["red snapper", null], ["pig feet", /Pork Fresh Feet/], ["sweet corn", /Corn on the Cob/, { not: /Turtle/, says: /Searched for: sweet corn/ }], ["sugar free gum", /SF Gum/], ["coconut milk", null], ["iceburg lettuce", /Iceberg/], ["lettuce 24 ct", size(/Lettuce/)], ["10 lb rice", /4 × 10 lb/], ["frozen peas", /Green Peas/],
  ["dog food", "brand", { says: /Brand: Milk-Bone\nSearched for: dog food/, asks: /Which Milk-Bone items/ }], ["truffle oil", null, { says: /Looking for: truffle oil/, asks: /I didn’t see “truffle oil”/ }],
];

/** The cutting form: what's picked, and what the message says. */
const CUTS = [
  ["nothing picked", "meat", [], /^Start with: Not sure yet \(meat\)\nWe want it: Not sure yet$/, /^What would you suggest/],
  ["only an item", "meat", [{ item: "Beef brisket" }], /^Start with: Beef brisket\nWe want it: Not sure yet$/, /^What can you do with this/],
  ["a blend", "meat", [{ item: "Beef brisket" }, { way: "grind" }, { size: "80/20" }, { week: "40 lb" }], /Blend: 80\/20\nA week: 40 lb/, /^Can you do this/],
  ["blend, then portioned", "meat", [{ way: "grind" }, { size: "80/20" }, { way: "portion" }], /^(?![\s\S]*80\/20)[\s\S]*Portioned$/, /./],
  ["own label", "vegetables", [{ item: "Lettuce, romaine" }, { way: "label" }], /Bagged with our label/, /./],
  ["typed words kept", "vegetables", [{ item: "Onions, red", way: "shred", typed: "" }, { typed: "sliced onions" }, { size: "1/4 inch" }], /Searched for: sliced onions/, /./],
  ["typed words dropped with the item", "vegetables", [{ item: "Onions, red" }, { typed: "sliced onions" }, { item: "Carrots" }], /^(?![\s\S]*sliced)/, /./],
];

const only = process.argv.slice(2);
if (only.length > 0) TRIES.splice(0, Infinity, ...only.map((typed) => [typed]));

const text = (ask) => ask.about.map(([label, value]) => `${label}: ${value}`).join("\n");
const label = (item) => `${item.brand} ${item.name}${item.pack ? ` [${item.pack}]` : ""}`.trim();
let wrong = 0;
for (const [typed, want, extra] of TRIES) {
  const found = findItems(items, typed);
  const { list, near, why, guess, cut, asked } = found;
  const brand = namedBrand(typed);
  const [first] = [...list, ...near];
  const message = brand ? askBrand(typed) : first ? askItem(first, typed, found) : askSource(typed);
  const { not, says, asks } = extra instanceof RegExp || !extra ? {} : extra;
  const link = decodeURIComponent(cut?.[0]?.to ?? "").replaceAll("+", " ");
  const problems = [];
  const need = (ok, problem) => ok || problems.push(problem);
  if (want === "brand") need(brand && !first, "should name the brand");
  else if (want === null) need(!first && !brand, "should find nothing");
  else if (want instanceof RegExp) need(list[0] && want.test(label(list[0])) && !brand, "wrong first result");
  else if (want) need(!list.length && near[0] && want.near.test(label(near[0])) && why === want.why, `should only be near (${want.why})`);
  if (extra instanceof RegExp) need(extra.test(link), `cut link: ${link}`);
  if (not) need(!list.some((item) => not.test(label(item))), `counts ${list.filter((item) => not.test(label(item))).slice(0, 2).map(label).join(", ")}`);
  if (says) need(says.test(text(message)), "message rows");
  if (asks) need(asks instanceof RegExp ? asks.test(message.question) : message.question === asks, "message question");
  // Every message, whatever was typed
  need(/^[A-Z“].*[?.]$/.test(message.question) && !/undefined|  /.test(message.question), "question isn't a sentence");
  need(!/Listed under|Type:/.test(text(message)), "says where they were browsing");
  if (problems.length > 0) wrong += 1;
  const guessed = guess ? ` (${guess})` : "";
  console.log(`${problems.length === 0 ? "ok  " : "WRONG"} ${typed.padEnd(18)} ${String(list.length).padStart(3)}${guessed}${asked ? ` ASKED:${asked.what}` : ""}${cut ? ` ->${cut.map((c) => c.base || "form").join("|")}` : ""}  ${brand ? `named brand: ${brand}` : list.slice(0, 4).map(label).join(" · ") || (near.length > 0 ? "" : "nothing, offers to ask")}${near.length > 0 ? `  || ${why} ${near.length}: ${near.slice(0, 3).map(label).join(" · ")}` : ""}${problems.length > 0 ? `  <<< ${problems.join("; ")}` : ""}`);
  if (problems.length > 0 || only.length > 0) console.log(`       ${text(message).replaceAll("\n", " / ")} / ${message.question}`);
}
for (const [what, kind, steps, says, asks] of only.length > 0 ? [] : CUTS) {
  const message = askCut(kind, steps.reduce(change, { item: "", way: "", size: "", keep: "", week: "", typed: "" }));
  const ok = says.test(text(message)) && asks.test(message.question);
  if (!ok) wrong += 1;
  console.log(`${ok ? "ok  " : "WRONG"} form: ${what}  ${text(message).replaceAll("\n", " / ")} / ${message.question}`);
}
const total = TRIES.length + (only.length > 0 ? 0 : CUTS.length);
if (only.length === 0) console.log(`\n${total - wrong} of ${total} right`);
process.exit(wrong ? 1 : 0);
