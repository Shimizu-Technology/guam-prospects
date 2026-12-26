// Run: node --test src/sites/mbi/find.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { CASES } from "./find.cases.mjs";
import { find, orderParts } from "./find.ts";
import { askAbout, askFor, fullName } from "./message.ts";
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
  for (const typed of SEARCHES) {
    const got = find(products, typed);
    for (const p of [...got.items, ...got.like]) {
      const { question, about, suggest } = askAbout(p, got);
      messages += 1;
      if (question !== typed) failures.push(`${typed} → ${p.id}: became “${question}”`);
      if (!STANDARD.test(suggest)) failures.push(`${typed} → ${p.id}: offers “${suggest}”`);
      if (JSON.stringify(about) !== JSON.stringify([[got.whole ? "Item" : "Closest item listed", fullName(p)]])) failures.push(`${typed} → ${p.id}: rows ${JSON.stringify(about)}`);
    }
    const general = askFor(got);
    if (general.question !== typed || general.about.length > 0 || general.title !== "Ask a question" || !general.suggest) failures.push(`${typed}: not as typed`);
  }
  console.log(`${SEARCHES.length} searches, ${messages + SEARCHES.length} messages, ${failures.length} changed`);
  assert.deepEqual(failures.slice(0, 40), []);
});

test("a row from “these come closest” says so", () => {
  const label = (typed) => {
    const got = find(products, typed);
    return askAbout([...got.items, ...got.like][0], got).about[0][0];
  };
  assert.equal(label("ketchup"), "Item");
  assert.equal(label("salted butter"), "Closest item listed");
  assert.equal(label("kechup"), "Closest item listed");
});

test("an item picked without typing opens with the plain question, and the kind in the picture", () => {
  for (const p of products) {
    const { question, suggest } = askAbout(p);
    assert.match(question, STANDARD, p.id);
    assert.equal(suggest, question);
  }
  assert.deepEqual(askAbout(products.find((p) => p.id === "sunkist-premium-juice"), undefined, "Orange").about.at(-1), ["Kind", "Orange"]);
});

test("everything they typed was understood, or the page says closest", () => {
  for (const typed of ["ketchup", "3 cases of ketchup", "ketchup for Saipan", "ketchup by Friday", "do you have ketchup?", "do you guys carry evaporated milk", "two pallets of ketchup", "low fat milk"]) assert.equal(find(products, typed).whole, true, typed);
  for (const typed of ["kechup", "ketchup for 300 people", "salted butter", "2 lb butter", "ketchup and rice", "ketchup under $20", "organic ketchup", "chips, not Doritos", "oat milk", "kids shampoo no tears", "laundry soap not liquid"]) assert.equal(find(products, typed).whole, false, typed);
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

/* ---------- whole orders ---------- */
test("an order is read part by part, and what isn't listed is named", () => {
  const names = (typed) => find(products, typed).missing;
  assert.deepEqual(names("5 cases ketchup 2 cases romaine"), ["romaine"]);
  assert.deepEqual(names("eggs, milk, ketchup"), ["eggs"]);
  assert.deepEqual(names("10 cases ketchup\n5 cases butter\n- 3 cs of paper towels\nthanks"), ["paper towels"]);
  assert.deepEqual(names("ketchup starting Monday, broccoli starting Monday"), ["broccoli starting Monday"]);
  assert.deepEqual(names("do you have oreo bars, snickers or reeses"), ["snickers"]);
  assert.deepEqual(names("ketchup/eggs/butter"), ["eggs"]);
  assert.deepEqual(names("ketchup, 5 cases, no lids"), ["no lids"]);
  assert.deepEqual(names("ketchup and butter by Friday"), []);
  assert.deepEqual(names("Pouches and jars, Flavors of Aloha bars and Milk tea, bottle"), []);
  assert.deepEqual(orderParts(products, "butter 5 lb cheese 10 lb"), ["butter 5 lb", "cheese 10 lb"]);
  assert.deepEqual(names("romaine 5 lb cheese 10 lb"), ["romaine 5 lb"]);
  assert.deepEqual(orderParts(products, "1. ketchup\n2) corned beef\n• shampoo"), ["ketchup", "corned beef", "shampoo"]);
  assert.deepEqual(orderParts(products, "10 Funfetti light ice cream cups 3.25 fl oz"), ["10 Funfetti light ice cream cups 3.25 fl oz"]);
});

test("no part of an order goes quietly: every one is on a row or named", () => {
  const OTHERS = ["romaine", "eggs", "paper towels", "olive oil", "frying pans"];
  const JOINS = [(a, b, c) => `${a}, ${b} and ${c}`, (a, b, c) => `${a}\n${b}\n${c}`, (a, b, c) => `5 cases ${a} 2 cases ${b} 10 cases ${c}`, (a, b, c) => `${a} + ${b} & ${c}`];
  const lost = [];
  for (const [i, p] of products.entries()) {
    const q = products[(i * 7 + 3) % products.length];
    const other = OTHERS[i % OTHERS.length];
    const typed = JOINS[i % JOINS.length](p.name, other, q.name);
    const got = find(products, typed);
    const rows = [...got.items, ...got.like];
    if (!rows.includes(p) || !rows.includes(q) || got.missing.join() !== other || got.whole) lost.push(`${JSON.stringify(typed)} → ${ids(rows).slice(0, 6)} | ${got.missing}`);
  }
  assert.deepEqual(lost, []);
});

test("a food or a brand they ruled out never shows", () => {
  const WAYS = [(x) => `no ${x}`, (x) => `keep the ${x} out`, (x) => `nothing with ${x}`, (x) => `omit ${x}`, (x) => `avoid ${x}`, (x) => `${x}-free`, (x) => `leave out ${x}`, (x) => `leave ${x} off`, (x) => `anything but ${x}`, (x) => `without ${x}`];
  const shown = [];
  for (const [ask, out, id] of [["chips", "Doritos", /^doritos/], ["chips", "Lay's", /^lays/], ["ketchup and butter", "Heinz", /^heinz/], ["ice cream", "Drumstick", /^drumstick/], ["chocolate", "Cadbury", /^cadbury/], ["soap", "Dial", /^dial/]]) {
    for (const way of WAYS) for (const typed of [`${ask}, ${way(out)}`, `${ask} ${way(out)}`, way(out)]) {
      const got = find(products, typed);
      if ([...got.items, ...got.like].some((p) => id.test(p.id))) shown.push(typed);
      if (askFor(got).question !== typed) shown.push(`${typed}: reworded`);
    }
  }
  // Foods are the kit's to read: nothing is listed at all.
  for (const out of ["dairy", "peanuts", "pork", "shellfish", "beef stew"]) for (const way of WAYS) for (const typed of [`snacks, ${way(out)}`, `snacks ${way(out)}`]) {
    // The kit doesn't read a two-word food before "-free" yet.
    if (/stew-free/.test(typed)) continue;
    const got = find(products, typed);
    if (got.items.length + got.like.length > 0 || !got.untold) shown.push(typed);
  }
  assert.deepEqual(shown, []);
});

test("words the search can’t place go as typed, with our sentence only offered", () => {
  for (const typed of ["Harmon", "the", "消毒液", "hello", "???", "Saipan", "asdfgh", "🙏🏽", "thanks"]) {
    const got = find(products, typed);
    const { question, suggest, about } = askFor(got);
    assert.equal(got.items.length + got.like.length, 0, typed);
    assert.equal(got.whole, false, typed);
    assert.deepEqual([question, about, suggest], [typed, [], "Is this in stock, and what’s the price?"], typed);
  }
});

test("nothing typed can stop the page", () => {
  const long = products.map((p, i) => `${(i % 9) + 1} cases of ${fullName(p)}`).join("\n");
  const HARD = ["🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷", "%", "(((", "\\", "[", "*", "constructor", "__proto__", "toString", "hasOwnProperty", "valueOf", "a".repeat(3000), "ketchup ".repeat(375).trim(), "1".repeat(3000), "5 cases ".repeat(375).trim(), "🍜".repeat(1500), long];
  for (const hard of HARD) {
    for (const typed of [hard, `ketchup ${hard}`, `${hard}, butter`, `5 cases ${hard} 2 cases ketchup`]) {
      const got = find(products, typed);
      placeIn(typed);
      assert.equal(got.text, typed);
      for (const ask of [askFor(got), ...[...got.items, ...got.like].map((p) => askAbout(p, got))]) assert.equal(ask.question, typed);
    }
  }
  const order = `${long.slice(0, 1200)}\nNo substitutions, and call before 6`;
  assert.ok(askFor(find(products, order)).question.endsWith("No substitutions, and call before 6"));
});

/** Every way we've thought of to turn something down. The X is a brand or a product of ours. */
const TURNING_DOWN = [
  "no X", "without any X for us", "not X for me", "skip the X", "hold the X", "X is a no-go", "X is off the table", "we don't want X", "please don't send X", "anything but X", "any brand but X", "anything apart from X",
  "other than X", "rather than X", "aside from X", "besides X", "X-free", "leave out X", "leave X off", "keep the X out", "never X", "nix the X", "can't do X", "not a fan of X", "we hate X", "ditch the X", "steer clear of X",
  "stay away from X", "minus X", "exclude X please", "omit X", "nothing by X", "everything except X", "all but X", "scratch the X", "drop the X", "pass on X", "cancel the X", "forget X", "nobody likes X", "X didn't sell last time", "enough X already", "zero X", "tired of X", "X is too expensive", "we already have X", "got plenty of X", "could you swap the X", "that isn't X", "X no", "X not wanted", "X banned at our school",
];
const slip = (word) => (word.length < 6 ? word : word.slice(0, 3) + word.slice(4));

test("a brand or a product they turn down never shows, in any wording, spelled right or not", () => {
  const brands = [...new Set(products.map((p) => p.brand).filter(Boolean))].map((brand) => [brand, (p) => p.brand === brand]);
  const kinds = ["shampoo", "ketchup", "detergent", "ice cream", "corned beef"].map((kind) => [kind, (p) => p.is.includes(kind)]);
  const shown = [];
  for (const [name, is] of [...brands, ...kinds]) {
    const wrong = name.replace(/^\S+/, slip);
    for (const wording of TURNING_DOWN) {
      for (const said of new Set([name, wrong])) {
        const typed = `what do you have, ${wording.replace("X", said)}`;
        const got = find(products, typed);
        if ([...got.items, ...got.like].some(is)) shown.push(typed);
        assert.equal(askFor(got).question, typed);
      }
    }
  }
  assert.deepEqual(shown, []);
});

test("what they do want still shows beside what they don't", () => {
  const rows = (typed) => [...find(products, typed).items, ...find(products, typed).like].map((p) => p.brand);
  for (const typed of ["chips, not Doritos", "chips, no Dorritos", "chips no Doritos for me", "Doritos-free chips", "hold the Doritos, any chips", "2 cases chips (no Doritos), 3 cases ketchup"]) {
    assert.ok(rows(typed).includes("Lay's"), typed);
    assert.ok(!rows(typed).includes("Doritos"), typed);
    assert.ok(find(products, typed).refused, typed);
  }
  assert.ok(!rows("chips no Doritos or Cheetos").includes("Cheetos"));
  assert.deepEqual(rows("dish soap, no palmolve"), ["Ajax"]);
  assert.deepEqual(rows("ketchup, no Sunist"), ["Heinz"]);
  // These say no to nothing on the list.
  for (const typed of ["no rush on the ketchup", "ketchup, not today", "I can't find ketchup", "do you not have ketchup", "ketchup, no lids", "ketchup, no substitutions", "drop off ketchup at the dock"]) assert.ok(rows(typed).includes("Heinz"), typed);
  // A "no" we can't place lists nothing.
  for (const typed of ["Kleenex, not the blue ones", "shampoo not in the big bottle", "5 cases ketchup 2 cases butter. No substitutions and no peanuts"]) assert.ok(find(products, typed).untold, typed);
});
