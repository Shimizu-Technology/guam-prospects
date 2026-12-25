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
const { outputFiles } = await build({ entryPoints: [path.join(site, "find.ts")], bundle: true, format: "esm", write: false });
const { findItems, namedBrand } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);
const { items } = JSON.parse(fs.readFileSync(path.join(site, "catalog.json"), "utf8"));

/** What's typed, and what the first result has to be. null: nothing should come up. "brand": PDC names it, with no items. Third: where cutting has to lead. */
const TRIES = [
  ["m&m", /M&M/], ["m&ms", /M&M/], ["rib eye", /Ribeye/], ["rib-eye", /Ribeye/], ["jalapeño", /Jalapeno/], ["jalepeno", /Jalapeno/],
  ["avacado", /Avocado/], ["tomatoe", /Tomato/], ["brocolli", /Broccoli\b/], ["brocoli", /Broccoli\b/], ["chiken", /Chicken/], ["rasberry", /Raspberry/],
  ["aspargus", /Asparagus/], ["strawbery", /Strawberr/], ["bannana", /Banana/], ["galungong", /Galunggong/], ["lapulapu", /Lapu Lapu/], ["rabbitfish", /Rabbit Fish/],
  ["timtam", /Tim Tam/], ["king's", /King's Hawaiian/], ["eggs", /Eggs/], ["t-bone", null], ["fries", null], ["french fries", null],
  ["napa", /Cabbage Chinese/], ["napa cabbage", /Cabbage Chinese/], ["kalamansi", /Calamansi/], ["dinanche", /Denanche/], ["siganid", /Rabbit Fish/],
  ["scallion", /Onion Green/], ["scallions", /Onion Green/], ["burger", /Patties/], ["beef patty", /Patties/], ["chicken wings", /Wings|Drumette/], ["drumettes", /Drumette/],
  ["milk-bone", "brand"], ["Milk Bone", "brand"], ["meow mix", "brand"], ["boss coffee", "brand"], ["suntory", "brand"], ["milk", /Cal Sunshine Homogenized Milk/],
  ["shrimp 16/20", /Shrimp 16\/20/], ["shrimp", /Shrimp/], ["pork belly", /Pork Belly/], ["bok choy", /Bokchoy/], ["green beans", /Beans/], ["oxtail", /Oxtail/], ["ox tail", /Oxtail/],
  ["rice 50 lb", /Calrose/], ["russet potatoes", /Potato Russet/], ["romaine", /Romaine/], ["mahi mahi", /Mahi/], ["hot dogs", /Franks/], ["ny strip", /Striploin/],
  ["corn on the cob", /Corn on the Cob/], ["ice cream gallon", /Ice Cream/], ["portion mayo", /PC Mayonnaise/], ["sherbert", /Sherbet/], ["portabella", /Portobello/], ["prime hydration", /Hydration/],
  ["bananas", /Bananas/], ["coconut water", /Coconut Water/], ["violet crumble", /Violet Crumble/], ["pork spareribs", /Spareribs/], ["coca cola", null], ["truffle oil", null], ["beer", null], ["spam", null], ["clams", null], ["milkfish", null],
  ["chicken thighs", /^(?!Ground).*Thigh/], ["thighs", /^(?!Ground).*Thigh/], ["wings", /Party Wings|Midjoint/], ["prime", /^PRIME/], ["oj", /Pure Orange Juice/], ["orange juice", /Orange Juice/],
  ["heavy cream", /Whipping Cream/], ["sushi rice", /Calrose/], ["pet food", "brand"], ["dog food", "brand"], ["cat food", "brand"], ["cheese slices", /American Cheese/], ["sliced cheese", /Cheese/],
  ["oat milk", /Oat Milk/], ["chocolate milk", null], ["pork wings", /Pork Shank/], ["ground chicken", /Ground Chicken/], ["prime pork", /Seaboard/],
  // Round 3: the way restaurants, stores and caterers type. "flavor": there's no plain one, and the list says so.
  ["butter", "flavor"], ["bacon", "flavor"], ["sour cream", "flavor"], ["sugar", "flavor"], ["salt", "flavor"], ["honey", "flavor"], ["peanut butter", "flavor"], ["coconut", "flavor"], ["tortillas", "flavor"],
  ["ham", /Ham Hocks|Chopped Ham/], ["chopped romaine", /Romaine/, /romaine.*how=dice/], ["shredded cabbage", /Cabbage/, /how=shred/], ["sliced onions", /Onion/, /how=shred/], ["diced onion", /Onion/, /how=dice/],
  ["shredded lettuce", /Lettuce/, /how=shred/], ["peeled garlic", /^Garlic/, /how=trim/], ["peeled potatoes", /Potato/, /how=trim/], ["sliced mushrooms", /Mushroom/, /how=shred/], ["diced tomatoes", /Tomato/, /how=dice/],
  ["diced jalapenos", /Jalapeno/, /how=dice/], ["cole slaw", /Cabbage/, /how=shred/], ["cubed beef", /Beef/, /how=dice/], ["ground chuck", /Chuck/, /how=grind/], ["burger blend", /Ground Beef/, /how=grind/], ["ground beef 80/20", /Ground Beef/],
  ["diced chicken", /Diced/, /breast/], ["ribeye", /Ribeye/, /ribeye/], ["romaine", /Romaine/, /romaine/], ["duck", /Duck/, /Duck/], ["chicken breast", /Chicken Breast/, /breast/], ["pork loin", /Pork Loin/, /loin/], ["pork shoulder", /Pork Butt/, /butt/],
  ["kalbi", /Short Ribs/], ["steak", /Ribeye|Striploin/], ["sliced turkey", /Turkey/], ["turkey breast", /Turkey/], ["lamb chops", /Lamb/], ["wings 40 lb", /Wings/], ["whole chicken", /Whole Fryer/], ["leg quarters", /Leg Quarters/], ["boneless thighs", /Thighs Boneless/, /thighs, boneless/],
  ["whole milk", /Homogenized/], ["2% milk", /Reduced Fat Milk/], ["almond milk", /Oat Milk/], ["case of eggs", /Eggs/], ["cheese", /Lucerne .*(Cheese|Cheddar)/], ["cheddar", /Cheddar/], ["shredded cheese", /Cheese/], ["yogurt", /Yogurt/], ["cream", /Whipping Cream/],
  ["strawberries", /Strawberry/], ["frozen fruit", /Frozen/], ["frozen vegetables", /Mity Fresh/], ["fresh fruit", /Apple/], ["vegetables", /Asparagus/], ["melon", /Cantaloupe/], ["herbs", /Basil/], ["chili", /Pepper/], ["carrots", /^Carrots/], ["garlic", /^Garlic/], ["lemon", /^Lemon/], ["orange", /^Orange/], ["mint", /^Mint/], ["corn", /Corn on the Cob/],
  ["hot sauce", /Hot Sauce/], ["mayo", /Mayonnaise/], ["ketchup packets", /Ketchup/], ["soy sauce", /Soy Sauce/], ["ranch", /Ranch/], ["burger buns", /Hamburger/], ["hot dog buns", /Hamburger/], ["sliced bread", /Bread/], ["bagels", /Bagels/],
  ["ahi", /Tuna/], ["fresh fish", /Hasa Hasa/], ["lobster tails", /Lobster Tail/], ["peeled shrimp", /PND/], ["head on shrimp", /Head On/], ["scallops", null], ["beef bones", null], ["salmon", null], ["squid", null],
  ["coffee", /Coffee/], ["iced coffee", /Coffee/], ["lemonade", /OKF .*Lemonade/], ["water", /Coconut Water/], ["energy drink", null], ["sprite", null], ["juice", /Juice/], ["chips", /Chips/], ["potato chips", /Chips/], ["chocolate", /Musketeers/], ["gallon ice cream", /1 gal/], ["popsicles", /Popsicle/],
  ["flour", null], ["olive oil", null], ["cooking oil", null], ["napkins", null], ["paper towels", null], ["to go boxes", null], ["jasmine rice", null], ["noodles", null], ["tofu", null], ["kimchi", null], ["cucumber", null], ["parmesan", null],
];

if (process.argv.length > 2) TRIES.splice(0, Infinity, ...process.argv.slice(2).map((typed) => [typed, /./]));

let wrong = 0;
for (const [typed, want, wantCut] of TRIES) {
  const { list, close, flavorOnly, cut, asked } = findItems(items, typed);
  const names = list.map((item) => `${item.brand} ${item.name}${item.pack ? ` [${item.pack}]` : ""}`.trim());
  const brand = namedBrand(typed);
  const ok =
    want === "brand"
      ? Boolean(brand) && !names.length
      : want === null
          ? !names.length && !brand
          : want === "flavor"
            ? Boolean(flavorOnly) && !cut
            : want.test(names[0] ?? "") && !brand && !flavorOnly && (!wantCut || wantCut.test(decodeURIComponent(cut?.[0]?.to ?? "").replaceAll("+", " ")));
  if (!ok) wrong += 1;
  console.log(`${ok ? "ok  " : "WRONG"} ${typed.padEnd(18)} ${String(names.length).padStart(3)}${close ? " close" : ""}${flavorOnly ? " FLAVOR-ONLY" : ""}${asked ? ` ASKED:${asked.what}` : ""}${cut ? ` ->${cut.map((c) => c.base || c.to.split("?")[1] || "meat").join("|")}` : ""}  ${brand ? `named brand: ${brand}` : names.slice(0, 5).join(" · ") || "nothing, offers to ask"}`);
}
console.log(`\n${TRIES.length - wrong} of ${TRIES.length} right`);
process.exit(wrong ? 1 : 0);
