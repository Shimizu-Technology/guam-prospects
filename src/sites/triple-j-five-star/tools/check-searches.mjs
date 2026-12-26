#!/usr/bin/env node
/**
 * Four tests of the search and the messages it writes.
 *
 *   node src/sites/triple-j-five-star/tools/check-searches.mjs
 *
 * 1. Every name printed on the site finds its own row first.
 * 2. Every search in find.cases.txt shows what it should and says what it should.
 * 3. Lost words: every name, joined to dates, places, amounts and needs, keeps every word it was typed with.
 * 4. A cut or brand row never holds anything but the cut or brand.
 */
import fs from "node:fs";
import path from "node:path";
import { load } from "./load.mjs";
import { LINE, says, shows } from "./shows.mjs";

const { answer, CUTS, BRANDS, done } = await load();
let failed = 0;
const fail = (test, query, wanted, got) => {
  failed += 1;
  if (failed <= 60) console.log(`✗ ${test}: ${JSON.stringify(query)}\n    wanted ${wanted}\n    got    ${JSON.stringify(got)}`);
};
const count = {};
const ran = (test) => (count[test] = (count[test] ?? 0) + 1);

/* ---------------------------------------------------------------- 1. the catalog */
const PRINTED = [...CUTS.flatMap((c) => [[c.name, c.id], ...c.dishes.map((d) => [d.name, c.id])]), ...BRANDS.flatMap((b) => [[b.name, b.id], [b.short, b.id]])];
for (const [name, id] of PRINTED) {
  for (const typed of [name, name.toLowerCase(), name.toUpperCase(), name.replace(/[’®,]/g, ""), name.replace(/-/g, " "), `do you have ${name}?`, `2 cases of ${name}`]) {
    ran("catalog");
    const a = answer(typed);
    if (a.rows[0]?.id !== id) fail("catalog", typed, `${id} first`, shows(a));
  }
}

/* ---------------------------------------------------------------- 3 and 4. every word, everywhere a message is written */
/**
 * The words a message may leave out. Written here on its own, from the rule and not from words.ts,
 * so a word that slips onto the site's list still fails.
 */
const MAY_GO = new Set("do you have the a an of please pls thank thanks need i we want would like id im am are looking for can could may get got any some guys u hi hello carry sell stock buy order".split(" "));
const plain = (text) => text.normalize("NFD").replace(/\p{M}|[’‘'®]/gu, "").toLowerCase();
const wordsOf = (text) => plain(text).split(/[^\p{L}\d%/.#$]+/u).map((w) => w.replace(/^[./]+|[./]+$/g, "")).filter(Boolean);
const near = (a, b) => {
  // A misspelling the message puts right still counts, but never for a number.
  if (a === b) return true;
  if (/\d/.test(a + b) || a.length < 4 || Math.abs(a.length - b.length) > 2) return false;
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) row = row.reduce((next, _, j) => [...next, j === 0 ? i : Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))], []);
  return row[b.length] <= 2;
};
const ROWS = new Map([...CUTS.map((c) => [c.id, `${c.name}, Certified Angus Beef®`]), ...BRANDS.map((b) => [b.id, b.name])]);

function keepsWords(test, query) {
  const a = answer(query);
  ran(test);
  if (a.own.about !== null || ![query, query + LINE].includes(a.own.text)) fail(test, query, "their text exactly, in their own words", a.own);
  for (const row of a.rows) {
    if (row.about !== ROWS.get(row.id)) fail(test, query, `the row to say only ${ROWS.get(row.id)}`, row.about);
    if (row.text.startsWith(query)) continue;
    // Run together, so "tbone" is in "T-bone" and "rib eye" is in "ribeye".
    const there = wordsOf(`${row.text} ${row.about}`);
    const all = there.join("");
    for (const typed of wordsOf(query)) {
      const word = typed === "cab" ? "certifiedangusbeef" : typed;
      if (!MAY_GO.has(word) && !(/\d/.test(word) ? there.includes(word) : all.includes(word) || there.some((w) => near(word, w)))) fail(test, query, `"${word}" in the message or its row`, row.text);
    }
  }
  return a;
}

const MONTHS = "January February March April May June July August September October November December Jan Feb Mar Apr Jun Jul Aug Sep Sept Oct Nov Dec".split(" ");
const DATES = [
  ...MONTHS.flatMap((m, i) => [`${m} ${(i % 28) + 1}`, `${(i % 28) + 1} ${m}`, `${m.toLowerCase()} 31`, `by ${m} ${(i % 28) + 1}th`, `the 5th of ${m}`, `in ${m}`]),
  ..."12/31|12/31/26|1/15|1-15-27|2027-01-15|by the 5th|on the 1st|by Friday|next Tuesday|tomorrow|for Christmas|this weekend|5 days from now|in 2 weeks".split("|"),
];
const LEFT = "for 300 people|without shells|every week|and rice|contain peanuts|no salt|not frozen|per pound|how much|what price|halal|gluten free|for hotel in Tumon|to Saipan|in Guam|for Saipan|delivered|to the public|on sale|Friday and Saturday|USDA choice|prime or select|lip on|10 lb average|16 oz|6/#10|80/20|2%|4x10 lb|454g|12 pack|half price|$5|ba kayo|para sa fiesta|nu i gipot|for my restaurant|about 5 cases a week|5 cases and 3 cases rice|smoked|grass fed|wagyu|for tacos|with garlic|cut 1 inch thick|xyzzy".split("|");
/** Joined, these are still the name of one thing. */
const ONE_THING = /^(?:2% (?:milk|gatas)|(?:milk|gatas) 2%|smoked sausage|sausage smoked|2% California Sunshine Milk|California Sunshine Milk 2%)$/i;
const FOODS = "chicken wings|french fries|milk|ice cream|cheese|bacon|spam|pork|water|tocino|sausage|hot dogs|manok|gatas|baboy|baka|katne|kaldereta|kelaguen|oxtail|shrimp|filet mignon|NY strip|prime rib|burgers|tyson chicken wings|kraft cheese|two-bone tomahawk|boneless short ribs|corned beef".split("|");
const NAMES = [...new Set([...PRINTED.map(([name]) => name), ...FOODS])];

for (const name of NAMES) {
  for (const extra of [...DATES, ...LEFT]) {
    for (const query of [`${name} ${extra}`, `${extra} ${name}`]) {
      const a = keepsWords("lost words", query);
      // Something was left over, so nobody rewrites it. "Smoked brisket" and the like are names of their own.
      if (ONE_THING.test(query)) continue;
      for (const { text } of a.rows) if (text !== query && text !== query + LINE) fail("left over", query, "their text exactly", text);
    }
  }
  for (const much of ["2 cases of", "40 lbs", "3 boxes", "10 lbs of", "half a case of", "need 5 cases of", "can i get 6 bags of"]) keepsWords("amounts", `${much} ${name}`);
  keepsWords("amounts", `${name}, 3 cases`);
}
/* A food to leave out, an allergy or a diet: no list at all, and the need stays in the message. */
for (const name of NAMES) {
  for (const need of ["halal", "no shellfish", "pork free", "gluten free", "walang baboy", "alergic to eggs", "without nuts", "vegan"]) {
    for (const query of [`${need} ${name}`, `${name} ${need}`, `do you have ${name}, ${need}?`]) {
      const a = keepsWords("needs", query);
      if (a.rows.length > 0 || !a.unsure) fail("needs", query, "nothing listed, and the line that says we can't tell", shows(a));
    }
  }
}
for (const [a, b] of NAMES.slice(0, 40).map((n, i) => [n, NAMES[(i * 7 + 3) % NAMES.length]])) {
  for (const query of [`5 cases ${a} and 3 cases ${b}`, `${a}, ${b}`, `${a} and ${b}`, `${a}/${b}`, `${a} 2 cases ${b}`]) {
    const found = keepsWords("two things", query);
    for (const { text } of found.rows) if (text !== query && text !== query + LINE) fail("two things", query, "their text exactly", text);
  }
}

/* ---------------------------------------------------------------- 2. the written cases */
const file = path.resolve(import.meta.dirname, "../find.cases.txt");
for (const line of fs.readFileSync(file, "utf8").split("\n")) {
  if (!line || line.startsWith("#")) continue;
  const [query, wanted, message] = line.split(" | ");
  const a = keepsWords("cases", query);
  if (shows(a) !== wanted) fail("cases", query, wanted, shows(a));
  if (says(query, a.text) !== message) fail("cases", query, message, a.text);
  for (const { text } of a.rows) {
    // An empty slot, or an island pulled into a question they didn't write.
    if (text.startsWith(query)) continue;
    if (/undefined|null|\s[,?.]|\s\s|Guam|Saipan|(?<!bone.)\b(?:for|in|to|from|by)[?.,]/.test(text)) fail("cases", query, "a clean sentence", text);
  }
}

console.log(`${Object.entries(count).map(([k, n]) => `${n} ${k}`).join(", ")}. ${failed} ${failed === 1 ? "problem" : "problems"}.`);
await done();
process.exit(failed > 0 ? 1 : 0);
