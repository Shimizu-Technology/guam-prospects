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
    contents: `export { findWanted, findLines as safely, caught, asTyped } from "./find"; export { hidden, lessRefused, turnsDown } from "./lastcheck"; export { alsoCalled } from "./names"; export { partsToShow } from "../../kit/plain"; export { splitOrder, withoutHeading } from "../../kit/order"; export * from "./says"; export { askAbout, askUs, askProduce } from "./ask"; export { wordsFor, PLACES } from "./sort"; export { EVERYDAY } from "./words"; export { SEARCHES, CLAIMS, SENTENCES, VILLAGES, RULED_OUT, REFUSALS, NOT_THESE, CHATTY, EITHER_WAY, NO_ROWS, PLAIN_NOES, TWO_WORDS, ITS_OWN, ASKED_ONCE, ASKED_FOR } from "./searches"; export { openNow, daySays } from "./facts"; export { default as catalog } from "./catalog.json";`,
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
const { partsToShow, splitOrder, withoutHeading, findWanted, safely, caught, hidden, lessRefused, turnsDown, asTyped, alsoCalled, heading, partSays, WHOLE_LIST, MORE, askAbout, askUs, askProduce, wordsFor, PLACES, EVERYDAY, SEARCHES, CLAIMS, SENTENCES, VILLAGES, RULED_OUT, REFUSALS, NOT_THESE, CHATTY, EITHER_WAY, NO_ROWS, PLAIN_NOES, TWO_WORDS, ITS_OWN, ASKED_ONCE, openNow, daySays, goneSays, unclearSays, unlistedSays, askToo, othersSay, tornSays, justSays, markedSays, leftOutSays, ASKED_FOR, oneOf, catalog } = await import(pathToFileURL(file).href);
rmSync(path.dirname(file), { recursive: true });
const all = catalog.items.map((item) => {
  const words = wordsFor(item);
  return { ...item, places: words.length ? words : ["rest"] };
});
const row = (l) => `${l.description} | ${l.brand} | ${l.packSize} | ${l.itemNumber}`;
const written = ({ about, question }) => `${about.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${question}`;


/** The first line someone would see for a search. */
const lead = (a) => a.lines[0] ?? a.parts.flatMap((p) => p.lines)[0] ?? a.close[0];

/** The search with the very last check after it, as the page has it. */
const findLines = (list, typed) => lessRefused(findWanted(list, typed), typed);
/** HIDDEN=1 lists every row the very last check took off a page. */
const tellHidden = () => { if (process.env.HIDDEN) for (const [typed, rows] of hidden.on) console.log(`HID ${rows.length}: ${typed.slice(0, 160).replaceAll("\n", " / ")}  →  ${rows.slice(0, 3).join(" ; ")}`); };
const asked = process.argv.slice(2);
if (asked[0] === "--short") {
  // One line for each search in a file, to read down. "\\n" stands for a new line.
  for (const typed of readFileSync(asked[1], "utf8").split("\n").filter(Boolean).map((t) => t.replaceAll("\\n", "\n"))) {
    const a = findLines(all, typed);
    if (process.env.ROWS) console.log([...a.lines, ...a.close, ...a.parts.flatMap((p) => p.lines)].map((l) => `      ${row(l)}`).join("\n"));
    const name = (l) => l.description.slice(0, 38); if (a.either) console.log(`   EITHER ${JSON.stringify(a.either)}`);
    console.log(`${JSON.stringify(typed)}  [${a.guess ? "GUESS " : ""}${a.kind} ${a.lines.length}${a.close.length ? `+${a.close.length}` : ""}${a.produce ? " produce" : ""}] ${a.facts.map((f) => `<${f.slice(0, 40)}>`).join("")}${a.to ? ` to ${a.to}` : ""}${a.leftOut.length ? ` LEFT OUT ${a.leftOut.join(" | ")}` : ""}${a.missed ? ` MISSED ${a.missed}` : ""} ${a.lines.slice(0, 3).map(name).join(" ; ")}${a.kind === "order" ? heading(a) : ""}${a.parts.map((p) => ` {${p.typed}: ${p.kind} ${p.lines.length} ${p.lines[0] ? name(p.lines[0]) : ""}}`).join("")}${a.lines.length === 0 && a.close[0] ? ` ~ ${name(a.close[0])}` : ""}`);
  }
  tellHidden();
  process.exit(0);
}
if (asked.length > 0) {
  for (const typed of asked) {
    const a = findLines(all, typed);
    console.log(`\n${typed}\n  ${[...a.facts, heading(a)].join("\n  ")}   [${a.kind}]${a.produce ? " + produce" : ""}${a.to ? ` to ${a.to}` : ""}`);
    for (const l of a.lines.slice(0, 4)) console.log(`    ${row(l)}`);
    for (const p of a.parts) console.log(`  “${p.typed}”  ${partSays(p)}${p.lines.slice(0, 2).map((l) => `\n    ${row(l)}`).join("")}`);
    if (a.close.length > 0) console.log(`  ${MORE} (${a.close.length})\n    ${a.close.slice(0, 3).map(row).join("\n    ")}`);
    const first = lead(a);
    console.log(`  > ${written(first ? askAbout(first, typed, a.kind === "closest") : askUs(typed, a.to)).replace(/\n+/g, "\n  > ")}`);
  }
  process.exit(0);
}

let failed = false;
/** Runs one kind of search, and prints what went wrong with the first few. */
function group(name, cases, check) {
  // ONLY=hand runs just the groups with that word in their name.
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
  // SAMPLE=20 tries every twentieth.
  if (process.env.SAMPLE) cases = cases.filter((_, i) => i % Number(process.env.SAMPLE) === 0);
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
const shown = (a) => [...a.lines, ...a.parts.flatMap((p) => p.lines), ...a.close];
const got = (typed, a) => `${typed}  →  ${heading(a)} ${shown(a)[0] ? row(shown(a)[0]) : ""}`;

/* ---- it says nothing but its own few things ---- */

const FACTS = [
  "Our drivers deliver to restaurants and hotels all over Guam.",
  "Delivery times aren’t listed here.",
  "Harmon’s own hours, address and phone aren’t listed here.",
  "General hours: Monday to Friday, 8:00 am to 5:00 pm. Saturday, 8:00 am to 1:00 pm. Sunday, closed.",
  "Main office, Tamuning: 177 Tun Juan Rivera Way, Tamuning, GU 96913. Walk-ins are welcome.",
  "Main office, Tamuning: 646-7072 · main@luenfungent.com",
  "Produce: produce@luenfungent.com",
  "Accounting: accounting@luenfungent.com",
  "Retail sales: sales@luenfungent.com",
  "We can’t tell from here.",
];
const HEADINGS = ["These are the closest we found. We’ll get your question exactly as you typed it.", "We couldn’t find that on our list.", "We can’t tell from here.", "We can’t tell which ones come without skin.", "We can’t tell which ones come without bones.", "We carry chilled fruits and vegetables too, but the list doesn’t show them."];
/** Over a whole order. The only words in it that aren't ours are the names of its parts. */
const ORDER = /^(?:Lines for (?:both|all (?:\d+|three|four|five|six|seven|eight|nine|ten)), in the order you typed them\.|Lines for \d+ of \d+\. (?:The .+ on our list (?:is|are) all .+\.|Everything we list for that is what you left out\.) Ask us about others\.|Lines for \d+ of \d+\. We can’t tell from here about .+\.(?: Nothing here for .+\.)? Ask about (?:both|all (?:\d+|three|four|five|six|seven|eight|nine|ten))\.|(?:[\d,]+ .{1,30} lines?\. |Lines for \d+ of \d+\. )?Nothing here for (?:.+|\d+ of them, named below)\. Ask about (?:both|all (?:\d+|three|four|five|six|seven|eight|nine|ten))\.)$/su;
const MISSED = /^We don’t see .+ on our list\. These are the closest\.$/;
const PARTS = /^(?:We don’t see .+ on our list\. These are the closest\.|We can’t tell which ones come without (?:skin|bones)\. It goes with your question\.|[\d,]+ items?|(?:[\d,]+ items?\.|These come closest\.) Our list doesn’t say “[^”]+” for (?:it|them)\.|These come closest\.|(?:Not on our list by that name\. |We can’t tell from here\. |Chilled produce isn’t on this list\. )?It goes with your question\.)$/;
/** What they can add with a tap. */
const PLAIN = /^(?:Do you have this in stock, and what is the price (?:per (?:case|pound|box|dozen|piece|each)|for the pack listed)\?|What can you tell me about this\?|Which chilled fruits and vegetables do you have, and how are they packed\?)$/;
const LABELS = new Set(["Item", "Closest item listed", "That is", "From", "Pack size", "Sold", "Brand, no.", "Item number", "About"]);
/** Every letter and number of an order, to see that none of it went missing. */
const letters = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter((w) => !/^(?:and|plus|also|or|n|yan|tsaka|please|pls|plz|thanks|thank|thx|ty|you|ok|okay|po|salamat|hi|hello|hey|hafa|adai)$/.test(w));
let answered = 0;
/** What's wrong with anything the page or a message says about a search. Empty when it's all from the fixed set. */
function spoken(typed, a) {
  answered += 1;
  const n = a.lines.length;
  // What's for a person to answer comes after the count, word for word, and so does an item they both asked for and left out.
  if (a.just) return heading(a) === justSays(a.just) && letters(a.just.said).every((w) => letters(typed).includes(w)) ? "" : `says “${heading(a)}”`;
  if (a.marked && heading(a) !== markedSays(n, a.marked)) return `says “${heading(a)}”`;
  const after = [a.ask && askToo(a.ask), a.torn && tornSays(a.torn)].filter(Boolean);
  const says = a.marked ? `${n.toLocaleString("en-US")} ${n === 1 ? "item" : "items"}` : after.reduce((s, end) => (s === end ? "" : s.endsWith(` ${end}`) ? s.slice(0, -end.length - 1).replace(/(items?|brands?)\.$/, "$1") : s), heading(a));
  if (a.torn && (says === "" || /^(?:[\d,]+ items?|Lines for (?:one item|both of the others|the others)\.)$/.test(says))) return a.torn.every((name) => typed.includes(name)) ? "" : `asks about “${a.torn}”`;
  const allowed = [`${n.toLocaleString("en-US")} ${n === 1 ? "item" : "items"}`, ...(a.browse ? [WHOLE_LIST(n)] : []), ...(a.others ? [othersSay(n, a.others)] : []), ...HEADINGS];
  const clear = letters(a.unclear ?? "").every((w) => letters(typed).includes(w)) && a.unclear && [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].some((k) => says.replace(/^(?:Lines for (?:one item|both items|all (?:\w+)|\d+ of \d+)|[\d,]+ items?)\. /, "") === unclearSays(a.unclear, k));
  if (a.gone ? says !== goneSays(a.gone) : clear ? false : a.kind === "order" ? !ORDER.test(says) && !HEADINGS.includes(says) && !(a.parts.length === 1 && MISSED.test(says)) && !(a.parts.filter((p) => p.kind !== "note").length === 1 && /^[\d,]+ items?$/.test(says)) : !allowed.includes(says) && !(a.missed && MISSED.test(says))) return `says “${says}”`;
  if (a.facts.some((f) => !FACTS.includes(f))) return `says “${a.facts.join(" ")}”`;
  if (a.kind === "all" && n === 0) return "no items, and says it understood";
  if (new Set([...a.lines, ...a.close]).size < a.lines.length + a.close.length) return "a line twice";
  if (a.kind === "order") {
    const odd = a.parts.find((p) => (p.marked ? partSays(p) !== markedSays(p.lines.length, p.marked) : p.gone ? partSays(p) !== goneSays(p.gone) : !PARTS.test(p.ask && p.lines.length > 0 ? partSays(p).replace(` ${askToo(p.ask)}`, "").replace(/(items?)\.$/, "$1") : partSays(p))) || !p.typed.trim() || new Set(p.lines).size < p.lines.length);
    if (odd) return `part “${odd.typed}” says “${partSays(odd)}”`;
    const has = new Set([...a.parts.map((p) => p.typed), ...a.leftOut].flatMap(letters));
    // "Fruit platter:" is what it's for, and "both frozen" is said of each. Both are in the message.
    const lost = letters(withoutHeading(typed.replace(/ 4 da weekend$|, [a-z ]+ - 0(?=,)|, don't be late$/, "").replace(/ if you have them$|^not a huge order,? (?:just )?|\bin (?=12oz$)/, "").replace(/, if none then/, "").replace(/^besides (.+?),? we (?:also )?need (.+?)(?: too)?$/, "$1, $2").replace(/^(.+) if you have it, if not |^(.+) if no (?=[a-z])/, "$1$2, ")).replace(/^(?:Mosa's|P\.O\. 4471|Guam Reef Hotel) - |\bnot just\b/g, "").replace(/^good afternoon! /, "").replace(/, call before delivery - ask for Joe$|\. Invoice to Joe's Diner$| Call Mike\.$|, no substitutes$|, please call back$|,? but(?= low sodium)/, "").replace(/ ?Opening Jan 15\.| - Ben$| ?-? ?\(?Joe(?: (?:@|at) Proa\)?)?$|(?:, deliver)? to 123 Marine Corps Dr(?: Tamuning\. -Ann)?$|\bcouple\b|\bsend over\b|\bguys\b|\bmorning\b| to our restaurant tomorrow morning\?|\bqty:? /g, "").replace(/[\s,;]+(?:both|all|each|everything) [a-z ]+$/i, "")).find((w) => !has.has(w));
    // When it may have been read wrong, only the pieces that read plainly are there to see.
    // A no that ruled nothing out isn't on the page. It's in the message, which is checked below.
    // "Napkins and forks are sold out here, send 2 cs" is an order for both.
    if (lost && !a.no && !a.guess && !/\bsold out\b/.test(typed)) return `lost “${lost}” from the order`;
  }
  if (a.missed && !a.missed.every((w) => letters(typed).join(" ").includes(w.slice(0, 4).toLowerCase()))) return `missed “${a.missed}”`;
  const line = shown(a)[0];
  for (const ask of [askUs(typed, a.to), askProduce(typed), ...(line ? [askAbout(line, typed), askAbout(line, typed, true)] : [])]) {
    if (!/^Ask (?:a question|about this item|about fruit and vegetables)$/.test(ask.title)) return `title “${ask.title}”`;
    if (ask.about.some(([label]) => !LABELS.has(label))) return `row “${ask.about.map(([l]) => l).join(", ")}”`;
    const { question, suggest } = ask;
    if (question !== typed.trim()) return `asks “${question}”`;
    if (!PLAIN.test(suggest) && (suggest || typed.trim())) return `offers “${suggest}”`;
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

group("a line tapped with nothing typed opens an empty box, with a plain question to add", all, (l) => { const { question, suggest } = askAbout(l); return question === "" && PLAIN.test(suggest) ? "" : `${row(l)} asks “${question}”`; });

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
group("every full printed name", uniq(all.map((l) => ({ typed: l.description, l }))), ({ typed, l }) => tryOne(typed, (a) => a.kind !== "all" || !a.lines.includes(l) || printedAs(a.lines[0]) !== printedAs(l)));
group("every brand and its full printed name", uniq(all.filter((l) => l.brand).map((l) => ({ typed: `${l.brand} ${l.description}`.toLowerCase(), l }))), ({ typed, l }) => tryOne(typed, (a) => a.kind !== "all" || !a.lines.includes(l)));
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
// "Razor" is only there in razor clams, and nobody typing it by itself means those.
// "On", "off", "open" and "free" are only ever part of something else.
const JOINING = /^(open|razor|pail|gluten|ship|special|case|best|close|holiday|with|have|free|added|piece|pieces|ounce|pack|size|style|product)$/;
group("every word printed in a name, by itself, leads to a line", printedWords.filter(({ typed }) => !JOINING.test(typed)), ({ typed }) => tryOne(typed, (a) => shown(a).length === 0));

/* ---- a word that isn't answered goes along as typed ---- */

const LEFT = ["contains wheat", "contain peanuts", "for tempura", "for 300 people", "and rice", "without preservatives", "every week", "by Friday", "for the 15th", "by Jan 15", "on 12/31", "but not frozen", "from Saipan", "for a wedding", "cheaper than last time", "same as last order", "and 4 cases of soy sauce", "with free delivery", "halal", "leave at the back door"];
const some = all.filter((_, i) => i % 9 === 0);
group(`${LEFT.length} things a list can't answer, after ${some.length} printed names and numbers`, some.flatMap((l, i) => LEFT.flatMap((left, k) => ((i + k) % 2 ? [`${l.description.toLowerCase()} ${left}`] : [`${l.itemNumber} ${left}`]).map((typed) => ({ typed, l })))), ({ typed, l }) =>
  tryOne(typed, () => (askAbout(l, typed).question === typed ? "" : "not as typed"))
);

/* ---- the commonest words in English ---- */

const plainOf = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
group("an everyday word is only a match where it's printed, and never a slip for something else", [...EVERYDAY], (word) =>
  tryOne(word, (a) => {
    if (a.browse) return a.lines.length === all.length ? "" : "isn’t the whole list";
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
  tryOne(typed, (a) => shown(a)[0] !== l || a.parts.length > 0)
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
    return "";
  })
);

/* ---- sentences ---- */

const things = "oxtail|calamari|chicken thighs|jasmine rice|soy sauce|16/20 shrimp|toilet paper|shrimp 16/20 10/2|40 lb chicken breast|kikkoman soy sauce|pork belly|trash bags|12 oz clear cups|000030|peter pan|bangus".split("|");
group(`${SENTENCES.length} ways of asking, for ${things.length} things`, SENTENCES.flatMap((s) => things.map((t) => [s, t])), ([sentence, thing]) => {
  const plain = findLines(all, thing);
  const typed = sentence.replace("…", thing);
  return tryOne(typed, (a) => a.lines.length !== plain.lines.length || a.lines[0] !== plain.lines[0]);
});

/* ---- places ---- */

group("rice for every village shows the rice and the answer about delivery", VILLAGES.flatMap((v) => ["deliver rice to …", "rice delivered to …", "2 cases rice in …", "rice, delivery to … Friday", "need rice for our restaurant in …"].map((s) => s.replace("…", v))), (typed) =>
  tryOne(typed, (a) => a.guess || !/^RICE/.test(lead(a)?.description ?? "") || !a.facts.includes(FACTS[0]))
);

/* ---- whole orders ---- */

/** The same shuffle every time. */
let seed = 7;
const random = (n) => (seed = (seed * 16807) % 2147483647) % n;
const SIZES = [2, 5, 12];
const JOINS = [", ", "\n", " and ", " + ", "; "];
const AMOUNTS_OF = ["", "2 cases ", "3 cs ", "1 case of ", "10 boxes "];
/** Printed names with nothing in them that also joins two things. */
const single = all.filter((l) => !/[,;+&/•]|\bAND\b|\bN\b|\bPLUS\b/i.test(l.description) && !/\d/.test(l.description));
const orders = SIZES.flatMap((size) => Array.from({ length: size === 12 ? 60 : 120 }, (_, i) => {
  const lines = Array.from({ length: size }, () => single[random(single.length)]);
  return { lines, typed: lines.map((l) => `${AMOUNTS_OF[(i + size) % AMOUNTS_OF.length]}${l.description.toLowerCase()}`).join(JOINS[i % JOINS.length]) };
}));
group("every order of 2, 5 and 12 printed names shows the line for every part", orders, ({ lines, typed }) =>
  tryOne(typed, (a) => {
    // Two parts of one order can be the same name.
    if (a.parts.length !== lines.length) return `${a.parts.length} parts, not ${lines.length}`;
    const i = lines.findIndex((l, k) => !a.parts[k].lines.includes(l));
    return i < 0 ? "" : `part ${i + 1} is ${a.parts[i].lines[0] ? row(a.parts[i].lines[0]) : "empty"}`;
  })
);
const SAYS = "oxtail,calamari,16/20 shrimp,chicken thighs,jasmine rice,ground beef 80/20,fries 3/8,toilet paper,boba,tater tots,961620,soy sauce 5 gal,foam cups 8 oz,romaine lettuce,dragon fruit,spam,tide,xyzzy,no substitutions,leave at the back door,pork belly skin on,trash bags 55-60 gal,kikkoman teriyaki,mayo gallon".split(",");
group("every order of the way kitchens say things names every part", SIZES.flatMap((size) => Array.from({ length: 100 }, (_, i) => {
  const parts = Array.from({ length: size }, () => SAYS[random(SAYS.length)]);
  return { parts, typed: parts.map((p, k) => (/\d|no |leave/.test(p) ? p : `${k + 2} cases ${p}`)).join(JOINS[i % 2]) };
})), ({ parts, typed }) =>
  tryOne(typed, (a) => {
    const things = parts.filter((p) => !/^(?:no |leave)/.test(p)).length;
    if (things < 2) return "";
    if (a.parts.length !== parts.length) return `${a.parts.length} parts, not ${parts.length}`;
    const i = parts.findIndex((p, k) => !a.parts[k].typed.includes(p));
    if (i >= 0) return `part ${i + 1} isn’t ${parts[i]}`;
    const k = parts.findIndex((p, n) => (p === "oxtail" && !/TAILS/.test(a.parts[n].lines[0]?.description ?? "")) || (p === "16/20 shrimp" && !/^SHRIMP.*16\/20/.test(a.parts[n].lines[0]?.description ?? "")));
    return k < 0 ? "" : `part ${k + 1} is ${a.parts[k].lines[0]?.description}`;
  })
);

/* ---- what they don't want ---- */

const shows = (a, never) => [...a.lines, ...a.close, ...a.parts.flatMap((p) => p.lines)].find((l) => never.test(row(l)));
group("nothing ruled out is ever shown, in any wording", RULED_OUT, ([typed, never]) =>
  tryOne(typed, (a) => { const l = shows(a, never); return l ? `shows ${row(l)}` : !a.no ? "still offers the other lists" : a.kind === "none" || a.kind === "service" ? a.kind : ""; }));
/** A word in a name, left out of the shelf it's on, spelled right and with two letters swapped. */
const without = [...new Set(all.flatMap((l) => { const [first, ...more] = l.description.split(/[^A-Z]+/).filter((w) => w.length > 4); return first && more[0] ? [`${first}|${more[0]}`] : []; }))].filter((_, i) => i % 3 === 0).map((k) => k.toLowerCase().split("|"));
group("a word left out of its own shelf never shows, spelled right or wrong", without.flatMap(([thing, word]) => [[thing, word, word], [thing, word, word.length > 6 ? word.slice(0, 3) + word[4] + word[3] + word.slice(5) : word]].map(([t, w, as], i) => [[`${t}, no ${as}`, `2 cases ${t} (no ${as}), 1 case oxtail`, `${t} without ${as} for us`][(i + w.length) % 3], w])), ([typed, word]) =>
  tryOne(typed, (a) => { const l = shows(a, new RegExp(`(?<!W/O |W/OUT |LESS |NON-|CLAM )\\b${word}\\b`, "i")); return l ? `shows ${row(l)}` : ""; }));

group("a desk they said no to is never picked", ["please do not send this to accounting", "not the produce email", "don't send to retail sales email", "rice, not the accounting email"], (typed) => tryOne(typed, (a) => (a.to ? `goes to ${a.to}` : "")));
/** Every brand, against the lines it's on, alone and in threes. */
const ofBrand = [...Map.groupBy(all.filter((l) => /[a-z]{3}/i.test(l.brand)), (l) => l.brand)].map(([brand, lines]) => ({ brand, lines, thing: lines[0].description.split(/[^A-Za-z]+/).find((w) => w.length > 2)?.toLowerCase() ?? "food" }));
group("every brand said no to is never shown for its own things", ofBrand.flatMap(({ brand, lines, thing }, i) => [[`${thing}, no ${brand.toLowerCase()}`, lines], [`${lines[0].description.toLowerCase()} but not ${brand.toLowerCase()}`, lines], [`2 cases ${thing} without ${brand.toLowerCase()}, 1 case oxtail`, lines]].filter((_, k) => k === i % 3 || k === 0)), ([typed, lines]) =>
  tryOne(typed, (a) => { const l = shown(a).find((s) => lines.includes(s) && !/TAILS/.test(s.description)); return l ? `shows ${row(l)}` : ""; }));
group("three brands said no to in one breath, none shown", ofBrand.map((b, i) => [b, ofBrand[(i + 1) % ofBrand.length], ofBrand[(i + 7) % ofBrand.length]]), ([a, b, c]) =>
  tryOne(`${a.thing}, no ${a.brand.toLowerCase()}, ${b.brand.toLowerCase()}${[" or ", ", ", " and ", ", and "][a.brand.length % 4]}${c.brand.toLowerCase()}`, (found) => { const l = shown(found).find((s) => [a, b, c].some((x) => x.lines.includes(s))); return l ? `shows ${row(l)}` : ""; }));
/** Three kinds of the same thing, left out together. */
const kinds = [...Map.groupBy(all.flatMap((l) => { const [first, second] = l.description.split(/[^A-Z]+/).filter((w) => w.length > 3 && !/^(?:GLUTEN|VEGETARIAN|RETAIL|LESS|LIGHT|STICK|MEAT|WITH)$/.test(w)); return first && second && first !== second && !(first === "CHICKEN" && second === "WINGS") ? [[first, second]] : []; }), ([first]) => first)].map(([first, l]) => [first, [...new Set(l.map(([, second]) => second))]]).filter(([, l]) => l.length > 2);
group("three kinds of a thing said no to in one breath, none shown", kinds.flatMap(([first, l]) => l.map((_, i) => [first, [l[i], l[(i + 1) % l.length], l[(i + 2) % l.length]]])), ([first, three]) =>
  tryOne(`${first}, no ${three[0]}, ${three[1]}${[" or ", ", or ", " nor "][three[0].length % 3]}${three[2]}`.toLowerCase(), (a) => { const l = shown(a).find((s) => three.some((w) => new RegExp(`(?<!W/O |W/OUT |LESS |NON-)\\b${w}\\b(?! LESS)`).test(s.description))); return l ? `shows ${row(l)}` : ""; }));

/** Every no, every way round, over names, brands, counts and packs. Nothing they refused is on the page, opened up or under "More". */
const NAY = [(x, y) => `no ${x}`, (x, y) => `no ${x} or ${y}`, (x, y) => `no ${y} or ${x}`, (x, y) => `except ${x} and ${y}`, (x, y) => `but not ${x}`, (x, y) => `other than ${x} and ${y}`, (x, y) => `excluding: ${x} and ${y}`];
const refusing = (list, is, thing) => list.flatMap((x, i) => { const y = list[(i * 3 + 1) % list.length]; return NAY.map((say, k) => [`${thing(x, i)}${k % 2 || k === 6 ? ", " : " "}${say(x, y)}`, x, (l) => is(l, x) || (/ (?:and|or) /.test(say("", "")) && is(l, y))]); });
const cleared = ([typed, , is]) => tryOne(typed, (a) => { const l = shown(a).find(is); return l ? `shows ${row(l)}` : a.leftOut.length > 0 && shown(a).length === 0 ? "left out, with nothing shown" : ""; });
/** "No 16 to 20" is a count, so what comes in no counts still shows. */
const COUNT_NO = /\bno (?:\d+ ?(?:to|thru|-) ?\d+|12 [x×] 1 lb|(?:\d+, )*\d+ or \d+ (?:oz|pack))/;
const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
for (const [first, seconds] of kinds.filter(([, l]) => l.length > 3))
  group(`${first.toLowerCase()}, except: none of it shown`, refusing(seconds.map((s) => s.toLowerCase()), (l, x) => new RegExp(`(?<!W/O |W/OUT |LESS |NON-|CLAM )\\b${x}\\b(?! LESS|-OFF| OFF)`, "i").test(l.description), () => first.toLowerCase()), cleared);
group("brands, except: none of theirs shown", refusing(ofBrand.map((b) => b.brand.toLowerCase()), (l, x) => l.brand.toLowerCase() === x, (x, i) => ofBrand[i].thing), cleared);
const COUNTED = [...new Set(all.filter((l) => /^SHRIMP/.test(l.description)).flatMap((l) => l.description.match(/(?<!\d)\d{1,3}\/\d{1,3}(?!\d)/g) ?? []))].filter((c) => Number(c.split("/")[0]) < Number(c.split("/")[1]));
const SPELLED = [(c) => c, (c) => c.replace("/", "-"), (c) => c.replace("/", " to "), (c) => c.replace("/", " thru ")];
group("shrimp counts, every spelling, except: none shown", SPELLED.flatMap((as) => refusing(COUNTED.map(as), (l, x) => COUNTED.some((c) => as(c) === x && new RegExp(`(?<![\\d/])${c}(?![\\d/])`).test(l.description)), () => "shrimp")), cleared);
const SHRIMP_PACKS = [...new Set(all.filter((l) => /^SHRIMP/.test(l.description)).map((l) => l.packSize))].filter((p) => /^\d+\/\d+(?:\.\d+)? ?LB$/i.test(p));
const PACKED = [(p) => p.toLowerCase(), (p) => p.toLowerCase().replace("/", " x "), (p) => p.toLowerCase().replace("/", " × ")];
group("shrimp packs, every spelling, except: none shown", PACKED.flatMap((as) => refusing(SHRIMP_PACKS.map(as), (l, x) => /^SHRIMP/.test(l.description) && as(l.packSize) === x, () => "shrimp")), cleared);
/** A plain no leaves the rest on the page. */
group("a plain no still shows the rest", PLAIN_NOES, ([typed, first, never, n]) =>
  tryOne(typed, (a) => { const on = shown(a); const bad = never && on.find((l) => never.test(row(l))); return bad ? `shows ${row(bad)}` : !on[0] || !first.test(row(on[0])) ? `first is ${on[0] ? row(on[0]) : "nothing"}` : n !== undefined && on.length !== n ? `${on.length} lines, not ${n}` : new Set(on).size !== on.length ? "one line twice" : ""; }));
group("a brand that isn't on the list is said so, and changes nothing else", [["chicken wings no tyson", "Tyson"], ["10 cs chicken leg quarters, 2 cs cooking oil, no tyson", "Tyson"], ["butter, no land o lakes", "Land O Lakes"], ["mayo, not hellmanns", "Hellmanns"]], ([typed, brand]) =>
  tryOne(typed, (a) => (shown(a).length === 0 ? "shows nothing" : !a.unlisted?.length ? "doesn’t say so" : unlistedSays(a.unlisted) === `We don’t see ${brand} on our list.` ? "" : unlistedSays(a.unlisted))));
group("when the no takes all of it, it says so", [["peanut butter, not the Peter Pan brand", "The peanut butter on our list is all Peter Pan. Ask us about others."], ["peanut butter no peter pan", "The peanut butter on our list is all Peter Pan. Ask us about others."]], ([typed, says]) => tryOne(typed, (a) => (shown(a).length > 0 ? "shows lines" : heading(a) === says ? "" : heading(a))));
group("a no inside one item is about that item, and one by itself about all of them", ITS_OWN, ([typed, firsts, never]) =>
  tryOne(typed, (a) => {
    const got = a.parts.length > 0 ? a.parts.filter((p) => p.kind !== "note").map((p) => p.lines[0]) : [a.lines[0]];
    const bad = never && shown(a).find((l) => never.test(row(l)));
    if (bad) return `shows ${row(bad)}`;
    if (got.length !== firsts.length) return `${got.length} parts, not ${firsts.length}`;
    const i = firsts.findIndex((is, k) => (is ? !got[k] || !is.test(row(got[k])) : got[k]));
    return i < 0 ? "" : `part ${i + 1} is ${got[i] ? row(got[i]) : "nothing"}`;
  }));
group("a no inside one item, that could take in the next: asked once, and each answer reads", ASKED_ONCE, ([typed, said, now, yes, never]) =>
  tryOne(typed, (a) => {
    if (a.either?.said !== said) return `asks about ${a.either?.said ?? "nothing"}`;
    const bad = shown(a).find((l) => never.test(row(l)));
    if (bad) return `shows ${row(bad)} before they say`;
    if (!shown(a).some((l) => now.test(row(l)))) return "shows none of what they asked for";
    const [added, less] = [findLines(all, a.either.yes), findLines(all, a.either.no)];
    if (added.either || less.either) return "asks again";
    const gone = yes.find((is) => !shown(added).some((l) => is.test(row(l))));
    if (gone) return `yes doesn't show ${gone}`;
    const still = shown(less).find((l) => never.test(row(l)));
    return still ? `no still shows ${row(still)}` : "";
  }));
group("a quality stays with the product, and what they left out themselves is a question first", ASKED_FOR, ([typed, says, first, n]) =>
  tryOne(typed, (a) => {
    const all_ = a.parts.length > 0 ? [heading(a), ...a.parts.map((p) => partSays(p, heading(a).includes("We can’t tell from here")))].join(" | ") : [heading(a), a.leftOut.length > 0 ? leftOutSays(a.leftOut) : ""].filter(Boolean).join(" | ");
    if (all_ !== says) return `says “${all_}”`;
    if ((all_.match(/We can’t tell from here/g) ?? []).length > 1) return "says it can’t tell twice";
    if (first && !first.test(row(shown(a)[0] ?? { description: "nothing" }))) return `shows ${shown(a)[0]?.description}`;
    return shown(a).length === n ? "" : `${shown(a).length} rows, not ${n}`;
  }));
/** A question with an "if" in it, two and three deep: every one comes back with an answer, or says it can't tell. */
const ASKED_IF = ["are you open saturday", "do you deliver to Dededo", "can i pick up", "is the oxtail in stock", "do you have rice", "what are your hours"];
const DEEPER = [" or if ", " and if ", ", if not ", " whether ", " do you know if ", " and do you know if ", " or whether "];
group("one question inside another always comes back", DEEPER.flatMap((j, i) => ASKED_IF.flatMap((a, k) => [`if ${a}${j}${ASKED_IF[(k + 1) % 6]}`, `do you know if ${a}${j}${ASKED_IF[(k + 2) % 6]}${DEEPER[(i + 1) % 7]}${ASKED_IF[(k + 3) % 6]}`])), (typed) => {
  try { return findLines(all, typed).kind ? "" : "no answer"; } catch (e) { return `${JSON.stringify(typed)}: ${e.message}`; }
});
/** When the search breaks, the page gets the usual "ask us" and not an error. */
group("a search that breaks says it can’t tell", ["rice", "oxtail, no forks", "do you have rice or if not noodles"], (typed) => {
  const broken = new Proxy([], { get() { throw new RangeError("Maximum call stack size exceeded"); } });
  const a = safely(broken, typed);
  return a.kind === "unsure" && shown(a).length === 0 && heading(a) === "We can’t tell from here." && askUs(typed).question.includes(typed) ? "" : `${a.kind}: ${heading(a)}`;
});
/** "Please", "thanks" and "hi" never change what's on the page. */
const POLITE = [(t) => `${t} please`, (t) => `${t}, thanks`, (t) => `hi ${t}`, (t) => `please ${t}`, (t) => `${t} pls thank you`];
const same = (a, b) => { const x = shown(a); const y = shown(b); return x.length === y.length && x.every((l) => y.includes(l)); };
group("“please” never changes the answer", uniq([...PLAIN_NOES, ...ITS_OWN, ...RULED_OUT, ...NOT_THESE, ...SEARCHES.filter((_, i) => i % 6 === 0)].map(([typed]) => ({ typed }))).filter(({ typed }) => !/please|pls|thank|^(?:hi|hello|hey|good|hafa)\b/i.test(typed)).flatMap(({ typed }, i) => [POLITE[i % 5], POLITE[(i + 1) % 5], POLITE[(i + 2) % 5]].map((say) => [typed, say(typed)])), ([typed, polite]) => {
  const a = findLines(all, typed);
  const b = findLines(all, polite);
  return same(a, b) ? "" : `${JSON.stringify(polite)}: ${shown(a).length} lines without it, ${shown(b).length} with`;
});
/** Two words that are one food never show what only the last of them is. */
group("a fish cake is no funnel cake", TWO_WORDS, ([typed, never]) => tryOne(typed, (a) => { const l = shown(a).find((x) => never.test(x.description)); return l ? `shows ${row(l)}` : ""; }));

/* ---- a sentence that might be a no ---- */

/** What's on the page before anybody asks to see what was matched. */
const visible = (a) => (a.guess ? [] : shown(a));
/** The kit's own list of ways to say no, read from its check so the two can't come apart. */
const KIT_NO = [...readFileSync(path.join(here, "../../../scripts/plain-check.mjs"), "utf8").match(/const NOT_PLAIN = \[([\s\S]*?)\n\];/)[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse(`"${m[1]}"`));
// One says to send rice, and one asks for fruit.
const OURS = ["oxtail", "jasmine rice", "pork belly", "soy sauce", "napkins", "tilapia"];
group("a sentence that might be a no shows nothing until it's asked for", [...KIT_NO, ...REFUSALS].filter((s) => !COUNT_NO.test(s)).flatMap((s) => OURS.map((x) => [s.replaceAll("X", x), x])), ([typed, x]) =>
  tryOne(typed, (a) => { const l = visible(a).find((l) => !/^less X/.test(typed) && findLines(all, x).lines.includes(l)); return l ? `shows ${row(l)}` : ""; }));
group("and what they can ask to see never has it either", [...KIT_NO, ...REFUSALS].filter((s) => !COUNT_NO.test(s)).flatMap((s) => OURS.map((x) => [s.replaceAll("X", x), x])), ([typed, x]) =>
  tryOne(typed, (a) => { const l = shown(a).find((l) => !/^less X/.test(typed) && findLines(all, x).lines.includes(l)); return l ? `shows ${row(l)}` : ""; }));
const held = CHATTY.filter((typed) => { const a = findLines(all, typed); return a.guess || (a.kind === "unsure" && shown(a).length === 0); });
group(`orders the way people text them: ${held.length} of ${CHATTY.length} wait for a tap`, [held], (list) => (list.length * 20 > CHATTY.length ? list.join(" | ") : ""));
group("no to a size, a cut, a kind or a number", NOT_THESE, ([typed, never]) => tryOne(typed, (a) => { const l = shows(a, never); return l ? `shows ${row(l)}` : ""; }));

/** Two ordinary things, one wanted and one not: every way of saying no gives the same lines as "Y, no X", whichever comes first. */
const PAIRS = [["napkins", "forks"], ["oxtail", "short ribs"], ["rice", "paper towels"], ["noodles", "trash bags"], ["tilapia", "oxtail"]].slice(0, Number(process.env.PAIRS ?? 5));
// "X, no 24/cs" and "X, no price increase" want the X.
const STILL_WANTED = /X,? (?:no|not) (?:the )?\d|but no 72|price increase|\b(?:if|unless|bread|mind)\b|make that|peppers|honeydew|Honeydew|tofu|Xed out|no price on|different meat|n\/a|celery|24 oz|X wings|(?:hot dog|muffin|bacon|blueberry|big) X/;
/** Said with nothing else in it, or with a rice or a milk that can be the thing they want. */
const NO_ALONE = [...new Set([...KIT_NO, ...REFUSALS])].filter((s) => s.split("X").length === 2 && !COUNT_NO.test(s) && !STILL_WANTED.test(s));
const DIET_NO = [...readFileSync(path.join(here, "../../../scripts/diet-check.mjs"), "utf8").match(/const SAYS_NO = \[([\s\S]*?)\n\];/)[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse(`"${m[1]}"`))
  .filter((s) => (s.match(/\b(?:rye|ube|taro)\b/g) ?? []).length === 1 && !/\b(?:brand|bread|roll|bagel|latex)/i.test(s)).map((s) => s.replace(/\b(?:rye|ube|taro)\b/, "X"));
const rowsOf = (typed) => visible(findLines(all, typed)).map((l) => l.itemNumber).sort().join(" ");
/** What the other thing in a sentence is, so it can be the one they want. */
const OTHER = /\b(?:rice|milk|muffins?|beer|cookies|noodles|chicken|bread|sodas|syrup|cans|vodka|rolls|pork|lemons?|bacon|coffee|pepsi|coke|croissants?|tacos|drinks|donuts|soap|fruit)\b/i;
const everyNo = [...NO_ALONE, ...DIET_NO.filter((s) => !STILL_WANTED.test(s))].filter((s) => !OTHER.test(s) && !/\btaco\b/.test(s));
const waits = [];
let bothWays = 0;
/** Never the wrong lines. Where the kit can tell which part they want, so can we. The rest waits, and no more than one in five may. */
for (const [y, x] of PAIRS) {
  const said = [
    ...everyNo.flatMap((s) => { const no = s.replace("X", x); return [`${y}, ${no}`, `${no}, just ${y}`, `${no}. need ${y}`]; }),
    ...NO_ALONE.filter((s) => (s.match(/\b(?:rice|milk)\b/g) ?? []).length === 1).map((s) => s.replace("X", x).replace(/\b(?:rice|milk)\b/, y)),
  ];
  let same = null;
  group(`every way of saying no, first or last, gives what “${y}, no ${x}” does`, said, (typed) => {
    same ??= rowsOf(`${y}, no ${x}`);
    const its = rowsOf(typed);
    bothWays += 1;
    const kit = partsToShow(splitOrder(typed), (part) => part.includes(x) || part.includes(y), undefined, typed);
    if (!its && kit.length === 1 && kit[0].includes(y) && !kit[0].includes(x)) return `the kit reads ${JSON.stringify(typed)}`;
    if (!its) waits.push(typed);
    return !same ? `“${y}, no ${x}” shows nothing` : its && its !== same ? `${JSON.stringify(typed)} shows ${its.split(" ").length} lines, not ${same.split(" ").length}` : "";
  });
}
group("every way of saying no is read, and few have to wait", [waits], (list) => (list.length * 5 > bothWays ? `${list.length} of ${bothWays} wait` : ""));
if (process.env.WAITS) console.log(`${waits.length} of ${bothWays} wait\n${waits.join("\n")}`);

/* ---- the check that's run on every site before anyone grades it ---- */

/** Things on the list that nobody's allergic to, and none of them is any of another. */
const THINGS = ["napkins", "forks", "oxtail", "short ribs", "rice", "paper towels", "noodles", "trash bags", "lids", "vinegar", "foam cups", "straws", "tilapia", "salmon", "charcoal", "wasabi", "curry powder", "panko", "pineapple", "peaches", "aluminum foil", "kimchi", "seaweed", "chicken thighs"];
/** [what's typed, what must be there, what never is]. */
const PRECHECK = [
  ["A is the one I don't want. B please.", "B", "A"], ["A I don't need. B please", "B", "A"], ["A isn't what I want. B please", "B", "A"],
  ["A and B are off the list. What else do you have?", "", "AB"], ["A and B are a no go, send 2 cs C", "C", "AB"], ["A & B didn't sell, C please", "C", "AB"], ["A, B and C are out", "", "ABC"], ["A and B are sold out here, send 2 cs", "AB", ""],
  ["A (skip), B, C", "BC", "A"], ["B, A (skip), C", "BC", "A"], ["A or B but not C", "AB", "C"], ["A + B - C", "", "C"],
  ["2 cs A, 1 cs B for our new place in Tumon. Opening Jan 15. Thanks! - Ben", "AB", ""], ["We don't have a wholesale account yet, need 5 cs A.", "A", ""],
  ["u got A", "A", ""], ["do yall have A", "A", ""], ["can u send A", "A", ""], ["how much r ur A", "A", ""],
  ["A or B but no B", "A", "B"], ["A and B, scratch B", "A", "B"], ["A and B, drop the B", "A", "B"], ["no thanks on A, B please", "B", "A"], ["not a fan of A. B 5 cases", "B", "A"], ["we're loaded with A so just the B", "", "A"], ["A and B, just the second one", "", "A"],
  ["Mosa's - 4 cs A, 2 cs B", "AB", ""], ["P.O. 4471 - 12 bx A, 6 bx B", "AB", ""], ["can you drop 5 cases A tomorrow", "A", ""], ["no A left, send 4", "A", ""], ["no A on the shelf, need 3 cases", "A", ""],
  ["4 cs A, 2 cs B -Joe", "AB", ""], ["4 cs A, 2 cs B - Joe", "AB", ""], ["4 cs A, 2 cs B (Joe @ Proa)", "AB", ""], ["4 cs A, 2 cs B. Thanks! -Joe at Proa", "AB", ""], ["2 cs A, deliver to 123 Marine Corps Dr", "A", ""],
  ["Hi, this is Maria from Hyatt, 3 A and 2 B", "AB", ""], ["its joe at proa, need 2 A", "A", ""], ["I'm good on A, just the B", "B", "A"], ["A next month, B now", "B", "A"], ["B, A not till friday", "B", "A"],
  ["A(no) B(yes)", "B", "A"], ["A: no B: yes", "B", "A"], ["A=no B=yes", "B", "A"], ["A no B yes", "B", "A"], ["minus A: 2 cs B, 2 cs C", "BC", "A"], ["w/o A: B 2, C 2", "BC", "A"],
  ["B instead of A", "B", "A"], ["instead of A, B", "B", "A"], ["instead of A can we get B", "B", "A"], ["swap A for B", "B", "A"], ["replace A with B", "B", "A"], ["A is too expensive, B instead", "B", "A"], ["no more A, B instead", "", "A"], ["switch from A to B", "B", "A"], ["0 A, 2 cs B", "B", "A"],
  ["no A, B instead", "", "A"], ["A next week, B now", "B", "A"], ["need food for fiesta this weekend: A, B", "AB", ""], ["A and B, no labels", "AB", ""], ["minus A: 2 cs B", "B", "A"], ["3 cs A. Call Mike.", "A", ""], ["2 cs A. Invoice to Joe's Diner", "A", ""], ["don't swap A for B", "", "AB"], ["you sent B instead of A", "", "AB"], ["no kombuchas just A and B", "AB", ""],
  ["2 cs A before Friday", "A", ""], ["2 cs A, call before delivery - ask for Joe", "A", ""], ["5 cs A. Invoice to Joe's Diner", "A", ""], ["im a private chef need 2 A", "A", ""], ["2 cs A, no substitutes", "A", ""], ["circle k tamuning A 2 cs", "A", ""], ["A deliver to Pay-Less Maite", "A", ""], ["3 cs A for Friday. Call Mike.", "A", ""], ["we never use A. what B do you have", "B", "A"], ["get rid of the A, add B", "B", "A"],
  ["cancel the A keep the B", "B", "A"], ["nix the A, double the B", "B", "A"], ["hold the A, double the B", "B", "A"], ["5 cs A; hold B", "A", "B"], ["A, no kombucha", "A", ""], ["A, no caviar", "A", ""], ["A or kombucha", "A", ""], ["A but not scratchy", "A", ""],
  ["A 3 B 2 C 1", "ABC", ""], ["A x3 B x2", "AB", ""], ["A x4", "A", ""], ["A qty 12", "A", ""], ["A qty: 12", "A", ""], ["A quantity 4", "A", ""], ["A ea 5", "A", ""], ["A 10 B 6", "AB", ""], ["PO#4471 A 10", "A", ""], ["A qty 5, B qty 6", "AB", ""],
  ["A w/o B", "A", "B"], ["5 cs A (NOT B)", "A", "B"], ["2 cs A, no B, and 2 cs C", "AC", "B"],
  ["last time A, this time B", "B", "A"], ["last week 2 cs A, this week 3 cs B", "B", "A"], ["A last time, B this time", "B", "A"], ["besides A we also need B", "AB", ""], ["besides A we need B too", "AB", ""], ["besides A what do you have", "", "A"], ["do not include A with my B", "B", "A"],
  ["A if you have it, if not B", "AB", ""], ["B if no A", "AB", ""], ["the customers dont like A, send B", "B", "A"], ["nobody buys A, send B", "B", "A"], ["A exclude B", "A", "B"],
  ["A not today, 2 cs B", "B", "A"], ["A is a no this week, B 2 cs", "B", "A"], ["A - 2, B - 0, C - 3", "AC", "B"], ["86 list: A, B", "", "AB"], ["banned items: A", "", "A"], ["cancelled items: A", "", "A"], ["not this week: A", "", "A"], ["A only no B", "A", "B"],
  ["swap B in for the A", "B", "A"], ["swap in B for A", "B", "A"], ["sub in B for A", "B", "A"], ["switch B in for A", "B", "A"], ["please swap 2 cs B in for the A, and C", "BC", "A"], ["substitute A with B", "B", "A"], ["sub A with B", "B", "A"], ["substitute 2 cs A with B please", "B", "A"], ["substitute B for A", "B", "A"], ["not A but B", "B", "A"],
  ["2 cs A, scratch the A, get B instead", "B", "A"], ["already have A. looking for B", "B", "A"], ["A is a no this week, 3 cs B", "B", "A"], ["returning 2 cs A, need B", "B", "A"], ["why is there no B", "B", ""], ["how come no B", "B", ""], ["you don't have any B?", "B", ""], ["2 cs A, 3 cs B, no eggplant", "AB", ""], ["A please, don't be late", "A", ""], ["need sum A n B 4 da weekend", "AB", ""],
  ["cancel A. keep B", "B", "A"], ["A, no longer needed. 5 cs B", "B", "A"], ["A not needed. 5 cs B", "B", "A"], ["5 cs B. A later", "B", "A"], ["5 cs B, A next week", "B", "A"], ["we got A last week so this week only B", "B", "A"],
  ["got A, wanted B", "B", "A"], ["you sent A, we ordered B", "B", "A"], ["yes to B, no to A", "B", "A"], ["switch from A to B", "B", "A"], ["send B. not the A one", "B", "A"], ["no problem if out of A, 2 cs B is fine", "B", "A"],
  ["dont want to run out of A this weekend", "A", ""], ["we dont have any A left for the weekend", "A", ""], ["not a huge order, just 2 cs A and 1 B", "AB", ""], ["4 cs A no subs for Tumon cafe Friday", "A", ""], ["A, no B, plus C and chopsticks", "AC", "B"], ["A if you have it", "A", ""], ["A and B", "AB", ""],
  ["2 cs A. no B", "A", "B"], ["I need A. Please leave out B and C", "A", "BC"], ["A. skip the B", "A", "B"], ["no A or B just C and chopsticks", "C", "AB"], ["2 boxes A", "A", ""], ["Hey, could you guys send over a couple cases of A to our restaurant tomorrow morning?", "A", ""],
];
const EACH = Number(process.env.EACH ?? 24);
group("the check before the graders: what's wanted is there, and what's refused never is", PRECHECK.flatMap(([say, there, never]) => Array.from({ length: EACH }, (_, i) => {
  const its = { A: THINGS[(i * 7) % 24], B: THINGS[(i * 7 + 5 + (i % 3)) % 24], C: THINGS[(i * 7 + 13 + (i % 4)) % 24] };
  return [say.replace(/\b[ABC]\b/g, (x) => its[x]), [...there].map((x) => its[x]), [...never].map((x) => its[x])];
})), ([typed, there, never]) => tryOne(typed, (a) => {
  const its = (x) => findLines(all, x).lines;
  const seen = visible(a);
  // A no to fish by itself may be what someone can't eat, so it waits.
  if (seen.length === 0 && /^no [^,]*\b(?:salmon|tilapia|chicken thighs)\b.* just |exclude chicken thighs$/.test(typed)) return "";
  const bad = never.find((x) => seen.some((l) => its(x).includes(l) && !there.some((y) => its(y).includes(l))));
  if (bad) return `${typed}: shows ${bad}`;
  const gone = there.find((x) => !seen.some((l) => its(x).includes(l)));
  return gone ? `${typed}: no ${gone}` : a.kind === "order" && /^(?:u got|do yall|can u|how much r)/.test(typed) ? `${typed}: ${heading(a)}` : "";
}));

group("a no at the end is about every line, and what the list doesn't print is said", ["all non breaded", "everything non breaded", "both non breaded", "(no breaded)", "all without breading"].flatMap((no) => ["shrimp and squid", "shrimp, squid and scallops", "tilapia, shrimp and chicken wings"].map((list) => [`${list} ${no}`, list.split(/, | and /).length])), ([typed, n]) => tryOne(typed, (a) => { const l = shown(a).find((x) => /BREADED|ALL ?SPICE/.test(x.description)); return l ? `shows ${row(l)}` : a.parts.length !== n || a.parts.some((p) => p.lines.length === 0) ? `${typed}: ${a.parts.map((p) => `${p.typed} ${p.lines.length}`)}` : a.parts.some((p) => !/doesn’t say/.test(partSays(p))) ? `${typed}: doesn't say it isn't printed` : ""; }));
group("when and please around a thing don't make it only the closest", ["A asap", "send A", "A this friday", "A for tomorrow please", "4 cs A no subs for Tumon cafe Friday", "2 cs A for the store", "A, no lids"].flatMap((say) => ["napkins", "oxtail", "tilapia", "chicken thighs", "trash bags"].map((x) => say.replace("A", x))), (typed) => tryOne(typed, (a) => (a.kind === "all" ? "" : `is ${a.kind}`)));
group("a word that isn't on the row is still only the closest", ["organic napkins asap", "fresh tilapia friday", "kosher oxtail please", "imported trash bags for the store"], (typed) => tryOne(typed, (a) => (a.kind === "all" ? "says it's what they asked for" : "")));
group("besides one thing, or if there's none of it, they want both and nothing's left out", ["besides A we also need B", "besides A we need B too", "A if you have it, if not B", "B if no A"].flatMap((say) => Array.from({ length: EACH }, (_, i) => say.replace("A", THINGS[(i * 7) % 24]).replace(/\bB\b/, THINGS[(i * 7 + 5) % 24]))), (typed) =>
  tryOne(typed, (a) => { const out = [...a.leftOut, ...a.parts.flatMap((p) => p.leftOut ?? [])]; return out.length > 0 ? `${typed}: left out ${out}` : a.guess ? `${typed}: waits` : ""; }));

const printsAll = (l, words) => words.every((w) => new RegExp(`\\b${w.replace(/(?<=[a-z]{3})(?:es|s)$/, "")}`, "i").test(l.description));
/** [what's typed, the kind that's there, the kind that never is]. */
const KINDS_BACK = [["jasmine rice", "calrose rice", "calrose"], ["chicken wings", "chicken thighs", "thighs"], ["white vinegar", "rice vinegar", "rice vinegar"], ["dinner napkins", "cocktail napkins", "cocktail"], ["sesame oil", "olive oil", "olive oil"], ["foam cups", "paper cups", "paper"], ["trash bags", "paper bags", "paper bags"], ["soy sauce", "bbq sauce", "bbq"], ["napkins", "forks", "forks"], ["lids", "straws", "straws"], ["oxtail", "kimchi", "kimchi"], ["shrimp", "rice", "rice"]];
const BACK = [(a, b, no) => `${a} and ${b}, no ${no}`, (a, b, no) => `${a} or ${b} but no ${no}`, (a, b, no) => `${a}, ${b}, scratch the ${no}`, (a, b, no) => `${b} and ${a}, drop the ${no}`, (a, b, no) => `2 cs ${a}, 1 cs ${b}. cancel the ${no}`, (a, b, no) => `${a}, ${b}, napkins and forks. actually, no ${no}`, (a, b, no) => `${b} and ${a}, take off the ${no} please`];
group("a no beats a yes: what they take back is never on the page, and it's said", KINDS_BACK.flatMap(([a, b, no]) => BACK.map((say) => [say(a, b, no), a, b])), ([typed, a, b]) => tryOne(typed, (f) => {
  const own = new Set(findLines(all, a).lines);
  const l = shown(f).find((l) => !own.has(l) && printsAll(l, b.split(" ")));
  if (l) return `shows ${row(l)}`;
  if (!shown(f).some((l) => own.has(l))) return `no ${a}`;
  const said = letters([...f.leftOut, ...f.parts.map((p) => p.typed)].join(" "));
  return letters(b).every((w) => said.includes(w)) ? "" : `${b} isn't said to be left out`;
}));
/** Every thing they name is on the page, or said to be left out, or has its own line. */
const NAMED = [(a, b, c) => `${a}, no ${b}`, (a, b, c) => `${a} and ${b}, no ${c}`, (a, b, c) => `${a} and ${b}, scratch ${b}`, (a, b, c) => `${a}, ${b}, no ${c} please`, (a, b, c) => `2 cs ${a}, no ${b} or ${c}`, (a, b, c) => `no thanks on ${a}, ${b} please`, (a, b, c) => `${a} instead of ${b}`, (a, b, c) => `${a} (skip), ${b}, ${c}`];
group("nothing they name goes without a word", Array.from({ length: Number(process.env.EACH ?? 24) }, (_, i) => NAMED.map((say, k) => { const its = [THINGS[(i * 5 + k) % 24], THINGS[(i * 5 + k + 7 + (i % 3)) % 24], THINGS[(i * 5 + k + 15 + (i % 4)) % 24]]; return [say(...its), its]; })).flat(), ([typed, its]) => tryOne(typed, (a) => {
  if (a.guess || shown(a).length === 0) return "";
  const said = letters([...a.leftOut, ...a.parts.map((p) => p.typed)].join(" "));
  // "No vinegar" may be about what's in it, so nothing's claimed.
  const lost = its.find((x) => x !== "vinegar" && typed.includes(x) && !letters(x).every((w) => said.includes(w)) && !shown(a).some((l) => findLines(all, x).lines.includes(l)));
  return lost ? `nothing says what became of the ${lost}` : "";
}));
/** Every way of joining a no to its item. */
const JOINED_BY = [" ", ", ", "\n", " but ", ", but ", "\n\n", " - ", ". "];
const inAll = (a) => shown(a).map((l) => l.itemNumber).join(" ");
group("a no reads the same after a comma, a new line, “but” or nothing", EITHER_WAY.flatMap(([item, no, never]) => JOINED_BY.map((by) => [item, no, never, by])), ([item, no, never, by]) =>
  tryOne(`${item}${by}${no}`, (a) => { const l = shows(a, never); if (l) return `shows ${row(l)}`; return inAll(a) === inAll(findLines(all, `${item} ${no}`)) ? "" : "isn’t what it is with nothing between"; }));
/** Every cut there's a mark for: what a line prints when it's the one they don't want. */
const CUTS_SAID = [["head on", /^SHRIMP.*(?:H[-/]ON|H\/O)/], ["heads", /^SHRIMP.*(?:H[-/]ON|H\/O)/], ["shell on", /^SHRIMP.*S[-/]ON/], ["tail on", /T-ON/], ["tail off", /T-OFF/], ["skin on", /^(?!SHRIMP).*(?:SKI?N?-ON|SKIN ON)|^FISH.* S-ON/], ["bone in", /\bB\/IN?\b|B-IN|BONE[- ]IN/], ["boneless", /BNLS|BONELESS|BL\/SL/]];
const CUT_THINGS = ["shrimp", "salmon", "chicken", "ribeye", "beef", "pork", "chicken thighs", "fish fillet"];
group("no to one cut or two of them, either way round, is never drawn", CUT_THINGS.flatMap((t) => CUTS_SAID.flatMap(([x, is], i) => { const [y, also] = CUTS_SAID[(i + 3) % CUTS_SAID.length]; return [[`${t}, no ${x}`, [is]], [`${t}\nnot ${x}`, [is]], [`${t}, no ${x} or ${y}`, [is, also]], [`${t}, no ${y} or ${x}`, [is, also]], [`2 cases ${t}, not ${x}, 1 case rice`, [is]]]; })), ([typed, never]) =>
  tryOne(typed, (a) => { const l = shown(a).find((l) => never.some((is) => is.test(l.description))); return l ? `shows ${row(l)}` : ""; }));
group("a question that names nothing to look for has no rows", NO_ROWS, ([typed, facts]) => tryOne(typed, (a) => (shown(a).length > 0 ? `shows ${row(shown(a)[0])}` : facts.test(a.facts.join(" ")) ? "" : `says ${a.facts.join(" ")}`)));
group("“Left out” only names what isn't on the page", [...RULED_OUT.map(([t]) => t), ...EITHER_WAY.map(([item, no]) => `${item}, ${no}`), "beef, no 961620", "shrimp, no jasmine", "oxtail, not lite"], (typed) => tryOne(typed, (a) => (a.leftOut.length > 0 && shown(a).length === 0 ? `left out ${a.leftOut.join(" | ")} with nothing on the page` : "")));

/** What each word covers. The narrow ones are whatever prints the word. */
const FOODS = [
  ["seafood", /SHRIMP|FISH|CRAB|LOBSTER|CLAM|MUSSEL|OYSTER|SCALLOP|SQUID|OCTOPUS|TUNA|SALMON|SARDINE|MACKEREL|EBI\b|CRAYFISH|ANCHOV/], ["shellfish", /SHRIMP|CRAB|LOBSTER|CLAM|MUSSEL|OYSTER|SCALLOP|EBI\b|CRAYFISH/],
  ["meat", /BEEF|PORK|HAM\b|BACON|LAMB|SAUSAGE/], ["poultry", /CHICKEN|TURKEY|DUCK|CORNISH/], ["dairy", /CHEESE|BUTTER(?!FLY)|MILK\b(?!FISH)/],
  ..."shrimp fish crab lobster clams mussels oysters squid octopus beef pork chicken turkey duck lamb bacon ham sausage rice noodles pasta bread cheese butter eggs milk coconut mango potatoes corn mushrooms garlic onion peanuts sesame soy wheat flour sugar salt honey vinegar ketchup mayonnaise foam plastic paper latex napkins gloves cups foil straws".split(" ").map((w) => [w, new RegExp(`\\b${w.replace(/(?:oes|s)$/, "").replace(/^(?:peanut)$/, "peanuts?")}`, "i")]),
];
/** A wide sample of the names: the words that start them, and what comes next. */
const NAMES = [...new Set(all.filter((_, i) => i % 4 === 0).flatMap((l) => [firstWord(l), l.description.split(/[^A-Z]+/i).filter((w) => w.length > 3)[1]?.toLowerCase()]))].filter((w) => w && w.length > 3 && !/^(?:free|less|added|with|without|vegetarian|gluten|bone|skin|head|tail|shell|boneless|skinless|stainless)$/.test(w));
const alone = [...new Set([...FOODS.map(([w]) => w), ...KINDS.filter((k) => !/ free|less/.test(k)), ...NAMES])];
/** "Gluten free" is on some lines, and those are the answer. */
const printsIt = (l, x) => new RegExp(`(?:\\bNO |\\bNON[ -]?|W/O(?:UT)? )${x.replace(/s$/, "")}|${x}[ -]?(?:FREE|LESS)${x === "bones" ? "|BNLS|B/L|BL/SL|BONELESS" : ""}${x === "salt" ? "|UNSALTED" : ""}`, "i").test(l.description);
group(`no, free and less, said of ${alone.length} kinds and names, show none of them`, alone.flatMap((x, i) => { const y = alone[(i * 7 + 3) % alone.length]; return [`no ${x}`, `no ${x} or ${y}`, `no ${y} or ${x}`, `${x} free`, `${x}-free`, `${x}-less`, `without ${x}`].map((typed) => [typed, x]); }), ([typed, x]) =>
  tryOne(typed, (a) => { const l = visible(a).find((l) => !printsIt(l, x)); return l ? `shows ${row(l)}` : ""; }));
const BESIDE = [["oxtail", /TAILS/], ["dumplings", /./], ["sauce", /./], ["noodles", /./], ["frozen", /./]];
group("the same beside something they do want", FOODS.flatMap(([x, is], i) => { const [y, also] = FOODS[(i * 5 + 2) % FOODS.length]; return BESIDE.flatMap(([thing]) => [
  [`${thing}, no ${x}`, [is]], [`${thing}, no ${x} or ${y}`, [is, also]], [`${thing} but no ${y} or ${x}`, [is, also]], [`${x} free ${thing}`, [is]], [`${x}-free ${thing}`, [is]], [`${thing} ${x}-less`, [is]], [`any ${thing} but ${x}`, [is]],
]); }), ([typed, never]) => tryOne(typed, (a) => { const l = visible(a).find((l) => never.some((is) => is.test(l.description)) && !/ FREE|NON-|W\/O|LESS|NO SALT/.test(l.description)); return l ? `shows ${row(l)}` : ""; }));
const COVERS = (l) => FOODS.filter(([, is]) => is.test(l.description)).map(([w]) => w);
/** Ways to say how it can't be made, with every word this list has for it. */
const MADE = [
  [["spicy", "hot", "too spicy", "spiced"], /\bHOT\b|SPICY|ZING|JALAPENO|CHILI|CAYENNE|SRIRACHA|TABASCO|CAJUN|WASABI|SAMBAL|CURRY(?!.*MILD)/],
  [["breaded", "battered", "fried", "breading", "coated"], /BREADED|BATTER|KARAAGE|FRITTER|DIPT|TEMPURA|\bFRIED|CORN DOG/],
  [["cooked", "precooked", "boiled"], /(?<!UN)COOKED|\bCKD|BOILED|STEAMED/],
  [["raw"], /\bRAW\b/],
  [["smoked"], /SMOKED/],
  [["seasoned", "flavored"], /(?<!UN)(?:SEASONED|FLAVOR)|SPICY/],
  [["marinated"], /MARINATED|TERIYAKI/],
  [["salted"], /(?<!UN)SALTED/],
  [["sweetened"], /(?<!UN)SWEETEN/],
  [["frozen"], null],
  [["sliced"], /SLICED/], [["shredded"], /SHREDDED|GRATED/], [["diced", "chopped"], /DICED|CHOPPED/], [["ground"], /GROUND|MINCED/], [["stuffed"], /STUFFED/], [["imitation"], /IMIT|IMMIT|SURIMI/],
];
const MADE_THINGS = "chicken,chicken wings,sausage,shrimp,fish,fries,pork,beef,ham,noodles,crab,squid,octopus,cheese,butter,salmon,sauce,mussels,hot dogs,turkey,rice,mushrooms,potatoes,milk".split(",");
group("no to how it's made covers every word the list has for it", MADE.flatMap(([words, never]) => words.flatMap((w) => MADE_THINGS.flatMap((t) => [`${t} not ${w}`, `${t}, no ${w}`, `2 cases ${t} not ${w}, 1 case napkins`].map((typed) => [typed, never])))), ([typed, never]) =>
  tryOne(typed, (a) => { const l = [...a.lines, ...a.close, ...(a.parts[0]?.lines ?? [])].find((l) => (never ? never.test(l.description) : l.category === "Frozen")); return l ? `shows ${row(l)}` : ""; }));
group("a typed item number doesn't override what's said beside it", all.filter((_, i) => i % 7 === 0).flatMap((l) => COVERS(l).flatMap((x) => [[`${l.itemNumber} no ${x}`, l], [`no ${x} ${l.itemNumber}`, l], [`${l.itemNumber}, ${x} free`, l], [`not ${l.itemNumber}`, l]])), ([typed, l]) =>
  tryOne(typed, (a) => (visible(a).includes(l) && !/ FREE|NON-|W\/O|LESS|NO /.test(l.description) ? `shows ${row(l)}` : "")));
group("a restriction is never a second line of the order", ["shrimp, no 16/20 please", "shrimp, no breaded", "rice, no jasmine", "oxtail, no shrimp", "fries, not seasoned"], (typed) => tryOne(typed, (a) => (a.parts.filter((p) => p.kind !== "note").length > 1 || /both/.test(heading(a)) ? heading(a) : "")));

/* ---- an order with nothing between its parts ---- */

const SHORT_NAMES = "oxtail,tripe,pork belly,jasmine rice,soy sauce,calamari,shrimp 16/20,shrimp 31/40,chicken wings,chicken thighs,napkins,toilet paper,trash bags,ketchup,mayonnaise,bacon,tilapia,squid,sesame oil,vinegar,gloves,mussels,butter,sugar".split(",");
const HOW_MANY = [(p, n) => `${n} ${p}`, (p, n) => `${n}x ${p}`, (p, n) => `${n} x ${p}`, (p, n) => `${n} cases ${p}`, (p, n) => `${p} x${n}`];
/* ---- a no that says the item's name again ---- */

const AGAIN = ["napkins", "cups", "plates", "gloves", "bowls", "rice", "noodles", "beef", "pork", "chicken", "shrimp", "fish", "sausage", "cheese", "butter", "milk", "sugar", "flour", "oil", "vinegar", "soy sauce", "ketchup", "mayonnaise", "juice", "tuna", "mushrooms", "corn", "beans", "tomatoes", "bread", "cookies", "crackers", "tea", "coffee", "salt", "pepper", "fries", "turkey", "squid", "candy", "salsa", "crab"];
const BESIDE_IT = [["forks", /FORK/], ["rice", /^RICE/], ["salt", /SALT/], ["straws", /STRAW/], ["trash bags", /TRASH/]];
/** Every word printed on some of an item's lines and not on others: its kinds, whatever they are. */
const kindsOf = (thing) => {
  const lines = findLines(all, thing).lines;
  const own = new Set(letters(thing).flatMap((w) => [w, w.replace(/e?s$/, ""), `${w}s`]));
  const count = new Map();
  for (const l of lines) for (const w of new Set(l.description.toLowerCase().match(/(?<![\w/.#-])[a-z]{4,}(?![\w/.-])/g) ?? [])) if (!own.has(w)) count.set(w, (count.get(w) ?? 0) + 1);
  return [...count].filter(([w, n]) => n < lines.length && !/^(?:with|without|size|pack|case|style|only|from|plus|free|less|bulk|item|each|type|kind|brand|added|this|that|made|gallon|pounds?|ounces?|count|more|sure|good)$/.test(w)).map(([w]) => w);
};
const FORMS_OF_NO = [(x, k, y) => `${x}, no ${k} ${x}, and ${y}`, (x, k, y) => `${x} and ${y} but no ${k} ${x}`, (x, k, y) => `${x}, not ${k} ${x}, and ${y} please`];
const against = AGAIN.flatMap((x) => { const [y, isY] = BESIDE_IT.find(([y]) => !letters(y).some((w) => letters(x).includes(w)) && y !== x) ?? BESIDE_IT[0]; return kindsOf(x).flatMap((k) => FORMS_OF_NO.map((form) => ({ typed: form(x, k, y), x, k, y, isY }))); });
group(`a no that says the item's name again, for ${AGAIN.length} foods and every kind of them`, against, ({ typed, x, k, y, isY }) => tryOne(typed, (a) => {
  const bad = shown(a).find((l) => printsAll(l, [k, ...x.split(" ")]));
  if (bad) return `shows ${row(bad)}`;
  if (a.guess) return `waits for a tap`;
  const order = a.parts.find((p) => /^\W*(?:but |and )?(?:no|not)\b/i.test(p.typed) && p.kind !== "note");
  if (order) return `orders “${order.typed}”`;
  return a.parts.some((p) => p.typed.includes(y) && p.lines.some((l) => isY.test(l.description))) ? "" : `doesn't show the ${y}`;
}));
// Another kind of the same thing after it could be wanted or not, so neither is guessed at. After "or", both are out.
const CIVIL = [(t) => `hi, ${t}`, (t) => `please ${t}`, (t) => `${t} please`, (t) => `${t}, thanks`, (t) => `hi can i get ${t} thanks`];
group("the same with hi, please and thanks around it", against.filter(({ typed }) => !/please/.test(typed)).map(({ typed }, i) => [typed, CIVIL[i % 5](typed)]), ([typed, polite]) => {
  const a = findLines(all, typed);
  const b = findLines(all, polite);
  return same(a, b) ? "" : `${JSON.stringify(polite)}: ${shown(a).length} lines without it, ${shown(b).length} with`;
});
group("another kind of it, after that no", AGAIN.flatMap((x) => { const ks = kindsOf(x); return ks.slice(0, 12).flatMap((k, i) => { const m = ks[(i + 5) % ks.length]; return m && m !== k && !/^(?:noodles?|vermicelli)$/.test(m) ? [[`${x}, no ${k} ${x}, and ${m} ${x}`, x, k, m], [`${x}, no ${k} ${x} or ${m} ${x}`, x, k, m]] : []; }); }), ([typed, x, k, m]) => tryOne(typed, (a) => { const bad = shown(a).find((l) => printsAll(l, [k, x]) || printsAll(l, [m, x])); return bad ? `shows ${row(bad)}` : ""; }));

/* ---- a count on either side of a no ---- */

const NO_PART = [["no tails", /T-ON\b/], ["without tails", /T-ON\b/], ["no head-on", /H-ON\b/], ["no heads", /H-ON\b/], ["without shells", /S\/?-?ON\b/], ["w/o tails", /T-ON\b/]];
const ofShrimp = [...new Set(all.filter((l) => /^SHRIMP/.test(l.description)).flatMap((l) => l.description.match(/\b\d{1,3}\/\d{1,3}\b/g) ?? []))];
group("a count before or after “no tails” finds the same lines, and nothing's called gone when it isn't", ofShrimp.flatMap((n) => NO_PART.map(([no, never]) => [n, no, never])), ([n, no, never]) => {
  const ways = [`shrimp ${n} ${no}`, `shrimp ${no} ${n}`, `shrimp ${n}, ${no}`, `${n} shrimp ${no}`, `shrimp ${no} ${n} please`];
  const left = all.filter((l) => /^SHRIMP/.test(l.description) && new RegExp(`(?<![\\d/])${n}(?![\\d/])`).test(l.description) && !never.test(l.description));
  const first = findLines(all, ways[0]).lines.map((l) => l.id).sort().join();
  return ways.map((typed) => tryOne(typed, (a) => { const bad = shown(a).find((l) => never.test(l.description)); if (bad) return `shows ${row(bad)}`; if (a.gone && left.length > 0) return `says it's all gone, and ${left.length} are left`; return a.lines.map((l) => l.id).sort().join() === first ? "" : `${a.lines.length} lines, and ${first.split(",").length} the other way`; })).find(Boolean) ?? "";
});

/* ---- what can sit inside a mix ---- */

const MIXES = [["frozen vegetables", "peas,green peas,corn,carrots,broccoli,cauliflower,green beans,beans,okra,spinach,edamame,onions,mushrooms,peppers,zucchini,squash,celery,potatoes,cabbage"], ["mixed vegetables", "peas,corn,carrots,broccoli,green beans,lima beans,onions,peppers,mushrooms"], ["fruit cocktail", "pineapple,peaches,pears,grapes,cherries,strawberries,papaya,mango,apples,oranges"], ["mixed fruit juice", "mango,pineapple,apple,orange,grapes"], ["mixed cookies", "nuts,peanuts,almonds,walnuts,pecans,cashews,raisins"]];
const IS_MIX = /MIXED|ORIENTAL|ITALIAN|COCKTAIL|BLEND|ASSORTED|ORIGINAL MIX/;
group("a mix never shows after a no to something that can be in it", MIXES.flatMap(([thing, list]) => list.split(",").flatMap((w) => [`${thing}, no ${w}`, `${thing} no ${w} please`, `${thing} without ${w}`, `${thing} but no ${w}`])), (typed) => tryOne(typed, (a) => { const bad = shown(a).find((l) => IS_MIX.test(l.description)); return bad ? `shows ${row(bad)}` : ""; }));

/* ---- letter by letter ---- */

// Every tenth step. LETTERS=1 tries all 43,000.

const typing = new Map();
const onTheWay = (name, is) => { for (let i = 1; i <= name.length; i += 1) { const so = name.slice(0, i); if (/\s$/.test(so)) continue; if (!typing.has(so)) typing.set(so, []); typing.get(so).push([name, is]); } };
for (const l of all) onTheWay(l.description.toLowerCase(), new Set([l]));
for (const [brand, lines] of Map.groupBy(all.filter((l) => /[a-z]{2}/i.test(l.brand)), (l) => l.brand)) onTheWay(brand.toLowerCase(), new Set(lines));
for (const [name, lines] of Map.groupBy(all.flatMap((l) => alsoCalled(l.description).map((n) => [n, l])), ([n]) => n)) onTheWay(name, new Set(lines.map(([, l]) => l)));
group("every name, brand and kind typed a letter at a time is never called missing or dropped", [...typing].filter((_, i) => process.env.LETTERS || i % 10 === 0), ([so, names]) => {
  const { found, wait } = asTyped(all, so, findLines(all, so), true);
  const seen = shown(found);
  const lost = names.find(([, is]) => !seen.some((l) => is.has(l)));
  return lost ? `${JSON.stringify(so)} on the way to ${lost[0]}: gone` : wait ? `${JSON.stringify(so)}: nothing to say` : "";
});
group("a no still takes its rows away at once", PAIRS.flatMap(([y, x]) => [`${y} no ${x}`, `${y}, no ${x}`, `no ${x}`, `${y}, hold the ${x}`]).map((t, i) => [t, PAIRS[Math.floor(i / 4)][1]]), ([typed, x]) => { const l = shown(asTyped(all, typed, findLines(all, typed), true).found).find((l) => rowsOf(x).split(" ").includes(l.itemNumber)); return l ? `${typed} shows ${row(l)}` : ""; });

/* ---- the question box ---- */

// Each against the exact row they tapped: what it's called, another thing, its size and another size.
const TAPPED = [["102502", "jasmine rice", "coconut milk", "50 lb", "25 lb"], ["102252", "jasmine rice", "forks", "25 lb", "50 lb"], ["379802", "cocktail napkins", "forks", "60/100 ct", "40/250 ct"], ["379802", "napkins", "lunch napkins", "", ""], ["009398", "white vinegar", "jasmine rice", "128 oz", "32 oz"], ["639863", "foam cups", "forks", "16 oz", "12 oz"], ["228100", "chicken wings", "pork belly", "60 lb", "10 lb"], ["228100", "chicken wings", "chicken thighs", "", ""], ["102502", "rice", "brown rice", "", ""], ["753577", "forks", "spoons", "", ""], ["937190", "shrimp", "squid", "", ""], ["909454", "oxtail", "short ribs", "50 lb", "10 lb"]];
const ASKS = ["I don't want X anymore", "forget X. I need 2 Y", "forget the X, 2 cases Y", "never mind the X, 2 cases Y", "actually I want the Y instead", "not this one, do you have Y?", "I changed my mind, how do I open an account instead?", "no longer need X", "no S please", "no S, just the T", "2 cases of Y by Friday", "how much for Y?"];
const STAYS = ["can I get X instead", "2 cases of X for Friday", "how much is this one", "can I get the S", "do you have X in stock", "X please, no rush", "is the S the biggest you have", "just the S, no T", "will this go with Y", "also 2 cases Y", "do you deliver to Dededo", "2 cs X"];
const fill = (s, [, x, y, size, other]) => s.replace(/\b[XYST]\b/g, (m) => ({ X: x, Y: y, S: size, T: other })[m]);
group("the question box asks whether they still want it, only when they've turned it down or moved on", TAPPED.flatMap((t) => [...ASKS.map((s) => [t, s, true]), ...STAYS.map((s) => [t, s, false])]).filter(([t, s]) => t[3] || !/\b[ST]\b/.test(s)), ([t, s, asks]) => {
  const line = all.find((l) => l.itemNumber === t[0]);
  const text = fill(s, t);
  return turnsDown(text, line) === asks ? "" : `${line.description} ${line.packSize}: ${text}  →  ${asks ? "doesn't ask" : "asks"}`;
});

/* ---- the last look ---- */

group("the last look has nothing left to take off a page", [0], () => (caught.lines === 0 ? "" : `it took ${caught.lines} lines off: ${[...caught.on].slice(0, 12).join(" | ")}`));

group("every order with only quantities between its parts names every part", Array.from({ length: 300 }, (_, i) => {
  const parts = Array.from({ length: 2 + (i % 5) }, () => SHORT_NAMES[random(SHORT_NAMES.length)]);
  return { parts, typed: parts.map((p, k) => HOW_MANY[i % HOW_MANY.length](p, 1 + ((i + k * 3) % 9))).join(" ") };
}), ({ parts, typed }) =>
  tryOne(typed, (a) => {
    if (a.guess) return "held back";
    if (a.parts.length !== parts.length) return `${a.parts.length} parts, not ${parts.length}`;
    const i = parts.findIndex((p, k) => !a.parts[k].typed.includes(p) || a.parts[k].lines[0] !== findLines(all, p).lines[0]);
    return i < 0 ? "" : `part ${i + 1}, ${parts[i]}, is ${a.parts[i].lines[0] ? row(a.parts[i].lines[0]) : "empty"}`;
  })
);
const ONE_THING = ["10 x 2 lb shrimp", "shrimp 16/20 10 x 2 lb", "40 lb chicken breast", "2 cases x 40 lb chicken", "trash bags 55-60 gal", "foam tray 3 compartment 2 cases", "12 oz clear cups", "soy sauce 5 gal", "2 ply toilet paper", "rice 50 lb 4 bags"];
group("a size or a pack never cuts one thing in two", ONE_THING, (typed) => tryOne(typed, (a) => (a.parts.length > 0 ? `${a.parts.length} parts` : "")));

/* ---- anything a keyboard can type ---- */

const ODD = ["🍜", "udon 🍜", "🙏🏽", "👨‍👩‍👧 rice", "🇬🇺", "𩸽", "𠮷", "%", "%E0%A4%A", "(((", "\\", "[a-z", "*", "constructor", "__proto__", "toString", "hasOwnProperty", "valueOf", "constructor, rice", "no constructor", "oxtail, __proto__, rice", "虾", "魚", "Ñ".repeat(40), "a".repeat(3000), "oxtail ".repeat(420).trim(), "rice, ".repeat(300), "\n\n\n", "- - -", ",,,", "and", "or", "hello", "the"];
const long = Array.from({ length: 60 }, (_, i) => `${i + 1} cases ${SAYS[i % 14]}`).join(", ").slice(0, 1160);
group("odd characters, 3,000 letters and a 1,200 character order", [...ODD, `${long}, no substitutions and no peanuts`, `${long}, last of all two cases of oxtail`], (typed) =>
  tryOne(typed, (a) => {
    if (typed.trim() && a.kind === "all" && a.lines.length === all.length) return "the whole list";
    if (/no peanuts$/.test(typed) && !/^(?:Lines for \d+ of \d+\. )?We can’t tell from here/.test(heading(a))) return `lost the peanuts: ${heading(a)}`;
    return /of oxtail$/.test(typed) && !/TAILS/.test(a.parts.at(-1)?.lines[0]?.description ?? "") ? "lost the last part" : "";
  })
);

/* ---- the clock ---- */

const at = (weekday, hour, minute) => openNow({ weekday, minutes: hour * 60 + minute }).says.join(" ").replace("\u00a0", " ");
const CLOCK = [
  [5, 7, 59, "Usually closed now Opens today at 8 am"], [5, 8, 0, "Usually open now"], [5, 11, 59, "Usually open now"], [5, 12, 0, "Usually open now"], [5, 16, 59, "Usually open now"], [5, 17, 0, "Usually closed now Opens Saturday at 8 am"],
  [5, 23, 59, "Usually closed now Opens Saturday at 8 am"], [6, 0, 0, "Usually closed now Opens today at 8 am"], [6, 12, 59, "Usually open now"], [6, 13, 0, "Usually closed now Opens Monday at 8 am"], [0, 12, 0, "Usually closed now Opens Monday at 8 am"], [1, 0, 0, "Usually closed now Opens today at 8 am"], [2, 17, 0, "Usually closed now Opens tomorrow at 8 am"],
];
group("open or closed, across noon, closing time and midnight", CLOCK, ([d, h, m, says]) => (at(d, h, m) === says ? "" : `${d} ${h}:${m} says ${at(d, h, m)}`));

const COMING = [
  ["can i pick up today", 0, 600, "We’re closed on Sundays. We open Monday at 8 am."], ["can i pick up today", 1, 420, "We’re usually closed now. We open today at 8 am."], ["can i pick up today", 1, 600, "We’re usually open until 5 pm today."],
  ["can i pick up today", 1, 1020, "We’re usually closed by now. We open tomorrow at 8 am."], ["can i pick up today", 6, 780, "We’re usually closed by now. We open Monday at 8 am."], ["can i pick up today", 5, 1100, "We’re usually closed by now. We open tomorrow at 8 am."],
  ["are you open sunday", 3, 600, "We’re closed on Sundays. We open Mondays at 8 am."], ["can i come by tomorrow", 6, 600, "We’re closed on Sundays. We open Monday at 8 am."], ["are you open saturday", 3, 600, "We’re usually open Saturday, 8 am to 1 pm."],
  ["can i pick up at 6 pm today", 2, 600, "We’re usually closed at 6 pm. Usual hours today are 8 am to 5 pm."], ["can i pick up saturday at 2pm", 2, 600, "We’re usually closed at 2 pm. Usual hours Saturday are 8 am to 1 pm."],
  ["can i pick up 2 cases of butter today", 0, 600, "We’re closed on Sundays. We open Monday at 8 am."], ["are you open thanksgiving day", 4, 600, ""], ["do you deliver today", 1, 600, ""],
];
group("coming by when it's closed", COMING, ([typed, weekday, minutes, says]) => { const { day } = findLines(all, typed); const said = day ? daySays(day, { weekday, minutes }).replaceAll("\u00a0", " ") : ""; return said === says ? "" : `${typed} on day ${weekday} at ${minutes}: ${said}`; });
const ONES = "sardines sardine,anchovies anchovy,cookies cookie,patties patty,tomatoes tomato,knives knife,leaves leaf,boxes box,radishes radish,cheeses cheese,sauces sauce,gloves glove,fries fries,french fries french fries,ribs rib,leg quarters leg quarter,noodles noodle,asparagus asparagus,octopus octopus,peaches peach,strawberries strawberry,pies pie,olives olive,peas pea,rice rice,eggs egg".split(",").map((s) => { const w = s.split(" "); return [w.slice(0, w.length / 2).join(" "), w.slice(w.length / 2).join(" ")]; });
group("“4 sardine lines”", ONES, ([many, one]) => (oneOf(many) === one ? "" : `${many} is ${oneOf(many)}`));

/* ---- written by hand ---- */

group("written by hand, in searches.ts", SEARCHES, ([typed, lead, more = {}]) => {
  const a = findLines(all, typed);
  const why = [spoken(typed, a)].filter(Boolean);
  const on = shown(a);
  const near = a.close.length > 0 || a.kind !== "closest" ? a.close : a.lines;
  if (lead && !(on[0] && lead.test(row(on[0])))) why.push(`first is ${on[0] ? row(on[0]) : "nothing"}`);
  if (lead && !more.near && a.kind !== "all" && a.parts.length === 0) why.push(`only ${a.kind}`);
  if (!lead && a.kind === "all") why.push(`should match nothing, found ${a.lines.length}: ${row(on[0])}`);
  if (more.parts) {
    const got = a.parts.map((p) => p.lines[0]);
    if (got.length !== more.parts.length) why.push(`${got.length} parts, not ${more.parts.length}`);
    more.parts.forEach((is, i) => { if (is ? !got[i] || !is.test(row(got[i])) : got[i]) why.push(`part ${i + 1}: ${got[i] ? row(got[i]) : "nothing"}`); });
  }
  if (more.says && !more.says.test(heading(a))) why.push(`says: ${heading(a)}`);
  if (more.facts && !more.facts.test(a.facts.join(" "))) why.push(`facts: ${a.facts.join(" ")}`);
  if (more.to !== undefined && askUs(typed, a.to).to !== more.to) why.push(`goes to ${a.to}`);
  if (more.n !== undefined && a.lines.length !== more.n) why.push(`${a.lines.length} lines, not ${more.n}`);
  const odd = more.every && a.kind === "all" && a.lines.find((l) => !more.every.test(l.description) && !more.every.test(row(l)));
  if (odd) why.push(`has ${row(odd)}`);
  if (more.close && !(near[0] && more.close.test(row(near[0])))) why.push(`close: ${near[0] ? row(near[0]) : "none"}`);
  if (more.count !== undefined && on.length !== more.count) why.push(`${on.length} rows, not ${more.count}`);
  if (more.asks) {
    const message = written(on[0] ? askAbout(on[0], typed) : askUs(typed));
    if (!more.asks.test(message)) why.push(`asks: ${message.replace(/\n+/g, " / ")}`);
  }
  return why.length > 0 ? `${typed}\n         ${why.join("\n         ")}` : "";
});
/** Real searches and orders for things on the list. The page may hold back fewer than 2 in 100 of them. */
const plainOnes = [...SEARCHES.filter(([, lead]) => lead).map(([t]) => t), ...orders.map((o) => o.typed), ...all.filter((_, i) => i % 12 === 0).map((l) => `do you have ${l.description.toLowerCase()} from ${l.brand.toLowerCase() || "anyone"}`), ...SENTENCES.flatMap((s, i) => [s.replace("…", things[i % things.length]), s.replace("…", things[(i + 7) % things.length])])];
if (!process.env.ONLY || /plain/.test(process.env.ONLY)) {
  const held = plainOnes.filter((t) => findLines(all, t).guess);
  if (held.length > plainOnes.length / 50) failed = true;
  console.log(`${held.length > plainOnes.length / 50 ? "FAIL" : "ok  "} plain searches held back: ${held.length} of ${plainOnes.length}${held.map((t) => `\n       ${t}`).join("")}`);
}
const twice = SEARCHES.map(([t]) => t).filter((t, i, list) => list.indexOf(t) !== i);
if (twice.length > 0) {
  failed = true;
  console.log(`FAIL Written twice: ${twice.join(", ")}`);
}
tellHidden();
console.log(`${answered.toLocaleString("en-US")} searches said nothing outside the fixed set, and kept every word typed.`);
process.exit(failed ? 1 : 0);
