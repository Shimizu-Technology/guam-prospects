/**
 * Checks the bread search and every message it can lead to. `node src/sites/idi/check-searches.mjs`
 * 1. Every search in searches.txt gives the rows and the pointer written beside it.
 * 2. Every name, brand, size and pack printed on the page, however it's spaced, brings up its own row first.
 * 3. No typed word gets lost: each one is in the finished message or its item row.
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
const { find, askBread, askSheet, askAnything, BREADS, SHEETS, sheetById } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);
const failures = { "expected results": [], "printed text": [], "lost words": [], "needs": [] };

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
  return [abbreviate(f.matches), abbreviate(f.closest), f.need ? "can’t tell" : [f.sheet && `${f.sheet} sheet`, f.help && `show ${f.help}`].filter(Boolean).join(", ")].join(" | ").trimEnd();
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

/* 3. The lost-words test. This keeps its own idea of a word, so a mistake in the search can't hide here. */
const FILLER = new Set("a an the do does you have got carry sell any some please i we need of".split(" "));
const flat = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’‘]/g, "").replace(/[“”″]/g, '"').replace(/×/g, "x");
const bits = (t) => flat(t).split(/[^a-z0-9.]+/).map((w) => w.replace(/^\.+|\.+$/g, "")).filter(Boolean);
/** Another spelling, or the name the row goes by. Each pair is one a person would accept as the same thing. */
const SAME = [["burger", "hamburger"], ["wonderbread", "wonder"], ["doughnut", "donut"], ["bunz", "bun"], ["choc", "chocolate"], ["choco", "chocolate"], ["tasty", "tastykake"], ["cake", "tastykake"], ["natures", "natures own"], ["ny", "new york"], ["inch", '"'], ["in", '"'], ["slice", "cut"], ["pcs", "ea"], ["pcs", "ct"], ["each", "ea"], ["ea", "ct"], ["count", "ct"], ["ct", "count"], ["ct", "ea"], ["piece", "ea"], ["pack", "ea"], ["pack", "case"], ["pack", "pkg"], ["per", "/"], ["ounce", "oz"], ["to", "/"], ["dozen", "a dozen"], ["rolls", "buns"], ["and", "&"], ["case", "/ case"], ["snack", "tastykake"], ["snack", "svenhards"], ["chef", "le chef"], ["bun", "cinnamon roll"], ["20", "2 / 10 lb"]];
const GROUP = { bread: "Bread and buns", pastry: "Pastries", pastries: "Pastries", dessert: "Desserts", desserts: "Desserts", snack: "Snack packs", snacks: "Snack packs", pack: "Snack packs", packs: "Snack packs", cake: "Desserts", croissant: "Croissants", loaf: "Bread and buns" };
const near = (a, b) => {
  if (a.length < 4 || a[0] !== b[0]) return false;
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) for (let j = 1, corner = row[0], up = (row[0] = i); j <= b.length; j += 1) [corner, up] = [row[j], (row[j] = Math.min(row[j] + 1, up + 1, corner + (a[i - 1] === b[j - 1] ? 0 : 1)))];
  return row[b.length] <= 2;
};
let messages = 0;
let respelled = 0;
const lost = (typed, ask, bread) => {
  messages += 1;
  const text = [...ask.about.map(([k, v]) => `${k}: ${v}`), ask.question].join("\n");
  if (/do you carry|looking for “|saw this one|undefined|today/i.test(text.replace(typed.trim(), ""))) return ["a line nobody typed"];
  // Their text is theirs alone: every character as typed, and not one more.
  if (ask.own) return ask.question === typed.trim() ? [] : ["their own wording"];
  const have = bits(text);
  const all = flat(text);
  return bits(typed).filter((w) => {
    if (FILLER.has(w)) return false;
    const one = w.replace(/s$/, "");
    if (have.some((h) => h === w || h.replace(/s$/, "") === one)) return false;
    if (/^[\d.]+(?:oz|lb|ea|ct|mm|in|x.*|pkg|cut|case|box|trays?|count|each|pcs|boxes|ounce|pk)?$/.test(w) && all.replace(/\s/g, "").replace(/"/g, "").includes(w.replace(/(?:in|ea|ct|each|pcs|count|ounce)$/, ""))) return false;
    respelled += 1;
    if (SAME.some(([a, b]) => (a === w || a === one) && all.includes(b))) return false;
    if (bread && (GROUP[w] ?? GROUP[one]) === bread.group) return false;
    if (have.some((h) => near(w, h) || near(one, h) || (w.length > 1 && h.startsWith(w)))) return false;
    return !all.replace(/[^a-z0-9]/g, "").includes(one);
  });
};
const follow = (typed) => {
  const f = find(typed);
  const rows = [...f.matches, ...f.closest];
  const asks = [...rows.map((b) => [askBread(b, typed), b]), ...(f.sheet ? [[askSheet(sheetById(f.sheet), typed)]] : []), [askAnything(typed)]];
  for (const [ask, bread] of asks) {
    const gone = lost(typed, ask, bread);
    if (gone.length > 0) failures["lost words"].push(`“${typed}” to ${bread?.name ?? ask.title} lost ${gone.join(", ")}: ${ask.question.replace("\n", " / ")}`);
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
console.log(`${messages} messages from ${joined + searches.length} searches, ${count("lost words")} lost a word (${respelled} words matched by another spelling).`);
console.log(`${BREADS.length * 24} searches with a diet or allergy word, ${count("needs")} offered a row.`);
if (Object.values(failures).some((l) => l.length > 0)) process.exitCode = 1;
