// Run: node --test src/sites/mbi/find.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { CASES } from "./find.cases.mjs";
import { find } from "./find.ts";
import { askAbout, askFor, fullName, onlyItsName } from "./message.ts";
import { placeIn } from "./places.ts";

const products = JSON.parse(fs.readFileSync(new URL("./products.json", import.meta.url), "utf8"));
const ids = (list) => list.map((p) => p.id).sort();
const STANDARD = /^(?:Is this in stock, and what’s the price\?|Which (?:fish|cuts of (?:poultry|US beef)) do you have in stock, and what’s the price\?)$/;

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

/* ---------- the lost-words test: what they typed is the question ---------- */
const LEFT = [
  "by Jan 15", "12/31", "for the 5th",
  "for 300 people", "without shells", "every week", "by Friday", "and rice", "contain peanuts", "no onions", "not frozen", "price", "delivered to Saipan", "under $5", "in glass", "20 lb",
  "to Garapan", "for our hotel in Tumon", "to Rota by 1/3", "no peanuts", "and 3 cases of ketchup", "12 cases, 6 for Saipan", "under $20 a case", "Thursday 6am",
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

test(`what they typed is the question, in ${SEARCHES.length} searches and every message each can send`, () => {
  const failures = [];
  let messages = 0;
  let plain = 0;
  for (const typed of SEARCHES) {
    const got = find(products, typed);
    for (const p of [...got.items, ...got.like]) {
      const { question, about } = askAbout(p, got);
      messages += 1;
      if (JSON.stringify(about) !== JSON.stringify([["Item", fullName(p)]])) failures.push(`${typed} → ${p.id}: rows ${JSON.stringify(about)}`);
      if (question === typed) continue;
      // The one exception, checked here by letters alone: nothing but this item's own name, give or take a slip.
      plain += 1;
      const name = fullName(p).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").split(" ");
      const strange = typed.toLowerCase().normalize("NFC").replace(/['’]/g, "").split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w && !/^(?:and|n|s)$/.test(w) && !name.some((n) => n.startsWith(w.slice(0, 2))) && !name.join("").includes(w));
      if (!STANDARD.test(question) || strange.length > 0) failures.push(`${typed} → ${p.id}: became “${question}”`);
    }
    const general = askFor(typed);
    if (general.question !== typed || general.about.length > 0 || general.title !== "Ask a question") failures.push(`${typed}: not as typed`);
  }
  console.log(`${SEARCHES.length} searches, ${messages} messages, ${plain} with the plain question, ${failures.length} wrong`);
  assert.deepEqual(failures.slice(0, 40), []);
});

test("the plain question only when they typed the item's own name", () => {
  const says = (typed, id) => askAbout(products.find((p) => p.id === id), find(products, typed)).question;
  for (const [typed, id] of [["ketchup", "heinz-tomato-ketchup"], ["Heinz", "heinz-tomato-ketchup"], ["kechup", "heinz-tomato-ketchup"], ["ketch", "heinz-tomato-ketchup"], ["anchor buttr unsalted", "anchor-pure-new-zealand-butter-unsalted"], ["butter, unsalted", "anchor-pure-new-zealand-butter-unsalted"]]) assert.match(says(typed, id), STANDARD, typed);
  for (const [typed, id] of [
    ["10 cases of ketchup", "heinz-tomato-ketchup"], ["ketchup?", "heinz-tomato-ketchup"], ["do you have ketchup", "heinz-tomato-ketchup"], ["ketchup for 300 people", "heinz-tomato-ketchup"], ["no ketchup", "heinz-tomato-ketchup"], ["catsup packets", "heinz-tomato-ketchup"],
    ["sunkist mango juice small carton", "sunkist-juice-small-carton"], ["16 oz butter", "anchor-pure-new-zealand-butter-unsalted"], ["2 lb butter", "anchor-pure-new-zealand-butter-unsalted"], ["salted butter", "anchor-pure-new-zealand-butter-unsalted"], ["butter and ketchup", "heinz-tomato-ketchup"],
    ["8 pack bar soap", "dial-bar-soap"], ["chicken thighs", "poultry"], ["I sell Anchor butter", "anchor-pure-new-zealand-butter-unsalted"], ["10 Funfetti light ice cream cups", "nestle-funfetti-light-ice-cream-cups"], ["gum Jan 15", "extra-refreshers-gum"], ["10 cases of ketchup and 5 cases of bbq sauce", "heinz-tomato-ketchup"],
  ]) assert.equal(says(typed, products.some((p) => p.id === id) ? id : products.find((p) => p.is.includes("gum")).id), typed);
});

test("everything they typed was understood, or the page says closest", () => {
  for (const typed of ["ketchup", "3 cases of ketchup", "ketchup for Saipan", "ketchup by Friday", "do you have ketchup?", "low fat milk"]) assert.equal(find(products, typed).whole, true, typed);
  for (const typed of ["kechup", "ketchup for 300 people", "salted butter", "2 lb butter", "ketchup and rice", "ketchup under $20", "organic ketchup", "chips, not Doritos", "oat milk"]) assert.equal(find(products, typed).whole, false, typed);
});

test("needs and questions about MBI", () => {
  for (const typed of ["halal chicken", "gluten-free pasta", "sugar free gum", "nut free chocolate", "vegan ice cream", "is the milk organic", "peanut allergy", "low fat milk without sugar", "kosher", "fish free", "no shellfish", "anything but shrimp", "alergic to eggs", "walang isda", "i dont eat pork", "pizza without pepperoni", "chocolate no nuts", "halaal beef", "does the chocolate have peanuts", "which chocolate has peanuts", "does the chocolate have nuts", "any nuts in the cookie sandwich", "is there peanut in the kit kat", "peanut free snacks for a school in Guam", "Milk for 40 kids, no nuts, severe peanut allergy", "lactose free milk", "dairy free creamer", "peanut allergy snacks", "kosher beef", "vegan butter", "no pork", "soy free", "egg free", "shellfish allergy"]) {
    const got = find(products, typed);
    assert.ok(got.untold && got.items.length + got.like.length === 0, typed);
  }
  assert.equal(find(products, "low fat milk").untold, false);
  for (const [typed, service] of [["do you deliver to Saipan", "delivery"], ["what time do you open", "hours"], ["your address", "address"], ["open an account", "contact"], ["pick up", "contact"], ["are you open Sunday", "hours"]]) assert.equal(find(products, typed).service, service, typed);
  for (const typed of ["deli containers", "butter", "party size lasagna", "hot pockets", "body wash", "unsalted butter", "chicken no skin", "ketchup bottles not packets", "cadbury fruit & nut"]) assert.ok(!find(products, typed).service && !find(products, typed).untold, typed);
});

test("the place in a message, islands and villages", () => {
  const office = (text) => placeIn(text)?.office;
  for (const text of ["ketchup for Saipan", "ketchup for Garapan", "Chalan Kanoa", "Please deliver to Saipan on 1/3", "40 lb for Rota", "Tinian", "deliver to 96950", "for our store in San Jose, Tinian"]) assert.equal(office(text), "cnmi", text);
  for (const text of ["ketchup on Guam", "Tumon", "deliver to Hagåtña", "hagatna", "Agat", "Hågat", "for the hotel in Tamuning", "96913", "Yigo's store"]) assert.equal(office(text), "guam", text);
  for (const text of ["butter for Guam and Saipan", "Garapan and Tumon", "ship to Palau", "Chuuk"]) assert.equal(office(text), "either", text);
  for (const text of ["ketchup", "10 cases of butter by Friday", "rotary cutter", "commonly", "96 cases"]) assert.equal(office(text), undefined, text);
  assert.equal(placeIn("Ketchup for Garapan.")?.name, "Garapan");
  // Nothing on our list reads as a place, and a place beside it doesn't hide the product.
  for (const p of products) {
    assert.equal(office(`${fullName(p)} ${(p.kinds ?? []).join(" ")}`), undefined, p.id);
    for (const [place, id] of [["Garapan", "cnmi"], ["Tamuning", "guam"], ["Tinian", "cnmi"]]) {
      const typed = `5 cases of ${p.name} to ${place}`;
      assert.equal(office(typed), id, typed);
      assert.deepEqual(ids(find(products, typed).items), ids(find(products, `5 cases of ${p.name}`).items), typed);
    }
  }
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
  for (const p of products) if (p.pack) {
    const got = find(products, p.pack);
    if (![...got.items, ...got.like].includes(p)) missed.push(`${p.pack} alone (${p.id})`);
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
  for (const [query, id, least] of [["dairy", "anchor-uht-milk", 12], ["cleaning", "fabuloso-multi-purpose-cleaner", 5], ["drinks", "sunkist-premium-juice", 15], ["Fonterra", "anchor-food-professionals-lamination-butter-sheets-unsalted", 2], ["snacks", "lays-potato-chips", 15], ["frozen", "fish", 15], ["baking", "white-king-bibingka-mix", 5], ["Frito-Lay", "cheetos-crunchy-flamin-hot", 4], ["Colgate-Palmolive", "softsoap-body-wash", 9]]) {
    const { items } = find(products, query);
    assert.ok(items.some((p) => p.id === id), query);
    assert.ok(items.length >= least, `${query}: ${items.length}`);
  }
});
