/**
 * Checks what the food list answers. Run it from anywhere:
 *   node src/sites/pacific-produce/tools/find.test.mjs
 *
 * find.cases.txt: search = lines that match ~ close ones ^ flavor only. "-" means nothing at all.
 * hear.cases.txt: search = kind | lines that match ~ close ones.
 * no.cases.txt: ways to rule a food out.
 * orders.cases.txt: order = lines shown | what's named as not found.
 * unsure.cases.txt: sentences that turn X down without a "no". plain.cases.txt: orders that must never be taken for one.
 *   kind is foods, list, need, question or none.
 * The first match has to come first. An id can be cut short as long as it's still one item.
 */
import fs from "node:fs";
import { splitOrder } from "../../../kit/order.ts";
import { makeFinder } from "../find.ts";

const items = JSON.parse(fs.readFileSync(new URL("../items.json", import.meta.url), "utf8"));
const read = (name) => fs.readFileSync(new URL(name, import.meta.url), "utf8").split("\n").filter((line) => line.trim() && !line.startsWith("//"));
const { find, hear } = makeFinder(items);
let count = 0;
const failed = [];
const check = (ok, text) => {
  count += 1;
  if (!ok) failed.push(text);
};
const ids = (list) => list.map((it) => it.id);
const idFor = (short) => {
  const exact = items.find((it) => it.id === short);
  const starts = items.filter((it) => it.id.startsWith(short));
  if (!exact && starts.length !== 1) throw new Error(`"${short}" is ${starts.length} items`);
  return (exact ?? starts[0]).id;
};
const PLAIN = new Set("broccoli-florets-frozen carrots-frozen cut-green-beans-frozen peas-frozen whole-kernel-corn-frozen mini-corn-on-the-cob brown-rice-enriched".split(" "));
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
const rows = (heard) => [...heard.matches, ...heard.near];
/** Everything the buyer sees printed about one line. */
const rowText = (it) => `${it.name} ${it.says ?? ""} ${it.pack ?? ""}`;

/* 1. Every name typed in full comes first, in any case, with or without its punctuation. */
for (const it of items) {
  check(find(it.name).matches[0]?.id === it.id, `name: ${it.name}`);
  check(find(it.name.toUpperCase().replace(/[(),.]/g, "")).matches[0]?.id === it.id, `name in capitals: ${it.name}`);
}

/* 2. Fresh, frozen and canned go by what each line really is. */
const STATES = ["fresh", "frozen", "canned"];
for (const it of items) {
  const plain = it.name.replace(/, frozen/, "").replace(/\(.*\)/, "");
  for (const state of STATES) {
    const got = ids(find(`${state} ${plain}`).matches);
    const really = it.state === state || (it.more ?? []).includes(state);
    check(got.includes(it.id) === really, `${state} ${plain}: ${really ? "missing" : "claimed"}`);
  }
}

/* 3. Every published size finds its own line, alone and with the name. */
for (const it of items.filter((i) => i.pack)) {
  const sizes = [...it.pack.matchAll(/\d+(?:\.\d+)? (?:lb|oz|gal|ct|slices|birds|per case|each)/g)].map((m) => m[0]);
  if (/size can/.test(it.pack)) sizes.push("#10 can", "6/#10", "no. 10");
  check(sizes.length > 0, `no size read from ${it.pack}`);
  for (const size of sizes) {
    check(ids(find(size).matches).includes(it.id), `${size} alone: ${it.name}`);
    check(find(`${it.name} ${size}`).matches.some((m) => m.id === it.id), `${it.name} ${size}`);
  }
}

/* 4. Searches with a known answer. */
for (const line of read("./find.cases.txt")) {
  const [query, want] = line.split(" = ");
  const part = (mark) => (want.match(new RegExp(`${mark}\\s([^~^]*)`))?.[1] ?? "").trim().split(/\s+/).filter(Boolean).map(idFor);
  const matches = want.trim() === "-" ? [] : want.split(/[~^]/)[0].trim().split(/\s+/).filter(Boolean).map(idFor);
  const got = find(query);
  const show = `${ids(got.matches).join(" ")} ~ ${ids(got.near).join(" ")} ^ ${ids(got.flavor).join(" ")}`;
  check(same(ids(got.matches), matches) && (matches.length === 0 || got.matches[0].id === matches[0]), `${query}: matches ${show}`);
  check(same(ids(got.near), part("~")), `${query}: close ${show}`);
  check(same(ids(got.flavor), part("\\^")), `${query}: flavor ${show}`);
}

/* 5. Everything printed on a row, and everything a kitchen calls it, finds that row from the page's own search box. */
/** A word that means a whole group first. */
const BROAD = new Set(["vegetable", "fruit", "orange"]);
const SMALL = new Set("a an and or of to in per with for case cases size sized each lb oz ct gal inch count can box sack package pack packs up on the free less".split(" "));
for (const it of items) {
  for (const name of [it.name, ...it.names]) {
    for (const text of [name, /[a-z]{3}$/i.test(name) ? `${name}s` : name, `do you have ${name}?`, `how much is a case of ${name}`, `need 5 cases of ${name} by Friday`, `${name} please`, `cost of ${name}`, `${name} price per lb`, `$20 ${name}`, `${name} by 12/31`, `${name} for Jan 15`]) {
      const got = hear(text);
      check(got.kind === "foods" && ids(got.matches).includes(it.id), `"${text}" doesn't find ${it.name}`);
      if (name === it.name) check(got.matches[0]?.id === it.id, `"${text}" doesn't put ${it.name} first`);
    }
  }
  const printed = rowText(it).toLowerCase().replace(/[^a-zé% -]/g, " ").split(/[\s-]+/).filter((w) => w.length > 2 && !SMALL.has(w));
  for (const word of printed) if (!["salt", "water", "eat"].includes(word) && !(BROAD.has(word) && it.kinds?.[0] !== word)) check(ids(rows(hear(word))).includes(it.id), `the printed word "${word}" doesn't find ${it.name}`);
  for (const text of [it.pack, it.says, ...(it.says?.split(", ") ?? [])].filter(Boolean)) {
    check(ids(hear(text).matches).includes(it.id), `the printed "${text}" doesn't find ${it.name}`);
    check(hear(`${it.name} ${text}`).matches[0]?.id === it.id, `"${it.name} ${text}" isn't first`);
  }
}

/* 6. What someone wants left out never brings up a food, however they say it and whatever comes with it. The kit reads these; this checks it gets every food here. */
const NOT_FOODS = new Set(["gallon", "packed", "pre", "ready", "eat", "tree"]);
const WORDS = new Set([
  ...items.flatMap((it) => [it.name, ...it.names, ...(it.more ?? []), ...(it.kinds ?? []), ...(it.near ?? []), ...(it.flavor ?? [])]).flatMap((t) => t.toLowerCase().split(/[^a-zé]+/)).filter((w) => w.length > 2 && !SMALL.has(w) && !NOT_FOODS.has(w)),
  ..."peanut nut almond soy egg milk dairy wheat gluten shellfish crab sesame mustard sulfite msg corn garlic onion alcohol lactose gelatin".split(" "),
]);
const LEFT_OUT = [(x) => `${x} free`, (x) => `${x}-free`, (x) => `free of ${x}`, (x) => `free from ${x}`, (x) => `no ${x}`, (x) => `without ${x}`, (x) => `with no ${x}`, (x) => `${x} allergy`, (x) => `${x} allergies`, (x) => `${x} intolerance`, (x) => `${x} intolerant`, (x) => `allergic to ${x}`, (x) => `non ${x}`, (x) => `${x} free noodles`, (x) => `sausage without ${x}`, (x) => `do you have ${x} free snacks?`, (x) => `does the soup contain ${x}`, (x) => `is there ${x} in the chili?`, (x) => `my kid can't eat ${x}`, (x) => `anything but ${x}`, (x) => `avoid ${x}`, (x) => `i dont eat ${x}`, (x) => `walang ${x}`];
/* Everyday words one or two letters from a food stay themselves. Found by running the 10,000 commonest English words through the search. */
for (const word of "site based both while sites language step loss logo purpose basis seems battery block spanish heard justice whose mass miss began steps languages rich seem plastic soul speak dell cisco beat batteries babes ride greek checking babe blocks pearl logos blank stainless cute meant grace producer coins lecture alive mayor pour losses rico rick marc cuba kate florist witness corp producers rica corps reed beam florists romania cricket crowd remained pointed beads instantly painted basin drunk delhi cole routing coin cure harm lotus penn midi dale ceramic leeds arranged calgary assisted oliver span bobby lectures mono butler invitation cordless speaks burton booth backed hart ment witnesses fist sandra penny mess milan carroll burner balloon bind smell cornell rides beats courage propose lighter predict halo plastics broader whale phases reid hamburg cubic flyer needle cardiac kyle invitations mixer moss purse souls joyce greene grenada".split(" ")) check(rows(hear(`${word} `)).length === 0, `the everyday word "${word}" became ${ids(rows(hear(`${word} `)))[0]}`);
/** The reader takes "not" as leaving out only before the foods people avoid most, so "rice, not sushi rice" stays a search. */
const NOT_THESE = new Set("beef pork chicken turkey meat fish tuna seafood shrimp egg milk dairy wheat gluten soy peanut nut corn bacon ham sausage butter cheese onion garlic celery mushroom pineapple shellfish crab sesame mustard".split(" "));
for (const word of WORDS) {
  for (const say of NOT_THESE.has(word) ? [...LEFT_OUT, (x) => `not ${x}`] : LEFT_OUT) {
    const text = say(word);
    if (/^non sticks?$/.test(text)) continue;
    const got = hear(text);
    if (/^non (?:canned|frozen|fresh)$/.test(text)) {
      check(rows(got).every((it) => it.state !== word), `"${text}" offers ${word} food`);
      continue;
    }
    // "96% fat-free" is printed on some rows, so those may answer for fat and nothing else.
    const fine = /^fat[- ]free$|\bfat free\b/.test(text) ? rows(got).every((it) => /fat/.test(it.says ?? "")) : /^sausage without/.test(text) ? rows(got).every((it) => !rowText(it).toLowerCase().includes(word)) : got.kind === "need" && rows(got).length === 0;
    check(fine, `"${text}" offers ${ids(rows(got)).slice(0, 3).join(", ") || got.kind}`);
  }
}
const DIETS = ["gluten free", "sugar free", "dairy free", "nut free", "vegan", "vegetarian", "halal", "kosher", "organic", "non-gmo", "keto", "paleo", "meatless", "grass fed", "low carb", "salt free", "no salt", "unsalted"];
for (const diet of DIETS) for (const it of [{ names: [""] }, ...items]) check(hear(`${diet} ${it.names[0]}`).kind === "need", `${diet} ${it.names[0]} offers a food`);

/* 7. What people type in full. */
for (const line of read("./hear.cases.txt")) {
  const at = line.lastIndexOf(" = ");
  const [query, want] = [line.slice(0, at), line.slice(at + 3)];
  const [kind, found = ""] = want.split("|").map((part) => part.trim());
  const [first, close = ""] = found.split("~").map((part) => part.trim().split(/\s+/).filter(Boolean).map(idFor));
  const got = hear(query);
  const show = `${got.kind} | ${ids(got.matches).join(" ")} ~ ${ids(got.near).join(" ")}`;
  check(got.kind === kind, `${query}: kind ${show}`);
  if (kind !== "list") {
    check(same(ids(got.matches), first) && (first.length === 0 || got.matches[0].id === first[0]), `${query}: matches ${show}`);
    check(same(ids(got.near), [...close]), `${query}: close ${show}`);
  }
}

/* 8. Anything typed besides the food is left over, so asking about the whole request comes first. */
const LEFTOVER = ["for 300 people", "without shells", "every week", "by Friday", "contain peanuts", "halal", "no salt", "delivered to Saipan", "20 cases", "price", "wheat free", "by the 5th", "under $30", "unsliced", "organic", "or similar", "80/20"];
for (const it of items) {
  for (const name of [it.name, it.names.at(-1)]) {
    for (const extra of LEFTOVER) {
      const got = hear(`${name} ${extra}`);
      if (got.kind === "foods") check(got.leftover, `"${name} ${extra}" says every word was understood`);
    }
  }
}

/* 9. Every food in an order: with an amount, a size no row prints, a date, a second food, a food to avoid. The food is found and the whole request comes first. */
const AMOUNTS = [(n) => `3 cs ${n}`, (n) => `3cs ${n}`, (n) => `${n}, 2 cs`, (n) => `${n} x 3`, (n) => `12 x ${n}`, (n) => `${n} (4)`, (n) => `qty 6 ${n}`, (n) => `4 cases ${n}`, (n) => `4 cases of ${n} by Tuesday`, (n) => `${n} for 40 on Monday`, (n) => `${n} for Jan 9`, (n) => `need ${n} tomorrow`, (n) => `${n}, 37 lb`, (n) => `17 lb ${n}`, (n) => `${n} in 33 oz bags`];
for (const it of items) {
  const name = it.name.toLowerCase();
  for (const form of AMOUNTS) {
    const text = form(name);
    const got = hear(text);
    check(got.kind === "foods" && ids(rows(got)).includes(it.id), `"${text}" doesn't find ${it.name}`);
    // A 17 lb. turkey is on the row: 16 to 20 lb.
    if (!(form === AMOUNTS[13] && /16 to 20/.test(name))) check(got.leftover, `"${text}" doesn't ask the whole request first`);
  }
  for (const [other, id] of [["bacon", "bacon"], ["bananas", "bananas"]]) {
    if (it.id === idFor(id)) continue;
    for (const text of [`2 cs ${name}, 3 cs ${other}`, `4 cases ${other}, 50 lb ${name} by Tuesday`, `${other} and ${name}`]) {
      const got = hear(text);
      check([it.id, idFor(id)].every((x) => ids(rows(got)).includes(x)), `"${text}" finds ${ids(rows(got)).slice(0, 4).join(", ")}`);
      check(got.several, `"${text}" isn't read as two foods`);
    }
  }
  check(hear(`${name} but no peanuts`).kind === "need", `"${name} but no peanuts" offers a food`);
  // Produce and plain rice are only what they're called. Anything made could have pork in it.
  const plain = it.state === "fresh" || PLAIN.has(it.id);
  check(plain ? ids(hear(`${name}, no pork`).matches).includes(it.id) : hear(`${name}, no pork`).kind === "need", `"${name}, no pork" gets it wrong`);
  if (it.state) {
    const text = `not frozen ${name.replace(/, frozen/, "")}`;
    const got = hear(text);
    check(rows(got).every((row) => row.state !== "frozen"), `"${text}" offers a frozen one`);
    if (it.state === "fresh") check(ids(got.matches).includes(it.id), `"${text}" doesn't find the fresh one`);
  }
  if (/size can/.test(it.pack ?? "")) for (const text of [`#10 can ${name}`, `number 10 cans of ${name}`, `6/#10 ${name}`]) check(ids(hear(text).matches).includes(it.id), `"${text}" loses its can`);
}
check(find("").matches.length === items.length && find("  ").matches.length === items.length, "an empty search is the whole list");

/* 10. Whole orders. */
for (const line of read("./orders.cases.txt")) {
  const at = line.lastIndexOf(" = ");
  const query = line.slice(0, at).replaceAll("\\n", "\n").replaceAll("\\t", "\t");
  const [want, others = ""] = line.slice(at + 3).split("|").map((part) => part.trim());
  const got = hear(query);
  const show = `${got.kind} | ${ids(got.matches).join(" ")} ~ ${ids(got.near).join(" ")} | ${(got.unlisted ?? []).join(", ")}`;
  if (want === "need") {
    check(got.kind === "need", `${JSON.stringify(query)}: ${show}`);
    continue;
  }
  const only = want.startsWith("only ");
  const names = want.replace(/^only /, "").split(/\s+/);
  const said = (got.unlisted ?? []).map((name) => name.toLowerCase());
  const named = others.split(/\s+/).filter(Boolean);
  check(names.every((name) => ids(rows(got)).some((id) => id.startsWith(name))), `${JSON.stringify(query)}: ${show}`);
  check(!only || ids(rows(got)).every((id) => names.some((name) => id.startsWith(name))), `${JSON.stringify(query)} shows more: ${show}`);
  check(named.every((name) => said.some((s) => s.includes(name))) && said.every((s) => named.some((name) => s.includes(name))), `${JSON.stringify(query)} names: ${show}`);
}

/* 11. Orders made from the list: every separator, or none, with amounts, days and one food that isn't here. */
let seed = 2026;
const roll = (n) => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
};
const pick = (of) => of[roll(of.length)];
const NOT_HERE = ["eggs", "milk", "white bread", "tofu", "lobster tails", "paper towels", "soy sauce", "kangkong", "garlic", "squid", "ketchup", "white sugar", "butter", "salmon", "cream cheese", "ube", "coffee", "salt"];
const JOINS = [", ", " and ", "\n", " & ", " + ", "; ", ", and ", "\n- ", " "];
const COUNTS = [() => "", () => `${1 + roll(9)} cases `, () => `${1 + roll(9)} cs `, () => `${10 + roll(40)} lb `, () => `${1 + roll(9)} `, () => `${1 + roll(4)} boxes of `, () => "two cases of "];
const ENDS = ["", " by Friday", " for Monday", " starting Monday", " for Jan 9", ", need it tomorrow", " by the 5th", "\nThanks,\nMaria", " please"];
for (let k = 0; k < 1800; k += 1) {
  const chosen = [];
  for (let n = 2 + roll(5); chosen.length < n; ) {
    const it = pick(items);
    if (!chosen.includes(it)) chosen.push(it);
  }
  const join = JOINS[k % JOINS.length];
  const style = roll(3);
  const amount = () => (style === 0 ? "" : style === 1 ? COUNTS[1]() : join === " " ? COUNTS[1 + roll(3)]() : pick(COUNTS)());
  const parts = chosen.map((it) => amount() + it.name.toLowerCase());
  const other = roll(2) ? pick(NOT_HERE) : null;
  if (other) parts.splice(1 + roll(parts.length - 1), 0, amount() + other);
  const text = parts.join(join) + pick(ENDS);
  const got = hear(text);
  const said = got.unlisted ?? [];
  check(got.kind === "foods" && chosen.every((it) => rows(got).includes(it)), `${JSON.stringify(text)} misses ${chosen.filter((it) => !rows(got).includes(it)).map((it) => it.name).join("; ")}`);
  check(other ? said.length === 1 && other.split(" ").every((w) => said[0].toLowerCase().includes(w)) : said.length === 0, `${JSON.stringify(text)} names ${said.join(", ") || "nothing"}`);
}

/* 12. Nothing typed may stop the page. */
const ODD = ["🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷", "%", "(((", "\\", "[", "*", "+", "?", "constructor", "__proto__", "toString", "hasOwnProperty", "valueOf", "a".repeat(3000), "(".repeat(3000), "1 ".repeat(1500), "bacon ".repeat(500)];
for (const odd of ODD) {
  for (const text of [odd, `bacon ${odd}`, `2 cs ${odd}, 3 cs bacon`, `bacon\n${odd}\nromaine`, `no ${odd}`, `${odd} free`, `96% ${odd}`]) {
    let got = null;
    try {
      got = hear(text);
    } catch {
      /* counted below */
    }
    check(got && rows(got).every((it) => it?.id), `${text.slice(0, 40)} breaks the search`);
  }
}
const long = `${"5 cases bananas for the dining room, ".repeat(40)}2 cases romaine and 3 lobster tails, no substitutions`;
check(long.length > 1200 && ids(rows(hear(long))).includes(idFor("romaine")), "the end of a long order is lost");

/* 13. A food they rule out is never shown: any wording, spelled right or a letter off, alone, with a second one, or in the middle of an order. */
const RULED = { banana: "bananas", celery: "celery", bacon: "bacon", raisin: "raisins", watermelon: "watermelon", broccoli: "broccoli", "corned beef": "corned beef", macaroni: "macaroni", carrot: "carrots", salami: "salami", popcorn: "popcorn", mayonnaise: "mayonnaise" };
const aLetterOff = (word) => word.replace(/^(.{3}).(.+)$/, "$1$2");
const SHAPES = ["{}", "{} for me", "{} for us", "2 cs limes, {}", "2 cases tomatoes\n{}\n3 cases oranges", "2 cases tomatoes ({}), 3 cases oranges"];
read("no.cases.txt").forEach((wording, i) => {
  const names = Object.entries(RULED);
  for (let k = 0; k < 4; k += 1) {
    const [own, name] = names[(i * 4 + k) % names.length];
    for (const said of [name, aLetterOff(name)]) {
      for (const shape of SHAPES) {
        const text = shape.replace("{}", wording.replace("X", said));
        check(!rows(hear(text)).some((it) => it.name.toLowerCase().includes(own)), `${text.replace(/\n/g, " / ")}: shows ${own}`);
      }
      const [second, secondName] = names[(i * 4 + k + 5) % names.length];
      const two = wording.replace("X", `${said} or ${secondName}`);
      check(!rows(hear(two)).some((it) => it.name.toLowerCase().includes(own) || it.name.toLowerCase().includes(second)), `${two}: shows one of them`);
    }
  }
});

/* 14. "No A, B or C" carries through every comma, "and" and "or". A brand or kind they refuse is never shown or named back. */
const named = (heard) => (heard.unlisted ?? []).join(" ").toLowerCase();
const LISTED = Object.entries(RULED);
LISTED.forEach(([own, name], i) => {
  const [b, c, want] = [3, 7, 5].map((step) => LISTED[(i + step) % LISTED.length]);
  for (const no of ["no", "without", "not", "but no", "except", "hold the"]) {
    for (const list of [`${name}, ${b[1]} or ${c[1]}`, `${name}, ${b[1]} and ${c[1]}`, `${name}, ${b[1]}, ${c[1]}`, `${name}/${b[1]}/${c[1]}`, `${name}, no ${b[1]}, no ${c[1]}`]) {
      const text = `2 cs ${want[1]}, ${no} ${list}`;
      const heard = hear(text);
      check(!rows(heard).some((it) => [own, b[0], c[0]].some((x) => it.name.toLowerCase().includes(x))) && ![own, b[0], c[0]].some((x) => named(heard).includes(x)), `${text}: shows or names one`);
    }
  }
});
for (const [food, refused] of [["luncheon meat", "spam"], ["peanut butter", "jif"], ["mayonnaise", "kewpie"], ["mayonnaise", "best foods"], ["bacon", "hormel"], ["bananas", "dole"], ["cup noodles", "nissin"], ["cup noodles", "shrimp"], ["sausage", "portuguese"], ["beef", "stew meat"], ["lettuce", "iceberg"], ["chicken", "wings"], ["carrots", "frozen"], ["pasta", "rigatoni"]]) {
  for (const text of [`${food}, no ${refused}`, `${food}, not ${refused}`, `${food} without ${refused} or kirkland`]) {
    const heard = hear(text);
    check(!named(heard).includes(refused) && !rows(heard).some((it) => it.name.toLowerCase().includes(refused.replace(/s$/, "")) || (refused === "spam" && it.id.startsWith("luncheon"))), `${text}: shows or names ${refused}`);
  }
}

/* 15. Colors, cuts and kinds share a noun: "bell peppers no red or orange", "orange and yellow bell peppers". */
const KINDS = [
  ["bell peppers", { green: "green-bell-peppers", red: "red-bell-peppers", yellow: "yellow-bell-peppers", orange: "orange-bell-peppers" }],
  ["cabbage", { green: "green-cabbage", red: "red-cabbage" }],
  ["lettuce", { green: "green-lettuce", iceberg: "iceberg-lettuce", romaine: "romaine-lettuce" }],
  ["corn", { "whole kernel": "whole-kernel-corn-frozen", "mini": "mini-corn-on-the-cob" }],
  ["vegetable oil", { "5 gallon": "vegetable-oil-5-gallon", "1 gallon": "vegetable-oil-1-gallon" }],
  ["chicken", { thighs: "chicken-thighs-frozen", wings: "chicken-wings-frozen", patties: "chicken-patties" }],
  ["beef", { "stew meat": "beef-stew-meat-2-inch-cubes", "top round": "beef-top-round", "hot links": "beef-hot-links" }],
  ["tomatoes", { "whole peeled": "whole-peeled-tomatoes" }],
  ["fruit snacks", { assorted: "fruit-snacks-assorted", individual: "fruit-snacks-individual-packs" }],
  ["sugar", { brown: "brown-sugar", powdered: "powdered-sugar" }],
  ["cup noodles", { chicken: "cup-noodles-chicken", beef: "cup-noodles-beef", shrimp: "cup-noodles-shrimp" }],
];
for (const [noun, kinds] of KINDS) {
  const all = Object.entries(kinds);
  for (const [x, one] of all) {
    for (const [y, two] of [...all, [null, null]]) {
      if (y === x) continue;
      const wordings = y ? [`${noun} no ${x} or ${y}`, `${noun} no ${x} and no ${y}`, `${noun}, no ${x}, no ${y}`, `${noun}, no ${x} and ${y}`, `${noun} without ${x} or ${y}`, `${noun} except ${x} and ${y}`] : [`${noun} no ${x}`, `${noun}, no ${x}`, `${noun} but not ${x}`, `${noun} without ${x}`, `${noun} except ${x}`];
      for (const text of wordings) {
        const got = hear(text);
        const gone = [one, two].filter(Boolean);
        check(!rows(got).some((it) => gone.includes(it.id)), `"${text}" still offers ${gone.join(" or ")}`);
        // With produce, the other kinds stay. Made foods may show nothing at all.
        if (/pepper|cabbage|lettuce/.test(noun)) check(all.every(([, id]) => gone.includes(id) || ids(got.matches).includes(id)) || all.length === gone.length, `"${text}" loses the other kinds: ${ids(got.matches).join(" ")}`);
      }
      if (!y) continue;
      const both = /^(?:chicken|beef|cup noodles)$/.test(noun) ? [`${noun} ${x} and ${y}`] : /oil/.test(noun) ? [`${noun} ${x} and ${y}`, `${x} and ${y} ${noun}`] : [`${x} and ${y} ${noun}`, `${x} & ${y} ${noun}`, `${x} or ${y} ${noun}`, `${noun}, ${x} and ${y}`, `2 cs ${x} and ${y} ${noun}`];
      for (const text of both) {
        const got = hear(text);
        check([one, two].every((id) => ids(got.matches).includes(id)) && !ids(got.matches).includes(noun === "bell peppers" ? "oranges" : "-"), `"${text}" finds ${ids(got.matches).join(" ")}`);
      }
    }
  }
}

/* 16. Swaps and zeros on every row: what they swap away or want none of is never offered. */
for (const [i, it] of items.entries()) {
  const other = items.slice(i + 1).concat(items).find((x) => x.group !== it.group && !ids(hear(it.name).matches).includes(x.id) && !ids(hear(x.name).matches).includes(it.id));
  const [a, b] = [it, other].map((x) => x.name.toLowerCase().replace(/,? \(.*\)|,.*| or .*/, ""));
  for (const text of [`substitute ${a} for ${b}`, `sub ${a} for ${b}`, `replace ${b} with ${a}`, `swap out ${b} for ${a}`, `switch ${b} to ${a}`, `${a} instead of ${b}`, `instead of ${b}, ${a}`, `${b} x0, ${a} x5`, `0 cs ${b}, 5 cs ${a}`, `${b}: none\n${a}: 5 cs`, `${b} 0 cs, ${a} 5 cs`, `${b} zero, ${a} 5 cs`, `${b} - 0\n${a} - 3 cs`]) {
    const got = hear(text);
    check(!rows(got).includes(other), `${JSON.stringify(text)} offers ${other.name}`);
    check(rows(got).includes(it), `${JSON.stringify(text)} loses ${it.name}`);
  }
}

/* 17. Every food typed is in a row or in the list of what wasn't found: every search and order in these files, split by the kit. */
const FOODS = new Set("eggs egg milk toast coffee bread butter cheese garlic ginger onion onions flour tofu shrimp salmon crab ketchup mustard spam yogurt cream salt water tea soda juice napkins ube kangkong spinach kale parmesan sugar vienna grapes bacon romaine celery bananas oranges carrots potatoes tomatoes raisins popcorn macaroni oatmeal".split(" "));
for (const file of ["./hear.cases.txt", "./orders.cases.txt"]) {
  for (const line of read(file)) {
    const query = line.slice(0, line.lastIndexOf(" = ")).replaceAll("\\n", "\n").replaceAll("\\t", "\t");
    const got = hear(query);
    if (got.kind !== "foods" || got.refused || got.matches.length === 0) continue;
    const seen = `${rows(got).map((it) => `${rowText(it)} ${it.names.join(" ")} ${(it.kinds ?? []).join(" ")} ${(it.near ?? []).join(" ")}`).join(" ")} ${(got.unlisted ?? []).join(" ")}`.toLowerCase();
    const lost = splitOrder(query, { names: items.map((it) => it.name) }).flatMap((part) => part.toLowerCase().split(/[^a-zé]+/)).filter((w) => FOODS.has(w) && !seen.includes(w.replace(/(?<=[^s])s$/, "")));
    check(lost.length === 0, `${JSON.stringify(query)} says nothing about ${lost.join(", ")}`);
  }
}

/* 18. A sentence that isn't a plain search or order shows no row until they ask. These are ours and every one the kit keeps. */
/** Everything a page could draw or send for a search. */
const drawn = (heard) => [...rows(heard), ...(heard.exact ?? [])];
const kitCheck = fs.readFileSync(new URL("../../../../scripts/plain-check.mjs", import.meta.url), "utf8");
const NOT_PLAIN = Function(`return ${/NOT_PLAIN = (\[[\s\S]*?\n\]);/.exec(kitCheck)[1]}`)();
for (const wording of [...read("./unsure.cases.txt"), ...NOT_PLAIN]) {
  for (const name of ["bananas", "celery", "bacon", "tuna", "macaroni", "popcorn"]) {
    for (const text of [wording.replaceAll("X", name), `2 cs tomatoes, ${wording.replaceAll("X", name)}`]) {
      const got = hear(text);
      // Not behind "Show what we matched" either: that only has what the other parts plainly ask for.
      check(!drawn(got).some((it) => it.name.toLowerCase().includes(name.replace(/s$/, ""))), `"${text}" offers ${name}`);
    }
  }
}
for (const line of read("./plain.cases.txt")) {
  const got = hear(line.replaceAll("\\n", "\n"));
  check(got.kind === "foods" && !got.unsure, `"${line}" waits on ${got.unsure ?? got.kind}`);
  // Nothing on the list is ever said not to be on it.
  for (const name of got.unlisted ?? []) check(!hear(name).exact?.length, `"${line}" says ${name} isn't on the list`);
}
// A food nobody here knows is still named, and a word about the party isn't.
check(hear("2 cs bacon, kangkong").unlisted?.join() === "kangkong", "kangkong isn't named");
check(!hear("2 cs bacon, 1 cs celery for the tournament, maybe").unlisted?.length, "a tournament is named as a food");
/* It stays quiet on plain ones: under 2 in 100. */
const plainOnes = ["./hear.cases.txt", "./orders.cases.txt", "./find.cases.txt"].flatMap((file) => read(file).map((line) => [line.slice(0, line.lastIndexOf(" = ")).replaceAll("\\n", "\n").replaceAll("\\t", "\t"), line]).filter(([, line]) => !/= (?:need|none|question|list)/.test(line)).map(([query]) => query)).map((query) => [query, hear(query)]).filter(([, got]) => got.kind === "foods");
const loud = plainOnes.filter(([, got]) => got.unsure);
check(loud.length / plainOnes.length < 0.02, `${loud.length} of ${plainOnes.length} plain searches wait: ${loud.map(([query]) => query).join(" | ")}`);

/* 19. "One" and "ones" mean the food just named, "only" reaches the close rows too, and nothing refused is on the page in any form. Read off each row's own name, not off the search. */
const plainName = (it) => it.name.toLowerCase().replace(/ \(.*\)/, "").replace(/,.*| or .*/, "").replace("purée", "puree");
const sameFood = (it, x) => x.toLowerCase().split(/[^a-zé]+/).every((w) => new RegExp(`\\b${w.replace(/(?<=o|ch)es$|s$/, "")}(?:e?s)?\\b`).test(rowText(it).toLowerCase().replace("purée", "puree")));
for (const [i, it] of items.entries()) {
  const name = plainName(it);
  const other = plainName(items.slice(i + 40).concat(items).find((x) => x.group !== it.group && !sameFood(x, name) && !sameFood(it, plainName(x))));
  const want = plainName(items.slice(i + 23).concat(items).find((x) => x.group === "fruit" && x !== it && !sameFood(x, name) && !sameFood(it, plainName(x)) && plainName(x) !== other));
  const one = items.filter((x) => sameFood(x, name));
  const two = items.filter((x) => sameFood(x, name) || sameFood(x, other));
  for (const text of [`no ${name}`, `don't send ${name}`, `${want}, no ${name}`, `${want} but not ${name}`, `2 cs ${want}, skip the ${name}`, `${want}. No ${name} please`]) {
    const got = hear(text);
    check(!drawn(got).some((x) => one.includes(x)), `"${text}" offers ${name}`);
    check(!(got.unlisted ?? []).some((x) => sameFood(it, x)), `"${text}" names ${name}`);
  }
  for (const text of [`no ${name} or ${other}`, `no ${other} or ${name}`, `${want}, no ${name} or ${other}`, `${want}, no ${other} or ${name}`, `${want} without ${other} and ${name}`]) check(!drawn(hear(text)).some((x) => two.includes(x)), `"${text}" offers one of them`);
}
/** A kind and the rows it means, straight from the names. */
const KIND_OF = [
  ...["bell peppers", "peppers", "cabbage", "lettuce", "apples", "grapes", "onions", "sugar", "tomatoes", "carrots", "broccoli", "corn", "peas", "sausage", "cup noodles", "noodles", "vegetable oil", "fruit snacks", "chili", "chicken", "turkey", "pears", "peaches", "pineapple", "mushrooms", "olives", "potatoes", "celery"].flatMap((noun) =>
    ["green", "red", "yellow", "orange", "brown", "powdered", "fresh", "frozen", "canned", "iceberg", "romaine", "chicken", "beef", "shrimp", "assorted", "whole", "sliced", "ground"].flatMap((kind) => {
      const own = items.filter((it) => sameFood(it, noun.replace(/bell |cup |vegetable |fruit /, "")));
      const gone = own.filter((it) => (["fresh", "frozen", "canned"].includes(kind) ? it.state === kind : new RegExp(`\\b${kind}\\b`, "i").test(it.name)));
      return gone.length > 0 && gone.length < own.length ? [[noun, kind, gone, own.filter((it) => !gone.includes(it))]] : [];
    }),
  ),
];
for (const [noun, kind, gone, stay] of KIND_OF) {
  for (const text of [`${noun}, not the ${kind} ones`, `${noun} but not the ${kind} ones`, `${noun}, no ${kind} ones`, `${noun} except the ${kind} ones`, `I need ${noun}, but don't send the ${kind} ones`, `${noun} but not the ${kind} one`, `any ${noun}, just not the ${kind} ones please`, `2 cs ${noun}, not ${kind} ones, and 3 cs kiwi`, `not the ${kind} ${noun}`, `${noun}, anything but the ${kind} ones`]) {
    const got = hear(text);
    check(!drawn(got).some((it) => gone.includes(it)), `"${text}" offers ${ids(drawn(got).filter((it) => gone.includes(it))).join(" ")}`);
    check(!(got.unlisted ?? []).some((x) => x.includes(kind)), `"${text}" names ${got.unlisted}`);
    if (/pepper|cabbage|lettuce|carrot|broccoli/.test(noun) && !text.startsWith("not")) check(stay.filter((it) => it.state === "fresh").every((it) => got.matches.includes(it)) || kind === "fresh", `"${text}" loses ${ids(stay).join(" ")}`);
  }
  for (const text of [`${noun}, ${kind} only`, `only ${kind} ${noun}`, `${noun}, only the ${kind} ones`, `just the ${kind} ${noun} please`]) {
    const got = hear(text);
    const state = ["fresh", "frozen", "canned"].includes(kind);
    if (state) check(!drawn(got).some((it) => it.state && it.state !== kind), `"${text}" offers ${ids(drawn(got).filter((it) => it.state && it.state !== kind)).join(" ")}`);
    check(gone.every((it) => rows(got).includes(it) || /sauce|pur/.test(it.name)), `"${text}" loses ${ids(gone.filter((it) => !rows(got).includes(it))).join(" ")}`);
  }
}
// Which food it is can't be told, so nothing is listed.
for (const text of ["not that one", "no, not the other ones", "bananas, not the zorp ones", "the same ones but not the bad ones", "not the red ones"]) check(drawn(hear(text)).length === 0, `"${text}" guesses`);

/* 20. "We can't tell from here" is only for allergies, diets and what's in a food. */
for (const text of ["peanut allergy, need snacks", "gluten free pasta", "is there pork in the chili?", "chicken wings without msg", "halal chicken", "vegan snacks", "no pork please, need sausage", "does the soup have shellfish", "sugar free fruit", "dairy-free"]) check(hear(text).diet, `"${text}" isn't taken for a diet`);
for (const text of ["no bananas", "not the red ones", "bananas, not the zorp ones", "no frozen", "don't send celery", "cancel the bacon"]) {
  const got = hear(text);
  check(got.kind === "need" && !got.diet, `"${text}" is ${got.kind}${got.diet ? ", a diet" : ""}`);
}

/* 21. A brand is read whole and taken off the food. It's never said to be missing, and never said to be here. */
for (const [text, id] of Object.entries({ "Arm & Hammer baking powder": "baking-powder", "Arm and Hammer": "baking-powder", "Welch's fruit snacks 40 ct": "fruit-snacks-individual-packs", "Welchs fruit snacks": "fruit-snacks-assorted", "Ball Park hot dogs": "frankfurters-8-inch-frozen", "ballpark franks": "frankfurters-8-inch-frozen", "Huffy hot dogs": "frankfurters-8-inch-frozen", "Mott's applesauce": "applesauce", "Sunny Select tuna": "tuna-water-packed", "Dinty Moore beef stew": "beef-stew-meat-2-inch-cubes", "Hormel chili": "chili-con-carne", "Dole pineapple": "sliced-pineapple", "Quaker oats": "oatmeal-regular", Skippy: "peanut-butter", Crisco: "shortening", "best foods mayo": "mayonnaise" })) {
  const got = hear(text);
  check(got.brand && ids(got.matches).includes(id) && !got.unlisted?.length, `"${text}" shows ${ids(rows(got)).join(" ")} and names ${got.unlisted}`);
  const refused = hear(`2 cs kiwi, no ${text}`);
  check(!ids(drawn(refused)).includes(id), `"no ${text}" offers it`);
}

/* 22. "Show what we matched" lists only the parts that read plainly on their own, and "only" covers every food beside it. */
for (const [text, want] of Object.entries({
  "rice only, raisins can wait": "brown-rice-enriched",
  "bananas only, bacon can wait": "bananas",
  "rice only, shrimp can wait": "brown-rice-enriched",
  "ham we still have, send bacon": "bacon-pre-cooked",
  "carrots can wait": "",
  "rethinking bacon, 2 cs celery": "celery",
  "2 cs celery, rethinking it": "",
  "bacon 🤢, ham": "",
  "carrots, broccoli, fresh only": "carrots broccoli",
  "only fresh: carrots, broccoli": "carrots broccoli",
  "fresh only: carrots, broccoli": "carrots broccoli",
  "carrots, broccoli, must be fresh": "carrots broccoli",
  "no frozen stuff: carrots, broccoli": "carrots broccoli",
  "no frozen: carrots, broccoli": "carrots broccoli",
  "carrots, broccoli, no frozen": "carrots broccoli",
  "carrots and broccoli, not frozen": "carrots broccoli",
  "carrots, broccoli, strictly fresh": "carrots broccoli",
  "bell peppers, cabbage, red only": "red-bell-peppers red-cabbage",
  "bell peppers and cabbage, red only": "red-bell-peppers red-cabbage",
  "corned beef and only fresh tomatoes": "corned-beef corned-beef-hash tomatoes",
  "AriZona, Watermelon only": "watermelon",
}))
  check(ids(rows(hear(text))).join(" ") === want, `"${text}" shows ${ids(rows(hear(text))).join(" ")}`);

/* 23. Who it's for, how often, how it's counted and "frozen is fine" never change which food it is. */
for (const it of items) {
  const name = it.name.toLowerCase();
  const plain = ids(hear(name).matches);
  for (const text of [`${name} for the hotel breakfast buffet`, `we need weekly delivery of ${name}`]) check(ids(hear(text).matches).includes(it.id) || !plain.includes(it.id), `"${text}" shows ${ids(hear(text).matches).join(" ")}`);
}
for (const text of ["4 bg brown rice", "4 bgs brown rice", "2 cs bacon, 3 cs chicken wings, 4 bg brown rice"]) check(hear(text).exact?.some((it) => it.id === "brown-rice-enriched"), `"${text}" isn't exact`);
for (const text of ["no problem if frozen, need broccoli and carrots", "broccoli and carrots, frozen is fine"]) check(rows(hear(text)).every((it) => /broccoli|carrots/.test(it.id)), `"${text}" shows ${ids(rows(hear(text))).join(" ")}`);

for (const text of failed.slice(0, 80)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
