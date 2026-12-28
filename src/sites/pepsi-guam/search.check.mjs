/**
 * Checks what the drink search finds, and that the message is always what was typed.
 *
 *   node src/sites/pepsi-guam/search.check.mjs                  every check below and every case in search.cases.txt
 *   node src/sites/pepsi-guam/search.check.mjs "pepsi 3 gal"    print the answer to one search
 *
 * search.words.txt is common words that must find nothing. search.cases.txt has one search per line: what was typed | the rows.
 * In the rows "=" means every word was understood, "~" means these come closest and "//" comes before what is
 * only close, "!" before the rows means they wait for a tap, "?" is "We can't tell from here. Ask us.", "? change" is a change to an order, "? no" a "no" we can't place, "+" comes before the parts of an order nothing answers, and "-" before what we say we don't see here.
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
const { lookUp, whileTyping, PRODUCTS } = await load('export { lookUp, whileTyping } from "./typing"; export { PRODUCTS } from "./data";');


const rows = (f) => {
  if (f.question) return `asks: ${f.question} ${f.readings.map((r) => r.label).join(" / ")}`;
  if (!f.searched) return f.browse ? "the whole list" : "the list";
  const ids = (hits) => (hits.length > 12 ? `${hits.length} rows` : hits.map((h) => h.item.id).join(" "));
  const all = f.hits.length > 0 ? `${f.exact ? "=" : "~"} ${ids(f.hits)}` : (f.card ?? "nothing");
  return (f.doubt ? "! " : "") + all + (f.beside.length > 0 ? ` // ${ids(f.beside)}` : "") + (f.unsure ? ` ?${f.why ? ` ${f.why}` : ""}` : "") + (f.lost.length > 0 ? ` + ${f.lost.join("; ")}` : "") + (f.unseen ? ` - ${f.unseen}` : "");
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
const LEAVE_OUT = /\b(?:diabet\w+|keto|sodium|no salt|sucralose|phenylalanine|pku|red 40|yellow 5|halal|kosher|vegan|gluten|allerg\w+|(?:dairy|nut|peanut|soy|dye|aspartame)[ -]free|(?:no|without) (?:dye|aspartame|nuts|dairy))\b/i;
const SUGAR_FREE = /\b(?:diet|zero|sugar[ -]?free|sugarless|no sugar)\b/i;
/** Two drinks in one search, so only one of them need be sugar-free. */
const TWO = /[,;&+\n]|\/| and | n |\b\d+ .*[a-z] \d+ (?!oz|gal|pack|pk|ct)[a-z]|\b(pepsi|pepper|lime) .*\1\b/i;

/** Every word in a name on the list. */
const ON_LIST = new Set(PRODUCTS.flatMap((p) => p.name.toLowerCase().split(/[ -]/)).concat("drinks"));

/** True of every answer, whatever was typed. */
function check(typed) {
  ran += 1;
  const f = lookUp(typed);
  const requests = [...f.hits, ...f.beside].map((h) => ({ ...h.ask, item: h.item })).concat(f.ask ?? []);
  if (requests.length === 0) fail(typed, "a dead end: no row and nothing to ask");
  // Only a name that says "sugar-free" or "Zero" goes under "We can't tell", and only when less sugar is all they asked.
  if (f.unsure && (f.hits.length > 0 || f.beside.some((h) => !/sugar-free|zero/i.test(h.item.name)) || (f.beside.length > 0 && !/sugar|s\/?f\b|diet/i.test(typed)))) fail(typed, "can't tell, and offers a drink anyway");
  // Letters and figures only: a part starts and ends where the order was cut.
  // One the search left behind goes by the name on our list.
  for (const part of f.lost) if (!typed.includes(part) && !part.toLowerCase().split(/[ -]/).every((w) => ON_LIST.has(w))) fail(typed, `names a part they didn't type: ${part}`);
  if (f.hits.length > 0) for (const part of f.lost) if (/^[^\p{L}\p{N}(]|[^\p{L}\p{N})]$/u.test(part) || /^(?:send|need|please|bring|give|get|order)$/i.test(part)) fail(typed, `prints a piece of their sentence: ${part}`);
  // "We left out X" is true of every row under it.
  for (const name of (f.without ?? "").replace(/^the other .*/, "").replace(/diet and sugar-free drinks/, "diet").split(/, | and /).filter((n) => n && !/^regular /.test(n))) {
    const [, what, form] = name.match(/^(.*?)(?: (cans|bottles|bag-in-box|syrup|drinks))?$/);
    const same = [...f.hits, ...f.beside].map((h) => h.item).find((p) => (what === "diet" ? /\b(?:diet|zero|sugar-free)\b/i.test(p.name) : what && new RegExp(`^${what.replace(/[&.]/g, "\\$&")}(?! Baja| Code|-| Free)\\b`, "i").test(p.name)) && (!form || form === "drinks" || p.detail.includes(form) || (form === "syrup" && /syrup/.test(p.name))));
    if (same) fail(typed, `says "We left out ${f.without}" over ${same.name}, ${same.detail}`);
  }
  if (f.ask && f.ask.about.length > 0) fail(typed, `Ask us isn't just their words: ${JSON.stringify(f.ask)}`);
  for (const { about, question, suggest, item } of requests) {
    // The rows are the item that was tapped, as the list prints it. Nothing is worked out from the words.
    if (item) {
      const [size, count] = item.detail.split(/, (?=\d+ (?:per|count)|two )/);
      const named = item.id !== "gatorade-2025" && /\d oz|\d-gallon/.test(item.detail) ? `${item.name}, ${size}` : item.name;
      const printed = [named, count, item.detail];
      if (!/^(?:Product|Closest item listed)$/.test(about[0]?.[0] ?? "") || about[0][1] !== named || about.some(([, value]) => !printed.includes(value))) fail(typed, `rows that aren't the item's own: ${JSON.stringify(about)}`);
    }
    if (question !== typed.trim()) fail(typed, `the box opens with something they didn't type: ${question}`);
    const same = item && (typed.trim() === item.question || typed.trim().endsWith(`\n${item.question}`));
    if (item ? suggest !== (same ? undefined : item.question) : !/^[A-Z].+\?$/.test(suggest ?? "")) fail(typed, `the question we offer isn't a standard one: ${suggest}`);
  }
  if (SUGAR_FREE.test(typed) && !f.rest && !TWO.test(typed) && !/\bnon[ -]?diet|\bnothing diet|\b(?:not|without|except|except\.|exc\.?|excl\.?|ex\.|exclude|excluding|minus\.?|hold|skip|leave out|anything but|instead of|scrap the) |\bno (?!sugar)|\bno sugar[ -]?free/i.test(typed)) for (const h of [...f.hits, ...f.beside]) if (!h.item.sugarFree && !/diet|zero/i.test(h.item.name)) fail(typed, `offers ${h.item.name}, which has sugar`);
  if (LEAVE_OUT.test(typed) && (f.hits.length > 0 || f.beside.length > 0)) fail(typed, "offers a row to someone with an allergy or a diet");
  // "We left out" names something that would have been there, in words a list would print.
  if (f.without !== undefined && /\b(?:can|bottle|\d+pk|bib|drink|undefined)\b/.test(f.without)) fail(typed, `says "We left out ${f.without}"`);
  if (f.rest && !f.without) fail(typed, "leaves a blank where the name of what they left out goes");
  // A question offers two readings that each find something, and whichever they pick, their own words are what we get.
  if (f.question) {
    if (f.hits.length + f.beside.length > 0 || f.readings.length < 2 || !/^Did you (?:mean|want) .+\?$/.test(f.question)) fail(typed, `asks badly: ${f.question}`);
    for (const { text } of f.readings) {
      const then = lookUp(typed, text);
      if (then.question || then.hits.length === 0) fail(typed, `asks, and "${text}" finds nothing`);
      for (const h of [...then.hits, ...then.beside]) if (h.ask.question !== typed.trim()) fail(typed, `sends words they didn't type: ${h.ask.question}`);
    }
  }
  if (f.doubt && !f.ask) fail(typed, "holds the rows back and gives them nothing to ask");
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
  const printed = (/on request|Product Seal|^(?:Launched|Ordered)/.test(p.detail) ? "" : p.detail);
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

/** What they ruled out, however it's worded or spelled, is never offered. */
const RULED = { pepsi: "Pepsi", "dr pepper": "Dr Pepper", "a&w": "A&W", "mountain dew": "Mountain Dew", "7up": "7UP", crush: "Crush", strawberry: "Strawberry", orange: "Orange", "hawaiian punch": "Hawaiian Punch", brisk: "Brisk", gatorade: "Gatorade", mug: "Mug", "cool blue": "Cool Blue", hanom: "Hanom", ice: "ice", co2: "CO2", tropicana: "Tropicana" };
const SLIPS = { pepsi: ["pepis", "pespi", "peppsi"], "dr pepper": ["dr peper", "dr peppr"], "mountain dew": ["mountian dew", "mountain dw"], crush: ["cruhs", "crussh"], strawberry: ["strawbery", "strwberry", "strawberrys"], orange: ["oragne", "ornage"], "hawaiian punch": ["hawiian punch", "hawaian punsh"], brisk: ["brsik", "brsk"], gatorade: ["gatoraid", "gatrade"], tropicana: ["tropcana"], hanom: ["hanum", "hanmo"] };
const RULE = [
  (x) => `no ${x}`, (x) => `no ${x} for me`, (x) => `drinks without ${x} for us`, (x) => `no mango or ${x}`, (x) => `no ${x} or mango`, (x) => `2 cases cans (no ${x}), 3 bibs mug`, (x) => `cans, no ${x}, and 2 bags of ice`, (x) => `anything apart from ${x}`, (x) => `anything aside from ${x}`, (x) => `sodas besides ${x}`,
  (x) => `none of the ${x} ones`, (x) => `nix the ${x}`, (x) => `my boss refuses ${x}`, (x) => `${x} is banned here`, (x) => `${x} is out, just water`, (x) => `${x} is a no go`, (x) => `sodas that aren't ${x}`, (x) => `drinks, never ${x}`, (x) => `not the ${x} one`, (x) => `everything but the ${x}`, (x) => `we dont want the ${x} one`,
  (x) => `walang ${x}`, (x) => `leave off the ${x}`, (x) => `take off the ${x}`, (x) => `kids shouldnt have ${x}`, (x) => `no thanks on the ${x}`, (x) => `${x} is off the table`, (x) => `cans but definitely not ${x}`, (x) => `my wife hates ${x}`, (x) => `we can't do ${x}`, (x) => `nothing ${x} please`, (x) => `cans instead of ${x}`, (x) => `cans rather than ${x}`, (x) => `cans excluding ${x}`,
  (x) => `we never sell ${x}`, (x) => `${x} not wanted`, (x) => `stop sending ${x}`, (x) => `cancel the ${x}`, (x) => `less ${x}`, (x) => `skip the ${x} this week`, (x) => `anything that is not ${x}`, (x) => `I don't like ${x}`, (x) => `cans minus the ${x}`, (x) => `no ${x} this time, send cans`, (x) => `we stopped selling ${x}`, (x) => `nobody here drinks ${x}`, (x) => `please leave ${x} off my order`, (x) => `replace the ${x} with water`, (x) => `non ${x} drinks`, (x) => `cans -${x}`, (x) => `cans w/out ${x}`, (x) => `n0 ${x}`, (x) => `cans, 86 the ${x}`, (x) => `munga ${x}`, (x) => `neither ${x} nor mango`, (x) => `prefer water over ${x}`,
];
for (const [word, name] of Object.entries(RULED)) {
  for (const x of [word, ...(SLIPS[word] ?? [])]) {
    for (const make of RULE) {
      const f = check(make(x));
      const same = [...f.hits, ...f.beside].find((h) => new RegExp(`\\b${name}\\b`).test(`${h.item.name} ${h.item.id.startsWith("gatorade") ? h.item.detail : ""}`));
      if (same) fail(make(x), `offers what they ruled out: ${same.item.name}`);
    }
  }
}
/** An order form with a 0 on it, a flavor called a drink, and a need beside a drink are each a "no" too. */
const NONE = [
  ...["cases", "case", "cs", "boxes", "bx", "bags", "packs", "pallets", "units", "ea"].flatMap((unit) => [(x) => `0 ${unit} ${x}`, (x) => `${x} 0 ${unit}`, (x) => `${x}: 0 ${unit}`, (x) => `zero ${unit} of ${x}`]),
  (x) => `0 ${x}`, (x) => `${x} 0`, (x) => `${x} x0`, (x) => `${x} - 0`, (x) => `${x}, qty: 0`, (x) => `(0) ${x}`, (x) => `mug 2 cases, ${x} 0 cases`, (x) => `${x} 0 cs mug 2 cs`,
  ...["drinks", "drink", "ones", "flavor", "flavors"].map((word) => (x) => `no ${x} ${word}`),
  ...["caffeine", "sugar"].flatMap((need) => [(x) => `no ${need} or ${x}`, (x) => `no ${x} or ${need}`, (x) => `no ${need}, no ${x}`, (x) => `without ${need} or ${x}`]),
];
for (const [word, name] of Object.entries({ ...RULED, "root beer": "Root Beer", cherry: "Cherry", lemon: "[Ll]emon", "lemon-lime": "Lemon-[Ll]ime", raspberry: "Raspberry" })) {
  for (const make of NONE) {
    const typed = make(word);
    // Mug is a root beer, so an order for one without the other is one we can't tell.
    if (/^(?:mug|root beer)$/.test(word) && /mug 2 c/.test(typed)) continue;
    const f = check(typed);
    const same = [...f.hits, ...f.beside].find((h) => new RegExp(`\\b${name}`).test(`${h.item.name} ${h.item.id.startsWith("gatorade") ? h.item.detail : ""}`));
    if (same) fail(typed, `offers what they ruled out: ${same.item.name}`);
    if (/mug 2 c/.test(typed) && !f.hits.some((h) => h.item.id === "mug-bib")) fail(typed, "loses the Mug they asked for");
  }
}
for (const typed of ["no diet", "not diet", "no diet or pepsi", "no zero drinks", "gatorade, no diet"]) for (const h of check(typed).hits) if (/diet|zero|sugar-free/i.test(`${h.item.name} ${h.item.detail}`)) fail(typed, `offers what they ruled out: ${h.item.name}`);
/** No record says what color a drink is, so we never say one is left out. "Cool Blue" is a name. */
for (const color of ["blue", "red", "green", "yellow", "purple"]) for (const typed of [`no ${color}`, `no ${color} drinks`, `anything but ${color}`, `no pepsi or ${color}`, ...(color === "blue" ? [] : [`gatorade no ${color}`, `gatorade not ${color}`, `gatorade, hold the ${color}`])]) if (check(typed).why !== "color") fail(typed, `guesses which drinks are that color: ${rows(lookUp(typed))}`);

/** Three at a time, through commas, "and" and "or". Nothing on the list may show, and what they asked for beside it must. */
const isNamed = (item, word) => new RegExp(`\\b${RULED[word]}\\b`).test(`${item.name} ${item.id.startsWith("gatorade") ? item.detail : ""}`);
const LISTS = [
  (a, b, c) => `no ${a}, ${b} or ${c}`, (a, b, c) => `no ${a}, ${b}, or ${c}`, (a, b, c) => `no ${a} or ${b} or ${c}`, (a, b, c) => `no ${a}/${b}/${c}`, (a, b, c) => `no ${a}, ${b}, ${c}`, (a, b) => `no ${a} and ${b}`,
  (a, b) => `except ${a} and ${b}`, (a, b) => `soda except ${a} and ${b}`, (a, b, c) => `everything except ${a}, ${b}, ${c}`, (a, b) => `anything but ${a} or ${b}`, (a, b) => `drinks besides ${a} & ${b}`,
  (a, b, c) => `without ${a}, ${b} and ${c}`, (a, b, c) => `cans without ${a}, ${b} and ${c}`, (a, b, c) => `cans, no ${a}, ${b} or ${c} please`, (a, b, c) => `drinks minus ${a}, ${b}, and ${c}`, (a, b) => `cans but not ${a} or ${b}`,
  (a, b, c) => `we don't want ${a}, ${b} or ${c}`, (a, b) => `cans instead of ${a} and ${b}`, (a, b) => `cans, no ${a} this week or ${b}`, (a, b) => `cans no ${a} no ${b}`, (a, b, c) => `hold the ${a}, ${b} and ${c}`,
];
const words = Object.keys(RULED);
for (const [i, a] of words.entries()) {
  for (const [near, far] of [[1, 2], [5, 11]]) {
    const [b, c, d] = [near, far, 7].map((n) => words[(i + n) % words.length]);
    for (const make of LISTS) {
      const typed = make(a, b, c);
      const f = check(typed);
      for (const { item } of [...f.hits, ...f.beside]) for (const word of make.length > 2 ? [a, b, c] : [a, b]) if (isNamed(item, word)) fail(typed, `offers what they ruled out: ${item.name}`);
      if (/^(?:no|except|without) /.test(typed) && !f.unsure && !f.rest && !f.question) fail(typed, "leaves them with no rest of the list");
    }
    for (const typed of [`2 cases of ${d}, no ${a}, ${b} or ${c}`, `no ${a}, ${b}, or ${c}, just ${d}`, `${d} but no ${a} or ${b} or ${c}`]) {
      const f = check(typed);
      for (const { item } of [...f.hits, ...f.beside]) if ([a, b, c].some((word) => isNamed(item, word))) fail(typed, `offers what they ruled out: ${item.name}`);
      // "Cool Blue, no Gatorade" is one we can't tell.
      if ([a, b, c].some((word) => PRODUCTS.filter((p) => isNamed(p, d)).every((p) => isNamed(p, word)))) continue;
      if (f.unsure) fail(typed, "can't tell, and it's plain");
      else if (!f.hits.some((h) => isNamed(h.item, d))) fail(typed, `leaves out ${d}, which they asked for: ${rows(f)}`);
    }
  }
  for (const typed of [`just ${a}`, `only ${a}`, `${a} only`, `sodas, just ${a}`, `just 2 cases of ${a}`]) {
    const f = check(typed);
    for (const { item } of [...f.hits, ...f.beside]) if (!isNamed(item, a)) fail(typed, `offers more than ${a}: ${item.name}`);
    if (f.hits.length === 0) fail(typed, "finds nothing");
  }
}

/** Two at a time, every drink, flavor and pack against every other, both ways round. A pack is on a row by how it comes. */
const COMES = { cans: /\d oz cans/, bottles: /\d oz bottles/, syrup: /syrup|bag-in-box/, fountain: /syrup|bag-in-box|\bbase\b|fountain/ };
const holds = (item, word) => (COMES[word] ? COMES[word].test(`${item.name} ${item.detail}`) : isNamed(item, word));
const each = [...words, ...Object.keys(COMES)];
for (const a of each) {
  for (const b of each) {
    if (a === b) continue;
    for (const typed of [`no ${a} or ${b}`, `drinks, no ${a} or ${b}`]) {
      const f = check(typed);
      for (const { item } of [...f.hits, ...f.beside]) if (holds(item, a) || holds(item, b)) fail(typed, `offers what they ruled out: ${item.name}, ${item.detail}`);
      if (f.unsure) fail(typed, "can't tell, and it's plain");
    }
  }
}

/** "No Crush except orange" asks for orange Crush. */
const EXCEPT = [
  ["gatorade", /Gatorade/, { "cool blue": /Cool Blue/, "fruit punch": /Fruit Punch/, "lemon lime": /Lemon-Lime/, orange: /Orange/, zero: /Zero/, "strawberry watermelon": /Strawberry Watermelon/ }],
  ["crush", /Crush/, { orange: /Orange/, strawberry: /Strawberry/, "orange crush": /Orange/ }],
  ["dr pepper", /Dr Pepper/, { diet: /Diet/, "diet dr pepper": /Diet/, cans: /cans/, bottles: /bottles/, syrup: /syrup/ }],
  ["pepsi", /Pepsi/, { cans: /cans/, bottles: /bottles/, syrup: /syrup/ }],
  ["root beer", /Root Beer/, { mug: /Mug/, "a&w": /A&W/ }],
  ["mountain dew", /Mountain Dew/, { "baja blast": /Baja/, cans: /cans/, syrup: /syrup/ }],
  ["tea", /Tea|Brisk/, { raspberry: /Raspberry/ }],
  ["water", /[Ww]ater/, { hanom: /Hanom/ }],
  ["soda", /./, { pepsi: /Pepsi/, "dr pepper": /Dr Pepper/ }],
  ["cans", /./, { pepsi: /Pepsi/ }],
];
for (const [x, isX, ys] of EXCEPT) {
  for (const [y, isY] of Object.entries(ys)) {
    for (const typed of [`no ${x} except ${y}`, `no ${x} other than ${y}`, `No ${x} except for the ${y}`, `no ${x} besides ${y} please`, `5 cases mug, no ${x} except ${y}`]) {
      if (/^5/.test(typed) && /root beer|soda|cans/.test(x)) continue;
      const f = check(typed);
      const all = [...f.hits, ...f.beside].map((h) => `${h.item.name} ${h.item.detail}`);
      if (!f.hits.some((h) => isX.test(h.item.name) && isY.test(`${h.item.name} ${h.item.detail}`))) fail(typed, `hides the ${y} they asked for: ${rows(f)}`);
      for (const row of all) if (isX.test(row) && !isY.test(row)) fail(typed, `offers more than the ${y}: ${row}`);
    }
  }
}

/** A change to an order: what comes off is never offered, and what they want is. */
const CHANGES = [
  "10 cs pepsi, no X", "pepsi but no X please", "no X, just pepsi", "pepsi without the X", "pepsi. X we dont need", "X not needed, 5 cs pepsi", "pepsi, leave out X", "pepsi, nix the X", "we do not carry X, send pepsi", "please remove X from my order and add pepsi",
  "cancel X, add pepsi", "Cancel the X and add pepsi", "pepsi instead of X", "pepsi in place of X", "5 pepsi 0 X", "pepsi - no more X", "pepsi, we have enough X", "pepsi, already have X", "customers dont like X so pepsi", "pepsi rather than X", "drop X from our delivery, keep pepsi",
  "pepsi and definitely not X", "pepsi yes X no", "X? no thanks. pepsi please", "nobody drinks X, send pepsi", "pepsi, taya X", "pepsi, walang X", "pepsi sin X", "we stopped selling X. need pepsi", "pepsi only, never X", "replace X with pepsi", "swap the X for pepsi",
  "sick of X, want pepsi", "got plenty of X, need pepsi", "stop sending X. we need more pepsi", "take X off my order, send pepsi", "can we switch from X to pepsi", "please change the X to pepsi", "no X or ice just pepsi", "neither X nor ice, just pepsi", "forget the X, 2 cases pepsi", "no more X please, pepsi is fine",
];
for (const [word, name] of Object.entries(RULED)) {
  if (word === "pepsi") continue;
  for (const x of [word, ...(SLIPS[word] ?? []).filter((slip) => lookUp(slip).hits.length > 0).slice(0, 1)]) {
    for (const make of CHANGES) {
      const typed = make.replace("X", x);
      const f = check(typed);
      if (f.unsure || !f.hits.some((h) => h.item.name.startsWith("Pepsi"))) fail(typed, `hides the Pepsi they want: ${rows(f)}`);
      for (const { item } of [...f.hits, ...f.beside]) if (new RegExp(`\\b${name}\\b`).test(`${item.name} ${item.id.startsWith("gatorade") ? item.detail : ""}`)) fail(typed, `offers what they ruled out: ${item.name}`);
    }
  }
}

/** What they only want to look through is the whole list, and "just the" keeps to what was named before it. */
for (const typed of ["what do you sell", "what do you have", "What do you guys have?", "menu", "catalog", "everything", "list of drinks", "what flavors", "what flavors do you have", "full list", "show me everything", "what all do you carry"]) if (!lookUp(typed).browse) fail(typed, "isn't read as wanting the list");
for (const [typed, ...ids] of [["crush, just the strawberry", "strawberry-crush-cans"], ["cans of crush, strawberry only", "strawberry-crush-cans"], ["tea, just raspberry", "brisk-raspberry"], ["diet dr pepper only, no regular", "diet-dr-pepper-cans"], ["pepsi, bottles not cans", "pepsi-20oz"], ["7up and pepsi cans, no fountain", "7up-cans", "pepsi-cans"]]) {
  const f = check(typed);
  const got = [...f.hits, ...f.beside].map((h) => h.item.id);
  if (got.join() !== ids.join()) fail(typed, `should be only ${ids.join(" ")}: ${rows(f)}`);
}
/* ---------- Taking it back ---------- */

/** "X, actually Y" is Y, whichever drinks they are. X is never offered, and neither is anything only close. */
const TURNS = [
  "X, actually Y", "X, actually just Y", "X, changed my mind. Y only", "X, no wait, Y", "X, make that Y", "X, scratch that, Y", "X, sorry, I meant Y", "X. Scratch that. Y.", "X? Actually make it Y instead", "need X. changed my mind, just Y", "X - i mean Y", "X, wait no, Y please",
  "can i get X, oh wait, make that Y", "X, on second thought Y", "X, never mind, Y only", "X, let's do Y instead", "X, correction, Y", "X sorry i meant Y", "X, oops, Y", "X or rather Y",
];
const overlaps = (a, b) => PRODUCTS.some((p) => isNamed(p, a) && isNamed(p, b));
const turned = (typed, a, b) => {
  const f = check(typed);
  if (f.question || f.unsure || !f.hits.some((h) => isNamed(h.item, b))) fail(typed, `hides the ${b} they settled on: ${rows(f)}`);
  for (const { item } of [...f.hits, ...f.beside]) if (isNamed(item, a) && !isNamed(item, b)) fail(typed, `offers what they took back: ${item.name}`);
};
for (const [i, a] of words.entries()) {
  for (const [j, b] of words.entries()) {
    if (a === b || overlaps(a, b)) continue;
    for (const n of [0, 7]) turned(TURNS[(i + j * 3 + n) % TURNS.length].replace("X", a).replace("Y", b), a, b);
  }
}
/** "X and Y, just Y": naming one of them again leaves the other out. */
const JUSTS = ["X and Y, just Y", "X and Y. Y only", "need X and Y, just the Y please", "X, Y. let's do just Y", "X and Y but just Y this week", "X and Y. actually just Y", "don't deliver any X, just Y"];
for (const [i, a] of words.entries()) {
  for (const [j, b] of words.entries()) if (a !== b && !overlaps(a, b)) turned(JUSTS[(i + j * 3) % JUSTS.length].replaceAll("X", a).replaceAll("Y", b), a, b);
}
/** The same for how it comes: the drink stays, and only the new pack is there. */
const PACKS = { cans: ["cans", "12 oz cans"], bottles: ["bottles", "20oz bottles"], syrup: ["syrup", "bag in box"] };
for (const name of ["pepsi", "dr pepper", "mountain dew", "a&w"]) {
  const has = (form) => PRODUCTS.some((p) => !p.searchOnly && isNamed(p, name) && COMES[form].test(`${p.name} ${p.detail}`));
  for (const [a, was] of Object.entries(PACKS)) {
    for (const [b, now] of Object.entries(PACKS)) {
      if (a === b || !has(a) || !has(b)) continue;
      for (const make of TURNS.concat(["X, actually Y only"])) {
        for (const [n, x] of was.entries()) {
          const typed = make.replace("X", `${name} ${x}`).replace("Y", now[n]);
          const f = check(typed);
          if (f.question || f.hits.length === 0 || [...f.hits, ...f.beside].some(({ item }) => !isNamed(item, name) || !holds(item, b))) fail(typed, `isn't only ${name} ${b}: ${rows(f)}`);
        }
      }
      const both = check(`${name} ${a}, ${b} only`);
      if (!both.question?.includes(a) || !both.question.includes(b)) fail(`${name} ${a}, ${b} only`, `says two things and we don't ask which: ${rows(both)}`);
    }
  }
}
/** And for a flavor: the brand stays. */
for (const [brand, flavors] of [["gatorade", ["cool blue", "fruit punch", "lemon lime", "orange", "frost glacier freeze"]], ["crush", ["orange", "strawberry"]]]) {
  for (const a of flavors) {
    for (const b of flavors) {
      if (a === b) continue;
      for (const make of TURNS) {
        const typed = make.replace("X", `${brand} ${a}`).replace("Y", b);
        const f = check(typed);
        const flat = (item) => `${item.name} ${item.detail}`.toLowerCase().replace(/-/g, " ");
        if (f.question || !f.hits.some(({ item }) => flat(item).includes(brand) && flat(item).includes(b)) || [...f.hits, ...f.beside].some(({ item }) => flat(item).includes(a) && item.id !== "gatorade")) fail(typed, `isn't the ${brand} ${b}: ${rows(f)}`);
      }
    }
  }
}
/** With two drinks before it, one after it may stand for either, so we ask. Said to be all of it, we don't. */
for (const [typed, question] of [["pepsi and mug, make that dew", "only Mountain Dew"], ["pepsi, dr pepper, actually crush", "only Crush"], ["pepsi, actually no mug", "no Mug"]]) if (!check(typed).question?.includes(question)) fail(typed, `doesn't ask: ${rows(lookUp(typed))}`);
for (const [typed, ...ids] of [
  ["pepsi and mug, actually just dew", "dew-cans", "dew-bib"], ["pepsi, mug and dew. actually no dew", "pepsi-20oz", "pepsi-cans", "pepsi-bib", "mug-bib"], ["pepsi and mug, changed my mind about the mug", "pepsi-20oz", "pepsi-cans", "pepsi-bib"],
  ["10 cases of pepsi cans, make that 12", "pepsi-cans"], ["dr pepper, make that diet", "diet-dr-pepper-cans"], ["pepsi cans and dr pepper cans, make that bottles", "pepsi-20oz", "dr-pepper-20oz"],
]) if (check(typed).hits.map((h) => h.item.id).join() !== ids.join()) fail(typed, `should be ${ids.join(" ")}: ${rows(lookUp(typed))}`);

/** "Except", however it's spelled. */
for (const except of ["xcept", "cept", "xept", "exc", "exc.", "ex.", "except"]) {
  for (const x of ["mug", "dr pepper", "crush", "dew", "7up", "pepsi"]) {
    for (const typed of [`need syrup for everything ${except} ${x}`, `all drinks for the party ${except} ${x}`, `send all sodas for the fiesta ${except} ${x}`, `all cans ${except} ${x}`]) {
      const f = check(typed);
      if (f.unsure || f.hits.length === 0) fail(typed, "shows nothing of the rest");
      for (const { item } of [...f.hits, ...f.beside]) if (isNamed(item, x)) fail(typed, `offers what they ruled out: ${item.name}`);
    }
  }
  for (const typed of [`gatorade for the team ${except} orange`]) {
    const f = check(typed);
    if (!f.hits.some((h) => h.item.id === "gatorade-cool-blue") || f.hits.some((h) => /Orange/.test(`${h.item.name} ${h.item.detail}`))) fail(typed, rows(f));
  }
}

/** A "no" covers the diet one and the regular one, whichever is said first. */
for (const x of ["pepsi", "dr pepper"]) {
  for (const typed of [`no diet or regular ${x}`, `no regular or diet ${x}`, `no diet ${x} or regular ${x}`, `no regular ${x} or diet ${x}`, `no ${x}, regular or diet`, `no ${x} diet or regular`, `mug, no diet or regular ${x}`, `no diet/regular ${x}`, `no ${x} or diet ${x}`, `no diet ${x} or ${x}`]) {
    const f = check(typed);
    if (f.unsure || f.hits.length === 0) fail(typed, "shows nothing of the rest");
    for (const { item } of [...f.hits, ...f.beside]) if (new RegExp(x, "i").test(item.name)) fail(typed, `offers what they ruled out: ${item.name}`);
  }
}

/** A slip after a "no" is still that drink. */
for (const [slip, name] of Object.entries({ mugg: /Mug/, muug: /Mug/, gaterade: /Gatorade/, "doctor peper": /Dr Pepper/, "dr peppr": /Dr Pepper/, deww: /Dew/, "mtn deww": /Dew/, "mountian dew": /Dew/, crsh: /Crush/, crushh: /Crush/, pepsii: /Pepsi/, pesi: /Pepsi/, "7upp": /7UP/, "A+W": /A&W/, "hawaian punch": /Hawaiian/, brsk: /Brisk/, lipten: /Lipton/, "chamoro punch": /Chamorro Punch/ })) {
  for (const typed of [`no ${slip}`, `everything but ${slip}`, `cans and syrup, no ${slip}`]) for (const { item } of [...check(typed).hits, ...check(typed).beside]) if (name.test(item.name)) fail(typed, `offers what they ruled out: ${item.name}`);
  if (lookUp(`no ${slip}`).hits.length < 20) fail(`no ${slip}`, `doesn't show the rest: ${rows(lookUp(`no ${slip}`))}`);
}

/** How a fountain is put together says nothing about which drink, and what runs through it is syrup. */
for (const machine of ["6 valve fountain", "8-valve drop-in", "5 valve tower", "bar gun", "soda gun", "4 head machine", "countertop fountain", "ten button soda gun", "6 flavor drop in", "fountain"]) {
  for (const typed of [`${machine} pepsi and dew syrup`, `need pepsi and dew for our ${machine}`, `our ${machine} needs pepsi syrup and dew syrup`]) {
    const got = [...check(typed).hits, ...check(typed).beside].map((h) => h.item.id).filter((id) => id !== "baja-blast");
    if (got.sort().join() !== "dew-bib,pepsi-bib") fail(typed, `should be the two syrups: ${rows(lookUp(typed))}`);
  }
}

for (const typed of ["fountain order: pepsi 3, dew 2", "switching our bar gun from coke to pepsi and dew"]) if (check(typed).hits.map((h) => h.item.id).join() !== "pepsi-bib,dew-bib") fail(typed, `should be the two syrups: ${rows(lookUp(typed))}`);
/** But a 0 on that line is still a "no". */
for (const typed of ["syrup: 0 cases", "bib - 0 boxes", "syrup: 0", "bib: none"]) if (check(typed).hits.some((h) => h.item.pack?.form === "syrup")) fail(typed, "offers the syrup they want none of");

/** Nothing "comes closest" to a size or a pack it isn't without saying so. */
for (const [typed, words] of [["2 liter pepsi", "2-liter Pepsi"], ["pepsi 6 pack", "6-pack of Pepsi"], ["mug bottles", "Mug in bottles"], ["gatorade 20oz", "20 oz Gatorade"], ["dr pepper in 2 liter bottles", "2-liter Dr Pepper"], ["crush syrup", "Crush in syrup"], ["pepsi 12 pack", "single 12-pack of Pepsi"], ["pepsi in glass bottles", "Pepsi in glass"]]) if (lookUp(typed).differs !== `No ${words} on this list.`) fail(typed, `says ${lookUp(typed).differs}`);

/** Manners, then the order. */
for (const hello of ["hi can you send", "hello, please send", "hafa adai can i get", "can you bring", "good morning i need"]) if (check(`${hello} eggs, milk, and 4 cases of pepsi`).lost.join() !== "eggs,milk") fail(hello, `drops the eggs: ${rows(lookUp(`${hello} eggs, milk, and 4 cases of pepsi`))}`);
/** A "no", then a plain request: all before it is left out. */
for (const typed of ["skip ice and water, give me pepsi and dr pepper", "no ice, water or tea, just pepsi and dr pepper", "hold the ice and water, send pepsi and dr pepper"]) {
  const f = check(typed);
  if (!["pepsi-20oz", "dr-pepper-20oz"].every((id) => f.hits.some((h) => h.item.id === id)) || [...f.hits, ...f.beside].some((h) => /ice|water/i.test(h.item.name))) fail(typed, rows(f));
}
for (const typed of ["where is pepsi guam", "where's pepsi guam located", "pepsi guam address"]) if (check(typed).card !== "address") fail(typed, "doesn't give the address");

/** "Show what we matched" has only what reads plainly by itself. */
for (const y of ["mug can wait a bit", "we still have mug", "the mug last time was flat somehow", "mug tastes kinda off to us", "somebody already brought mug", "mug is for someone else"]) {
  for (const typed of [`pepsi, ${y}`, `${y}, pepsi`, `pepsi only, ${y}`, `2 cases pepsi\n${y}`]) for (const { item } of [...check(typed).hits, ...check(typed).beside]) if (/Mug/.test(item.name)) fail(typed, `offers what they may not want: ${item.name}`);
}
/** And "cans only" is about everything named with it. */
for (const typed of ["pepsi, dr pepper and mug, cans only", "just cans: pepsi, dew", "strictly bottles, pepsi, dr pepper, a&w", "pepsi and dr pepper, just the bottles"]) {
  const want = /cans/.test(typed) ? "can" : "bottle";
  const f = check(typed);
  if (f.hits.length < 2 || [...f.hits, ...f.beside].some((h) => h.item.pack?.form !== want && h.item.id !== "baja-blast")) fail(typed, `isn't only ${want}s: ${rows(f)}`);
}
if (lookUp("7up and pepsi cans, no fountain").showing !== "7UP and Pepsi cans") fail("7up and pepsi cans, no fountain", `says ${lookUp("7up and pepsi cans, no fountain").showing}`);

/** And these say "no" to nothing on the list. */
for (const typed of ["no rush on 2 cases of pepsi", "pepsi but not until friday", "do you not have pepsi", "why don't you carry pepsi", "you don't have pepsi?", "out of pepsi, need 5 cases", "pepsi, free delivery?", "pepsi, not cold", "not sure how many, pepsi"]) {
  if (!check(typed).hits.some((h) => h.item.id === "pepsi-20oz")) fail(typed, "hides Pepsi, which they didn't rule out");
}

/** Two at a time: both are there, with one Ask about all of it. */
const some = PRODUCTS.filter((p) => !p.searchOnly && p.id !== "gatorade-2025");
for (const [i, a] of some.entries()) {
  const b = some[(i * 7 + 5) % some.length];
  if (a.name === b.name) continue;
  for (const typed of [`${a.name} and ${b.name}`, `${named(a)}, ${named(b)}`, `10 cases of ${named(a)} and 5 cases of ${named(b)}`]) {
    const f = check(typed);
    if (!f.several || !f.ask) fail(typed, "no Ask about all of it");
    for (const p of [a, b]) if (!f.hits.some((h) => h.item.name === p.name || (/syrup$/.test(typed) && h.item.name === `${p.name} syrup`)) && !/^10/.test(typed)) fail(typed, `leaves out ${p.name}: ${rows(f)}`);
  }
}

/** One drink's name inside another's: both are there, and neither takes the other's cases. */
const listed = PRODUCTS.filter((p) => !p.searchOnly && p.id !== "gatorade-2025");
for (const [short, long] of listed.flatMap((a) => listed.filter((b) => a.name !== b.name && ` ${b.name.toLowerCase()} `.includes(` ${a.name.toLowerCase()} `)).map((b) => [a.name, b.name]))) {
  for (const typed of [`${short} and ${long}`, `${long} and ${short}`, `${short} ${long}`, `10 cases of ${short} and ${long}`, `${long}/${short}`]) {
    const f = check(typed);
    // "Dr Pepper and Mug Root Beer syrup" is syrup for both.
    for (const name of /^10/.test(typed) ? [short] : [short, long]) if (!f.hits.some((h) => h.item.name === name || (/syrup$/.test(typed) && h.item.name === `${name} syrup`))) fail(typed, `leaves out ${name}: ${rows(f)}`);
    if (!f.several || !f.ask) fail(typed, "no Ask about all of it");
  }
}

/* ---------- Where a "no" ends ---------- */

/** "Including" and its kind carry the "no" on, with a comma or without. */
for (const [x, ...ys] of [["Pepsi", "Diet Pepsi", "Wild Cherry Pepsi", "Mug"], ["Dr Pepper", "Diet Dr Pepper", "7UP"], ["Mountain Dew", "Baja Blast", "Crush"], ["Gatorade", "Gatorade Zero", "Cool Blue"], ["Crush", "Orange Crush", "Brisk"], ["water", "Hanom", "ice"]]) {
  for (const y of ys) {
    for (const more of ["including", "incl", "incl.", "including any", "plus the", "or any", "as well as"]) {
      for (const comma of ["", ","]) {
        const typed = `no ${x}${comma} ${more} ${y}`;
        const out = (item) => new RegExp(`\\b(?:${x}|${y})\\b`, "i").test(`${item.name} ${item.id.startsWith("gatorade") ? item.detail : ""}`);
        const f = check(typed);
        for (const { item } of [...f.hits, ...f.beside]) if (out(item)) fail(typed, `offers what they ruled out: ${item.name}`);
        if (f.unsure || f.question || f.hits.length === 0) fail(typed, "shows nothing of the rest");
        for (const end of [", just 7UP please", ". Just 7UP please"]) {
          if (x === "7UP" || y === "7UP") continue;
          const then = check(typed + end);
          if (then.hits.length === 0 || [...then.hits, ...then.beside].some((h) => !h.item.name.startsWith("7UP"))) fail(typed + end, `should be only 7UP: ${rows(then)}`);
        }
      }
    }
  }
}

/** A "no" about how it comes stops at the comma, and the drinks after it are wanted. */
const BRANDS = ["pepsi", "dr pepper", "mountain dew", "mug", "7up", "a&w", "crush"];
const HOW = { cans: /cans/, bottles: /bottles/, "20 oz": /20 oz/, "20oz bottles": /20 oz/, "12 oz": /12 oz/, syrup: /syrup|bag-in-box/, bib: /syrup|bag-in-box/, fountain: /syrup|bag-in-box/, diet: /diet|zero|sugar-free/i, "sugar free": /diet|zero|sugar-free/i, "2 liter": /2-liter/ };
for (const [how, is] of Object.entries(HOW)) {
  if (how === "sugar free") continue;
  for (const [i, a] of BRANDS.entries()) {
    for (const [k, b] of BRANDS.entries()) {
      if (a === b) continue;
      const join = [" and ", " + ", " & ", " or ", ", "][(i + k) % 5];
      for (const typed of [`no ${how}, ${a}${join}${b}`, `need 20oz, no ${how}, ${a}${join}${b}`]) {
        if (/^need/.test(typed) && /20|bottles/.test(how)) continue;
        const f = check(typed);
        for (const { item } of [...f.hits, ...f.beside]) if (is.test(`${item.name} ${item.detail}`)) fail(typed, `offers what they ruled out: ${item.name}, ${item.detail}`);
        for (const word of [a, b]) {
          if (new RegExp(`\\b${RULED[word]}(?! (?:cans|bottles|syrup))`).test(f.without ?? "")) fail(typed, `says ${word} is left out, and they asked for it`);
          if (!f.unsure && !f.question && PRODUCTS.some((p) => !p.searchOnly && isNamed(p, word) && !is.test(`${p.name} ${p.detail}`)) && !f.hits.some((h) => isNamed(h.item, word))) fail(typed, `loses ${word}: ${rows(f)}`);
        }
        if (f.unsure) fail(typed, "can't tell, and it's plain");
      }
    }
  }
}

/** One in brackets ends at the bracket. */
for (const inside of ["no cans", "not cans", "not diet", "no diet", "no bottles", "no crush", "not the crush"]) {
  for (const [i, a] of ["pepsi", "dr pepper", "a&w"].entries()) {
    for (const [k, b] of ["7up", "co2", "water", "mug", "brisk", "ice"].entries()) {
      const typed = [`${a} (${inside}) and ${b}`, `${a} (${inside}), ${b}`, `${a} (${inside}) ${b}`, `5 ${a} [${inside}] & 2 ${b}`, `${a} - ${inside} - ${b}`][(i + k) % 5];
      const f = check(typed);
      const row = b === "water" ? /water/i : new RegExp(RULED[b]);
      if (!f.hits.some((h) => row.test(h.item.name)) || !f.hits.some((h) => isNamed(h.item, a))) fail(typed, `loses one: ${rows(f)}`);
    }
  }
}

/**
 * Every drink they name is shown, said to be left out, or named under "Also in your question", and nothing they left out is
 * offered. Two thousand orders made up from a list, the same ones each time.
 */
let seed = Number(process.env.SEED ?? 12);
const chance = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const one = (list) => list[Math.floor(chance() * list.length)];
const DRINKS = {
  pepsi: /^Pepsi/, "dr pepper": /^Dr Pepper/, mug: /^Mug/, "mountain dew": /^Mountain Dew/, "7up": /^7UP/, "a&w": /^A&W/, crush: /Crush/, "hawaiian punch": /^Hawaiian Punch/, brisk: /Brisk/, gatorade: /^Gatorade/, water: /water/i, ice: /ice$/i, co2: /CO2/,
  "diet dr pepper": /^Diet Dr Pepper/, tropicana: /Tropicana/, lemonade: /lemonade/i, "chamorro punch": /Chamorro Punch/,
};
const ALSO = { "dr pepper": ["dr pepper", "Dr Pepper", "Dr. Pepper"], "mountain dew": ["dew", "Mountain Dew", "mtn dew"], "7up": ["7up", "7UP", "7-up"], "a&w": ["a&w", "A&W"] };
const COMING = { pepsi: ["cans", "bottles", "syrup", "20 oz", "12 oz cans"], "dr pepper": ["cans", "bottles", "syrup"], "mountain dew": ["cans", "syrup"], mug: ["syrup"], "a&w": ["cans", "bottles"] };
let short = 0;
for (let n = 0; n < 2000; n += 1) {
  const count = 2 + Math.floor(chance() * 5);
  const pool = Object.keys(DRINKS).map((name) => [chance(), name]).sort((a, b) => a[0] - b[0]).map(([, name]) => name);
  const refused = chance() < 0.45 ? Math.floor(chance() * count) : -1;
  const goods = ["eggs", "milk", "rice", "napkins", "bread"];
  const items = pool.slice(0, count).map((name, i) => {
    const say = one(ALSO[name] ?? [name]);
    if (i === refused) return { name, no: true, text: one(["no X", "but no X", "not X", "(no X)", "without X", "skip the X", "hold the X"]).replace("X", say) };
    if (chance() < 0.12) {
      const other = goods.splice(Math.floor(chance() * goods.length), 1)[0];
      return { other, text: `${chance() < 0.4 ? "2 " : ""}${other}` };
    }
    const comes = COMING[name] && chance() < 0.3 ? ` ${one(COMING[name])}` : "";
    const amount = chance() < 0.35 ? one(["2 ", "10 cases ", "5 cs ", "a case of ", "3 cases of ", "some "]) : "";
    const but = !comes && COMING[name]?.length > 2 && chance() < 0.08 ? ` (${one(["no cans", "no bottles", "not diet", "no diet"])})` : "";
    return { name, text: `${/water|ice|co2/.test(name) ? amount.replace(/cases? of |cases |cs /, "") : amount}${say}${comes}${but}` };
  });
  const mark = one([", ", ",", ", ", " and ", " + ", " & ", "\n", "; "]);
  const order = items.reduce((text, item, i) => (i === 0 ? item.text : `${text}${item.text.startsWith("(") ? " " : i === count - 1 && mark === ", " && chance() < 0.6 ? one([" and ", ", and ", " plus "]) : mark}${item.text}`), "");
  const typed = `${one(["", "", "", "need ", "can i get ", "Hi, ", "please send "])}${order}${one(["", "", "", " please", ", thanks", " for Friday"])}`;
  const f = check(typed);
  if (f.unsure || f.question || f.doubt) continue;
  const names = [...f.hits, ...f.beside].map((h) => h.item.name);
  const said = `${f.without ?? ""} ${f.lost.join(" ")}`.toLowerCase();
  const gone = items.filter(({ name, no, other }) => !no && !said.includes(other ?? name) && !(name && names.some((row) => DRINKS[name].test(row)))).map(({ name, other }) => other ?? name);
  if (gone.length > 0) {
    short += 1;
    fail(typed, `loses ${gone.join(" and ")}: ${rows(f)}`);
  }
  for (const { name, no } of items) if (no && names.some((row) => DRINKS[name].test(row))) fail(typed, `offers what they ruled out: ${name}`);
}
console.log(`${short} of 2000 made-up orders lost a drink`);

/** Manners change nothing. */
for (const word of ["pepsi", "dr pepper", "crush", "gatorade", "ice"]) {
  for (const make of [...RULE, ...CHANGES.map((change) => (x) => change.replace("X", x))]) {
    const typed = make(word);
    const ids = (f) => [...f.hits, ...f.beside].map((h) => h.item.id).join();
    const as = ids(check(typed));
    for (const hello of ["please", "hi", "thanks,"]) if (ids(check(`${hello} ${typed}`)) !== as) fail(`${hello} ${typed}`, `isn't the same rows as without "${hello}": ${rows(lookUp(`${hello} ${typed}`))} / ${rows(lookUp(typed))}`);
  }
}
/** At either end of a "no" about one drink, two or three, and after a drink they do want. */
const BEFORE = ["please", "pls", "hi", "hi,", "thanks", "thanks,", "tnx", "for now", "this time", "today"];
const AFTER = ["please", "pls", "plz", "thanks", "tnx", "hi", "please thanks", "thank you", "ty", "salamat", "for now", "this time", "this week", "today", "on this order", "for this order", "in the order", ", thanks", ", please", ". thank you"];
let offered = 0;
let refused = 0;
for (const [a, b, c, x] of [["pepsi", "dr pepper", "crush", "mountain dew"], ["mug", "7up", "gatorade", "pepsi"], ["brisk", "pepsi", "mug", "a&w"], ["water", "ice", "7up", "dr pepper"], ["mountain dew", "hawaiian punch", "pepsi", "mug"], ["crush", "a&w", "gatorade", "7up"]]) {
  const out = (f, words) => f.hits.concat(f.beside).filter((h) => words.some((w) => named(h.item).toLowerCase().replace("mountain dew baja blast", "mountain dew").includes(w)));
  for (const [typed, words] of [[`no ${a}`, [a]], [`no ${a} or ${b}`, [a, b]], [`no ${a} and ${b}`, [a, b]], [`no ${a}, ${b} or ${c}`, [a, b, c]], [`${x}, no ${a} or ${b}`, [a, b]], [`${x}, no ${a} and ${b}`, [a, b]], [`${x} but no ${a}, ${b} or ${c}`, [a, b, c]]]) {
    const as = rows(lookUp(typed));
    for (const polite of ["", ...BEFORE.map((w) => `${w} `), ...AFTER]) {
      const all = BEFORE.some((w) => polite === `${w} `) ? polite + typed : typed + (/^[,.]/.test(polite) || !polite ? polite : ` ${polite}`);
      const f = check(all);
      refused += 1;
      offered += out(f, words).length > 0 ? 1 : 0;
      for (const h of out(f, words)) fail(all, `${f.doubt ? "Show what we matched brings up" : "shows"} ${h.item.id}`);
      if (rows(f) !== as) fail(all, `isn't the same as without the manners: ${rows(f)} / ${as}`);
    }
  }
}
console.log(`${offered} of ${refused} refusals can be brought back up`);

/** "All but these two": neither shows, in either order, and something that isn't them does. */
const PAIRED = ["pepsi", "dr pepper", "mountain dew", "crush", "a&w", "7up", "brisk", "hawaiian punch", "mug", "gatorade"];
for (const [i, y] of PAIRED.entries()) for (const z of PAIRED.slice(i + 1)) for (const [x, isX] of [["cans", /12 oz cans/], ["everything", /./], ["soda", /./]]) for (const typed of [`${x} except ${y} and ${z}`, `${x} except ${z} and ${y}`, `${x} except ${y} or ${z}`, `${x} but no ${y} and ${z}`, `${x} except the ${y} and the ${z}, please`]) {
  const f = check(typed);
  const same = [...f.hits, ...f.beside].find((h) => isNamed(h.item, y) || isNamed(h.item, z));
  if (same) fail(typed, `offers what they ruled out: ${same.item.name}`);
  if (!f.doubt && !f.why && !f.hits.some((h) => isX.test(h.item.detail))) fail(typed, `finds nothing else: ${rows(f)}`);
}

/** One "no" covers both halves, whatever word starts it and whatever kind of thing each half is. Every seventeenth of them. */
const IS = {
  pepsi: /Pepsi/, "dr pepper": /Dr Pepper/, mug: /Mug/, crush: /Crush/, "7up": /7UP/, "a&w": /A&W/, dew: /Mountain Dew/, brisk: /Brisk/, orange: /Orange/, strawberry: /Strawberry/, "fruit punch": /Fruit [Pp]unch/, "cool blue": /Cool Blue/, "lemon lime": /[Ll]emon-[Ll]ime/,
  diet: /diet|zero|sugar-free/i, zero: /diet|zero|sugar-free/i, "root beer": /Root Beer/, tea: /Tea|Brisk/, water: /[Ww]ater$/, cola: /Pepsi|[Cc]ola/, cans: /oz cans/, bottles: /oz bottles/, syrup: /syrup|bag-in-box/,
};
const printed = ({ item }) => `${item.name} ${item.pack || item.id.startsWith("gatorade") ? item.detail : ""}${item.sugarFree ? " diet" : ""}`;
const NOS = ["minus", "without", "with no", "no", "except", "but not", "but no", "hold", "hold the", "skip", "leave out", "not", "excluding", "excl.", "exc.", "ex.", "except."];
const HOSTS = {
  "": Object.keys(IS), sodas: ["pepsi", "dr pepper", "mug", "crush", "7up", "a&w", "dew", "orange", "strawberry", "diet", "zero", "root beer", "cola", "lemon lime"], cans: ["pepsi", "crush", "diet", "brisk", "orange", "root beer", "tea"],
  gatorade: ["orange", "fruit punch", "cool blue", "zero", "lemon lime"], "all gatorade": ["zero", "fruit punch", "orange"], crush: ["orange", "strawberry"], drinks: ["diet", "tea", "water", "pepsi", "cans", "bottles", "syrup"],
};
const FORM = new Set(["cans", "bottles", "syrup"]);
let pair = 0;
let halves = 0;
for (const [host, things] of Object.entries(HOSTS)) for (const no of NOS) for (const a of things) for (const b of things) for (const join of [" and ", " or ", ", ", " & ", " and the "]) {
  if (a === b || (!host && /^(?:minus|with no|but|not|exc|ex\.)/.test(no)) || (pair += 1) % 17 > 0) continue;
  // "No cans, Pepsi" stops at its comma, like the ones above.
  if (join === ", " && [a, b].some((x) => FORM.has(x))) continue;
  const typed = `${host} ${no} ${a}${join}${b}`.trim();
  const f = check(typed);
  halves += 1;
  for (const h of [...f.hits, ...f.beside]) if (IS[a].test(printed(h)) || IS[b].test(printed(h))) fail(typed, `${f.doubt ? "Show what we matched brings up" : "offers"} what they ruled out: ${printed(h)}`);
}
/** "Excl." and its kind, before each one alone. The dot doesn't end the sentence. */
for (const no of ["excl.", "excl", "exc.", "ex.", "except.", "excluding", "minus."]) for (const x of Object.keys(IS)) for (const [host, ours] of [["drinks", /./], ["pepsi, 7up and gatorade", /Pepsi|7UP|Gatorade/]]) {
  const typed = `${host} ${no} ${x}`;
  const f = check(typed);
  halves += 1;
  for (const h of [...f.hits, ...f.beside]) if (IS[x].test(printed(h))) fail(typed, `offers what they ruled out: ${printed(h)}`);
  if (f.unsure || f.hits.length === 0 || !f.hits.every((h) => ours.test(printed(h)))) fail(typed, `doesn't show the rest: ${rows(f)}`);
}
console.log(`${halves} refusals of one or two at once`);

/** One pack said once is for every drink before it, and "Pepsi cans and Dr Pepper bottles" keeps one each. */
const FORMS = { cans: /oz cans/, bottles: /oz bottles/, syrup: /syrup|bag-in-box/, "bag-in-box": /syrup|bag-in-box/ };
const FAMILY = { pepsi: /^Pepsi/, "dr pepper": /^Dr Pepper/, "mountain dew": /^Mountain Dew(?! Baja)/, "a&w": /^A&W/, mug: /^Mug/, "7up": /^7UP/ };
const sold = (name, form) => PRODUCTS.some((p) => !p.searchOnly && FAMILY[name].test(p.name) && FORMS[form].test(`${p.name} ${p.detail}`));
const ONCE = ["X K", "X, K", "X K only", "X, K only", "X only in K", "X, all in K please", "X both in K", "X K please", "X in K", "X, in K", "just X in K"];
let once = 0;
for (const form of Object.keys(FORMS)) for (const a of Object.keys(FAMILY)) for (const b of Object.keys(FAMILY)) for (const c of [undefined, ...Object.keys(FAMILY)]) {
  if (new Set([a, b, c]).size < 3 || ![a, b, c].every((name) => !name || sold(name, form))) continue;
  const lists = c ? [`${a}, ${b} and ${c}`, `${a}, ${b}, ${c}`, `2 ${a}, 3 ${b} and 1 ${c}`] : [`${a} and ${b}`, `${a}, ${b}`, `${a} ${b}`, `${a} & ${b}`, `2 ${a} and 3 ${b}`];
  for (const [i, list] of lists.entries()) for (const [k, make] of ONCE.entries()) {
    if (c && (/both/.test(make) || (once += 1) % 3 !== (i + k) % 3)) continue;
    const typed = make.replace("X", list).replace("K", form);
    const f = check(typed);
    const got = f.hits.map((h) => h.item);
    if (f.unsure || f.question || f.doubt || ![a, b, c].every((name) => !name || got.some((p) => FAMILY[name].test(p.name))) || !got.every((p) => FORMS[form].test(`${p.name} ${p.detail}`))) fail(typed, `isn't each of them in ${form}: ${rows(f)}`);
  }
}
for (const [a, how, b, other] of [["pepsi", "cans", "dr pepper", "bottles"], ["dr pepper", "bottles", "pepsi", "cans"], ["a&w", "cans", "mountain dew", "syrup"], ["mug", "syrup", "pepsi", "bottles"], ["7up", "cans", "dr pepper", "syrup"]]) for (const join of [" and ", ", ", " & ", " plus "]) {
  const typed = `${a} ${how}${join}${b} ${other}`;
  const got = check(typed).hits.map((h) => h.item);
  if (got.length !== 2 || !got.some((p) => FAMILY[a].test(p.name) && FORMS[how].test(`${p.name} ${p.detail}`)) || !got.some((p) => FAMILY[b].test(p.name) && FORMS[other].test(`${p.name} ${p.detail}`))) fail(typed, `should be one of each: ${rows(lookUp(typed))}`);
}

/** An order that ends in "just Y" is Y, and whatever was turned down before it stays out. "Just" about a no is still a no. */
const ENDS_JUST = ["too much X left over, just need Y", "no need X, just Y", "X and Y. Actually, scratch the X, just Y.", "X is out, just Y", "we're good on X, only need Y", "no X today, just want Y please", "way too much X here, only Y", "nobody touched the X, just Y", "X was a mistake last time, just Y", "strike the X, just Y"];
const NOT_JUST = ["cancel just Y", "no X, not just Y", "we're dropping one thing, just Y", "pull a few things, just X and Y", "the ones we don't want, just Y", "skip two of these, just X and Y", "everything is fine except just Y"];
for (const [i, a] of words.entries()) for (const [j, b] of words.entries()) {
  if (a === b || overlaps(a, b)) continue;
  for (const n of [0, 5]) {
    const typed = ENDS_JUST[(i + j * 3 + n) % ENDS_JUST.length].replaceAll("X", a).replaceAll("Y", b);
    const f = check(typed);
    for (const { item } of [...f.hits, ...f.beside]) if (isNamed(item, a)) fail(typed, `offers what they ruled out: ${item.name}`);
    if (f.unsure || f.question || f.doubt || !f.hits.some((h) => isNamed(h.item, b))) fail(typed, `hides the ${b} they settled on: ${rows(f)}`);
  }
  const typed = NOT_JUST[(i + j) % NOT_JUST.length].replaceAll("X", a).replaceAll("Y", b);
  for (const { item } of [...check(typed).hits, ...check(typed).beside]) if (isNamed(item, b)) fail(typed, `offers what they ruled out: ${item.name}`);
}

/** The "no" comes after the name, or in the middle of an order: what is typed, what has to be there, what never is. */
const LATE = [
  ["no thanks on A, B please", "B", "A"], ["not a fan of A. B 5 cases", "B", "A"], ["got burned on A last time. B is fine", "B", "A"], ["we're loaded with A so just the B", "B", "A"], ["we're not ordering A, we need B", "B", "A"], ["not on the A, B please", "B", "A"],
  ["A next month, just B now", "B", "A"], ["just A this week, B next week", "A", "B"], ["bacon next month, just A now", "A", ""], ["do not substitute A with B", "A", "B"], ["2 cases A, do not swap A with B", "A", "B"],
  ["A is the one I don't want. B please.", "B", "A"], ["A I don't need. B please", "B", "A"], ["A isn't what I want. B please", "B", "A"], ["A and B are off the list. What else do you have?", "", "AB"], ["A and B are a no go, send 2 cs C", "C", "AB"],
  ["A & B didn't sell, C please", "C", "AB"], ["A, B and C are out", "", "ABC"], ["A and B are sold out here, send 2 cs", "AB", ""], ["A (skip), B, C", "BC", "A"], ["B, A (skip), C", "BC", "A"], ["A or B but not C", "AB", "C"],
  ["drinks other than A", "", "A"], ["sodas besides A", "", "A"], ["any drink but A", "", "A"], ["A, make that 2 cs B only", "B", "A"], ["A + B - C", "", "C"],
  ["2 cs A, 1 cs B for our new place in Tumon. Opening Jan 15. Thanks! - Ben", "AB", ""], ["We don't have a wholesale account yet, need 5 cs A.", "A", ""], ["u got A", "A", ""], ["do yall have A", "A", ""], ["can u send A", "A", ""],
];
let late = 0;
for (const [i, a] of words.entries()) for (const [j, b] of words.entries()) {
  const c = words.slice((i + j + 3) % words.length).concat(words).find((w) => w !== a && w !== b && !overlaps(w, a) && !overlaps(w, b));
  if (a === b || overlaps(a, b)) continue;
  for (const [make, shows, hides] of LATE) {
    if (!/\bB\b/.test(make) && j !== (i === 0 ? 1 : 0)) continue;
    const by = { A: a, B: b, C: c };
    const typed = make.replace(/\b[ABC]\b/g, (letter) => by[letter]);
    const f = check(typed);
    late += 1;
    const all = [...f.hits, ...f.beside].map((h) => h.item);
    const out = [...hides].find((letter) => all.some((item) => isNamed(item, by[letter])));
    if (out) fail(typed, `offers the ${by[out]} they ruled out: ${rows(f)}`);
    const gone = [...shows].find((letter) => !f.hits.some((h) => isNamed(h.item, by[letter])));
    if (gone) fail(typed, `hides the ${by[gone]} they want: ${rows(f)}`);
    if (/Jan 15/.test(make) && f.lost.length > 0) fail(typed, `names a part that isn't one: ${f.lost.join("; ")}`);
    if (/^(?:u got|do yall|can u)/.test(make) && f.near) fail(typed, "says it only comes close");
    if (/other than|besides|but A/.test(make) && f.hits.length === 0) fail(typed, `shows nothing of the rest: ${rows(f)}`);
  }
}
console.log(`${late} with the no after the name, or beside it`);

/** A no beats a yes: asked for and then turned down, it's gone, and what they asked for beside it stays. Every two drinks, and every two flavors of one. */
const TAKEN = ["A or B but no B", "A and B, scratch B", "A and B, no B", "A and B, drop the B", "B or A but no B", "B and A, do not send B", "A, B, hold the B", "A and B but not the B please"];
const SORTS = [...words.map((w) => ["", w]), ["", "water"], ["", "ice"], ["", "tea"], ["", "lemonade"], ...["cool blue", "fruit punch", "lemon lime", "orange", "frost glacier freeze", "strawberry watermelon", "fierce blue cherry", "zero"].map((w) => ["gatorade ", w]), ["crush ", "orange"], ["crush ", "strawberry"]];
const KIND_OF = { water: /[Ww]ater$/, ice: /^Packaged ice$/, tea: /\bTea\b|\btea$|Brisk/, lemonade: /[Ll]emonade/ };
const isSort = (item, brand, w) => (brand ? item.name === (brand === "crush " ? `${w} crush` : `gatorade ${w}`).replace("lemon lime", "lemon-lime").replace(/\b[a-z]/g, (c) => c.toUpperCase()) : KIND_OF[w] ? KIND_OF[w].test(item.name) : isNamed(item, w));
let taken = 0;
let leaked = 0;
for (const [brand, a] of SORTS) for (const [other, b] of SORTS) {
  if (a === b || brand !== other || (!brand && !KIND_OF[a] && !KIND_OF[b] && overlaps(a, b)) || (/tea|brisk|cha/.test(a) && /tea|brisk|cha/.test(b)) || (/lemon/.test(a) && /lemon/.test(b))) continue;
  for (const make of TAKEN) {
    const typed = `${brand}${make.replace(/\b[AB]\b/g, (letter) => (letter === "A" ? a : b))}`;
    const f = check(typed);
    taken += 1;
    const out = [...f.hits, ...f.beside].find((h) => isSort(h.item, brand, b) && !isSort(h.item, brand, a));
    if (out) leaked += 1;
    if (out) fail(typed, `offers the ${b} they took back: ${rows(f)}`);
    // "Hanom and water, no water": Hanom is water, so it goes too.
    if (!(b === "water" && a === "hanom") && !f.hits.some((h) => isSort(h.item, brand, a))) fail(typed, `hides the ${a}: ${rows(f)}`);
  }
}
for (const typed of ["dr pepper and diet dr pepper, no diet", "dr pepper or diet dr pepper but no diet", "diet dr pepper and dr pepper, scratch the diet", "mountain dew and baja blast, no baja blast", "gatorade and gatorade zero, no zero"]) {
  const f = check(typed);
  if (f.hits.length === 0 || [...f.hits, ...f.beside].some((h) => /Diet|Baja|Zero$/.test(h.item.name))) fail(typed, `a no doesn't beat a yes: ${rows(f)}`);
}
console.log(`${leaked} of ${taken} drinks asked for and taken back still show`);

/** "Just the second one" is the second one, or nothing. */
for (const [i, a] of words.entries()) for (const [j, b] of words.entries()) {
  if (a === b || overlaps(a, b)) continue;
  for (const [make, want, not] of [["A and B, just the second one", b, a], ["A and B, only the first", a, b], ["A or B, the latter", b, a], ["2 cases A and 3 B. just the last one please", b, a], ["A, B, skip the first one", b, a]].filter((_, n) => (i + j + n) % 2 === 0)) {
    const typed = make.replace(/\b[AB]\b/g, (letter) => (letter === "A" ? a : b));
    const f = check(typed);
    if ([...f.hits, ...f.beside].some((h) => isNamed(h.item, not))) fail(typed, `offers the ${not} too: ${rows(f)}`);
    if (!f.hits.some((h) => isNamed(h.item, want))) fail(typed, `doesn't find the ${want}: ${rows(f)}`);
  }
}

/** A pack said first, or "only" said last, is how every drink named comes. After a no, the pack is still what they want and no pack of what they turned down shows. */
const SAID_FIRST = ["K only for X", "K for X", "K only: X", "only K, X", "K only, no O, X", "need K X", "X K only", "X, K only please"];
const LONG = { cans: ["cans", "12oz cans", "12 oz cans"], bottles: ["bottles", "20 oz bottles", "20 oz"], syrup: ["syrup", "bib", "5 gal bag in box", "5-gal BIB"] };
const FORM_OF = { cans: /oz cans/, bottles: /oz bottles/, syrup: /syrup|bag-in-box/ };
let first = 0;
for (const form of Object.keys(LONG)) for (const a of Object.keys(FAMILY)) for (const b of Object.keys(FAMILY)) {
  if (a === b) continue;
  const comes = (p) => FORM_OF[form].test(`${p.name} ${p.detail}`);
  const both = sold(a, form) && sold(b, form);
  for (const how of LONG[form]) {
    if (both) for (const list of [`${a} and ${b}`, `${a}, ${b}`, `${b} & ${a}`]) for (const make of SAID_FIRST) {
      if ((first += 1) % 3 && !/^K only/.test(make)) continue;
      const typed = make.replace("K", how).replace("X", list).replace("O", form === "cans" ? "bottles" : "cans");
      const f = check(typed);
      const got = f.hits.map((h) => h.item);
      if (f.unsure || f.question || f.doubt || ![a, b].every((name) => got.some((p) => FAMILY[name].test(p.name))) || ![...got, ...f.beside.map((h) => h.item)].every(comes)) fail(typed, `isn't each of them in ${form}: ${rows(f)}`);
    }
    for (const no of ["do not include", "don't include", "do not send", "do not want", "no", "without", "excluding"]) {
      const typed = `${how}, ${no} ${a} or ${b}`;
      const f = check(typed);
      first += 1;
      const all = [...f.hits, ...f.beside].map((h) => h.item);
      if (all.length === 0 || all.some((p) => FAMILY[a].test(p.name) || FAMILY[b].test(p.name) || !(comes(p) || (form === "syrup" && p.group === "fountain") || (form === "bottles" && /bottled/.test(p.name))))) fail(typed, `should be the other ${form}: ${rows(f)}`);
    }
  }
}
console.log(`${first} with the pack said first, or for all of it`);

/** Every drink they name is on the page, left out by name, or under "Also in your question", whatever stands round the order. */
const ROUND = ["Mosa's - X, Y", "Tumon Bay Mall - 12 X, 6 Y", "P.O. 4471 - 12 bx X, 6 bx Y", "PO 4471: X and Y", "funeral drinks 20 cases X and Y", "X, Y - one of each", "bar in tumon - need tonic, X, Y", "we still have X from last time, need Y", "somebody already brought X, need Y", "X, the Y last time was flat somehow", "can you drop 5 cases X and 2 Y tomorrow", "Hafa adai! X\nY\nThank you, Ben", "keep the X at your warehouse, send Y", "wedding order 3 cases X, 2 cases Y"];
let quiet = 0;
let round = 0;
for (const [i, a] of [...words, "sugar free cola", "lemonade", "water", "ice"].entries()) for (const [j, b] of [...words, "sugar free cola", "lemonade", "water", "ice"].entries()) {
  if (a === b || overlaps(a, b)) continue;
  for (const [n, make] of ROUND.entries()) {
    if ((i + j + n) % 2) continue;
    const typed = make.replace("X", a).replace("Y", b);
    const f = check(typed);
    round += 1;
    if (f.unsure || f.question) continue;
    for (const name of [a, b]) {
      const its = lookUp(name).hits.map((h) => h.item.id);
      const told = [...f.lost, f.without ?? ""].join(" ").toLowerCase();
      if (![...f.hits, ...f.beside].some((h) => its.includes(h.item.id)) && !name.split(" ").every((w) => told.includes(w.replace("free", "")))) {
        quiet += 1;
        fail(typed, `loses the ${name} without a word: ${rows(f)}`);
      }
    }
    if (n < 6 && f.doubt) fail(typed, "holds back an ordinary order");
  }
}
console.log(`${quiet} of ${round} orders lost a drink without a word`);

/**
 * Orders as people write them. "+" needs every drink named; "A" needs A and never B; "~A" may ask first, but never shows B;
 * "?" may hold the lot. C is a drink too, never one of the other two.
 */
const WRITTEN = [
  ["+", "4 cs A, 2 cs B -Joe", "4 cs A, 2 cs B - Joe", "4 cs A, 2 cs B (Joe @ Proa)", "4 cs A, 2 cs B. Thanks! -Joe at Proa", "2 cs A and B, deliver to 123 Marine Corps Dr", "A 3 B 2 C 1", "A x3 B x2", "A x4, B x2", "A qty 4, B qty 6", "A qty: 12\nB qty: 3", "A 10 B 6", "PO#4471 A 10, B 2", "A quantity 4 and B quantity 2", "A ea 5, B ea 2", "Hey, could you guys send over a couple cases of A and B to our restaurant tomorrow morning?", "2 cs A, 1 cs B for our new place in Tumon. Opening Jan 15. Thanks! - Ben", "We don't have a wholesale account yet, need 5 cs A and 2 B", "u got A or B", "do yall have A and B", "can u send A and B", "A and B are sold out here, send 2 cs", "no A left, send 4. also B", "Mosa's - 4 cs A, 2 cs B", "can you quote a case each of A, B and C"],
  ["A", "cancel the B keep the A", "nix the B, double the A", "hold the B, double the A", "5 cs A; hold B", "A, no B", "A w/o B", "5 cs A (NOT B)", "2 cs A, no B, and 2 cs C", "B is the one I don't want. A please.", "B I don't need. A please", "B isn't what I want. A please", "B and C are a no go, send 2 cs A", "B & C didn't sell, A please", "A, B (skip), C", "B (skip), A, C", "A or C but not B", "A or B but no B", "no thanks on B, A please", "not a fan of B. A 5 cases", "forget the B, send 2 A", "no B next month, just A now"],
  ["~A", "we're loaded with B so just the A", "A and B, just the first one", "A + C - B", "bin the B, A please", "make that 2 cs A only, no B"],
  ["A alone", "A, no napkins", "A, no kombucha", "2 cs A, no red bull please", "A but no coke", "A or kombucha", "can you drop 5 cases A tomorrow", "no A on the shelf, need 3 cases", "no A left, send 4", "2 cs A, deliver to 123 Marine Corps Dr"],
  ["~none", "A, B and C are out of the order", "A, B and C are out", "A and B are off the list. What else do you have?"],
];
const DISTINCT = words.filter((w) => !/^(?:diet|water|hanom)/.test(w));
let written = 0;
for (const [i, a] of DISTINCT.entries()) for (const [j, b] of DISTINCT.entries()) {
  if (a === b || overlaps(a, b)) continue;
  const c = DISTINCT.find((w, k) => k > (i * 3 + j) % DISTINCT.length && w !== a && w !== b && !overlaps(w, a) && !overlaps(w, b)) ?? DISTINCT.find((w) => w !== a && w !== b && !overlaps(w, a) && !overlaps(w, b));
  for (const [want, ...makes] of WRITTEN) for (const [n, make] of makes.entries()) {
    if (want === "A alone" && j > 1) continue;
    written += 1;
    if ((i + j + n) % 2 && want !== "A alone") continue;
    const typed = make.replace(/(?<![A-Za-z'])[ABC](?![A-Za-z'])/g, (letter) => ({ A: a, B: b, C: c })[letter]);
    const f = check(typed);
    const got = [...f.hits, ...f.beside].map((h) => h.item);
    const needs = want === "+" ? [a, b, ...(/\bC\b/.test(make) ? [c] : [])] : want.startsWith("~none") ? [] : [a, ...(/, C$|cs C$|^A or C/.test(make) ? [c] : [])];
    const never = want === "+" || want === "A alone" ? [] : want === "~none" ? [a, b] : /B and C|B & C/.test(make) ? [b, c] : [b];
    for (const name of never) if (got.some((item) => isNamed(item, name))) fail(typed, `offers the ${name}: ${rows(f)}`);
    if (want.startsWith("~") && (f.unsure || f.question || f.doubt)) continue;
    if (f.unsure || f.question || f.doubt) fail(typed, "holds back an ordinary order");
    else for (const name of needs) if (!f.hits.some((h) => isNamed(h.item, name))) fail(typed, `doesn't show the ${name}: ${rows(f)}`);
    if (want === "+" && f.lost.length > 0) fail(typed, `lists what isn't a drink: ${f.lost}`);
  }
}
/** "No cans: Pepsi, Dew" and "bottles only: Pepsi, A&W" are about every line under them. */
for (const form of Object.keys(LONG)) for (const a of Object.keys(FAMILY)) for (const b of Object.keys(FAMILY)) {
  if (a === b) continue;
  const comes = (item) => FORM_OF[form].test(`${item.name} ${item.detail}`);
  const left = (name) => PRODUCTS.some((p) => !p.searchOnly && FAMILY[name].test(p.name) && !comes(p));
  for (const typed of [`no ${form}: ${a}, ${b}`, `no ${form} ${a}, ${b}`, `no ${form}: 2 ${a}\n3 ${b}`]) {
    const f = check(typed);
    written += 1;
    if ([...f.hits, ...f.beside].some((h) => comes(h.item))) fail(typed, `offers ${form}: ${rows(f)}`);
    if (f.unsure || f.doubt || (!f.question && [a, b].some((name) => left(name) && !f.hits.some((h) => FAMILY[name].test(h.item.name))))) fail(typed, `doesn't show the others: ${rows(f)}`);
  }
}
console.log(`${written} written as people write them`);
for (const [typed, ...ids] of [
  ["gatorade only: orange, cool blue", "gatorade-orange", "gatorade-cool-blue"],
  ["crush only: orange, strawberry", "orange-crush-cans", "strawberry-crush-cans"],
  ["gatorade except orange", "gatorade", "gatorade-2025", "gatorade-cool-blue", "gatorade-fruit-punch", "gatorade-lemon-lime", "gatorade-frost-glacier-freeze", "gatorade-frost-glacier-cherry", "gatorade-zero"],
  ["crush, not the ones with strawberry", "orange-crush-cans"],
  ["can you quote a case each of orange, cool blue and fruit punch gatorade", "gatorade-orange", "gatorade-cool-blue", "gatorade-fruit-punch"],
  ["no 20 oz pepsi, just 12 oz", "pepsi-cans"],
  ["all the crush but the strawberry one", "orange-crush-cans"],
  ["all gatorade cept orange", "gatorade", "gatorade-2025", "gatorade-cool-blue", "gatorade-fruit-punch", "gatorade-lemon-lime", "gatorade-frost-glacier-freeze", "gatorade-frost-glacier-cherry", "gatorade-zero"],
  ["a&w qty 4 (20 oz)", "aw-root-beer-20oz"],
  ["no diet: pepsi, dr pepper", "pepsi-20oz", "pepsi-cans", "pepsi-bib", "dr-pepper-20oz", "dr-pepper-cans", "dr-pepper-bib"],
  ["no cans: pepsi, dew, a&w", "pepsi-20oz", "pepsi-bib", "dew-bib", "aw-root-beer-20oz"],
]) {
  const f = check(typed);
  const got = f.hits.map((h) => h.item.id).filter((id) => ids.length < 5 || !/^gatorade/.test(id) || ids.includes(id));
  if (f.unsure || f.question || f.doubt || got.length === 0 || got.some((id) => !ids.includes(id)) || (ids.length < 7 && got.length !== ids.length)) fail(typed, `should be ${ids}: ${rows(f)}`);
}

/** An everyday word a letter from a drink isn't that drink. The kit's own list of them is the longer one. */
const EVERYDAY = "rush back order need pick case week fresh stock truck dock store price quote late soon open close large small light dark clean clear free extra same usual morning party school".split(" ");
const MORE = (readFileSync(join(here, "../../kit/plain.ts"), "utf8").match(/const MORE =([\s\S]*?);\n/)?.[1].match(/[a-z]+/g) ?? []);
if (MORE.length < 100) fail("the kit's everyday words", "aren't where they were");
for (const word of new Set([...EVERYDAY, ...MORE])) for (const typed of [`${word} pepsi`, `pepsi, ${word}`]) {
  const f = check(typed);
  // "Pepsi Light" is what a diet one is called in some places.
  for (const { item } of [...f.hits, ...f.beside]) if (!/Pepsi/.test(item.name) && word !== "light" && !lookUp(word).exact) fail(typed, `reads "${word}" as ${item.name}`);
}

/** "Sugar-free" after a "no" is a kind of drink, like "diet". On its own it is still a question for us. */
for (const x of ["", "pepsi", "dr pepper", "fountain syrups", "cans", "gatorade"]) for (const no of ["no sugar-free", "no sugar free", "no sugarfree", "but no sugar-free", "not sugar-free", "no sugar-free please", "without sugar-free", "no diet or sugar-free", "no zero or sugar-free"]) {
  if (!x && /^but/.test(no)) continue;
  const typed = `${x} ${no}`.trim();
  const f = check(typed);
  const same = [...f.hits, ...f.beside].find((h) => /diet|zero|sugar-free/i.test(h.item.name));
  if (same) fail(typed, `offers what they ruled out: ${same.item.name}`);
  if (f.unsure || f.hits.length === 0 || !/diet|sugar-free/.test(f.without ?? "")) fail(typed, `doesn't say the sugar-free ones are out: ${rows(f)}`);
}
for (const typed of ["sugar free", "sugar-free", "no sugar", "diabetic", "no caffeine", "something sugar free", "sugar free please"]) if (!check(typed).unsure) fail(typed, `answers a question about sugar: ${rows(lookUp(typed))}`);

/** One letter dropped, doubled or swapped still finds the drink. These few are another word, or too short to tell. */
const SHORT = new Set("tmn dew|mn dew|mtn ew|mtn dw|a&ww root beer|ug root beer|mg root beer|mu root beer|ug|mg|mu|7p|risk|chamorro hca|chamorro ca|chamorro cah|chamorro ch|ce|cie|ie|iec|icee|o2|oc2|c2|rush|pepsi coal|sugar free coal|lipton risk lemon|risk raspberry|code rd|code reed".split("|"));
const SPELLED = ["pepsi", "pepsi cola", "dr pepper", "diet dr pepper", "mountain dew", "mtn dew", "baja blast", "mountain dew baja blast", "a&w root beer", "root beer", "mug root beer", "mug", "7up", "crush", "orange crush", "strawberry crush", "hawaiian punch", "lipton brisk lemon", "brisk", "brisk raspberry", "lipton", "gatorade", "gatorade zero", "cool blue", "fruit punch", "lemon lime", "glacier freeze", "fierce blue cherry", "strawberry watermelon", "tropicana", "tropicana fruit punch", "chamorro punch", "chamorro cha", "chamorro tea", "hanom water", "hanom", "drinking water", "water", "ice", "lemonade", "sugar free cola", "co2", "diet pepsi", "code red", "wild cherry pepsi"];
for (const name of SPELLED) {
  const want = new Set(lookUp(name).hits.slice(0, 3).map((h) => h.item.id));
  const slips = new Set();
  for (let i = 0; i < name.length; i += 1) {
    if (!/[a-z]/.test(name[i])) continue;
    slips.add(name.slice(0, i) + name.slice(i + 1)).add(name.slice(0, i) + name[i] + name.slice(i));
    if (/[a-z]/.test(name[i + 1] ?? "")) slips.add(name.slice(0, i) + name[i + 1] + name[i] + name.slice(i + 2));
  }
  for (const typed of slips) {
    if (typed === name || SHORT.has(typed)) continue;
    const f = check(typed);
    if (f.unsure || f.doubt || ![...f.hits, ...f.beside].some((h) => want.has(h.item.id))) fail(typed, `one letter off, and it isn't found: ${rows(f)}`);
  }
}

/** Who is asking isn't something to send. */
for (const who of ["Aloha", "Hafa adai", "Hafa adai!", "Buenas", "Good morning", "Hi Joe", "this is Joe", "This is Joe from the cafe", "Joe here", "my name is Maria", "it's Maria from the store"]) for (const typed of [`${who}, pepsi and mug`, `${who}. Need pepsi and eggs`, `pepsi and mug. ${who}`]) if (/eggs/.test(typed) ? check(typed).lost.join() !== "eggs" : check(typed).lost.length > 0) fail(typed, `names who is asking: ${rows(lookUp(typed))}`);
for (const typed of ["pepsi and mug, thanks, Joe", "pepsi and mug\nThanks,\nMaria"]) if (check(typed).lost.length > 0) fail(typed, `names who is asking: ${rows(lookUp(typed))}`);

/* ---------- Common words that aren't drinks ---------- */

for (const word of readFileSync(join(here, "search.words.txt"), "utf8").replace(/^\/\/.*/, "").split(/\s+/).filter(Boolean)) {
  const f = check(word);
  if (f.hits.length > 0 || f.beside.length > 0) fail(word, `a common word brings up ${f.hits[0]?.item.id ?? f.beside[0].item.id}`);
}

/* ---------- Anything a phone can type ---------- */

/** Long enough that a box with a limit would cut it short. */
const ORDER = Array.from({ length: 24 }, (_, i) => `${i + 2} cases of ${["Pepsi 20 oz", "Mug syrup", "Brisk raspberry", "eggs & milk", "Hafa Adai rice (50 lb)", "Diet Dr Pepper"][i % 6]} for the ${["Tumon", "Dededo", "Hagåtña", "Sånta Rita"][i % 4]} store by 9:30`).join(",\n");
if (ORDER.length < 1200) fail("the long order", `is only ${ORDER.length} characters`);
const ODD = ["🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷", "%", "%E0%A4%A", "(((", "[a-", "\\", "\\d+", "$&", "<b>pepsi</b>", "constructor", "__proto__", "toString", "hasOwnProperty", "valueOf", "undefined", "null", "NaN", "0", "-1", "\u200b", "\ud83c", "ñ", "Sånta Rita", "ペプシ", "펩시", "百事可乐", "x".repeat(3000), "pepsi ".repeat(500).trim(), "🥤".repeat(400), ORDER];
for (const odd of ODD) {
  for (const typed of [odd, `${odd} pepsi`, `pepsi ${odd}`, `${odd}, ${odd}`, `  ${odd}  `]) {
    try {
      check(typed);
    } catch (e) {
      fail(typed.slice(0, 60), `stops the search: ${e.message}`);
    }
  }
}

/* ---------- Plain words for an order never hold the rows back ---------- */

const WHY = ["for our quinceanera", "for a robotics club", "for typhoon season", "for the soccer kids in Dededo", "by Friday morning please", "how much is a case", "do you still carry it", "for my food truck in Tumon", "same as last month", "delivered to our warehouse"];
for (const p of some) for (const why of WHY) if (check(`${named(p)} ${why}`).doubt) fail(`${named(p)} ${why}`, "holds back an ordinary search");

/* ---------- Exact packs, coolers, store names, and yes and no by drink ---------- */

/** Exactly these rows, in any order, and nothing offered beside them unless `beside` says so. */
const PEPSI = "pepsi-20oz pepsi-cans pepsi-bib";
const DOCTOR = "dr-pepper-20oz dr-pepper-cans dr-pepper-bib";
const DEW_ROWS = "dew-cans dew-bib";
const AW = "aw-root-beer-20oz aw-root-beer-cans";
const TWO_GATORADES = "gatorade gatorade-2025";
const WATERS = "sealed-water drinking-water hanom-water";
const NOT_BLUE = "gatorade-fruit-punch gatorade-lemon-lime gatorade-orange gatorade-frost-glacier-freeze gatorade-frost-glacier-cherry gatorade-strawberry-watermelon gatorade-zero";
const EXACTLY = [
  // Exact packs only: nothing beside, and nothing near.
  { is: "dr-pepper-cans", strict: true, typed: ["Dr Pepper cans, no substitutes", "Dr Pepper cans, no substitutions", "Dr Pepper cans, no subs", "Dr Pepper cans, no alternatives", "Dr Pepper cans, exact only", "dr pepper cans exact match only", "Dr Pepper cans no substitutes please", "no substitutes: Dr Pepper cans", "Dr Pepper cans. No alternatives please.", "dr pepper cans (no subs)", "Dr Pepper cans - no swaps", "Dr Pepper cans, please do not substitute", "dr pepper cans, don't sub", "Dr Pepper cans, no replacements", "dr pepper cans without substitutions", "exact match only, dr pepper cans"] },
  { is: "", strict: true, differs: "No 2-liter Pepsi on this list.", typed: ["Pepsi 2L no substitutes", "Pepsi 2L, no alternatives", "pepsi 2 liter, exact only", "2 liter pepsi no subs", "no substitutions, pepsi 2L", "Pepsi 2 L, do not substitute", "pepsi 2 liter exact match only please", "Pepsi 2-liter, no swaps"] },
  { is: "pepsi-cans", strict: true, typed: ["pepsi cans no swaps please", "2 cases pepsi cans, no alternatives", "pepsi cans, exact items only", "pepsi 12 oz cans, no subs at all"] },
  { is: "pepsi-cans mug-bib", strict: true, typed: ["pepsi cans and mug, no substitutes", "pepsi cans, mug syrup. no subs"] },
  { is: "mug-bib", strict: true, typed: ["pepsi 2L and mug syrup, no substitutes", "mug syrup, pepsi 2 liter, no alternatives please"] },
  // Each pack belongs to its own drink.
  { is: "pepsi-cans dr-pepper-20oz", typed: ["Pepsi cans, not bottles, and Dr Pepper bottles, not cans", "pepsi cans not bottles and dr pepper bottles not cans", "pepsi in cans not bottles, dr pepper in bottles not cans", "Pepsi cans, no bottles, Dr Pepper bottles, no cans", "Dr Pepper bottles, not cans, and Pepsi cans, not bottles", "Pepsi 12 oz cans, not bottles; Dr Pepper 20 oz bottles, not cans", "pepsi cans (not bottles), dr pepper bottles (not cans)", "2 cs pepsi cans not bottles, 3 cs dr pepper bottles not cans", "Pepsi cans, not bottles. Dr Pepper bottles, not cans."] },
  { is: "pepsi-20oz aw-root-beer-cans", typed: ["pepsi bottles, not cans, and a&w cans, not bottles"] },
  { is: "dew-bib aw-root-beer-20oz", typed: ["dew syrup, not cans, a&w bottles, not cans"] },
  // "Just cans" covers the whole order.
  { is: "pepsi-cans dew-cans dr-pepper-cans", beside: "diet-dr-pepper-cans", typed: ["no bottles please just cans, pepsi dew and dr pepper", "no bottles please, just cans: pepsi, dew and dr pepper", "no bottles just cans pepsi, dew, dr pepper", "no bottles, cans only, pepsi, dew, dr pepper", "pepsi, dew and dr pepper cans, no bottles", "just cans no bottles, pepsi dew and dr pepper", "no bottles pls only cans. pepsi, dew, dr pepper", "no bottles, only cans for pepsi, dew and dr pepper"] },
  { is: "pepsi-cans dew-cans", typed: ["no bottles, cans only pepsi, dew", "no bottles just cans, pepsi and dew", "no syrup just cans, pepsi and dew", "no bottles, cans only: 2 pepsi, 3 dew"] },
  { is: "pepsi-20oz dr-pepper-20oz", typed: ["no cans just bottles, pepsi and dr pepper", "no cans, bottles only: pepsi, dr pepper", "no cans please just bottles pepsi and dr pepper"] },
  // Water is named, so it's shown.
  { is: `${WATERS} ${TWO_GATORADES}`, typed: ["no sodas just water and gatorade", "no soda just water and gatorade", "no sodas, just water and gatorade", "no soda only gatorade and water", "no sodas please, just gatorade and water", "no pop just water and gatorade", "no soft drinks just water and gatorade", "no more soda, just water and gatorade"] },
  { is: `${WATERS} brisk-lemon-cans brisk-raspberry chamorro-cha`, typed: ["no soda just water and tea", "no sodas, just tea and water", "no soda only water and tea"] },
  { is: `ice ${WATERS}`, typed: ["no soda just water and ice", "no sodas only ice and water"] },
  // A store's name isn't a no.
  { is: "pepsi-cans", typed: ["10 cases pepsi cans deliver to Pay-Less Supermarkets Maite", "10 cases pepsi cans deliver to Pay-Less Maite", "pepsi cans for payless", "pepsi cans for Pay-Less Supermarket", "Pay-Less Markets needs pepsi cans", "deliver pepsi cans to pay-less mangilao", "pepsi cans, circle k harmon", "circle k needs pepsi cans", "Circle K Tumon: pepsi cans", "pepsi cans for circle k"] },
  { is: "pepsi-20oz", typed: ["circle k tamuning pepsi 20 oz", "pepsi 20 oz for Circle K Dededo", "Hi this is Circle K, need pepsi 20 oz", "pepsi 20 oz deliver to No Ka Oi Grill"] },
  { is: "pepsi-bib", typed: ["Never Forget cafe needs 2 pepsi bib", "Never Forget Cafe needs 2 pepsi bib", "never forget cafe needs 2 pepsi bib", "Nothing Fancy Diner wants 2 pepsi bib", "Less Is More Cafe is ordering 2 pepsi bib", "2 pepsi bib deliver to Never Forget Cafe", "2 pepsi bib for No Name Bar", "Last Stop Grill needs 2 pepsi bib", "Drop Zone Cafe needs 2 pepsi bib", "2 pepsi bib to Never Forget Cafe please"] },
  // Still a no, whatever comes after it.
  { out: "Mug", typed: ["No Mug, Joe's Cafe needs pepsi", "no mug for the cafe, pepsi please", "Joe's Cafe needs pepsi, no mug", "never mug, pepsi", "No One Needs Mug, pepsi please", "nobody needs mug, send pepsi", "Pay-Less needs pepsi, no mug", "circle k: pepsi, not mug"] },
  // Get rid of, and swaps.
  { is: `${PEPSI} ${TWO_GATORADES}`, without: "Mountain Dew", typed: ["get rid of the mtn dew, add pepsi and gatorade", "get rid of mountain dew, add pepsi and gatorade", "please get rid of the dew and add pepsi and gatorade", "getting rid of the mountain dew, need pepsi and gatorade", "Get rid of the mtn dew. Add pepsi and gatorade.", "remove the mtn dew, add pepsi and gatorade", "get rid of the mountain dew, send pepsi and gatorade", "add pepsi and gatorade, get rid of the mtn dew"] },
  { is: AW, without: "7UP", typed: ["7up isn't moving, swap it for a&w", "7up is not selling, swap it for a&w", "the 7up isn't selling, replace it with a&w", "7up isnt moving so switch it to a&w"] },
  { is: PEPSI, without: "Mug", typed: ["pepsi instead of mug", "instead of mug, pepsi", "instead of mug can we get pepsi", "swap mug for pepsi", "replace mug with pepsi", "no mug, pepsi instead", "no mug; pepsi instead please", "switch from mug to pepsi", "no more mug, pepsi instead", "mug next month, pepsi now", "pepsi, mug not till friday", "pepsi, mug not until next week", "I'm good on mug, just the pepsi", "pepsi only, the kids wont drink mug", "pepsi please, customers don't buy mug", "pepsi, nobody drinks mug", "get rid of the mug, add pepsi"] },
  // Yes and no, drink by drink.
  { is: PEPSI, without: "Mug", typed: ["mug(no) pepsi(yes)", "mug: no pepsi: yes", "mug=no pepsi=yes", "mug no pepsi yes", "mug: no, pepsi: yes", "pepsi: yes, mug: no", "pepsi yes mug no", "Mug - no\nPepsi - yes", "mug (no), pepsi (yes)"] },
  { is: `${PEPSI} ${DEW_ROWS}`, without: "Mug", beside: "baja-blast", typed: ["w/o mug: pepsi 2, dew 2", "no mug: pepsi, dew", "without mug: pepsi and dew", "pepsi: yes, mug: no, dew: yes"] },
  // For the cooler.
  { is: "14 rows", typed: ["cooler drinks", "vending machine drinks", "drinks for the cooler", "drinks for our cooler", "sodas for the vending machine", "need drinks for our vending machine", "drinks for the fridge", "cooler sodas", "stock our cooler with drinks", "looking for cooler drinks"] },
  { is: `pepsi-20oz pepsi-cans dr-pepper-20oz dr-pepper-cans ${AW} orange-crush-cans`, beside: "diet-dr-pepper-cans", typed: ["want to stock our cooler with Pepsi, Dr Pepper, A&W, and Orange Crush", "need to stock the cooler with pepsi, dr pepper, a&w and orange crush", "cooler drinks: pepsi, dr pepper, a&w, orange crush", "pepsi, dr pepper, a&w and orange crush for our cooler", "fill our vending machine with pepsi, dr pepper, a&w, orange crush", "for the cooler: pepsi, dr pepper, a&w, orange crush", "restock our cooler: pepsi, dr pepper, a&w, orange crush", "vending machine: pepsi, dr pepper, a&w, orange crush", "drinks for the cooler: pepsi, dr pepper, a&w, orange crush"] },
  { is: "pepsi-20oz pepsi-cans", typed: ["pepsi for the cooler", "pepsi for our vending machine", "pepsi to go in the fridge", "stocking our cooler with pepsi"] },
  { is: "14 rows", without: "Gatorade", typed: ["cooler drinks, no gatorade", "cooler drinks but no gatorade", "cooler drinks except gatorade", "vending drinks, no gatorade"] },
  { is: "13 rows", without: "diet and sugar-free drinks", typed: ["vending drinks but nothing diet", "cooler drinks, nothing diet", "drinks for the cooler but no diet"] },
  // The one that comes by the 12-pack is the diet one.
  { is: "dr-pepper-cans diet-dr-pepper-cans", ordered: true, near: true, typed: ["dr pepper 12 pack", "dr pepper 12-pack", "dr pepper 12pk", "12 pack dr pepper", "12 pack of dr pepper", "Dr. Pepper 12 packs", "dr pepper cans 12 pack", "a 12 pack of dr pepper", "dr pepper twelve pack"] },
  { is: "diet-dr-pepper-cans", typed: ["diet dr pepper 12 pack", "diet dr pepper two 12-packs"] },
  // No blue Gatorade: the two named blue go, and we say we can't tell about the rest.
  { is: NOT_BLUE, untold: "colors", without: "Cool Blue and Fierce Blue Cherry", typed: ["gatorade no blue", "gatorade not blue", "gatorade any flavor but blue", "any flavor but blue", "gatorade, no blue", "gatorade, not the blue", "gatorade but not blue", "gatorade except blue", "gatorade without the blue ones", "gatorade, hold the blue", "gatorade, any flavor except blue", "gatorade every flavor but blue", "no blue gatorade, any other flavor", "gatorade no blue please"] },
  // Spelled wrong.
  { is: "hawaiian-punch-cans", typed: ["hawian punch", "hawain punch", "hawaian punch", "hawiian punch", "hawaiin punch", "hawayan punch", "2 cases hawian punch", "Hawian Punch cans", "hawiaan punch"] },
  { is: "baja-blast", typed: ["bajablast", "baja-blast", "bahja blast", "BajaBlast", "mtn dew bajablast"] },
  { is: "wild-cherry", beside: "pepsi-bib", typed: ["cheery pepsi", "chery pepsi", "cherrie pepsi", "cherry pepsi"] },
  // The "no" is one drink, and the list after it is the order.
  { is: `${TWO_GATORADES} ${PEPSI}`, without: "Crush", typed: ["no crush: gatorade, pepsi", "no crush: gatorade and pepsi", "without crush: gatorade, pepsi", "skip the crush: gatorade, pepsi"] },
  { is: "brisk-lemon-cans brisk-raspberry chamorro-cha", untold: "sweet", typed: ["iced tea unsweetened", "unsweetened iced tea", "unsweet tea", "tea, unsweetened", "iced tea, not sweetened", "unsweetened tea", "un-sweetened iced tea", "ice tea unsweet"] },
  { is: DOCTOR, without: "Pepsi", typed: ["dr pepper only, the kids wont drink pepsi", "dr pepper only, the kids won't drink pepsi", "dr pepper only, my kids don't like pepsi", "dr pepper only, customers dont buy pepsi", "dr pepper only because the kids wont drink pepsi", "just dr pepper, the kids won't drink pepsi", "dr pepper only. They don't drink pepsi.", "dr pepper only, kids hate pepsi"] },
  { is: PEPSI, without: "Mug", typed: ["take mug off, put pepsi on", "take the mug off and put pepsi on", "put pepsi on, take mug off", "take mug off, put pepsi on please"] },
  { is: "pepsi-cans dr-pepper-cans", beside: "diet-dr-pepper-cans", typed: ["get rid of all the syrup, cans only from now on: pepsi, dr pepper", "remove the syrup, cans only: pepsi, dr pepper", "no syrup, only cans from now on: pepsi, dr pepper"] },
  // What was left out, by the name on the list.
  { without: "Mountain Dew", typed: ["no mtn dew", "no mtn due", "no mountain due", "no mountain dew", "no mt dew", "no dew", "dont want mtn dew", "everything but mtn due", "skip the mountain due"] },
  { without: "Mountain Dew and A&W", typed: ["dont want mountain due or a&w", "no mtn dew or a&w", "no mtn due or a&w", "no mountain dew or a&w", "no mountain due or a & w", "everything except mtn dew and a&w"] },
  { without: "Dr Pepper", typed: ["no dr peper", "no dr. pepper", "no doctor pepper", "no dr peppr"] },
  // The first words say what it's for.
  { is: `hawaiian-punch-cans brisk-lemon-cans ice ${WATERS}`, typed: ["need drinks for fiesta this weekend: 5 cases Hawaiian Punch, 3 cases Brisk Lemon, 4 bags ice and water", "need drinks for our fiesta: 5 cases Hawaiian Punch, 3 cases Brisk Lemon, 4 bags ice and water", "drinks for fiesta - 5 cases Hawaiian Punch, 3 cases Brisk Lemon, 4 bags ice and water", "Need drinks for the village fiesta. 5 cases Hawaiian Punch, 3 cases Brisk Lemon, 4 bags ice and water"] },
  { is: `${PEPSI} mug-bib`, typed: ["drinks for our party, pepsi and mug", "drinks for our party: pepsi and mug", "drinks for our party pepsi and mug", "need drinks for a wedding, pepsi and mug", "sodas for the church fiesta: pepsi, mug", "we need drinks for our office party, pepsi and mug", "drinks for my daughter's birthday, pepsi and mug", "looking for drinks for graduation: pepsi and mug", "beverages for fiesta on saturday, pepsi, mug"] },
  // Who is asking, who to ask for, and when to call.
  { is: "pepsi-20oz pepsi-cans", lost: "", typed: ["2 cs pepsi, call before delivery - ask for Joe", "2 cs pepsi, call before delivery", "2 cs pepsi before Friday", "5 cs pepsi. Invoice to Joe's Diner", "circle k tamuning pepsi 2 cs", "2 cs pepsi, no substitutes"] },
  { is: PEPSI, typed: ["im a private chef need 2 pepsi", "I'm a private chef, need 2 pepsi", "we're a small cafe and need pepsi", "its joe at the grill, need 2 pepsi"] },
  // Flavors taken off one by one, and one pack or one flavor for all of it.
  { is: "gatorade-cool-blue gatorade-fruit-punch gatorade-lemon-lime gatorade-frost-glacier-freeze gatorade-strawberry-watermelon gatorade-zero", without: "orange drinks and cherry drinks", typed: ["Gatorade, exclude Orange and the two cherry flavors", "Gatorade, exclude orange and both cherry flavors", "gatorade no orange and no cherry", "Gatorade exclude orange and cherry"] },
  { is: "gatorade-fruit-punch", typed: ["Gatorade, no orange or blue, only fruit punch", "gatorade no orange or blue just fruit punch", "Gatorade, not blue, just the fruit punch please"] },
  { is: "dr-pepper-20oz", typed: ["Dr Pepper but no cans please just 20oz bottles", "dr pepper, no cans, just the 20 oz bottles", "dr pepper no cans or syrup, only 20oz bottles"] },
  { is: `${PEPSI} ${DEW_ROWS}`, beside: "baja-blast", typed: ["Besides Pepsi we also need Dew", "besides pepsi we need dew too", "besides pepsi we need dew as well", "Pepsi if you have it, if not Dew", "Dew if no Pepsi"] },
  { without: "Pepsi", typed: ["besides pepsi what do you have", "besides pepsi, what else do you have"] },
  { is: "16 rows", without: "diet and sugar-free drinks", typed: ["Soda for a birthday, about 50 kids, no diet"] },
  { is: "31 rows", without: "Mountain Dew", typed: ["Feeding 80 guys Friday, no Mountain Dew please", "feeding 80 guys, no dew"] },
  { is: "pepsi-cans dr-pepper-cans aw-root-beer-cans dew-cans diet-dr-pepper-cans 7up-cans hawaiian-punch-cans brisk-lemon-cans", typed: ["All cans but no orange or strawberry", "all cans, no orange or strawberry"] },
  { is: "pepsi-20oz dr-pepper-20oz", lost: "Mountain Dew", typed: ["only bottles: pepsi, dew, dr pepper", "pepsi, dew, dr pepper, bottles only", "just pepsi, dew and dr pepper bottles"] },
  { is: "pepsi-cans dr-pepper-cans", without: "diet and sugar-free drinks", typed: ["no more diet stuff, just regular pepsi and dr pepper cans", "no diet, just regular pepsi and dr pepper cans"] },
  { is: "pepsi-20oz dr-pepper-20oz aw-root-beer-20oz aw-root-beer-cans", typed: ["5cs pepsi 20z, 3cs dp 20z, 2cs a&w"] },
  { is: "7up-20oz", typed: ["7up but no cans please just bottles", "7up, bottles only"] },
];
for (const { is, typed, beside = "", strict, differs, without, untold, lost, near, ordered, out } of EXACTLY) for (const text of typed) {
  const f = check(text);
  const got = f.hits.length > 12 ? `${f.hits.length} rows` : f.hits.map((h) => h.item.id).join(" ");
  const sorted = (ids) => ids.split(" ").filter(Boolean).sort().join(" ");
  if (is !== undefined && (ordered ? got !== is : sorted(got) !== sorted(is))) fail(text, `is ${rows(f)}, and should be ${is || "no rows"}`);
  if (is !== undefined && !is.endsWith("rows") && sorted(f.beside.map((h) => h.item.id).join(" ")) !== sorted(beside)) fail(text, `offers ${f.beside.map((h) => h.item.id).join(" ") || "nothing"} beside it, and should offer ${beside || "nothing"}`);
  if (!out && (f.doubt || f.question || (is !== "" && f.unsure))) fail(text, `is held back: ${rows(f)}`);
  if (strict && (!f.strict || f.near)) fail(text, "offers what is near when they want an exact match");
  if (differs && f.differs !== differs) fail(text, `says "${f.differs}", and should say "${differs}"`);
  if (without && f.without !== without) fail(text, `says we left out "${f.without}", and should say "${without}"`);
  if (untold && f.untoldOf !== untold) fail(text, "doesn't say what we can't tell");
  if (lost !== undefined && f.lost.join("; ") !== lost) fail(text, `lists "${f.lost.join("; ")}" as not found`);
  if (!!near !== !!f.near) fail(text, f.near ? "calls an exact match only close" : "doesn't say these are only close");
  if (out && [...f.hits, ...f.beside].some((h) => h.item.name.startsWith(out))) fail(text, `shows ${out}, which they turned down`);
}
/** The cooler itself is for a person, and "no blue dye" is about what's in it. */
for (const text of ["cooler", "can we get a cooler", "do you rent coolers", "our cooler is broken", "need a new vending machine"]) if (check(text).hits.length > 0) fail(text, `is about the cooler, and shows ${rows(lookUp(text))}`);
for (const text of ["gatorade no blue dye", "no blue 1", "gatorade without blue food coloring"]) if (check(text).hits.length > 0) fail(text, `is about a dye, and shows ${rows(lookUp(text))}`);

/* ---------- Both, last time, how many people, and one pack or flavor for all of it ---------- */

/** Drinks that share no word with each other, so a "no" to one leaves the other. */
const PLAIN = ["pepsi", "dr pepper", "mountain dew", "a&w", "7up", "crush", "hawaiian punch", "brisk", "gatorade", "mug", "tropicana", "hanom", "ice"];
const SAID = { "dr pepper": ["Dr Pepper", "dr pepper"], "mountain dew": ["Dew", "mtn dew"], pepsi: ["Pepsi"], gatorade: ["Gatorade", "gatorades"] };
const rowsOf = (f) => [...f.hits, ...f.beside].map((h) => h.item);
const isA = (item, x) => (x === "ice" ? item.id === "ice" : isNamed(item, x));
const both = [
  "besides A we also need B", "Besides A we need B too", "besides the A we need B as well", "besides A i also want B", "Besides A, we also need B", "aside from A we also need B", "in addition to A we need B", "hi, besides A we need B also",
  "A if you have it, if not B", "A if you have it. If not, B", "A if you got it, otherwise B", "B if no A", "B if there's no A",
];
const onlyB = [
  "last time A, this time B", "last week 2 cs A, this week 3 cs B", "A last time, B this time", "last month we got A, this month B", "last order was A, this order B", "last time we had A, this time we want B", "Last time A. This time B please", "last time A this time B",
  "do not include A with my B", "don't include A with my B", "do not send any A with our B", "please don't put A in my B", "the customers dont like A, send B", "nobody buys A, send B", "B, exclude A", "exclude A from my order, need B", "B, excluding A",
  "got A, wanted B", "we got A but wanted B", "you sent us A, we ordered B", "A is no longer needed, send B", "A no longer needed. Need B", "5 cs B, A later", "5 cases B, A next week", "2 cs B. A later",
];
const people = [
  "Soda for a birthday, about 50 kids, no A", "Feeding 80 guys Friday, no A please", "drinks for 30 people, no A", "drinks for about 100 guests, no A", "party of 40 people, no A", "sodas for a fiesta, 200 people, no A", "we're feeding 60 staff on saturday, no A",
  "need drinks for a wedding, around 150 guests, without A", "drinks for the team, 25 players, no A", "expecting 80 people, no A please",
];
for (const a of PLAIN) {
  for (const make of people) {
    const typed = make.replaceAll("A", a);
    const f = check(typed);
    if (f.unsure || f.doubt || f.question || f.hits.length < 5) fail(typed, `is held back: ${rows(f)}`);
    if (rowsOf(f).some((item) => isA(item, a))) fail(typed, `offers what they ruled out: ${rows(f)}`);
    if (f.lost.length > 0) fail(typed, `lists "${f.lost.join("; ")}" as something to buy`);
  }
  for (const b of PLAIN) {
    if (a === b) continue;
    for (const x of SAID[a] ?? [a]) for (const y of (SAID[b] ?? [b]).slice(0, 1)) {
      const put = (make) => make.replace(/\b[AB]\b/g, (w) => (w === "A" ? x : y));
      for (const typed of both.map(put)) {
        const f = check(typed);
        for (const one of [a, b]) if (!f.hits.some((h) => isA(h.item, one))) fail(typed, `leaves out ${one}, and they want both: ${rows(f)}`);
        if (f.without || f.doubt) fail(typed, `turns one of them down: ${rows(f)}`);
      }
      for (const typed of onlyB.map(put)) {
        const f = check(typed);
        if (rowsOf(f).some((item) => isA(item, a))) fail(typed, `offers what they ruled out: ${rows(f)}`);
        if (f.doubt || !f.hits.some((h) => isA(h.item, b))) fail(typed, `leaves out ${b}, which they asked for: ${rows(f)}`);
      }
    }
  }
}
/** "No diet or zero Pepsi" is no to every diet and zero drink, and the page says so. With "regular" in it, Pepsi goes too. */
const isLess = (item) => item.sugarFree === true || item.id === "gatorade-zero" || item.id === "gatorade";
for (const x of ["pepsi", "dr pepper", "gatorade", "cola", "mountain dew"]) {
  for (const typed of [`no diet or zero ${x}`, `no zero or diet ${x}`, `no diet/zero ${x}`, `without diet or zero ${x}`, `no diet, no zero ${x}`, `no sugar free or diet ${x}`, `no zero sugar or diet ${x}`, `everything except diet or zero ${x}`, `no diet or zero ${x} please`]) {
    const f = check(typed);
    if (rowsOf(f).some(isLess)) fail(typed, `offers a diet one: ${rows(f)}`);
    if (f.hits.length < 20 || f.without !== "diet and sugar-free drinks") fail(typed, `says it left out "${f.without}": ${rows(f)}`);
  }
  if (x === "cola" || x === "gatorade") continue;
  for (const typed of [`no diet or regular ${x}`, `no regular or diet ${x}`, `no diet, zero or regular ${x}`]) {
    const f = check(typed);
    if (rowsOf(f).some((item) => isLess(item) || isNamed(item, x))) fail(typed, `offers what they ruled out: ${rows(f)}`);
    if (f.hits.length < 20 || !/^diet and sugar-free drinks and /.test(f.without ?? "")) fail(typed, `says it left out "${f.without}": ${rows(f)}`);
  }
}
/** One "no" at the end of a list is for every drink on it. */
for (const list of ["pepsi, dr pepper and gatorade", "pepsi, dew, gatorade", "pepsi and dr pepper", "dr pepper and 7up"]) {
  for (const less of ["diet", "zero", "sugar free"]) {
    for (const typed of [`${list} all non ${less}`, `${list}, all non-${less}`, `${list} both non ${less}`, `${list} everything non ${less}`, `${list} both without ${less}`, `${list} all without ${less}`, `${list} all no ${less}`, `${list} (no ${less})`, `${list}, no ${less}`, `${list} (without ${less})`]) {
      const f = check(typed);
      if (rowsOf(f).some(isLess)) fail(typed, `offers a diet one: ${rows(f)}`);
      if (f.hits.length < 5 || !f.without) fail(typed, `holds back the rest: ${rows(f)}`);
    }
  }
}
for (const [typed, gone] of [["pepsi, dr pepper and dew (no cans)", /cans?\b/], ["pepsi and dr pepper (no bottles)", /20oz/], ["2 cs pepsi, 1 cs dr pepper (no cans)", /cans?\b/], ["pepsi, dr pepper and mug (no syrup)", /bib/]]) {
  const f = check(typed);
  if (f.hits.length < 2 || rowsOf(f).some((item) => gone.test(item.id))) fail(typed, `offers what they ruled out: ${rows(f)}`);
}
for (const a of PLAIN) {
  for (const make of ["86 list: A", "banned items: A", "cancelled items: A", "not this week: A"]) {
    const typed = make.replace(/\bA\b/, a);
    const f = check(typed);
    if (rowsOf(f).some((item) => isA(item, a))) fail(typed, `offers what they ruled out: ${rows(f)}`);
  }
  for (const b of PLAIN.filter((one) => one !== a)) {
    for (const make of ["A not today, 2 cs B", "A is a no this week, B 2 cs"]) {
      const typed = make.replace(/\b[AB]\b/g, (w) => (w === "A" ? a : b));
      const f = check(typed);
      if (rowsOf(f).some((item) => isA(item, a)) || !f.hits.some((h) => isA(h.item, b))) fail(typed, `isn't ${b} alone: ${rows(f)}`);
    }
  }
}
/** What asking for a word finds, turning it down leaves out. */
for (const word of ["sugar-free", "sugar free", "zero", "diet", "bag-in-box", "bib", "cans", "bottles", "12 oz", "20 oz", "3 gallon", "5 gallon", "fountain", "syrup", "carbonated drinks", "sugar free cola", "caffeine free cola"]) {
  const wanted = new Set(check(word).hits.map((h) => h.item.id));
  const typed = `no ${word}`;
  const f = check(typed);
  if (rowsOf(f).some((item) => wanted.has(item.id))) fail(typed, `offers what "${word}" finds: ${rows(f)}`);
}
/** Two sizes said with one "oz" are both sizes, wanted or not. */
for (const [typed, ids] of [
  ["12 and 20 oz pepsi", "pepsi-cans pepsi-20oz"], ["12/20 oz pepsi", "pepsi-cans pepsi-20oz"], ["pepsi 12 and 20 oz", "pepsi-cans pepsi-20oz"], ["pepsi, 12 and 20 oz", "pepsi-cans pepsi-20oz"], ["2 cs 12 and 20 oz pepsi", "pepsi-cans pepsi-20oz"], ["pepsi in 12 or 20 oz", "pepsi-cans pepsi-20oz"],
  ["12 & 20 oz dr pepper", "dr-pepper-cans dr-pepper-20oz"], ["pepsi and dr pepper, 12 and 20 oz", "pepsi-cans pepsi-20oz dr-pepper-cans dr-pepper-20oz"], ["12 and 20 oz pepsi and dr pepper", "pepsi-cans pepsi-20oz dr-pepper-cans dr-pepper-20oz"],
  ["3 and 5 gallon diet pepsi", "diet-pepsi-3gal diet-pepsi-5gal"], ["pepsi no 12 or 20 oz", "pepsi-bib"], ["pepsi no 12 oz or 20 oz", "pepsi-bib"], ["pepsi no 12/20 oz", "pepsi-bib"], ["20 12 oz pepsi", "pepsi-cans"], ["12 oz pepsi and 20 oz dr pepper", "pepsi-cans dr-pepper-20oz"],
]) {
  const got = check(typed).hits.map((h) => h.item.id).sort().join(" ");
  if (got !== ids.split(" ").sort().join(" ")) fail(typed, `isn't ${ids}: ${got}`);
}
for (const typed of ["no 12 or 20 oz", "no 12/20 oz", "no 12 oz or 20 oz", "no 3 or 5 gallon", "no 3 gallon or 5 gallon"]) {
  const f = check(typed);
  if (f.hits.length < 10 || rowsOf(f).some((item) => (/gal/.test(typed) ? /(?:bib|[35]gal)$/ : /(?:20oz|-cans)$/).test(item.id))) fail(typed, `offers what they ruled out: ${rows(f)}`);
}
/** A swap is the new one alone, whichever way round it's said. */
const swapped = [
  "swap B in for the A", "swap in B for A", "sub in B for A", "switch B in for A", "substitute A with B", "sub A with B", "swap A for B", "replace A with B", "not A but B", "2 cs A, scratch the A, get B instead",
  "already have A. looking for B", "A is a no this week, 3 cs B", "returning 2 cs A, need B", "please swap B in for the A", "swap 2 cs B in for A please", "please sub A with 2 cs B", "substitute A with 2 cs B please",
];
for (const a of PLAIN) {
  for (const b of PLAIN.filter((one) => one !== a)) {
    const put = (make) => make.replace(/\b[AB]\b/g, (w) => (w === "A" ? a : b));
    for (const typed of swapped.map(put)) {
      const f = check(typed);
      if (rowsOf(f).some((item) => isA(item, a)) || !f.hits.some((h) => isA(h.item, b))) fail(typed, `isn't ${b} alone: ${rows(f)}`);
    }
    // Said this way it may be either one, so it's the new one or nothing.
    for (const typed of ["substitute B for A", "sub B for A"].map(put)) if (rowsOf(check(typed)).some((item) => isA(item, a))) fail(typed, `offers what they ruled out: ${rows(check(typed))}`);
    const third = PLAIN.find((one) => one !== a && one !== b);
    const typed = put(`2 cs ${third}, swap B in for the A`);
    const f = check(typed);
    if (rowsOf(f).some((item) => isA(item, a)) || ![b, third].every((x) => f.hits.some((h) => isA(h.item, x)))) fail(typed, `isn't ${third} and ${b}: ${rows(f)}`);
  }
  for (const typed of ["why is there no A", "how come no A", "how come there's no A", "you have no A?", "you don't have any A?", "A please, don't be late", "A cold, never warm", "need sum A 4 da weekend", "2 cs A, no chicken", "A, skip the fries", "A, no milk this week", "A, no eggs today"].map((make) => make.replace(/\bA\b/, a))) {
    // "Ice cold" is how they want something else.
    if (typed.startsWith("ice cold")) continue;
    const f = check(typed);
    if (f.unsure || f.without || !f.hits.some((h) => isA(h.item, a))) fail(typed, `holds back ${a}: ${rows(f)}`);
  }
  for (const typed of [`86 list: coke, ${a}`, `86 list: napkins, ${a}`, `don't swap in mug for ${a}`]) if (rowsOf(check(typed)).length > 0) fail(typed, `shows drinks: ${rows(check(typed))}`);
}
/** Each "no" is about its own drink. */
for (const [typed, ids] of [
  ["pepsi no cans and dr pepper no bottles", "pepsi-20oz pepsi-bib dr-pepper-cans dr-pepper-bib"], ["pepsi no cans, dr pepper no bottles", "pepsi-20oz pepsi-bib dr-pepper-cans dr-pepper-bib"], ["dr pepper no diet and pepsi no syrup", "dr-pepper-20oz dr-pepper-cans dr-pepper-bib pepsi-20oz pepsi-cans"], ["pepsi without syrup and dr pepper without cans please", "pepsi-20oz pepsi-cans dr-pepper-20oz dr-pepper-bib"],
  ["mug but please do not include pepsi", "mug-bib"], ["mug, please don't include pepsi", "mug-bib"], ["mug please exclude pepsi", "mug-bib"], ["mug but hold the pepsi", "mug-bib"], ["we don't have any more mug can we get 3 cases", "mug-bib"],
]) {
  const got = check(typed).hits.map((h) => h.item.id).sort().join(" ");
  if (got !== ids.split(" ").sort().join(" ")) fail(typed, `isn't ${ids}: ${got}`);
}
/** Two names for one drink: nothing is shown, and nothing is said to be left out. */
for (const [a, b] of [["dew", "mountain dew"], ["mountain dew", "mtn dew"], ["7up", "seven up"], ["dr pepper", "doctor pepper"], ["pepsi", "pepsi cola"], ["co2", "carbon dioxide"], ["syrup", "bag in box"], ["bib", "syrup"], ["cans", "12 oz"]]) {
  for (const typed of [`no ${a}, just ${b}`, `no ${b}, just ${a}`, `no ${a} just ${b}`, `no ${a}, only ${b} please`]) {
    const f = check(typed);
    if (rowsOf(f).length > 0 || f.without) fail(typed, `is one drink by two names: ${rows(f)}`);
  }
}
/** The second is one kind of the first. */
for (const [a, b, ids] of [["tea", "brisk", "brisk-lemon-cans brisk-raspberry"], ["punch", "hawaiian punch", "hawaiian-punch-cans"], ["water", "hanom", "hanom-water"], ["root beer", "mug", "mug-bib"], ["dew", "baja blast", "baja-blast"], ["cola", "pepsi", "pepsi-20oz pepsi-cans pepsi-bib"], ["soda", "pepsi", "pepsi-20oz pepsi-cans pepsi-bib"], ["gatorade", "cool blue", "gatorade-cool-blue"], ["crush", "strawberry crush", "strawberry-crush-cans"], ["pepsi", "pepsi cans", "pepsi-cans"]]) {
  for (const typed of [`no ${a}, just ${b}`, `no ${a} just ${b}`, `no ${a}, only ${b} please`]) {
    const f = check(typed);
    if (f.hits.map((h) => h.item.id).sort().join(" ") !== ids.split(" ").sort().join(" ") || f.beside.length > 0) fail(typed, `isn't ${b} alone: ${rows(f)}`);
    if (f.without === a) fail(typed, `says it left out ${a}`);
  }
}
for (const typed of ["no milk", "pepsi, no milk", "pepsi, no nuts", "pepsi, no chicken, halal", "pepsi, dairy free this week", "no chicken"]) if (rowsOf(check(typed)).length > 0) fail(typed, `offers a drink for an allergy or a diet: ${rows(check(typed))}`);
for (const typed of ["2 cs pepsi, no chicken or fries", "2 cs pepsi, no fries"]) if (!/fries/.test(check(typed).lost.join())) fail(typed, "drops the fries");
/** Letter by letter, a name never says it wasn't found, and the drink stays once it's up. */
const started = ["mountain dew", "mtn dew", "mug root beer", "a&w root beer", "7up", "seven up", "dr pepper", "diet pepsi", "diet dr pepper", "baja blast", "cool blue", "gatorade zero", "root beer", "iced tea", "lemonade", "bag in box", "fountain syrup", "cans", "bottles", "pepsi cans", "pepsi 20 oz bottles", "co2 tank", "drinking water", "sports drink", "chamorro cha", "code red"];
for (const name of [...PRODUCTS.filter((item) => !item.last).map((item) => item.name), ...started]) {
  const row = PRODUCTS.find((item) => item.name === name);
  let up = false;
  for (let end = 1; end <= name.length; end += 1) {
    const typed = name.slice(0, end).trim();
    const f = whileTyping(typed, lookUp(typed));
    if (!f || (f.searched && f.hits.length === 0) || f.unsure || f.doubt || f.question || f.lost.length > 0) {
      fail(typed, `isn't yet ${name}, and is turned away`);
      continue;
    }
    if (!row || !f.searched) continue;
    const here = rowsOf(f).includes(row);
    if (up && !here) fail(typed, `drops ${name} again`);
    up ||= here;
  }
  if (row && !up) fail(name, "never comes up while it's typed");
}
/** What they turned down goes at once. Only the words about it wait. */
for (const [typed, gone] of [["no mug", /Mug/], ["pepsi, no mug", /Mug/], ["pepsi, no mug ro", /Mug/], ["dew cans no dew", /Dew/], ["pepsi, not pep", /Pepsi/], ["everything but gator", /Gatorade/], ["halal pepsi", /./], ["pepsi, dairy free", /./]]) {
  const f = whileTyping(typed, lookUp(typed));
  if (f && rowsOf(f).some((item) => gone.test(item.name))) fail(typed, `offers what they ruled out while they type: ${rows(f)}`);
}
/** Each flavor is taken off by itself, however the list is joined. */
const GATORADES = { orange: /Orange/, cherry: /Cherry/, "lemon lime": /Lemon-Lime/, "fruit punch": /Fruit Punch/, "cool blue": /Cool Blue/, "strawberry watermelon": /Strawberry/, zero: /Zero/ };
const sameRows = (f) => f.hits.map((h) => h.item.id).sort().join(" ");
for (const a of Object.keys(GATORADES)) {
  for (const b of Object.keys(GATORADES)) {
    if (a === b) continue;
    const plainOne = sameRows(check(`Gatorade, no ${a} or ${b}`));
    for (const typed of [`Gatorade, exclude ${a} and the two ${b} flavors`, `Gatorade, no ${a} and ${b}`, `gatorade exclude ${a} and ${b}`, `gatorade except ${a} and ${b}`, `Gatorade, no ${a} flavor and no ${b} flavor`, `gatorade without the ${a} or the ${b} ones`]) {
      const f = check(typed);
      for (const { item } of [...f.hits, ...f.beside]) if (GATORADES[a].test(`${item.name} ${item.detail}`) || GATORADES[b].test(`${item.name} ${item.detail}`)) fail(typed, `offers what they ruled out: ${item.name}, ${item.detail}`);
      if (sameRows(f) !== plainOne) fail(typed, `isn't the same rows as "no ${a} or ${b}": ${rows(f)}`);
    }
  }
}
/** A brand narrowed to a flavor stays that brand. */
const FLAVORED = { Gatorade: ["orange", "blue", "fruit punch", "lemon lime", "cool blue", "strawberry watermelon", "zero"], Crush: ["orange", "strawberry"], Brisk: ["lemon", "raspberry"], "Mountain Dew": ["baja blast", "code red"], Pepsi: ["wild cherry"] };
for (const [brand, flavors] of Object.entries(FLAVORED)) {
  for (const one of flavors.filter((x) => x !== "blue")) {
    const others = flavors.filter((x) => x !== one && !one.includes(x));
    const lists = others.flatMap((x, i) => [x, ...others.slice(i + 1).map((y) => `${x} or ${y}`)]);
    for (const typed of [`${brand}, only ${one}`, `${brand} just ${one}`, `${brand}, just the ${one}`, `${brand}, ${one} only`, ...lists.flatMap((no) => [`${brand}, no ${no}, only ${one}`, `${brand}, not ${no}, just the ${one}`, `${brand}, no ${no}, just ${one} please`])]) {
      const f = check(typed);
      if (f.hits.length === 0 || f.doubt) fail(typed, `is held back: ${rows(f)}`);
      for (const { item } of f.hits) if (!item.name.includes(brand) || !new RegExp(one.replace(/[- ]/, "[- ]"), "i").test(`${item.name} ${item.detail}`)) fail(typed, `offers another drink: ${item.name}`);
    }
  }
}
/** One way of packing is for every row, whatever comes before it. */
const ALL_IN = {
  cans: ["cans", "12oz cans"], bottles: ["bottles", "20oz bottles"], syrup: ["syrup", "bag in box"],
};
for (const [form, ways] of Object.entries(ALL_IN)) {
  const [no, no2] = Object.keys(ALL_IN).filter((x) => x !== form);
  const comes = (item) => FORM_OF[form].test(`${item.name} ${item.detail}`) || (form === "bottles" && /bottled/.test(item.name)) || (form === "syrup" && item.art === "base");
  for (const k of ways) {
    for (const [i, x] of BRANDS.entries()) {
      const [y, z] = [BRANDS[(i + 1) % BRANDS.length], BRANDS[(i + 3) % BRANDS.length]];
      const single = [`${x} but no ${no} please just ${k}`, `${x}, no ${no}, just ${k}`, `${x} but no ${no2} just ${k}`, `${x} no ${no} or ${no2}, only ${k}`];
      const several = [`only ${k}: ${x}, ${y}, ${z}`, `${x}, ${y} and ${z}, only ${k}`, `${x}, ${y}, ${z}. just ${k} please`, `no more diet stuff, just regular ${x} and ${y} ${k}`, `just ${x}, ${y} and ${z} ${k}`, `no ${no}, ${x} and ${y}, ${k} only`];
      for (const typed of [...single, ...several]) {
        const f = check(typed);
        // With none of them packed that way we say so, and offer what there is.
        const any = PRODUCTS.some((p) => comes(p) && (single.includes(typed) ? [x] : typed.includes(z) && !typed.startsWith("no") ? [x, y, z] : [x, y]).some((one) => isNamed(p, one)));
        if (any && (f.hits.length === 0 || f.hits.some((h) => !comes(h.item)))) fail(typed, `should be ${form} for all of it: ${rows(f)}`);
      }
    }
    for (const x of PLAIN) {
      for (const typed of [`all ${k} but no ${x}`, `All ${k}, no ${x}`]) {
        const f = check(typed);
        for (const { item } of f.hits) if (!comes(item) || isA(item, x)) fail(typed, `offers what they ruled out: ${item.name}, ${item.detail}`);
        if (f.hits.length === 0) fail(typed, "finds nothing");
      }
    }
  }
}
/** "Pepsi or Dr Pepper in 20 oz", and "we ran out of" two of them: the pack is for both, and a row that fits is the one they asked for. */
for (const [form, ways] of Object.entries({ cans: ["cans", "12oz cans"], bottles: ["20oz", "bottles", "20oz bottles"], syrup: ["syrup"] })) {
  const comes = (item) => FORM_OF[form].test(`${item.name} ${item.detail}`);
  for (const k of ways) for (const x of BRANDS) for (const y of BRANDS) {
    if (x === y || ![x, y].every((one) => PRODUCTS.some((p) => comes(p) && !p.searchOnly && isNamed(p, one)))) continue;
    for (const typed of [`do you have ${x} or ${y} in ${k}?`, `${x} and ${y} in ${k}`, `need ${x} and ${y} in ${k} for Friday`, `${x} or ${y} in ${k}, no gatorade`, `we ran out of ${x} and ${y} ${k}`, `do you have ${x} or ${y} ${k}`]) {
      const f = check(typed);
      for (const one of [x, y]) if (!f.hits.some((h) => isNamed(h.item, one))) fail(typed, `leaves out ${one}: ${rows(f)}`);
      if (f.hits.some((h) => !comes(h.item))) fail(typed, `should be ${form} for both: ${rows(f)}`);
      if (f.near || f.differs || f.hits.some((h) => h.ask.about[0][0] !== "Product")) fail(typed, `is called close, and it's what they asked for: ${rows(f)}`);
    }
  }
}
/** Who it's for and when doesn't make a row less exact, and running low is asking for more. */
for (const x of PLAIN) {
  const bare = rows(check(x)).slice(2);
  const own = (f) => f.hits.length > 0 && f.hits.every((h) => isA(h.item, x)) && !f.without && !f.doubt && f.lost.length === 0;
  for (const typed of [`we dont have any ${x} left for the weekend`, `We don't have any ${x} left`, `we have no ${x} left`, `we're out of ${x}`, `don't want to run out of ${x}`, `do not want to run out of ${x} this weekend`]) {
    const f = check(typed);
    if (rows(f).slice(2) !== bare) fail(typed, `isn't the rows for ${x}: ${rows(f)} / ${bare}`);
  }
  for (const typed of [`not a huge order, just 2 cases ${x}`, `${x}, not a big order`, `3 cs ${x} no subs for Tumon cafe`, `3 cs ${x}, no subs for our store`, `${x} for Tumon cafe Friday 2pm`, `need 4 cases ${x} for Tumon cafe Friday 2pm`, `4 cs ${x} by Friday 10am for Harmon market please`]) {
    const f = check(typed);
    if (!own(f)) fail(typed, `isn't ${x}: ${rows(f)}`);
    if (!f.near && f.hits.some((h) => h.ask.about[0][0] !== "Product")) fail(typed, "is called the closest item, and it's what they asked for");
  }
  for (const typed of [`2 liter ${x}`, `mango ${x} for Tumon cafe`]) {
    const f = check(typed);
    if (f.near && !f.hits.some((h) => h.ask.about[0][0] !== "Product")) fail(typed, "is only close, and the message doesn't say so");
  }
  for (const y of PLAIN) if (x !== y) for (const typed of [`${x}, changed my mind. ${y} only cans`, `${x}. actually just ${y} cans`]) {
    const f = check(typed);
    if (f.hits.some((h) => isA(h.item, x))) fail(typed, `brings back what they took off: ${rows(f)}`);
  }
}
for (const [a, b] of [["chamorro punch", "chamorro cha"], ["chamorro cha", "chamorro punch"]]) for (const typed of [`${a}, not ${b}`, `${a}, no ${b}`, `${a} but not ${b}`, `${a} not the ${b}`, `no ${b}, just ${a}`, `need 2 cs ${a}, no ${b} please`]) {
  const f = check(typed);
  if (f.hits.length !== 1 || f.hits[0].item.id !== a.replace(" ", "-")) fail(typed, `should be only ${a}: ${rows(f)}`);
}
for (const x of PLAIN.filter((one) => PRODUCTS.some((p) => /oz cans/.test(p.detail) && !p.searchOnly && isNamed(p, one)))) for (const y of ["mug", "gatorade", "hanom", "tropicana"]) for (const typed of [`${y} and ${x}, ${x} only in cans`, `${y}, ${x}, ${x} just cans please`]) {
  const f = check(typed);
  if (!f.hits.some((h) => isA(h.item, y)) || f.hits.some((h) => isA(h.item, x) && !/oz cans/.test(h.item.detail)) || !f.hits.some((h) => isA(h.item, x))) fail(typed, `should be ${y}, and ${x} in cans: ${rows(f)}`);
}
for (const typed of ["no subs", "no subs for Tumon cafe", "no substitutes please", "not a huge order", "not a huge order, just 2 cases", "its not a big order, only a few cases"]) {
  const f = check(typed);
  if (!f.start || f.unsure || f.hits.length > 0) fail(typed, `names no drink, so it should ask what they need: ${rows(f)}`);
}
/** A tea in a flavor we don't list is still a tea. */
for (const fruit of ["peach", "mango", "pineapple", "grape", "strawberry", "orange", "cherry", "watermelon", "apple"]) for (const typed of [`${fruit} tea`, `${fruit} iced tea`, `do you have ${fruit} tea`]) {
  const f = check(typed);
  if (rowsOf(f).length === 0 || rowsOf(f).some((item) => !/\bTea\b|\btea$|Brisk/.test(item.name)) || !f.near) fail(typed, `should be the teas, as close: ${rows(f)}`);
}
for (const typed of ["No carbonated drinks", "no carbonated drinks please", "nothing carbonated", "no carbonation", "no fizzy drinks", "non carbonated drinks", "nothing fizzy", "drinks, not carbonated"]) {
  const f = check(typed);
  if (f.hits.length === 0 || rowsOf(f).some((item) => item.art === "tank" || /Pepsi|Dr Pepper|Dew|7UP|Crush|Root/.test(item.name))) fail(typed, `offers what they ruled out: ${rows(f)}`);
}
/** Who it's for doesn't change what they asked. */
for (const what of ["sugar free drinks", "sugar free", "diet drinks", "zero sugar drinks", "sugar free soda"]) for (const who of ["my store", "our restaurant", "the kids", "my cafe", "our customers", "the office", "our new shop", "my food truck"]) {
  const [f, bare] = [check(`${what} for ${who}`), check(what)];
  if (rows(f) !== rows(bare)) fail(`${what} for ${who}`, `isn't the same rows as without who: ${rows(f)} / ${rows(bare)}`);
}

/* ---------- Every search with a written answer ---------- */

const cases = readFileSync(join(here, "search.cases.txt"), "utf8").split("\n").filter((l) => l && !l.startsWith("//"));
for (const line of cases) {
  const typed = line.split(" | ")[0];
  check(typed);
  // Read twice, since the second time has to be the same.
  if (answer(typed) !== line || answer(typed) !== line) fail(typed, `is:        ${answer(typed)}\n    should be: ${line}`);
}

const shown = wrong.slice(0, Number(process.env.SHOW ?? 60));
console.log(wrong.length > 0 ? `${shown.join("\n")}\n\n${wrong.length} wrong in ${ran} searches` : `${ran} searches, no words lost, all as expected`);
process.exit(wrong.length > 0 ? 1 : 0);
