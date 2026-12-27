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

for (const text of failed.slice(0, 600)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
