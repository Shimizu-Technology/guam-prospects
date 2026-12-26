// Run: node --test src/sites/mbi/find.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { CASES } from "./find.cases.mjs";
import { find } from "./find.ts";
import { askAbout, askFor, FILLER, fullName, inTheirWords, islandIn } from "./message.ts";

const products = JSON.parse(fs.readFileSync(new URL("./products.json", import.meta.url), "utf8"));
const ids = (list) => list.map((p) => p.id).sort();
const lines = (ask) => [...ask.about.map(([label, value]) => `${label}: ${value}`), ask.question].join("\n");
const SHORT = /^(?:Is this in stock, and what’s the price\?|Which (?:fish|cuts of (?:poultry|US beef)) do you have in stock, and what’s the price\?)$/;

test("every case names products that exist", () => {
  const known = new Set(products.map((p) => p.id));
  for (const [typed, found, like] of CASES) for (const id of [...found, ...like]) assert.ok(known.has(id), `${typed}: ${id}`);
  assert.ok(CASES.length >= 100, `${CASES.length} cases`);
  assert.equal(new Set(CASES.map(([typed]) => typed)).size, CASES.length);
});

for (const [typed, found, like, respelled] of CASES) {
  test(`“${typed}”`, () => {
    const got = find(products, typed);
    assert.deepEqual({ found: ids(got.items), like: ids(got.like) }, { found: [...found].sort(), like: [...like].sort() });
    assert.equal(got.respelled, respelled === "respelled");
  });
}

/* ---------- the lost-words test ---------- */
// Reads words its own way, not with message.ts, so a mistake there can't hide here.
const plain = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’.,]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/(\d)\s*(?:fl\s*)?(oz|ounces?|lbs?|pounds?|g|kg|ml|l|liters?|ct|pk|packs?|pieces?|sticks?)\b/g, "$1 $2")
    .replace(/[^\p{L}\p{N}#%$]+/gu, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
const base = (w) => w.replace(/^(?:ounces?)$/, "oz").replace(/^(?:lbs|pounds?)$/, "lb").replace(/^liters?$/, "l").replace(/^packs?$/, "pk").replace(/ies$/, "y").replace(/(?<=ss|sh|ch|x)es$/, "").replace(/(?<=[^s])s$/, "");
const lost = (typed, message, started) => {
  const kept = plain(message).map(base);
  const words = plain(typed).map(base);
  return words.filter((w, i) => !FILLER.has(w) && !kept.includes(w) && !(started && i === words.length - 1 && kept.some((k) => k.startsWith(w))));
};

const HELP = "\nCan you help with this?";
const LEFT = [
  "by Jan 15", "12/31", "for the 5th",
  "for 300 people", "without shells", "every week", "by Friday", "and rice", "contain peanuts", "no onions", "not frozen", "price", "delivered to Saipan", "under $5", "in glass", "20 lb",
  "or something like it", "halal", "10-12 cases", "2 cases a week", "#10 can", "80/20", "for my daughter’s wedding", "minus the label", "gluten free", "from Japan", "3 pallets, 2 bottles", "expires after June",
];
const BEFORE = ["how much is", "do you have", "10 cases of", "I need", "looking for", "no", "a case of", "two", "cheapest", "is the"];
const names = products.flatMap((p) => [p.name, fullName(p), ...(p.kinds ?? []).map((k) => `${k} ${p.brand}`), ...p.is]);
const SEARCHES = [
  ...new Set([
    ...CASES.map(([typed]) => typed),
    ...names,
    ...products.flatMap((p, i) => LEFT.map((end, j) => `${(i + j) % 2 ? p.name : (p.is.at(0) ?? p.name)} ${end}`)),
    ...products.flatMap((p, i) => BEFORE.map((start, j) => `${start} ${(i + j) % 2 ? fullName(p) : p.name}`)),
    ...products.flatMap((p, i) => ["and", ",", "or", "5 cases of"].map((join) => `10 cases of ${p.name} ${join} ${products[(i * 7 + 3) % products.length].name}`)),
  ]),
];

test(`no typed word is lost, in ${SEARCHES.length} searches and every message each can send`, () => {
  const failures = [];
  let messages = 0;
  for (const typed of SEARCHES) {
    const got = find(products, typed);
    for (const p of [...got.items, ...got.like]) {
      const ask = askAbout(p, got);
      const gone = lost(typed, lines(ask), got.started);
      messages += 1;
      if (gone.length > 0) failures.push(`${typed} → ${p.id}: lost ${gone.join(", ")}`);
      // Two kinds of message and no third: the short one, or exactly what was typed, with at most the one fixed line.
      if (ask.question !== typed && ask.question !== typed + HELP && !SHORT.test(ask.question)) failures.push(`${typed} → ${p.id}: rewritten as ${ask.question}`);
      if (ask.about.some(([label]) => label === "Looking for")) failures.push(`${typed}: a "Looking for" row`);
    }
    if (![typed, typed + HELP].includes(askFor(typed).question) || askFor(typed).about.length > 0) failures.push(`${typed}: asked with a template`);
  }
  console.log(`${SEARCHES.length} searches, ${messages} messages, ${failures.length} with a lost or rewritten word`);
  assert.deepEqual(failures.slice(0, 40), []);
});

test("the short message says which one and how many, and nothing they didn't say", () => {
  const say = (typed, id) => lines(askAbout(products.find((p) => p.id === id), find(products, typed)));
  assert.equal(say("10 cases of ketchup", "heinz-tomato-ketchup"), "Product: Heinz Tomato ketchup\nQuantity: 10 cases\nIs this in stock, and what’s the price?");
  assert.equal(say("sunkist mango juice small carton", "sunkist-juice-small-carton"), "Product: Sunkist Juice, small carton\nKind: Mango\nIs this in stock, and what’s the price?");
  assert.equal(say("16 oz butter", "anchor-pure-new-zealand-butter-unsalted"), "Product: Anchor Pure New Zealand butter, unsalted\nPack: 16 oz (454 g)\nIs this in stock, and what’s the price?");
  assert.equal(say("2 lb butter", "anchor-pure-new-zealand-butter-unsalted"), "Closest listed: Anchor Pure New Zealand butter, unsalted, 16 oz (454 g)\n2 lb butter\nCan you help with this?");
  assert.equal(say("8 pack bar soap", "dial-bar-soap"), "Product: Dial Bar soap, 3 pack and 8 pack\n8 pack bar soap\nCan you help with this?");
  assert.equal(say("ketchup for 300 people", "heinz-tomato-ketchup"), "Product: Heinz Tomato ketchup\nketchup for 300 people\nCan you help with this?");
  assert.equal(say("chicken thighs", "poultry"), "Closest listed: Poultry\nchicken thighs\nCan you help with this?");
});

test("only a few bare words get the fixed line", () => {
  for (const typed of ["oxtail", "salmon belly", "halal chicken", "peanut allergy", "ketchup for 300 people"]) assert.equal(inTheirWords(typed), typed + HELP);
  for (const typed of ["how much is the ketchup", "need 5 cases by Friday", "ketchup?", "ketchup, please", "I need rice", "what's in the bibingka mix", "10 cases of ketchup and 5 cases of bbq sauce"]) assert.equal(inTheirWords(typed), typed);
});

test("a date is never a quantity or a size", () => {
  for (const typed of ["gum Jan 15", "gum 1/15", "gum by the 15th", "gum 15 Jan"]) {
    const got = find(products, typed);
    assert.equal(got.items.length, 2, typed);
    for (const p of got.items) assert.ok(askAbout(p, got).question.startsWith(typed) && !lines(askAbout(p, got)).includes("Quantity"), typed);
  }
});

test("each quantity stays with its own item, or the whole text goes as typed", () => {
  const typed = "10 cases of ketchup and 5 cases of bbq sauce";
  const got = find(products, typed);
  for (const p of got.items) assert.equal(askAbout(p, got).question, typed);
});

test("needs and questions about MBI", () => {
  for (const typed of ["halal chicken", "gluten-free pasta", "sugar free gum", "nut free chocolate", "vegan ice cream", "is the milk organic", "peanut allergy", "low fat milk without sugar", "kosher", "fish free", "no shellfish", "anything but shrimp", "alergic to eggs", "walang isda", "i dont eat pork", "pizza without pepperoni", "chocolate no nuts", "halaal beef"]) {
    const got = find(products, typed);
    assert.ok(got.untold && got.items.length + got.like.length === 0, typed);
  }
  assert.equal(find(products, "low fat milk").untold, false);
  for (const [typed, service] of [["do you deliver to Saipan", "delivery"], ["what time do you open", "hours"], ["your address", "address"], ["open an account", "contact"], ["pick up", "contact"], ["are you open Sunday", "hours"]]) assert.equal(find(products, typed).service, service, typed);
  for (const typed of ["deli containers", "butter", "party size lasagna", "hot pockets", "body wash", "unsalted butter", "chicken no skin", "ketchup bottles not packets", "cadbury fruit & nut"]) assert.ok(!find(products, typed).service && !find(products, typed).untold, typed);
});

test("the island in a message", () => {
  assert.deepEqual(["ketchup for Saipan", "ketchup on Guam", "ketchup", "Guam to Saipan"].map(islandIn), ["cnmi", "guam", undefined, undefined]);
});

/* ---------- made from the list itself ---------- */
test("every printed name finds its own product first", () => {
  for (const p of products) for (const name of [p.name, fullName(p)]) {
    const [first] = find(products, name).items;
    assert.ok(first === p || first?.name === p.name, `${name} → ${first?.id}`);
  }
});

test("every printed brand, kind and pack finds its product", () => {
  const missed = [];
  for (const p of products) {
    const asks = [p.brand, ...(p.kinds ?? []).map((k) => `${p.brand} ${k}`), ...(p.pack ? [`${p.brand} ${p.pack}`] : [])].filter(Boolean);
    for (const typed of asks) {
      const got = find(products, typed);
      if (!got.items.includes(p)) missed.push(`${typed} → ${ids(got.items).slice(0, 3)} | like ${ids(got.like).slice(0, 3)} (${p.id})`);
    }
  }
  for (const p of products) for (const k of p.kinds ?? []) {
    const got = find(products, k);
    // "Chocolate" and "pepperoni" are things of their own before they are kinds of ours.
    if (/^(?:almond|chocolate|milk chocolate|iced coffee|pepperoni|bottle|can|carton|cone|bar)$/i.test(k)) continue;
    if (![...got.items, ...got.like].includes(p)) missed.push(`${k} alone (${p.id})`);
  }
  assert.deepEqual(missed, []);
});

test("words for a whole kind of product find it", () => {
  for (const [query, id, least] of [["dairy", "anchor-uht-milk", 12], ["cleaning", "fabuloso-multi-purpose-cleaner", 5], ["drinks", "sunkist-premium-juice", 15], ["Fonterra", "anchor-pure-new-zealand-butter-unsalted", 8], ["snacks", "lays-potato-chips", 15], ["frozen", "fish", 15], ["baking", "white-king-bibingka-mix", 5], ["Frito-Lay", "cheetos-crunchy-flamin-hot", 4], ["Colgate-Palmolive", "softsoap-body-wash", 9]]) {
    const { items } = find(products, query);
    assert.ok(items.some((p) => p.id === id), query);
    assert.ok(items.length >= least, `${query}: ${items.length}`);
  }
});
