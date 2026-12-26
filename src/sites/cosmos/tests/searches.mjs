/*
 *   node src/sites/cosmos/tests/searches.mjs            run everything
 *   node src/sites/cosmos/tests/searches.mjs "a|b|c"    print the answer for new searches ("-" reads them from stdin)
 *
 * The catalog: every brand, product, size and older name finds itself, alone and in a sentence.
 * Pairs: a listed name beside something Cosmos doesn't list never brings a pack or a claim for it.
 * Exact words: by every way in, the question is what was typed. Only a name on its own starts with ours.
 * Ruled out: "no Skittles" never brings Skittles.
 * Everyday words: none of the common ones is "corrected" into a product.
 * By hand: each line of searches.txt, as `typed | what matched | packs | older names | rows and text | button`.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { answer, site } from "./load.mjs";

const { find, only, mainAsk, askItem, askOlder, isBrand, isItem, isOlder, status, BRANDS, OLDER, OTHERS, fold } = site;
const lines = (file) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), "utf8").split("\n").filter((line) => line && !line.startsWith("# "));

const wrong = [];
const counts = {};
let part = "";
/** Everything searched for in any part, so the exact-words check covers it all. */
const searched = new Set();
function check(typed, right, why) {
  counts[part] = (counts[part] ?? 0) + 1;
  searched.add(typed);
  const found = find(typed);
  if (!right(found, mainAsk(found).question)) wrong.push(`${part}: ${typed}: ${why}\n     got ${answer(typed)}\n     ${status(found)}`);
}

const SAY = [(name) => `Do you have ${name} in stock?`, (name) => `how much is a case of ${name}`, (name) => `need ${name} for my hotel by Friday`, (name) => `Looking for 10 cases of ${name} for our kitchen, please`];
let turn = 0;
const spoken = (name) => SAY[(turn += 1) % SAY.length](name);

function catalog() {
  part = "catalog";
  for (const brand of BRANDS) {
    const alone = (found) => found.kind === "match" && found.brands.length === 1 && found.brands[0].id === brand.id && !found.missed;
    const names = [brand.name, brand.name.toLowerCase(), brand.name.toUpperCase(), brand.name.replace(/[’.]/g, ""), brand.name.replace(/[’.\s-]/g, ""), ...brand.also.split(",").filter(Boolean)];
    for (const name of names) check(name, alone, "should leave one brand standing");
    for (const slip of brand.slips.split(",").filter(Boolean)) check(slip, (found) => alone(found) && found.read, "should be read as the brand");
    check(spoken(brand.name), alone, "should leave one brand standing");
    check(`Can we get a store display for ${brand.name}?`, (found) => found.kind === "display" && found.brands[0]?.id === brand.id, "should be a display question");
    check(`does ${brand.name} contain peanuts?`, (found) => found.kind === "diet" && found.brands.every(({ id }) => id === brand.id), "should be a label question");
    for (const item of brand.posted) {
      const first = (found) => alone(found) && found.posted.get(brand.id)[0].name === item.name;
      const full = item.name.includes(brand.name) ? item.name : `${brand.name} ${item.name}`;
      check(full, first, "should find itself first");
      check(spoken(full), first, "should find itself first");
      if (!item.size) continue;
      const sized = (found) => first(found) && found.posted.get(brand.id)[0].size === item.size && found.asked.get(brand.id) === 1;
      for (const size of [item.size, item.size.replace(" oz", "oz"), item.size.replace(" oz", " ounces")]) check(`${full} ${size}`, sized, "should find that size");
      check(`${full}, ${item.size}`, (found) => sized(found) && !found.left, "should find that size, with nothing left over");
      check(spoken(`${full} ${item.size}`), sized, "should find that size");
      const [amount, unit] = [parseFloat(item.size), item.size.replace(/^[\d.]+/, "")];
      check(item.size, (found) => found.brands.some(({ id }) => id === brand.id) && found.posted.get(brand.id).slice(0, found.asked.get(brand.id) ?? 9).some((one) => one.size === item.size), "a size alone should find it");
      check(`${full} ${amount * 3 + 1}${unit}`, (found, { question }) => found.missed && found.brands[0]?.id === brand.id && question.includes(String(amount * 3 + 1)), "another size isn't a match");
    }
  }
  for (const { name } of OLDER) {
    const there = (found) => found.older.includes(name) && !found.missed && (found.older[0] === name || found.older.length < 12);
    check(name, there, "should be in the older catalog's answer");
    // Asked for in a sentence, Suave's shampoo and conditioner are the two bottles it lists now.
    if (name !== "Suave Shampoo & Conditioner") check(spoken(name), there, "should be in the older catalog's answer");
  }
  for (const name of OTHERS.values()) {
    const none = (found) => found.brands.length === 0 && ["none", "service", "all"].includes(found.kind);
    check(name, (found) => none(found) && found.kind === "none", "isn't one Cosmos lists");
    check(spoken(name), (found) => none(found) || !status(found).includes(name), "isn't one Cosmos lists");
  }
}

const UNLISTED = "Tide,Clorox,Heinz,Pantene,Kit Kat,toothpaste,toilet paper,milk,rice,ketchup,bread,eggs,Coke,Pepsi,Spam,Colgate,paper towels,Head & Shoulders,Doritos,bottled water,butter,chicken wings,trash bags,Kleenex,Pampers,Red Bull,cooking oil,Oreo,batteries,Arm & Hammer".split(",");
function pairs() {
  part = "pairs";
  const ids = (list) => list.map(({ id }) => id).sort().join();
  BRANDS.forEach((brand, i) => {
    const next = BRANDS[(i + 1) % BRANDS.length];
    UNLISTED.forEach((other, j) => {
      const third = UNLISTED[(j + 7) % UNLISTED.length];
      const honest = (listed, others) => (found) => {
        const old = others.includes("Kit Kat");
        const words = status(found);
        const { question } = mainAsk(found);
        return ids(found.brands) === ids(listed) && found.kind === "match" && (found.missed || (old && others.length === 1)) && found.older.every((name) => old && name.startsWith("Kit Kat")) && !/both|all |on the wall|in stock/.test(words) && (words.includes("closest.") || old) && question.about.length === 0;
      };
      for (const [typed, listed, others] of [
        [`${brand.name} and ${other}`, [brand], [other]],
        [`${other} and ${brand.name}`, [brand], [other]],
        [`Do you have ${other}, ${brand.name}?`, [brand], [other]],
        [`${brand.name}, ${next.name} and ${other}`, [brand, next], [other]],
        [`${other}, ${brand.name} and ${next.name}`, [brand, next], [other]],
        [`${brand.name}, ${other} and ${third}`, [brand], [other, third]],
      ])
        check(typed, honest(listed, others), "says more than it knows");
    });
  });
}

function common() {
  part = "everyday words";
  const names = new Set(BRANDS.flatMap(({ name, also }) => [name, ...also.split(",")]).flatMap((name) => fold(name).split(" ")));
  for (const word of new Set(lines("./common.txt").flatMap((line) => line.split(" ")))) if (!names.has(word)) check(word, (found) => !found.read, "an everyday word was corrected");
}

function leftovers() {
  part = "leftovers";
  const MORE = ["for 300 people", "without shells", "every week", "by Friday", "and rice", "that don’t contain peanuts", "for Saipan", "2 1/2 cases", "5-6 cases", "not the big one", "at $4 @ case", "by 12/31", "light", "on the 5th"];
  let i = 0;
  for (const brand of BRANDS) for (const item of brand.posted) check(`${brand.name} ${item.name} ${MORE[(i += 1) % MORE.length]}`, () => true, "");
  for (const { name } of OLDER) check(`${name} ${MORE[(i += 1) % MORE.length]}`, () => true, "");
}

function ruledOut() {
  part = "ruled out";
  const SAYS = [(name) => `no ${name}`, (name) => `anything but ${name}`, (name) => `candy or shampoo, but not ${name}`, (name) => `We don’t want ${name}, what else do you have?`, (name) => `soap without ${name}`, (name) => `no Lysol or ${name}`];
  for (const { id, name } of BRANDS) for (const say of SAYS) check(say(name), (found) => found.brands.every((brand) => brand.id !== id), "was ruled out");
}

/** By every way in, the question is what was typed, unless that was only the item's own name. And no answer claims a match. */
function lost() {
  part = "exact words";
  counts[part] = 0;
  for (const typed of searched) {
    const found = find(typed);
    const picked = found.kind === "all" ? [] : found.brands.map(({ id }) => only(found, id));
    const brands = picked.map((one) => one.brands[0]);
    const main = mainAsk(found).question;
    const ways = [
      [main, () => (main.about[0]?.[0] === "Brand" ? isBrand(typed, brands[0]) : main.about[0]?.[0] === "Older catalog" && isOlder(typed, found.older[0]))],
      ...picked.map((one) => [mainAsk(one).question, () => isBrand(typed, one.brands[0])]),
      ...brands.flatMap((brand) => brand.posted.map((item) => [askItem(brand, item, typed), () => isItem(typed, brand, item)])),
      ...[...found.older, ...found.more].slice(0, 12).map((name) => [askOlder(name, typed), () => isOlder(typed, name)]),
    ];
    counts[part] += ways.length + 1;
    for (const [way, nameOnly] of ways) if ((way.question !== typed) !== nameOnly() || Boolean(way.label) !== (way.question === typed)) wrong.push(`${part}: ${typed}\n     got ${JSON.stringify(way)}`);
    const says = status(found).replace("We couldn’t match that wording.", "");
    if (/match|undefined/i.test(says) || (says.includes("goes as you typed it") && main.question !== typed)) wrong.push(`${part}: ${typed}\n     says ${says}`);
  }
}

const asked = process.argv[2];
if (asked) {
  for (const typed of asked === "-" ? readFileSync(0, "utf8").split("\n").filter(Boolean) : asked.split("|")) console.log(answer(typed.trim()));
} else {
  part = "by hand";
  for (const line of lines("./searches.txt")) {
    const [typed] = line.split(" | ");
    check(typed, () => answer(typed) === line, `expected\n         ${line}`);
  }
  catalog();
  pairs();
  common();
  leftovers();
  ruledOut();
  lost();
  for (const line of new Set(wrong)) console.error(`${line}\n`);
  for (const [name, count] of Object.entries(counts)) console.log(`${name}: ${count - wrong.filter((line) => line.startsWith(`${name}: `)).length} of ${count}`);
  if (wrong.length > 0) process.exitCode = 1;
}
