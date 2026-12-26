/** Every one-word name, with one letter wrong, missing or doubled, still finds its item first. */
import { firstOf, PRODUCTS, searchProducts, sheetFor } from "./load.mjs";

/** One-word brands that start a longer name, and what they should find. */
const BRANDS = { quench: /^quench/, foremost: /^(?:milk|quench|blend|indulgence)/, indulgence: /^indulgence/, freal: /^freal/, mccolls: /^mccolls/, barqs: /^barqs/, powerade: /^powerade/, fanta: /^fanta/, fuze: /^fuze/, vitaminwater: /^vitaminwater/, seagrams: /^seagrams/, coke: /coke/, oreo: /oreo/, cocacola: /coke/, dispensers: /^dispensers/ };
const names = new Map(Object.entries(BRANDS));
for (const p of PRODUCTS) if (/^[A-Za-z]+$/.test(p.name)) names.set(p.name.toLowerCase(), new RegExp(p.name === "Sprite" ? "^sprite" : `^${PRODUCTS.filter((o) => o.name.toLowerCase().includes(p.name.toLowerCase())).map((o) => o.id).join("$|^")}$`));
const LETTERS = "abcdefghijklmnopqrstuvwxyz";

/** These say something else: everyday words are never turned into a brand, and "zreo" is "zero" with two letters swapped. */
const OTHER = new Set("cake cone zreo real bars barks barns santa fume joke poke woke yoke code cole come cope core cove manga stickers".split(" "));

const EVERYDAY = "present parent perfect prevent percent-off basis based bass code come care came cape fair star peace pure sheet share shape grade grace graph battery forest fantasy task doctor whose driving drilling marine cartoon canada boss snap crash prize proper classical matching tower-block chile coal walter alan beast blind blank bend".split(" ").filter((w) => !w.includes("-"));

export function slipTest() {
  let count = 0;
  let missed = 0;
  for (const typed of [...OTHER, ...EVERYDAY]) {
    if (typed === "cake" || typed === "zreo") continue;
    const f = searchProducts(typed);
    if (!firstOf(f)) continue;
    missed += 1;
    console.log(`✗ the everyday word ${typed} became ${firstOf(f).id}`);
  }
  for (const [name, want] of names) {
    const made = new Set();
    for (let i = 0; i < name.length; i += 1) {
      made.add(name.slice(0, i) + name.slice(i + 1));
      made.add(name.slice(0, i + 1) + name.slice(i));
      for (const l of LETTERS) made.add(name.slice(0, i) + l + name.slice(i + 1));
    }
    made.delete(name);
    for (const typed of made) {
      if (OTHER.has(typed)) continue;
      count += 1;
      const f = searchProducts(typed);
      const first = f.items[0] ?? f.close[0];
      if (first && want.test(first.id)) continue;
      missed += 1;
      console.log(`✗ ${typed} for ${name}: ${first?.id ?? f.kind}`);
    }
  }
  console.log(`${count - missed} of ${count} one-letter slips in ${names.size} names find the name`);
  return missed;
}

/** A date never changes the rows, and is never an amount or a size. */
const DATES = ["Jan 15", "January 15", "15 Jan", "15th of January", "Dec 24", "Dec 24, 2026", "12/31", "12/31/2026", "12-24", "by the 5th", "on the 20th", "by May 5", "March 12th", "2026-12-24"];
export function dateTest() {
  let count = 0;
  let wrong = 0;
  const say = (typed, why) => {
    wrong += 1;
    console.log(`✗ ${typed}: ${why}`);
  };
  for (const p of PRODUCTS) {
    const name = p.full ?? p.name;
    for (const date of DATES) for (const before of ["", "3 cases of "]) {
      const typed = `${before}${name} ${date}`;
      count += 1;
      const [with_, without] = [searchProducts(typed), searchProducts(`${before}${name}`)].map((f) => [...f.items, "|", ...f.close].map((x) => x.id ?? x).join());
      if (with_ !== without) say(typed, "the date changes the rows");
      const sheet = sheetFor(p.id, typed);
      if (sheet.about.some(([label]) => label === "Amount")) say(typed, "an amount beside a date");
      if (sheet.question !== typed) say(typed, "not as typed");
    }
  }
  console.log(`${count - wrong} of ${count} searches with a date keep it out of the amount and the rows`);
  return wrong;
}
