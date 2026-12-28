// Run: node --test src/sites/mbi/find.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { CASES, CHATTY, NEW_7, NEW_SEARCHES, NO_7, NO_AGAIN, ROUND_5, ORDERED, ROUND_5_CHATTY, ROUND_6, ROUND_7, RULED_OUT, TRICKS, UNLISTED } from "./find.cases.mjs";
import { find as search, orderParts } from "./find.ts";
import { KINDS } from "./kinds.ts";
import { find as checked, turnsDown } from "./last.ts";
import { askAbout, askFor, fullName } from "./message.ts";
import { shortKinds } from "./refuse.ts";
import { safely } from "./safely.ts";
import { respell } from "./spell.ts";
import { placeIn, placeOf } from "./places.ts";
import { has, list } from "./words.ts";

const products = JSON.parse(fs.readFileSync(new URL("./products.json", import.meta.url), "utf8"));
/**
 * What the page shows, last check and all. The kit's check reads "no flavor X" as a no to X, so the page asks unless it's
 * water. Our own search is still held to those until the kit reads them.
 */
const KIT_READS_WRONG = /no flavou?r (?!water)/i;
const find = (all, typed, typing) => (KIT_READS_WRONG.test(typed) ? search : checked)(all, typed, typing);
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
  for (const typed of ["halal chicken", "gluten-free pasta", "sugar free gum", "nut free chocolate", "vegan ice cream", "is the milk organic", "peanut allergy", "low fat milk without sugar", "kosher", "fish free", "no shellfish", "alergic to eggs", "i dont eat pork", "chocolate no nuts", "halaal beef", "does the chocolate have peanuts", "which chocolate has peanuts", "does the chocolate have nuts", "any nuts in the cookie sandwich", "is there peanut in the kit kat", "peanut free snacks for a school in Guam", "Milk for 40 kids, no nuts, severe peanut allergy", "lactose free milk", "dairy free creamer", "peanut allergy snacks", "kosher beef", "vegan butter", "soy free", "egg free", "shellfish allergy"]) {
    const got = find(products, typed);
    assert.ok(got.untold && got.items.length + got.like.length === 0, typed);
  }
  assert.equal(find(products, "low fat milk").untold, false);
  // A bare "no fish" asks for nothing.
  for (const typed of ["walang isda", "no pork", "no fish"]) assert.ok(find(products, typed).refused && find(products, typed).items.length + find(products, typed).like.length === 0, typed);
  // Not an allergy: they'll take anything else, and none of ours is shrimp.
  assert.ok(find(products, "anything but shrimp").browse && find(products, "anything but shrimp").refused);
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
      if (!got.items.some(({ id }) => id === p.id)) missed.push(`${typed} → ${ids(got.items).slice(0, 3)} | like ${ids(got.like).slice(0, 3)} (${p.id})`);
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
    if (![...got.items, ...got.like].some(({ id }) => id === p.id)) missed.push(`${k} alone (${p.id})`);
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
  assert.deepEqual(names("ketchup, 5 cases, no lids"), []);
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
  for (const out of ["dairy", "peanuts", "pork", "shellfish"]) for (const way of WAYS) for (const typed of [`snacks, ${way(out)}`, `snacks ${way(out)}`]) {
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
  for (const typed of ["no rush on the ketchup", "ketchup, not today", "I can't find ketchup", "do you not have ketchup", "ketchup, no lids", "ketchup, no substitutions"]) assert.ok(rows(typed).includes("Heinz"), typed);
  // The kit can't place "at the dock", so the ketchup is one tap away.
  assert.ok(rows("drop off ketchup at the dock").includes("Heinz") || find(products, "drop off ketchup at the dock").unsure);
  // A "no" we can't place lists nothing.
  for (const typed of ["Kleenex, not the blue ones", "shampoo not in the big bottle", "5 cases ketchup 2 cases butter. No substitutions and no peanuts"]) assert.ok(find(products, typed).untold, typed);
});

/* ---------- rounds 4 and 5: every search in the reviews ---------- */
const shownFor = (typed) => {
  const got = find(products, typed);
  return [...got.items, ...got.like];
};

test("the reviews' searches: what they ruled out is gone, and the rest is there", () => {
  const NESTLE = /^(?:nestle|drumstick)/;
  for (const [typed, out, stays] of [
    ["chips no lays, cheetos, or doritos", /^(?:lays|cheetos|doritos)/],
    ["chips no Lay’s, Doritos or Cheetos", /^(?:lays|cheetos|doritos)/],
    ["chips no lays, cheetos", /^(?:lays|cheetos)/, "doritos-nacho-cheese"],
    ["chips no lays, cheetos, doritos", /^(?:lays|cheetos|doritos)/],
    ["chips without lays, cheetos", /^(?:lays|cheetos)/, "doritos-nacho-cheese"],
    ["chips except lays, cheetos", /^(?:lays|cheetos)/, "doritos-nacho-cheese"],
    ["chips no lays no doritos", /^(?:lays|doritos)/, "cheetos-crunchy-flamin-hot"],
    ["chips no lays no cheetos", /^(?:lays|cheetos)/, "doritos-nacho-cheese"],
    ["chips not lays not cheetos", /^(?:lays|cheetos)/, "doritos-nacho-cheese"],
    ["chips -lays -cheetos", /^(?:lays|cheetos)/, "doritos-nacho-cheese"],
    ["chips, no Lay's, no Cheetos", /^(?:lays|cheetos)/, "doritos-nacho-cheese"],
    ["chips -doritos", /^doritos/, "lays-potato-chips"],
    ["chips non-lays", /^lays/, "doritos-nacho-cheese"],
    ["tåya' doritos chips", /^doritos/],
    ["taya doritos", /^doritos/],
    ["Lay's yes, Doritos no", /^doritos/, "lays-potato-chips"],
    ["chips no hot & spicy", /^cheetos/, "lays-potato-chips"],
    ["2 cs lays, 3 cs cheetos, no doritos", /^doritos/, "lays-potato-chips"],
    ["2 cs lays, 3 cs cheetos, no doritos", /^doritos/, "cheetos-crunchy-flamin-hot"],
    ["chocolate, no Hershey's, Reese's or Cadbury", /^(?:hersheys|reeses|cadbury)/, "hawaiian-host-mango-dipped-chocolate"],
    ["chocolate no hershey's, reese's, cadbury", /^(?:hersheys|reeses|cadbury)/, "hawaiian-host-mango-dipped-chocolate"],
    ["chocolate no hershey no reeses no cadbury", /^(?:hersheys|reeses|cadbury)/, "hawaiian-host-mango-dipped-chocolate"],
    ["ice cream no oreo, drumstick, or nestle", /^(?:oreo|drumstick|nestle)/, "magnolia-gold-label-ube-ice-cream"],
    ["ice cream no nestle, drumstick, oreo", /^(?:oreo|drumstick|nestle)/, "magnolia-gold-label-ube-ice-cream"],
    ["ice cream no nestle, no drumstick, no oreo", /^(?:oreo|drumstick|nestle)/, "magnolia-gold-label-ube-ice-cream"],
    ["ice cream no nestlé", NESTLE, "magnolia-gold-label-ube-ice-cream"],
    ["ice cream no Nestle", NESTLE, "magnolia-gold-label-ube-ice-cream"],
    ["ice cream no ube", /ube/, "drumstick-variety-pack"],
    ["chicken, no beef", /beef/, "poultry"],
    ["cleaning no fabuloso, ajax, purex", /^(?:fabuloso|ajax|purex)/, "palmolive-dish-liquid"],
    ["cleaning no fabuloso no ajax no purex", /^(?:fabuloso|ajax|purex)/, "palmolive-dish-liquid"],
    ["soap no dial, palmolive", /^(?:dial|palmolive)/],
    ["soap -dial", /^dial/, "palmolive-antibacterial-hand-wash-lime"],
    ["body wash except dial, softsoap", /^(?:dial|softsoap)/, "irish-spring-charcoal-refresh-body-wash"],
    ["shakes no ensure, glucerna", /^(?:ensure|glucerna)/, "pediasure-grow-gain-shake"],
    ["butter not anchor", /^anchor/],
    ["dairy no fonterra", /^(?:anchor|kapiti)/, "carnation-evaporated-milk"],
    ["butter no fonterra", /^(?:anchor|kapiti)/],
    ["cheese no fonterra", /^(?:anchor|kapiti)/],
    ["everything but the butter", /butter-(?:sheets|unsalted)|spreadable/],
  ]) {
    const ids_ = shownFor(typed).map((p) => p.id);
    assert.deepEqual(ids_.filter((id) => out.test(id)), [], typed);
    if (stays) assert.ok(ids_.includes(stays), `${typed}: ${stays} is missing from ${ids_}`);
    assert.ok(ids_.length === 0 || find(products, typed).browse || find(products, typed).left.length > 0, `${typed}: doesn't say what was left out`);
    // Every order line is on a row or named.
    assert.deepEqual(find(products, typed).missing, [], typed);
  }
  const brandsOf = (typed) => new Set(shownFor(typed).map((p) => p.brand));
  // Fonterra sold Anchor and Kāpiti. It kept Anchor Food Professionals.
  assert.deepEqual([...brandsOf("Fonterra")], ["Anchor Food Professionals"]);
  assert.deepEqual(find(products, "ice cream no ube").left, ["ube"]);
  for (const [typed, id] of [["karne norte", "ox-palm-corned-beef"], ["nestle drumstick", "drumstick-variety-pack"], ["nestle coffee mate", "coffee-mate-powder-creamer"], ["piza", "digiorno-rising-crust-pizza-pepperoni"], ["bbq sause", "heinz-bbq-sauce-original-sweet-thick"], ["oj", "sunkist-premium-juice"]]) {
    assert.ok(shownFor(typed).some((p) => p.id === id), `${typed}: ${ids(shownFor(typed))}`);
  }
  assert.ok(!shownFor("baboy").some((p) => /formula|baby/i.test(`${p.name} ${p.is}`)));
  assert.equal(find(products, "min order").service, "contact");
  assert.equal(shownFor("min order").length, 0);
  assert.deepEqual([find(products, "nondairy creamer").untold, ids(shownFor("nondairy creamer"))], [find(products, "non-dairy creamer").untold, ids(shownFor("non-dairy creamer"))]);
});

const shows = (p) => list([p.brand, p.name, p.full ?? "", ...(p.kinds ?? [])].join(" ").replace("T.Grand", "tgrand"));
const NAMES = [
  ...[...new Set(products.map((p) => p.brand).filter(Boolean))].map((brand) => [brand, (p) => p.brand === brand]),
  ...Object.entries({
    Nestle: ["Nestlé", "Nestlé Toll House", "Drumstick"], "Hershey’s": ["Hershey's", "Reese's", "Cadbury"], Fonterra: ["Anchor", "Anchor Food Professionals", "Kāpiti"], "Frito-Lay": ["Lay's", "Doritos", "Cheetos"], Anchor: ["Anchor", "Anchor Food Professionals"],
    "Colgate-Palmolive": ["Colgate", "Palmolive", "Ajax", "Softsoap", "Fabuloso", "Irish Spring"], Abbott: ["Ensure", "Glucerna", "Similac", "PediaSure"], Magnolia: ["Magnolia Gold Label"],
  }).map(([name, brands]) => [name, (p) => brands.includes(p.brand)]),
];
const FLAVORS = [...new Set([...products.flatMap((p) => p.kinds ?? []), "ube", "strawberry", "vanilla", "chocolate", "mango", "matcha", "caramel", "lemon", "apple", "orange", "pepperoni", "spicy", "truffle", "nori", "oolong", "cinnamon", "lavender"])]
  // "Milk chocolate" isn't chocolate milk, though a row prints both words.
  .filter((name) => name !== "Milk Chocolate")
  .map((name) => [name, (p) => has(shows(p), list(name))]);

test("no brand, family or flavor gets past a “no”, one at a time or three in a row", () => {
  const ONE = [(a) => `no ${a}`, (a) => `-${a}`, (a) => `non-${a}`, (a) => `not ${a}`, (a) => `except ${a}`, (a) => `tåya' ${a}`];
  const MANY = [(a, b, c) => `no ${a}, ${b} or ${c}`, (a, b, c) => `no ${a}, ${b}, ${c}`, (a, b) => `except ${a}, ${b}`, (a, b, c) => `no ${a} no ${b} no ${c}`, (a, b, c) => `-${a} -${b} -${c}`, (a, b, c) => `not ${a} & ${b} and ${c}`, (a, b, c) => `no ${a}/${b}/${c}`];
  const shown = [];
  // An hour only narrows these rows, so what's true here is true at every hour.
  const check = (typed, ruledOut) => {
    if (shownFor(typed).some((p) => ruledOut.some(([, is]) => is(p)))) shown.push(typed);
  };
  for (const pool of [NAMES, FLAVORS]) for (const [i, x] of pool.entries()) {
    for (const [k, way] of ONE.entries()) check(`${k % 2 ? "what do you have, " : "chips, chocolate, ice cream, soap, juice, tea, milk "}${way(x[0])}`, [x]);
    for (const [k, way] of MANY.entries()) {
      const three = [x, pool[(i * 3 + k + 1) % pool.length], pool[(i * 5 + k * 2 + 2) % pool.length]].slice(0, way.length);
      check(`what do you have, ${way(...three.map(([name]) => name))}`, three);
    }
  }
  assert.deepEqual(shown, []);
});

test("a place beside a “no”, or beside another place, never picks an office", () => {
  for (const typed of [
    "Please do not route this to the Guam office", "Please do not send this to Saipan", "not Guam: butter", "Palau store, not Guam: butter", "no Guam, Palau store: butter", "outside Guam: butter", "shipping from Guam to Palau: ketchup", "for Palau via Guam: butter",
    "not Tumon, deliver to Palau: butter", "from Guam to Chuuk: corned beef", "not Saipan: butter", "Palau store, not Saipan: butter", "shipping from Saipan to Palau: chips", "not CNMI: butter", "Palau store, not Guam, need butter", "not Guam, deliver to Palau",
    "not Saipan, deliver to Palau", "don't deliver to Dededo", "never ship to Rota", "send it to our Garapan store instead of Tamuning", "Tinian, not Saipan", "we don't have a store in Hagåtña", "anywhere but Guam", "ketchup, but don’t call the Saipan number", "skip Tumon this week",
    "we're no longer in Yigo", "our Agat store never got it", "instead of Garapan", "rather than Guam", "not for the Mangilao kitchen", "Please don't bill Saipan", "the Susupe store isn't open", "NOT GUAM",
  ]) assert.ok([undefined, "either"].includes(placeIn(typed)?.office), `${typed}: ${placeIn(typed)?.office}`);
  assert.equal(placeIn("Guam-style corned beef"), undefined);
  assert.equal(placeIn("for rota")?.name, "Rota");
  // A "no" about the goods leaves the place alone.
  for (const [typed, island] of [
    ["Deliver to Tumon, no salted butter", "guam"], ["Garapan hotel, not salted butter", "cnmi"], ["No salted butter to Tumon", "guam"], ["no Doritos or Cheetos please, deliver to Saipan", "cnmi"], ["Deliver to Saipan, no chocolate", "cnmi"], ["Garapan hotel no chocolate", "cnmi"],
    ["Deliver to Tumon. No salted butter.", "guam"], ["milk without sugar for our Dededo store", "guam"], ["Tamuning cafe, skip the coffee", "guam"], ["not a rush, ketchup for Agat", "guam"], ["Yigo store, don't forget the butter", "guam"], ["2 cases chips except Doritos, to Tinian", "cnmi"], ["Tumon hotel, please don't send salted butter", "guam"], ["butter (not salted) for Tumon", "guam"],
  ]) assert.equal(placeIn(typed)?.office, island, typed);
  for (const typed of ["no longer in Saipan", "Tumon? No.", "Garapan, not anymore", "Tumon, no longer", "no delivery to Guam", "not based in Tumon", "not our Tumon hotel", "no salted butter, not Guam", "except Saipan, ketchup"]) assert.equal(placeIn(typed)?.office, "either", typed);
  // A plain place still helps.
  assert.equal(placeIn("10 cases for our store in Dededo")?.office, "guam");
});

test("every heading on the list and every name on Home finds its own items", () => {
  const at = (text) => shownFor(text).map(({ id }) => id);
  for (const { name, groups } of KINDS) for (const [heading, under] of [[name, groups], ...groups.map((group) => [group, [group]])]) for (const typed of [heading, heading.toLowerCase()]) {
    const found = at(typed);
    assert.deepEqual(products.filter((p) => under.includes(p.group) && !found.includes(p.id)).map(({ id }) => id), [], typed);
  }
  const names = [...fs.readFileSync(new URL("./hours.ts", import.meta.url), "utf8").matchAll(/id: "([^"]+)", label: "([^"]+)"/g)];
  assert.equal(names.length, 18);
  for (const [, id, label] of names) assert.ok(at(label).includes(id), label);
});
test("ordinary goods we don’t list are called that, and only words nobody can read are “couldn’t match”", () => {
  for (const typed of ["soy sauce", "cooking oil", "jasmine rice", "lobster", "live Maine lobster", "vegetable oil", "sriracha", "fish sauce", "calrose rice 50 lb", "do you carry sesame oil?", "paper plates", "eggs", "garlic powder", "soy sauce and rice"]) assert.deepEqual([find(products, typed).known, shownFor(typed).length], [true, 0], typed);
  for (const typed of ["asdf", "flibber rice", "blue thing", "hello"]) assert.equal(find(products, typed).known, false, typed);
});
test("a business name or a phone number suggests the office", () => {
  const office = (business, reply) => placeOf(business, reply)?.office;
  assert.equal(office("Hilton Guam Bakery", ""), "guam");
  assert.equal(office("Garapan Grill", "chef@example.com"), "cnmi");
  for (const reply of ["671-555-0142", "(671) 555-0142", "+1 671 555 0142", "6715550142", "call 671.555.0142"]) assert.equal(office("", reply), "guam", reply);
  assert.equal(office("Beach Cafe", "(670) 555-0142"), "cnmi");
  assert.equal(office("Garapan Grill", "671-555-0142"), "either");
  for (const reply of ["", "808-671-5555", "chef671@example.com", "671-55", "555-0142"]) assert.equal(office("Beach Cafe", reply), undefined, reply);
});

test("no title says a brand twice", () => {
  for (const p of products) {
    const words = list(askAbout(p).title);
    for (const word of list(p.brand)) assert.equal(words.filter((w) => w === word).length, list(p.name).includes(word) && !p.full && p.brand !== p.name ? words.filter((w) => w === word).length : 1, `${askAbout(p).title}`);
  }
  assert.equal(askAbout(products.find((p) => p.id === "reeses-everyday-reeses")).title, "Ask about Reese's peanut butter cups");
});

test("first tries, kept: 25 more ways to say no, and 60 searches", () => {
  for (const [typed, out] of NO_AGAIN) assert.ok(!shownFor(typed).some((p) => out.test(p.id)), typed);
  for (const [typed, id] of NEW_SEARCHES) {
    const rows = shownFor(typed).map((p) => p.id);
    if (id) assert.ok(rows.includes(id), `${typed}: ${rows}`);
    else assert.deepEqual(rows, [], typed);
  }
});

/* ---------- a sentence that isn't a plain search (rule 36) ---------- */
// The kit's own list of sentences that must never pass as a plain search. X is a listed item.
const NOT_PLAIN = [...fs.readFileSync(new URL("../../../scripts/plain-check.mjs", import.meta.url), "utf8").match(/const NOT_PLAIN = \[([\s\S]*?)\n\];/)[1].matchAll(/"(?:[^"\\]|\\.)*"/g)].map(([line]) => JSON.parse(line));
const SIX = ["Doritos", "ketchup", "butter", "ube ice cream", "Dial bar soap", "corned beef"];
/** Forty of our own, written before the check was tuned. */
const SAID = [
  "X? we'd sooner starve", "our regulars boo when they see X", "please make X disappear", "the health inspector frowned at X", "X got us in trouble", "kindly withhold the X this round", "X ain't it", "we've graduated from X",
  "X and us are not friends", "strictly X-less", "X put three kids in the nurse's office", "customers return X", "hard no on X", "the X experiment is finished", "X flopped", "rather see anything except for X", "boycotting X", "my wife forbids X",
  "X is not welcome", "I'd pay you to keep X", "we're X-averse", "let's pretend X doesn't exist", "unsubscribe us from X", "X expired on us twice", "mold on the X again", "the X recall scared us", "we don't do X", "X isn't our thing", "veto X",
  "if it's X don't bother", "substitute anything for X", "X is overkill for us", "please reconsider sending X", "X never sells here", "wean us off X", "X was the problem",
];
test(`${NOT_PLAIN.length + SAID.length} sentences that might mean no list nothing until the buyer asks to see it`, () => {
  assert.ok(NOT_PLAIN.length > 180);
  const shown = [...NOT_PLAIN, ...SAID].flatMap((line) => SIX.map((item) => [line.replaceAll("X", item), item])).filter(([typed, item]) => {
    const { items, like, unsure, refused } = find(products, typed);
    const rows = [...items, ...like];
    // "Everything but the Doritos" may list everything but the Doritos.
    const theirs = shownFor(item);
    return rows.length > 0 && !unsure && (!refused || rows.some((p) => theirs.includes(p)));
  }).map(([typed]) => typed);
  assert.deepEqual(shown, []);
});
test("a no stops where they say what they need", () => {
  for (const typed of ["no Doritos, need Lay's", "no Doritos, want Lay's and ketchup", "don't send Doritos, send Lay's"]) {
    const { items, like, left } = find(products, typed);
    const brands = [...items, ...like].map(({ brand }) => brand);
    assert.ok(brands.includes("Lay's") && !brands.includes("Doritos"), typed);
    assert.deepEqual(left, ["Doritos"], typed);
  }
});
test("orders written the way people text them stay open", () => {
  const held = CHATTY.filter((typed) => find(products, typed).unsure);
  console.log(`${held.length} of ${CHATTY.length} chatty orders held back`);
  assert.ok(held.length / CHATTY.length < 0.1, held.join("; "));
});
test("small talk before a request that isn't one keeps the list closed", () => {
  assert.deepEqual(TRICKS.filter((typed) => { const { items, like, unsure } = find(products, typed); return items.length + like.length > 0 && !unsure; }), []);
});
test("ordinary searches are never held back", () => {
  const plain = [...new Set([...CASES.map(([typed]) => typed), ...NEW_SEARCHES.map(([typed]) => typed), ...names])].map((typed) => find(products, typed)).filter(({ items, like }) => items.length + like.length > 0);
  const held = plain.filter(({ unsure }) => unsure).map(({ text }) => text);
  console.log(`${held.length} of ${plain.length} plain searches held back`);
  assert.ok(held.length / plain.length < 0.01, held.join("; "));
  for (const typed of ["2 cs Doritos for Friday", "don't forget the ketchup", "may butter ba kayo", "reorder ketchup same as last week", "ketch", "spagetti", "chocolate covered macadamia", "hotel in Tumon needs 5 cases of corned beef by Monday"]) assert.ok(!find(products, typed).unsure && !find(products, typed).untold, typed);
});
test("the rest of a search with a “no” in it is still a plain search", () => {
  for (const typed of ["chips, no Doritos", "2 cs lays, 3 cs cheetos, no doritos", "ice cream no ube", "soap -dial"]) {
    const got = find(products, typed);
    assert.ok(got.items.length + got.like.length > 0 && !got.unsure, typed);
  }
});

/* ---------- round 5 ---------- */
const said = (p) => `${p.brand} ${p.name}${p.kinds ? ` (${p.kinds.join(", ")})` : ""}`;
test("what they ruled out stays off, and what they asked for is there", () => {
  const wrong = [];
  for (const [typed, out, wanted] of RULED_OUT) {
    const { items, like, unsure } = find(products, typed);
    const rows = [...items, ...like].map(said).join("\n");
    if ((out && !unsure && out.test(rows)) || (wanted && (unsure || !wanted.test(rows)))) wrong.push(`${typed} → ${rows.replaceAll("\n", ", ")}`);
  }
  assert.deepEqual(wrong, []);
});
test("“butter, no cheese”: the butter is there for every pair of kinds, unless the one could be inside the other", () => {
  const groups = [...new Set(products.map((p) => p.group))].map((group) => products.filter((p) => p.group === group));
  const shown = [];
  let asked = 0;
  let gone = 0;
  for (const mine of groups) for (const theirs of groups) if (mine !== theirs) for (const [i, p] of mine.slice(0, 2).entries()) {
    const q = theirs[i % theirs.length];
    for (const [want, not] of [[p.is[0], q.is[0]], [p.name, fullName(q)]]) {
      const typed = `${want}, no ${not}`;
      const { items, like, unsure, left } = find(products, typed);
      const rows = [...items, ...like];
      asked += 1;
      if (!unsure && rows.some((row) => row === q || row.is.includes(not))) shown.push(typed);
      if (left.some((name) => rows.some((row) => has(list(`${row.brand} ${row.name}`), list(name))))) shown.push(`${typed}: says ${left}`);
      if (unsure || !rows.includes(p)) gone += 1;
    }
  }
  assert.deepEqual(shown, []);
  console.log(`${gone} of ${asked} pairs list nothing, because one could be inside the other`);
  assert.ok(gone / asked < 0.05, `${gone} of ${asked}`);
});
test("“no X”, “no X or Y” and “no Y or X” leave out both, for every name on the list", () => {
  const all = products.flatMap((p) => [...new Set([fullName(p), p.is[0]])].map((name) => [name, (row) => row === p || row.is.includes(name)]));
  const shown = [];
  for (const [i, [name, is]] of all.entries()) {
    const [other, isOther] = all[(i * 11 + 5) % all.length];
    for (const [typed, out] of [[`everything, no ${name}`, [is]], [`everything, no ${name} or ${other}`, [is, isOther]], [`everything, no ${other} or ${name}`, [is, isOther]]]) {
      // "Everything, no Raisinets" keeps the other candies on that row, with the Raisinets off it.
      if (shownFor(typed).some((row) => out.some((test_) => test_(row)) && !(row.kinds && !products.includes(row) && !/raisinet/i.test(row.kinds.join(" "))))) shown.push(typed);
    }
  }
  assert.deepEqual(shown, []);
});
test("sixty more searches, thirty of them chatty", () => {
  const all = (typed) => shownFor(typed).map(said).join("\n");
  for (const [typed, wanted] of ROUND_5) {
    if (wanted[0] === "ALL") assert.ok(find(products, typed).browse && shownFor(typed).length === products.length, typed);
    else if (wanted.length === 0) assert.equal(all(typed), "", typed);
    else for (const one of wanted) assert.match(all(typed), one, typed);
  }
  const held = ROUND_5_CHATTY.filter(([typed, wanted]) => find(products, typed).unsure || !wanted.every((one) => one.test(all(typed))));
  assert.ok(held.length <= 5, held.map(([typed]) => typed).join("; "));
});
test("what was left out is named only when it was, and nothing else on screen is it", () => {
  assert.deepEqual((({ left, food }) => ({ left, food }))(find(products, "butter and cheese, no cheese")), { left: ["cheese"], food: true });
  assert.deepEqual(find(products, "need 5 cs ketchup, no mustard").left, []);
  assert.equal(find(products, "dish liquid, no Ajax").food, false);
  assert.equal(find(products, "Doritos, no Doritos").none, true);
  assert.equal(find(products, "butter, no xylophone").none, false);
  assert.deepEqual(find(products, "2 cs lays, eggs! thx").missing, ["eggs"]);
  assert.equal(find(products, "mop").tool, true);
});

/* ---------- round 6 ---------- */
const rowsOf = (typed) => { const got = find(products, typed); return got.unsure ? "held" : [...got.items, ...got.like].map((p) => `${p.id}:${p.kinds ?? ""}`).sort().join(" "); };
const MANNERS = ["please", "pls", "thanks", "thank you", "ty", "tnx", "salamat", "for now", "this time", "today", "on this order", "hi"];
const EACH_NAME = [...new Set([...products.map((p) => p.brand).filter(Boolean), ...products.map((p) => p.is[0])])];
test("manners before or after a “no” never change the rows", () => {
  const typed = [...new Set([...RULED_OUT.map(([text]) => text), ...NO_AGAIN.map(([text]) => text), ...ROUND_6.map(([text]) => text), ...NO_7.map(([text]) => text), ...ROUND_7.flatMap(([text, out]) => (out ? [text] : [])), ...EACH_NAME.flatMap((a, i) => [`no ${a}`, `no ${a} or ${EACH_NAME[(i * 7 + 3) % EACH_NAME.length]}`, `${EACH_NAME[(i * 5 + 11) % EACH_NAME.length]}, no ${a} or ${EACH_NAME[(i * 7 + 3) % EACH_NAME.length]}`])])];
  const changed = typed.flatMap((text, i) => {
    const plain = rowsOf(text);
    return [0, 1, 2, 3].map((n) => MANNERS[(i + n * 3) % MANNERS.length]).flatMap((word, n) => (n % 2 ? [`${text} ${word}`, `${text}, ${word}`] : [`${word} ${text}`, `${text} ${word}`])).filter((polite) => rowsOf(polite) !== plain);
  });
  assert.deepEqual(changed, []);
});
test("nothing named after a “no” is on a row, in any hour, or behind “Show what we matched”", () => {
  const every = products.flatMap((p) => [...new Set([fullName(p), p.brand, ...p.is.slice(0, 2)])].filter(Boolean).map((name) => [name, (row) => row === p || row.brand === name || row.is.includes(name)]));
  const shown = [];
  let behind = 0;
  for (const [i, [a, isA]] of every.entries()) {
    const [b, isB] = every[(i * 13 + 7) % every.length];
    for (const [typed, out] of [[`no ${a}`, [isA]], [`no ${a} or ${b}`, [isA, isB]], [`no ${b} or ${a} please`, [isA, isB]], [`no ${a} and ${b} please`, [isA, isB]], [`everything except ${a} and ${b}`, [isA, isB]], [`snacks and drinks except ${a} or ${b}, thanks`, [isA, isB]], [`${b}? never again. no ${a}`, [isA]]]) {
      // The rows behind the button are these same rows, and picking an hour only narrows them.
      const { items, like, unsure } = find(products, typed);
      if (unsure) behind += 1;
      // "Everything except Raisinets" may keep the row they come on, once the Raisinets are off it.
      const whole = (row) => products.find((p) => p.id === row.id);
      if ([...items, ...like].some((row) => out.some((is) => is(row) && !((row.kinds ?? []).length < (whole(row).kinds ?? []).length && typed.includes("except"))))) shown.push(typed);
    }
  }
  console.log(`${every.length * 7} refusals, ${behind} behind the button, ${shown.length} shown`);
  assert.deepEqual(shown, []);
});
test("“no X and Y” leaves out both, unless they ask for the second one", () => {
  for (const [a, b] of [["Doritos", "ketchup"], ["ketchup", "butter"], ["milk", "chips"], ["ice cream", "dish liquid"], ["Lay's", "water"], ["ketchup", "drinks"]]) {
    for (const typed of [`no ${a} and ${b}`, `no ${a} and ${b} please`, `no ${a} & ${b} on this order`, `without ${a} and ${b}, thanks`]) assert.deepEqual(shownFor(typed), [], typed);
    for (const typed of [`no ${a}, ${b} please`, `no ${a} and 2 cs ${b}`, `no ${a}, need ${b}`]) assert.ok(shownFor(typed).length > 0, typed);
  }
});
test("a word for a whole aisle leaves out the aisle", () => {
  const aisles = { drinks: ["Juice", "Cold tea and water", "Coffee and creamer", "Shakes"], beverages: ["Juice", "Cold tea and water"], "cold drinks": ["Juice", "Cold tea and water"], snacks: ["Chips", "Macadamias", "Chocolate and candy", "Gum"], candy: ["Chocolate and candy", "Gum"], sweets: ["Chocolate and candy", "Ice cream and frozen treats"], dessert: ["Ice cream and frozen treats"], desserts: ["Ice cream and frozen treats"], treats: ["Ice cream and frozen treats"], frozen: ["Pizza and meals", "Ice cream and frozen treats"], "frozen food": ["Pizza and meals", "Ice cream and frozen treats"], "canned goods": ["Canned"], "baby food": ["Baby food"], "cleaning supplies": ["Dishes and surfaces", "Laundry"], cleaning: ["Dishes and surfaces"], laundry: ["Laundry"], toiletries: ["Hands and body"], sauces: ["Sauces"], condiments: ["Sauces"] };
  const shown = [];
  for (const [word, groups] of Object.entries(aisles)) for (const typed of [`everything except ${word}`, `everything except ketchup and ${word}`, `everything except ${word}, Doritos and ketchup`, `everything except ketchup, ${word} and Doritos`, `anything but ketchup and ${word}`, `no ${word}`, `no Doritos or ${word}`, `no ketchup, ${word} or Doritos`, `all of it except ketchup and ${word} please`, `chips and juice, no ketchup or ${word}`, `NO: ketchup, ${word}`]) {
    const { items, like } = find(products, typed);
    if ([...items, ...like].some((p) => groups.includes(p.group))) shown.push(typed);
  }
  assert.deepEqual(shown, []);
  assert.ok(shownFor("everything except drinks").length > 60);
  assert.ok(!shownFor("everything except ketchup and water").some((p) => p.is.includes("water")));
  assert.deepEqual(shownFor("everything except ketchup and breakfast"), []);
});
test("one flavor under two names goes out together", () => {
  for (const [typed, gone] of [["ice cream cones, no caramel", /dulce|caramel/i], ["ice cream, no toffee", /dulce|caramel/i], ["ice cream, no dulce de leche", /caramel|dulce/i], ["iced coffee, no chocolate", /mocha/i], ["iced coffee, no coffee flavor mocha", /mocha/i], ["ube ice cream, no jackfruit", /langka/i], ["ube ice cream, no coconut", /macapuno/i], ["chips, no seaweed", /nori/i], ["gum, no cinnamon", /big red/i], ["gum, no mint", /mint|winterfresh|eclipse/i], ["tea, no green tea", /honey green/i], ["ice cream, no marshmallow", /rocky|lucky/i], ["ice cream, no chocolate", /cookies.*cream|oreo|rocky|drumstick/i], ["butter but no salted", /spreadable/i], ["butter, no salted butter", /spreadable/i], ["macadamias, no salted", /sea salt|honey roasted|garlic/i]]) assert.doesNotMatch(shownFor(typed).map(said).join("\n"), gone, typed);
});
test("round 6 searches", () => {
  const wrong = [];
  for (const [typed, out, wanted] of ROUND_6) {
    const { items, like, unsure } = find(products, typed);
    const rows = [...items, ...like].map(said).join("\n");
    if ((out && out.test(rows)) || (wanted && (unsure || !wanted.test(rows)))) wrong.push(`${typed} → ${rows.replaceAll("\n", ", ")}`);
  }
  assert.deepEqual(wrong, []);
});
test("the usual misspelling is left out like the name itself", () => {
  for (const [typed, gone] of [["candy, no reeces", /reese/i], ["ketchup, no heins", /heinz/i], ["chips, no dorritos", /doritos/i], ["chips, no chetos", /cheetos/i], ["candy, no hershys", /hershey/i], ["body wash, no irsh spring", /irish/i], ["candy, no cadberry", /cadbury/i], ["pizza, no digorno", /digiorno/i], ["juice, no oranje", /orange/i], ["milk, no choclate", /chocolate/i], ["milk, no strawbery", /strawberry/i]]) assert.doesNotMatch(shownFor(typed).map(said).join("\n"), gone, typed);
});
test("a word still being typed shows what it could become, and leaves out what a “no” could become", () => {
  for (const name of ["ice cream", "orange juice", "potato chips", "peanut butter cups", "ketchup", "whipping cream", "corned beef", "body wash", "bibingka mix", "black tea"]) for (let n = 2; n <= name.length; n += 1) {
    const typed = name.slice(0, n);
    if (typed.endsWith(" ") || /^(?:or|to|bo|bi|po|pea|pot|corn)$/.test(typed)) continue;
    const whole = shownFor(name).map((p) => p.id);
    assert.ok(shownFor(typed).some((p) => whole.includes(p.id)), typed);
  }
  for (const [start, name, gone] of [["chips, no ", "Doritos", /Doritos/], ["milk, no ", "strawberry", /Strawberry/], ["candy, no ", "Reese's", /Reese/], ["chips, no Cheetos, ", "Doritos", /Cheetos|Doritos/], ["ice cream, no ", "caramel", /Caramel|Dulce/]]) for (let n = 1; n <= name.length; n += 1) assert.doesNotMatch(shownFor(start + name.slice(0, n)).map(said).join("\n"), gone, start + name.slice(0, n));
});
test("2,000 made-up orders: everything named is shown or named under “Also in your question”", () => {
  let seed = 7;
  const pick = (all) => all[Math.floor(((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) * all.length)];
  const lost = [];
  for (let i = 0; i < 2000; i += 1) {
    const things = [...new Map(Array.from({ length: 2 + (i % 3) }, () => pick(i % 4 === 0 ? [...ORDERED, ...UNLISTED] : ORDERED))).entries()];
    const typed = pick(["", "", "need ", "hi, can I get ", "price on ", "we want "]) + things.map(([name], k) => (k ? pick([", ", " and ", "\n", " & ", " plus ", " with "]) : "") + pick(["", "", "frozen ", "2 cases of ", "5 cs ", "chamorro bbq ", "some ", "local "]) + name).join("") + pick(["", "", " for fiesta", " by Friday", " please", " for 100 people", ", what do you have"]);
    const { items, like, missing, unsure } = find(products, typed);
    const rows = [...items, ...like].map((p) => p.id);
    if (unsure || (rows.length === 0 && things.every(([, row]) => !row))) continue;
    if (things.some(([name, row]) => (row ? !rows.some((id) => row.test(id)) : !missing.some((part) => part.toLowerCase().includes(name.replace(/e?s$/, "")))))) lost.push(typed);
  }
  assert.deepEqual(lost, []);
});
test("a brand stays with its own part of an order", () => {
  assert.deepEqual(ids(find(products, "Lay's chips, Quaker oats and Palmolive dish soap").items), ["lays-flavored-chips", "lays-potato-chips", "palmolive-dish-liquid", "quaker-old-fashioned-oats"]);
  const both = find(products, "What's the price of ube ice cream and do you deliver to Saipan?");
  assert.equal(both.service, "delivery");
  assert.ok(both.items.some((p) => p.id === "magnolia-gold-label-ube-ice-cream"));
});

/* ---------- round 7 ---------- */
const rowsFor = (typed) => {
  const got = find(products, typed);
  return { ...got, rows: [...got.items, ...got.like].map(said).join("\n") };
};
test("round 7: every search in the three reports, and 85 fresh ones", () => {
  const wrong = [];
  for (const [typed, out, wanted] of [...ROUND_7, ...NO_7.map(([typed, out]) => [typed, out, null]), ...NEW_7.map(([typed, wanted]) => [typed, null, wanted])]) {
    const { rows, unsure } = rowsFor(typed);
    if ((out && out.test(rows)) || (wanted && (unsure || !wanted.test(rows)))) wrong.push(`${typed} → ${rows.replaceAll("\n", ", ")}`);
  }
  assert.deepEqual(wrong, []);
});
test("what was left out is named in full, as printed", () => {
  for (const [typed, left] of [["Ube ice cream except rocky road and langka", ["Rocky Road", "Langka"]], ["ube ice cream, no rocky road", ["Rocky Road"]], ["UHT milk except low fat", ["Low fat"]], ["ketchup asap or no deal", []], ["breakfast items, skip the coffee", ["coffee"]]]) assert.deepEqual(find(products, typed).left, left, typed);
});
test("no pair of flavors they turn down stays on any row, in every row that has flavors", () => {
  const leaks = [];
  const unnamed = [];
  let tried = 0;
  for (const p of products.filter((one) => one.kinds)) {
    const names = shortKinds(p);
    for (const [i, a] of names.entries()) for (const [k, b] of names.entries()) if (i !== k) for (const no of ["except", "no", "without", "but not", "minus", "hold"]) for (const join of [" and ", " or ", ", ", "/"]) {
      const typed = `${p.brand} ${p.name} ${no} ${a}${join}${b}`;
      const got = find(products, typed);
      const rows = [...got.items, ...got.like];
      tried += 1;
      // The rows behind "Show what we matched" are these same rows.
      if (rows.some((row) => (row.kinds ?? []).some((kind, x) => [a, b].includes(shortKinds(row)[x]) || kind === p.kinds[i] || kind === p.kinds[k]))) leaks.push(typed);
      if (rows.some((row) => row.id === p.id) && ![a, b].every((name) => got.left.includes(name) || got.asks?.things.includes(name))) unnamed.push(`${typed}: ${got.left}`);
    }
  }
  console.log(`${tried} pairs of flavors, ${leaks.length} shown`);
  assert.ok(tried > 6000);
  assert.deepEqual([leaks, unnamed], [[], []]);
});
// Every list of words in the kit's own reader.
const KIT_WORDS = [...new Set([...fs.readFileSync(new URL("../../kit/plain.ts", import.meta.url), "utf8").matchAll(/"((?:[a-z'’-]+ ){6,}[a-z'’-]*)"/g)].flatMap((all) => all[1].split(" ")).filter((word) => /^[a-z]{3,}$/.test(word)))];
test(`none of the kit's ${KIT_WORDS.length} everyday words is read as a brand or a flavor`, () => {
  assert.ok(KIT_WORDS.length > 2500);
  // Misspelled on purpose in the kit's lists, or short for the thing itself.
  const SLIPS = new Set("choco chocolatey sause souce chedder mozarella mozerella parmesean potatoe".split(" "));
  const bare = (text) => text.toLowerCase().normalize("NFKD").replace(/\p{M}|['’]/gu, "");
  const turned = [];
  for (const word of KIT_WORDS) {
    if (SLIPS.has(word)) continue;
    const fixed = bare(respell(products, `need ${word} today`));
    if (fixed !== `need ${word} today` && !fixed.includes(word.replace(/s$/, ""))) turned.push(`${word}: ${fixed}`);
    for (const name of find(products, `ketchup, no ${word}`).left) if (!bare(name).includes(word.replace(/e?s$/, ""))) turned.push(`no ${word}: left out ${name}`);
  }
  assert.deepEqual(turned, []);
});
test("a question joined to a question joined to a question never breaks the search", () => {
  const start = ["can you tell me if", "do you know if", "let me know if", "i was wondering if", "just checking if", "any idea if", "not sure if", "wondering whether", "is it true that", "tell me whether", "may i know if", "pls advise if", "my boss wants to know if", "sorry, but", "is there any chance", "what happens if", "why is it that", "hafa adai, is it ok if", "before i drive over,", "quick question,"];
  const join = ["or if", "and if", "if not", "whether", "do you know if", "can you tell me if", "or whether"];
  const clause = ["the bakery department is open on Sundays", "you are open", "we can pick up butter", "you deliver to Saipan", "you have ketchup in stock", "no Doritos are left"];
  for (const [i, open] of start.entries()) for (const [j, by] of join.entries()) for (const [a, one] of clause.entries()) {
    const two = clause[(a + 1 + ((i + j) % (clause.length - 1))) % clause.length];
    const three = clause[(a + i + j) % clause.length];
    for (const typed of [`${open} ${one} ${by} ${two}?`, `${open} ${one} ${by} ${two} ${join[(i + j) % join.length]} ${three}`]) assert.equal(find(products, typed).text, typed);
  }
});
test("if the search ever breaks, their words stay and they can ask", () => {
  const { error } = console;
  console.error = () => {};
  try {
    const typed = "2 cs ketchup, no Doritos";
    const got = safely(() => {
      throw new RangeError("Maximum call stack size exceeded");
    })(products, typed);
    assert.deepEqual({ text: got.text, rows: got.items.length + got.like.length, refused: got.refused, left: got.left }, { text: typed, rows: 0, refused: false, left: [] });
  } finally {
    console.error = error;
  }
});
test("every heading on the list can be left out, and takes its whole section with it", () => {
  const wrong = [];
  for (const { name, groups } of KINDS) for (const [heading, under] of [[name, groups], ...groups.map((group) => [group, [group]])]) for (const typed of [`everything except ${heading}`, `everything but ${heading}`, `everything except ${heading.toLowerCase()} please`, `everything, no ${heading.toLowerCase()}`]) {
    const { items, like } = find(products, typed);
    const shown = [...items, ...like];
    if (shown.length < 30 || shown.some((p) => under.includes(p.group))) wrong.push(`${typed}: ${shown.length}`);
  }
  assert.deepEqual(wrong, []);
});
test("one word that can only be one thing we list is that thing", () => {
  for (const [typed, count] of [["Magnolia", 1], ["small carton", 3], ["unsalted macadamias", 1]]) {
    const { items, like } = find(products, typed);
    assert.deepEqual([items.length, like.length], [count, 0], typed);
  }
});
test("“Also in your question” names each thing once, by its own name", () => {
  for (const [typed, named] of [
    ["ketchup, trays of eggs for our hotel by Friday, trays of eggs", ["trays of eggs"]],
    ["ketchup x3, laundry zorp x1, forks yeet", ["laundry zorp", "forks yeet"]],
    ["coffee, milk, sugar and cups", ["sugar", "cups"]],
    ["need Similac, stores are all out", []],
  ]) assert.deepEqual(find(products, typed).missing, named, typed);
});
test("“still have ketchup?” asks us, “we still have ketchup” doesn't want more", () => {
  for (const typed of ["still have ketchup?", "hello, still have ketchup? need 3 cs", "you still carry ketchup?"]) assert.match(rowsFor(typed).rows, /ketchup/i, typed);
  for (const typed of ["we still have ketchup", "we still have ketchup, need butter"]) assert.doesNotMatch(rowsFor(typed).rows, /ketchup/i, typed);
});
test("a no after joined names covers every one of them, and nothing with an amount of its own", () => {
  const NAMES = [["Doritos", /doritos/i], ["ketchup", /ketchup/i], ["Fabuloso", /fabuloso/i], ["corned beef", /corned/i], ["Kit Kat", /kit kat/i], ["cream cheese", /cream cheese/i]];
  const AFTER = ["are off the list", "are a no go", "are out", "didn't sell", "are off the menu", "are off the table", "we don't need", "aren't needed", "are cancelled", "not this time", "(skip both)", "are a no", "never again", "can wait till next month"];
  const wrong = [];
  let tried = 0;
  for (const [i, [a, isA]] of NAMES.entries()) for (const [k, [b, isB]] of NAMES.entries()) if (i !== k) for (const [n, after] of AFTER.entries()) for (const join of [" and ", " or ", " & ", "/", ", "]) {
    const [c, isC] = NAMES[(k + 1 + (n % 4)) % NAMES.length];
    const three = c === a || c === b || after.includes("both") ? [] : [[`${c}, ${a}${join}${b} ${after}`, [isA, isB, isC]]];
    for (const [typed, out, wanted] of [[`${a}${join}${b} ${after}`, [isA, isB]], [`${a}${join}${b} ${after}, 2 cs butter sheets`, [isA, isB], /butter sheets/i], [`2 cs butter sheets, ${a}${join}${b} ${after}`, [isA, isB], /butter sheets/i], ...three]) {
      const { rows } = rowsFor(typed);
      tried += 1;
      if (out.some((is) => is.test(rows)) || (wanted && !wanted.test(rows))) wrong.push(typed);
    }
  }
  console.log(`${tried} with the no at the end, ${wrong.length} wrong`);
  assert.deepEqual(wrong, []);
  assert.match(rowsFor("ketchup and butter are sold out here, send 2 cases").rows, /ketchup[\s\S]*butter/i);
  assert.match(rowsFor("we don't have enough ketchup, please send 4").rows, /ketchup/i);
  assert.match(rowsFor("rice, ketchup (skip), Doritos").rows, /^(?![\s\S]*ketchup)[\s\S]*doritos/i);
});
test("the same rows whichever side the no is on, and “do not substitute X with Y” wants the X", () => {
  const pairs = [["Doritos", "Lay's"], ["ketchup", "BBQ sauce"], ["Fabuloso", "dish soap"], ["Kit Kat", "gum"], ["corned beef", "spaghetti"], ["butter", "milk"]];
  for (const [x, y] of pairs) {
    const rows = rowsFor(`${y}, no ${x}`).rows;
    assert.ok(rows, y);
    for (const ask of ["how much for", "can I get", "do you have", "need", "price on", "send", "looking for", "what's the price of", "I want", "quote for"]) assert.equal(rowsFor(`no ${x}, ${ask} ${y}`).rows, rows, `no ${x}, ${ask} ${y}`);
    for (const typed of [`do not substitute ${x} with ${y}`, `${x}, no substitutions such as ${y}`, `${x} please, ${y} is out of the question`]) assert.equal(rowsFor(typed).rows, rowsFor(`${x}, no ${y}`).rows, typed);
  }
});

/* ---------- the lead's search check, on 200 orders each ---------- */
// "=" is exact, "!" leaves nothing over, "?" may ask instead.
const PRE_NAMES = [["Doritos",/doritos/i],["ketchup",/ketchup/i],["Fabuloso",/fabuloso/i],["corned beef",/corned/i],["Kit Kat",/kit kat/i],["cream cheese",/cream cheese/i],["Lay's",/lay's/i],["orange juice",/juice/i],["spaghetti",/fiesta spaghetti/i],["pizza",/digiorno/i],["lasagna",/lasagna/i],["laundry detergent",/purex/i],["toothpaste",/colgate toothpaste/i],["Similac",/similac/i],["Hot Pockets",/hot pockets/i],["body wash",/body wash/i],["oatmeal",/oats/i],["UHT milk",/uht/i],["whipping cream",/whipping/i],["poultry",/poultry/i]];
const PRE_CHECK = [
["A is the one I don't want. B please.","B","A"],["A I don't need. B please","B","A"],["A isn't what I want. B please","B","A"],["A and B are off the list. What else do you have?","","AB"],["A and B are a no go, send 2 cs C","C","AB"],["A & B didn't sell, C please","C","AB"],["A, B and C are out","","ABC"],["A and B are sold out here, send 2 cs","AB",""],
["A (skip), B, C","BC","A"],["B, A (skip), C","BC","A"],["A or B but not C","AB","C"],["A + B - C","AB?","C"],["make that 2 cs B only","B",""],
["2 cs A, 1 cs B for our new place in Tumon. Opening Jan 15. Thanks! - Ben","AB!",""],["We don't have a wholesale account yet, need 5 cs A.","A",""],["u got A","A=",""],["do yall have A","A=",""],["can u send A","A=",""],["ur A price","A",""],["r A in stock","A",""],
["A or B but no B","A?","B"],["A and B, scratch B","A?","B"],["A and B, scratch the B","A?","B"],["A and B, drop the B","A?","B"],["A 2 cs, B 1 cs, cancel A","B","A"],["no thanks on A, B please","B","A"],["not a fan of A. B 5 cases","B","A"],["we're loaded with A so just the B","B?","A"],["A and B, just the second one","B?","A"],["A and B, just the first one","A?","B"],["not on the A, B please","B","A"],["cans, do not include A or B","C?","AB"],
["Mosa's - 4 cs A, 2 cs B","AB",""],["P.O. 4471 - 12 bx A, 6 bx B","AB",""],["Tumon Bay Mall - 12 A, 6 B","AB",""],["can you drop 5 cases A tomorrow","A",""],["no A left, send 4","A",""],["no A on the shelf, need 3 cases","A",""],
["A qty 12","A=",""],["A qty: 12","A=",""],["A quantity 4","A=",""],["A ea 5","A=",""],["A x5","A=",""],["A 10 B 6","AB",""],["A x2 B x3","AB=",""],["A qty 2 B qty 3","AB=",""],["A 2 B 3 C 1","ABC=",""],["2 A 3 B","AB=",""],["2 A","A=",""],["5 A, 3 B and 1 C","ABC=",""],["PO#4471 A 10","A",""],["A qty 5, B qty 6","AB",""],["A w/o B","A?","B"],["5 cs A (NOT B)","A?","B"],["2 cs A, no B, and 2 cs C","AC?","B"],["Hey, could you guys send over a couple cases of A to our restaurant tomorrow morning?","A!",""],["A or lightbulbs","A",""],["A or paper plates","A",""],["would you mind sending A","A=",""],
["4 cs A, 2 cs B -Joe","AB!",""],["4 cs A, 2 cs B - Joe","AB!",""],["4 cs A, 2 cs B (Joe @ Proa)","AB!",""],["4 cs A, 2 cs B. Thanks! -Joe at Proa","AB!",""],["2 cs A, deliver to 123 Marine Corps Dr","A!",""],["cancel the A keep the B","B","A"],["cancel the A, keep the B","B","A"],["keep the A, cancel the B","A","B"],["nix the A, double the B","B","A"],["hold the A, double the B","B","A"],["5 cs A; hold B","A?","B"],["A x3 B x2","AB=",""],["A x4","A=",""],["A qty 4 large","A",""],["A, no lightbulbs","A",""],["A, no paper plates","A",""],["A, no sriracha","A",""],["A, no Tide","A",""],["A, no batteries","A",""],["A but not shiny","A",""],["A but not fancy","A",""],["bin the A, B please","B?","A"],["A next month, B now","B","A"],["2 boxes A","A",""],["just A: no B","A?","B"]];
test("the lead's search check: a no after the name, one item in an order, and ordinary orders", () => {
  let seed = 11;
  const pick = () => PRE_NAMES[Math.floor(((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) * PRE_NAMES.length)];
  const wrong = [];
  for (const [form, wanted, never] of PRE_CHECK) for (let i = 0; i < 200; i += 1) {
    const three = [];
    while (three.length < 3) {
      const one = pick();
      if (!three.includes(one)) three.push(one);
    }
    const by = { A: three[0], B: three[1], C: three[2] };
    const typed = form.replace(/\b([ABC])\b/g, (_, key) => by[key][0]);
    const got = find(products, typed);
    const rows = [...got.items, ...got.like].map(said);
    // Baby formula beside a food they turn down may be an allergy, so that one asks.
    const lost = wanted.includes("?") || (got.untold && typed.includes("Similac") && got.items.length + got.like.length === 0) ? [] : [...wanted.replace(/[=!?]/g, "")].filter((key) => got.unsure || !rows.some((row) => by[key][1].test(row)));
    const shown = [...never].filter((key) => rows.some((row) => by[key][1].test(row)));
    if (lost.length || shown.length || (wanted.includes("!") && got.missing.length) || (wanted.includes("=") && got.items.length === 0)) wrong.push(`${typed}: lost ${lost}, shown ${shown}, over ${got.missing}`);
    if (got.left.some((name) => rows.some((row) => row.toLowerCase().includes(name.toLowerCase())))) wrong.push(`${typed}: says it left out ${got.left}`);
  }
  for (const [kind, some] of [["chips", ["Doritos", "Lay's", "Cheetos"]], ["ice cream", ["ube", "Oreo", "Drumstick"]], ["juice", ["orange", "mango"]], ["soap", ["Dial", "Palmolive"]], ["chocolate", ["Reese's", "Kit Kat", "Hawaiian Host"]], ["butter", ["butter sheets"]], ["gum", ["Doublemint", "Eclipse"]]]) for (const one of some) for (const typed of [`${kind} other than ${one}`, `${kind} besides ${one}`, `any ${kind} but ${one}`, `any ${kind} besides ${one}`, `${kind}, anything but ${one}`, `all ${kind} except ${one}`]) {
    const { rows, unsure } = rowsFor(typed);
    if (!rows || unsure || rows.toLowerCase().includes(one.toLowerCase())) wrong.push(typed);
  }
  for (const island of ["Saipan", "Saipan and Rota", "Rota", "Tinian", "Palau", "Chuuk", "Pohnpei"]) {
    if (find(products, `do u deliver to ${island}`).service !== "delivery") wrong.push(island);
    if (!/ketchup/i.test(rowsFor(`u deliver ketchup to ${island}?`).rows)) wrong.push(`ketchup to ${island}`);
  }
  assert.deepEqual(wrong, []);
});
test("every name on Home’s tables finds what it stands for, alone, with a count and beside something else", () => {
  const source = fs.readFileSync(new URL("./hours.ts", import.meta.url), "utf8");
  const names = [...source.matchAll(/id: "([^"]+)", label: "([^"]+)"/g)].map(([, id, label]) => [id, label]);
  assert.ok(names.length >= 18, String(names.length));
  const missed = [];
  for (const [id, label] of [...names, ["drumstick-variety-pack", "cones"]]) for (const typed of [label, label.toLowerCase(), `2 cs ${label}`, `Fabuloso, ${label}`]) if (!shownFor(typed).some((p) => p.id === id)) missed.push(typed);
  assert.deepEqual(missed, []);
});
test("“only” and “no” in front of a colon are about every line, and “not the ones with” is about the flavor", () => {
  const brands = (typed) => [...new Set(shownFor(typed).map((p) => p.brand))].sort();
  assert.deepEqual(brands("Palmolive only: dish soap, hand soap"), ["Palmolive"]);
  assert.deepEqual(brands("Dial only: hand soap, bar soap"), ["Dial"]);
  assert.deepEqual(brands("Lay's only: chips, ketchup"), ["Lay's"]);
  assert.deepEqual(find(products, "Lay's only: chips, ketchup").missing, ["ketchup"]);
  for (const brand of brands("Anchor only: butter, milk")) assert.match(brand, /^Anchor/);
  for (const [typed, never, wanted] of [
    ["unsalted only: butter, macadamias", /Hawaiian Sea Salt|Honey Roasted/, /Unsalted/],
    ["no lavender: Fabuloso, dish soap", /Lavender/, /Spring Fresh/],
    ["no chocolate: ice cream, macadamias, gum", /Chocolate|Rocky/, /Wrigley/],
    ["macadamias, not the ones with chocolate", /Chocolate/, /Honey Roasted/],
    ["ice cream, not the ones with ube", /Ube/, /Oreo/],
    ["Fabuloso, not the ones with lavender", /Lavender/, /Spring Fresh/],
    ["gum, not the ones with cinnamon", /Big Red/, /Doublemint/],
    ["no 1 L whipping cream, just small carton", /1 L|juice|milk/i, /small carton/],
    ["no large jar macadamias, just single serve", /jar|tub/i, /Honey Roasted/],
  ]) {
    const { rows, unsure } = rowsFor(typed);
    assert.ok(!unsure && wanted.test(rows) && !never.test(rows), `${typed}: ${rows}`);
  }
  // What's in it, no row says.
  for (const typed of ["ice cream, no gelatin", "pizza without lard", "pizza no yeast", "ice cream, no rum", "corned beef, no nitrates", "ice cream, no Nutella"]) assert.ok(find(products, typed).untold && shownFor(typed).length === 0, typed);
});
test("forty more orders, half with a no", () => {
  const wrong = [];
  for (const [typed, wanted, never] of [
    ["hafa adai, pls send 3 cs doritos and 2 cs lays, hold off on the cheetos for now", /Doritos[^]*Lay's/, /Cheetos/],
    ["our walk-in is full so no butter this round, just 4 cs UHT milk", /UHT/, /butter/i],
    ["2 cs colgate, 2 cs softsoap body wash, the shampoo we'll skip", /Colgate[^]*Softsoap/, /shampoo/i],
    ["can u do 5 cs pizza for sat? no hot pockets", /DiGiorno/, /Hot Pockets/],
    ["everything we got last time minus the spam", undefined, /corned|spam/i],
    ["need cream cheese but absolutely nothing with garlic", undefined, /garlic/i],
    ["macadamias yes, honey roasted no", /Unsalted/, /Honey Roasted/],
    ["any ice cream left besides the ube? party is Sunday", undefined, /ube/i],
    ["we ended up with too much ketchup, send bbq sauce only", /BBQ/, /ketchup/i],
    ["please take the oats off and add 2 cs orange juice", /Orange/, /oats/i],
    ["gum but the kids hate cinnamon", undefined, /Big Red/],
    ["Similac 2 cs, not the Ensure", /Similac/, /Ensure/],
    ["not ordering chips today, only drinks", /Sunkist/, /Lay's|Doritos|Cheetos/],
    ["our chef doesn't want the evaporated milk anymore, whipping cream is ok", /Whipping/, /Evaporated/],
    ["coffee creamer, liquid not powder", /Cold foam/i, /Powder|soap|wash/i],
    ["lose the taro milk tea, we want the black tea", /black tea/i, /taro/i],
    ["dish soap 4, hand soap 4, zero bleach", undefined, /bleach/i],
    ["do you have cheddar that isn't smoked", /Aged/, /Smoked/],
    ["corned beef 10 cs - but if it's only the big cans then no", undefined, /\b\B/],
    ["skip dessert this week, send lasagna and spaghetti", /Lasagna[^]*Spaghetti/i, /ice cream/i],
    ["good morning! this is Tess at Harbor Grill, can we get 6 cs striploin and 2 cs chicken thighs", /beef[^]*poultry/i],
    ["reorder: 4 butter sheets, 2 whipping cream, 1 cream cheese", /sheets[^]*Whipping[^]*Cream cheese/],
    ["how many bottles come in a case of heinz ketchup", /ketchup/], ["is the matcha macadamia still around", /Matcha/i], ["5 cs t grand milk tea assorted", /Milk tea/],
    ["wana get sum fabuloso n ajax", /Fabuloso[^]*Ajax/], ["1L uht full cream x 12", /UHT/], ["do you guys sell to walk ins? need 1 box of drumstick", /Drumstick/], ["kape at gatas po, 3 cs each", /coffee[^]*milk/i], ["what's in season for fish", /Fish/],
    ["PO 2231 / Reef Hotel / 4 cs irish spring, 4 cs palmolive shampoo", /Irish Spring[^]*shampoo/i], ["looking for the purple ice cream with cheese", /Ube/], ["frozen lasagna for 60 people how many trays", /Lasagna/], ["cheetos hot 3 cases asap po#881", /Cheetos/], ["lays bbq or truffle whichever is in", /Truffle/],
    ["baby formula advance", /Similac/], ["we'd like to try your gruyere in our bakery", /Gruyere/], ["sunkist apple small cartons for school lunch, 20 cs", /small carton/],
    ["starting a food truck, what do you have for hot dogs", undefined], ["need stuff for the bathroom amenities at our hotel", undefined],
  ]) {
    const { rows, unsure, missing } = rowsFor(typed);
    if (wanted && (unsure || !wanted.test(rows))) wrong.push(`${typed}: ${unsure ? "held" : rows}`);
    if (never?.test(rows) && !unsure) wrong.push(`${typed}: shows it`);
    if (/morning|anymore/.test(missing.join())) wrong.push(`${typed}: names ${missing}`);
  }
  assert.deepEqual(wrong, []);
});
/** Each side alone says what should show: everything the wanted one finds, less everything the other one is. */
const ONE_NOT_OTHER = [
  "im good on A just B", "I'm good on A, just the B", "we're all good on A, just the B", "we're set on A just the B", "loaded with A, just the B", "we're loaded with A, just B",
  "A next week, B now", "B now, A next week", "A next month, B now", "B now, A next month", "A later, B now", "B now, A later", "A not till friday, B now", "B, A not till friday", "A next month, B today", "B today, A next week",
  "no more A, B instead", "no more A B instead", "B instead of A", "swap A for B", "swap the A for the B", "switch from A to B", "switch A to B", "replace A with B",
  "A(no) B(yes)", "A: no B: yes", "A=no B=yes", "A no B yes", "A no, B yes", "B yes, A no", "minus A: 2 cs B", "w/o A: B 2", "get rid of the A, add B", "add B, get rid of the A", "instead of A, B", "instead of A can we get B", "no A, B instead", "A is too expensive, B instead", "we never use A. what B do you have",
];
const pairsOf = (names) => names.flatMap((a) => names.filter((b) => a !== b).map((b) => [a, b]));
const oneNotOther = (names, every) => {
  const alone = new Map(names.map((name) => [name, shownFor(name)]));
  const wrong = [];
  let tried = 0;
  for (const [n, [a, b]] of pairsOf(names).entries()) for (const [f, form] of ONE_NOT_OTHER.entries()) {
    if ((n + f) % every) continue;
    const [theirs, ours] = [alone.get(a), alone.get(b)];
    const wanted = ours.filter(({ id }) => !theirs.some((p) => p.id === id));
    const typed = form.replace(/\b([AB])\b/g, (_, key) => (key === "A" ? a : b));
    const got = find(products, typed);
    const rows = [...got.items, ...got.like];
    tried += 1;
    // A whole row they turned down may only stay with that kind off it.
    // "Swap Anchor for Anchor Food Professionals" is about the longer name.
    const leak = rows.filter((row) => row.brand !== b && theirs.some((p) => p.id === row.id && (p.kinds?.length ?? 0) <= (row.kinds?.length ?? 0) && !(p.kinds && row.kinds && p.kinds.every((kind) => !row.kinds.includes(kind)))));
    if (leak.length) wrong.push(`${typed}: shows ${ids(leak)}`);
    // "W/o milk: creamer 2" may be about what's in the creamer, so the page may ask.
    if (got.untold && /^w\/o (?:milk|macadamias|beef|chicken|fish|butter|cream cheese)\b/i.test(typed)) continue;
    if (wanted.length && (got.unsure || !wanted.some(({ id }) => rows.some((row) => row.id === id)))) wrong.push(`${typed}: lost ${b}${got.unsure ? ", held" : ""}`);
  }
  return { wrong, tried };
};
const EVERY_KIND = ["chips", "cookies", "ice cream", "gum", "candy", "macadamias", "pizza", "lasagna", "spaghetti", "ketchup", "bbq sauce", "butter", "butter sheets", "cream cheese", "cheddar", "whipping cream", "milk", "evaporated milk", "creamer", "coffee", "iced coffee", "juice", "tea", "milk tea", "water", "corned beef", "fish", "chicken", "beef", "oats", "infant formula", "toothpaste", "body wash", "bar soap", "hand soap", "dish soap", "laundry detergent", "shampoo", "popsicles", "cones"];
const EVERY_BRAND = [...new Set(products.map((p) => p.brand))].filter((name) => name && find(products, name).items.length > 0);
test("one wanted and one not: every pair of kinds, and every pair of brands", () => {
  const every = process.env.EVERY_PAIR ? 1 : 24;
  const [kinds, brands] = [oneNotOther(EVERY_KIND, every), oneNotOther(EVERY_BRAND, every)];
  console.log(`${kinds.tried + brands.tried} with one wanted and one not, ${kinds.wrong.length + brands.wrong.length} wrong`);
  assert.deepEqual([...kinds.wrong, ...brands.wrong], []);
});
test("notes, packing and “no substitutes” leave the order as it is, and an unclear swap shows nothing", () => {
  const wrong = [];
  for (const kind of EVERY_KIND) {
    const alone = ids(shownFor(kind)).filter((id) => id !== "selecta-moo-chocolate-drink").sort().join();
    for (const form of ["2 cs A before Friday", "2 cs A, call before delivery - ask for Joe", "5 cs A. Invoice to Joe's Diner", "im a private chef need 2 A", "circle k tamuning A 2 cs", "A deliver to Pay-Less Maite", "3 cs A for Friday. Call Mike.", "hi good morning its Mika from Lotte, need 2 A", "A, no bags", "A no lids please", "A, no straws", "no napkins, just A", "A, no labels", "A, no plastic bags", "need supplies for fiesta this weekend: A"]) {
      const typed = form.replace(/\bA\b/, kind);
      const got = find(products, typed);
      // "2 cs milk" drops the chocolate drink that "milk" lists last. Every milk is still there.
      if (got.unsure || got.missing.length || ids([...got.items, ...got.like]).filter((id) => id !== "selecta-moo-chocolate-drink").sort().join() !== alone) wrong.push(typed);
    }
    for (const form of ["2 cs A, no substitutes", "A no substitutions please", "2 cs A, no alternatives"]) {
      const got = find(products, form.replace(/\bA\b/, kind));
      if (got.unsure || got.like.length || ![ids(find(products, kind).items), ids(find(products, `2 cs ${kind}`).items)].some((rows) => rows.sort().join() === ids(got.items).sort().join())) wrong.push(form.replace(/\bA\b/, kind));
    }
    const other = kind === "gum" ? "ketchup" : "gum";
    for (const typed of [`don't swap ${kind} for ${other}`, `do not switch ${kind} to ${other}`, `you sent ${other} instead of ${kind}`]) if (shownFor(typed).length && !find(products, typed).unsure) wrong.push(typed);
    for (const packed of ["bags", "lids", "straws", "napkins", "labels"]) {
      const shown = ids(shownFor(`${kind} and ${other}, no ${packed}`));
      if (find(products, `${kind} and ${other}, no ${packed}`).unsure || ![...ids(shownFor(kind)), ...ids(shownFor(other))].every((id) => shown.includes(id))) wrong.push(`${kind} and ${other}, no ${packed}`);
    }
  }
  assert.deepEqual(wrong, []);
});
test("a PO, invoice or account number comes off at either end of every kind", () => {
  const wrong = [];
  for (const kind of EVERY_KIND) {
    const alone = ids(shownFor(kind)).sort();
    for (const number of ["po 5512", "PO# 5512", "PO #5512", "p.o. 5512", "invoice 5512", "invoice #88213", "inv 5512", "account 5512", "acct# 5512", "order # 5512", "my po is 5512", "ref A-5512"]) for (const typed of [`${kind} ${number}`, `${kind}, ${number}`, `${number} ${kind}`, `${number}: ${kind}`, `${number} - ${kind}`]) {
      const got = find(products, typed);
      if (got.unsure || JSON.stringify(ids([...got.items, ...got.like]).sort()) !== JSON.stringify(alone)) wrong.push(typed);
    }
  }
  assert.deepEqual(wrong, []);
});
test("no flavor is a kind we list, and no scent is a part no row says", () => {
  for (const [thing, wanted] of [["water", ["t-grand-assam-pure-water"]], ["chips", ["lays-potato-chips"]], ["coffee", ["tasters-choice-instant-coffee"]], ["milk", ["anchor-full-cream-milk-powder", "carnation-evaporated-milk", "anchor-uht-milk", "anchor-milk-small-carton"]], ["tea", ["t-grand-assam-black-tea"]], ["cream cheese", ["anchor-food-professionals-cream-cheese-traditional-style"]]])
    for (const typed of [`${thing} no flavor`, `${thing}, no flavor`, `no flavor ${thing}`, `unflavored ${thing}`, `plain ${thing}`, `${thing}, plain`, ...(thing === "coffee" || thing === "cream cheese" ? [] : [`original ${thing}`]), `2 cs ${thing} no flavor, 1 cs ketchup`]) {
      const got = find(products, typed);
      assert.deepEqual([ids(got.items).filter((id) => !/ketchup/.test(id)).sort(), got.like.length, got.unsure, got.untold, got.part], [[...wanted].sort(), 0, false, false, undefined], typed);
    }
  for (const [typed, part] of [["laundry detergent no scent", "no scent"], ["unscented dish soap", "unscented"], ["body wash, fragrance free", "fragrance free"], ["plain gum", "plain"], ["butter but not fancy", "not fancy"]]) {
    const got = find(products, typed);
    assert.deepEqual([got.part, got.items.length, got.like.length > 0], [part, 0, true], typed);
    if (/scent|fragrance/.test(typed)) assert.doesNotMatch(got.like.map(said).join(), /lavender|lime|orange|blossom|fresh/i, typed);
  }
  for (const typed of ["body wash no fragrance, sensitive skin", "ice cream, no artificial flavor"]) assert.ok(find(products, typed).untold, typed);
  for (const [typed, id] of [["original bbq sauce", "heinz-bbq-sauce-original-sweet-thick"], ["original iced coffee", "mammoth-original-fix-iced-coffee"]]) assert.deepEqual(ids(find(products, typed).items), [id], typed);
});
test("what they named beside ours is asked about, never lost", () => {
  for (const [typed, other] of [["ketchup or lightbulbs", "lightbulbs"], ["ketchup and knives", "knives"], ["ketchup or umbrellas", "umbrellas"], ["Doritos or printer ink", "printer ink"], ["honey x2 Doritos x3", "honey"], ["2 honey 3 Doritos", "honey"]]) {
    const { unsure, missing } = find(products, typed);
    assert.deepEqual([unsure, missing], [false, [other]], typed);
  }
  assert.ok(!/Lay/.test(rowsFor("chips, everything cept Lay's").rows));
  assert.match(rowsFor("milk and coffee, no milk").rows, /Taster/);
  for (const typed of ["no 2 Doritos, 3 ketchup", "3 ketchup, no 2 Doritos", "cancel 2 Doritos, 3 ketchup", "ketchup 2, Doritos 0", "Doritos x0, ketchup x2", "take 2 Doritos off, 3 ketchup"]) {
    const { rows } = rowsFor(typed);
    assert.ok(/ketchup/.test(rows) && !/Doritos/.test(rows), typed);
  }
});
test("a picked item is asked about again only when their words turn it down", () => {
  for (const text of ["make that 2 cs ketchup only", "no Doritos, just ketchup", "Doritos is the one I don't want", "skip the Doritos", "ketchup instead"]) assert.ok(turnsDown(products, "doritos-nacho-cheese", text), text);
  for (const text of ["2 cs please", "no rush", "Is this in stock, and what’s the price?", "Doritos only", "only need 2 cases", "and ketchup too", "no ketchup", "just checking the price", "make it 3 cases", "without plastic wrap please", "we only have one freezer"]) assert.ok(!turnsDown(products, "doritos-nacho-cheese", text), text);
});

test("what somebody may not be able to eat is asked about, however the swap is worded", () => {
  for (const no of ["nuts", "peanuts", "dairy", "gluten", "tree nuts", "soy"]) for (const form of ["no A, chocolate instead", "swap A for chocolate", "good on A, just the chocolate", "A: no chocolate: yes", "A next month, chocolate now", "no more A, candy instead", "instead of A, chocolate", "instead of A can we get chocolate", "get rid of the A, add ice cream", "we never eat A, what candy do you have", "minus A: 2 cs chocolate", "without A: chocolate", "w/o A: ice cream 2", "chocolate instead of A"]) {
    const got = find(products, form.replace("A", no));
    assert.deepEqual([got.items.length, got.like.length, got.untold || got.unsure], [0, 0, true], form.replace("A", no));
  }
  for (const typed of ["we never drink milk, what chocolate do you have", "w/o milk: creamer 2"]) assert.equal(shownFor(typed).length, 0, typed);
  assert.match(rowsFor("loaded with eggs, just the ketchup").rows, /ketchup/i);
  assert.match(rowsFor("no nuts, dish soap instead").rows, /dish/i);
  assert.match(rowsFor("minus beef: 2 cs pizza").rows, /pizza/i);
  assert.match(rowsFor("swap Almond Joy for Kit Kat").rows, /kit kat/i);
});
test("“original” in a printed name isn’t “no flavor”, and neither is a flavored thing they turn down", () => {
  for (const typed of ["no Heinz or Mammoth Original Fix iced coffee", "no flavored milk or flamin hot", "no flavors of aloha", "no gum or plain chips", "no gum or original coffee"]) assert.equal(shownFor(typed).length, 0, typed);
  assert.deepEqual(ids(shownFor("chips no flavor, no gum")), ["lays-potato-chips"]);
});

test("last time and this time, besides, if not, and “20z”", () => {
  const forms = [["last time A, this time B", 0, 1], ["last week 2 cs A, this week 3 cs B", 0, 1], ["A last time, B this time", 0, 1], ["besides A we also need B", 1, 1], ["besides A we need B too", 1, 1], ["besides A what do you have", 0, 0], ["do not include A with my B", 0, 1], ["A if you have it, if not B", 1, 1], ["B if no A", 1, 1], ["the customers dont like A, send B", 0, 1], ["nobody buys A, send B", 0, 1], ["A exclude B", 1, 0], ["2 cs A. no B", 1, 0], ["I need A. Please leave out B", 1, 0], ["A. skip the B", 1, 0], ["5 cs A 20z", 1, 0],
    ["got A, wanted B", 0, 1], ["you sent A, we ordered B", 0, 1], ["yes to B, no to A", 0, 1], ["no to A, yes to B", 0, 1], ["we got A last week so this week only B", 0, 1], ["5 cs B, A later", 0, 1], ["5 cs B. A next week", 0, 1], ["A no longer needed, B please", 0, 1], ["A, no longer needed. 5 cs B", 0, 1], ["no problem if out of A, 2 cs B is fine", 0, 1], ["dont want to run out of A this weekend", 1, 0], ["we dont have any A left for the weekend", 1, 0], ["4 cs A no subs for Tumon cafe Friday", 1, 0], ["not a huge order, just 2 cs A and 1 B", 1, 1]];
  const wrong = [];
  for (const [n, [a, b]] of pairsOf(["chips", "ketchup", "gum", "cream cheese", "corned beef", "coffee", "toothpaste", "dish soap", "cones", "Doritos", "Purex", "cookies"]).entries()) for (const [f, [form, first, second]] of forms.entries()) {
    if ((n + f) % 5) continue;
    if (/cones|cookies/.test(a + b) && /exclude|not a huge|no subs/.test(form)) continue;
    const typed = form.replace(/\b([AB])\b/g, (_, key) => (key === "A" ? a : b));
    const got = find(products, typed);
    const rows = ids([...got.items, ...got.like]);
    for (const [name, want, other] of [[a, first, b], [b, second, a]]) {
      const theirs = ids(shownFor(name)).filter((id) => !ids(shownFor(other)).includes(id));
      if (theirs.length && theirs.some((id) => rows.includes(id)) !== Boolean(want) && (want || !got.unsure)) wrong.push(`${typed}: ${want ? "lost" : "shows"} ${name}`);
    }
    if (first && second && got.left.length) wrong.push(`${typed}: says we left out ${got.left}`);
  }
  assert.deepEqual(wrong, []);
  assert.deepEqual(ids(shownFor("need gum too")), ids(shownFor("gum")));
  for (const [typed, out] of [["any other chips than Doritos", "doritos-nacho-cheese"], ["another gum than Eclipse", "eclipse-gum"]]) {
    const rows = ids(find(products, typed).items);
    assert.ok(rows.length > 0 && !rows.includes(out), typed);
  }
  for (const typed of ["Doritos, ketchup can wait till next month", "corned beef, Doritos and ketchup can wait till next month"]) assert.equal(shownFor(typed).length, 0, typed);
  for (const typed of ["2 cs butter sheets, Doritos, ketchup next week", "2 cs butter sheets, Doritos, ketchup can wait till next month"]) assert.doesNotMatch(rowsFor(typed).rows, /ketchup/i, typed);
  for (const typed of ["chocolate if no nuts", "ice cream if no milk", "besides nuts, need chocolate"]) assert.equal(shownFor(typed).length, 0, typed);
});

test("swaps every way round, one kind of what they turned down, and “86 list”", () => {
  const names = ["ketchup", "oats", "butter", "gum", "corned beef", "coffee", "toothpaste", "Doritos", "pizza", "creamer"];
  const forms = ["swap B in for the A", "swap in B for A", "sub in B for A", "switch B in for A please", "swap in 2 cs B for 3 cs A", "substitute A with B", "sub A with B", "swap A for B", "replace A with B", "not A but B", "2 cs A, scratch the A, get B instead", "already have A. looking for B", "A is a no this week, 3 cs B", "returning 2 cs A, need B", "A - 0, B - 3", "86 A, need B"];
  const wrong = [];
  for (const [n, [a, b]] of pairsOf(names).entries()) for (const [f, form] of forms.entries()) {
    if ((n + f) % 8) continue;
    for (const typed of [form, `2 cs dish soap, ${form}`].slice(0, /^(?:swap|sub|switch)/.test(form) ? 2 : 1).map((one) => one.replace(/\b([AB])\b/g, (_, key) => (key === "A" ? a : b)))) {
      const got = find(products, typed);
      const rows = ids([...got.items, ...got.like]);
      const [mine, theirs] = [ids(shownFor(b)), ids(shownFor(a))];
      if (rows.some((id) => theirs.includes(id) && !mine.includes(id))) wrong.push(`${typed}: shows ${a}`);
      if (got.unsure || !rows.some((id) => mine.includes(id)) || (typed.includes("dish soap") && !rows.some((id) => /palmolive/.test(id)))) wrong.push(`${typed}: lost one`);
    }
  }
  assert.deepEqual(wrong, []);
  for (const typed of ["86 list: ketchup, oats", "86 list: spam, ketchup", "86 list: butter", "no oats, just oatmeal", "no chips, just crisps", "no crisps, chips please", "no candy, just sweets", "swap crisps for chips", "no ketchup, just catsup"]) assert.equal(shownFor(typed).length, 0, typed);
  // "Sub A for B" wants the first one. The long word is said both ways, so it still asks.
  assert.deepEqual(ids(shownFor("sub ketchup for oats")), ["heinz-tomato-ketchup"]);
  assert.ok(find(products, "substitute oats for ketchup").unsure);
  for (const [typed, id] of [["no condiments just ketchup", "heinz-tomato-ketchup"], ["no ice cream, just Drumstick", "drumstick-lil-drums"], ["no snacks, just chips", "lays-potato-chips"], ["no pasta, just spaghetti", "fiesta-spaghetti"], ["no cereal, just oats", "quaker-old-fashioned-oats"]]) {
    const got = find(products, typed);
    assert.ok(ids(got.items).includes(id) && got.left.length === 0, typed);
  }
  assert.ok(!ids(shownFor("no ice cream, just Drumstick")).includes("poultry"));
  assert.deepEqual(ids(find(products, "no condiments, just ketchup and oats").items).sort(), ["heinz-tomato-ketchup", "quaker-old-fashioned-oats"]);
  for (const typed of ["what do you have, no ketchup no gum no chips", "what do you have, no Raspberry no orange no Ham & Cheddar", "everything you have, no ketchup no gum"]) assert.ok(!ids(shownFor(typed)).some((id) => /ketchup|gum/.test(id)) && !(/Raspberry/.test(typed) && shownFor(typed).some((p) => p.kinds?.includes("Raspberry"))), typed);
  assert.deepEqual(ids(shownFor("juice, no 1 L")), ["sunkist-juice-small-carton"]);
  for (const typed of ["why is there no ketchup", "how come no ketchup", "you have no ketchup?", "you don't have any ketchup?", "ketchup please, don't be late", "ketchup fresh, never frozen", "need sum ketchup 4 da weekend", "2 cs ketchup, no fries"]) assert.deepEqual(ids(shownFor(typed)), ["heinz-tomato-ketchup"], typed);
});

test("the last check: no kind they turn down stays on a row, and any beginning of a name finds it", () => {
  assert.deepEqual(find(products, "no chocolate, just Kit Kat").items.map((p) => p.kinds), [["Kit Kat"]]);
  assert.ok(turnsDown(products, "doritos-nacho-cheese", "2 cs please, no Doritos"));
  for (const typed of ["Everything, no Raisinets", "Everything except Raisinets"]) assert.ok(find(products, typed).items.some((p) => p.id === "ferrero-us-candy" && !p.kinds.includes("Raisinets")), typed);
  for (const name of ["Anchor Pure New Zealand butter, unsalted", "Original Soft Spreadable butter", "Lamination butter sheets, unsalted", "Colgate Toothpaste"]) {
    const row = products.find((p) => `${p.brand} ${p.name}`.toLowerCase().includes(name.toLowerCase()));
    for (let n = 3; n <= name.length; n += 1) assert.ok(find(products, name.slice(0, n), true).items.some((p) => p.id === row.id), name.slice(0, n));
  }
  for (const typed of ["bleach", "rice", "toilet", "honey"]) assert.equal(find(products, typed).items.length, 0, typed);
  assert.ok(find(products, "spaghetti no", true).items.length > 0);
});

test("everyday messages that say no without a no list what they want, and leave the gum out", () => {
  const shown = (typed) => {
    const { items, like, unsure, untold } = find(products, typed);
    assert.ok(!unsure && !untold, typed);
    return [...items, ...like];
  };
  const kitKat = (typed, kinds = "Kit Kat") => shown(typed).some((p) => p.kinds?.includes(kinds));
  for (const typed of ["we ordered gum by mistake, wanted kit kat", "last guy sent gum, we need kit kat not that", "chips and kit kat please, gum we still got tons", "all out of space for gum so only kit kat", "my other guy brings the gum, i need kit kat", "kit kat (x gum)", "send kit kat, NOT the gum ones, those are too big", "sub kit kat for gum"]) {
    assert.ok(kitKat(typed), typed);
    assert.ok(!shown(typed).some((p) => p.is.includes("gum")), typed);
    assert.deepEqual(find(products, typed).left, ["gum"], typed);
  }
  assert.ok(shown("chips and kit kat please, gum we still got tons").some((p) => p.id === "lays-potato-chips"));
  assert.ok(kitKat("dont cancel the kit kat") && find(products, "dont cancel the kit kat").whole);
  assert.ok(kitKat("kit kat, no fewer than six per pack") && !find(products, "kit kat, no fewer than six per pack").whole);
  assert.deepEqual(shown("no flavor water").map((p) => p.id), ["t-grand-assam-pure-water"]);
  // The no carries on to a second thing, or might, so a person reads it.
  for (const typed of ["last guy sent gum, ketchup, we need chips", "send chips, ketchup, gum we still got tons", "we ordered gum by mistake, ketchup too", "my other guy brings the gum, i need chips, ketchup he brings too", "sub chips for gum and ketchup", "dont cancel the chips, cancel the ketchup"]) {
    const { items, unsure } = find(products, typed);
    assert.ok(unsure || !items.some((p) => p.id === "heinz-tomato-ketchup"), typed);
  }
});

test("round 8: “only” holds for every row and pack, and a no is still a no when it's misspelled", () => {
  const rows = (typed) => {
    const { items, like, unsure, untold } = find(products, typed);
    assert.ok(!unsure && !untold, typed);
    return Object.fromEntries([...items, ...like].map((p) => [p.id, p]));
  };
  const only = (typed, id, field, value) => {
    const got = rows(typed);
    assert.deepEqual(Object.keys(got), [id], typed);
    if (field) assert.deepEqual(got[id][field], value, typed);
  };
  for (const typed of ["tea in cans only", "tea only cans", "tea, cans only please"]) only(typed, "t-grand-assam-black-tea", "kinds", ["Can"]);
  for (const typed of ["Dial bar soap 8 pack only", "3 cases of Dial bar soap 8 pack only please", "Dial bar soap 8 pack no 3 pack", "Dial bar soap no 3 pack"]) only(typed, "dial-bar-soap", "pack", "8 pack");
  only("Anchor whipping cream 1L only", "anchor-whipping-cream", "kinds", ["1 L"]);
  only("juice 1L only", "sunkist-premium-juice");
  only("macadamias in tubs only", "mauna-loa-dry-roasted-macadamias-tub");
  only("butter 1 lb only", "anchor-pure-new-zealand-butter-unsalted");
  only("Chips, no Doritos, no Cheetos, just plain Lay's", "lays-potato-chips");
  assert.deepEqual(Object.keys(rows("tea in cans only and 2 cs taro milk tea")).sort(), ["t-grand-assam-black-tea", "t-grand-taro-milk-tea"]);
  assert.ok(!find(products, "ketchup bottles only").whole);
  for (const typed of ["Chips please but I don't want any Doritos", "Any chips nut doritos", "chips x doritos", "chips nto doritos"]) assert.deepEqual(Object.keys(rows(typed)).sort(), ["cheetos-crunchy-flamin-hot", "lays-flavored-chips", "lays-potato-chips"], typed);
  assert.ok(rows("5 cs x ketchup")["heinz-tomato-ketchup"]);
  assert.ok(turnsDown(products, "t-grand-milk-tea-bottle", "tea in cans only"));
  assert.ok(turnsDown(products, "heinz-tomato-ketchup", "never mind, something else"));
  assert.ok(!turnsDown(products, "dial-bar-soap", "Dial bar soap 8 pack only"));
  assert.ok(!turnsDown(products, "hersheys-milk-chocolate-bar", "no walnuts please"));
});

test("round 8: orders that were turned away", () => {
  const has = (typed, ...wanted) => {
    const { items, like, unsure, untold } = find(products, typed);
    const got = [...items, ...like].map(({ id }) => id);
    assert.ok(!unsure && !untold && wanted.every((id) => got.includes(id)), `${typed}: ${got}`);
    return got;
  };
  has("10 cs low fat milk, 2 cs cheddar, 5 cs ketchup", "anchor-uht-milk", "kapiti-pakari-cheddar", "heinz-tomato-ketchup");
  has("low fat milk and butter", "anchor-uht-milk", "anchor-pure-new-zealand-butter-unsalted");
  const baking = find(products, "baking").items.map(({ id }) => id);
  for (const word of ["supplies", "goods", "stuff", "ingredients", "needs"]) assert.deepEqual(find(products, `baking ${word}`).items.map(({ id }) => id), baking, word);
  for (const typed of ["Food", "party food", "kids food", "food for fiesta"]) {
    const { items, browse } = find(products, typed);
    assert.ok(browse && items.length > 70 && !items.some((p) => p.brand === "Dial"), typed);
  }
  assert.equal(find(products, "food without nuts").items.length, 0);
  has("anchor food professionals", "anchor-food-professionals-lamination-butter-sheets-unsalted");
  assert.ok(!has("All your drinks except the milk teas", "sunkist-premium-juice", "t-grand-assam-black-tea").some((id) => /milk-tea/.test(id)));
  assert.equal(find(products, "all your drinks except milk").items.length, 0);
  assert.ok(!has("all your candy except hershey", "ferrero-us-candy").some((id) => /hersheys|reeses|cadbury/.test(id)));
  for (const typed of ["No more hershey, send cadbury", "cadbury, no hershey"]) assert.deepEqual(has(typed).sort(), ["cadbury-dairy-milk", "cadbury-royal-dark"], typed);
  assert.deepEqual(has("no hershey, just reese's").sort(), ["reeses-everyday-reeses", "reeses-white-miniatures"]);
  for (const typed of ["Not Saipan, we are on Guam", "we are on Guam, not Saipan"]) assert.equal(placeIn(typed).office, "guam", typed);
  assert.equal(placeIn("not Guam, we are in Saipan").office, "cnmi");
  for (const typed of ["not Saipan, we are not on Guam either", "do not send to Guam, not Saipan"]) assert.equal(placeIn(typed).office, "either", typed);
  assert.equal(find(products, "fax number").service, "contact");
  assert.equal(find(products, "email").service, "contact");
});

test("round 9: “only” in number words, one way of packing, and a no the search can’t place", () => {
  const rows = (typed) => {
    const { items, like } = find(products, typed);
    return [...items, ...like].map((p) => [p.id, ...(p.kinds ?? []), p.pack ?? ""].join(" ").trim());
  };
  for (const typed of ["Dial bar soap eight pack only", "dial soap eight-pack only"]) assert.deepEqual(rows(typed), ["dial-bar-soap 8 pack"], typed);
  assert.deepEqual(rows("Dial bar soap three pack only"), ["dial-bar-soap 3 pack"]);
  assert.deepEqual(rows("whipping cream one liter only"), ["anchor-whipping-cream 1 L"]);
  for (const typed of ["No bottled tea just canned", "black tea in a can not a bottle", "canned tea not bottled", "3 cs tea in cans, no bottles"]) assert.deepEqual(rows(typed), ["t-grand-assam-black-tea Can"], typed);
  const without = (typed, gone, ...stay) => {
    const got = rows(typed).join("\n");
    assert.ok(got && !gone.test(got) && stay.every((id) => got.includes(id)), `${typed}: ${got}`);
  };
  without("coffee no taster's", /tasters/, "coffee-mate-iced-coffee");
  without("coffee no original", /original/, "tasters-choice-instant-coffee");
  without("soap no hand", /hand/, "dial-bar-soap");
  without("soap no 3 pack", /3 pack/, "dial-bar-soap 8 pack");
  without("chips no 6.5 oz", /6\.5 oz/, "lays-flavored-chips", "cheetos");
  without("juice no premium", /premium/, "sunkist-juice-small-carton");
  without("ice cream no chip", /chip/, "nestle-ice-cream");
  without("chips, not the doritos, our kids hate them", /doritos/, "lays-potato-chips");
  // The full cream kinds go from the printed rows too, and the line says what was left out.
  for (const typed of ["milk no cream", "2 cs milk, not cream, thanks"]) {
    without(typed, /full.cream/i, "anchor-uht-milk Low fat Skim", "anchor-milk-small-carton Low fat");
    assert.deepEqual(find(products, typed).left, ["cream"], typed);
  }
  assert.ok(rows("milk, no cream cheese").some((row) => /Full cream/.test(row)));
  // What's inside a food is still MBI's to check.
  for (const typed of ["chocolate no peanut", "ice cream no dairy", "tea, no bottles because my kid is allergic"]) assert.deepEqual(rows(typed), [], typed);
});

test("round 9: what comes after a no is wanted, and a list that ends in “and” or more of the same is asked about", () => {
  const ids = (typed) => find(products, typed).items.map(({ id }) => id);
  const has = (typed, ...wanted) => {
    const { asks, items, like } = find(products, typed);
    const got = [...items, ...like].map(({ id }) => id);
    assert.ok(!asks && wanted.every((id) => got.includes(id)), `${typed}: ${got}`);
    return got;
  };
  const [pizza, ketchup, soap] = ["digiorno-rising-crust-pizza-pepperoni", "heinz-tomato-ketchup", "dial-bar-soap"];
  for (const typed of ["pizza, no spaghetti, ketchup", "pizza no spaghetti, ketchup please"]) {
    assert.deepEqual(has(typed), [pizza, ketchup], typed);
    assert.deepEqual(find(products, typed).left, ["spaghetti"], typed);
  }
  for (const typed of ["pizza, no spaghetti, ketchup, soap", "pizza, no spaghetti, 2 cs ketchup, soap", "pizza, no spaghetti, also ketchup and soap", "pizza, no spaghetti, ketchup, 2 cs soap"]) has(typed, pizza, ketchup, soap);
  has("body wash, not dial, toothpaste, mouthwash", "softsoap-body-wash", "colgate-toothpaste", "colgate-mouthwash");
  has("milk, no strawberry, oats, juice", "anchor-uht-milk", "quaker-old-fashioned-oats", "sunkist-premium-juice");
  has("milk 5 cs, juice 2 cs no orange, oats 1 cs", "anchor-uht-milk", "quaker-old-fashioned-oats", "sunkist-premium-juice");
  has("ketchup, not the bbq, and elbow macaroni", ketchup, "fiesta-elbow-macaroni");
  has("pizza, no lasagna, ice cream", pizza, "nestle-ice-cream");
  const juice = find(products, "chips not spicy, juice not mango").items.find(({ id }) => id === "sunkist-juice-small-carton");
  assert.deepEqual(juice.kinds, ["Apple", "Orange"]);
  const both = find(products, "pizza, no spaghetti, ketchup and soap");
  assert.deepEqual([both.items.map(({ id }) => id), both.left, both.asks.things], [[pizza], ["spaghetti"], ["ketchup", "soap"]]);
  has(both.asks.yes, pizza, ketchup, soap);
  assert.deepEqual([has(both.asks.no), find(products, both.asks.no).left], [[pizza], ["spaghetti", "ketchup", "soap"]]);
  // More of the same thing could go either way, so none of it shows until they say.
  for (const [typed, thing, row] of [["ice cream, no ube, drumstick", "drumstick", /drumstick/], ["no ube, drumstick", "drumstick", /drumstick/], ["ice cream, no vanilla, chocolate", "chocolate", /cookie-sandwich/], ["chips, no doritos, cheetos", "cheetos", /cheetos/]]) {
    const { asks, items, like } = find(products, typed);
    assert.deepEqual(asks.things, [thing], typed);
    assert.ok(![...items, ...like].some(({ id }) => row.test(id)), typed);
    assert.ok(has(asks.yes).some((id) => row.test(id)), asks.yes);
  }
  assert.ok(!ids("chips, no doritos, no cheetos").some((id) => /doritos|cheetos/.test(id)));
  assert.deepEqual(ids("chips, no doritos, cheetos or lays"), []);
});

test("round 9: antibacterial packs, milk for a baby, and orders that listed nothing", () => {
  const rows = (typed) => {
    const { items, like } = find(products, typed);
    return [...items, ...like].map(({ id }) => id);
  };
  for (const typed of ["bar soap not antibacterial", "hand soap not antibacterial", "soap no antibacterial", "soap not anti-bacterial"]) assert.deepEqual([rows(typed), find(products, typed).untold], [[], true], typed);
  assert.ok(turnsDown(products, "dial-bar-soap", "not antibacterial please"));
  assert.ok(!rows("body wash not antibacterial").includes("dial-body-wash"));
  for (const typed of ["Infant milk", "milk for baby", "milk for my baby", "baby milk"]) assert.deepEqual(rows(typed), ["similac-advance-infant-formula"], typed);
  assert.deepEqual(rows("butter sheets for croissants not regular butter"), ["anchor-food-professionals-lamination-butter-sheets-unsalted"]);
  assert.deepEqual(rows("stopped using dial, want softsoap"), ["softsoap-body-wash"]);
  assert.ok(rows("no milk, but creamer").includes("coffee-mate-powder-creamer") && !rows("no milk, but creamer").some((id) => /milk/.test(id)));
  assert.deepEqual([rows("cadbury no almond"), find(products, "cadbury no almond").part], [["cadbury-dairy-milk", "cadbury-royal-dark"], "no almond"]);
  assert.deepEqual(rows("Creme cheese"), rows("cream cheese"));
  assert.ok(rows("drumstick !vanilla").length > 0 && !rows("drumstick !vanilla").includes("drumstick-variety-pack"));
  assert.deepEqual(rows("is there no more ketchup?"), ["heinz-tomato-ketchup"]);
  for (const typed of ["I dont need this anymore, send corned beef", "scratch that, elbow macaroni 3 cs"]) assert.ok(turnsDown(products, "heinz-tomato-ketchup", typed), typed);
  for (const typed of ["is this in stock?", "I don't need this until Friday", "scratch that, 3 cs ketchup"]) assert.ok(!turnsDown(products, "heinz-tomato-ketchup", typed), typed);
});
