#!/usr/bin/env node
/**
 * Builds ../catalog.json from the product list in a research facts.json, which stays outside this repo.
 * Every line was compared with the published catalog pages; the fixes below are what that turned up.
 *
 *   node src/sites/pdc-wholesale/tools/build-catalog.mjs /path/to/facts.json
 *   node scripts/catalog-meta.mjs pdc-wholesale
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const facts = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));

const SHELF = {
  "Produce - Vegetables": "vegetables",
  "Produce - Fruits": "fruit",
  "Produce - Air Flown": "air-flown",
  "Produce - Edible Flowers": "flowers",
  "Grocery - Dairy": "dairy",
  "Frozen - Fruit & Vegetables": "frozen-veg",
  "Frozen - Ready to Heat Meals": "frozen-meals",
  "Frozen - Ice Cream": "ice-cream",
  "Meat - Beef": "beef",
  "Meat - Pork": "pork",
  "Meat - Poultry & Lamb": "poultry",
  Seafood: "seafood",
  "Grocery - Starch & Grains": "rice",
  "Grocery - Seasoning & Spreads": "sauces",
  "Grocery - Bread": "bread",
  "Snacks & Confections - Cookies": "cookies",
  "Snacks & Confections - Chips": "chips",
  "Snacks & Confections - Chocolate": "chocolate",
  "Snacks & Confections - Sugar & Sweet": "candy",
  "Snacks & Confections - Gum & Mints": "gum",
  Beverages: "drinks",
};

/** Keyed by the name (and brand) in the research list. */
const FIXES = {
  // HOFO is how the duck is dressed, not who packs it.
  "Duck HOFO|HOFO": { brand: "" },
  // Volume tiers, printed in the name rather than as a pack size.
  "Pork Butt Boneless (Full Case 10+ Cases)|": { name: "Pork Butt Boneless (Full Case)", pack: "10+ cases" },
  "Pork Spareribs 50cs+|Skiba": { name: "Pork Spareribs", pack: "50+ cases" },
  "Chicken Leg Quarters Pallet|Tyson": { name: "Chicken Leg Quarters (Pallet)", pack: "20#" },
  // Pack sizes that don't fit the rest of their range on the printed page: left for the buyer to ask.
  "Jamocha Almond Fudge|Baskin-Robbins": { pack: "" },
  "Choco Bar|Violet Crumble": { pack: "" },
  // Not a line in the printed catalog: it's on the cases in their own warehouse photo.
  "Premium Bananas|Dole": { shelf: "bananas", note: "Not listed in the printed catalog" },
  "FP Galonggong (Fresh Philippine)|": { name: "Galunggong" },
  "FP Talakitok Fish Travali (Fresh Philippine)|": { name: "Talakitok (Trevally)" },
  "FP Tanigue Wahu (Fresh Philippine)|": { name: "Tanigue (Wahoo)" },
  "FP Lapu Lapu Fish Brown (Fresh Philippine)|": { name: "Lapu Lapu, Brown" },
  "FP Lapu Lapu Fish Red Seniorita (Fresh Philippine)|": { name: "Lapu Lapu, Red Seniorita" },
  "Avocado (Cali./Mex)|": { name: "Avocado (California or Mexico)" },
  "Mango Mex.|": { name: "Mango (Mexico)" },
  "Watermelon Seedless U.S.|": { name: "Watermelon Seedless (U.S.)" },
};

/** "12/16oz" reads as "12 × 16 oz". A pair with no unit ("12/1") stays as printed. */
function tidyPack(pack) {
  const spaced = pack
    .replace(/gm$/, "g")
    .replace(/lbs$/, "lb")
    .replace(/#/g, " lb")
    .replace(/(\d)\s?(ct|oz|kg|g|ml|lb|gal|L|pk|dozen)\b/gi, (_, n, unit) => `${n} ${unit === "L" ? "L" : unit.toLowerCase()}`)
    .replace(/(\d)x(\d)/, "$1 × $2");
  if (!/[a-z]/i.test(spaced)) return spaced;
  return spaced.replace(/^(\d+)\/(\d+)-([\d.]+ \w+)$/, "$1 × $2 × $3").replace(/^(\d+)\/(\d)/, "$1 × $2").replace(/(\d)-(\d)/, "$1–$2");
}

const items = facts.products.map((p, i) => {
  const fix = FIXES[`${p.name}|${p.brand}`] ?? {};
  let shelf = fix.shelf ?? SHELF[p.category];
  if (!shelf) throw new Error(`No shelf for ${p.category}`);
  let { name, pack, brand } = { name: p.name, pack: p.pack, brand: p.brand, ...fix };
  let note = fix.note;
  if (/\(Fresh Philippine\)$/.test(p.name)) {
    shelf = "philippine";
    name = name.replace(/^FP /, "").replace(/ \(Fresh Philippine\)$/, "");
    pack = "";
    note = "Fresh, 1 week ahead";
  }
  if (shelf === "drinks" && p.brand.startsWith("The Homegrown")) shelf = "juice";
  brand = brand.replace(/^Kings Hawaiian$/, "King's Hawaiian");
  pack = tidyPack(pack);
  return { id: i + 1, name, brand, pack, category: shelf, ...(note ? { note } : {}) };
});

const seen = new Map();
for (const item of items) {
  const key = [item.brand, item.name, item.pack].join("|").toLowerCase();
  if (seen.has(key)) throw new Error(`Listed twice: ${key} (${seen.get(key)} and ${item.id})`);
  seen.set(key, item.id);
}

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../catalog.json");
const body = items.map((item) => `  ${JSON.stringify(item)}`).join(",\n");
fs.writeFileSync(out, `{\n "importedAt": "${facts.checked}",\n "items": [\n${body}\n ]\n}\n`);
console.log(`${items.length} items`);
