/**
 * Checks what the drink search finds, and that the message is always what was typed.
 *
 *   node src/sites/pepsi-guam/search.check.mjs                  every check below and every case in search.cases.txt
 *   node src/sites/pepsi-guam/search.check.mjs "pepsi 3 gal"    print the answer to one search
 *
 * search.words.txt is common words that must find nothing. search.cases.txt has one search per line: what was typed | the rows.
 * In the rows "=" means every word was understood, "~" means these come closest and "//" comes before what is
 * only close.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const load = async (contents) => {
  const { outputFiles } = await build({ stdin: { contents, resolveDir: here, loader: "ts" }, bundle: true, write: false, format: "esm", logLevel: "error" });
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);
};
const { lookUp, PRODUCTS } = await load('export { lookUp } from "./lookup"; export { PRODUCTS } from "./data";');


const rows = (f) => {
  if (!f.searched) return "the list";
  const ids = (hits) => (hits.length > 12 ? `${hits.length} rows` : hits.map((h) => h.item.id).join(" "));
  const all = f.hits.length > 0 ? `${f.exact ? "=" : "~"} ${ids(f.hits)}` : (f.card ?? "nothing");
  return all + (f.beside.length > 0 ? ` // ${ids(f.beside)}` : "") + (f.unsure ? " ?" : "");
};
const answer = (typed) => `${typed} | ${rows(lookUp(typed))}`;

const given = process.argv.slice(2);
if (given.length > 0) {
  for (const typed of given) console.log(answer(typed));
  process.exit();
}

const wrong = [];
let ran = 0;
const fail = (typed, why) => wrong.push(`${typed}\n    ${why}`);

/* ---------- The message ---------- */

const NEED = /\b(?:halal|kosher|vegan|gluten|dairy|peanuts?|nuts?|allerg\w+|aspartame|keto|organic|sodium)\b/i;
const LEAVE_OUT = /\b(?:halal|kosher|vegan|gluten|allerg\w+|(?:dairy|nut|peanut|soy|dye|aspartame)[ -]free|(?:no|without) (?:dye|aspartame|nuts|dairy))\b/i;
const SUGAR_FREE = /\b(?:diet|zero|sugar[ -]?free|sugarless|no sugar)\b/i;
/** Two drinks in one search, so only one of them need be sugar-free. */
const TWO = /,|\/| and | n |\b(pepper|lime) .*\1\b/i;

/** True of every answer, whatever was typed. */
function check(typed) {
  ran += 1;
  const f = lookUp(typed);
  const requests = [...f.hits, ...f.beside].map((h) => ({ ...h.ask, item: h.item })).concat(f.ask ?? []);
  if (f.searched && requests.length === 0) fail(typed, "a dead end: no row and nothing to ask");
  if (f.ask && f.ask.about.length > 0) fail(typed, `Ask us isn't just their words: ${JSON.stringify(f.ask)}`);
  for (const { about, question, suggest, item } of requests) {
    // The rows are the item that was tapped, as the list prints it. Nothing is worked out from the words.
    if (item) {
      const printed = [item.name, item.detail];
      if (about[0]?.[0] !== "Product" || about[0][1] !== item.name || about.some(([, value]) => !printed.includes(value))) fail(typed, `rows that aren't the item's own: ${JSON.stringify(about)}`);
    }
    if (question !== typed.trim()) fail(typed, `the box opens with something they didn't type: ${question}`);
    if (item ? suggest !== item.question : !/^[A-Z].+\?$/.test(suggest ?? "")) fail(typed, `the question we offer isn't a standard one: ${suggest}`);
  }
  if (SUGAR_FREE.test(typed) && !TWO.test(typed) && !/\b(?:not|instead of) /.test(typed)) for (const h of [...f.hits, ...f.beside]) if (!h.item.sugarFree && !/diet|zero/i.test(h.item.name)) fail(typed, `offers ${h.item.name}, which has sugar`);
  if (LEAVE_OUT.test(typed) && (f.hits.length > 0 || f.beside.length > 0)) fail(typed, "offers a row to someone with an allergy or a diet");
  if (NEED.test(typed) && f.exact) fail(typed, "says it understood a need we can't speak to");
  return f;
}

/* ---------- Every row by what is printed on it ---------- */

const named = (p) => p.name.replace(/ for (?:the fountain|fountain systems)$/, "");
const packs = (p) => (p.pack ? [p.pack.form === "syrup" ? `${p.pack.size}-gallon bag-in-box` : `${p.pack.size} oz ${p.pack.form}s`, ...(p.pack.form === "syrup" ? [`${p.pack.size} gallon bib`, `${p.pack.size}gal bag in box`] : [`${p.pack.size}oz ${p.pack.form}`, `${p.pack.form}s`])] : []);
for (const p of PRODUCTS) {
  const own = (typed, what) => {
    const f = check(typed);
    if (!f.exact || !f.hits.some((h) => h.item.id === p.id)) fail(typed, `${what} doesn't find ${p.id}: ${rows(f)}`);
    else if (f.hits[0].item.name !== p.name) fail(typed, `${what} puts ${f.hits[0].item.id} before ${p.id}`);
  };
  const gatorade2025 = p.id === "gatorade-2025";
  // Two older rows share a name with one on the page, so it takes the pack as well.
  if (!["7up-20oz", "brisk-tea-bib"].includes(p.id)) {
    own(p.name, "its name");
    own(`do you have ${p.name}?`, "asking for it");
  }
  const printed = p.detail.replace(/^Ask .*|^Launched.*/, "");
  if (!gatorade2025 && p.id !== "gatorade") own(`${p.name} ${printed}`, "its whole row");
  for (const pack of packs(p)) {
    own(`${named(p)} ${pack}`, "name and pack");
    own(`${pack} ${named(p)}`, "pack and name");
    own(`${pack} of ${named(p)}`, "pack of name");
  }
  if (p.pack && !p.searchOnly) {
    const f = check(p.detail);
    if (!f.exact || !f.hits.some((h) => h.item.id === p.id)) fail(p.detail, `its printed pack doesn't find ${p.id}: ${rows(f)}`);
  }
}
/** The flavors on the page, whichever way round they're typed. */
for (const flavor of PRODUCTS.filter((p) => /^gatorade(-2025)?$/.test(p.id)).flatMap((p) => p.detail.split(/, plus |, | and /))) {
  for (const typed of [flavor, `gatorade ${flavor}`, `${flavor} gatorade`, `${flavor.toLowerCase()} gatorade`, `do you have ${flavor} gatorade`]) {
    const f = check(typed);
    if (!f.exact || !f.hits.some((h) => h.item.name === `Gatorade ${flavor}`)) fail(typed, `doesn't find Gatorade ${flavor}: ${rows(f)}`);
    if (/gatorade/i.test(typed) && f.hits[0]?.item.name !== `Gatorade ${flavor}`) fail(typed, `puts ${f.hits[0]?.item.id} first`);
  }
}

/* ---------- Every row with something left over ---------- */

const LEFT = [
  "for 300 people", "without ice", "every week", "by Friday", "and rice", "contain peanuts", "for hotel", "for our gym", "to Tumon tomorrow", "on Dec 24", "12/31", "refill", "halal", "gluten free", "price", "delivery to Saipan",
  "2 liter", "3 gallon bib", "16 oz cans", "6 pack", "glass bottles", "in kegs", "not cold", "no sugar", "for the soda machine", "wheat", "with cups", "bulk", "100 cases", "in stock?",
];
const QTY = ["10 cases of", "2 boxes of", "a case of", "ten cases", "5 cs", "3 pallets of"];
for (const p of PRODUCTS) {
  for (const words of LEFT) {
    check(`${p.name} ${words}`);
    check(`do you have ${named(p).toLowerCase()} ${words}`);
  }
  check(`does the ${named(p)} come with the syrup`);
  check(`can you deliver ${named(p)} to Tumon tomorrow`);
  for (const qty of QTY) check(`${qty} ${named(p)}`);
}
/** Amounts that clash with what's printed, prices, ranges, dates, a second drink and one to leave out. */
const CLASH = [12, 20, 24, 5, 3].flatMap((n) => [(x) => `${n} ${x}`, (x) => `${n} pack ${x}`, (x) => `${n} cans ${x}`, (x) => `${x} ${n} pack`, (x) => `5 boxes of ${n} ${x}`, (x) => `$${n} ${x}`, (x) => `${x} for $${n}`, (x) => `${n} cases ${x}`, (x) => `${n} cases of ${x} by Jan ${n}`]);
const TRICKY = [
  (x) => `5-6 cases ${x}`, (x) => `5 or 6 cases of ${x}`, (x) => `2 1/2 cases of ${x}`, (x) => `1/2 case ${x}`, (x) => `½ case of ${x}`, (x) => `${x} by 5/7`, (x) => `${x} on the 12th`, (x) => `${x} March 12`,
  (x) => `Can I get 3 cases of ${x} and 2 of Dr Pepper by March 12?`, (x) => `${x}, no ice`, (x) => `how much is ${x}`, (x) => `a couple of cases of ${x}`,
];
for (const p of PRODUCTS) {
  for (const make of [...CLASH, ...TRICKY]) check(make(named(p)));
  for (const make of [(x) => `no ${x}`, (x) => `anything but ${x}`, (x) => `pepsi not ${x}`, (x) => `mug instead of ${x}`, (x) => `without ${x}`]) {
    const f = check(make(named(p)));
    const same = [...f.hits, ...f.beside].find((h) => named(h.item) === named(p));
    if (same) fail(make(named(p)), `offers what they ruled out: ${same.item.id}`);
  }
}

/** Two at a time: both are there, with one Ask about all of it. */
const some = PRODUCTS.filter((p) => !p.searchOnly && p.id !== "gatorade-2025");
for (const [i, a] of some.entries()) {
  const b = some[(i * 7 + 5) % some.length];
  if (a.name === b.name) continue;
  for (const typed of [`${a.name} and ${b.name}`, `${named(a)}, ${named(b)}`, `10 cases of ${named(a)} and 5 cases of ${named(b)}`]) {
    const f = check(typed);
    if (!f.several || !f.ask) fail(typed, "no Ask about all of it");
    for (const p of [a, b]) if (!f.hits.some((h) => h.item.name === p.name) && !/^10/.test(typed)) fail(typed, `leaves out ${p.name}: ${rows(f)}`);
  }
}

/** One drink's name inside another's: both are there, and neither takes the other's cases. */
const listed = PRODUCTS.filter((p) => !p.searchOnly && p.id !== "gatorade-2025");
for (const [short, long] of listed.flatMap((a) => listed.filter((b) => a.name !== b.name && ` ${b.name.toLowerCase()} `.includes(` ${a.name.toLowerCase()} `)).map((b) => [a.name, b.name]))) {
  for (const typed of [`${short} and ${long}`, `${long} and ${short}`, `${short} ${long}`, `10 cases of ${short} and ${long}`, `${long}/${short}`]) {
    const f = check(typed);
    for (const name of /^10/.test(typed) ? [short] : [short, long]) if (!f.hits.some((h) => h.item.name === name)) fail(typed, `leaves out ${name}: ${rows(f)}`);
    if (!f.several || !f.ask) fail(typed, "no Ask about all of it");
  }
}

/* ---------- Common words that aren't drinks ---------- */

for (const word of readFileSync(join(here, "search.words.txt"), "utf8").replace(/^\/\/.*/, "").split(/\s+/).filter(Boolean)) {
  const f = check(word);
  if (f.hits.length > 0 || f.beside.length > 0) fail(word, `a common word brings up ${f.hits[0]?.item.id ?? f.beside[0].item.id}`);
}

/* ---------- Every search with a written answer ---------- */

const cases = readFileSync(join(here, "search.cases.txt"), "utf8").split("\n").filter((l) => l && !l.startsWith("//"));
for (const line of cases) {
  const typed = line.split(" | ")[0];
  check(typed);
  if (answer(typed) !== line) fail(typed, `is:        ${answer(typed)}\n    should be: ${line}`);
}

const shown = wrong.slice(0, Number(process.env.SHOW ?? 60));
console.log(wrong.length > 0 ? `${shown.join("\n")}\n\n${wrong.length} wrong in ${ran} searches` : `${ran} searches, no words lost, all as expected`);
process.exit(wrong.length > 0 ? 1 : 0);
