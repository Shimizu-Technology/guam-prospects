/**
 * Checks the search on /american-bakery/bread. Run it with `npm run test:american-bakery`.
 *
 * 1. `search.cases.txt` holds the expected answer for each written search, one block each:
 *      » what is typed
 *      line the page says, and a second line when the bakery publishes an answer
 *      = matches          (every one, in order)
 *      ~ closest          (every one, in order)
 *      ? message          (what "Ask a question" sends: "as typed" or "short", and the bread's row if it has one)
 *      r message          (what the first row sends)
 * 2. Every bread's own name and pack finds it first.
 * 3. A diet word never shows a bread.
 * 4. A date is never a size or a count.
 * 6. None of the thousand commonest English words is taken for a bread.
 * 7. Kinds: wheat never shows white, or the other way around.
 * 8. The size typed comes first, and an amount is never a size.
 * 5. Lost words: for every search above, and for every bread joined with other words, each word typed
 *    must be in the finished message or the bread's row. This counts words its own way, not search.ts's.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const bundle = await build({
  stdin: { contents: `export { find, askRow, askSearch, needsAsk } from "./search"; export { askAbout } from "./ask"; export { BREADS } from "./data";`, resolveDir: here, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const { find, askRow, askSearch, needsAsk, askAbout, BREADS } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);

const names = (list) => list.map((b) => b.name).join(" | ");
const kind = (typed, a) => (a.question === typed.trim() ? "as typed" : BREADS.some((b) => askAbout(b).question === a.question) ? "short" : `WRONG: ${a.question}`);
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

/* 6. An everyday word is never taken for a bread, unless it's printed on one or says what kind it is. */
const COMMON = [...new Set(readFileSync(join(here, "common-words.txt"), "utf8").trim().split(/\s+/))];
const PRINTED = BREADS.map((b) => `${b.name} ${b.pack} ${b.also ?? ""}`.toLowerCase()).join(" ").split(/[^a-z]+/);
const LISTED = [...new Set(PRINTED), "pastry", "dessert", "shell"];
// A word someone may still be typing ("turn" for turnover), and three they mean: breakfast rolls, all the breads, and "desert" for dessert.
const MEANS = (w) => LISTED.some((p) => p.startsWith(w)) || ["breakfast", "all", "desert"].includes(w);
for (const w of COMMON) {
  typedAll.push(w, `${w} for friday`);
  if (PRINTED.includes(w) || PRINTED.includes(w.replace(/s$/, "")) || MEANS(w)) continue;
  const f = find(w);
  check(w, !f.breads.length && !f.near.length, "An everyday word shouldn't find a bread:");
}

/** A whole search that is only another name, or a misspelled one, for the bread on the row. */
const SAME_NAME = { white: "Pullman", shokupan: "Japanese Pullman", rolls: "", roll: "", shells: "Crust", seeded: "Seeds", unsliced: "Uncut", burger: "Hamburger", pandisal: "Pan de Sal", pandasal: "Pan de Sal", sall: "Pan de Sal", desal: "Pan de Sal", breadcrums: "Bread Crumbs", lece: "Pan de Leche" };
/* 7. A wheat search never shows a white bread, and the other way around. A flavor only shows breads with that flavor. */
const SHAPES = ["pullman", "texas toast", "loaf", "uncut loaf", "half loaf", "hamburger buns", "hot dog buns", "dinner rolls", "english muffins", "japanese pullman", "pita", "brioche buns", "pan de sal"];
const WHITE_ONE = /^(?:Pullman|Texas|Japanese|Hamburger|King Hamburger|Hot Dog|English Muffin, Regular)/;
const KINDS = { wheat: (n) => !WHITE_ONE.test(n), "whole wheat": (n) => !WHITE_ONE.test(n), white: (n) => !/wheat/i.test(n), sourdough: (n) => /sourdough/i.test(n), raisin: (n) => /raisin/i.test(n), taro: (n) => /taro/i.test(n) };
for (const [kindTyped, fits] of Object.entries(KINDS)) {
  for (const shape of SHAPES) {
    for (const typed of [`${kindTyped} ${shape}`, `20 ${kindTyped} ${shape} by friday`, `${shape}, ${kindTyped}`]) {
      typedAll.push(typed);
      const f = find(typed);
      const shown = [...f.breads, ...f.near];
      check(typed, shown.length > 0 && (typed.includes(",") || shown.every((b) => fits(b.name))), `Only ${kindTyped} breads:`);
    }
  }
}

/* 8. The bread with the size typed comes first, whatever amount or date is beside it, and an amount changes nothing. */
const list = (typed) => names([...find(typed).breads, ...find(typed).near]);
for (const b of BREADS) {
  const size = /\d+ (?:oz|inches)/.exec(b.pack)?.[0];
  const n = b.name.toLowerCase().replace(/, (?:regular|uncut loaf)$/, "");
  for (const typed of size ? [`${size} ${n} x 100`, `2 dozen ${n} ${size} by 12/28, 4pm`, `50 ${n} ${size} for friday`] : []) {
    typedAll.push(typed);
    const f = find(typed);
    check(typed, (f.breads[0] ?? f.near[0])?.pack.includes(size), `The one listed as ${size} first:`);
  }
  // "Cream Cheese Roll, 4-pack" has a number in its name.
  if (/\d/.test(n)) continue;
  for (const amount of ["4", "6", "9", "10", "12", "24"]) {
    for (const typed of [`${amount} ${n}`, `${n} x ${amount}`, `${amount} packs ${n}`, `${n} ${amount} pcs`]) {
      typedAll.push(typed);
      check(typed, list(typed) === list(`3 ${n}`), `An amount changed the breads. With 3: ${list(`3 ${n}`)}\nWith it:`);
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
    const how = kind(typed, a);
    const have = words([...a.about.flat(), a.question].join(" "));
    const run = have.join("");
    const gone = words(typed).filter((w) => !FILLER.has(w) && !have.some((h) => same(w, h) || slip(w, h)) && !(how === "short" && w in SAME_NAME && a.about[0][1].includes(SAME_NAME[w])) && !(w.length > 5 && run.includes(w)) && !(w.length > 2 && words(typed).join("").includes(w) && have.some((h) => h.length > w.length && h.includes(w) && words(typed).join("").includes(h))));
    if (gone.length) {
      lost += 1;
      wrong.push(`Lost ${gone.join(", ")} from “${typed}”: ${JSON.stringify(a)}`);
    }
    // Nothing of ours is ever wrapped around their words.
    if (how.startsWith("WRONG")) wrong.push(`Rewrote “${typed}”: ${a.question}`);
  }
}

if (wrong.length) {
  console.error(`${wrong.slice(0, Number(process.env.SHOW ?? 40)).join("\n\n")}\n\n${wrong.length} faults in ${count} searches.`);
  process.exit(1);
}
console.log(`All ${count} searches find the right thing. Lost words: ${lost} in ${sent} messages from ${new Set(typedAll).size} searches.`);
