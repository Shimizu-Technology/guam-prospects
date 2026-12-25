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

/** What's typed, and what the first result has to be. null: nothing should come up. "brand": PDC names it, with no items. */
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
  ["oat milk", /Oat Milk/], ["chocolate milk", /./], ["pork wings", /Pork Shank/], ["ground chicken", /Ground Chicken/], ["prime pork", /Seaboard/],
];

if (process.argv.length > 2) TRIES.splice(0, Infinity, ...process.argv.slice(2).map((typed) => [typed, /./]));

let wrong = 0;
for (const [typed, want] of TRIES) {
  const { list, close } = findItems(items, typed);
  const names = list.map((item) => `${item.brand} ${item.name}${item.pack ? ` [${item.pack}]` : ""}`.trim());
  const brand = namedBrand(typed);
  const ok = want === "brand" ? Boolean(brand) && !names.length : want === null ? !names.length && !brand : want.test(names[0] ?? "") && !brand;
  if (!ok) wrong += 1;
  console.log(`${ok ? "ok  " : "WRONG"} ${typed.padEnd(18)} ${String(names.length).padStart(3)}${close ? " close" : ""}  ${brand ? `named brand: ${brand}` : names.slice(0, 4).join(" · ") || "nothing, offers to ask"}`);
}
console.log(`\n${TRIES.length - wrong} of ${TRIES.length} right`);
process.exit(wrong ? 1 : 0);
