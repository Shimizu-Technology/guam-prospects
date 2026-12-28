/** Sizes beside amounts, each "no" with its own item, and our items typed in a row with groceries we don't sell. */
import { PRODUCTS, searchProducts, sideFor } from "./load.mjs";

const rows = (typed) => [...searchProducts(typed).items, ...searchProducts(typed).close].map((p) => p.id);
const SAYS_UNLISTED = /^We don’t list (?:an? |half a )?[\d.]+ |in [\d.]+ (?:oz|mL|L|gal|quart|pint)/;
const checker = () => {
  const out = { wrong: 0, count: 0 };
  out.check = (typed, why) => {
    out.count += 1;
    if (!why) return;
    out.wrong += 1;
    if (out.wrong <= 60) console.log(`✗ ${typed}: ${why}`);
  };
  return out;
};

/** Every size printed on the list, the way an order says it. The item is there, and nothing says we don't list it. */
const FORMS = ["2 cases of S X", "three cases of S X", "case of S X", "a case of S X", "10 cases S X", "box of S X", "X S", "X in S", "S X", "S X x 6", "S X x10", "X S x 12", "5 cs X S", "24 pack of S X", "need 4 cases of S X for Friday"];
export function sizeTest() {
  const tally = checker();
  for (const p of PRODUCTS) {
    const name = p.name.replace(/,? \d[\d.]* ?(?:mL|L|oz)$/, "");
    for (const size of new Set(`${p.name} ${p.pack}`.match(/\d+(?:\.\d+)? ?(?:fl oz|oz|mL|L|gal)\b/g) ?? [])) for (const how of FORMS) for (const s of [size, size.replace(" fl", "").replace(" ", "").toLowerCase()]) {
      const typed = how.replace("S", s).replace("X", name);
      const f = searchProducts(typed);
      tally.check(typed, SAYS_UNLISTED.test(f.say ?? "") ? f.say : rows(typed).includes(p.id) ? "" : `${p.id} is missing (${f.say ?? f.kind})`);
    }
  }
  // Sizes that really aren't listed still say so.
  for (const typed of ["500 mL Quench", "case of 500 mL Quench", "3 cases of 1 gal Quench", "2 cases of 16 oz Sprite cans", "case of 1 L Dasani", "Coke in 2 L"]) tally.check(typed, SAYS_UNLISTED.test(searchProducts(typed).say ?? "") ? "" : "should say the size isn't listed");
  console.log(`${tally.count} orders with a size: ${tally.wrong} wrong`);
  return tally.wrong;
}

/** What must be there, what mustn't, and who it's for. */
const EACH = [
  ["no bottled water, only cans of Sprite", /^sprite-cans$/, null, "coke"], ["No bottled water, just coke", /coke/, /quench|dasani|topo|smartwater/, "coke"], ["No sugar Coke and regular Sprite", /^coke-zero|^sprite-(?:cans|fountain)/, /sprite-zero|^coke-cans/, "coke"],
  ["whole milk not 1% and Sprite not zero", /milk-whole|^sprite-(?:cans|fountain)/, /lowfat|zero/, "both"], ["Ice cream no chocolate and water no Dasani", /indulgence|quench/, /chocolate|rocky|dasani/, "both"], ["Sprite not zero and Coke Zero", /^coke-zero/, /sprite-zero/, "coke"],
  ["drinks, no water", /milk|coke/, /quench|dasani|smartwater|topo|vitaminwater/, "both"], ["why no sprite zero cans?", /^sprite-zero/, null, "coke"], ["how come no Dasani?", /dasani/, null, "coke"],
  ["milk 6, ice cream 0", /^milk/, /indulgence/, "foremost"], ["water 0, ice cream 4", /indulgence/, /quench|dasani/, "foremost"], ["coke 5, sprite 0", /coke/, /sprite/, "coke"], ["coke x5, sprite x0", /coke/, /sprite/, "coke"], ["coke 5 cases, fanta zero", /coke/, /fanta/, "coke"], ["coke 5, diet coke 0", /coke/, /diet/, "coke"],
  ["Sprite - zero cases", null, /./, "both"], ["sprite none, coke 4", /coke/, /sprite/, "coke"], ["coke 5 cases, sprite zero 3 cases", /coke|sprite-zero/, null, "coke"],
  ["coke sprite fanta milk eggs bread", /coke|milk/, null, "both"], ["milk bread", /^milk/, null, "foremost"], ["milk butter cheese", /^milk/, null, "foremost"], ["eggs milk bread coke", /milk|coke/, null, "both"], ["milk crates", null, /./, "both"], ["butter pecan ice cream", /indulgence/, null, "foremost"],
  ["gatas", /^milk/, null, "foremost"], ["tubig", /quench/, null, "both"], ["po", null, /./, "both"], ["buenas", null, /./, "both"], ["salamat po", null, /./, "both"], ["Magandang umaga po, kailangan po namin ng 5 cases Coke at 3 cases Sprite", /coke|sprite/, null, "coke"], ["ayaw ko ng Coke", null, /./, "coke"],
  ["cok zero", /^coke-zero/, null, "coke"], ["diet cok", /^diet-coke/, null, "coke"],
];
const TOP = { foremost: ["whole milk", "Quench", "Blend Mocha", "Rocky Road", "Super Coffee"], coke: ["Sprite", "Dasani", "Coke", "Fanta Orange", "Powerade"] };
const GROCERIES = ["eggs", "bread", "butter", "cheese", "rice", "bacon"];
export function eachTest() {
  const tally = checker();
  for (const [typed, has, hasnt, side] of EACH) {
    const ids = rows(typed);
    tally.check(typed, has && !ids.some((id) => has.test(id)) ? `is missing its items: ${ids.slice(0, 4)}` : hasnt && ids.some((id) => hasnt.test(id)) ? `shows ${ids.filter((id) => hasnt.test(id)).slice(0, 4)}` : sideFor(undefined, typed) !== side ? `goes to ${sideFor(undefined, typed)}` : "");
  }
  // Every name on the list, ruled out alone and beside another, either way round.
  for (const [i, p] of PRODUCTS.entries()) {
    const bare = (x) => (x.full ?? x.name).replace(/,/g, "");
    const other = PRODUCTS[(i + 23) % PRODUCTS.length];
    for (const [typed, out] of [[`no ${bare(p)}`, [p]], [`drinks, no ${bare(p)} or ${bare(other)}`, [p, other]], [`drinks, no ${bare(other)} or ${bare(p)}`, [p, other]], [`no ${bare(p)} or ${bare(other)}`, [p, other]], [`${sideFor(undefined, bare(p)) === "coke" ? "ice cream" : "soda"}, no ${bare(p)}`, [p]]]) {
      const left = rows(typed).filter((id) => out.some((x) => x.id === id));
      tally.check(typed, left.length > 0 ? `shows ${left}` : "");
    }
  }
  const find = (name) => rows(name);
  for (const [half, other] of [["foremost", "coke"], ["coke", "foremost"]]) for (const x of TOP[half]) for (const y of TOP[other]) {
    for (const typed of [`${x}, no ${y}`, `${x} no ${y}`, `no ${y}, just ${x}`, `no ${y}, only ${x}`]) {
      const ids = rows(typed);
      tally.check(typed, !ids.includes(find(x)[0]) ? `is missing ${x}` : ids.some((id) => find(y).includes(id)) ? `shows ${y}` : sideFor(undefined, typed) !== half ? `goes to ${sideFor(undefined, typed)}` : "");
    }
    // Something from each half, with or without a comma, is for both.
    for (const typed of [`${x} ${y}`, `${x} and ${y}`, `${x} eggs ${y}`, `bread ${x} ${y}`]) tally.check(typed, !rows(typed).includes(find(x)[0]) || !rows(typed).includes(find(y)[0]) ? `shows ${rows(typed).slice(0, 4)}` : sideFor(undefined, typed) !== "both" ? `goes to ${sideFor(undefined, typed)}` : "");
  }
  for (const x of [...TOP.foremost, ...TOP.coke]) for (const g of GROCERIES) for (const typed of [`${x} ${g}`, `${g} ${x}`]) {
    const f = searchProducts(typed);
    const named = f.missing.includes(g) || /butter|cheese/.test(g);
    tally.check(typed, !rows(typed).includes(find(x)[0]) ? `is missing ${x}` : named ? "" : `doesn't name ${g}`);
  }
  console.log(`${tally.count} searches where each word has its own item: ${tally.wrong} wrong`);
  return tally.wrong;
}
