// Checks the search the way the page runs it.
//   node src/sites/luen-fung/searches.check.mjs          searches made from the list itself, then the ones in searches.ts
//   node src/sites/luen-fung/searches.check.mjs "tapa"   shows the answer to one, and the message it would send
import { build } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(mkdtempSync(path.join(tmpdir(), "luen-fung-")), "search.mjs");
await build({
  stdin: {
    contents: `export { findLines } from "./find"; export { askAbout, askIfCarried } from "./ask"; export { wordsFor, PLACES } from "./sort"; export { SEARCHES, CLAIMS, SENTENCES } from "./searches"; export { default as catalog } from "./catalog.json";`,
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
const { findLines, askAbout, askIfCarried, wordsFor, PLACES, SEARCHES, CLAIMS, SENTENCES, catalog } = await import(pathToFileURL(file).href);
rmSync(path.dirname(file), { recursive: true });
const all = catalog.items.map((item) => {
  const words = wordsFor(item);
  return { ...item, places: words.length ? words : ["rest"] };
});
const row = (l) => `${l.description} | ${l.brand} | ${l.packSize} | ${l.itemNumber}`;
const CLOSE = "Not the same, but close";
const written = ({ about, question }) => `${about.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${question}`;

const asked = process.argv.slice(2);
if (asked.length > 0) {
  for (const typed of asked) {
    const answer = findLines(all, typed);
    const { found, says, asides, tries } = answer;
    console.log(`\n${typed}\n  ${says}${tries.length ? `  (or: ${tries.join(", ")})` : ""}`);
    for (const l of found.slice(0, 5)) console.log(`    ${row(l)}`);
    for (const a of asides) console.log(`  ${a.title} (${a.lines.length})${a.note ? `: ${a.note}` : ""}\n    ${a.lines.slice(0, 3).map(row).join("\n    ")}`);
    console.log(`  > ${written(found[0] ? askAbout(found[0], answer, typed) : askIfCarried(answer, typed)).replace(/\n+/g, "\n  > ")}`);
  }
  process.exit(0);
}

let failed = false;
/** Runs one kind of search, and prints what went wrong with the first few. */
function group(name, cases, check) {
  const wrong = [];
  for (const one of cases) {
    const why = check(one);
    if (why) wrong.push(why);
  }
  if (wrong.length > 0) failed = true;
  console.log(`${wrong.length === 0 ? "ok  " : "FAIL"} ${name}: ${cases.length - wrong.length} of ${cases.length}`);
  for (const w of wrong.slice(0, Number(process.env.SHOW ?? 12))) console.log(`       ${w}`);
}
const first = (typed, { found, says }) => `${typed}  →  ${says} ${found[0] ? row(found[0]) : ""}`;
const uniq = (list) => [...new Map(list.map((x) => [JSON.stringify(x.typed), x])).values()];

/* ---- made from the list ---- */

group("every item number, exactly as printed, finds its own item and no other", all, (l) => {
  const a = findLines(all, l.itemNumber);
  return a.found.length === 1 && a.found[0] === l && a.exact ? "" : first(l.itemNumber, a);
});
group("the same with “item number”, “#” and the item's first word", all.filter((_, i) => i % 5 === 0), (l) => {
  for (const typed of [`item number ${l.itemNumber}`, `#${l.itemNumber}`, `item ${l.itemNumber}`, `do you have ${l.itemNumber}?`]) {
    const a = findLines(all, typed);
    if (a.found[0] !== l || a.found.length !== 1) return first(typed, a);
  }
  return "";
});

// Printed two ways: "FOSTER FARM" and "FOSTER FARMS", "CHEF MATE" and "CHEFMATE".
const brandOf = (l) => l.brand.toUpperCase().replace("PHEONIX", "PHOENIX").replace(/S?$/, "").replace(/[ -]/g, "");
const printedAs = (l) => l.description.replace(/[^A-Z0-9]+/gi, " ").trim();
const brands = [...new Set(all.map((l) => l.brand).filter(Boolean))];
group("every brand by itself shows every one of its lines", brands, (brand) => {
  const a = findLines(all, brand.toLowerCase());
  const own = all.filter((l) => brandOf(l) === brandOf({ brand }));
  const aside = a.asides.find((s) => s.title === `${brand} brand`);
  const shown = new Set([...a.found, ...(aside?.lines ?? [])]);
  const missing = own.find((l) => !shown.has(l));
  if (missing) return `${first(brand, a)}; without ${row(missing)}`;
  return aside || own.includes(a.found[0]) || brandOf(a.found[0]).includes(brandOf({ brand })) ? "" : first(brand, a);
});
// "T-SHIRT" is one word, and nobody types "shirt" for the bag.
const firstWord = (l) => l.description.match(/[A-Z]+-[A-Z]{3,}|[A-Z]{3,}/)?.[0]?.toLowerCase() ?? "";
// Dragon's fruit cocktail is the one left out: "dragon fruit" is a fruit, and it isn't on the list.
group("every brand with the first word of each of its items", uniq(all.filter((l) => l.brand && firstWord(l)).map((l) => ({ typed: `${l.brand} ${firstWord(l)}`.toLowerCase(), l }))).filter(({ typed }) => typed !== "dragon fruit"), ({ typed, l }) => {
  const a = findLines(all, typed);
  const shown = [...a.found, ...a.asides.filter((s) => s.title.startsWith("With ") || s.title.startsWith("More from") || s.title.endsWith(" brand")).flatMap((s) => s.lines)];
  if (!shown.includes(l)) return `${first(typed, a)}; without ${row(l)}`;
  return a.found[0] && brandOf(a.found[0]) !== brandOf(l) && !brandOf(a.found[0]).includes(brandOf(l)) ? first(typed, a) : "";
});

group("every full printed name", uniq(all.map((l) => ({ typed: l.description, l }))), ({ typed, l }) => {
  const a = findLines(all, typed);
  return a.found[0] && printedAs(a.found[0]) === printedAs(l) && a.found.includes(l) && a.exact ? "" : first(typed, a);
});
group("every full printed name with its brand and pack", all, (l) => {
  const typed = `${l.description} ${l.brand} ${l.packSize}`.replace(/\s+/g, " ");
  const a = findLines(all, typed);
  return a.found.includes(l) && printedAs(a.found[0]) === printedAs(l) ? "" : first(typed, a);
});

const packs = uniq(all.filter((l) => firstWord(l) && /\d/.test(l.packSize)).map((l) => ({ typed: `${firstWord(l)} ${l.packSize}`.toLowerCase(), l })));
const fits = ({ typed, l }) => {
  const a = findLines(all, typed);
  const shown = [...a.found, ...a.asides.flatMap((s) => s.lines)];
  if (!shown.includes(l)) return `${first(typed, a)}; without ${row(l)}`;
  return /^None|^This one/.test(a.says) ? first(typed, a) : "";
};
group("every printed pack with its item's first word", packs, fits);
const unitless = packs.filter(({ l }) => /^\d+\/[\d.]+ ?[A-Z]+$/i.test(l.packSize));
group("the same packs without the unit", unitless.map(({ l }) => ({ typed: `${firstWord(l)} ${l.packSize.replace(/ ?[a-z]+$/i, "")}`, l })), fits);
group("the same packs with an x", unitless.map(({ l }) => ({ typed: `${firstWord(l)} ${l.packSize.replace("/", "x").replace(" ", "").toLowerCase()}`, l })), fits);
const heavy = uniq(all.filter((l) => l.uom === "CS").flatMap((l) => {
  const m = l.packSize.match(/^(\d+)\/(\d+) LB$/);
  return m && firstWord(l) ? [{ typed: `${Number(m[1]) * Number(m[2])} lb ${firstWord(l)}`, l }] : [];
}));
group("the whole case's weight never reads as missing", heavy, ({ typed, l }) => {
  const a = findLines(all, typed);
  return a.found.includes(l) || a.asides.some((s) => s.lines.includes(l) && / with “.+” in the name$|^Adds up/.test(s.title)) ? "" : `${first(typed, a)}; without ${row(l)}`;
});

/* ---- what people can and can't eat ---- */

const KINDS = [...new Set([
  ...PLACES.flatMap((p) => p.kinds.flatMap((k) => k.label.toLowerCase().split(/, | and /))),
  ..."noodles pasta bread flour soy sauce rice cookies crackers chicken shrimp ice cream milk cheese syrup juice soup chips tortillas ketchup salad dressing sausage beef pork butter mayonnaise candy pudding cake muffins gloves cups".split(" "),
  "soy sauce", "ice cream", "salad dressing", "peanut butter", "fish sauce", "oyster sauce", "pancake mix", "bread crumbs", "tomato sauce", "canned tomatoes", "hot dogs", "french fries", "spring rolls",
])].filter((k) => !/everything|goods/.test(k));
const claims = CLAIMS.flatMap(([typed, printed]) => [[typed, "", printed], ...KINDS.map((k) => [`${typed} ${k}`, k, printed])]);
const claimCheck = ([typed, , printed]) => {
  const a = findLines(all, typed);
  const bad = a.found.find((l) => !printed.test(l.description));
  if (bad) return `${typed}  →  ${a.says} ${row(bad)}`;
  if (a.found.length === 0 && !/^Nothing (?:on the list|that matches) says .+\. Ask us\.$/.test(a.says)) return first(typed, a);
  if (a.needs.length === 0) return `${typed}: the need was lost`;
  const beside = a.asides.find((s) => s.title === CLOSE);
  if (beside && !/doesn’t say whether/.test(beside.note ?? "")) return `${typed}: ${CLOSE} without a warning`;
  const need = a.needs[0].says;
  const messages = [askIfCarried(a, typed), ...(beside ? [askAbout(beside.lines[0], a, typed)] : []), ...(a.found[0] ? [askAbout(a.found[0], a, typed)] : [])];
  const quiet = messages.find((m) => !m.question.includes(need));
  return quiet ? `${typed}: the message dropped it. ${quiet.question}` : "";
};
group("every diet word against every kind of item only matches where it's printed", claims, claimCheck);

const printedWords = uniq(all.flatMap((l) => (l.description.replace(/[#-]? ?[A-Z]*\d[\w-]*/g, " ").match(/\b[A-Z]{4,}\b/g) ?? []).map((w) => ({ typed: w.toLowerCase(), l }))));
const JOINING = /^(with|have|free|added|piece|pieces|ounce|pack|size|style|product)$/;
group("every word printed in a name, by itself, leads to a line", printedWords.filter(({ typed }) => !JOINING.test(typed)), ({ typed }) => {
  const a = findLines(all, typed);
  return a.found.length > 0 || a.asides.length > 0 ? "" : first(typed, a);
});

/* ---- sentences ---- */

const things = "oxtail|calamari|chicken thighs|jasmine rice|soy sauce|16/20 shrimp|toilet paper|shrimp 16/20 10/2|40 lb chicken breast|kikkoman soy sauce|pork belly|trash bags|12 oz clear cups|000030|peter pan|bangus".split("|");
group(`${SENTENCES.length} ways of asking, for ${things.length} things`, SENTENCES.flatMap((s) => things.map((t) => [s, t])), ([sentence, thing]) => {
  const typed = sentence.replace("…", thing);
  const a = findLines(all, typed);
  const plain = findLines(all, thing);
  if (a.found.length !== plain.found.length || a.found[0] !== plain.found[0]) return first(typed, a);
  const { about, question } = askIfCarried(a, typed);
  const message = written({ about, question });
  return message.split(typed.replace(/[?.!]+$/, "")).length > 2 ? `said twice: ${message}` : "";
});

/* ---- written by hand ---- */

/** Things a heading must never say. */
const GARBLED = /\bi need\b|\blooking for\b|\bdo you\b|gluten free gluten|\b(\w{4,}) \1\b/i;
group("written by hand, in searches.ts", SEARCHES, ([typed, lead, more = {}]) => {
  const a = findLines(all, typed);
  const { found, says, asides } = a;
  const close = asides.find((s) => s.title === CLOSE);
  const others = asides.filter((s) => s.title.startsWith("With "));
  const why = [];
  if (lead && !(found[0] && lead.test(row(found[0])))) why.push(`first is ${found[0] ? row(found[0]) : "nothing"}`);
  if (!lead && found.length > 0) why.push(`should find nothing, found ${found.length}: ${row(found[0])}`);
  if (more.n !== undefined && found.length !== more.n) why.push(`${found.length} lines, not ${more.n}`);
  const odd = more.every && found.find((l) => !more.every.test(l.description) && !more.every.test(row(l)));
  if (odd) why.push(`has ${row(odd)}`);
  if (!(more.says ?? (lead ? /^[\d,]+ items? for “/ : /^Nothing on the list matches “/)).test(says)) why.push(`says "${says}"`);
  if (GARBLED.test(says.replace(/“[^”]*”/g, ""))) why.push(`garbled: "${says}"`);
  if (more.close ? !(close && more.close.test(row(close.lines[0]))) : !lead && close) why.push(`close: ${close ? row(close.lines[0]) : "none"}`);
  if (!lead && others.length > 0 && !(more.named && others.every((s) => s.lines.every((l) => more.named.test(row(l))))))
    why.push(`also: ${others[0].title}, ${row(others[0].lines[0])}`);
  if (more.asks) {
    const message = written(found[0] ? askAbout(found[0], a, typed) : askIfCarried(a, typed));
    if (!more.asks.test(message)) why.push(`asks: ${message.replace(/\n+/g, " / ")}`);
  }
  return why.length > 0 ? `${typed}\n         ${why.join("\n         ")}` : "";
});
const twice = SEARCHES.map(([t]) => t).filter((t, i, list) => list.indexOf(t) !== i);
if (twice.length > 0) {
  failed = true;
  console.log(`FAIL Written twice: ${twice.join(", ")}`);
}
process.exit(failed ? 1 : 0);
