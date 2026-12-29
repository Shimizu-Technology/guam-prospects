/** Two things ruled out at once, and one restriction for two drinks. Neither thing is ever a row, here or behind "Show what we matched". */
import { PRODUCTS, searchProducts } from "./load.mjs";

/** K is the kind of thing, X and Y what's left out. The second is the one that used to slip through. */
export const TWO = [
  "K, no X or Y", "K no X please, or Y", "K neither X nor Y", "neither X nor Y, just K", "K besides the X one and the Y one", "K without X flavor or Y", "K except X, Y", "K except X and Y", "K but not X, and not Y", "K with no X or any Y",
  "K, no X kind or Y kind", "K other than X and also Y", "K minus X and minus Y", "K. No X. Or Y.", "K not X nor Y please", "K, please don’t send X or the Y", "K - no X / Y", "K, skip X & Y", "K without X, Y, thanks", "all K but X and Y",
  "K, I don’t want X and I don’t want Y", "K no X at all or Y", "K excluding X (and Y)", "K, hold the X and the Y", "K, not the X ones or the Y ones", "K, anything but X, or Y", "K, leave out X as well as Y", "K, no X and definitely no Y", "K, no X or even Y", "no X and no Y, any other K",
  "K, not X or maybe Y", "K without the X or the Y one", "K, no X thanks, nor Y", "K, no X for us or Y", "K, avoid X plus Y", "K, not X\nor Y", "K, we don’t need X or Y this time", "K except for the X and Y", "K, no X, no Y, thank you", "K, can’t have X or Y",
];
const KIND = { milk: "milk", water: "water", coffee: "coffee", "ice-cream": "ice cream", dairy: "shakes", fountain: "fountain drinks", packaged: "soda", more: "drinks" };
const FLAVORS = { "ice cream": ["vanilla", "chocolate", "strawberry", "rocky road", "mint", "cookies", "banana"], shakes: ["oreo", "snickers", "mint", "vanilla", "chocolate", "mango", "peanut butter", "strawberry"], coffee: ["mocha", "espresso", "cappuccino", "vanilla"], fanta: ["orange", "strawberry", "grape", "pineapple"], soda: ["fanta", "diet coke", "sprite", "coke zero", "barq’s", "root beer", "fresca"], water: ["quench", "dasani", "smartwater", "topo chico", "350 mL", "20 oz"], milk: ["low fat", "gallon", "250 mL"], drinks: ["milk", "water", "coffee", "tea", "juice", "powerade", "coke"] };
/** What a flavor or a brand is in, by name, description or picture. */
const IN = {
  vanilla: /vanilla|super-protein/, chocolate: /chocolate|mocha|super-protein|indulgence-(?:banana|mint|rocky|cookies)|freal-(?:mint|snickers|pb-cup|oreo)/, strawberry: /strawberry/, "rocky road": /rocky/, mint: /mint/, cookies: /cookies|oreo/, banana: /banana/, oreo: /oreo/, snickers: /snickers/, mango: /mango/, "peanut butter": /pb-cup/,
  mocha: /mocha|super-protein/, espresso: /espresso/, cappuccino: /cappuccino/, orange: /orange/, grape: /grape/, pineapple: /pineapple/, fanta: /^fanta/, "diet coke": /^diet-coke/, sprite: /^sprite/, "coke zero": /^coke-zero/, "barq’s": /^barqs/, "root beer": /^barqs/, fresca: /^fresca/, quench: /^quench/, dasani: /^dasani/, smartwater: /^smartwater/, "topo chico": /^topo/, "350 mL": /350/, "20 oz": /20oz|dasani/,
  "low fat": /lowfat/, gallon: /gallon/, "250 mL": /250/, milk: /^milk/, water: /^(?:quench|dasani|smartwater|topo|vitaminwater)/, coffee: /^(?:blend|super)/, tea: /^(?:gold-peak|fuze)/, juice: /^(?:minute-maid|mm-|paradise)/, powerade: /^powerade/, coke: /^coke-(?:fountain|cans)/,
};
const shown = (f) => [...f.items, ...f.close, ...(f.held ? [...f.held.items, ...f.held.close] : [])];

/** One restriction said once, for both. */
const SHARED = [
  ["but no zero", /zero/], [", no zero", /zero/], [" no zero for either please", /zero/], [" - no Zero for either", /zero/], ["; neither one zero", /zero/], [" but not the zero ones", /zero/], [" without any zero sugar drinks", /zero/], [", nothing zero", /zero/],
  [" but no diet", /diet/], [", no diet or zero", /diet|zero/], [", regular only", /diet|zero/], [", both regular only", /diet|zero/], [", just regular", /diet|zero/], [", only the regular ones", /diet|zero/], [", both regular", /diet|zero/],
  [", cans only", /fountain|bottles|packaged|gold-peak|vitaminwater/], [", only cans", /fountain|bottles|packaged/], [", just cans", /fountain|bottles|packaged/], [", both in cans only", /fountain|bottles|packaged/], [" in cans only", /fountain|bottles|packaged/], [", syrup only", /cans|bottles|packaged/], [", fountain only", /cans|bottles|packaged/], [", but only cans", /fountain|bottles|packaged/],
  [", no cans", /cans/], [" but no syrup", /fountain/],
];
const BOTH = [["Coke", "Sprite", "coke-", "sprite-"], ["Sprite", "Coke", "sprite-", "coke-"], ["Coke", "Fanta Orange", "coke-", "fanta-orange"], ["Fanta Strawberry", "Sprite", "fanta-strawberry", "sprite-"]];

/** A caffeine rule covers the whole order. Only what prints Caffeine Free may show. */
const CAFFEINE = [
  "X, no caffeine", "X no caffeine", "X, without caffeine", "X, caffeine free", "X - no caffeine", "X (no caffeine)", "X. No caffeine please.", "no caffeine, X", "no caffeine please: X", "X but no caffeine", "X and Y, no caffeine", "X, Y, no caffeine for either", "5 cases X, 3 cases Y, no caffeine please", "5 cases X\n3 cases Y\nno caffeine", "X, nothing with caffeine",
  "X, we can’t have caffeine", "we can’t have caffeine, X please", "X, I don’t want any caffeine", "X, decaf", "X, decaf please", "X, avoid caffeine", "X for my mom, no caffeine", "X, zero caffeine", "X, no caffiene", "X and Y without any caffeine", "X, uncaffeinated", "X, nothing caffeinated", "X, low caffeine", "X, no caffeine or sugar", "X, no sugar and no caffeine", "X, caffeine-free please", "X, it has to be caffeine free", "X, must be caffeine free", "X, is any of it caffeine free?", "X, not caffeinated", "X, we don’t do caffeine", "X, caffeine free only", "X, no caffeine, 5 cases",
];
const KINDS = ["coke cans", "coke", "Coke Zero", "sprite", "soda", "tea", "coffee", "iced coffee", "milk", "water", "root beer", "ice cream", "f’real shakes", "Super Coffee", "Gold Peak", "drinks", "fountain syrup", "powerade", "juice", "vitaminwater"];
export function caffeineTest(verbose) {
  let count = 0;
  let wrong = 0;
  for (const how of CAFFEINE) for (const [i, x] of KINDS.entries()) {
    const typed = how.replace("X", x).replace("Y", KINDS[(i + 3) % KINDS.length]);
    const f = searchProducts(typed);
    count += 1;
    const left = shown(f).filter((p) => p.id !== "diet-coke-caffeine-free").map((p) => p.id);
    const odd = shown(f).length > 0 && /^(?:tea|coffee|iced coffee|milk|water|ice cream|Super Coffee|f’real shakes|Gold Peak|juice|vitaminwater|powerade)$/.test(x) && !how.includes("Y");
    if (left.length === 0 && !odd) continue;
    wrong += 1;
    if (verbose || wrong < 30) console.log(`✗ ${typed.replaceAll("\n", "⏎")}: shows ${shown(f).slice(0, 5).map((p) => p.id).join(" ")}`);
  }
  console.log(`${count} searches with no caffeine: ${wrong} wrong`);
  return wrong;
}

export function bothTest(verbose = false, part = 4) {
  let count = 0;
  let wrong = 0;
  let empty = 0;
  const bad = new Map();
  const say = (typed, how, why) => {
    wrong += 1;
    bad.set(how, [...(bad.get(how) ?? []), `${typed.replace("\n", "⏎")}: ${why}`]);
  };
  const check = (how, kind, x, y, out) => {
    const typed = how.replace("K", kind).replace("X", x).replace("Y", y);
    const f = searchProducts(typed);
    count += 1;
    if (shown(f).length === 0) empty += 1;
    const left = shown(f).filter(out).map((p) => p.id);
    if (left.length > 0) say(typed, how, `shows ${left.slice(0, 5).join(" ")}`);
  };
  const bare = (p) => (p.full ?? p.name).replace(/,/g, "");
  for (const [n, how] of TWO.entries()) {
    let at = 0;
    for (const [i, p] of PRODUCTS.entries()) {
      // A part of the list for each wording, a different part each time, so every name meets ten of them.
      if ((i + n) % part !== 0) continue;
      const own = PRODUCTS.filter((o) => o.group === p.group);
      const near = own[(own.indexOf(p) + 1 + (n % Math.max(1, own.length - 1))) % own.length];
      const far = PRODUCTS[(i + 7 + n) % PRODUCTS.length];
      check(how, KIND[p.group], bare(p), bare(near), (o) => o === p || o === near);
      check(how, "drinks", bare(p), bare(far), (o) => o === p || o === far);
    }
    for (const [kind, list] of Object.entries(FLAVORS)) for (const x of list) for (const y of list) if (x !== y && (at += 1) % (part + 1) === n % (part + 1)) check(how, kind, x, y, (o) => IN[x].test(o.id) || IN[y].test(o.id));
  }
  const two = count;
  for (const [a, b, idA, idB] of BOTH) for (const [how, out] of SHARED) for (const lead of ["", "2 cases each of ", "need "]) {
    const typed = `${lead}${a} and ${b}${/^[a-z]/.test(how) ? " " : ""}${how}`;
    const f = searchProducts(typed);
    count += 1;
    const left = shown(f).filter((p) => out.test(p.id)).map((p) => p.id);
    if (left.length > 0) say(typed, "shared", `shows ${left.slice(0, 5).join(" ")}`);
    else if (f.held || [idA, idB].some((id) => ![...f.items, ...f.close].slice(0, 6).some((p) => p.id.startsWith(id))) && !(a.startsWith("Fanta") && /syrup|fountain/.test(how)) && !(b.startsWith("Fanta") && /syrup|fountain|no cans/.test(how))) say(typed, "shared", `shows ${shown(f).slice(0, 6).map((p) => p.id).join(" ") || "nothing"}`);
  }
  for (const [how, list] of [...bad].sort((x, y) => y[1].length - x[1].length)) {
    console.log(`✗ ${list.length} × ${how.replace("\n", "⏎")}`);
    for (const line of list.slice(0, verbose ? 6 : 2)) console.log(`    ${line}`);
  }
  console.log(`${count} searches with two things left out, or one restriction for two drinks: ${wrong} wrong. ${empty} of ${two} list nothing and offer Ask`);
  return wrong + caffeineTest(verbose);
}
