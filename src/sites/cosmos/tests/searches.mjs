/*
 *   node src/sites/cosmos/tests/searches.mjs            run everything
 *   node src/sites/cosmos/tests/searches.mjs "a|b|c"    print the answer for new searches ("-" reads them from stdin)
 *
 * The catalog: every brand, product, size and older name finds itself, alone and in a sentence.
 * Pairs: a listed name beside something Cosmos doesn't list never brings a pack or a claim for it.
 * Exact words: by every way in, the question is what was typed.
 * Ruled out: "no Skittles" never brings Skittles.
 * Names alone: every product's own name is that product, as an exact item, alone and after an order amount.
 * Kept: no typed word, line break or space is lost, however long or odd the text.
 * Everyday words: none of the common ones is "corrected" into a product.
 * By hand: each line of searches.txt, as `typed | what matched | packs | older names | rows | button`.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { answer, site } from "./load.mjs";

const { find, only, mainAsk, askItem, askOlder, askBrand, status, BRANDS, OLDER, OTHERS, fold } = site;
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

/** A whole order, 1,200 characters of it, with the words that matter at the end. */
function long() {
  part = "long orders";
  const order = "We run a small hotel in Tumon and need Lipton tea, Dove soap, shampoo, paper towels, Skittles and detergent for ninety rooms every other week. ".repeat(9).slice(0, 1180);
  for (const end of ["and no peanuts", "No substitutions and no peanuts.", "only if it gets here by Friday", "but not Suave"]) check(`${order} ${end}`, (found, { question }) => question.endsWith(end) && (!end.includes("peanuts") || found.kind === "diet") && !found.brands.some(({ id }) => end.includes("Suave") && id === "suave"), "lost the end of it");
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

/** "Milky Way" is a Milky Way. A name several products share ("Hand wash") brings them all. */
function names() {
  part = "names alone";
  for (const brand of BRANDS) {
    for (const item of brand.posted) {
      const there = (found) => found.kind === "match" && !found.left && !found.missed && found.brands.some(({ id }) => id === brand.id) && found.posted.get(brand.id).slice(0, found.asked.get(brand.id)).includes(item) && /^\d+ items?(,| from|\.)/.test(status(found));
      for (const name of [item.name, item.name.toLowerCase(), item.size ? `${item.name}, ${item.size}` : item.name.toUpperCase()]) check(name, there, "should be itself, exactly");
      const full = item.name.includes(brand.name) || item.own ? item.name : `${brand.name} ${item.name}`;
      for (const amount of [`3 cases of ${full}`, `${full} 20 ctn`, `2 boxes ${full}`]) check(amount, there, "an order amount is understood");
      if (item.own) check(item.name, (found, { about }) => about.length === 1 && about[0][1] === item.name, "goes by its own name");
    }
  }
}

const ODD = ["🍜", "Lipton 🙏🏽", "👨‍👩‍👧 Skittles", "🇬🇺", "𩸽", "𠮷 Dove", "%", "%E0%A4%A", "(((", "\\\\", "[", "constructor", "__proto__", "toString", "hasOwnProperty", "Lipton constructor", "<b>Dove</b>", "\"Dove\"", "Dove  and   Axe", "リプトン", "x".repeat(3000), "Lipton ".repeat(430).trim(), "3 cases Lipton\n2 cases Dove\n\n1 case eggs", "- Skittles\n- Trix\n- milk"];
function odd() {
  part = "kept";
  for (const typed of ODD) check(typed, (found, { question }) => found.typed === typed && question === typed && status(found) !== "", "lost something, or said nothing");
  for (const typed of ["hello", "Harmon", "the", "2", "a", "100", "what", "today"]) check(typed, (found) => status(found) === "We couldn’t match that wording. Ask us." && site.loose(found), "needs an answer and an Ask");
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

const NOS = [
  "cut the X, candy and soap",
  "X need not apply, just candy",
  "keep X away from my order, soap and candy",
  "we already have enough X, what else in candy",
  "leave X for the other guys, need soap",
  "candy please, zero X",
  "candy and soap, forget X",
  "candy and soap, X not needed",
  "candy and soap but hold off on X",
  "everything in candy save for X",
  "candy and soap, except for X please",
  "candy, soap (not X)",
  "candy, soap - no X!!",
  "X? no. candy and soap yes",
  "X no good, candy and soap",
  "customers refuse X, need candy and soap",
  "dont bring X, bring candy and soap",
  "candy minus any X",
  "any candy as long as it isn't X",
  "wala X, candy and soap",
  "ayaw ko ng X, candy and soap",
  "candy and soap, not interested in X",
  "candy and soap; X doesn't sell here",
  "candy and soap, we returned X last time so no thanks",
  "trade X out for other candy",
  "candy and soap, the X never sells",
  "X has been discontinued for us, candy and soap",
  "anything in candy or soap that isnt X",
  "swap X for something else in candy or soap",
  "candy and soap, not a single X",
  "we refuse to carry X, candy and soap",
  "other candy or soap besides the X",
  "candy and soap, X is a no",
  "ax X from the list, candy and soap",
  "candy and soap other than your X",
  "candy and soap w/o X",
  "i do not want X, candy and soap",
  "candy and soap excluding any X",
  "no candy like X, soap ok",
  "please remove X, candy and soap",
  "take X off, candy and soap",
  "candy and soap, we dont do X",
  "candy and soap, never X",
  "X is out, candy and soap only",
  "replace X with other candy or soap",
  "candy and soap but not that X stuff",
  "candy and soap, less X",
  "candy and soap, avoid all X",
  "fed up with X, show other candy and soap",
  "kids hate X, candy and soap",
  "we can't stand X, candy and soap",
  "candy and soap, nix the X",
  "nah to X, candy and soap",
  "X is a no-go, candy and soap",
  "X is banned here, candy and soap",
  "neither X nor Trix, candy and soap",
  "please don't include X, candy and soap",
];

function ruledOut() {
  part = "ruled out";
  const SAYS = [(name) => `no ${name}`, (name) => `anything but ${name}`, (name) => `candy or shampoo, but not ${name}`, (name) => `We don’t want ${name}, what else do you have?`, (name) => `soap without ${name}`, (name) => `no Lysol or ${name}`, (name) => `candy and soap, omit ${name}`, (name) => `avoid ${name}`, (name) => `keep the ${name} out`, (name) => `leave out ${name}`, (name) => `${name}-free candy`];
  for (const { id, name } of BRANDS) for (const say of SAYS) check(say(name), (found) => found.brands.every((brand) => brand.id !== id), "was ruled out");
  // A flavor or a scent they don't want is gone from the list as well.
  for (const [typed, gone] of [["OMO not Lavender", /Lavender/], ["Mentos, not Mint", /^Mint$/], ["Trident no watermelon", /Watermelon/], ["Best Foods but not the jar", /jar/]])
    check(typed, (found) => found.kind === "match" && found.brands.length === 1 && !found.posted.get(found.brands[0].id).some(({ name }) => gone.test(name)), "still lists what was ruled out");
  // Any "no", however it's put: what it rules out is never listed, even when its own kind is asked for.
  for (const id of ["skittles", "dove", "lysol"]) {
    const { name } = BRANDS.find((brand) => brand.id === id);
    for (const say of NOS) check(say.replace("X", name), (found) => found.brands.every((brand) => brand.id !== id), "was ruled out");
  }
  for (const typed of ["2 cases Mentos (no strawbery), 3 cases Trix", "OMO minus lavendar", "shampoo without pumpernikel", "no haupea candy"]) check(typed, (found) => !found.brands.some(({ id }) => found.posted.get(id).some(({ name }) => /strawberry|lavender/i.test(name))) && (!/pumper|haupea/.test(typed) || found.kind === "unsure"), "a misspelled no is still a no");
  for (const typed of ["Hellmann's, no substitutions", "Hellmann's, do not substitute", "only Hellmann's"]) check(typed, (found) => !found.offer, "offers a substitute");
}

/** "Shampoo, no Dove" and "no A, B or C": what's refused isn't listed, counted, named or offered anywhere. */
function refused() {
  part = "refused";
  const none = (typed, brands, items = []) =>
    check(
      typed,
      (found) => {
        const { button, question } = mainAsk(found);
        const says = JSON.stringify([found.offer, found.also, found.unlisted, found.called, found.older, found.more, button, question.about, question.title]);
        return !found.brands.some((brand) => brands.includes(brand)) && !brands.some(({ name }) => says.includes(name)) && !items.some(([brand, item]) => found.brands.includes(brand) && found.posted.get(brand.id)?.includes(item));
      },
      "was refused",
    );
  const full = ([brand, item]) => (item.name.includes(brand.name) || item.own ? item.name : `${brand.name} ${item.name}`);
  const all = BRANDS.flatMap((brand) => brand.posted.filter((item) => item.name !== brand.name).map((item) => [brand, item]));
  BRANDS.forEach((a, i) => {
    for (const item of a.posted) {
      const [kind] = (item.is || a.is).split(" ");
      for (const typed of [`${kind}, no ${a.name}`, `${kind} no ${a.name}`, `${item.name}, no ${a.name}`, `${kind} but not ${a.name} please`, `no ${a.name}, ${kind}`]) none(typed, [a]);
    }
    const b = BRANDS[(i + 7) % BRANDS.length];
    const c = BRANDS[(i + 19) % BRANDS.length];
    for (const typed of [`no ${a.name}, ${b.name} or ${c.name}`, `candy, tea and soap, no ${a.name}, ${b.name} or ${c.name}`, `everything except ${a.name}, ${b.name} and ${c.name}`, `candy, shampoo and cereal but not ${a.name}, ${b.name}, ${c.name}`, `no ${a.name} or ${b.name} or ${c.name}, soap please`]) none(typed, [a, b, c]);
  });
  all.forEach((one, i) => {
    const trio = [one, all[(i + 11) % all.length], all[(i + 29) % all.length]];
    none(`${one[0].name}, no ${one[1].name}`, [], [one]);
    none(`${one[0].name} without ${one[1].name} for us`, [], [one]);
    none(`candy, tea and soap, no ${full(trio[0])}, ${full(trio[1])} or ${full(trio[2])}`, [], trio);
  });
  // A "no" stops where they ask for something: at "just", an amount, or an aisle.
  for (const [typed, id] of [["no Skittles, just Trix", "trix"], ["no Skittles, 3 cases Trix", "trix"], ["Lipton, no Dove", "lipton"], ["no Skittles. Trix and Dove", "dove"], ["omit Lysol, cleaning supplies", "omo"]]) check(typed, (found) => found.brands.some((brand) => brand.id === id), "was asked for");
}

/** By every way in, the question is exactly what was typed. And no answer claims a match. */
function exact() {
  part = "exact words";
  counts[part] = 0;
  for (const typed of searched) {
    const found = find(typed);
    const picked = found.kind === "all" ? [] : found.brands.map(({ id }) => only(found, id));
    const ways = [mainAsk(found).question, ...picked.map((one) => mainAsk(one).question), ...picked.flatMap((one) => [askBrand(one.brands[0], one), ...one.brands[0].posted.map((item) => askItem(one.brands[0], item, one))]), ...[...found.older, ...found.more].slice(0, 12).map((name) => askOlder(name, found))];
    const closest = status(found).includes("closest.");
    counts[part] += ways.length + 1;
    for (const way of ways) if (way.question !== typed || !way.label || !way.suggest || (closest && way.about.some(([label]) => label !== "Closest item listed"))) wrong.push(`${part}: ${typed}\n     got ${JSON.stringify(way)}`);
    const says = status(found).replace("We couldn’t match that wording.", "").replace(/Also in your question: .*/s, "");
    if (/match|undefined/i.test(says)) wrong.push(`${part}: ${typed}\n     says ${says}`);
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
  names();
  odd();
  pairs();
  common();
  leftovers();
  ruledOut();
  refused();
  long();
  exact();
  for (const line of new Set(wrong)) console.error(`${line}\n`);
  for (const [name, count] of Object.entries(counts)) console.log(`${name}: ${count - wrong.filter((line) => line.startsWith(`${name}: `)).length} of ${count}`);
  if (wrong.length > 0) process.exitCode = 1;
}
