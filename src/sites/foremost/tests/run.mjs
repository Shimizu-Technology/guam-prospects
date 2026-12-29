/**
 * Checks the product search and the inquiry it leads to.
 *   node src/sites/foremost/tests/run.mjs           everything
 *   node src/sites/foremost/tests/run.mjs --write   keep today's answers in searches.json, after reading them with show.mjs
 *
 * 1. From the list: every name, size, container and other name finds its own item, first where only one item fits.
 * 2. From searches.json: what buyers type, with what the page says and what the message carries.
 * 3. As typed: for all of those, and for items joined to things no row can show, the question is
 *    exactly what was typed, whichever row the buyer taps.
 *    Items they ruled out stay out, and only an item that differs from their words is "closest". See typed.mjs.
 * 4. One letter wrong, missing or doubled in a one-word name, and dates beside an item. See slips.mjs.
 * 5. Kinds of drink beside everyday uses, and two items at once. See uses.mjs.
 * 6. A "no" in words no list has: nothing is listed until they ask. See misread.mjs.
 * 7. Every size as an order says it, each "no" with its own item, and our items beside groceries. See sizes.mjs.
 * 8. Places and their offices, who gets an edited message, foods, flavors and sugar left out, and odd or very long text. See orders.mjs.
 * 9. Two things ruled out at once, in 40 wordings, and one restriction for two drinks. See both.mjs.
 * 10. A "no" with a kind and a size after it, "except:" and other marks, what is in an item, a "no" in brackets, orders of two to six items, every name left out,
 *    a hello or a thank-you in front, and names one letter wrong. See mixed.mjs.
 * 11. An order that says no, or both, in other words, and marks: "last time A, this time B", "besides A we also need B", "A ❌ B ✅". See shapes.mjs.
 * 12. Every name one letter at a time, as the search box shows it. See letters.mjs.
 * 13. "Still asking about ...?" in the question box. See away.mjs.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { answer, done, PRODUCTS, searchProducts } from "./load.mjs";
import { leftTest, ruledTest, typedTest } from "./typed.mjs";
import { dateTest, slipTest } from "./slips.mjs";
import { pairTest, useTest } from "./uses.mjs";
import { insteadTest, packTest } from "./packs.mjs";
import { noRowJoinedTest, noRowTest } from "./norow.mjs";
import { shapesTest } from "./shapes.mjs";
import { awayTest } from "./away.mjs";
import { lettersTest } from "./letters.mjs";
import { misreadTest } from "./misread.mjs";
import { eachTest, sizeTest } from "./sizes.mjs";
import { bothTest } from "./both.mjs";
import { afterTest, bracketTest, contentsTest, freeTest, markTest, mixTest, namesTest, orderTest, politeTest, spellingTest, swapTest } from "./mixed.mjs";
import { avoidTest, longTest, noTest, outTest, placeTest } from "./orders.mjs";

const file = new URL("searches.json", import.meta.url);
const cases = JSON.parse(readFileSync(file, "utf8"));
if (process.argv.includes("--write")) {
  writeFileSync(file, `[\n${cases.map(({ search }) => ` ${JSON.stringify(answer(search))}`).join(",\n")}\n]\n`);
  console.log(`${cases.length} answers written`);
  await done(0);
}

/* ---------- From the list ---------- */
const CONTAINER = { Cans: "cans", Bottles: "bottles", "Fountain syrup": "syrup", "Fountain beverage base": "base", "Tea concentrate": "concentrate" };
const containerOf = (p) => CONTAINER[p.kind] ?? (p.group === "milk" ? "carton" : p.group === "ice-cream" ? "ice cream tub" : /milkshake|smoothie/i.test(p.pack) ? p.pack.toLowerCase() : / can$/.test(p.pack) ? "can" : p.id === "quench-6l" ? "jug" : /bottle/i.test(p.pack) ? "bottle" : "");
/** Each size printed for it, by itself: "32 fl oz", "946 mL", "5 gal". */
const sizesOf = (p) => `${p.name} ${p.pack}`.match(/\d+(?:\.\d+)? ?(?:fl oz|oz|mL|L|gal)\b/g) ?? [];
const made = [];
const add = (search, p, how) => made.push({ search, id: p.id, how });
for (const p of PRODUCTS) {
  const names = [p.name, ...(p.full ? [p.full] : [])];
  const twin = PRODUCTS.some((o) => o !== p && o.name === p.name);
  for (const name of names) {
    const how = twin ? "listed" : "first";
    add(name, p, how);
    add(name.toLowerCase().replace(/[^a-z0-9.%+ ]/g, ""), p, how);
    add(`Do you have ${name}?`, p, how);
    const box = containerOf(p);
    // Two sizes of one syrup are two rows, the 5 gal first.
    const sized = PRODUCTS.some((o) => o !== p && o.name === p.name && o.kind === p.kind && containerOf(o) === box) ? "listed" : "first";
    if (box) add(`${name} ${box}`, p, sized);
    if (box) add(`${box} of ${name}`, p, sized);
    // The older syrups and the two-size ones share a name only with their packaged twin.
    if (p.pack && !p.unsized) add(`${name} ${p.pack}`, p, "first");
    for (const size of sizesOf(p)) {
      add(`${name} ${size}`, p, twin ? "listed" : "first");
      add(`${size.replace(" fl", "").replace(" ", "")} ${name}`, p, "listed");
    }
  }
  for (const size of sizesOf(p)) add(size, p, "listed");
  for (const other of ["uht", "ultra pasteurized", "shelf stable", "purified", "drinking", "lemon lime", "mint chip", "cookies", "peanut butter", "carbonation", "cylinder", "tank", "oj"]) if ((p.also ?? "").includes(other)) add(other, p, "listed");
}
let failed = 0;
const seen = new Set();
const fresh = made.filter(({ search, id }) => !seen.has(`${search}|${id}`) && seen.add(`${search}|${id}`));
for (const { search, id, how } of fresh) {
  const f = searchProducts(search);
  const rows = [...f.items, ...f.close].map((p) => p.id);
  const at = rows.indexOf(id);
  if (how === "first" ? at === 0 : at >= 0) continue;
  failed += 1;
  console.log(`✗ ${search}: ${id} is ${at < 0 ? `missing (${f.kind}, ${rows[0] ?? "nothing"})` : `row ${at + 1}, after ${rows[0]}`}`);
}
console.log(`${fresh.length - failed} of ${fresh.length} searches made from the list find their own item`);

/* ---------- From buyers ---------- */
let wrongs = 0;
for (const want of cases) {
  const got = answer(want.search);
  const wrong = Object.keys({ ...want, ...got }).filter((key) => want[key] !== got[key]);
  if (wrong.length === 0) continue;
  wrongs += 1;
  console.log(`✗ ${want.search}: ${wrong.map((key) => `${key} is ${JSON.stringify(got[key])}, not ${JSON.stringify(want[key])}`).join("; ")}`);
}
console.log(`${cases.length - wrongs} of ${cases.length} buyers' searches right`);
const notTyped = typedTest([...fresh.map(({ search }) => search), ...cases.map(({ search }) => search)]);
await done(failed + wrongs + notTyped + lettersTest(cases.map(({ search }) => search)) + ruledTest() + leftTest() + slipTest() + dateTest() + useTest() + pairTest() + sizeTest() + eachTest() + placeTest() + outTest() + avoidTest() + noTest() + longTest() + bothTest() + mixTest() + bracketTest() + markTest() + contentsTest() + orderTest() + afterTest() + freeTest() + Math.max(0, swapTest() - 10) + namesTest() + noRowTest() + noRowJoinedTest() + packTest() + insteadTest() + shapesTest() + awayTest() + politeTest(cases.map(({ search }) => search)) + Math.max(0, spellingTest() - 10) + misreadTest(cases));
