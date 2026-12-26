/**
 * Checks the search on /american-bakery/bread. Run it with `npm run test:american-bakery`.
 *
 * 1. `search.cases.txt` holds the expected answer for each written search, one block each:
 *      » what is typed
 *      line the page says, and a second line when the bakery publishes an answer
 *      = matches          (every one, in order)
 *      ~ closest          (every one, in order)
 *      ? message          (what "Ask a question" sends: "as typed", "as typed + help" when "Can you help with this?"
 *                          goes under it, or "short", and the bread's row if it has one)
 *      r message          (what the first row sends)
 * 2. Every bread's own name and pack finds it first.
 * 3. A diet word never shows a bread.
 * 4. A date is never a size or a count.
 * 5. Lost words: for every search above, and for every bread joined with other words, each word typed
 *    must be in the finished message or the bread's row. This counts words its own way, not search.ts's.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const bundle = await build({
  stdin: { contents: `export { find, askRow, askSearch, needsAsk, HELP } from "./search"; export { askAbout } from "./ask"; export { BREADS } from "./data";`, resolveDir: here, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const { find, askRow, askSearch, needsAsk, HELP, askAbout, BREADS } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);

const names = (list) => list.map((b) => b.name).join(" | ");
const kind = (typed, a) => (a.question === typed.trim() ? "as typed" : a.question === `${typed.trim()}\n${HELP}` ? "as typed + help" : BREADS.some((b) => askAbout(b).question === a.question) ? "short" : `WRONG: ${a.question}`);
const describe = (typed) => {
  const f = find(typed);
  const first = f.breads[0] ?? f.near[0];
  const a = askSearch(typed);
  return [
    `» ${typed}`,
    f.line,
    f.note !== f.line && f.note,
    f.breads.length && `= ${names(f.breads)}`,
    f.near.length && `~ ${names(f.near)}`,
    needsAsk(typed, f) && `? ${kind(typed, a)}${a.about.length ? `, about ${a.about[0][1]}` : ""}`,
    first && `r ${kind(typed, askRow(typed, first))}`,
  ]
    .filter(Boolean)
    .join("\n");
};

const written = join(here, "search.cases.txt");
const blocks = readFileSync(written, "utf8").trim().split(/\n{2,}/);
if (process.argv[2] === "--show") {
  writeFileSync(1, `${process.argv.slice(3).map(describe).join("\n\n")}\n`);
  process.exit(0);
}
// Write today's answers down. Read every changed line before you commit it.
if (process.argv[2] === "--write") {
  writeFileSync(written, `${blocks.map((b) => describe(b.split("\n")[0].slice(2))).join("\n\n")}\n`);
  process.exit(0);
}

let count = 0;
const wrong = [];
const check = (typed, ok, why) => {
  count += 1;
  if (!ok) wrong.push(`${why}\n${describe(typed)}`);
};

/* 1. Every search written down. */
const typedAll = [];
for (const block of blocks) {
  const typed = block.split("\n")[0].slice(2);
  typedAll.push(typed);
  check(typed, describe(typed) === block, `Expected:\n${block}\nGot:`);
}

/* 2. Every bread, by its name and as its row prints it, comes first, and the row needs no extra words. */
const isFirst = (f, b) => {
  const got = (f.breads[0] ?? f.near[0])?.name;
  // "Pullman" and "Texas Toast" are each two loaves. The regular one is listed first.
  return got === b.name || got?.replace(/, Regular$/, "") === b.name;
};
for (const b of BREADS) {
  for (const typed of [b.name, b.name.toLowerCase().replace(/,/g, ""), `${b.name} ${b.pack}`, `Do you have ${b.name.toLowerCase()}?`]) {
    const f = find(typed);
    const short = askRow(typed, b).question === askAbout(b).question;
    const plain = typed === `${b.name} ${b.pack}` ? [...f.breads, ...f.near].includes(b) : f.breads.includes(b) && isFirst(f, b);
    check(typed, plain && short, `“${b.name}” should come first, with the short message:`);
  }
}

/* 3. A diet word never shows a bread. */
const DIET = ["halal", "kosher", "vegan", "vegetarian", "gluten free", "gluten-free", "glutenfree", "dairy free", "egg free", "nut free", "sesame free", "sugar free", "no egg", "without milk", "no salt added"];
for (const need of DIET) {
  for (const typed of [need, `${need} bread`, `${need} sandwich bread`, `${need} hamburger buns`, `${need} pan de sal`, `pullman ${need}`, `do you have ${need} rolls?`]) {
    typedAll.push(typed);
    const f = find(typed);
    check(typed, !f.breads.length && !f.near.length && f.line === "We can’t tell from here. Ask us." && askSearch(typed).question.split("\n")[0] === typed, "No bread shown, and the message is what they typed:");
  }
}

/* 5. Lost words. */
const AFTER = [
  "for 300 people", "without shells", "every week", "by Friday", "and rice", "contain peanuts", "for our hotel", "to Saipan", "no plastic", "not frozen", "but thinner", "in bulk", "2 cases", "x 40", "price", "price?", "per case", "delivered Monday",
  "for wheat allergy", "with cheese", "on the 24th", "for a wedding", "like last time", "instead of rolls", "from yesterday", "for school lunch", "asap", "cheaper than Costco", "sliced thinner", "unsliced", "50 pcs", "5 dozen", "1.5 lb", "$20",
  "& butter", "+ jam", "w/o seeds", "half order", "twice a week", "in Yigo", "ok?", "better", "regularly", "whole", "🎉", "que precio", "パン",
];
const BEFORE = ["how much is", "is the", "are your", "price of", "do you deliver", "we need 300", "2 cases of", "need by Friday", "can you slice", "does the", "who makes", "when is", "cheap", "mini", "large", "frozen", "leftover", "what", "no", "12", "half", "why is", "is there milk in"];
for (const [i, b] of BREADS.entries()) {
  const n = b.name.toLowerCase();
  const other = BREADS[(i * 7 + 5) % BREADS.length].name.toLowerCase();
  const joined = [...AFTER.map((w) => `${n} ${w}`), ...BEFORE.map((w) => `${w} ${n}`), `${n} and ${other}`, `10 ${n}, 20 ${other}`, `do you have ${n} or ${other}`];
  typedAll.push(...joined);
  for (const typed of joined) {
    // The bread they named is still on the page, unless they asked what's in it.
    const f = find(typed);
    if (f.line === "We can’t tell from here. Ask us." || / no | not | without |^no |w\/o|unsliced|whole|half|large/.test(typed.replace(b.name.toLowerCase(), " "))) continue;
    check(typed, [...f.breads, ...f.near].some((x) => x === b || x.name.startsWith(b.name.split(",")[0])), `“${b.name}” should be on the page:`);
  }
}

/* 4. A date is never a size or a count: the same breads in the same order as without it. */
const WHENS = ["Jan 15", "January 15, 2027", "March 5", "12/31", "1/5/2027", "12-31", "by the 5th", "for the 10th", "on 4 July", "24 Dec", "Dec. 6", "2026-12-24", "on the 12th of January"];
for (const b of ["pan de sal", "hamburger buns", "buns", "rolls", "wheat bread", "pullman", "texas toast", "cinnamon rolls", "croutons", "bread"]) {
  const list = (f) => names([...f.breads, ...f.near]);
  for (const when of WHENS) {
    for (const typed of [`${b} ${when}`, `${when} ${b}`]) {
      typedAll.push(typed);
      check(typed, list(find(typed)) === list(find(`${b} sometime`)), `A date changed the breads. Without it: ${list(find(`${b} sometime`))}\nWith it:`);
    }
  }
}

const FILLER = new Set("a an the of i we do you u have has got need want would like please pls some any hi hello can could get me us our my im id sell carry make bake thanks thank".split(" "));
const words = (text) => text.normalize("NFD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase().replace(/(\d)([a-z])/g, "$1 $2").split(/[\s,;:.?!"“”()\-–—]+(?=\D|$)|[\s,;:?!"“”()\-–—]+/).filter(Boolean);
const same = (a, b) => a === b || `${a}s` === b || a === `${b}s` || `${a}es` === b || a === `${b}es` || (a === "loaves" && b === "loaf") || (a === "loaf" && b === "loaves");
/** One letter wrong, missing, added or swapped. */
const slip = (a, b) => {
  if (a.length < 7 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  let j = 0;
  while (j < a.length - i && j < b.length - i && a.at(-1 - j) === b.at(-1 - j)) j += 1;
  const [x, y] = [a.slice(i, a.length - j), b.slice(i, b.length - j)];
  return (x.length <= 1 && y.length <= 1) || (x.length === 2 && y === x[1] + x[0]);
};
let sent = 0;
let lost = 0;
for (const typed of new Set(typedAll)) {
  const f = find(typed);
  const asks = [askSearch(typed), ...[...f.breads, ...f.near].map((b) => askRow(typed, b))];
  for (const a of asks) {
    sent += 1;
    const have = words([...a.about.flat(), a.question].join(" "));
    const run = have.join("");
    const gone = words(typed).filter((w) => !FILLER.has(w) && !have.some((h) => same(w, h) || slip(w, h)) && !(w.length > 5 && run.includes(w)) && !(w.length > 2 && words(typed).join("").includes(w) && have.some((h) => h.length > w.length && h.includes(w) && words(typed).join("").includes(h))));
    if (gone.length) {
      lost += 1;
      wrong.push(`Lost ${gone.join(", ")} from “${typed}”: ${JSON.stringify(a)}`);
    }
    // Nothing of ours is ever wrapped around their words.
    const how = kind(typed, a);
    if (how.startsWith("WRONG")) wrong.push(`Rewrote “${typed}”: ${a.question}`);
    // A question mark is a question already. One or two words never are.
    if (how === "as typed + help" && typed.includes("?")) wrong.push(`Asked twice: “${typed}”`);
    if (how === "as typed" && typed.trim().split(/\s+/).length < 3 && !/\?|^(?:what|how|who|when|where|why|which|need|want|we|can|do|is|are|have)\b/i.test(typed)) wrong.push(`Too bare: “${typed}”`);
  }
}

if (wrong.length) {
  console.error(`${wrong.slice(0, Number(process.env.SHOW ?? 40)).join("\n\n")}\n\n${wrong.length} faults in ${count} searches.`);
  process.exit(1);
}
console.log(`All ${count} searches find the right thing. Lost words: ${lost} in ${sent} messages from ${new Set(typedAll).size} searches.`);
