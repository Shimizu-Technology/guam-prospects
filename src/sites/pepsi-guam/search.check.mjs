/**
 * Checks what the drink search finds and what it writes in the message.
 *
 *   node src/sites/pepsi-guam/search.check.mjs                  every check below and every case in search.cases.txt
 *   node src/sites/pepsi-guam/search.check.mjs "pepsi 3 gal"    print the answer to one search
 *
 * search.words.txt is common words that must find nothing. search.cases.txt has one search per line: what was typed | the rows | the message.
 * In the rows "=" is a match, "~" is a closest match and "//" comes before what is only close. In the message
 * "typed" is their own words, exactly.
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


const said = (question, typed) => (question === typed ? "typed" : question);
const rows = (f) => {
  if (!f.searched) return "the list";
  const ids = (hits) => (hits.length > 12 ? `${hits.length} rows` : hits.map((h) => h.item.id).join(" "));
  const all = f.hits.length > 0 ? `${f.exact ? "=" : "~"} ${ids(f.hits)}` : (f.card ?? "nothing");
  return all + (f.beside.length > 0 ? ` // ${ids(f.beside)}` : "") + (f.unsure ? " ?" : "");
};
const answer = (typed) => {
  const f = lookUp(typed);
  return `${typed} | ${rows(f)} | ${said((f.hits[0]?.ask ?? f.ask)?.question ?? "", typed.trim())}`;
};

const given = process.argv.slice(2);
if (given.length > 0) {
  for (const typed of given) console.log(answer(typed));
  process.exit();
}

const wrong = [];
let ran = 0;
const fail = (typed, why) => wrong.push(`${typed}\n    ${why}`);

/* ---------- The lost-words test ---------- */

/** Written out again here, so the check doesn't take the site's word for what may be dropped. */
const FILLER = new Set("a an and the i im id we us me my our you your do does have has got need want would like please pls plz thanks thank hi hello hey hafa adai any some of is are there it get buy order looking find carry sell supply could can show see or plus".split(" "));
/** The same word another way. The printed form may stand for what was typed. */
const SAME = Object.entries({
  mountain: "montain mtn mt mnt mntn mountian", dew: "due doo", dr: "doctor docter", pepper: "peper peeper peppr pep", pepsi: "pepssi pepci pepis pespi pepsii pesi pepsy peps", bottle: "bottled btl", can: "canned cans",
  hawaiian: "hawaiin hawaian hwn", chamorro: "chamoru chammoro chamoro", hanom: "hanum", strawberry: "strawbery", tropicana: "tropicanna", cola: "colla", gatorade: "gatoraide gatoraid gaterade gateraid gator",
  case: "cs", box: "per", per: "a to in", pack: "ct count pk pcs packs", 24: "x", carbon: "co2 c02", "7up": "seven up 7", "A&W": "aw a w and", root: "rut", beer: "ber bear", "root beer": "rootbeer", gallon: "gal gallons", oz: "ounce ounces fl", 5: "five", 12: "twelve dozen",
  "bag-in-box": "bib bibs bag box in", ice: "iced", iced: "ice", caffeine: "caffiene", syrup: "sirop", lemonade: "lemonaid", co2: "c02", "dr pepper": "drpepper drpeper", "a&w": "&",
}).flatMap(([printed, typed]) => typed.split(" ").map((t) => [t, printed]));
const flat = (text) => ` ${text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9&.]+/g, " ").replace(/\.(?!\d)/g, " ").replace(/(\d) ?(oz|ounces?|gal|gallons?|ct|pk|pcs|lbs?|packs?|ml)\b/g, "$1 $2")} `;
const stem = (w) => w.replace(/(?<=..[^su])s$/, "");
const has = (text, w) => text.includes(` ${w} `) || text.includes(` ${stem(w)} `) || text.includes(` ${stem(w)}s `) || text.includes(` ${stem(w)}es `);
function lost(typed, request) {
  const message = flat([...request.about.map(([, value]) => value), request.question].join(" "));
  return flat(typed)
    // "24 per box", "a box of 24" and "24 each" all say 24.
    .replace(/ (\d+) (?:per|a|to a|in a) (?:box|case) /g, " $1 ")
    .replace(/ (\d+) (?:packs?|pk|ct|pcs) /g, " $1 ")
    .replace(/ (?:box|case) of (\d+) /g, " $1 ")
    .replace(/ (?:each|together) /g, " ")
    .trim()
    .split(" ")
    .filter((w) => w && !FILLER.has(w) && !has(message, w) && !SAME.some(([t, printed]) => t === w && message.includes(flat(printed).trim())));
}

const ASKED = /\?|^(?:do|does|can|could|is|are|how|what|need|please)\b/i;
const UNSURE_AMOUNT = /[$@]|\d ?(?:-|to|or) ?\d|\d\/\d+ (?!oz)|[½¼¾]/;
const SUGAR_FREE = /\b(?:diet|zero|sugar[ -]?free|sugarless|no sugar)\b/i;
const NEED = /\b(?:halal|kosher|vegan|gluten|dairy|peanuts?|nuts?|allerg\w+|aspartame|keto|organic|sodium)\b/i;
/** Two drinks in one search, so only one of them need be sugar-free. */
const TWO = /,|\/| and |\b(pepper|lime) .*\1\b/i;
const LEAVE_OUT = /\b(?:halal|kosher|vegan|gluten|allerg\w+|(?:dairy|nut|peanut|soy|dye|aspartame)[ -]free|(?:no|without) (?:dye|aspartame|nuts|dairy))\b/i;
/** True of every answer, whatever was typed. */
function check(typed) {
  ran += 1;
  const f = lookUp(typed);
  const requests = [...f.hits, ...f.beside].map((h) => h.ask).concat(f.ask ?? []);
  if (f.searched && requests.length === 0) fail(typed, "a dead end: no row and nothing to ask");
  for (const r of requests) {
    if (r.about.some(([label]) => !["Product", "Pack", "Flavors"].includes(label))) fail(typed, `an odd row on the sheet: ${JSON.stringify(r.about)}`);
    const missing = lost(typed, r);
    if (missing.length > 0) fail(typed, `${r.title} loses "${missing.join(" ")}": ${r.question}`);
    if (/undefined|null|NaN| {2}|\s[,.?]|\?\?/.test(r.question) && !r.question.startsWith(typed.trim())) fail(typed, `reads badly: ${r.question}`);
    if (r.about.some(([label]) => /looking for/i.test(label))) fail(typed, "a rewritten version on the sheet");
    // Either we write the whole message, or they do.
    if (r.question === typed.trim()) continue;
    if (r.question.startsWith(`${typed.trim()}\n`)) fail(typed, `adds to their words: ${r.question}`);
    if (ASKED.test(typed)) fail(typed, `rewrites a question: ${r.question}`);
    if (NEED.test(typed)) fail(typed, `a need inside a sentence of ours: ${r.question}`);
    if (UNSURE_AMOUNT.test(typed)) fail(typed, `rewrites a price, a range or a fraction: ${r.question}`);
    const item = PRODUCTS.find((p) => r.about[0]?.[1] === p.name && (r.about[1]?.[1] ?? p.detail) === p.detail);
    for (const [, n] of typed.matchAll(/(?<![\w./-])(\d+)[ -]?(?:packs?|pk|cans?|ct|count|bottles?)\b/gi)) {
      const whole = item?.detail.includes("two 12") ? /two 12-packs|2 ?x ?12/i.test(typed) : new RegExp(`\\b${n} (?:per|cans|together)`).test(item?.detail ?? "");
      if (!whole) fail(typed, `turns ${n} into ${item?.detail}: ${r.question}`);
    }
  }
  if (SUGAR_FREE.test(typed) && !TWO.test(typed) && !/\b(?:not|instead of) /.test(typed)) for (const h of [...f.hits, ...f.beside]) if (!h.item.sugarFree && !/diet|zero/i.test(h.item.name)) fail(typed, `offers ${h.item.name}, which has sugar`);
  if (NEED.test(typed) && !f.unsure) fail(typed, "a need we can't speak to, without saying so");
  if (LEAVE_OUT.test(typed) && (f.hits.length > 0 || f.beside.length > 0)) fail(typed, "offers a row to someone with an allergy or a diet");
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
  for (const qty of QTY) {
    const f = check(`${qty} ${named(p)}`);
    // The amount goes with what was asked for, and never with anything beside it.
    const amount = qty.match(/^\w+/)[0];
    for (const h of f.beside) if (h.ask.question.startsWith("We’d like")) fail(`${qty} ${named(p)}`, `${h.item.name} takes on "${amount}"`);
  }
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

/** Two at a time: nobody's amount or pack may move to the other, so the message is what they typed. */
const some = PRODUCTS.filter((p) => !p.searchOnly && p.id !== "gatorade-2025");
for (const [i, a] of some.entries()) {
  const b = some[(i * 7 + 5) % some.length];
  if (a.name === b.name) continue;
  for (const typed of [`${a.name} and ${b.name}`, `${named(a)}, ${named(b)}`, `10 cases of ${named(a)} and 5 cases of ${named(b)}`]) {
    const f = check(typed);
    if (!f.several || f.ask?.question !== typed || f.ask.about.length > 0) fail(typed, "no Ask about all of it");
    for (const h of f.hits) if (h.ask.question !== typed && f.hits.length > 1) fail(typed, `writes its own message about two things: ${h.ask.question}`);
    for (const p of [a, b]) if (!f.hits.some((h) => h.item.name === p.name) && !/^10/.test(typed)) fail(typed, `leaves out ${p.name}: ${rows(f)}`);
  }
}

/** One drink's name inside another's: both are there, and neither takes the other's cases. */
const listed = PRODUCTS.filter((p) => !p.searchOnly && p.id !== "gatorade-2025");
for (const [short, long] of listed.flatMap((a) => listed.filter((b) => a.name !== b.name && ` ${b.name.toLowerCase()} `.includes(` ${a.name.toLowerCase()} `)).map((b) => [a.name, b.name]))) {
  for (const typed of [`${short} and ${long}`, `${long} and ${short}`, `${short} ${long}`, `10 cases of ${short} and ${long}`, `${long}/${short}`]) {
    const f = check(typed);
    for (const name of /^10/.test(typed) ? [short] : [short, long]) if (!f.hits.some((h) => h.item.name === name)) fail(typed, `leaves out ${name}: ${rows(f)}`);
    for (const h of f.hits) if (h.ask.question !== typed) fail(typed, `writes its own message about two things: ${h.ask.question}`);
    if (!f.several || f.ask?.question !== typed || f.ask.about.length > 0) fail(typed, "no Ask about all of it");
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
