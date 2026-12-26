/*
 * Two sets. The first comes from the catalog: every brand, product, size and older name has to find itself,
 * alone and inside a sentence, and no brand Cosmos doesn't list may be answered with one it does.
 * The second is what each hand-written search should find and say, checked against searches.txt.
 *   node src/sites/cosmos/tests/searches.mjs            check every line
 *   node src/sites/cosmos/tests/searches.mjs "a|b|c"    print the answer for new searches ("-" reads them from stdin)
 * Each line: typed | kind | brands left standing | older names | the message's lines | the button
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const { outputFiles } = await build({
  stdin: { contents: 'export { find } from "../find"; export { mainAsk, answerLine } from "../ask"; export { BRANDS } from "../names"; export { OLDER } from "../older"; export { OTHERS } from "../words";', resolveDir: here("."), loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire("file:///");' },
});
const { find, mainAsk, answerLine, BRANDS, OLDER, OTHERS } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`);

function answer(typed) {
  const found = find(typed);
  const { button, question } = mainAsk(found);
  const brands = found.kind === "all" ? "everything" : found.brands.map(({ name }) => name).join(", ");
  const older = found.older.length > 3 ? `${found.older.length} older` : found.older.join(", ");
  const rows = question.about.map(([label, value]) => `${label}: ${value}`);
  // A sentence goes in the question whole, and only once.
  if (question.question.includes(typed) && typed) rows.push("their sentence");
  return [typed, found.kind + (found.read ? ` as ${found.read}` : ""), brands, older, rows.join("; "), button].join(" | ");
}

/* ---------- from the catalog ---------- */

/** A flavor or a food on its own is that food first, so the product is offered instead of answered. */
const FOOD_FIRST = new Set(["Strawberry", "Peanut", "Watermelon"]);
const asking = [(name) => `Do you have ${name} in stock?`, (name) => `how much is a case of ${name}`, (name) => `need ${name} for my hotel by Friday`, (name) => `Looking for 10 cases of ${name} for our kitchen, please`];

function catalog() {
  const wrong = [];
  let count = 0;
  const check = (typed, right, why) => {
    count += 1;
    const found = find(typed);
    const { button, question } = mainAsk(found);
    if (!right(found, question)) wrong.push(`${typed}: ${why}\n     got ${answer(typed)}`);
    if (/undefined|“”|about $/.test(button + JSON.stringify(question) + JSON.stringify(answerLine(found)))) wrong.push(`${typed}: broken words in ${button}, ${JSON.stringify(question)}`);
    return found;
  };
  /** The same thing asked in a sentence gets the same answer, and the sentence arrives once. */
  const spoken = (name, right, why) => {
    const say = asking[count % asking.length];
    check(say(name), (found, { about, question }) => right(found) && [...about.map(([, value]) => value), question].filter((text) => text.includes(say(name))).length === 1, `${why}, in a sentence`);
  };
  for (const brand of BRANDS) {
    const alone = (found) => found.kind === "wall" && found.brands.length === 1 && found.brands[0].id === brand.id;
    for (const name of [brand.name, brand.name.toLowerCase(), brand.name.toUpperCase(), brand.name.replace(/[’.]/g, ""), ...brand.also.split(",").filter(Boolean)]) check(name, alone, "should leave one brand standing");
    spoken(brand.name, alone, "should leave one brand standing");
    check(`Can we get a store display for ${brand.name}?`, (found, { question }) => found.kind === "display" && found.brands[0]?.id === brand.id && question.startsWith("Can we get"), "should be a display question");
    for (const item of brand.posted) {
      // "Crackers" is all of SkyFlakes, whichever pack they come in.
      const first = (found) => found.kind === "wall" && found.brands.some(({ id }) => id === brand.id) && (item.name === "Crackers" || found.posted.get(brand.id)[0].name === item.name);
      const only = (found) => first(found) && (found.asked.get(brand.id) === 1 || brand.posted.length === 1 || brand.posted.filter(({ name }) => name === item.name).length > 1);
      const full = item.name.includes(brand.name) ? item.name : `${brand.name} ${item.name}`;
      check(full, item.name.startsWith("Crackers") || item.name === "Air freshener" || item.name === "Cheerios" ? first : only, "should find itself first");
      spoken(full, first, "should find itself first");
      if (FOOD_FIRST.has(item.name)) check(item.name, (found) => found.kind === "none" && found.offer?.name.includes(item.name), "should be offered");
      else if (item.name !== "Chocolate") check(item.name, first, "should find itself first");
      if (item.size) {
        const sized = (found) => first(found) && found.posted.get(brand.id)[0].size === item.size;
        for (const size of [item.size, item.size.replace(" oz", "oz"), item.size.replace(" oz", " ounces")]) check(`${full} ${size}`, sized, "should find that size");
        check(`${full}, ${item.size}`, sized, "should find that size");
        spoken(`${full} ${item.size}`, sized, "should find that size");
      }
    }
  }
  for (const { name } of OLDER) {
    const there = (found) => found.older[0] === name || (found.older.includes(name) && found.older.length < 8);
    check(name, there, "should be in the older catalog's answer");
    spoken(name, there, "should be in the older catalog's answer");
  }
  for (const name of OTHERS.values()) {
    const none = (found) => found.kind === "none" && found.brands.length === 0;
    check(name, none, "isn't one Cosmos lists");
    spoken(name, none, "isn't one Cosmos lists");
  }
  for (const line of new Set(wrong)) console.error(`${line}\n`);
  console.log(`${count - new Set(wrong).size} of ${count} searches from the catalog right`);
  return wrong.length;
}

/* ---------- by hand ---------- */

const asked = process.argv[2];
if (asked) {
  for (const typed of asked === "-" ? readFileSync(0, "utf8").split("\n").filter(Boolean) : asked.split("|")) console.log(answer(typed.trim()));
} else {
  const lines = readFileSync(here("./searches.txt"), "utf8").split("\n").filter((line) => line && !line.startsWith("# "));
  const wrong = lines.filter((line) => answer(line.split(" | ")[0]) !== line);
  for (const line of wrong) console.error(`expected ${line}\n     got ${answer(line.split(" | ")[0])}\n`);
  console.log(`${lines.length - wrong.length} of ${lines.length} searches right`);
  if (catalog() + wrong.length > 0) process.exitCode = 1;
}
