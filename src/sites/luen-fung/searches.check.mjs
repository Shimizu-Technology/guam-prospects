// Checks the search the way the page runs it.
//   node src/sites/luen-fung/searches.check.mjs          searches made from the list itself, then the ones in searches.ts
//   node src/sites/luen-fung/searches.check.mjs "tapa"   shows the answer to one, and the message it would send
import { build } from "esbuild";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(mkdtempSync(path.join(tmpdir(), "luen-fung-")), "search.mjs");
await build({
  stdin: {
    contents: `export { findLines } from "./find"; export * from "./says"; export { askAbout, askUs, askProduce } from "./ask"; export { wordsFor, PLACES } from "./sort"; export { EVERYDAY } from "./words"; export { SEARCHES, CLAIMS, SENTENCES } from "./searches"; export { default as catalog } from "./catalog.json";`,
    resolveDir: here,
    loader: "ts",
  },
  bundle: true,
  format: "esm",
  jsx: "automatic",
  external: ["react", "react-router"],
  outfile: file,
  banner: { js: "" },
  plugins: [
    {
      // The message is plain text. It doesn't need React to be written.
      name: "no-react",
      setup(b) {
        b.onResolve({ filter: /^react(-router)?$/ }, () => ({ path: "react", namespace: "none" }));
        b.onLoad({ filter: /.*/, namespace: "none" }, () => ({ contents: "export const createContext = () => ({}); export const useContext = () => null;" }));
      },
    },
  ],
});
const { findLines, heading, MORE, askAbout, askUs, askProduce, wordsFor, PLACES, EVERYDAY, SEARCHES, CLAIMS, SENTENCES, catalog } = await import(pathToFileURL(file).href);
rmSync(path.dirname(file), { recursive: true });
const all = catalog.items.map((item) => {
  const words = wordsFor(item);
  return { ...item, places: words.length ? words : ["rest"] };
});
const row = (l) => `${l.description} | ${l.brand} | ${l.packSize} | ${l.itemNumber}`;
const written = ({ about, question }) => `${about.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${question}`;

const SHORT = /^Do you have this in stock, and what is the price (?:per (?:case|pound|box|dozen|piece|each)|for the pack listed)\?$/;
const isShort = (ask) => SHORT.test(ask.question);

const asked = process.argv.slice(2);
if (asked[0] === "--short") {
  // One line for each search in a file, to read down.
  for (const typed of readFileSync(asked[1], "utf8").split("\n").filter(Boolean)) {
    const a = findLines(all, typed);
    const name = (l) => l.description.slice(0, 38);
    const first = a.lines[0] ?? a.several[0]?.lines[0] ?? a.close[0];
    const ask = first ? askAbout(first, typed) : askUs(typed);
    const message = isShort(ask) ? "short" : "typed";
    console.log(`${typed}  [${a.kind} ${a.lines.length}${a.close.length ? `+${a.close.length}` : ""}${a.produce ? " produce" : ""}, ${message}] ${a.lines.slice(0, 3).map(name).join(" ; ")}${a.several.map((s) => ` {${s.typed}: ${s.lines.length} ${name(s.lines[0])}}`).join("")}${a.lines.length === 0 && a.close[0] ? ` ~ ${name(a.close[0])}` : ""}`);
  }
  process.exit(0);
}
if (asked.length > 0) {
  for (const typed of asked) {
    const a = findLines(all, typed);
    console.log(`\n${typed}\n  ${heading(a)}   [${a.kind}]${a.produce ? " + produce" : ""}`);
    for (const l of a.lines.slice(0, 4)) console.log(`    ${row(l)}`);
    if (a.close.length > 0) console.log(`  ${MORE} (${a.close.length})\n    ${a.close.slice(0, 3).map(row).join("\n    ")}`);
    for (const s of a.several) console.log(`  “${s.typed}” (${s.lines.length})\n    ${s.lines.slice(0, 2).map(row).join("\n    ")}`);
    const first = a.lines[0] ?? a.several[0]?.lines[0] ?? a.close[0];
    console.log(`  > ${written(first ? askAbout(first, typed) : askUs(typed)).replace(/\n+/g, "\n  > ")}`);
  }
  process.exit(0);
}

let failed = false;
/** Runs one kind of search, and prints what went wrong with the first few. */
function group(name, cases, check) {
  const began = performance.now();
  const wrong = [];
  for (const one of cases) {
    const why = check(one);
    if (why) wrong.push(why);
  }
  if (wrong.length > 0) failed = true;
  console.log(`${wrong.length === 0 ? "ok  " : "FAIL"} ${name}: ${cases.length - wrong.length} of ${cases.length}${process.env.TIME ? ` (${Math.round(performance.now() - began)} ms)` : ""}`);
  for (const w of wrong.slice(0, Number(process.env.SHOW ?? 12))) console.log(`       ${w}`);
}
const uniq = (list) => [...new Map(list.map((x) => [JSON.stringify(x.typed), x])).values()];
/** Everything shown for a search, in the order it's shown. */
const shown = (a) => [...a.lines, ...a.several.flatMap((s) => s.lines), ...a.close];
const got = (typed, a) => `${typed}  →  ${heading(a)} ${shown(a)[0] ? row(shown(a)[0]) : ""}`;
const stem = (w) => w.replace(/(?:ies|ves|es|[ysfe])$/, "");
/** Letters added, dropped or changed between two words. */
const away = (a, b) => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) row = row.reduce((next, up, j) => [...next, j === 0 ? i : Math.min(up + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))], []);
  return row[b.length];
};

/* ---- it says nothing but its own few things ---- */

const FACTS = [
  "Our drivers deliver to restaurants and hotels all over Guam.",
  "Monday to Friday: 8:00 am to 5:00 pm. Saturday: 8:00 am to 1:00 pm. Sunday: closed.",
  "Walk-ins are welcome at our main office: 177 Tun Juan Rivera Way, Tamuning, GU 96913.",
  "646-7072 · main@luenfungent.com",
  "We can’t tell from here. Ask us.",
];
const LABELS = new Set(["Item", "That is", "From", "Pack size", "Sold", "Brand, no.", "Item number", "About"]);
let answered = 0;
/** What's wrong with anything the page or a message says about a search. Empty when it's all from the fixed set. */
function spoken(typed, a) {
  answered += 1;
  const n = a.lines.length;
  const says = heading(a);
  const allowed = [`${n.toLocaleString("en-US")} ${n === 1 ? "item" : "items"}`, "These come closest. Your question goes as you typed it.", "We couldn’t match that wording. Ask us.", "We can’t tell from here. Ask us.", ...FACTS];
  if (!allowed.includes(says)) return `says “${says}”`;
  if (a.facts.some((f) => !FACTS.includes(f))) return `says “${a.facts.join(" ")}”`;
  if (a.kind === "all" && n === 0) return "no items, and says it understood";
  if (new Set(shown(a)).size < a.lines.length + a.close.length) return "a line twice";
  const line = shown(a)[0];
  if (a.kind === "closest" && shown(a).slice(0, 8).some((l) => isShort(askAbout(l, typed)))) return "says the question goes as typed, and it doesn’t";
  for (const ask of [askUs(typed), askProduce(typed), ...(line ? [askAbout(line, typed)] : [])]) {
    if (!/^Ask (?:a question|about this item|about fruit and vegetables)$/.test(ask.title)) return `title “${ask.title}”`;
    if (ask.about.some(([label]) => !LABELS.has(label))) return `row “${ask.about.map(([l]) => l).join(", ")}”`;
    const { question } = ask;
    if (question === typed.trim()) continue;
    if (!isShort(ask)) return `asks “${question}”`;
    // The plain question is only for the item's own name, brand or number: every word typed is in its rows, a slip or two aside.
    const rows = written({ ...ask, question: "" }).toLowerCase().split(/[^\p{L}\p{N}]+/u);
    const lost = typed.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w && !rows.some((r) => stem(w) === stem(r) || (w.length > 3 && away(w, r) <= 2)));
    if (lost.length > 0) return `the message lost “${lost.join(", ")}”: ${written(ask).replace(/\n+/g, " / ")}`;
  }
  return "";
}
/** Runs a search and its fixed-set check together, then the caller's own. */
const tryOne = (typed, check) => {
  const a = findLines(all, typed);
  const wrong = spoken(typed, a) || check(a);
  return wrong ? (typeof wrong === "string" ? `${typed}  →  ${wrong}` : got(typed, a)) : "";
};

/** Everyday words that are another name for something printed (feet are paws, light is LITE), or the start of one. */
const ALSO = /^(?:ear|feet|film|foot|gas|half|heat|leg|light|paper|produce|serve|shoulder|stick)$/;
const BEGINS = /^(?:at|but|does|lie|made|nor|shall|should|take|taken)$/;

/* ---- made from the list ---- */

group("every item number finds its own item and no other", all, (l) => tryOne(l.itemNumber, (a) => a.kind !== "all" || a.lines.length !== 1 || a.lines[0] !== l));
group("the same with “item number”, “#” and a question", all.filter((_, i) => i % 5 === 0), (l) =>
  [`item number ${l.itemNumber}`, `#${l.itemNumber}`, `item ${l.itemNumber}`, `do you have ${l.itemNumber}?`].map((t) => tryOne(t, (a) => a.lines[0] !== l || a.lines.length !== 1)).find(Boolean) ?? ""
);
const zeros = [...new Set(all.flatMap(({ itemNumber: n }) => (n.startsWith("0") ? [2, 3, 4, 5].map((k) => n.slice(0, k)) : [])))];
group("every start of a number with its zeros finds every number that starts that way", zeros, (typed) => {
  const own = all.filter((l) => l.itemNumber.startsWith(typed));
  // The few lines with that as a code in the name come after them.
  return tryOne(typed, (a) => own.some((l, i) => a.lines[i] !== l) || a.lines.slice(own.length).some((l) => !l.description.includes(typed)));
});
const starts = [...new Set(all.flatMap(({ itemNumber: n }) => (n.startsWith("0") ? [] : [n.slice(0, 4), n.slice(0, 5)])))];
group("every other start of a number, from four digits", starts, (typed) =>
  tryOne(typed, (a) => { const all4 = shown(a); return all.some((l) => l.itemNumber.startsWith(typed) && !all4.includes(l)); })
);

// Printed two ways: "FOSTER FARM" and "FOSTER FARMS", "CHEF MATE" and "CHEFMATE".
const brandOf = (l) => l.brand.toUpperCase().replace("PHEONIX", "PHOENIX").replace(/S?$/, "").replace(/[ -]/g, "");
const printedAs = (l) => l.description.replace(/[^A-Z0-9]+/gi, " ").trim();
const brands = [...new Set(all.map((l) => l.brand).filter(Boolean))];
group("every brand by itself shows every one of its lines", brands, (brand) => tryOne(brand.toLowerCase(), (a) => { const on = shown(a); return all.some((l) => brandOf(l) === brandOf({ brand }) && !on.includes(l)); }));
// "T-SHIRT" is one word, and nobody types "shirt" for the bag.
const firstWord = (l) => l.description.match(/[A-Z]+-[A-Z]{3,}|[A-Z]{3,}/)?.[0]?.toLowerCase() ?? "";
// "Dragon fruit" is a fruit, and it isn't on the list.
group("every brand with the first word of each of its items", uniq(all.filter((l) => l.brand && firstWord(l)).map((l) => ({ typed: `${l.brand} ${firstWord(l)}`.toLowerCase(), l }))).filter(({ typed }) => typed !== "dragon fruit"), ({ typed, l }) =>
  tryOne(typed, (a) => (a.kind !== "all" && !/PHEONIX/.test(l.brand)) || !a.lines.includes(l))
);
group("every full printed name", uniq(all.map((l) => ({ typed: l.description, l }))), ({ typed, l }) => tryOne(typed, (a) => a.kind !== "all" || !a.lines.includes(l) || printedAs(a.lines[0]) !== printedAs(l) || !isShort(askAbout(l, typed))));
group("every brand and its full printed name", uniq(all.filter((l) => l.brand).map((l) => ({ typed: `${l.brand} ${l.description}`.toLowerCase(), l }))), ({ typed, l }) => tryOne(typed, (a) => a.kind !== "all" || !a.lines.includes(l) || !isShort(askAbout(l, typed))));
group("every full printed name with its brand and pack", all, (l) => tryOne(`${l.description} ${l.brand} ${l.packSize}`.replace(/\s+/g, " "), (a) => a.kind !== "all" || !a.lines.includes(l)));
group("every pack as printed", [...new Set(all.map((l) => l.packSize))].filter((p) => /[A-Z0-9]{2}|\//i.test(p)), (typed) => tryOne(typed, (a) => a.kind !== "all" || all.some((l) => l.packSize === typed && !shown(a).includes(l))));

const packs = uniq(all.filter((l) => firstWord(l) && /\d/.test(l.packSize)).map((l) => ({ typed: `${firstWord(l)} ${l.packSize}`.toLowerCase(), l })));
const fits = ({ typed, l }) => tryOne(typed, (a) => a.kind !== "all" || !shown(a).includes(l));
group("every printed pack with its item's first word", packs, fits);
const unitless = packs.filter(({ l }) => /^\d+\/[\d.]+ ?[A-Z]+$/i.test(l.packSize));
group("the same packs without the unit", unitless.map(({ l }) => ({ typed: `${firstWord(l)} ${l.packSize.replace(/ ?[a-z]+$/i, "")}`, l })), fits);
group("the same packs with an x", unitless.map(({ l }) => ({ typed: `${firstWord(l)} ${l.packSize.replace("/", "x").replace(" ", "").toLowerCase()}`, l })), fits);
const heavy = uniq(all.filter((l) => l.uom === "CS").flatMap((l) => {
  const m = l.packSize.match(/^(\d+)\/([\d.]+) LBS?$/);
  return m && firstWord(l) ? [{ typed: `${+(Number(m[1]) * Number(m[2])).toFixed(3)} lb ${firstWord(l)}`, l }] : [];
}));
group("the whole case's weight finds it", heavy, fits);

const ranges = uniq(all.flatMap((l) => [...l.description.matchAll(/(?<![\w./#%-])(\d{1,3})[-/](\d{1,3})(?![\w/.-]*[/.-]\d)(?!\d|%)/g)].filter(([, a, b]) => Number(a) < Number(b) && firstWord(l)).map(([, a, b]) => ({ typed: `${firstWord(l)} ${a}/${b}`, a, b, l }))));
group("every printed range, as 40/50, 40-50 and 40 to 50", ranges, ({ a, b, l }) => {
  const ways = [`${a}/${b}`, `${a}-${b}`, `${a} to ${b}`].map((r) => `${firstWord(l)} ${r}`);
  const same = findLines(all, ways[0]).lines.length;
  return ways.map((typed) => tryOne(typed, (f) => f.kind !== "all" || !f.lines.includes(l) || f.lines.length !== same)).find(Boolean) ?? "";
});

const printedWords = uniq(all.flatMap((l) => (l.description.replace(/[#-]? ?[A-Z]*\d[\w-]*/g, " ").match(/\b[A-Z]{4,}\b/g) ?? []).map((w) => ({ typed: w.toLowerCase(), l }))));
const JOINING = /^(pail|gluten|ship|special|case|best|close|holiday|with|have|free|added|piece|pieces|ounce|pack|size|style|product)$/;
group("every word printed in a name, by itself, leads to a line", printedWords.filter(({ typed }) => !JOINING.test(typed)), ({ typed }) => tryOne(typed, (a) => shown(a).length === 0));

/* ---- a word that isn't answered goes along as typed ---- */

const LEFT = ["contains wheat", "contain peanuts", "for tempura", "for 300 people", "and rice", "without preservatives", "every week", "by Friday", "for the 15th", "by Jan 15", "on 12/31", "but not frozen", "from Saipan", "for a wedding", "cheaper than last time", "same as last order", "and 4 cases of soy sauce", "with free delivery", "halal", "leave at the back door"];
const some = all.filter((_, i) => i % 9 === 0);
group(`${LEFT.length} things a list can't answer, after ${some.length} printed names and numbers`, some.flatMap((l, i) => LEFT.flatMap((left, k) => ((i + k) % 2 ? [`${l.description.toLowerCase()} ${left}`] : [`${l.itemNumber} ${left}`]).map((typed) => ({ typed, l })))), ({ typed, l }) =>
  tryOne(typed, (a) => (isShort(askAbout(l, typed)) ? "the short message" : ""))
);

/* ---- the commonest words in English ---- */

const plainOf = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
group("an everyday word is only a match where it's printed, and never a slip for something else", [...EVERYDAY], (word) =>
  tryOne(word, (a) => {
    const start = word.replace(/e?s$/, "");
    const off = shown(a).slice(0, 5).find((l) => !plainOf(`${l.brand} ${l.description}`).replace(/ /g, "").includes(start) && !ALSO.test(word) && !(BEGINS.test(word) && a.kind === "closest"));
    if (off) return `shows ${row(off)}`;
    return a.kind === "all" && !a.lines.some((l) => ` ${plainOf(l.description)} `.includes(` ${start}`) || plainOf(l.brand) === word) && !ALSO.test(word) ? `matches ${row(a.lines[0])}` : "";
  })
);

/* ---- amounts and prices nobody can put in a row ---- */

const AMOUNTS = ["5-6 cases", "5 or 6 cases", "2 1/2 cases", "1/2 case", "2.5 cases", "10 to 12 cases"];
const PRICES = ["$5", "@ 4.99", "at $30 a case"];
const named = all.filter((_, i) => i % 40 === 0);
group("a half, a range or a price goes along as typed, and is never looked up", named.flatMap((l) => [...AMOUNTS.map((n) => `${n} ${l.itemNumber}`), ...PRICES.map((p) => `${l.itemNumber} ${p}`)].map((typed) => ({ typed, l }))), ({ typed, l }) =>
  tryOne(typed, (a) => shown(a)[0] !== l || a.several.length > 0 || (isShort(askAbout(l, typed)) && "the short message"))
);

/* ---- what people can and can't eat ---- */

const KINDS = [...new Set([
  ...PLACES.flatMap((p) => p.kinds.flatMap((k) => k.label.toLowerCase().split(/, | and /))),
  ..."noodles pasta bread flour soy sauce rice cookies crackers chicken shrimp ice cream milk cheese syrup juice soup chips tortillas ketchup salad dressing sausage beef pork butter mayonnaise candy pudding cake muffins gloves cups".split(" "),
  "soy sauce", "ice cream", "salad dressing", "peanut butter", "fish sauce", "oyster sauce", "pancake mix", "bread crumbs", "tomato sauce", "canned tomatoes", "hot dogs", "french fries", "spring rolls",
])].filter((k) => !/everything|goods/.test(k));
const claims = CLAIMS.flatMap(([typed, printed]) => [[typed, printed], ...KINDS.map((k) => [`${typed} ${k}`, printed])]);
group("every diet word against every kind of item lists only what prints it", claims, ([typed, printed]) =>
  tryOne(typed, (a) => {
    const bad = shown(a).find((l) => !printed.test(l.description));
    if (bad) return `shows ${row(bad)}`;
    if (!["all", "closest", "unsure"].includes(a.kind)) return `is ${a.kind}`;
    const line = a.lines[0];
    return line && isShort(askAbout(line, typed)) ? "the short message" : "";
  })
);

/* ---- sentences ---- */

const things = "oxtail|calamari|chicken thighs|jasmine rice|soy sauce|16/20 shrimp|toilet paper|shrimp 16/20 10/2|40 lb chicken breast|kikkoman soy sauce|pork belly|trash bags|12 oz clear cups|000030|peter pan|bangus".split("|");
group(`${SENTENCES.length} ways of asking, for ${things.length} things`, SENTENCES.flatMap((s) => things.map((t) => [s, t])), ([sentence, thing]) => {
  const plain = findLines(all, thing);
  const typed = sentence.replace("…", thing);
  return tryOne(typed, (a) => (a.lines[0] && isShort(askAbout(a.lines[0], typed)) && "the plain question") || a.lines.length !== plain.lines.length || a.lines[0] !== plain.lines[0]);
});

/* ---- written by hand ---- */

group("written by hand, in searches.ts", SEARCHES, ([typed, lead, more = {}]) => {
  const a = findLines(all, typed);
  const why = [spoken(typed, a)].filter(Boolean);
  const on = shown(a);
  const near = a.close.length > 0 || a.kind !== "closest" ? a.close : a.lines;
  if (lead && !(on[0] && lead.test(row(on[0])))) why.push(`first is ${on[0] ? row(on[0]) : "nothing"}`);
  if (lead && !more.near && a.kind !== "all" && a.several.length === 0) why.push(`only ${a.kind}`);
  if (!lead && a.kind === "all") why.push(`should match nothing, found ${a.lines.length}: ${row(on[0])}`);
  if (more.n !== undefined && a.lines.length !== more.n) why.push(`${a.lines.length} lines, not ${more.n}`);
  const odd = more.every && a.kind === "all" && a.lines.find((l) => !more.every.test(l.description) && !more.every.test(row(l)));
  if (odd) why.push(`has ${row(odd)}`);
  if (more.close && !(near[0] && more.close.test(row(near[0])))) why.push(`close: ${near[0] ? row(near[0]) : "none"}`);
  if (more.asks) {
    const message = written(on[0] ? askAbout(on[0], typed) : askUs(typed));
    if (!more.asks.test(message)) why.push(`asks: ${message.replace(/\n+/g, " / ")}`);
  }
  return why.length > 0 ? `${typed}\n         ${why.join("\n         ")}` : "";
});
const twice = SEARCHES.map(([t]) => t).filter((t, i, list) => list.indexOf(t) !== i);
if (twice.length > 0) {
  failed = true;
  console.log(`FAIL Written twice: ${twice.join(", ")}`);
}
console.log(`${answered.toLocaleString("en-US")} searches said nothing outside the fixed set, and kept every word typed.`);
process.exit(failed ? 1 : 0);
