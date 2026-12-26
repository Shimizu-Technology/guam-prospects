/**
 * Checks the bread search and every message it can lead to. `node src/sites/idi/check-searches.mjs`
 * 1. Every search in searches.txt gives the rows and the pointer written beside it.
 * 2. Every name, brand, size and pack printed on the page, however it's spaced, brings up its own row first.
 * 3. The question is exactly what they typed, with no exceptions, and the rows beside it say only what was picked.
 * `--write` rewrites the expected results from the current ones; read the diff before keeping it.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const { outputFiles } = await build({
  stdin: { contents: 'export * from "./find"; export * from "./asks"; export { BREADS, SHEETS, sheetById } from "./data";', resolveDir: here, loader: "ts" },
  bundle: true,
  format: "esm",
  write: false,
});
const { find, askBread, askSheet, askAnything, headline, BREADS, SHEETS, sheetById } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);
const failures = { "expected results": [], "printed text": [], "not their words": [], "needs": [] };

/* 1. The written searches */
const file = join(here, "searches.txt");
const lines = readFileSync(file, "utf8").split("\n");
const lists = Object.fromEntries(lines.filter((l) => l.startsWith("* ")).map((l) => l.slice(2).split("=").map((s) => s.trim())));
const abbreviate = (rows) => {
  const text = rows.map((b) => b.name).join("; ");
  if (rows.length > 8) return `${rows.slice(0, 2).map((b) => b.name).join("; ")} … ${rows.length}`;
  return Object.entries(lists).reduce((t, [name, list]) => (t === list ? `*${name}` : t), text);
};
const result = (typed) => {
  const f = find(typed);
  return [abbreviate(f.matches), abbreviate(f.closest), f.need ? "can’t tell" : [f.sheet && `${f.sheet} sheet`, f.help && `show ${f.help}`, f.other && `ask Sales about ${f.other}`].filter(Boolean).join(", ")].join(" | ").trimEnd();
};
const searches = lines.filter((l) => l.trim() && !/^[#*]/.test(l)).map((l) => l.split(" | ")[0].trim());
if (process.argv.includes("--write")) writeFileSync(file, lines.map((l) => (l.trim() && !/^[#*]/.test(l) ? `${l.split(" | ")[0].trim()} | ${result(l.split(" | ")[0].trim())}` : l)).join("\n"));
else
  for (const l of lines)
    if (l.trim() && !/^[#*]/.test(l)) {
      const [typed, ...want] = l.split(" | ");
      if (result(typed.trim()).trim() !== want.join(" | ").trim()) failures["expected results"].push(`${typed.trim()}\n      wanted ${want.join(" | ")}\n      got    ${result(typed.trim())}`);
    }

/* 2. Everything printed on a row finds that row */
let printed = 0;
const order = (typed) => {
  const f = find(typed);
  return [...f.matches, ...f.closest];
};
const first = (typed, right, why) => {
  printed += 1;
  const got = order(typed);
  const own = BREADS.filter(right);
  const top = got.slice(0, own.length);
  if (!own.every((b) => top.includes(b))) failures["printed text"].push(`${why}: “${typed}” starts with ${got.slice(0, 2).map((b) => b.name).join("; ") || "nothing"}`);
};
/** The same size as other people type it. */
const spellings = (text) =>
  new Set([text, text.replace(/\s*\/\s*/g, "/"), text.replace(/\s*\/\s*/g, " per "), text.replace(/\s+/g, ""), text.replace(/"/g, ""), text.replace(/"/g, " in"), text.replace(/"/g, "”"), text.replace(/ x /g, "x").replace(/"/g, ""), text.replace(/ x /g, " × "), text.replace(/ x /g, " X ").toUpperCase(), text.replace(/\bea\b/g, "each"), text.replace(/\bea\b/g, "pcs"), text.replace(/\boz\b/g, "ounce")]);
for (const b of BREADS) {
  const full = [b.name, b.brand, b.size, b.pack].filter(Boolean).join(" ");
  const straight = b.brand.replace("’", "'");
  for (const typed of [b.name, b.name.toUpperCase(), `${b.brand} ${b.name}`, `${b.name} ${straight}`, `do you have ${b.name}?`, `need 3 cases of ${b.name}`, `how much is the ${b.name}`, `${b.name} by Friday`, full]) first(typed, (x) => x === b, "name");
  for (const typed of [b.brand, straight, straight.replace("'", ""), straight.replace(/\s/g, "")]) first(typed, (x) => x.brand === b.brand, "brand");
  for (const field of ["size", "pack"]) {
    if (!b[field]) continue;
    for (const typed of spellings(b[field])) {
      // "15x23" alone is printed on two rows; the one with 4mm as well belongs behind it only if it doesn't say 15 x 23 itself.
      first(typed, (x) => x[field] === b[field], field);
      first(`${b.name} ${typed}`, (x) => x === b, `name and ${field}`);
      first(`${typed} ${b.name}`, (x) => x === b, `${field} and name`);
    }
  }
}

/* 3. The question is what they typed, to the letter. Nothing typed gets the plain one. */
let messages = 0;
const follow = (typed) => {
  const f = find(typed);
  const rows = [...f.matches, ...f.closest];
  const head = headline(f);
  if (/match(?:es)?\b(?! that wording)|closest(?!\. Your question goes as you typed it\.)/i.test(head)) failures["not their words"].push(`“${typed}” is headed “${head}”`);
  const all = [
    ...f.matches.map((b) => [askBread(b, typed, !f.all), ["Item|Closest item listed", "Brand", "Pack"], [b.name, b.brand, b.pack]]),
    ...f.closest.map((b) => [askBread(b, typed, true), ["Closest item listed", "Brand", "Pack"], [b.name, b.brand, b.pack]]),
    ...(f.sheet ? [sheetById(f.sheet)] : []).map((s) => [askSheet(s, typed), ["Price sheet", "Last changed"], [s.name, s.changed]]),
    [askAnything(typed), [], []],
  ];
  for (const [ask, labels, values] of all) {
    messages += 1;
    const wrong = (why) => failures["not their words"].push(`“${typed}” to ${ask.title}: ${why}`);
    // Every row beside it is printed on the item that was picked.
    if (ask.about.length !== labels.length || !ask.about.every(([k, v], i) => labels[i].split("|").includes(k) && v.startsWith(values[i]))) wrong(`rows ${JSON.stringify(ask.about)}`);
    if (ask.question !== typed.trim() || ask.typed !== typed) wrong(`says “${ask.question}”`);
  }
  return rows;
};
const AFTER = ["for 300 people", "without shells", "every week", "by Friday", "and rice", "contain peanuts", "to Saipan", "no price", "not frozen", "halal", "by 12/31", "in bulk", "for Jan 15", "x 24", "with sesame", "at 6 am", "cheaper than last month"];
const BEFORE = ["2 cases of", "a dozen", "half a case of", "whole wheat", "can you deliver", "how much is", "small", "6 oz", "24", "no", "frozen", "do you guys have", "2 cases and 3 boxes of", "hafa adai do you have", "fresh"];
let joined = 0;
for (const b of BREADS) {
  for (const typed of [...AFTER.map((a) => `${b.name} ${a}`), ...BEFORE.map((a) => `${a} ${b.name}`), `${b.name} and ${BREADS[(BREADS.indexOf(b) + 11) % BREADS.length].name}`, `3 cases of ${b.name}, 5 cases of ${BREADS[(BREADS.indexOf(b) + 20) % BREADS.length].name}`]) {
    joined += 1;
    follow(typed);
  }
}
searches.forEach(follow);
for (const b of BREADS) for (const typed of [b.name, `${b.brand} ${b.name}`, b.name.toUpperCase(), b.brand]) follow(typed);
// An order longer than any box shows, with what matters most at the end.
const order1200 = `${BREADS.map((b, i) => `${(i % 9) + 1} cases of ${b.name}`).join(", ")}, `.repeat(2).slice(0, 1150) + ", all by Friday 6 am. No substitutions and no peanuts.";
follow(order1200);
if (!find(order1200).need) failures.needs.push("the long order that ends in “no peanuts”");
for (const b of BREADS) if (askBread(b).question !== "What does this cost, and is it available now?" || askBread(b).typed) failures["not their words"].push(`${b.name}, tapped with nothing typed`);
for (const s of SHEETS) for (const t of [`${s.name} price sheet`, `${s.name} sheet for Rota`, `when did the ${s.inline} sheet change`]) if (find(t).sheet !== s.id) failures["expected results"].push(`${t} doesn’t go to ${s.name}`);
  else follow(t);

/* 4. A diet, allergy or religious word never has a row offered beside it. */
for (const need of ["gluten free", "vegan", "halal", "kosher", "nut free", "sugar free", "dairy free", "no nuts", "contains peanuts", "egg allergy", "low sodium", "without milk"])
  for (const b of BREADS)
    for (const typed of [`${need} ${b.name}`, `${b.name} ${need}`]) {
      const f = find(typed);
      if (!f.need || f.matches.length + f.closest.length > 0) failures.needs.push(typed);
    }

for (const [what, list] of Object.entries(failures)) for (const f of list.slice(0, 40)) console.log(`✗ ${what}: ${f}`);
const count = (k) => failures[k].length;
console.log(`${searches.length} written searches, ${count("expected results")} wrong.`);
console.log(`${printed} searches made from what’s printed on ${BREADS.length} rows, ${count("printed text")} without their own row first.`);
console.log(`${messages} messages from ${joined + searches.length} searches, ${count("not their words")} not exactly what was typed.`);
console.log(`${BREADS.length * 24} searches with a diet or allergy word, ${count("needs")} offered a row.`);
if (Object.values(failures).some((l) => l.length > 0)) process.exitCode = 1;
