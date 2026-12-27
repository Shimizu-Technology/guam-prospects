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

/* 17. Every food typed is in a row or in the list of what wasn't found: every search and order in these files, split by the kit. */
const FOODS = new Set("eggs egg milk toast coffee bread butter cheese garlic ginger onion onions flour tofu shrimp salmon crab ketchup mustard spam yogurt cream salt water tea soda juice napkins ube kangkong spinach kale parmesan sugar vienna grapes bacon romaine celery bananas oranges carrots potatoes tomatoes raisins popcorn macaroni oatmeal".split(" "));
for (const file of ["./hear.cases.txt", "./orders.cases.txt"]) {
  for (const line of read(file)) {
    const query = line.slice(0, line.lastIndexOf(" = ")).replaceAll("\\n", "\n").replaceAll("\\t", "\t");
    const got = hear(query);
    if (got.kind !== "foods" || got.refused || got.matches.length === 0) continue;
    const seen = `${rows(got).map((it) => `${rowText(it)} ${it.names.join(" ")} ${(it.kinds ?? []).join(" ")} ${(it.near ?? []).join(" ")}`).join(" ")} ${(got.unlisted ?? []).join(" ")}`.toLowerCase();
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

for (const text of failed.slice(0, 600)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
