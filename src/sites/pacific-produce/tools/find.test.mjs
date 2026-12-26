/**
 * Checks what the food list answers and what the message says. Run it from anywhere:
 *   node src/sites/pacific-produce/tools/find.test.mjs
 *
 * find.cases.txt: search = lines that match ~ close ones ^ flavor only. "-" means nothing at all.
 * hear.cases.txt: search = kind | lines that match ~ close ones | missing words that matched nothing | whole several.
 *   The last part is "one" when a row can carry the request on its own. Left out, it isn't checked.
 *   kind is foods, list, need, question or none.
 * The first match has to come first. An id can be cut short as long as it's still one item.
 */
import fs from "node:fs";
import { makeFinder } from "../find.ts";

const items = JSON.parse(fs.readFileSync(new URL("../items.json", import.meta.url), "utf8"));
const read = (name) => fs.readFileSync(new URL(name, import.meta.url), "utf8").split("\n").filter((line) => line.trim() && !line.startsWith("//"));
const { find, hear, message } = makeFinder(items);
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
    for (const text of [name, name.length > 2 ? `${name}s` : name, `do you have ${name}?`, `how much is a case of ${name}`, `need 5 cases of ${name} by Friday`, `${name} please`, `cost of ${name}`, `${name} price per lb`, `$20 ${name}`, `${name} by 12/31`, `${name} for Jan 15`]) {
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
    const fine = /^fat[- ]free$|\bfat free\b/.test(text) ? rows(got).every((it) => /fat/.test(it.says ?? "")) : got.kind === "need" && rows(got).length === 0;
    check(fine, `"${text}" offers ${ids(rows(got)).slice(0, 3).join(", ") || got.kind}`);
    check(message(text).startsWith(text), `"${text}" isn't in the message as typed`);
  }
}
const DIETS = ["gluten free", "sugar free", "dairy free", "nut free", "vegan", "vegetarian", "halal", "kosher", "organic", "non-gmo", "keto", "paleo", "meatless", "grass fed", "low carb", "salt free", "no salt", "unsalted"];
for (const diet of DIETS) for (const it of [{ names: [""] }, ...items]) check(hear(`${diet} ${it.names[0]}`).kind === "need", `${diet} ${it.names[0]} offers a food`);

/* 7. What people type in full. */
for (const line of read("./hear.cases.txt")) {
  const at = line.lastIndexOf(" = ");
  const [query, want] = [line.slice(0, at), line.slice(at + 3)];
  const [kind, found = "", missing = "", flags] = want.split("|").map((part) => part.trim());
  const [first, close = ""] = found.split("~").map((part) => part.trim().split(/\s+/).filter(Boolean).map(idFor));
  const got = hear(query);
  const show = `${got.kind} | ${ids(got.matches).join(" ")} ~ ${ids(got.near).join(" ")} | ${(got.missing ?? []).join(", ")}`;
  check(got.kind === kind, `${query}: kind ${show}`);
  check((got.missing ?? []).join(", ") === missing.replace(/^missing /, ""), `${query}: missing ${show}`);
  if (flags) check([got.whole && "whole", got.several && "several"].filter(Boolean).join(" ") === flags.replace("one", ""), `${query}: whole ${got.whole} several ${got.several}`);
  if (kind !== "list") {
    check(same(ids(got.matches), first) && (first.length === 0 || got.matches[0].id === first[0]), `${query}: matches ${show}`);
    check(same(ids(got.near), [...close]), `${query}: close ${show}`);
  }
}

/* 8. No word is lost. Whatever row they tap, every word they typed is in the message or printed on that row, give or take its spelling. */
const QUIET = new Set("a an the some any of and please".split(" "));
const lettersOf = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const close = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) d[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) for (let j = 1; j <= b.length; j += 1) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length] <= (a.length > 4 ? 2 : 1);
};
function kept(text) {
  const got = hear(text);
  for (const it of [undefined, ...rows(got).slice(0, 6)]) {
    const said = message(text, it);
    if (said === text.trim()) continue;
    check(!/\d/.test(text), `"${text}" loses its number with ${it?.name ?? "no item"}`);
    const row = it ? lettersOf(it.name) : [];
    const lost = lettersOf(text).filter((w) => !QUIET.has(w) && !(/\d/.test(w) && w.match(/\d+/g).every((n) => row.includes(n))) && !/^x$/.test(w) && !/^(?:lbs?|pounds?|ounces?|oz|gallons?|gal|ct|count|no|number|inch|percent)$/.test(w) && !row.some((r) => r === w || (w.length > 2 && !/\d/.test(w) && (r.startsWith(w) || w.startsWith(r) || close(w, r)))));
    check(it && lost.length === 0, `"${text}" with ${it?.name ?? "no item"} loses ${lost.join(", ")}`);
  }
}
const LEFTOVER = ["for 300 people", "without shells", "every week", "by Friday", "and rice", "contain peanuts", "halal", "no salt", "delivered to Saipan", "20 cases", "price", "wheat free", "by the 5th", "under $30", "unsliced", "organic", "or similar", "80/20"];
for (const it of items) {
  for (const name of [it.name, it.names.at(-1)]) {
    kept(name);
    for (const extra of LEFTOVER) {
      kept(`${name} ${extra}`);
      if (!(extra === "and rice" && /rice/.test(name))) check(message(`${name} ${extra}`, it).includes(extra), `"${name} ${extra}" loses "${extra}"`);
    }
  }
}
for (const line of [...read("./hear.cases.txt"), ...read("./find.cases.txt")]) kept(line.slice(0, line.lastIndexOf(" = ")));

/* 9. The message itself: theirs, or one plain question. */
const by = (short) => items.find((it) => it.id === idFor(short));
const PLAIN = message("", by("bacon"));
for (const it of items) check(message("", it) === PLAIN && message(it.name.split(",")[0], it) === PLAIN, `${it.name} alone gets the plain question`);
check(message("baken", by("bacon")) === PLAIN, "a slip of the keyboard isn't carried");
for (const text of ["25 lb rice", "50 lb rice", "spam", "10 cases bacon", "peanut allergy", "US grade A chicken", "halal chicken", "price", "🍌", "#10 can bacon", "how much is bacon", "need 5 cases by Friday", "canned bacon"]) check(message(text, by("bacon")) === text, `"${text}" goes as it is`);

/* 10. Every food in an order: with an amount, a size no row prints, a date, a second food, a food to avoid. The food is found, the whole request comes first, and no word of it is touched. */
const AMOUNTS = [(n) => `3 cs ${n}`, (n) => `3cs ${n}`, (n) => `${n}, 2 cs`, (n) => `${n} x 3`, (n) => `12 x ${n}`, (n) => `${n} (4)`, (n) => `qty 6 ${n}`, (n) => `4 cases ${n}`, (n) => `4 cases of ${n} by Tuesday`, (n) => `${n} for 40 on Monday`, (n) => `${n} for Jan 9`, (n) => `need ${n} tomorrow`, (n) => `${n}, 37 lb`, (n) => `17 lb ${n}`, (n) => `${n} in 33 oz bags`];
for (const it of items) {
  const name = it.name.toLowerCase();
  for (const form of AMOUNTS) {
    const text = form(name);
    const got = hear(text);
    check(got.kind === "foods" && ids(rows(got)).includes(it.id), `"${text}" doesn't find ${it.name}`);
    // A 17 lb. turkey is on the row: 16 to 20 lb.
    if (!(form === AMOUNTS[13] && /16 to 20/.test(name))) check(got.whole, `"${text}" doesn't ask the whole request first`);
    check(message(text) === text && message(text, it) === text, `"${text}" is changed`);
  }
  for (const [other, id] of [["bacon", "bacon"], ["bananas", "bananas"]]) {
    if (it.id === idFor(id)) continue;
    for (const text of [`2 cs ${name}, 3 cs ${other}`, `4 cases ${other}, 50 lb ${name} by Tuesday`, `${other} and ${name}`]) {
      const got = hear(text);
      check([it.id, idFor(id)].every((x) => ids(rows(got)).includes(x)), `"${text}" finds ${ids(rows(got)).slice(0, 4).join(", ")}`);
      check(got.whole && got.several, `"${text}" isn't read as two foods`);
      check(message(text, it) === text, `"${text}" is changed`);
    }
  }
  for (const text of [`${name}, no pork`, `${name} but no peanuts`]) check(hear(text).kind === "need" && message(text, it) === text, `"${text}" offers a food`);
  if (it.state) {
    const text = `not frozen ${name.replace(/, frozen/, "")}`;
    const got = hear(text);
    check(rows(got).every((row) => row.state !== "frozen"), `"${text}" offers a frozen one`);
    if (it.state === "fresh") check(ids(got.matches).includes(it.id), `"${text}" doesn't find the fresh one`);
    check(message(text, it) === text, `"${text}" is changed`);
  }
  if (/size can/.test(it.pack ?? "")) for (const text of [`#10 can ${name}`, `number 10 cans of ${name}`, `6/#10 ${name}`]) check(ids(hear(text).matches).includes(it.id) && message(text, it) === text, `"${text}" loses its can`);
}
check(find("").matches.length === items.length && find("  ").matches.length === items.length, "an empty search is the whole list");

for (const text of failed.slice(0, 80)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
