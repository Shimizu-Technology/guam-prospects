/**
 * Checks what the drink search answers and what it writes in the message.
 *
 *   node src/sites/pepsi-guam/search.check.mjs            every case below and in search.cases.txt
 *   node src/sites/pepsi-guam/search.check.mjs "pepsi 3 gal"   print the answer to one search
 *
 * search.cases.txt has one search per line: what was typed | the answer | the first question it drafts.
 * In the answer "=" is a match, "?" is "we haven't listed that" with what to offer instead, and "desk" is not a drink.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const { outputFiles } = await build({ entryPoints: [join(here, "lookup.ts")], bundle: true, write: false, format: "esm", logLevel: "error" });
const { lookUp } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);

const everything = lookUp("everything").parts[0].items.length;
const idOf = (item) => (item.name === "Gatorade Zero" ? "gatorade-zero" : item.id);
const shape = ({ parts, desk }) =>
  [...parts.map((p) => `${p.listed ? "=" : "?"} ${p.items.length === everything ? "(all)" : p.items.map(idOf).join(" ")}`.trim()), ...(desk ? ["desk"] : [])].join(" ; ") || "nothing";
const messages = ({ parts, desk }) => [...parts.map((p) => p.ask?.request.question ?? p.items[0]?.question ?? ""), ...(desk ? [desk.ask?.request.question ?? desk.head] : [])].join(" ; ");

const typed = process.argv.slice(2);
if (typed.length > 0) {
  for (const q of typed) console.log(`${q} | ${shape(lookUp(q))} | ${messages(lookUp(q))}`);
  process.exit();
}

const wrong = [];
let ran = 0;
const expect = (query, what, is, should) => is !== should && wrong.push(`${query}\n    ${what}: ${is}\n    should be: ${should}`);
const never = (query, bad, why) => bad && wrong.push(`${query}\n    ${why}`);

const SUGAR_FREE = new Set(["diet-dr-pepper-cans", "gatorade-zero", "sugar-free-cola-base", "orange-lemon-lime-base"]);
/** True of every answer, whatever was typed. */
function always(query) {
  const found = lookUp(query);
  const said = [
    ...found.parts.flatMap((p) => [p.head, p.note, p.label, p.ask?.request.question, ...p.items.flatMap((i) => [i.question, i.detail])]),
    found.desk?.head, found.desk?.note, found.desk?.ask?.request.question,
  ].filter(Boolean);
  for (const line of said) {
    never(query, /isn['’]t ours|undefined|null|NaN|\s{2}|\s[,.?]|do you have do you have|\?\?|Do you have (?:i|we|need) /i.test(line), `reads badly: ${line}`);
  }
  for (const p of found.parts) {
    for (const i of p.items) never(query, !/[?.]$/.test(i.question), `unfinished question: ${i.question}`);
    never(query, !p.listed && !p.ask && p.items.length === 0, "a dead end: nothing to ask and nothing to offer");
    if (/\b(?:diet|zero|sugar ?free)\b/i.test(query)) for (const i of p.items) never(query, !SUGAR_FREE.has(idOf(i)), `offers ${i.name}, which has sugar`);
  }
  return found;
}

/* ---------- Every search with a written answer ---------- */

const cases = readFileSync(join(here, "search.cases.txt"), "utf8").split("\n").filter((l) => l && !l.startsWith("//"));
for (const line of cases) {
  const [query, answer, message] = line.split(" | ");
  const found = always(query);
  expect(query, "answer", shape(found), answer);
  expect(query, "message", messages(found), message);
  ran += 1;
}

/* ---------- Every drink in every form ---------- */

/** What the orders say, written out again here so the check doesn't take the site's word for it. */
const KNOWN = {
  Pepsi: { can: "pepsi-cans", bottle: "pepsi-20oz", syrup: "pepsi-bib" },
  "Dr Pepper": { can: "dr-pepper-cans", bottle: "dr-pepper-20oz", syrup: "dr-pepper-bib" },
  "A&W Root Beer": { can: "aw-root-beer-cans", bottle: "aw-root-beer-20oz" },
  "Mug Root Beer": { syrup: "mug-bib" },
  "Mountain Dew": { can: "dew-cans", syrup: "dew-bib" },
  "7UP": { can: "7up-cans" },
  "Orange Crush": { can: "orange-crush-cans" },
  "Strawberry Crush": { can: "strawberry-crush-cans" },
  "Hawaiian Punch": { can: "hawaiian-punch-cans" },
  "Lipton Brisk Lemon": { can: "brisk-lemon-cans" },
  "Diet Dr Pepper": { can: "diet-dr-pepper-cans" },
};
/** Listed, but no order says how they come. */
const UNKNOWN = { Gatorade: "gatorade", "Gatorade Zero": "gatorade-zero", "Mountain Dew Baja Blast": "baja-blast", "Lipton Brisk Raspberry Tea": "brisk-raspberry", "Tropicana Fruit Punch": "tropicana-punch", "Chamorro Punch": "chamorro-punch", "Chamorro Cha Lemon Tea": "chamorro-cha", "Hanom water": "hanom-water" };
/** [typed, the pack it names or "" when no order has it, the words the message must keep] */
const FORMS = [
  ["cans", "can", "cans"], ["12 oz cans", "can", "12 oz"], ["bottles", "bottle", "bottles"], ["20 oz bottles", "bottle", "20 oz"], ["syrup", "syrup", "syrup"], ["5 gallon bag in box", "syrup", "5-gallon"],
  ["3 gallon bib", "", "3-gallon bag-in-box"], ["1 gallon syrup", "", "1-gallon"], ["2 liter bottles", "", "2-liter bottles"], ["16 oz cans", "", "16 oz cans"], ["16.9 oz bottles", "", "16.9 oz bottles"], ["6 pack", "", "6-packs"], ["mini cans", "", "mini cans"], ["glass bottles", "", "glass bottles"], ["kegs", "", "kegs"],
];
for (const [name, packs] of Object.entries(KNOWN)) {
  for (const [form, pack, words] of FORMS) {
    const query = `${name} ${form}`;
    const { parts } = always(query);
    ran += 1;
    const id = pack && packs[pack];
    if (id) expect(query, "answer", shape({ parts }), `= ${id}`);
    else {
      never(query, parts.length !== 1 || (parts[0].listed && parts[0].items.some((i) => i.pack)), `answers with another pack as if it were this one: ${shape({ parts })}`);
      never(query, !messages({ parts }).includes(words), `the message loses "${words}": ${messages({ parts })}`);
      never(query, !messages({ parts }).toLowerCase().includes(name.toLowerCase().replace(" lemon tea", "")), `the message loses the drink: ${messages({ parts })}`);
    }
  }
}
for (const [name, id] of Object.entries(UNKNOWN)) {
  for (const [form, , words] of FORMS) {
    const query = `${name} ${form}`;
    const { parts } = always(query);
    ran += 1;
    never(query, parts.length !== 1 || !parts[0].items.some((i) => idOf(i) === id), `doesn't show it: ${shape({ parts })}`);
    never(query, !/^(?:Do you have|Can we buy)/.test(messages({ parts })) || !messages({ parts }).includes(words), `the message loses "${words}": ${messages({ parts })}`);
  }
}

console.log(wrong.length > 0 ? `${wrong.join("\n")}\n\n${wrong.length} wrong in ${ran} searches` : `${ran} searches, all as expected`);
process.exit(wrong.length > 0 ? 1 : 0);
