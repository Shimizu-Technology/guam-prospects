/** A no on a pack, one item in place of another, and "we're good on Coke": what they refused never shows, and what they want does. */
import { firstOf, PRODUCTS, searchProducts } from "./load.mjs";
const DRINKS = ["Coke", "Diet Coke", "Coke Zero", "Cherry Coke", "Caffeine Free Diet Coke", "Sprite", "Sprite Zero", "Fanta", "Fanta Orange", "Fanta Strawberry", "Fanta Grape", "Mello Yello", "Barq's", "root beer", "Fresca", "ginger ale", "Powerade", "Powerade Fruit Punch", "Bodyarmor", "Vitaminwater", "Dasani", "Smartwater", "Topo Chico", "Quench", "water", "Gold Peak", "Fuze Tea", "Minute Maid", "orange juice", "lemonade", "Core Power", "Super Coffee", "Blend iced coffee", "soda", "milk", "whole milk", "1% milk"];
const PACKS = {
  cans: (p) => /\bcans?\b/i.test(p.pack), bottles: (p) => /\bbottles?\b/i.test(p.pack) || p.id === "super-protein", fountain: (p) => p.group === "fountain", "bag in box": (p) => /bag-in-box/i.test(p.pack),
  "2 liter": () => false, gallon: (p) => /\bgal(?:lons?)?\b/i.test(`${p.name} ${p.pack}`), // A gallon pack is four quart cartons, so a no to quarts is a no to it, unless they ask for the gallon.
  quart: (p) => /\bquart\b/i.test(p.name),
};
const quarts = (p) => /\bquart\b/i.test(`${p.name} ${p.pack}`);
const has = (rows, no) => rows.filter((p) => no(p));
const rowsOf = (f) => [...f.items, ...f.close, ...(f.held?.items ?? []), ...(f.held?.close ?? [])];
/** `turn` of `turns` splits the list, so a few can run side by side. */
export function packTest(turn = 0, turns = 1) {
  let wrong = 0;
  let count = 0;
  for (const drink of DRINKS.filter((_, i) => i % turns === turn)) {
    const every = rowsOf(searchProducts(drink));
    for (const [a, inA] of Object.entries(PACKS)) for (const [b, inB] of Object.entries(PACKS)) {
      if (a === b || PACKS[a] === PACKS[b] || (a === "fountain" && b === "bag in box") || (b === "fountain" && a === "bag in box")) continue;
      // A beverage base goes with the bag in box, whatever it comes in.
      const all = b === "bag in box" ? every.filter((p) => p.group !== "fountain") : every;
      for (const search of [`${drink} in ${a} not ${b}`, `${drink} ${a} no ${b}`, `${drink} ${a} not ${b}`, `${drink}, not in ${b}`, `${drink} ${a}, no ${b} please`]) {
        const f = searchProducts(search);
        const rows = rowsOf(f);
        const right = all.filter((p) => inA(p) && !inB(p));
        const only = search.includes("not in");
        const out = only && b === "quart" ? quarts : inB;
        count += 1;
        const why = has(rows, out).length > 0 ? `shows ${has(rows, out)[0].id}` : !only && right.some((p) => !rows.includes(p)) ? `lost ${right.find((p) => !rows.includes(p)).id}` : !only && right.length > 0 && !inA(firstOf(f)) ? `starts with ${firstOf(f).id}` : only && all.some((p) => !out(p) && !rows.includes(p)) ? `lost ${all.find((p) => !out(p) && !rows.includes(p)).id}` : "";
        if (!why) continue;
        wrong += 1;
        console.log(`✗ ${search}: ${why}`);
      }
    }
  }
  console.log(`${count} searches with one pack and not another, ${wrong} wrong`);
  return wrong;
}
const NAMES = { Coke: /^(?:coke|cherry-coke|diet-coke)/, "Diet Coke": /^diet-coke/, "Coke Zero": /^(?:coke-zero|cherry-coke-zero)/, "Cherry Coke": /^cherry-coke/, Sprite: /^sprite/, "Sprite Zero": /^sprite-zero/, Fanta: /^fanta/, Dasani: /^dasani/, Quench: /^quench/, Powerade: /^powerade/, "whole milk": /^milk-whole/, "ice cream": /^indulgence/, "Barq's": /^barqs/ };
const SWAPS = ["swap the A for B", "swap A for B", "switch from A to B", "B instead of A", "replace A with B", "can you swap the A for B please", "replace the A with 3 cases of B", "instead of A send B", "switch A to B"];
const ENOUGH = ["im good on A just the B", "I'm good on A, B please", "we're all good on A, need B", "we're set on A, just B", "we are loaded with A just B", "loaded with A, need B", "we're good on A B only", "just the B, we're good on A", "we're all set on A so just B"];
const BOTH = ["we have enough A and B", "im good on A and B", "we're all good on A or B please", "loaded with A & B", "we're set on A and B for now", "im good on A, B too"];
export function insteadTest() {
  let wrong = 0;
  let count = 0;
  for (const [a, isA] of Object.entries(NAMES)) for (const [b, isB] of Object.entries(NAMES)) {
    if (a === b) continue;
    const want = PRODUCTS.filter((p) => isB.test(p.id));
    // Coke has every Coke in it, so a no to Coke for a Diet Coke is a no to the rest of them.
    const right = want.filter((p) => !isA.test(p.id) || want.every((other) => isA.test(other.id)));
    for (const form of [...SWAPS, ...ENOUGH]) {
      const search = form.replace(/\b[AB]\b/g, (at) => (at === "A" ? a : b));
      const rows = rowsOf(searchProducts(search));
      count += 1;
      const extra = rows.find((p) => !isB.test(p.id) || (isA.test(p.id) && !right.includes(p)));
      const lost = right.find((p) => !rows.includes(p));
      if (!extra && !lost) continue;
      wrong += 1;
      console.log(`✗ ${search}: ${extra ? `shows ${extra.id}` : `lost ${lost.id}`}`);
    }
    // Enough of both is a no to both.
    for (const form of BOTH) {
      const search = form.replace(/\b[AB]\b/g, (at) => (at === "A" ? a : b));
      const shown = rowsOf(searchProducts(search)).find((p) => isA.test(p.id) || isB.test(p.id));
      count += 1;
      if (shown) { wrong += 1; console.log(`✗ ${search}: shows ${shown.id}`); }
    }
    const listed = `5 cs ${a} 3 cs Fresca 0 ${b}`;
    const f = searchProducts(listed);
    count += 1;
    const no = PRODUCTS.filter((p) => isB.test(p.id) && !(isA.test(p.id) && want.every((other) => isA.test(other.id)) === false));
    if (rowsOf(f).some((p) => (b === "Coke" && a !== "Coke" ? isB.test(p.id) && !isA.test(p.id) : no.includes(p))) || !rowsOf(f).some((p) => p.id === "fresca")) { wrong += 1; console.log(`✗ ${listed}`); }
  }
  console.log(`${count} searches with one item in place of another, ${wrong} wrong`);
  return wrong;
}
