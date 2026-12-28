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
import { alsoAsked, missed, SEAFOOD_LINE } from "../say.ts";
import { makeFinder } from "../find.ts";

const items = JSON.parse(fs.readFileSync(new URL("../items.json", import.meta.url), "utf8"));
const read = (name) => fs.readFileSync(new URL(name, import.meta.url), "utf8").split("\n").filter((line) => line.trim() && !line.startsWith("//"));
const { find, hear, hearTyping, namesAnother } = makeFinder(items);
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
const reach = (text) => ids(rows(hear(text)));
const drawn = (heard) => [...rows(heard), ...(heard.exact ?? [])];
const rowText = (it) => `${it.name} ${it.says ?? ""} ${it.pack ?? ""}`;
const plainName = (it) => it.name.toLowerCase().replace(/ \(.*\)/, "").replace(/,.*| or .*/, "").replace("purée", "puree");
const sameFood = (it, x) => x.toLowerCase().split(/[^a-zé]+/).every((w) => new RegExp(`\\b${w.replace(/(?<=o|ch)es$|s$/, "")}(?:e?s)?\\b`).test(rowText(it).toLowerCase().replace("purée", "puree")));
/** Everything the buyer sees printed about one line. */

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
const SMALL = new Set("packed a an and or of to in per with for case cases size sized each lb oz ct gal inch count can box sack package pack packs up on the free less".split(" "));
for (const it of items) {
  for (const name of [it.name, ...it.names]) {
    for (const text of [name, /[a-z]{3}$/i.test(name) ? `${name}s` : name, `do you have ${name}?`, `how much is a case of ${name}`, `need 5 cases of ${name} by Friday`, `${name} please`, `cost of ${name}`, `${name} price per lb`, `$20 ${name}`, `${name} by 12/31`, `${name} for Jan 15`]) {
      const got = hear(text);
      check(got.kind === "foods" && ids(got.matches).includes(it.id), `"${text}" doesn't find ${it.name}`);
      if (name === it.name) check(got.matches[0]?.id === it.id, `"${text}" doesn't put ${it.name} first`);
    }
  }
  // Only words in its name: "water" and "syrup" are from a pack note, and they mean other things on their own.
  const printed = it.name.toLowerCase().replace(/[^a-zé% -]/g, " ").split(/[\s-]+/).filter((w) => w.length > 2 && !SMALL.has(w));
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
    // The rest of the list, by group. None of it may be what they left out.
    if (text.startsWith("anything but ") && got.byGroup) {
      const theirs = hear(word).matches;
      check(got.leftOut?.length > 0 && !got.matches.some((it) => theirs.includes(it) || it.state === word || ` ${it.name.toLowerCase().replace(/[^a-z]+/g, " ")} `.includes(` ${word} `)), `"${text}" still shows ${ids(got.matches.filter((it) => theirs.includes(it)))}`);
      continue;
    }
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
const MAY_BE_PORK = new Set("pullman-ham-cooked bacon-pre-cooked beef-hot-links bologna-cooked frankfurters-8-inch-frozen pork-link-sausage portuguese-sausage salami-cooked chili-con-carne chili-with-beans pork-and-beans luncheon-meat-lite-or-25-less-salt soup-bowls-ready-to-eat-variety-pack".split(" "));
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
  // Pork, and anything ground, stuffed or stewed that may have it inside, stays off. The rest is shown, and the page says to ask what's in it.
  const none = hear(`${name}, no pork`);
  check(MAY_BE_PORK.has(it.id) ? none.kind === "need" : ids(none.matches).includes(it.id), `"${name}, no pork" gets it wrong`);
  if (it.state) {
    const text = `not frozen ${name.replace(/, frozen/, "")}`;
    const got = hear(text);
    check(rows(got).every((row) => row.state !== "frozen"), `"${text}" offers a frozen one`);
    if (it.state === "fresh") check(ids(got.matches).includes(it.id), `"${text}" doesn't find the fresh one`);
  }
  if (/size can/.test(it.pack ?? "")) for (const text of [`#10 can ${name}`, `number 10 cans of ${name}`, `6/#10 ${name}`]) {
    // The records say "10 lb. size can", never "#10". So it's close, and the page asks them to confirm.
    const got = hear(text);
    check(ids(got.near).includes(it.id) && got.canSize && !got.exact?.length, `"${text}" loses its can, or calls it #10`);
  }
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
    // "No milk this week" asks for no milk, so there's nothing to say about it.
    if (got.kind !== "foods" || got.refused || got.matches.length === 0 || /\bno milk this week\b/.test(query)) continue;
    const seen = `${rows(got).map((it) => `${rowText(it)} ${it.names.join(" ")} ${(it.kinds ?? []).join(" ")} ${(it.near ?? []).join(" ")}`).join(" ")} ${[...(got.unlisted ?? []), ...(got.lost ?? [])].join(" ")}`.toLowerCase();
    // "2 cs bananas. i meant oranges, not bananas" takes the bananas back.
    const swapped = /\bi meant\b.*\bnot (.+)$/.exec(query)?.[1].split(" ") ?? [];
    const lost = splitOrder(query, { names: items.map((it) => it.name) }).flatMap((part) => part.toLowerCase().split(/[^a-zé]+/)).filter((w) => FOODS.has(w) && !seen.includes(w.replace(/(?<=[^s])s$/, "")) && !swapped.includes(w));
    check(lost.length === 0, `${JSON.stringify(query)} says nothing about ${lost.join(", ")}`);
  }
}

/* 18. A sentence that isn't a plain search or order shows no row until they ask. These are ours and every one the kit keeps. */
/** Everything a page could draw or send for a search. */
const kitCheck = fs.readFileSync(new URL("../../../../scripts/plain-check.mjs", import.meta.url), "utf8");
const NOT_PLAIN = Function(`return ${/NOT_PLAIN = (\[[\s\S]*?\n\]);/.exec(kitCheck)[1]}`)();
for (const wording of [...read("./unsure.cases.txt"), ...NOT_PLAIN]) {
  // Bananas don't come by the inch, so "bananas, no 5-inch" still asks for bananas.
  if (/no \d-inch/.test(wording)) continue;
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
  check((got.kind === "foods" && !got.unsure) || got.origin, `"${line}" waits on ${got.unsure ?? got.kind}`);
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

/* 24. A food turned down comes off and the rest stays: over every name, both ways round, and as a "NO: / YES:" list. */
const SURE = items.filter((it) => PLAIN.has(it.id) || it.state === "fresh");
/** Whatever is refused, these may show only what's left. A made food may be held back, but then the page says so. */
for (const [i, it] of items.entries()) {
  const name = plainName(it);
  const apart = (x) => !sameFood(x, name) && !sameFood(it, plainName(x));
  const [a, b] = SURE.slice(i % SURE.length).concat(SURE).filter((x) => apart(x)).filter((x, _, all) => x === all[0] || (!sameFood(x, plainName(all[0])) && !sameFood(all[0], plainName(x)))).slice(0, 2);
  const [y, z] = [a, b].map(plainName);
  const own = items.filter((x) => sameFood(x, name));
  const other = SURE.slice((i + 9) % SURE.length).concat(SURE).find((x) => ![a, b].includes(x) && apart(x) && [y, z].every((n) => !sameFood(x, n)) && ![a, b].some((n) => sameFood(n, plainName(x))));
  const also = plainName(other);
  const both = [...own, ...items.filter((x) => sameFood(x, also))];
  const caution = /shrimp|peanut|pork|fish|egg|milk/.test(name);
  for (const [text, gone] of [
    [`${y}, ${z}, no ${name}`, own],
    [`${y} and ${z}, no ${name} or ${also}`, both],
    [`${y} and ${z}, no ${also} or ${name}`, both],
    [`${y}, ${z}, everything except ${name} and ${also}`, both],
    [`NO: ${name} / YES: ${y}, ${z}`, own],
    [`NO: ${name}\nYES: ${y}, ${z}`, own],
    [`Yes: ${y}, ${z}\nNo: ${name}, ${also}`, both],
    [`Out: ${name}\nIn: ${y}, ${z}`, own],
  ]) {
    const got = hear(text);
    check(!drawn(got).some((x) => gone.includes(x)), `${JSON.stringify(text)} offers ${name} or ${also}`);
    if (!caution && !/everything except/.test(text)) check([a, b].every((x) => rows(got).includes(x)), `${JSON.stringify(text)} loses one: ${got.kind} ${ids(rows(got)).join(" ")}`);
  }
}
for (const [text, want] of Object.entries({
  "NO: corn, potatoes / YES: carrots, celery": "carrots carrots-frozen celery",
  "NO: bacon\nYES: ham, salami, bologna": "pullman-ham-cooked salami-cooked bologna-cooked",
  "10 cs spam and no buns": "luncheon-meat-lite-or-25-less-salt",
  "2 cs bacon, 1 cs rice, no turkey": "bacon-pre-cooked brown-rice-enriched",
  "2 cs bacon… no turkey": "bacon-pre-cooked",
  "Lunch menu: beef patties, tomatoes, lettuce. No milk.": "beef-patties tomatoes whole-peeled-tomatoes green-lettuce iceberg-lettuce romaine-lettuce",
  "no rice just bacon": "bacon-pre-cooked",
  "bacon but no rice or broccoli": "bacon-pre-cooked",
  "bacon but no broccoli or rice": "bacon-pre-cooked",
  "I just need bacon. Please leave out the eggs and rice.": "bacon-pre-cooked",
  "pasta except rigatoni": "macaroni medium-pasta-shells",
  "pasta, no shells": "macaroni rigatoni",
  "cup noodles except shrimp": "cup-noodles-chicken cup-noodles-beef",
  "cup noodles, no beef flavor": "cup-noodles-chicken cup-noodles-shrimp",
  "1 gallon vegetable oil not 5 gallon": "vegetable-oil-1-gallon",
  "vegetable oil, no 5 gallon": "vegetable-oil-1-gallon",
  "vegetable oil, not the 1 gallon": "vegetable-oil-5-gallon",
  "oil but only the 5 gallon": "vegetable-oil-5-gallon",
  "canned fruit without pineapple": "applesauce sliced-peaches pear-halves",
  "peaches, pears, pineapple, no pears": "sliced-peaches sliced-pineapple",
  "frozen vegetables, leave out peas": "broccoli-florets-frozen carrots-frozen cut-green-beans-frozen whole-kernel-corn-frozen mini-corn-on-the-cob",
  "cup noodles, no shrimp": "cup-noodles-chicken cup-noodles-beef",
  // An allergen, a diet or a religion keeps its caution.
  "beef patties, no eggs please": "",
  "chicken wings, bacon, no nuts": "",
}))
  check(ids(rows(hear(text))).join(" ") === want, `${JSON.stringify(text)} shows ${ids(rows(hear(text))).join(" ")}`);
for (const [text, off, held] of [["canned goods, no olives or mushrooms", ["olives-pitted", "mushrooms-sliced"], []], ["all meat except turkey", ["whole-turkey-16-to-20-lb", "turkey-roll", "ground-turkey"], ["bologna-cooked", "salami-cooked"]], ["canned goods except tuna", ["tuna-water-packed"], []], ["frozen vegetables, leave out peas", ["peas-frozen"], ["mixed-vegetables-frozen"]], ["frozen vegetables, no corn", ["whole-kernel-corn-frozen", "mini-corn-on-the-cob"], ["mixed-vegetables-frozen"]], ["fruit, skip pineapple", ["sliced-pineapple"], ["fruit-cocktail"]]]) {
  const got = hear(text);
  check(rows(got).length > 3 && ![...off, ...held].some((id) => ids(drawn(got)).includes(id)) && held.every((id) => ids(got.held ?? []).includes(id)), `"${text}" shows ${ids(rows(got)).join(" ")}, holds ${ids(got.held ?? []).join(" ")}`);
}
// An order that starts over: nothing from before it comes back, with or without the button.
for (const [text, want] of [["Bacon and rice. Actually, just rice.", "brown-rice"], ["bacon and rice, make that just rice", "brown-rice"], ["bacon, no wait, rice", "brown-rice"], ["bacon and rice. I changed my mind, just rice", "brown-rice"], ["2 cs bacon and rice, no broccoli. Actually, just rice.", "brown-rice"], ["ham, bacon and celery. Sorry, only celery", "celery"]]) check(ids(drawn(hear(text))).every((id) => id.startsWith(want)), `"${text}" shows ${ids(rows(hear(text))).join(" ")}`);
// Good manners never change the answer.
for (const text of ["leave out the bacon, 2 cs celery", "leave out bananas", "fruit, leave out the apples", "frozen vegetables, leave out peas", "pasta except rigatoni", "carrots and celery, no corn", "canned fruit without pineapple", "NO: corn / YES: carrots, celery", "bacon but no rice", "vegetable oil, no 5 gallon", "cup noodles except shrimp"]) {
  const plain = hear(text);
  for (const said of [`please ${text}`, `Hi, ${text}`, `hi ${text}`, `${text} please`, `${text}, thanks`, `${text} thank you`, `${text} pls`, `ok ${text}`, `Thanks, ${text}`]) check(ids(rows(hear(said))).join() === ids(rows(plain)).join() && hear(said).kind === plain.kind, `"${said}" shows ${hear(said).kind} ${ids(rows(hear(said))).join(" ")}`);
}

/* 25. A kind, a color or a slip never hides the food. */
for (const it of SURE) {
  const name = plainName(it);
  for (const kind of ["heirloom", "jumbo", "hothouse"])
    for (const text of [`${kind} ${name}`, `2 cs ${kind} ${name}`, `2 cs ${kind} ${name}, 1 cs bacon`]) {
      const got = hear(text);
      check(got.kind === "foods" && !got.unsure && rows(got).includes(it), `"${text}" shows ${got.kind} ${got.unsure ?? ""} ${ids(rows(got)).join(" ")}`);
    }
}
for (const [id, kinds] of Object.entries({ tomatoes: ["roma", "vine ripe", "beefsteak", "hothouse"], "red-apples": ["fuji", "granny smith", "gala"], oranges: ["navel", "valencia"], potatoes: ["russet", "yukon gold", "idaho"], "green-lettuce": ["crisp"], "oatmeal-regular": ["rolled"] })) {
  const food = { "red-apples": "apples", "green-lettuce": "lettuce", "oatmeal-regular": "oats" }[id] ?? id;
  for (const kind of kinds) for (const text of [`${kind} ${food}`, `3 cs ${kind} ${food}`]) check(ids(hear(text).near).includes(id) && hear(text).matches.length === 0 && !hear(text).unsure && !hear(text).unlisted?.length, `"${text}" isn't just close to ${id}`);
}
for (const [text, id] of Object.entries({ russets: "potatoes", romas: "tomatoes", fuji: "red-apples", navels: "oranges" })) for (const said of [text, `50 lb ${text}`, `2 cs ${text}, 1 cs bacon`]) check(ids(hear(said).near).includes(id) && !hear(said).unsure, `"${said}" isn't close to ${id}`);
{
  const got = hear("2 cs roma tomatoes, 1 cs iceberg, 3 bags yellow onions, 50 lb russets, 1 cs bacon");
  check(["tomatoes", "iceberg-lettuce", "potatoes", "bacon-pre-cooked"].every((id) => ids(rows(got)).includes(id)) && (got.unlisted ?? []).join() === "yellow onions", `the long order shows ${ids(rows(got)).join(" ")} and names ${got.unlisted}`);
}
const PEPPERS = "green-bell-peppers red-bell-peppers yellow-bell-peppers orange-bell-peppers";
for (const text of ["mixed bell peppers", "assorted bell peppers", "tri color bell peppers", "tri-color peppers", "bell peppers mixed colors", "bell peppers, assorted colors", "2 cs mixed bell peppers", "mixed color bell peppers", "peppers, mixed"]) check(ids(rows(hear(text))).join(" ") === PEPPERS, `"${text}" shows ${ids(rows(hear(text))).join(" ")}`);
for (const text of ["fresh ahi", "frozen ahi", "canned ahi", "ahi", "fresh opah", "frozen marlin"]) check(hear(text).kind === "none" && hear(text).seafood, `"${text}" shows ${ids(rows(hear(text))).join(" ")}`);
for (const [text, want] of Object.entries({ "aple sause": "applesauce", "tomato sause": "tomato-sauce", "brown rise": "brown-rice-enriched", "luncheon meet": "luncheon-meat-lite-or-25-less-salt", "grn onion": "green-onions-siboyas-chamorro", "portagee sausage": "portuguese-sausage", "corned bef": "corned-beef corned-beef-hash", "frozen vegetables, specifically broccoli florets and peas in 2 lb bags": "broccoli-florets-frozen peas-frozen" })) check(ids(hear(text).matches).join(" ") === want, `"${text}" shows ${ids(rows(hear(text))).join(" ")}`);
for (const text of ["water", "bottled water", "red rice achiote"]) check(hear(text).kind === "none", `"${text}" shows ${ids(rows(hear(text))).join(" ")}`);
for (const [text, want] of [["need bananas, red apples, oranges, and orange juice every Tuesday", "bananas red-apples oranges orange-juice-100-unsweetened"], ["We run a small cafe in Tamuning and need bananas, red apples, oranges, and orange juice every Tuesday", "bananas red-apples oranges orange-juice-100-unsweetened"], ["Good morning! Checking availability on pullman ham, turkey roll, salami, and bologna for deli sandwiches", "pullman-ham-cooked turkey-roll salami-cooked bologna-cooked"]]) check(ids(hear(text).matches).join(" ") === want && hear(text).near.length === 0, `"${text}" shows ${ids(hear(text).matches).join(" ")} ~ ${ids(hear(text).near).join(" ")}`);
for (const it of items) for (const text of [`We run a small cafe in Tamuning and need ${plainName(it)}, kiwi and cornstarch every Tuesday`, `Good morning! Checking availability on ${plainName(it)}, kiwi and cornstarch for lunch`]) check(ids(hear(text).matches).includes(it.id) || !ids(hear(plainName(it)).matches).includes(it.id), `"${text}" shows ${ids(hear(text).matches).join(" ")} ~ ${ids(hear(text).near).join(" ")}`);

/* 26. Where a food comes from is on no row, so a place never lists one as a match. */
for (const it of items) for (const text of [`${plainName(it)} from asia`, `asian ${plainName(it)}`, `US ${plainName(it)}`, `${plainName(it)} from the USA`, `imported ${plainName(it)}`, `american ${plainName(it)}`, `${plainName(it)} from Japan or Korea`, `do you have ${plainName(it)} from the Philippines?`]) check(hear(text).matches.length === 0 && !hear(text).exact?.length, `"${text}" lists ${ids(hear(text).matches).join(" ")}`);
for (const [text, line] of Object.entries({ "seafood from asia": "seafood", "asian seafood": "seafood", "fish sticks from asia": "seafood", "canned goods from asia": "canned", "US beef": "meat", "american chicken": "meat", "pork from the United States": "meat", "beef, chicken and pork from the US": "meat", "imported seafood": "seafood", "bananas from the Philippines": "any", "US fish sticks": "any", "american shrimp": "any", "Asian beef": "any", "where is your seafood from?": "seafood" })) check(hear(text).kind === "none" && hear(text).origin === line && drawn(hear(text)).length === 0, `"${text}" is ${hear(text).kind} ${hear(text).origin}`);
{
  const got = hear("5 cs bacon, 2 cs fish sticks from asia, 3 cs brown rice");
  check(ids(got.matches).join(" ") === "bacon-pre-cooked brown-rice-enriched" && got.placed?.join() === "fish sticks from asia", `the mixed order shows ${ids(rows(got)).join(" ")} and names ${got.placed}`);
}
// "Us" is us, and a guest from Japan isn't a food from Japan.
for (const text of ["send us beef patties", "can you get us bacon", "bacon for guests from Japan", "Hi this is the Japanese restaurant in Tumon, need bacon", "bacon delivered in Guam", "do you deliver bacon to Saipan"]) check(hear(text).matches.length > 0, `"${text}" lists nothing`);

/* 27. Every brand we know, right or one letter wrong, keeps its note. */
const { SPELLINGS, OWN_WORDS } = await import("../brands.ts");
/** One letter away from these is another word. */
const REAL = /^(?:a and|b and|bar|br s|ba s|baes|bays?|days|tree|treat|cisco|c {1,2}h|c &.*|c && h|jennie|u foods|us food|best food|skip+y?|me ling|ba+r+ s|bird eye|l choy|swansea|stage|.{1,3})\s*$/;
for (const name of SPELLINGS) {
  if (name === "quaker" || name === "miller") continue; // "Quaker oats" and "Miller hot dogs" are read. "Quaker" in front of anything else may be a church, and a miller is a person.
  check(hear(`${name} pork and beans`).brand, `"${name}" isn't taken for a brand`);
  for (const at of [1, Math.floor(name.length / 2), name.length - 1]) {
    if (name[at] === " " || name.length < 4) continue;
    for (const slip of [name.slice(0, at) + name[at] + name.slice(at), name.slice(0, at) + name.slice(at + 1), `${name.slice(0, at)}${name[at] === "e" ? "i" : "e"}${name.slice(at + 1)}`]) {
      if (REAL.test(slip) || OWN_WORDS.has(slip.trim()) || slip === name) continue;
      const got = hear(`${slip} pork and beans`);
      check(got.brand, `"${slip}" loses the note for ${name}: ${ids(rows(got)).join(" ")}`);
    }
  }
}
for (const [text, id] of Object.entries({ spamm: "luncheon-meat", Spam: "luncheon-meat", "S&W pork and beans": "pork-and-beans", "S & W tomatoes": "whole-peeled-tomatoes", "B&M pork and beans": "pork-and-beans", "2 cs spamm, 1 cs bacon": "luncheon-meat", "a case of crisco and some bacon": "shortening" })) check(hear(text).brand && ids(rows(hear(text))).some((x) => x.startsWith(id)), `"${text}" shows ${ids(rows(hear(text))).join(" ")}${hear(text).brand ? "" : ", no brand note"}`);

/* 28. "Not the big one", "not the red ones", "but not frozen ones", at the end and in the middle, for every food with two rows or more. */
const COUNTABLE = { "vegetable oil": ["vegetable-oil-5-gallon", "vegetable-oil-1-gallon"], oil: ["vegetable-oil-5-gallon", "vegetable-oil-1-gallon"], "fruit snack": ["fruit-snacks-assorted", "fruit-snacks-individual-packs"] };
const TWO_ROWS = [...new Set(items.flatMap((it) => [...it.names, plainName(it)]))].filter((name) => {
  const found = hear(name);
  return found.kind === "foods" && !found.whole && found.matches.length > 1;
});
for (const name of ["cooking oil", "fryer oil", "frying oil", "fry oil"]) COUNTABLE[name] = COUNTABLE.oil;
COUNTABLE["fruit snacks"] = COUNTABLE["fruit snack"];
const plural = (name) => (/(?:s|corn|cabbage|lettuce|broccoli|turkey|chicken|beef|fish|pasta|pork|sausage|ham|juice|syrup|sauce|base|sugar|oil|rice|meat|goods)$/.test(name) ? name : `${name}s`);
const TAILS = [["bacon", "bacon-pre-cooked"], ["bananas", "bananas"]];
check(TWO_ROWS.length > 25, `only ${TWO_ROWS.length} foods have two rows`);
for (const food of TWO_ROWS) {
  const all = rows(hear(food));
  const [after, afterId] = TAILS.find(([, id]) => !all.some((it) => it.id === id)) ?? [];
  if (!after) continue;
  const said = (no) => [`${plural(food)}, ${no}`, `2 cs ${plural(food)}, ${no}, and 3 cs ${after}`, `${plural(food)} but ${no}. 3 cs ${after}`];
  for (const [i, no] of ["not the big one", "not the small one"].entries()) {
    for (const text of said(no)) {
      const got = hear(text);
      const pair = COUNTABLE[food];
      check(pair ? !drawn(got).some((it) => it.id === pair[i]) && ids(rows(got)).includes(pair[1 - i]) && got.bySize?.[0]?.id === pair[i] : drawn(got).length === 0, `"${text}" shows ${ids(drawn(got)).join(" ") || "nothing"}`);
    }
  }
  for (const text of said("not frozen ones")) {
    const got = hear(text);
    check(!drawn(got).some((it) => it.state === "frozen"), `"${text}" shows frozen ${ids(drawn(got).filter((it) => it.state === "frozen")).join(" ")}`);
    if (text.includes(after)) check(ids(rows(got)).includes(afterId), `"${text}" loses ${after}`);
  }
  // Every word that tells one of its rows from another.
  const kinds = new Set(all.flatMap((it) => it.name.toLowerCase().replace(/\(.*\)/, "").split(/[^a-zé]+/)).filter((w) => /^(?:red|green|yellow|orange|iceberg|romaine|brown|powdered|frozen|sliced|ground|chicken|beef|shrimp|whole|mini|assorted|individual|pork|portuguese)$/.test(w)));
  for (const kind of kinds) {
    const has = (it) => it.name.toLowerCase().includes(kind);
    if (food.includes(kind) || all.every(has)) continue;
    for (const text of said(`not the ${kind} ones`)) {
      const got = hear(text);
      check(!drawn(got).some((it) => has(it) && all.includes(it) && it.id !== afterId), `"${text}" shows ${ids(drawn(got).filter(has)).join(" ")}`);
      if (text.includes(after) && got.kind === "foods") check(ids(rows(got)).includes(afterId), `"${text}" loses ${after}`);
    }
  }
}

/* 29. A dish says what they're making. It adds no row, never joins the next word, and what comes after "not" stays off. */
const DISHES = [["chili", "canned chili", /chili/i], ["soup", "canned soup", /soup/i], ["burgers", "the patties", /patt/i], ["salad", "iceberg", /iceberg/i], ["beef stew", "stew meat", /stew/i], ["spaghetti", "rigatoni", /rigatoni/i], ["tacos", "beef", /beef/i], ["chicken salad", "chicken wings", /wings/i], ["fried rice", "brown rice", /rice/i], ["fruit salad", "fruit cocktail", /cocktail/i]];
for (const [dish, no, off] of DISHES) {
  for (const list of ["celery, tomatoes", "carrots, cabbage", "bananas, green peppers"]) {
    const plain = ids(rows(hear(list))).filter((id) => !off.test(id.replaceAll("-", " "))).sort().join();
    for (const text of [`for ${dish}: ${list}. not ${no}`, `making ${dish}: ${list}. no ${no}`, `${dish}: ${list}. Not ${no} though.`, `for ${dish}\n${list}\nno ${no}`, `we're making ${dish}, need ${list}, not ${no}`]) {
      const got = hear(text);
      check(ids(rows(got)).sort().join() === plain, `${JSON.stringify(text)} shows ${ids(rows(got)).join(" ")}, not ${plain}`);
    }
  }
}

/* 30. A greeting or a "please", before or after, never changes what's left out. */
{
  const noes = [...read("./no.cases.txt").map((wording) => wording.replace("X", "bananas")), "2 cs celery, no carrots", "peppers, no red or green", "lettuce, no iceberg", "cup noodles, no shrimp", "2 cases of chicken wings, no drumsticks", "oil, not the big one", "tuna in water not oil", "no bacon, ham only", "carrots and broccoli, not frozen", "cabbage, no red. lettuce, no iceberg. peppers, no green."];
  const seen = (heard) => `${heard.kind} ${ids(rows(heard)).sort().join()}`;
  for (const no of noes) {
    const plain = seen(hear(no));
    for (const text of ["please", "thanks", "tnx", "hi"].flatMap((w) => [`${w} ${no}`, `${w}, ${no}`, `${no} ${w}`, `${no}, ${w}`])) check(seen(hear(text)) === plain, `"${text}" shows ${seen(hear(text))}, not ${plain}`);
  }
}

/* 31. Nothing after a "no" is behind "Show what we matched" either. The button lists what `matches` and `near` hold while the page waits. */
{
  let waits = 0;
  const back = [];
  for (const wording of [...read("./no.cases.txt"), ...read("./unsure.cases.txt").map((line) => line.split(" = ")[0])].filter((line) => /\bX\b/.test(line))) {
    for (const [own, name] of LISTED) {
      for (const text of [wording.replace("X", name), `2 cs oranges. ${wording.replace("X", name)}`]) {
        const got = hear(text);
        if (got.unsure) waits += 1;
        if (drawn(got).some((it) => it.name.toLowerCase().includes(own))) back.push(text);
      }
    }
  }
  check(back.length === 0, `${back.length} of ${waits} refusals come back: ${back.slice(0, 5).join(" | ")}`);
}

/* 32. Only a word that could be a food is ever said to be missing. Every greeting, thanks and joining word the kit knows, in English, CHamoru and Tagalog. */
{
  const kit = fs.readFileSync(new URL("../../../kit/plain.ts", import.meta.url), "utf8");
  const lists = /const HELPERS =\n([\s\S]*?);\n/.exec(kit)[1].split("\n").map((line) => line.replace(/^\s*"|"\s*\+?\s*$/g, ""));
  const line = (start) => lists.find((one) => one.startsWith(start)) ?? "";
  const small = `${line("a an the")} ${line("i im id")} ${line("do does did")} ${line("and or plus").split(" at total")[0]} ${line("pa yung mag")} ${line("may ba kayo")} but though however maraming salamat po si yu'os ma'åse`.split(/\s+/).filter((w) => w.length > 1);
  check(small.length > 220, `only ${small.length} small words read from the kit`);
  const phrases = ["si yu'os ma'åse", "si yuus maase", "si yuos maase", "hafa adai", "håfa adai", "maraming salamat po", "salamat", "no problem", "no worries", "but", "thank you so much", "good morning", "magandang umaga po", "por favor", "gracias", "arigato"];
  // Two sentences that named a word of the question as a food.
  for (const [text, named] of [["Not sure if you have bacon and eggs, can I ask?", "eggs"], ["need spam, doesn't matter which brand", ""]]) check((hear(text).unlisted ?? []).join(", ") === named, `${JSON.stringify(text)} says ${hear(text).unlisted} isn't on the list`);
  for (const word of [...new Set(small), ...phrases]) for (const text of [`2 cs carrots, ${word}`, `${word}, 2 cs carrots`, `2 cs carrots. ${word[0].toUpperCase()}${word.slice(1)}.`]) check(!hear(text).unlisted?.length, `${JSON.stringify(text)} says ${hear(text).unlisted} isn't on the list`);
}

/* 33. Every food in an order is shown, left out, or named: 2,000 made-up orders with a "no" in each. */
{
  const fresh = ["celery", "bananas", "tomatoes", "carrots", "cauliflower", "potatoes", "oranges", "bacon", "macaroni", "brown sugar", "raisins", "beef base"];
  const other = ["bread", "eggs", "shrimp", "spinach", "ketchup"];
  const noes = [["peppers, no red", "red bell", "green bell"], ["lettuce but not iceberg", "iceberg", "romaine"], ["cabbage, not the green one", "green cabbage", "red cabbage"], ["chicken wings, no drumsticks", "thighs", "wings"], ["cup noodles without shrimp", "shrimp", "cup noodles, beef"], ["oil, not the small one", "1 gallon", "5 gallon"], ["broccoli, not frozen", "florets", "broccoli"], ["tuna in water not oil", "vegetable oil", "tuna"]];
  for (let n = 0; n < 2000; n += 1) {
    const [a, b, c] = [fresh[n % 12], fresh[(n * 5 + 7 + Math.floor(n / 12)) % 12], other[n % 5]];
    const [no, off, on] = noes[n % 8];
    const bits = [`2 cs ${a}`, no, a === b ? "3 cs honeydew" : `${1 + (n % 9)} cases ${b}`, `1 case ${c}`];
    const turn = bits.slice(n % 4).concat(bits.slice(0, n % 4));
    const text = turn.join([". ", "\n", "; "][n % 3]);
    const got = hear(text);
    const names = rows(got).map((it) => it.name.toLowerCase()).join(" | ");
    const told = [...(got.unlisted ?? []), ...(got.asked ?? []), ...(got.lost ?? [])].join(" ").toLowerCase();
    const said = (word) => names.includes(word.replace(/(?<=o)es$|s$/, "")) || told.includes(word.replace(/(?<=o)es$|s$/, ""));
    check([a, a === b ? "honeydew" : b, c].every(said) && names.includes(on) && !names.includes(off), `${JSON.stringify(text)} shows ${names} and names ${told || "nothing"}`);
  }
}

/* 34. The record puts some foods in a wider group than their short name does: "Sausage, Bologna, Cooked". A no to the group takes out all of it. */
{
  const wider = { sausage: ["beef-hot-links", "bologna-cooked", "frankfurters-8-inch-frozen", "pork-link-sausage", "portuguese-sausage", "salami-cooked"], pasta: ["macaroni", "rigatoni", "medium-pasta-shells"], noodle: ["macaroni", "rigatoni", "medium-pasta-shells", "cup-noodles-chicken", "cup-noodles-beef", "cup-noodles-shrimp"], fryer: ["chicken-thighs-frozen", "chicken-wings-frozen"], "bell pepper": ["green-bell-peppers", "red-bell-peppers", "yellow-bell-peppers", "orange-bell-peppers"], onion: ["green-onions-siboyas-chamorro"], juice: ["orange-juice-100-unsweetened"], syrup: ["imitation-maple-syrup"], tomato: ["tomatoes", "tomato-sauce", "tomato-puree", "whole-peeled-tomatoes"], potato: ["potatoes"], cabbage: ["green-cabbage", "red-cabbage"], lettuce: ["green-lettuce", "iceberg-lettuce", "romaine-lettuce"], ham: ["pullman-ham-cooked"] };
  const everything = "meat, vegetables, fruit, starch, canned goods, pantry";
  for (const [word, ids] of Object.entries(wider)) {
    const many = word === "potato" || word === "tomato" ? `${word}es` : `${word}s`;
    for (const ask of ["meat", "vegetables", "starch", "canned goods", "pantry", everything]) for (const no of [`${ask} no ${word}`, `${ask}, no ${many} please`, `${ask} but not ${many}`, `no ${many}, ${ask}`]) {
      const back = drawn(hear(no)).filter((it) => ids.includes(it.id));
      check(back.length === 0, `${JSON.stringify(no)} shows ${back.map((it) => it.id)}`);
    }
    // "Tomato sauce, no tomatoes" asks for the sauce by name, so this is only for the names that don't say the group.
    for (const it of items.filter((one) => ids.includes(one.id) && !one.name.toLowerCase().includes(word))) check(!drawn(hear(`2 cs celery, ${it.name.split(",")[0].toLowerCase()}, no ${many}`)).some((one) => one.id === it.id), `no ${many} still shows ${it.id}`);
  }
}

/* 35. A food asked for by a people is asked for by place, like one asked for by country. Names that only share the word aren't. */
{
  for (const people of ["Korean", "Chinese", "Japanese", "American", "Filipino", "Thai", "Asian"]) for (const food of ["pears", "cabbage", "rice", "chicken wings", "sausage", "apples", "noodles"]) for (const text of [`${people} ${food}`, `2 cs ${people.toLowerCase()} ${food} please`]) {
    const got = hear(text);
    check(drawn(got).length === 0 && got.origin !== undefined, `${JSON.stringify(text)} shows ${drawn(got).length} rows and says nothing about where it's from`);
  }
  const mixed = hear("2 cs japanese rice, bacon");
  check(ids(rows(mixed)).join() === "bacon-pre-cooked" && mixed.placed?.join() === "japanese rice", `japanese rice in an order is lost`);
  for (const [text, id] of [["Portuguese sausage", "portuguese-sausage"], ["Chamorro onions", "green-onions-siboyas-chamorro"], ["siboyas Chamorro", "green-onions-siboyas-chamorro"], ["iceberg lettuce", "iceberg-lettuce"]]) check(hear(text).matches.some((it) => it.id === id) && !hear(text).origin, `${text} isn't found by its name`);
}

/* 36. "Only this now, that later": the one put off is never shown, in either order, and the one they want now is. */
const EVERY_FOOD = [...new Set(items.map((it) => (it.names.includes("bell pepper") || /noodles|peppers|oil,|snacks|cabbage|lettuce|frozen/i.test(it.name) ? it.name.replace(/ \(.*\)/, "").replace(/, /g, " ") : plainName(it)).toLowerCase()))];
for (const food of EVERY_FOOD) {
  const [now, nowId] = /celery/.test(food) ? ["oranges", "oranges"] : ["celery", "celery"];
  const off = hear(food).matches;
  for (const when of ["next month", "later", "next week", "another time"]) {
    for (const text of [`${now} only. ${food} ${when}`, `${food} ${when}. ${now} only`, `just ${now} for now, ${food} ${when}`, `${food} ${when}, just ${now} for now`]) {
      const got = hear(text);
      check(!drawn(got).some((it) => off.includes(it)) && ids(rows(got)).includes(nowId), `"${text}" shows ${ids(drawn(got)).join(" ") || "nothing"}${got.unsure ? ` and waits on ${got.unsure}` : ""}`);
    }
  }
}
for (const text of ["need bacon next week", "bacon next month please", "2 cs bacon next week"]) check(reach(text).includes("bacon-pre-cooked"), `"${text}" isn't an order`);

/* 37. "No X, how much for Y" is the same as "Y, no X": two kinds of one food, and two foods with nothing in common. */
const ASKS = ["need Y", "how much for Y", "do you have Y", "can I get Y", "send Y", "looking for Y", "we'll take Y", "just Y", "what's the price on Y", "Y only"];
const KIN = [
  ["chicken wings", "chicken thighs"], ["red cabbage", "green cabbage"], ["iceberg lettuce", "romaine lettuce"], ["green lettuce", "iceberg lettuce"], ["red bell peppers", "green bell peppers"], ["yellow bell peppers", "orange bell peppers"],
  ["brown sugar", "powdered sugar"], ["beef cup noodles", "chicken cup noodles"], ["tomato sauce", "tomato puree"], ["beef patties", "chicken patties"], ["frozen broccoli", "fresh broccoli"], ["frozen carrots", "fresh carrots"],
  ["beef stew meat", "beef top round"], ["macaroni", "rigatoni"], ["5 gallon oil", "1 gallon oil"], ["red cabbage", "green cabbage"], ["chicken base", "beef base"], ["ground turkey", "turkey roll"],
];
for (const [one, other] of [...KIN, ...KIN.map(([a, b]) => [b, a])]) {
  const [no, yes] = [hear(one).matches, ids(hear(other).matches)].map((list) => (Array.isArray(list) ? list : []));
  for (const text of [...ASKS.map((ask) => `no ${one}, ${ask.replace("Y", other)}`), `no ${one}. ${ASKS[0].replace("Y", other)}`, `${other}, no ${one}`, `no ${one}, ${other} please`]) {
    const got = hear(text);
    check(!drawn(got).some((it) => no.includes(it) && !yes.includes(it.id)) && ids(rows(got)).some((id) => yes.includes(id)), `"${text}" shows ${ids(drawn(got)).join(" ") || "nothing"}`);
  }
}
const APART = ["bananas", "celery", "bacon", "chicken wings", "macaroni", "raisins", "brown rice", "tomatoes"];
for (const [i, one] of APART.entries()) for (const other of [APART[(i + 3) % 8], APART[(i + 5) % 8]]) {
  const [no, yes] = [hear(one).matches, ids(hear(other).matches)];
  for (const text of [...ASKS.map((ask) => `no ${one}, ${ask.replace("Y", other)}`), `${other}, no ${one}`]) check(!drawn(hear(text)).some((it) => no.includes(it)) && reach(text).some((id) => yes.includes(id)), `"${text}" shows ${reach(text).join(" ") || "nothing"}`);
  // Two foods with nothing in common: "please" could be about both.
  check(!drawn(hear(`no ${one}, ${other} please`)).some((it) => no.includes(it)), `no ${one}, ${other} please: shows ${one}`);
}

/* 38. "Both fresh", "all of it canned", "everything frozen": the word is on every food in the order before a row is picked. */
{
  const comes = ["carrots", "broccoli", "corn", "green beans", "peas", "tomatoes", "chicken wings", "celery", "potatoes", "peaches", "pineapple", "mushrooms", "olives"];
  for (const state of ["fresh", "frozen", "canned"]) for (const [i, a] of comes.entries()) for (const b of comes.slice(i + 1)) {
    const that = [a, b].map((food) => hear(food).matches.filter((it) => it.state === state));
    if (that.some((list) => list.length === 0)) continue;
    for (const text of [`${a} and ${b}, both ${state}`, `both ${state}: ${a} and ${b}`, `2 cs ${a}, 3 cs ${b}, all ${state}`, `${a}, ${b}. all of it ${state}`, `${a}, ${b}, everything ${state} please`, `${a} and ${b} ${state} only`]) {
      const got = hear(text);
      check(rows(got).every((it) => it.state === state) && that.every((list) => list.some((it) => got.matches.includes(it))), `"${text}" shows ${ids(rows(got)).join(" ") || "nothing"}`);
    }
  }
}

/* 39. No record says what's in a bag of mixed vegetables or a fruit cocktail, so a "no" to any vegetable or fruit takes them out. */
for (const [asks, mixed, names] of [
  [["vegetables", "veggies", "frozen vegetables", "all vegetables"], ["mixed-vegetables-frozen"], "broccoli cauliflower carrots celery corn peas cabbage lettuce romaine cucumbers potatoes tomatoes spinach okra squash zucchini eggplant onions mushrooms asparagus kale beets radishes turnips|green beans|lima beans|bell peppers|red bell peppers|green onions|red cabbage|brussels sprouts"],
  [["fruit", "canned fruit", "all fruit"], ["fruit-cocktail"], "peaches pears grapes cherries pineapple apples oranges bananas mango papaya strawberries melon"],
]) {
  for (const name of names.split("|").flatMap((part, i) => (i === 0 ? part.split(" ") : [part]))) for (const ask of asks) for (const text of [`${ask}, no ${name}`, `${ask} except ${name}`, `${ask} but not ${name}`, `no ${name}. ${ask}`, `${ask} without ${name}`]) {
    const got = hear(text);
    check(!drawn(got).some((it) => mixed.includes(it.id)), `"${text}" shows ${mixed}`);
  }
}

/* 40. Every food of ours in every order here is shown or named, going by the names on the list and not by the search. */
for (const file of ["./hear.cases.txt", "./orders.cases.txt", "./plain.cases.txt"]) for (const line of read(file)) {
  const query = (file.includes("plain") ? line : line.slice(0, line.lastIndexOf(" = "))).replaceAll("\\n", "\n").replaceAll("\\t", "\t");
  const got = hear(query);
  if (got.kind !== "foods" || got.refused || got.unsure || got.placed || /\b(?:not|sorry|oops|meant|instead|actually|except|without|skip|cancel|drop|no|but)\b|n't\b/i.test(query)) continue;
  // "For soup", "from the snack bar", "in juice" say where it's going, who's asking ("- Olive from Reef Hotel"), or how it's packed.
  const aside = /\bfor (?:soup|burgers|potato salad)|\bin (?:juice|heavy syrup|water or oil)|\bsnack (?:bar|shack)|\bon (?:the )?base|\bto the base|\bnoodle stall|\bbeef(?= franks)|(?:- |regards, )(?:olive|pepper)\b.*(?:hotel|bar|kitchen)$/gi;
  const said = ` ${query.toLowerCase().replace(aside, " ").replace(/[^\p{L}]+/gu, " ")} `;
  const told = ` ${[...(got.unlisted ?? []), ...(got.lost ?? []), ...(got.asked ?? [])].join(" ").toLowerCase().replace(/[^\p{L}]+/gu, " ")} `;
  const named = (name) => [name, `${name}s`, `${name}es`].some((way) => said.includes(` ${way} `));
  const missing = [...new Set(items.flatMap((it) => it.names))].filter((name) => named(name) && !rows(got).some((it) => it.names.includes(name) || (it.near ?? []).includes(name) || rowText(it).toLowerCase().includes(name)) && !told.includes(name.split(" ")[0]));
  // "Chicken base" has chicken in it. What counts is the longest name.
  const left = missing.filter((name) => !items.some((it) => it.names.some((longer) => longer !== name && longer.includes(name) && named(longer))) && !(got.unlisted ?? []).join(" ").toLowerCase().includes(name));
  check(left.length === 0, `${JSON.stringify(query)} says nothing about ${left.join(", ")}`);
}

/* 41. A greeting or thanks in front or behind changes nothing, over every search in these files that leaves something out. */
{
  const seen = (heard) => `${heard.kind} ${ids(rows(heard)).sort().join()}`;
  const noes = ["./hear.cases.txt", "./orders.cases.txt"].flatMap((file) => read(file).map((line) => line.slice(0, line.lastIndexOf(" = ")).replaceAll("\\n", "\n"))).filter((text) => /\b(?:no|not|without|except|skip|minus|hold)\b|n't\b/i.test(text));
  noes.forEach((no, i) => {
    const plain = seen(hear(no));
    const words = ["please", "thanks", "tnx", "hi"];
    // "No wings, thighs please" is an ask because of the "please".
    const two = /^\W*no [^,.\n]+, [^,.\n]+$/i.test(no);
    for (const text of [`${words[i % 4]} ${no}`, `${words[(i + 1) % 4]}, ${no}`, ...(two ? [] : [`${no} ${words[(i + 2) % 4]}`, `${no}, ${words[(i + 3) % 4]}`])]) check(seen(hear(text)) === plain, `${JSON.stringify(text)} shows ${seen(hear(text))}, not ${plain}`);
  });
}

/* 42. A word nobody knows in front of a food is taken for its brand: the food is shown and the brand asked about. Never a word that turns the food down. */
{
  const foods = [["portuguese sausage", "portuguese-sausage"], ["luncheon meat", "luncheon-meat"], ["hotdog", "frankfurters"], ["chili", "chili"], ["bacon", "bacon"], ["corned beef", "corned-beef"], ["fish sticks", "fish-sticks"], ["macaroni", "macaroni"], ["raisins", "raisins"], ["peanut butter", "peanut-butter"]];
  for (const brand of ["redondo", "ma ling", "purefoods", "zippys", "zippy's", "mirabel", "tostino", "gortons", "kahiki", "van holten", "marukan", "frisco bay", "delmarva", "oxford", "bristol farms"]) for (const [food, id] of foods) for (const text of [`${brand} ${food}`, `2 cs ${brand} ${food}, 1 cs celery`]) {
    const got = hear(text);
    check(got.kind === "foods" && !got.unsure && got.brand && ids(rows(got)).some((one) => one.startsWith(id)), `"${text}" shows ${ids(rows(got)).join(" ") || "nothing"}${got.brand ? "" : " and no word on the brand"}`);
  }
  for (const no of "yank yeet chuck dump bin trash axe ban veto halt pause purge erase delete ditch scrap toss nuke hate detest despise ayaw huwag nada nein bye adios spoiled expired unwanted removing canceled skipp forgt".split(" ")) for (const [food, id] of foods) {
    const got = hear(`${no} ${food}`);
    check(!drawn(got).some((it) => it.id.startsWith(id)), `"${no} ${food}" shows ${id}`);
  }
}

/* 43. A short word that is a food never becomes a brand. */
for (const word of "parm ham jam yam lamb clam rice peas pear plum lime kale leek beet corn tuna oats milk eggs egg nori miso mayo salt soy tofu taro ube figs dates beans bread buns cod crab roe brie feta soda tea cola pita naan nuts malt mint dill sage thyme curry cumin chard squid prawn steak veal duck goose liver tripe suet lard ghee whey yeast bran".split(" ")) for (const text of [word, `2 cs ${word}`, `2 cs celery, 3 cs ${word}`]) {
  const got = hear(text);
  check(!got.brand && (rows(got).some((it) => rowText(it).toLowerCase().includes(word.replace(/s$/, "")) || [...it.names, ...(it.near ?? [])].some((name) => name.includes(word.replace(/s$/, "")))) || !drawn(got).some((it) => it.id !== "celery") || (got.unlisted ?? []).join(" ").includes(word)), `"${text}" shows ${ids(rows(got)).join(" ")}${got.brand ? " as a brand" : ""}`);
}

/* 44. How it's served never joins the next word, and it's never said to be missing. */
for (const dish of ["fiesta plates", "party trays", "platters of", "bento", "hotel pans of", "catering trays of", "lunch plates"]) for (const food of ["chicken", "bacon and carrots", "chicken wings", "broccoli and celery", "fruit"]) {
  const plain = reach(food).sort().join();
  const got = hear(`${dish} ${food}`);
  check(ids(rows(got)).sort().join() === plain && !got.unlisted?.length, `"${dish} ${food}" shows ${ids(rows(got)).join(" ")}, not ${plain}${got.unlisted?.length ? `, and names ${got.unlisted}` : ""}`);
}

/* 45. How it's cooked, asked about the food, is never something to buy. */
for (const how of "fully really actually already completely totally thoroughly partly properly lightly mostly usually normally still freshly".split(" ")) for (const cooked of ["cooked", "thawed", "steamed", "smoked", "cured", "baked"]) for (const [food, id] of [["ham", "pullman-ham-cooked"], ["bacon", "bacon-pre-cooked"], ["turkey roll", "turkey-roll"]]) {
  const got = hear(`is your ${food} ${how} ${cooked}? need 6`);
  check(!got.unlisted?.length && !got.unsure && ids(rows(got)).includes(id), `"is your ${food} ${how} ${cooked}? need 6" shows ${ids(rows(got)).join(" ")} and names ${got.unlisted ?? got.unsure}`);
}

/* 46. "Bacon, no onions": the food they named is shown, and the page says what to ask. An allergy, a diet, "without" and "free" still list nothing made. */
for (const [food, id] of [["bacon", "bacon-pre-cooked"], ["chicken wings", "chicken-wings-frozen"], ["beef patties", "beef-patties"], ["macaroni", "macaroni"]]) {
  for (const no of ["onions", "garlic", "eggs", "cheese"]) {
    // Egg may be what holds a patty together, so that one is named and not shown.
    if (id === "beef-patties" && no === "eggs") continue;
    for (const text of [`${food}, no ${no}`, `no ${no}, need ${food}`, `romaine, ${food}. no ${no}`]) {
      const got = hear(text);
      check(ids(rows(got)).includes(id) && got.without?.join() === no, `"${text}" shows ${ids(rows(got)).join(" ")} and leaves out ${got.without}`);
    }
    for (const text of [`${food}, ${no} allergy`, `${food} without ${no}`, `${food} ${no.replace(/s$/, "")} free`, `${food}, no ${no}, allergic`, `vegan ${food}, no ${no}`]) check(!ids(drawn(hear(text))).includes(id), `"${text}" shows ${food}`);
  }
  for (const no of ["peanuts", "nuts", "gluten", "soy", "wheat"]) check(!ids(drawn(hear(`${food}, no ${no}`))).includes(id), `"${food}, no ${no}" shows ${food}`);
}
for (const no of ["pork", "beef", "seafood", "fish", "poultry"]) for (const text of [`meat, no ${no}`, `no ${no}, need meat`, `rice and meat, no ${no}`]) {
  const got = hear(text);
  const kind = { pork: /pork|ham|bacon/i, beef: /beef/i, seafood: /tuna|fish/i, fish: /tuna|fish/i, poultry: /chicken|turkey/i }[no];
  check(rows(got).length > 3 && !drawn(got).some((it) => kind.test(rowText(it))), `"${text}" shows ${ids(drawn(got)).join(" ")}`);
  if (/pork|beef|poultry/.test(no)) check(!drawn(got).some((it) => /bologna|salami|frankfurters|luncheon|portuguese|hot-links/.test(it.id)), `"${text}" shows a blend`);
}
for (const text of ["halal meat, no pork", "we don't eat pork, need chicken", "pork free chicken wings", "muslim school, no pork, need chicken"]) check(rows(hear(text)).length === 0, `"${text}" lists ${reach(text)}`);

/* 47. The "no" said after the food ("bacon is the one I don't want"), in brackets, or as a minus, over pairs from all over the list. */
{
  const NAMES = "bacon,romaine,celery,bananas,tuna,macaroni,popcorn,broccoli,carrots,salami,bologna,potatoes,kiwi,watermelon,honeydew,oranges,pears,red apples,grapes,cauliflower,cucumbers,green cabbage,iceberg,chicken thighs,chicken wings,beef patties,stew meat,ground turkey,turkey roll,brown rice,oatmeal,raisins,fruit snacks,peanut butter,mayonnaise,fish sticks,applesauce,fruit cocktail,cornstarch,shortening,brown sugar,hot dogs,portuguese sausage,pullman ham,tomato sauce,mushrooms,olives,corned beef hash,spam,rigatoni,maple syrup,peas,green beans,mixed vegetables,green onions,vegetable oil,orange juice,beef base,red bell peppers,pork and beans,chili with beans".split(",");
  const own = new Map(NAMES.map((name) => [name, ids(rows(hear(name)))]));
  const words = (name) => name.split(" ");
  const apart = (a, b) => !own.get(a).some((id) => own.get(b).includes(id)) && !words(a).some((w) => words(b).includes(w));
  // What's shown, what's never shown.
  const SAID = [
    ["A is the one I don't want. B please.", "B", "A"],
    ["A are the ones we don't want, B please", "B", "A"],
    ["A I don't need. B please", "B", "A"],
    ["A isn't what I want. B please", "B", "A"],
    ["A and B are off the list. What else do you have?", "", "AB"],
    ["A and B are a no go, send 2 cs C", "C", "AB"],
    ["A & B didn't sell, C please", "C", "AB"],
    ["A, B and C are out", "", "ABC"],
    ["A and B are sold out here, send 2 cs", "AB", ""],
    ["A (skip), B, C", "BC", "A"],
    ["B, A (skip), C", "BC", "A"],
    ["A or B but not C", "AB", "C"],
    ["A + B - C", "AB", "C"],
    ["2 cs A, 1 cs B for our new place in Tumon. Opening Jan 15. Thanks! - Ben", "AB", ""],
  ];
  let seed = 11;
  const pick = () => NAMES[Math.floor(((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000) * NAMES.length)];
  for (const [form, want, no] of SAID)
    for (let i = 0; i < 40; i += 1) {
      let [A, B, C] = [pick(), pick(), pick()];
      while (!apart(A, B) || !apart(A, C) || !apart(B, C)) [A, B, C] = [pick(), pick(), pick()];
      const foods = { A, B, C };
      const text = form.replace(/\b[ABC]\b/g, (x) => foods[x]);
      const got = hear(text);
      const seen = ids(rows(got));
      check([...no].every((x) => !own.get(foods[x]).some((id) => seen.includes(id))), `${JSON.stringify(text)} shows what they turned down: ${seen}`);
      // A mix of vegetables, fruit or meat may hold what they said no to. Then it's left off, and named.
      const mixed = (name) => ["mixed vegetables", "fruit cocktail", "fruit snacks", "chili with beans", "pork and beans", "corned beef hash", "salami", "bologna", "hot dogs", "spam", "portuguese sausage", "mayonnaise", "beef base", "fish sticks", "beef patties"].includes(name) && no;
      check([...want].every((x) => mixed(foods[x]) || own.get(foods[x]).some((id) => seen.includes(id))), `${JSON.stringify(text)} loses ${want}: ${got.kind} ${seen}`);
      if (/Ben$/.test(form)) check(!got.unlisted?.length, `${JSON.stringify(text)} names ${got.unlisted}`);
    }
  for (const name of NAMES) {
    const plain = hear(name);
    for (const form of ["u got A", "do yall have A", "can u send A"]) {
      const got = hear(form.replace("A", name));
      check(ids(got.matches).join() === ids(plain.matches).join() && !got.unsure && !got.unlisted?.length, `"${form.replace("A", name)}" isn't "${name}"`);
    }
    check(own.get(name).some((id) => ids(rows(hear(`We don't have a wholesale account yet, need 5 cs ${name}.`))).includes(id)), `no account yet loses ${name}`);
  }
  for (const place of ["Saipan", "Rota", "Tinian", "Palau", "Chuuk", "Pohnpei"]) for (const text of [`do u deliver to ${place}`, `do you deliver to ${place}?`, `can u ship to ${place}`]) check(hear(text).kind === "question", `${text} isn't a question`);
}

/* 48. A name or a place around an order, a verb that keeps one food and cancels another, and "the … one", over pairs from all over the list. */
{
  const NAMES = "bacon,romaine,celery,bananas,tuna,macaroni,popcorn,broccoli,carrots,potatoes,kiwi,watermelon,cantaloupe,oranges,pears,cauliflower,cucumbers,green cabbage,chicken thighs,chicken wings,pullman ham,cornstarch,baking powder,shortening,grapes".split(",");
  const own = new Map(NAMES.map((name) => [name, ids(rows(hear(name)))]));
  const apart = (a, b) => !own.get(a).some((id) => own.get(b).includes(id)) && !a.split(" ").some((w) => b.split(" ").includes(w));
  let at = 0;
  const pairs = () => {
    for (;;) {
      const [A, B] = [NAMES[at % NAMES.length], NAMES[(at * 7 + 3) % NAMES.length]];
      at += 1;
      if (apart(A, B)) return [A, B];
    }
  };
  const both = (text, want, no) => {
    const seen = ids(rows(hear(text)));
    check(want.every((name) => own.get(name).some((id) => seen.includes(id))), `${JSON.stringify(text)} loses ${want}: ${seen}`);
    check(no.every((name) => !own.get(name).some((id) => seen.includes(id))), `${JSON.stringify(text)} shows ${no}: ${seen}`);
  };
  for (const drop of ["cancel", "hold", "drop", "lose", "nix", "scratch"])
    for (const keep of ["keep", "double", "send", "add", "give us"])
      for (let i = 0; i < 6; i += 1)
        for (const form of [`${drop} the A ${keep} the B`, `${drop} the A, ${keep} the B`, `${keep} the B, ${drop} the A`, `${keep} the B ${drop} the A`]) {
          const [A, B] = pairs();
          both(form.replace(/\bA\b/, A).replace(/\bB\b/, B), [B], [A]);
        }
  const SIGNED = ["2 cs A, 1 cs B -Joe", "2 cs A, 1 cs B - Joe", "2 cs A, 1 cs B (Joe @ Proa)", "2 cs A, 1 cs B. Thanks! -Joe at Proa", "2 cs A, 1 cs B, Maria from Jeff's", "Mosa's - 2 cs A, 1 cs B", "2 cs A, 1 cs B - Ray, Harbor Grill", "2 cs A, 1 cs B. thanks! Mia @ Blue Reef Cafe", "2 cs A, 1 cs B, deliver to 123 Marine Corps Dr"];
  for (const form of SIGNED)
    for (let i = 0; i < 25; i += 1) {
      const [A, B] = pairs();
      both(form.replace(/\bA\b/, A).replace(/\bB\b/, B), [A, B], []);
    }
  for (const name of NAMES) {
    both(`no ${name} left, send 4`, [name], []);
    both(`no ${name} on the shelf, need 3 cases: ${name}`, [name], []);
    both(`can you drop 5 cases ${name} tomorrow`, [name], []);
  }
  // Whether the sheet asks "Keep it on the message?" It does for another food, and never for an amount, a date or a note.
  const picked = (id) => ({ item: items.find((it) => it.id === id) });
  for (const text of ["make that 2 cs kiwi only", "kiwi instead", "change it to kiwi", "no bananas, just kiwi", "2 cs broccoli", "swap for pears", "scratch that, 2 cs oranges", "how much for bacon", "make that shrimp"]) check(namesAnother(text, picked("bananas")), `"${text}" isn't seen as another food than bananas`);
  const ADDS = "2 cs|make that 2 cs only|need by Friday|need this by Jan 5|for our store in Tumon|deliver to 123 Marine Corps Dr|2 cs bananas|2 cs bananas and 1 cs kiwi|also 2 cs kiwi|green ones please|yellow, not green|how many in a case?|need 40 lb by Monday morning|what size box|5|for banana bread|for fruit salad|for the school lunch program, 200 kids|-Joe|call Fish Eye front desk|not frozen|is it in stock|change to 3 cs|ripe ones for Saturday";
  for (const text of ADDS.split("|")) check(!namesAnother(text, picked("bananas")), `"${text}" is seen as another food than bananas`);
  for (const [id, text] of [["chicken-thighs-frozen", "dark meat ok"], ["chicken-thighs-frozen", "for chicken curry"], ["vegetable-oil-5-gallon", "for frying chicken"], ["tuna-water-packed", "not in oil"], ["bacon-pre-cooked", "not smoked"], ["ground-turkey", "for burgers"]]) check(!namesAnother(text, picked(id)), `"${text}" is seen as another food than ${id}`);
  check(namesAnother("make that 2 cs carrots", { about: "Seafood" }) && !namesAnother("by Friday", { about: "Seafood" }), "a kind of food isn't told from another food");
  // "No bananas please", on a message about bananas, asks too. "No stickers" doesn't.
  for (const it of items) for (const form of ["no X please", "cancel the X", "get rid of the X"]) {
    const text = form.replace("X", it.name.replace(/, .*$/, "").replace(/ \(.*\)$/, "").toLowerCase());
    check(namesAnother(text, { item: it }), `"${text}" on ${it.id} isn't asked about`);
  }
  for (const text of ["no brown spots", "no rush", "no stickers", "bananas, no lids", "2 cs bananas, no substitutes", "bananas not green", "no plastic please"]) check(!namesAnother(text, picked("bananas")), `"${text}" is read as turning bananas down`);
}

/* 49. Done with it, not yet, a list under a "no", everything but, swaps, and a "no" to the only way a food is listed. */
{
  const NAMES = "bacon,romaine,celery,bananas,macaroni,popcorn,broccoli,carrots,potatoes,kiwi,watermelon,cantaloupe,oranges,pears,cauliflower,cucumbers,green cabbage,chicken thighs,chicken wings,pullman ham,cornstarch,baking powder,grapes,stew meat,rigatoni".split(",");
  const own = new Map(NAMES.map((name) => [name, ids(rows(hear(name)))]));
  const apart = (a, b) => !own.get(a).some((id) => own.get(b).includes(id)) && !a.split(" ").some((w) => b.split(" ").includes(w));
  const FORMS = ["im good on A just the B", "I'm good on A, just the B", "we're all good on A, B please", "we're set on A just B", "we're set on A, B", "loaded with A, just the B", "we're loaded with A so just the B", "just the B, im good on A", "A next month, B now", "B now, A next month", "B, A not till friday", "A later, B now", "2 cs B now, A next month", "next month A, now B", "swap the A for B", "switch from A to B", "replace A with B", "B instead of A", "swap in B for A", "instead of A, B", "instead of the A can we get B", "instead of A send B please", "no A: B"];
  for (const form of FORMS)
    for (const [i, A] of NAMES.entries())
      for (const step of [1, 7, 12]) {
        const B = NAMES[(i + step) % NAMES.length];
        if (!apart(A, B)) continue;
        const text = form.replace(/\bA\b/, A).replace(/\bB\b/, B);
        const got = hear(text);
        const seen = ids(rows(got));
        check(got.kind === "foods" && !got.unsure && own.get(B).some((id) => seen.includes(id)), `${JSON.stringify(text)} loses ${B}: ${got.kind}`);
        check(!own.get(A).some((id) => seen.includes(id)), `${JSON.stringify(text)} shows ${A}`);
        if (/^(?:swap|switch|replace|B instead|instead)/.test(form)) check(got.leftOut?.length > 0, `${JSON.stringify(text)} doesn't say what it left out`);
        // "We left out Bananas" is only said when no row is called that.
        check(!(got.leftOut ?? []).some((name) => rows(got).some((it) => it.name.toLowerCase().includes(name.toLowerCase()))), `${JSON.stringify(text)} says it left out ${got.leftOut}, and shows it`);
      }
  const everyRow = items.map((it) => it.name.replace(/, .*$/, "").replace(/ \(.*\)$/, "").toLowerCase());
  for (const no of [...NAMES, ...everyRow]) for (const form of ["everything except X", "everything but X", "all but the X", "everything minus X"]) {
    const text = form.replace("X", no);
    const got = hear(text);
    if (got.kind === "need") {
      check(/butter|egg|milk|fish|pork|cheese|nut/.test(no) && !/peanut|beans/.test(no), `${JSON.stringify(text)} is empty`);
      continue;
    }
    const seen = ids(got.matches);
    check(got.byGroup && got.leftOut?.length > 0 && got.matches.length > 30, `${JSON.stringify(text)} isn't the rest of the list`);
    check(!got.matches.some((it) => it.name.toLowerCase().includes(no)), `${JSON.stringify(text)} still shows it`);
    // Every row is shown, left out by name, or named as left off to be safe.
    const told = new Set([...seen, ...ids(got.held ?? [])]);
    const silent = items.filter((it) => !told.has(it.id) && !hear(no).matches.includes(it) && !hear(no).near.includes(it));
    check(silent.length === 0, `${JSON.stringify(text)} drops ${ids(silent)} without a word`);
  }
  for (const [group, id] of [["vegetables", "vegetable"], ["fruit", "fruit"], ["canned goods", "canned"], ["pantry", "pantry"], ["meat", "protein"], ["the vegetables", "vegetable"]]) for (const but of ["except", "but", "minus"]) {
    const got = hear(`everything ${but} ${group}`);
    check(got.byGroup && !got.matches.some((it) => it.group === id && !/^fish/i.test(it.name)), `everything ${but} ${group} shows ${got.kind}`);
  }
  for (const text of ["no pork: corned beef, tuna", "no fish: carrots, tuna", "no eggs: bacon, ham", "everything except pork", "everything except fish", "everything except nuts", "everything except eggs", "cancel everything but the bananas", "don't swap the bananas for kiwi"]) check(hear(text).kind === "need", `${text} is answered with rows`);
  // The row they turned down is said in its own words, and what they typed isn't.
  const ONLY = { "pineapple not canned": "sliced-pineapple", "rice not brown": "brown-rice-enriched", "rice no brown or jasmine": "brown-rice-enriched", "juice no orange": "orange-juice-100-unsweetened", "fresh pineapple only": "sliced-pineapple", "peas not frozen": "peas-frozen", "apples not red": "red-apples", "macaroni not whole wheat": "macaroni", "olives not pitted": "olives-pitted", "frozen bananas only": "bananas", "canned peas not frozen": "peas-frozen", "bacon no raw or precooked": "bacon-pre-cooked" };
  for (const [text, id] of Object.entries(ONLY)) check(ids(hear(text).only ?? []).join() === id, `${text} says ${ids(hear(text).only ?? []).join()}`);
  for (const [text, name] of [["soy sauce low sodium only", "soy sauce"], ["frozen berries no strawberries", "berries"], ["soda no coke", "soda"]]) check(hear(text).kind === "none" && hear(text).unlisted?.join() === name, `${text} doesn't name ${name}`);
  check(ids(hear("corn cob not kernels").exact ?? []).join() === "mini-corn-on-the-cob", "corn cob not kernels isn't the mini corn");
  // Every way a food can come, said no to and asked for alone: an answer each time, and never the way they turned down.
  const WAYS = "canned frozen fresh cooked sliced whole ground pitted red green yellow white brown seedless".split(" ");
  const NOUNS = "turkey,bacon,beef patties,hot dogs,chicken thighs,onions,broccoli,cabbage,carrots,cauliflower,lettuce,bell peppers,potatoes,tomatoes,green beans,peas,corn,apples,bananas,grapes,oranges,pears,rice,macaroni,mushrooms,olives,peaches,pineapple".split(",");
  for (const food of NOUNS) for (const way of WAYS) {
    for (const text of [`${food} not ${way}`, `${food}, not the ${way} ones`]) {
      const got = hear(text);
      check(got.kind !== "need" || got.only || got.either, `${text} is empty`);
      check(!rows(got).some((it) => ` ${it.name.toLowerCase().replace(/[^a-z]+/g, " ")} `.includes(` ${way} `) || it.state === way), `${text} shows ${ids(rows(got))}`);
    }
  }
}

/* 50. Yes and no after each food, notes about the delivery, how to pack it, "no substitutes", and one food over another. */
{
  const NAMES = "bacon,romaine,celery,bananas,macaroni,popcorn,broccoli,carrots,potatoes,kiwi,watermelon,oranges,pears,cauliflower,green cabbage,chicken thighs,chicken wings,pullman ham,cornstarch,grapes,rigatoni,orange juice,tomato puree,peanut butter,raisins".split(",");
  const own = new Map(NAMES.map((name) => [name, ids(rows(hear(name)))]));
  const apart = (a, b) => !own.get(a).some((id) => own.get(b).includes(id)) && !a.split(" ").some((w) => b.split(" ").includes(w));
  // Each form, what has to show and what mustn't.
  const FORMS = [
    ...["A(no) B(yes)", "A (no), B (yes)", "A: no B: yes", "A: no\nB: yes", "A=no B=yes", "A no B yes", "B yes A no", "B(yes) A(no)", "minus A: 2 cs B", "w/o A: 2 cs B", "no A, B instead", "A is too expensive, B instead", "get rid of the A, add B", "get rid of A and add 2 cs B", "A next week, B now", "we never use A. what B do you have"].map((form) => [form, "B", "A"]),
    ...["2 cs A before Friday", "2 cs A, call before delivery - ask for Joe", "5 cs A. Invoice to Joe's Diner", "im a private chef need 2 A", "3 cs A for Friday. Call Mike.", "3 cs A. Call Mike.", "circle k tamuning A 2 cs", "A deliver to Pay-Less Maite", "2 cs A, no substitutes", "2 cs A, no substitutions", "2 cs A, no alternatives"].map((form) => [form, "A", ""]),
    ...["bags", "lids", "straws", "napkins", "labels", "ice", "plastic bags"].flatMap((packing) => [`A and B, no ${packing}`, `2 cs A, 1 cs B, no ${packing} please`, `no ${packing} just A and B`]).map((form) => [form, "AB", ""]),
    ...["no lobsters just A and B", "need drinks for fiesta this weekend: A, B", "need food for the party: A, B"].map((form) => [form, "AB", ""]),
    ...["don't swap A for B", "you sent B instead of A"].map((form) => [form, "", "AB"]),
  ];
  for (const [form, wanted, refused] of FORMS)
    for (const [i, A] of NAMES.entries())
      for (const step of [1, 8, 13]) {
        const B = NAMES[(i + step) % NAMES.length];
        if (!apart(A, B)) continue;
        const food = { A, B };
        const text = form.replace(/\b[AB]\b/g, (letter) => food[letter]);
        const got = hear(text);
        const seen = ids(rows(got));
        for (const letter of wanted) check(got.kind === "foods" && !got.unsure && own.get(food[letter]).some((id) => seen.includes(id)), `${JSON.stringify(text)} loses ${food[letter]}: ${got.kind}`);
        for (const letter of refused) check(!own.get(food[letter]).some((id) => seen.includes(id)), `${JSON.stringify(text)} shows ${food[letter]}`);
        // Nobody's name, no place and nothing about packing is a food we don't have.
        check(!got.unlisted?.some((name) => !/lobster/.test(name)), `${JSON.stringify(text)} says ${got.unlisted} isn't on the list`);
      }
  for (const [text, name] of [["canned corn, no substitutes", "canned corn"], ["tomato paste, no substitutions", "tomato paste"], ["bacon and tomato paste, no alternatives", "tomato paste"]]) {
    const got = hear(text);
    check(got.near.length === 0 && got.unlisted?.includes(name), `${text} still suggests ${ids(got.near)}`);
  }
}

/* 51. This time and last time, "besides", "if not", and what nobody buys. */
{
  const NAMES = "bacon,romaine,celery,bananas,macaroni,popcorn,broccoli,carrots,potatoes,kiwi,watermelon,oranges,pears,cauliflower,corn on the cob,chicken thighs,chicken wings,pullman ham,cornstarch,grapes,rigatoni,orange juice,tomato sauce,peanut butter,raisins".split(",");
  const own = new Map(NAMES.map((name) => [name, ids(rows(hear(name)))]));
  const apart = (a, b) => !own.get(a).some((id) => own.get(b).includes(id)) && !a.split(" ").some((w) => b.split(" ").includes(w));
  const FORMS = [
    ...["last time A, this time B", "last week 2 cs A, this week 3 cs B", "A last time, B this time", "the customers dont like A, send B", "nobody buys A, send B", "got A, wanted B", "do not include A with my B", "2 cs B. no A", "B. skip the A", "2 cs B, A later", "cancel A. keep B"].map((form) => [form, "B", "A"]),
    ...["besides A we also need B", "besides A we need B too", "A if you have it, if not B", "B if no A"].map((form) => [form, "AB", ""]),
    ["besides A what do you have", "", "A"],
    ["not a huge order, 2 cs A", "A", ""],
    ["dont want to run out of A", "A", ""],
  ];
  for (const [form, wanted, refused] of FORMS)
    for (const [i, A] of NAMES.entries())
      for (const step of [2, 9, 14]) {
        const B = NAMES[(i + step) % NAMES.length];
        if (!apart(A, B)) continue;
        const food = { A, B };
        const text = form.replace(/\b[AB]\b/g, (letter) => food[letter]);
        const got = hear(text);
        const seen = ids(rows(got));
        for (const letter of wanted) check(got.kind === "foods" && !got.unsure && own.get(food[letter]).some((id) => seen.includes(id)), `${JSON.stringify(text)} loses ${food[letter]}: ${got.kind}`);
        for (const letter of refused) check(!own.get(food[letter]).some((id) => seen.includes(id)), `${JSON.stringify(text)} shows ${food[letter]}`);
        if (!refused) check(!got.leftOut?.length, `${JSON.stringify(text)} says it left out ${got.leftOut}`);
      }
  for (const text of ["crackers if no nuts", "popcorn if no peanuts", "canned fruit, no cherries"]) check(hear(text).kind === "need", `${text} is answered with rows`);
  check(ids(hear("fruit exclude bananas").matches).join() === ids(hear("fruit except bananas").matches).join() && hear("everything exclude onions").byGroup, "exclude isn't except");
}

/* 52. A list headed "Not this week:" or "Removed:" is never shown, on one line or under it, and a trait refused at the end covers every food. */
{
  const HEADS = ["not this week", "not today", "86 list", "86", "cancelled items", "canceled", "removed", "returns", "out", "banned items", "out of stock"];
  for (const [i, it] of items.entries()) {
    const name = it.names[0];
    const other = items[(i + 31) % items.length];
    const theirs = [...hear(name).matches, ...hear(name).near];
    for (const head of HEADS) for (const text of [`${head}: ${name}`, `${head}: 2 cs ${name}, ${other.names[0]}`, `${head}:\n${name}\n${other.names[0]}`]) check(!drawn(hear(text)).length, `${JSON.stringify(text)} shows ${ids(drawn(hear(text)))}`);
    const want = theirs.some((row) => /carrot/i.test(row.name)) || /carrot|vegetable/.test(name) ? "raisins" : "carrots";
    // "No sugar" may be a diet, so it stays with a person.
    if (theirs.some((row) => hear(want).matches.includes(row)) || /sugar/.test(name)) continue;
    for (const text of [`not this week: ${name}. need ${want}`, `Removed:\n${name}\n\nThis week:\n${want}`]) {
      const seen = drawn(hear(text));
      check(!seen.some((row) => theirs.includes(row)) && hear(want).matches.every((row) => seen.includes(row)), `${JSON.stringify(text)} shows ${ids(seen)}`);
    }
  }
  const FRESH = ["carrots", "broccoli", "celery", "bananas", "tomatoes", "pears", "green cabbage"];
  for (const [i, A] of FRESH.entries()) for (const state of ["frozen", "canned"]) for (const text of ["A, B and C all non W", "A, B, C, everything non W", "A and B both without W", "A, B (no W)", "A, B and C, all not W"]) {
    const said = text.replace("A", A).replace("B", FRESH[(i + 1) % 7]).replace(/C(?=[ ,])/, FRESH[(i + 3) % 7]).replace("W", state);
    const seen = drawn(hear(said));
    check(seen.length > 0 && seen.every((row) => row.state !== state), `${JSON.stringify(said)} shows ${ids(seen)}`);
  }
}

/* 53. One food swapped in for another, all ways round, with amounts and a third food. "Why is there no X" wants it. "No X, just X" by another name lists nothing. */
{
  const NAMES = "bacon,romaine,celery,bananas,macaroni,popcorn,carrots,potatoes,kiwi,pears,cauliflower,green cabbage,chicken thighs,turkey roll,cornstarch,grapes,orange juice,tomato puree,chili with beans,raisins".split(",");
  const own = new Map(NAMES.map((name) => [name, ids(rows(hear(name)))]));
  const apart = (a, b) => !own.get(a).some((id) => own.get(b).includes(id)) && !a.split(" ").some((w) => b.split(" ").includes(w));
  const SWAPS = ["swap B in for the A", "swap in B for A", "sub in B for A", "switch B in for A", "substitute A with B", "sub A with B", "swap A for B", "replace A with B", "not A but B"];
  const FORMS = [
    ...SWAPS.flatMap((form) => [[form, "B", "A"], [`${form} please`, "B", "A"], [`2 cs C, ${form}`, "BC", "A"], [`${form}, 2 cs C`, "BC", "A"]]),
    ...["swap 2 cs B in for the A", "substitute 2 cs A with 2 cs B", "sub 2 cs A with 3 cs B", "substitute B for A", "2 cs A, scratch the A, get B instead", "already have A. looking for B", "A is a no this week, 3 cs B", "returning 2 cs A, need B"].map((form) => [form, "B", "A"]),
    ...["why is there no B", "how come no B", "you have no B?", "you don't have any B?"].map((form) => [form, "B", ""]),
    ...["86 list: A, B", "86 list: lobster, B"].map((form) => [form, "", "AB"]),
    ...["2 cs A, 3 cs B, no fries", "2 cs A and B, skip the fries", "2 cs A, 3 cs B, no milk this week", "need sum A n B 4 da weekend"].map((form) => [form, "AB", ""]),
  ];
  for (const [form, wanted, refused] of FORMS)
    for (const [i, A] of NAMES.entries()) {
      const [B, C] = [NAMES[(i + 3) % NAMES.length], NAMES[(i + 11) % NAMES.length]];
      if (!apart(A, B) || !apart(A, C) || !apart(B, C)) continue;
      const food = { A, B, C };
      const text = form.replace(/\b[ABC]\b/g, (letter) => food[letter]);
      const got = hear(text);
      const seen = ids(rows(got));
      for (const letter of wanted) check(got.kind === "foods" && !got.unsure && own.get(food[letter]).some((id) => seen.includes(id)), `${JSON.stringify(text)} loses ${food[letter]}: ${got.kind}`);
      for (const letter of refused) check(!own.get(food[letter]).some((id) => seen.includes(id)), `${JSON.stringify(text)} shows ${food[letter]}`);
    }
  // Two of our own words for the same rows, unless the second says which kind.
  for (const it of items) for (const a of it.names) for (const b of it.names) {
    if (a === b || a.split(" ").every((w) => b.includes(w.replace(/s$/, "")))) continue;
    const [first, second] = [ids(hear(a).matches), ids(hear(b).matches)];
    if (first.length === 0 || first.join() !== second.join()) continue;
    const got = hear(`no ${a}, just ${b}`);
    check(rows(got).length === 0 && !got.leftOut?.length, `"no ${a}, just ${b}" shows ${ids(rows(got))}`);
  }
}

/* 54. Every name typed a letter at a time: a beginning is a match, and a food that has come up stays until the name is done. A "no" still takes it off at once. */
{
  const seen = (heard) => (heard.kind === "foods" && !heard.unsure ? rows(heard) : []);
  for (const it of items) {
    for (const name of new Set([it.name, ...it.names])) {
      let up = false;
      for (let i = 1; i <= name.length; i++) {
        const step = name.toLowerCase().slice(0, i);
        const now = seen(hearTyping(step));
        check(now.length > 0, `typing ${JSON.stringify(step)} on the way to ${name} shows nothing`);
        check(!up || now.includes(it), `typing ${JSON.stringify(step)} drops ${it.id}`);
        up ||= now.includes(it);
      }
      check(up, `typing ${name} never shows ${it.id}`);
    }
    const name = it.names[0];
    const theirs = hear(name).matches;
    for (const text of [`no ${name}`, `${name}, no ${name}`, `${name} no ${name}`, `without ${name}`, `cancel the ${name}`]) check(!seen(hearTyping(text)).some((row) => theirs.includes(row)), `typing "${text}" still shows ${name}`);
    check(!hear(`${name} no ${name}`).only, `"${name} no ${name}" is answered as if there were another kind`);
  }
}

/* 55. A misspelled no holds back and names the same rows as the right spelling, "only" never brings a close row, and a row that prints two versions is said in full. */
{
  const foods = "broccoli cabbage carrots cauliflower celery cucumbers lettuce peppers potatoes tomatoes apples bananas grapes oranges peaches pineapple turkey bacon chicken sausage bologna salami shrimp mushrooms macaroni cheese".split(" ");
  const key = (heard) => [heard.kind, ...ids(rows(heard)).sort(), "held", ...ids(heard.held ?? []).sort()].join(" ");
  for (const food of foods) {
    const i = Math.ceil(food.length / 2);
    const slips = [food.slice(0, i) + food.slice(i + 1), food.slice(0, i) + food.slice(i - 1), food.slice(0, i) + food[i + 1] + food[i] + food.slice(i + 2)].filter((slip) => slip !== food);
    for (const text of ["vegetables no X", "fruit but no X", "meats no X", "canned goods, no X", "everything except X"]) {
      const right = key(hear(text.replace("X", food)));
      for (const slip of slips) check(key(hear(text.replace("X", slip))) === right, `"${text.replace("X", slip)}" isn't read like "${food}"`);
    }
  }
  for (const it of items) {
    const name = it.names[0];
    const near = hear(`imported ${name}`);
    if (near.kind === "foods" && near.matches.length === 0) check(rows(hear(`imported ${name} only`)).length === 0, `"imported ${name} only" shows a close row`);
  }
  for (const text of ["spam not lite", "luncheon meat no lite", "spam less salt, no lite", "popcorn natural only", "ham no logs", "soup bowls no 8 pack"]) {
    const heard = hear(text);
    check(heard.kind === "need" && !heard.only && / or /.test(heard.either ?? ""), `"${text}" doesn't say the whole record`);
  }
}

/* 56. What a row prints is what a no is about, one food after a no is wanted, a list after it is asked about once, and a reason is no part of the order. */
{
  const says = (text, fact) => new RegExp(`(?<![\\p{L}\\d.])${fact.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\d]|\\.\\d)`, "iu").test(text);
  for (const it of items) {
    const kind = it.names[0];
    const facts = new Set([...(it.pack ?? "").matchAll(/\d+(?:\.\d+)? ?(?:lb|oz|gal|ct)/gi)].map(([fact]) => fact).concat(it.name.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3 && !kind.includes(w.replace(/s$/, "")))));
    for (const fact of facts) {
      const heard = hear(`${kind} no ${fact}`);
      if (heard.kind === "foods" && !heard.unsure) check(!rows(heard).some((row) => says(`${row.name} ${row.pack ?? ""}`, fact)), `"${kind} no ${fact}" shows one`);
    }
  }
  const shows = (text, want) => check(ids(rows(hear(text))).sort().join(" ") === want, `"${text}" shows ${ids(rows(hear(text))).join(" ")}`);
  shows("apples, no pears, oranges", "oranges red-apples");
  shows("apples, no pears, oranges and grapes", "red-apples");
  check(hear("apples, no pears, oranges and grapes").choose?.what === "oranges and grapes", "a list after a no isn't asked about");
  shows(hear("apples, no pears, oranges and grapes").choose.yes, "oranges red-apples red-seedless-grapes");
  shows(hear("apples, no pears, oranges and grapes").choose.no, "red-apples");
  check(hear("apples, no green, red").choose?.what === "red", "a lone color after a no isn't asked about");
  shows("apples, no pears, oranges or grapes", "red-apples");
  for (const why of ["our customers hate it", "we have plenty already", "they go bad too fast", "the kids won’t eat them"]) shows(`apples, no pears, ${why}`, "red-apples");
  shows("lettuce, no iceberg, romaine only", "romaine-lettuce");
  shows("chicken without breading and a case of oranges", "chicken-thighs-frozen chicken-wings-frozen oranges");
  shows("no need bananas, pears lang", "pear-halves pears");
  shows("rice, no hoagie rolls", "brown-rice-enriched");
  // "Regular X" after a no is the plain X on the list, and it never comes back as a close match, not even before the pause.
  for (const how of ["regular", "normal", "plain"]) {
    shows(`sweet potato not ${how} potato`, "");
    shows(`sweet corn not ${how} corn`, "mini-corn-on-the-cob");
    shows(`red onion not ${how} onion`, "");
    shows(`red cabbage not ${how} cabbage`, "red-cabbage");
  }
  check(rows(hearTyping("sweet potato not regular potato")).length === 0, "the potatoes show before the pause");
  // No record says the patties, the links or the corned beef are whole cuts.
  for (const text of ["beef not ground", "beef, no ground beef", "beef no ground cuts", "beef, nothing ground"]) shows(text, "beef-stew-meat-2-inch-cubes beef-top-round");
  shows("beef patties, no ground beef", "beef-patties");
  check(["beef-stew-meat-2-inch-cubes", "beef-top-round"].every((id) => ids(rows(hear("everything except ground beef"))).includes(id)), "no ground beef takes the whole cuts off");
  check(rows(hear("all fruit no citrus")).length === 0, `"no citrus" shows the oranges`);
  for (const text of ["constructor", "__proto__", "no constructor", "tostring, rice"]) check(Boolean(hear(text).kind), `"${text}" stops the search`);
  // Every key on the way to a misspelled no: a row can be tapped between two of them.
  for (const [text, out] of [["meats, no porck", /pork|ham|bacon|portug/], ["peppers, only yelow", /(?:red|green)-bell/], ["fruits, no bananna", /banana/]]) check(!hearTyping(text).matches.concat(hearTyping(text).near).some((it) => out.test(it.id)), `"${text}" shows one before the pause`);
}

/* 57. Every sentence a two-part no builds: a record is only quoted the way a row prints it, and any other word is a real one, off a row or as the buyer typed it. */
{
  const wordsIn = (text) => text.toLowerCase().replace(/[’']/g, "'").match(/\p{L}[\p{L}'-]*/gu) ?? [];
  const ours = new Set(wordsIn(`the records list say don't what's in it and or ask pacific produce about other versions to confirm the version the brand not on this list it them you also asked for either way that we left out off be safe rest couldn't match whole request can still can't tell from here these come closest one's is one doesn't show where a food comes so do want no ${SEAFOOD_LINE}`));
  const onRows = new Set(items.flatMap((it) => wordsIn(`${it.name} ${it.says ?? ""} ${it.pack ?? ""} ${it.state ?? ""}`)));
  const bare = (text) => text.toLowerCase().replace(/[^a-z0-9%./]+/g, " ").trim();
  const records = new Set(items.flatMap((it) => {
    const parts = [it.name, it.says, it.pack].filter(Boolean);
    return [[it.name, it.pack], parts, [it.name, it.says, it.state, it.pack], [it.name, it.state, it.pack], [it.name]].flatMap((row) => [bare(row.filter(Boolean).join(" ")), bare(row.filter(Boolean).join(" ").replace("Luncheon meat", "Spam"))]);
  }).map((text) => text.replace(/\.$/, "")));
  const KINDS = "white,jasmine,green,red,fresh,frozen,canned,raw,precooked,smoked,sliced,whole,low salt,less salt,25% less salt,reduced sodium,low fat,lowfat,fat free,96% fat-free,no added sugar,in water,in oil,light syrup,in juice,lite,natural,extra lean,ready to eat,value pack,organic,large,mini,boneless".split(",");
  const SHAPES = ["X no A or B", "X, not A or B", "X no A and no B", "X, no A, no B"];
  const OTHERS = ["A X", "X, A only", "X, 2 cs A lobster", "X, no A lobster", "everything except A X", "A X but no B", "lobster not A or B, X"];
  let at = 0;
  for (const it of items) for (const food of [it.names[0], /luncheon/.test(it.id) ? "spam" : it.names.at(-1)]) for (let i = 0; i < 3; i += 1) {
    const [a, b] = [KINDS[at % KINDS.length], KINDS[(at * 7 + 5) % KINDS.length]];
    const text = (i < 2 ? SHAPES[at % SHAPES.length] : OTHERS[at % OTHERS.length]).replace("X", food).replace("A", a).replace("B", b);
    at += 1;
    if (a === b) continue;
    const heard = hear(text);
    const said = [...(heard.kind === "foods" ? [] : [missed(heard)]), ...alsoAsked(heard)];
    for (const line of said) {
      if (/^The records (?:say|list) “/.test(line)) for (const [, quoted] of line.matchAll(/“([^”]+)”/g)) check(records.has(bare(quoted).replace(/\.$/, "")), `"${text}" quotes a record nobody has: ${line}`);
      const theirs = new Set(wordsIn(text));
      const odd = wordsIn(line).filter((word) => !ours.has(word) && !onRows.has(word) && !theirs.has(word));
      check(odd.length === 0, `"${text}" is answered with ${odd.join(", ")}: ${line}`);
    }
  }
  for (const text of ["spam no lite or low fat", "spam not low sodium", "spam no 25% less salt or lite", "luncheon meat no low salt or low fat"]) check(/ lite or 25% less salt, 24 per case\.”/.test(missed(hear(text))), `"${text}" says ${missed(hear(text))}`);
  check(missed(hear("US fish sticks")) === "Ask Pacific Produce to confirm the origin.", "US fish sticks isn't one to confirm");
}

for (const text of failed.slice(0, 80)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
