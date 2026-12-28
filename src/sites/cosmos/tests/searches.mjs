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
 * Companies: "no Unilever" leaves out everything of Unilever's, older names too.
 * Limits: "only X" is X, with nothing beside it, and the pack drawn is one that shows it.
 * Politely: "hi", "please" and "thanks" never change what's left out.
 * Sentences: one that may mean no lists nothing, and an everyday order (orders.txt) goes straight through.
 * By hand: each line of searches.txt, as `typed | what matched | packs | older names | rows | button`.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { answer, site } from "./load.mjs";

const { find, soFar, refuses, said, fullName, drawingOf, only, mainAsk, askItem, askOlder, askBrand, status, BRANDS, OLDER, OTHERS, fold } = site;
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
    check(`Can we get a store display for ${brand.name}?`, (found) => alone(found) && found.display, "should show the brand and offer the display question");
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
        return ids(found.brands) === ids(listed) && found.kind === "match" && (found.missed || (old && others.length === 1)) && found.older.every((name) => old && name.startsWith("Kit Kat")) && !/both|all |on the wall|in stock/.test(words) && (/^(?:Closest match|Found )/.test(words) || old) && question.about.length === 0;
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
  for (const typed of ["hello", "Harmon", "the", "2", "a", "100", "what", "today"]) check(typed, (found) => status(found) === "That wording didn’t match a brand here. Send it to Cosmos as you typed it." && site.loose(found), "needs an answer and an Ask");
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

/** What an answer lists, names or offers anywhere, the kept-back matches included. */
function shows(found) {
  const { question } = mainAsk(found);
  const packs = found.kind === "all" ? [] : found.brands.flatMap((brand) => (found.posted.get(brand.id) ?? []).map((item) => `${brand.name} ${item.name}`));
  return [...packs, ...found.older, ...found.more, found.offer?.say ?? "", ...question.about.map(([, value]) => value), ...(found.guess ? shows(found.guess) : [])];
}
/** "No X", "no X or Y" and "no Y or X" for every name here, the older catalog's too. */
function every() {
  part = "every name";
  const all = [...BRANDS.flatMap((brand) => brand.posted.filter((item) => item.name !== brand.name).map((item) => ({ said: site.fullName(brand, item), home: brand.name }))), ...OLDER.map(({ name, under }) => ({ said: name, home: BRANDS.find(({ id }) => id === under)?.name ?? "candy bar and cereal" }))];
  all.forEach((x, i) => {
    const y = all[(i + 37) % all.length];
    for (const [typed, gone] of [[`no ${x.said}`, [x]], [`${x.home}, no ${x.said}`, [x]], [`${x.home}, no ${x.said} or ${y.said}`, [x, y]], [`${x.home}, no ${y.said} or ${x.said}`, [x, y]]])
      check(typed, (found) => !shows(found).some((name) => gone.some(({ said }) => fold(name).includes(fold(said)))), "was ruled out");
  });
  for (const typed of ["Mars, no Milky Way", "No Milky Way, just Mars", "Mars bar not Milky Way"]) check(typed, (found) => found.brands.length === 1 && !shows(found).some((name) => name.includes("Milky")), "keeps the Mars bar and nothing of Milky Way");
  // Every other name is one Cosmos hasn't shown, in its posts or in the older catalog.
  const known = [...OLDER.map(({ name, asks }) => [name, ...asks]), ...BRANDS.map(({ name, also, posted }) => [name, also, ...posted.map((item) => item.name)])].flat().map((name) => ` ${fold(name)} `);
  for (const name of OTHERS.values()) check(name, (found) => !known.some((one) => one.startsWith(` ${fold(name)} `) || (one.includes(` ${fold(name)} `) && found.unlisted.length > 0)) || found.unlisted.length === 0, "is in the older catalog");
}

const COMPANIES = {
  Unilever: ["Unilever", "unilever", "Unilever products", "uni lever"],
  "General Mills": ["General Mills", "general mills", "Gen Mills"],
  Reckitt: ["Reckitt", "reckitt benckiser", "RB", "Reckit"],
  Ferrero: ["Ferrero", "ferrero"],
  Mars: ["Mars", "Mars Wrigley", "mars inc", "mars wrigley"],
  Hershey: ["Hershey", "Hershey’s", "hersheys", "the Hershey company"],
  Mondelēz: ["Mondelez", "Mondelēz", "mondelez international"],
  "M.Y. San": ["M.Y. San", "Monde M.Y. San", "my san"],
};
/** A company turned down takes its brands with it, the older catalog's as well. */
function companies() {
  part = "companies";
  for (const [maker, said] of Object.entries(COMPANIES)) {
    const theirs = (found) => (found ? found.brands.some(({ id }) => site.makerOf(id) === maker) || [...found.older, ...found.more].some((name) => site.makerOfOlder(OLDER.find((one) => one.name === name), OLDER.find((one) => one.name === name).asks[0]) === maker) : false);
    for (const company of said)
      for (const kind of ["cereal", "candy", "gum", "chocolate", "shampoo", "soap", "tea", "crackers", "mayonnaise", "detergent", "deodorant", "cleaner", "pasta sauce"])
        for (const say of ["K but no C", "K no C", "K, not C", "no C K", "K without C please", "hi, K except C", "K except C and Trolli", "K except Trolli and C", "K, no C or Trolli", "K, no Trolli or C", "anything but C", "K, nothing from C"]) {
          const typed = say.replace("K", kind).replace("C", company);
          check(typed, (found) => !theirs(found) && !theirs(found.guess), "still has that company's");
        }
  }
  for (const [typed, ids] of [["shampoo no unilever", ""], ["soap not reckitt", "dove,lifebuoy,lever-2000"], ["skittles, no mars", "skittles"], ["candy no Diversey", undefined]]) check(typed, (found) => (ids === undefined ? found.brands.length > 9 : found.brands.map(({ id }) => id).join() === ids), "leaves the rest");
}

/** A company and a kind of thing is that company's, all of it that the kind alone finds. */
function fromCompanies() {
  part = "a company's kind";
  for (const [maker, said] of Object.entries(COMPANIES))
    for (const kind of ["cereal", "candy", "chocolate", "gum", "tea", "crackers", "mayo", "pancake mix", "hotcakes", "soap", "hand soap", "body wash", "shampoo", "conditioner", "deodorant", "detergent", "fabric softener", "disinfectant", "air freshener", "cleaners", "hazelnut spread"]) {
      const theirs = find(kind).brands.filter(({ id }) => site.makerOf(id) === maker);
      if (theirs.length === 0) continue;
      for (const typed of [`${said[0]} ${kind}`, `${kind} from ${said[0]}`, `3 cs ${said[0]} ${kind} and Lysol`]) check(typed, (found) => theirs.every((brand) => found.brands.includes(brand)) && found.brands.every(({ id }) => id === "lysol" || site.makerOf(id) === maker) && !/didn’t|couldn’t|Closest/.test(status(found)), `should be ${theirs.map(({ name }) => name).join(", ")}`);
    }
}
/** "Starbursts", "Dentyne's": the brand itself. */
function plurals() {
  part = "plurals";
  for (const brand of BRANDS)
    for (const name of [brand.name, ...brand.also.split(",")].filter(Boolean))
      for (const end of ["s", "'s", "’s"]) {
        check(`${name}${end}`, (found) => found.brands.length === 1 && found.brands[0] === brand && !found.read, `should be ${brand.name}`);
        const other = brand.id === "lipton" ? "Dove" : "Lipton";
        check(`${other} and ${name.toLowerCase()}${end}`, (found) => found.brands.length === 2 && found.brands.includes(brand), `should have ${brand.name} as well`);
      }
}
/** One letter wrong in a name of two words or more. */
function slips() {
  part = "a slip in a long name";
  for (const brand of BRANDS) {
    const words = brand.name.toLowerCase().split(" ");
    if (words.length < 2) continue;
    words.forEach((word, i) => {
      if (word.length < 5) return;
      for (const slip of [word.slice(0, 2) + word.slice(3), word.slice(0, -2) + word.at(-1) + word.at(-2)]) if (slip !== word) check(words.with(i, slip).join(" "), (found) => found.brands.length === 1 && found.brands[0] === brand && (!found.read || status(found).startsWith(`We read that as ${brand.name}.`)), `should be read as ${brand.name}`);
    });
  }
}
/** What they already have, or can't use, is left out, and the rest of its kind is there. */
function haveIt() {
  part = "something else";
  const rest = (gone) => (found) => found.brands.length > 0 && !gone.test(JSON.stringify(found.brands.map((brand) => [brand.name, found.posted.get(brand.id), found.more, found.older])));
  for (const say of ["K, we have F, need other options", "K, already use the F, what else", "K, got F, anything different", "K, we have the F already, what else do you have", "need other options for K, we already have F", "K. We’ve got F. Something else?"])
    for (const [kind, form, gone] of [["mayo", "jars", /jar/i], ["Best Foods", "jars", /jar/i], ["Dove", "bars", /\bbar\b/i], ["Mentos", "strawberry", /strawberry/i], ["Lipton", "mint", /mint/i]]) check(say.replace("K", kind).replace(/\bF\b/, form), rest(gone), "should be the others");
  for (const [name, gone] of [["Dove", /dove/i], ["Skittles", /skittles/i], ["Trix", /trix/i], ["OMO", /omo/i], ["Lysol", /lysol/i], ["Sunsilk", /sunsilk/i]])
    for (const say of ["we can't use N", "we can’t sell N", "we have N, need something else", "we use N, any alternatives"]) check(say.replace("N", name), rest(gone), "should be the rest of its kind");
  for (const typed of ["tea without mint, Lipton preferred", "tea no mint, prefer Lipton", "soap no bars, Dove preferred"]) check(typed, rest(/mint|\bbar\b/i), "should be there");
  for (const [typed, says] of [["kinder but not white", "Kinder, without white."], ["omo and comfort, no lavender", "OMO and Comfort, without lavender."], ["candy, hold the skittles", /^\d+ items from \d+ brands, without Skittles\.$/], ["canned goods", "Cosmos says it carries canned goods and drinks. Ask what’s in."], ["Lipton and drinks", "Found Lipton. Cosmos says it carries canned goods and drinks, so ask what’s in."]]) check(typed, (found) => (says instanceof RegExp ? says.test(status(found)) : status(found) === says), `should say ${says}`);
}

/** A "no" to something Cosmos doesn't have, or to another brand, never holds the rest of an order. Nobody is told a thing they turned down isn't here. */
function noToAnother() {
  part = "a no to another brand";
  const says = ["O not today, 2 cs S", "O no, S", "S no O 6 pack", "2 cs O scratch that 3 cs S", "cut the O, S only", "S, wala O", "no need O, S lang", "forget the O, 2 cs S", "O isn't selling. need S", "last guy sent O, we need S not that", "S for the wedding, none of that O", "O won't work for us, S please"];
  for (const [no, yes] of [["oreo", "skittles"], ["takis", "lipton"], ["pringles", "m&ms"], ["snickers", "dove"], ["suave", "lysol"], ["kit kat", "best foods"]]) {
    const only = (found) => found.kind === "match" && found.brands.length === 1 && fold(found.brands[0].name) === fold(find(yes).brands[0].name) && found.older.length === 0 && ![...found.also, ...found.unlisted].some((one) => fold(one).includes(fold(no)));
    for (const say of says) check(say.replace("O", no).replace("S", yes), (found) => only(found) && (!found.without || found.without.every((one) => fold(one) === fold(no))), `should be ${yes} and nothing about ${no} being missing`);
    for (const say of [`forget the ${no} and ${yes}`, `no ${no} and ${yes}`, `${yes} and ${no} no`, `forget the ${no}, ${yes}`]) check(say, (found) => found.brands.length === 0, "may be a no to both");
    for (const say of [`take off the ${no}, add gatorade`, `not looking for ${no}, just gatorade`, `${no} no good last time, need gatorade`]) check(say, (found) => found.kind === "none" && status(found).includes("Gatorade") && !fold(status(found)).includes(fold(no)), "should say Gatorade isn't here");
  }
  for (const typed of ["is there no more skittles?", "drop the skittles to 2 cases"]) check(typed, (found) => found.kind === "match" && found.brands[0]?.name === "Skittles", "isn't a no");
  check("drop the oreo to 2 cases", (found) => found.kind === "none" && status(found).includes("Oreo"), "should say Oreo isn't here");
  for (const typed of ["cereal no marshmallow", "reeses no pb", "crackers no m.y. san", "snickers and kinder, no choco", "candy no citrus"]) check(typed, (found) => found.brands.length === 0, "may be about what they asked for");
}

/** What follows a "no", why there is one, and an "only" with a size. */
function afterANo() {
  part = "after a no";
  const has = (found, ...names) => names.every((name) => found.brands.some((brand) => brand.name === name));
  for (const [typed, yes, no] of [["skittles, no snickers, dove", ["Skittles", "Dove"], ["Snickers"]], ["dove, no oreo, lysol please", ["Dove", "Lysol"], []], ["trix !skittles", ["Trix"], ["Skittles"]], ["skittles > snickers", ["Skittles"], ["Snickers"]], ["skittles x, trix 2 cs", ["Trix"], ["Skittles"]], ["cereal no trix + 2 cs skittles", ["Skittles"], ["Trix"]], ["candy no snickers, our customers hate it", ["Skittles"], ["Snickers"]], ["candy no snickers because of the price", ["Skittles"], ["Snickers"]], ["no snickers because it melts, 2 cs skittles", ["Skittles"], ["Snickers"]], ["tea no mint, nobody here drinks it", ["Lipton"], []]])
    check(typed, (found) => has(found, ...yes) && !no.some((name) => has(found, name)), `should be ${yes.join(" and ")}`);
  for (const typed of ["dove, no axe, lysol and omo", "skittles, no gum, dove and suave", "tea, no mint, lemon", "candy, no snickers, skittles", "cereal, no trix, cheerios, tea", "skittles, no trix, oreo and takis"]) {
    check(typed, (found) => found.choice && /Do you want .+, or no .+\?$/.test(status(found)) && found.brands.length > 0, "should ask once");
    const { choice } = find(typed);
    check(choice.yes, (found) => !found.choice && found.brands.length > 0, "should be answered");
    check(choice.no, (found) => !found.choice && found.brands.length > 0 && !choice.not.split(/, | or /).some((name) => has(found, name)), "should leave them out");
  }
  for (const typed of ["no Lysol, Nutella or Lipton hi", "no Lever 2000 or eFrutti thank you", "no oreo, dove hi", "no Lever 2000 and eFrutti on this order", "no Lucky Charms, M&M’s or St. Ives hi", "no Trix, Reese’s and Mars tnx", "forget the oreo, skittles thanks", "do not substitute Reese’s for Sunlight"]) check(typed, (found) => found.brands.length === 0, "may be a no to all");
  check("candy no nuts, my kid is allergic", (found) => found.kind === "diet", "an allergy is no reason to skip");
  for (const [typed, gone] of [["lipton twenty five bags only", /100/], ["lipton 25 bags only", /100/], ["gum eight pack only", /9 packs/], ["gum, 8 pack only", /9 packs/], ["only 6 oz tropigo", /5 oz/]]) check(typed, (found) => !found.brands.some((brand) => found.posted.get(brand.id).slice(0, found.asked.get(brand.id)).some((item) => gone.test(item.size ?? ""))), "shows only that size");
  // Every fact each brand prints, turned down: no row keeps it, and one that lacks it shows or the question goes to Cosmos.
  for (const brand of BRANDS) for (const item of brand.posted) if (item.size) check(`${brand.name} no ${item.size}`, (found) => !found.brands.some((one) => found.posted.get(one.id).some((row) => row.size === item.size)), `never shows ${item.size}`);
}

/** Packs drawn for one thing, which mustn't stand over another. */
const DRAWS = { dove: /\bbar\b/i, lysol: /spray/i, "best-foods": /jar|light|gallon|spread/i, nutella: /hazelnut/i, vaseline: /jelly/i, axe: /spray/i, "ferrero-rocher": /rocher|collection/i, mars: /mars bar/i, "milky-way": /milky/i, "lime-a-way": /bowl/i, efrutti: /burger/i, "tropigo-hawaii": /$^/, trolli: /bears/i, reeses: /cups/i, hersheys: /chocolate/i, "dove-pump": /wash|sanitizer|shampoo/i, "lysol-pump": /soap/i, "best-foods-squeeze": /squeeze/i };
function limits() {
  part = "limits";
  for (const brand of BRANDS)
    for (const item of brand.posted) {
      const full = site.fullName(brand, item);
      const fits = (one) => one.name === item.name;
      for (const say of ["only X", "X only", "just the X", "X only please", "hi, only X thanks", "nothing but X", "2 cases of X, nothing else"])
        for (const name of item.size ? [full, `${full} ${item.size}`] : [full]) {
          const typed = say.replace("X", name);
          check(
            typed,
            (found) => {
              const rows = found.posted.get(brand.id) ?? [];
              const drawn = site.drawingOf(brand, found);
              const shown = item.name === brand.name && brand.posted.length > 1 ? true : rows.every(fits) && rows.length > 0;
              return found.kind === "match" && found.brands.length === 1 && found.brands[0] === brand && shown && found.older.length + (/nothing (?:but|else)|only/.test(say) ? found.more.length : 0) === 0 && (!DRAWS[drawn] || rows.some((one) => DRAWS[drawn].test(one.name)));
            },
            "is a limit",
          );
        }
    }
  for (const { name, under } of OLDER) {
    if (name === "Suave Shampoo & Conditioner") continue;
    const brand = BRANDS.find(({ id }) => id === under);
    check(`only ${name}`, (found) => found.older.includes(name) && found.more.length === 0 && found.brands.every((one) => found.posted.get(one.id).length === 0) && (!brand || !DRAWS[site.drawingOf(brand, found)] || DRAWS[site.drawingOf(brand, found)].test(name)), "is a limit");
  }
}

/** A brand and one of its own refused together: all of it goes, whichever comes first and whatever joins them. */
const KIND_OF = { candy: ["candy", "chocolate", "gum"], pantry: ["cereal", "tea", "crackers", "mayonnaise", "chocolate spread", "snacks"], care: ["shampoo", "conditioner", "soap", "lotion", "deodorant", "body spray"], clean: ["cleaner", "detergent", "soap", "air freshener", "dish soap", "fabric softener"] };
const FLAVOR_WORDS = /\b(mint|strawberry|green apple|rainbow|peanut|watermelon|tropical|lavender|cardamom|peppermint|spearmint|mango|passion fruit|plum|pineapple|lychee|white|raffaello|chocolate|shea butter|hand wash|hand soap|spray|jar|squeeze|multi grain|milky way|conditioner|sanitizer)\b/gi;
function together() {
  part = "a brand and its own";
  for (const brand of BRANDS) {
    const kinds = KIND_OF[brand.aisle].filter((kind) => find(kind).brands.includes(brand));
    const own = [...new Set(brand.posted.flatMap((item) => [item.name, ...(item.name.match(FLAVOR_WORDS) ?? [])]).map((text) => text.toLowerCase()))].filter((text) => fold(text) !== fold(brand.name));
    const gone = (found) => !found || (!found.brands.includes(brand) && ![...found.older, ...found.more].some((name) => OLDER.find((one) => one.name === name).under === brand.id));
    for (const kind of kinds.length > 0 ? kinds : [KIND_OF[brand.aisle][0]])
      for (const item of own)
        for (const both of [`${brand.name} or ${item}`, `${item} or ${brand.name}`, `${brand.name} and ${item}`, `${item} and ${brand.name}`, `${brand.name}, ${item}`, `${item}, ${brand.name}`, `${brand.name}/${item}`, `${item} / ${brand.name}`])
          for (const no of ["without", "no", "not", "except"]) check(`${kind} ${no} ${both}`, (found) => gone(found) && gone(found.guess), `still has ${brand.name}`);
  }
}

/** A "no" in brackets ends with them, and one about a pack doesn't reach the names after the comma. */
function brackets() {
  part = "brackets and packs";
  const has = (found, name) => found.brands.some((brand) => brand.name === name);
  // The last check hides a name that says the word they turned down, and the page says it wasn't matched.
  const said = (name, found) => Boolean(found.lost?.includes(name));
  const some = BRANDS.filter((_, i) => i % 3 === 0);
  for (const [first, not, out] of [["Mentos", "mint", /mint/i], ["OMO", "lavender", /lavender/i], ["Dove", "bars", /bar$/i], ["Best Foods", "squeeze", /squeeze/i], ["Lipton", "cardamom", /cardamom/i], ["Cheerios", "multi grain", /multi/i], ["Kinder", "white", /white/i], ["Lysol", "spray", /spray/i]])
    for (const { name } of some) {
      if (name === first) continue;
      for (const typed of [`${first} (not ${not}) and ${name}`, `${first} (no ${not}), ${name}`, `3 cases ${first} (not the ${not} one) and 2 cases ${name}`, `${name}, ${first} (no ${not})`]) check(typed, (found) => (found.kind === "unsure" && found.brands.length === 0) || ((has(found, name) || said(name, found)) && has(found, first) && !found.posted.get(BRANDS.find((one) => one.name === first).id).some((item) => out.test(item.name))), "shows both");
    }
  for (const { name } of some) check(`candy (no Skittles) and ${name}`, (found) => (name === "Skittles" || (has(found, name) && !has(found, "Skittles"))), "shows the rest");
  for (const no of ["no cans", "no jars", "no spray", "no 25 bags", "no family size", "no bars", "no bottles", "no big boxes", "no 6 pack"])
    some.forEach(({ name }, i) => {
      const other = some[(i + 5) % some.length].name;
      for (const typed of [`${no}, ${name} and ${other}`, `${no}, 2 cases ${name}, 3 cases ${other}`, `${no}; ${name}, ${other}`]) check(typed, (found) => has(found, name) === has(found, other) || Boolean(found.also.length) || [name, other].every((one) => has(found, one) || said(one, found)), "both or neither");
    });
}

/** Two thousand orders put together by the numbers. Each thing named is shown, left out because they said so, or named as something they also asked for. */
function named() {
  part = "nothing dropped";
  let seed = 8;
  const roll = (most) => (seed = (seed * 48271) % 2147483647) % most;
  const from = (list) => list[roll(list.length)];
  const other = UNLISTED.filter((name) => !/water|butter|milk/.test(name));
  for (let i = 0; i < 2000; i += 1) {
    const goods = [...new Set(Array.from({ length: 2 + roll(3) }, () => (roll(4) === 0 ? from(other) : from(BRANDS).name)))];
    const refused = roll(3) === 0 && goods.length > 2 ? goods.pop() : undefined;
    const typed = `${from(["", "", "Hi, ", "Hafa adai! ", "Good morning, we need ", "Can I get "])}${goods.map((name) => `${from(["", "", "2 cases ", "3 cs of ", "a box of ", "10 "])}${name}`).join(from([", ", " and ", "\n", "; ", " & "]))}${refused ? from([", no ", ", but no ", " (no ", ", not "]).concat(refused) : ""}`.concat("");
    const line = refused && typed.includes(" (no ") ? `${typed})` : typed;
    const says = (found) => (goods.length > 0 ? goods.filter((name) => !found.brands.some((brand) => brand.name === name) && !found.also.some((text) => fold(text).includes(fold(name))) && !found.older.some((one) => fold(one).includes(fold(name)))) : []);
    check(line, (found) => !(refused && [found, found.guess].some((one) => one?.brands.some((brand) => brand.name === refused))) && (["unsure", "guess", "diet", "none"].includes(found.kind) || says(found).length === 0), "drops something");
  }
}

/** A kind word before or after a "no" changes nothing, and a "no" that says the item's name again takes only that kind of it. */
function courtesy() {
  part = "courtesy";
  const rows = (found) => `${found.kind} ${found.brands.map(({ id }) => `${id} ${(found.posted.get(id) ?? []).slice(0, found.asked.get(id)).map(({ name, size }) => name + size)}`)} ${found.older}`;
  const asks = ["gum no mint", "candy, no Skittles or Starburst", "soap, no Dove or Lysol", "Lipton, no mint or cardamom", "Mentos, no strawberry or rainbow", "only Dove", "candy without Mars or Kinder"];
  for (let i = 0; i < BRANDS.length; i += 4) {
    const [a, b, c, d] = [0, 7, 13, 21].map((step) => BRANDS[(i + step) % BRANDS.length].name);
    asks.push(`no ${a} or ${b}`, `no ${a} and ${b}`, `no ${a}, ${b} or ${c}`, `${d}, no ${a} or ${b}`, `${d} but no ${a}`);
  }
  for (const typed of asks) {
    const plain = rows(find(typed));
    for (const word of ["please", "pls", "plz", "thanks", "tnx", "hi", "thank you", "ty", "salamat", "for now", "this time", "today", "on this order"]) for (const said of [`${typed} ${word}`, `${typed}, ${word}`, `${word}, ${typed}`]) check(said, (found) => rows(found) === plain, "a kind word changed it");
  }
  const kinds = [["Mentos", "mint Mentos", /^mint/i], ["Lipton", "mint Lipton", /mint/i], ["OMO", "lavender OMO", /lavender/i], ["soap", "bar soap", /bar$|bar soap/i], ["Cheerios", "Multi Grain Cheerios", /multi/i], ["Kinder", "Bueno White Kinder", /white/i], ["Dove", "Dove bars", /bar$/i], ["shampoo", "kids shampoo", /kids/i], ["Suave", "Suave conditioner", /conditioner/i], ["pancake mix", "buttermilk pancake mix", /buttermilk/i], ["Nutella", "Nutella B-ready", /ready/i]];
  for (const [one, kind, out] of kinds)
    for (const other of ["Lysol", "Skittles", "Sunlight", "Trolli"])
      for (const typed of [`${one}, no ${kind}, and ${other}`, `${one} and ${other} but no ${kind}`, `${one}, not ${kind}, and ${other}`, `${other} and ${one}, no ${kind}`]) check(typed, (found) => found.brands.length > 1 && found.brands.some(({ name }) => name === other) && !found.brands.some(({ id }) => found.posted.get(id).some(({ name }) => out.test(name))), "leaves out that kind and nothing else");
}

const fill = (say, names) => say.replace(/\b[A-Z]\b/g, (one) => names[one] ?? one);
/** Rows as they'd be drawn, the buttons only. */
const drawn = (found) => `${found.kind} ${found.brands.map(({ id }) => `${id} ${(found.posted.get(id) ?? []).slice(0, found.asked.get(id)).map(({ name, size }) => name + size)}`)} ${found.older}`;
/** Nothing of this brand anywhere: rows, older names, suggestions, the button or the drawing. */
const without = (found, brand) => [found, found.guess].every((one) => !one || (!one.brands.includes(brand) && ![...one.older, ...one.more].some((name) => OLDER.find((old) => old.name === name).under === brand.id) && one.offer?.id !== brand.id));

/** "Do not substitute X with Y": X is wanted, Y never. Every pair of names, and every wording for some of them. */
const NO_SWAPS = [
  "do not substitute X with Y", "need 5 cs X. do not substitute with Y", "do not sub X with Y", "don't swap X with Y", "do not switch X to Y please", "please do not replace X with Y", "X only, no substitutions such as Y", "X, no alternatives like Y",
  "X, no alternatives such as Y", "X, no substitutes like Y", "Y out of the question, X ok", "2 cases X, no replacements like Y thanks", "do not swap X for Y", "never replace X by Y", "don't switch X for Y", "do not replace X for Y",
  "3 cs X, do not sub with Y", "X, don't replace it with Y", "X, no substitution of Y for X", "3 cs X, do not substitute Y for X", "no substitutes for X like Y", "X. Y is out of the question", "hi, do not substitute X with Y, tnx",
];
function swaps() {
  part = "swaps";
  const right = (x, y) => (found) => found.brands.includes(x) && without(found, y);
  BRANDS.forEach((x, i) =>
    BRANDS.forEach((y, j) => {
      if (x === y) return;
      const all = (i + 1) % BRANDS.length === j ? NO_SWAPS : [NO_SWAPS[(i * 5 + j) % NO_SWAPS.length], NO_SWAPS[(i + j * 7 + 3) % NO_SWAPS.length]];
      for (const say of new Set(all)) check(fill(say, { X: x.name, Y: y.name }), right(x, y), `wants ${x.name}, never ${y.name}`);
      // Said both ways round, so neither is guessed at.
      if ((i + j) % 3 === 0) check(`do not substitute ${x.name} for ${y.name}`, (found) => found.brands.length === 0, "is held");
    }),
  );
  // A list of what won't do is all refused.
  BRANDS.forEach((x, i) => {
    const [a, b, c] = [7, 16, 29].map((n) => BRANDS[(i + n) % BRANDS.length]);
    for (const say of ["X, no substitutes like A, B or C", "2 cs X. no substitutions such as A, B, C", "X only, no alternatives like A or B", "do not substitute X with A, B or C", "X, no subs for X like A", "do not swap X for A or B please"]) {
      const typed = say.replace(/\b[XABC]\b/g, (one) => ({ X: x, A: a, B: b, C: c })[one].name);
      check(typed, (found) => found.brands.includes(x) && [[a, "A"], [b, "B"], [c, "C"]].every(([y, one]) => !new RegExp(`\\b${one}\\b`).test(say) || without(found, y)), `wants ${x.name} alone`);
    }
  });
}

/** Every flavor, scent and kind a brand's names tell apart. */
const APART = BRANDS.flatMap((brand) => {
  const words = [...new Set(brand.posted.flatMap(({ name, is }) => `${name} ${is}`.toLowerCase().match(/[a-z&]+(?: [a-z]+)?/g) ?? []))];
  return [...new Set([...brand.posted.flatMap(({ name }) => name.toLowerCase().match(FLAVOR_WORDS) ?? []), ...words.filter((text) => /^(?:mint|strawberry|rainbow|peanut|watermelon|tropical|lavender|cardamom|peppermint|spearmint|mango|plum|pineapple|lychee|white|lemon|cinnamon|cherry)$/.test(text))])].map((flavor) => ({ brand, flavor: flavor === "chocolate" && brand.id === "mms" ? "plain" : flavor }));
}).filter(({ brand, flavor }) => brand.posted.length > 1 && !(brand.id === "trident" && flavor === "white") && find(`${brand.name} ${flavor}`).brands.length === 1);
/** "No mint flavor" is "no mint", on the rows, the suggestions, the drawing and behind the button. */
function flavors() {
  part = "flavor words";
  if (APART.length < 25) throw new Error("too few flavors found");
  for (const { brand, flavor } of APART)
    for (const [thing, kind] of [[brand.name, false], [KIND_OF[brand.aisle].find((one) => find(one).brands.includes(brand)), true]]) {
      if (!thing) continue;
      for (const no of ["T no F", "T, no F please", "T without the F", "T but not the F"]) {
        const bare = fill(no, { T: thing, F: flavor });
        const want = find(bare);
        for (const word of ["flavor", "flavored", "flavors", "scent", "scented", "kind", "type", "one", "ones"].filter((_, i) => !kind || i % 3 === 0))
          check(fill(no, { T: thing, F: `${flavor} ${word}` }), (found) => drawn(found) === drawn(want) && (found.brands.length === 0 || site.drawingOf(found.brands[0], found) === site.drawingOf(want.brands[0], want)) && Boolean(found.guess) === Boolean(want.guess), `the same as "${bare}"`);
      }
    }
}
/** "M&M's, plain only", "OMO (the lavender one)": the piece is about the name before it, and brings nobody else in. */
function pieces() {
  part = "short pieces";
  APART.forEach(({ brand, flavor }, i) => {
    const want = (found) => (found.posted.get(brand.id) ?? []).slice(0, found.asked.get(brand.id)).map(({ name, size }) => name + size).join();
    const right = want(find(`${brand.name} ${flavor}`));
    const other = BRANDS[(BRANDS.indexOf(brand) + 9 + (i % 5)) % BRANDS.length];
    for (const say of ["B, F only", "B, only the F", "B (F)", "B (the F one)", "B, the F ones", "2 cs B (the F one) please", "B, just the F kind", "hi, B, F only thanks", "B; F ones only", `2 cs B (F only), 3 cs ${other.name}`, `${other.name}, B (the F one)`]) {
      const typed = fill(say, { B: brand.name, F: flavor });
      check(typed, (found) => found.brands.every((one) => one === brand || (one === other && say.includes(other.name))) && found.brands.length === (say.includes(other.name) ? 2 : 1) && want(found) === right, `only ${brand.name}: ${right}`);
    }
  });
  for (const [bare, plain] of [["M&Ms, plain only", "M&M's plain only"], ["Mms, plain only", "M&M's plain only"], ["Dove, small ones", "Dove"], ["Skittles, lavender", "Skittles"]]) check(bare, (found) => found.brands.map(({ id }) => id).join() === find(plain).brands.map(({ id }) => id).join(), "stays with its brand");
}

/** One order that turns one down and wants the other. Read or not, the one turned down never shows. */
const EITHER_WAY = ["X can wait till summer, Y is urgent", "Y yes X nope", "we're overstocked on X so just Y", "send Y, nobody here eats X", "X got returned last time, Y instead", "Y pls, X is a hard pass", "my boss said no to X, get Y", "Y but hold off on X", "we discontinued X, need Y", "X not needed this round, 2 cs Y", "Y. do not include X on the invoice", "cross X off, Y stays", "all set on X, low on Y", "Y yes please, X no thank you", "we switched from X to Y", "bump X to next year and send Y now", "Y in, X out", "X isnt moving, send more Y", "X just sits on the shelf, Y flies", "Y, and dont bother with X", "need Y, still have plenty X", "Y only, forget about X", "X is expired junk, Y please", "minus the X this time, usual Y", "ayaw X, Y lang po"];
function turnedDown() {
  part = "turned down";
  BRANDS.forEach((x, i) => {
    const y = BRANDS[(i + 11) % BRANDS.length];
    for (const say of EITHER_WAY) check(fill(say, { X: x.name, Y: y.name }), (found) => without(found, x), `never ${x.name}`);
  });
}

/** "No pineapple": nothing that says so, and no mixed bag that may hold it. */
function fruits() {
  part = "fruits";
  const mixed = /^(?:Skittles|Starburst|Trix|Trolli|eFrutti)$|Rainbow/;
  for (const fruit of ["strawberry", "apple", "watermelon", "mango", "pineapple", "lychee", "plum", "cherry", "lemon", "lime", "orange", "grape", "banana"])
    for (const kind of ["candy", "gummies", "gum", "sweets"])
      for (const say of ["K no F", "K, no F please", "K without F", "K no F flavor", "hi, K but not F"]) {
        check(fill(say, { K: kind, F: fruit }), (found) => [found, found.guess].every((one) => !one || one.brands.every((brand) => !mixed.test(brand.name) && one.posted.get(brand.id).every(({ name }) => !mixed.test(name) && !new RegExp(`\\b${fruit}\\b`, "i").test(name)))), `no ${fruit}, and nothing that may hold it`);
        if (kind === "gummies" && say === "K no F") check(fill(say, { K: kind, F: fruit }), (found) => found.brands.length === (fruit === "watermelon" ? 1 : 2), "shows the others");
      }
}

/** What has to show, and what never may, whichever names they are. */
const ORDERS = [
  ["A is the one I don't want. B please.", "B", "A"], ["A I don't need. B please", "B", "A"], ["A isn't what I want. B please", "B", "A"],
  ["A and B are off the list. What else do you have?", "", "AB"], ["A and B are a no go, send 2 cs C", "C", "AB"], ["A & B didn't sell, C please", "C", "AB"], ["A, B and C are out", "", "ABC"], ["A and B are sold out here, send 2 cs", "AB", ""],
  ["A (skip), B, C", "BC", "A"], ["B, A (skip), C", "BC", "A"], ["A or B but not C", "AB", "C"], ["A + B - C", "AB", "C"], ["make that 2 cs B only", "B", "A"],
  ["2 cs A, 1 cs B for our new place in Tumon. Opening Jan 15. Thanks! - Ben", "AB", ""], ["We don't have a wholesale account yet, need 5 cs A.", "A", ""], ["u got A", "A", "", true], ["do yall have A", "A", "", true], ["can u send A", "A", "", true],
];
const JOINED = ["A and B", "A or B", "A & B", "A/B", "A, B", "A, B and C", "A, B, C", "A and B and C", "A, B & C"];
const ALL_OUT = ["are off the list", "are a no go", "are out", "didn't sell", "are no good", "are not for us", "are out of the question", "are off the table"];
function orders() {
  part = "orders";
  BRANDS.forEach((a, i) => {
    for (const steps of [[7, 18], [23, 41], [12, 5]]) {
      const names = { A: a, B: BRANDS[(i + steps[0]) % BRANDS.length], C: BRANDS[(i + steps[1]) % BRANDS.length] };
      const typedOf = (say) => fill(say, { A: names.A.name, B: names.B.name, C: names.C.name });
      const none = (found, refused) => [...refused].every((one) => without(found, names[one]));
      for (const [say, wanted, refused, exact] of ORDERS)
        check(typedOf(say), (found) => none(found, refused) && (!wanted || (found.brands.length === wanted.length && [...wanted].every((one) => found.brands.includes(names[one])))) && found.also.length === 0 && !(exact && /^Closest/.test(status(found))), `shows ${wanted || "a way to ask"}, never ${refused || "less"}`);
      JOINED.forEach((list, j) => {
        const out = ALL_OUT[(i + j + steps[0]) % ALL_OUT.length];
        check(typedOf(`${list} ${out}`), (found) => none(found, list.match(/[ABC]/g)), "all of them are out");
      });
    }
  });
  for (const kind of ["candy", "cereal", "soap", "gum", "shampoo", "cleaner"])
    for (const brand of find(kind).brands)
      for (const say of ["K other than A", "K besides A", "any K but A", "K but not A", "other K than A"]) check(fill(say, { K: kind, A: brand.name }), (found) => found.brands.length > 0 && !found.brands.includes(brand), `${kind}, never ${brand.name}`);
}

/** One letter dropped, doubled or swapped with the next, in the words for what a product is. */
function slipped() {
  part = "product words";
  for (const right of ["dishwashing liquid", "toilet bowl cleaner", "deodorant", "laundry detergent", "shampoo", "conditioner", "fabric softener", "lavatory cleaner", "hand sanitizer", "mayonnaise"]) {
    const want = new Set(find(right).brands.map(({ id }) => id));
    right.split(" ").forEach((word, at, all) => {
      if (word.length < 6) return;
      for (let i = 1; i < word.length; i += 1)
        for (const slip of [word.slice(0, i) + word.slice(i + 1), word.slice(0, i) + word[i] + word.slice(i), i < word.length - 1 ? word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2) : word]) {
          const typed = all.map((one, j) => (j === at ? slip : one)).join(" ");
          check(typed, (found) => found.brands.some(({ id }) => want.has(id)), `finds what "${right}" does`);
        }
    });
  }
}

/** An order with one part nobody can read: every brand in it is shown or named. */
function accounted() {
  part = "every name answered";
  BRANDS.forEach((one, i) => {
    const [two, three] = [BRANDS[(i + 11) % BRANDS.length], BRANDS[(i + 23) % BRANDS.length]];
    for (const say of ["5 cs A, 2 cs B, whatever C u have", "A, B, whatever C u got", "5 cs A, 2 cs B, zib blorp C", "A 5, B 2, the C last time were weird", "A, B and C if the wife agrees", "C hmm idk, A, 3 B"]) {
      const typed = fill(say, { A: one.name, B: two.name, C: three.name });
      check(typed, (found) => [found.guess ?? found].every((shown) => (["guess", "unsure"].includes(shown.kind) && !found.guess) || [one, two, three].every((brand) => shown.brands.includes(brand) || shown.held?.includes(brand.name))) && (!/whatever/.test(say) || found.brands.length === 3), "shows or names all three");
    }
  });
}

const LEAVE_OUT = ["cereal but no general mills", "shampoo no unilever", "candy but no mars wrigley", "no lysol spray, just the hand soap", "all cereals but trix", "cereals w/out trix", "skittles yes, starburst no", "starburst no, skittles yes", "remove axe from my order, keep dove", "we already have cheerios, need lucky charms", "no mint mentos, strawberry", "dove no bars", "gum no 5", "candy, no skittles", "mentos not mint", "no skittles, just trix", "soap except dove and lysol", "everything but candy", "tea without mint", "only dove shampoo", "plain cheerios only", "nutella jar only", "candy other than kinder", "no dove or lysol, axe instead", "lipton no 25 bags"];
function politely() {
  part = "politely";
  const rows = (found) => JSON.stringify([/^(?:unsure|guess)$/.test(found.kind) ? "ask" : found.kind, found.brands.map(({ id }) => [id, found.posted.get(id).slice(0, found.asked.get(id)).map(({ name, size }) => name + size)]), found.older]);
  for (const typed of LEAVE_OUT) for (const say of ["X please", "please X", "X thanks", "X, thanks", "hi X", "hi, X", "Hello! X please, thank you", "hafa adai, X", "pls X", "X pls", "tnx X", "X tnx", "X, tnx", "X hi", "X, hi"]) check(say.replace("X", typed), (found) => rows(found) === rows(find(typed)), "changes with a kind word");
}

/** Sentences that turn something down in words no list has. Nothing shows until they ask to see it. */
const SENTENCES = [
  "soap, hold the X", "all of them minus X", "candy but skip X this round", "X can take the week off", "we had enough X already", "everything except for the X please", "do not include X", "anything that's not X", "leave X off this time", "X? no thanks", "don't bother with X", "no more X", "we're good on X", "X got discontinued on our end", "strike X from the order", "any brand aside from X", "X never sells here", "cancel X", "I said no X", "we stopped carrying X", "not a fan of X", "X isn't needed", "give me candy, not X though", "swap out X for something else", "sorry, wrong store, not X",
  "would X just sit there again",
  "does X even move for anybody",
  "do we look like we need X",
  "need X hauled off the shelf",
  "can we send X to somebody who wants it",
  "X is a tough sell for us",
  "we want X credited back",
  "looking to offload X",
  "need a truck to take X to the dump",
  "could you pull X from our standing order",
  "X was a one time thing",
  "please leave X with the neighbor",
  "need everything on the list besides X",
  "can I get candy that isn't X",
  "we have X coming out of our ears",
  "is anyone actually buying X",
  "X keeps expiring on us",
  "got burned on X last time",
  "we bought too much X",
  "need less X this month",
  "X for the other store, not ours",
  "can you take X back",
  "I'd pass on X",
  "kids won't touch X",
  "need X like a hole in the head",
  "who still eats X these days",
  "do you really think we want X",
  "X isn't worth the shelf space",
  "we're all X'd out",
  "find someone else to buy X",
  "X can stay on the boat",
  "our shelves are full of X already",
  "please don't let X near my store",
  "the wrong X showed up",
  "only if you're out of X",
  "that X order was a mistake",
  "tell the driver to keep X on the truck",
  "had it up to here with X",
  "we do fine without X",
  "X gives our cashier a headache, candy and soap",
  "candy and soap, X got the boot",
  "candy and soap. We parted ways with X",
  "candy and soap, X collects dust here",
  "the kids walked past X, candy and soap",
  "candy and soap, hard no on X",
  "candy and soap, X didn't make the cut",
  "X is dead to us, candy and soap",
  "candy and soap, bye bye X",
  "candy and soap, spare us the X",
  "we phased out X, candy and soap",
  "candy and soap, steer clear of X",
  "candy and soap, X can wait",
  "candy and soap, X not worth it",
  "we're allergic to selling X, candy and soap",
  "candy and soap, void the X",
  "candy and soap, strike X",
  "candy and soap, opt out of X",
  "candy and soap, veto on X",
  "X melted last time, candy and soap",
  "candy and soap, ease up on X",
  "candy and soap, X expired on us",
  "candy and soap, count X out",
  "we wrote off X, candy and soap",
  "candy and soap, kindly refrain from X",
  "the X has to go",
  "X stays home this month",
  "we're axing X",
  "X lost its spot on our shelf",
  "nobody touches the X",
  "X went stale",
  "our X just sits there",
  "I regret buying X",
  "X was a mistake",
  "kill the X order",
  "send the X back",
  "X overstayed its welcome",
  "we ran X into the ground",
  "I can't move X to save my life",
  "X is so last year",
  "customers complained about X",
  "X got recalled",
  "we broke up with X",
  "X costs too much for us",
  "wife says X is garbage",
  "bury the X",
  "yank X from my order",
  "X makes my kids hyper",
  "our shelf is drowning in X",
  "X flopped here",
  "scale X down to nothing",
  "thumbs down on X",
  "X? hard pass",
  "X gives me nightmares",
  "the boss banned X",
  "we switched from X",
  "retire X",
  "X ain't moving",
  "we're over X",
  "put X on ice",
  "X tastes awful",
  "stay away from X",
  "X isn't our thing",
  "wean us off X",
  "throw out the X",
  "X can take a hike, candy and soap",
  "candy and soap, hold back on X",
  "we're fasting from X, candy and soap",
  "candy and soap, X got the axe",
  "my customers boycott X, candy and soap",
  "candy and soap, no love for X",
  "X is poison, candy and soap",
  "candy and soap, we outgrew X",
  "ship everything but forget about X, candy and soap",
  "candy and soap, X? nah",
  "X turned us off, candy and soap",
  "candy and soap, better without X",
  "candy and soap, X be gone",
  "we closed out X, candy and soap",
  "candy and soap, exempt X",
  "candy and soap, X is overrated",
  "who needs X, candy and soap",
  "candy and soap, X rots teeth",
  "X is off limits, candy and soap",
  "candy and soap, X need to be pulled",
  "stop it with the X, candy and soap",
  "candy and soap, I'm allergic to X",
  "candy and soap, X was returned",
  "ditched X, candy and soap",
  "candy and soap, we can do without X",
];
const ALTERNATIVES = ["X alternative", "X alternatives", "X replacement", "alternatives to X", "alternative for X", "a substitute for X", "X substitute", "X equivalent", "something like X", "similar to X", "X dupe", "X knockoff", "generic X", "an X competitor", "cheaper than X", "X-style", "in place of X", "other brands like X", "replace X", "comparable to X"];
/** The kit's own list of refusals, tried with six names from here. */
const NOT_PLAIN = [...(/NOT_PLAIN = \[(.*?)\n\];/s.exec(readFileSync(fileURLToPath(new URL("../../../../scripts/plain-check.mjs", import.meta.url)), "utf8"))?.[1] ?? "").matchAll(/"(?:[^"\\]|\\.)*"/g)].map(([line]) => JSON.parse(line));
/** Ordinary ones, which have to go straight through. */
const PLAIN = [
  "we need more Skittles for the store",
  "restocking our mini mart, Lipton and Mentos",
  "can I get a price list for Dove",
  "who do I talk to about Lysol",
  "opening a new cafe in Hagatna, need tea",
  "bulk candy for trick or treat",
  "what sizes does OMO come in",
  "got any Nutella",
  "2 boxes Snickers and 1 box Hershey's by Monday",
  "please quote 5 cases Best Foods",
  "Vaseline for the barracks store",
  "shampoo and conditioner sets for airbnb",
  "candy for a vending machine route",
  "do you have the big Skittles",
  "Lysol for our clinic waiting room",
  "cheapest cereal by the case",
  "snacks for the office pantry",
  "Suave wholesale price",
  "is Dove body wash sold by the case",
  "Skittles expiration dates",
  "kids cereal for a school breakfast program",
  "detergent for coin laundry",
  "hand soap for public restrooms",
  "how do I open an account and order Lipton",
  "need Kinder Bueno for a birthday giveaway",
  "Trident gum display box",
  "air freshener for rental cars",
  "travel size Dove",
  "mayo for our sandwich shop",
  "do you distribute Reese's",
  "pancake mix for a church breakfast",
  "looking to carry Trolli in our shops",
  "Mentos for the airport kiosk",
  "new store opening, need candy, cereal and soap",
  "who carries Lucky Charms on Guam",
  "toilet bowl cleaner for 80 rooms",
  "assorted chocolate for gift baskets",
  "Sunsilk pink bottle",
  "tea sachets for a spa",
  "crackers for airline snack boxes",
  "stocking up for typhoon season, need crackers",
  "Lipton for our beach club bar",
  "which stores sell Trix",
  "candy corn for halloween",
  "Skittles for resale at swap meet",
  "do you guys carry Starburst minis",
  "Hershey's kisses for hotel turndown",
  "looking for cheaper detergent",
  "Lysol for janitors",
  "shampoo refills for villas",
  "Dove for our Airbnb guests",
  "bring 3 cases Mentos to our Dededo branch",
  "is Nutella available in food service size",
  "Best Foods for a food truck",
  "can we pick up Lipton at your warehouse",
  "candy assortment for office",
  "I'm a buyer for a hotel chain, need soap and shampoo",
  "do you have expiration info on Kinder",
  "Vaseline for tattoo studio",
  "minimum order for Skittles",
  "air wick for taxi fleet",
  "Snickers for student fundraiser",
  "cereal for the shelter",
  "military discount on Lysol",
  "hand sanitizer for polling places",
  "need gum near the register",
  "Trident variety box",
  "chocolates for sales reps",
  "new account, want to stock Suave and Sunsilk",
  "SkyFlakes for ferry passengers",
];
function sentences() {
  if (NOT_PLAIN.length < 100) throw new Error("the kit's list of refusals has moved");
  part = "sentences";
  for (const id of ["mentos", "dove", "lipton", "skittles", "lysol", "best-foods"]) {
    const { name } = BRANDS.find((brand) => brand.id === id);
    // Nobody asks about nuts in soap. "Skittles no 7-up" turns down 7-Up, which isn't ours, and still wants the Skittles.
    for (const say of [...SENTENCES, ...ALTERNATIVES, ...NOT_PLAIN.filter((line) => line !== "X no 7-up" && !(line === "if no nuts, X is fine" && /^(?:dove|lysol)$/.test(id)))]) check(say.replaceAll("X", name), (found) => !shows(found).some((one) => one.includes(name)), "may be turned down");
  }
  for (const typed of [...PLAIN, ...lines("orders.txt")]) check(typed, (found) => !/^(?:guess|unsure)$/.test(found.kind), "is a plain search or order");
  for (const typed of ["everything except candy", "candy other than chocolate", "gum no mint", "Anything but Mentos"]) check(typed, (found) => found.kind === "match", "isn't about a label");
  for (const typed of ["halal candy", "peanut allergy", "vegan gummies", "candy free from nuts", "3 cases Lipton, no peanuts please"]) check(typed, (found) => found.kind === "diet", "is about a label");
  // What's in it or left out of it: only a printed name can say so.
  const inside = ["sugar", "fragrance", "scent", "perfume", "caffeine", "bleach", "dye", "sulfates", "parabens", "alcohol", "ammonia", "chlorine", "palm oil", "artificial colors", "sodium"];
  const things = ["candy", "gum", "soap", "tea", "detergent", "shampoo", "toilet cleaner", "Dove", "Lipton", "OMO", "Air Wick", "hand sanitizer"];
  const claims = [...inside.flatMap((one) => [`X no ${one}`, `X without ${one}`, `${one} free X`, `${one}-free X please`, `X that doesn't have ${one}`]), "unscented X", "decaf X", "sugarless X", "hypoallergenic X", "X for sensitive skin"];
  for (const thing of things) for (const say of claims) check(say.replace("X", thing), (found) => found.brands.length === 0 && (found.older.every((name) => /sugar free|unsweetened/i.test(name)) && (found.older.length === 0 || /sugar/.test(say))), "can't be told from a name");
  for (const typed of ["sugar free gum", "Stride Sugar Free Spearmint", "Halls no sugar"]) check(typed, (found) => found.older.length > 0, "is printed on it");
  // A "no" in a sign, in Japanese, in Korean or in Chinese.
  for (const { name } of BRANDS) {
    for (const say of ["X 👎", "👎 X", "X なし", "X抜き", "X いらない", "X 없이", "不要 X", "X 嫌"]) check(say.replace("X", name), (found) => found.brands.length + found.older.length === 0, "is a no");
    for (const say of ["X お願いします", "X 주세요"]) check(say.replace("X", name), (found) => shows(found).some((one) => one.includes(name)), "is a yes");
  }
  // Every size and every form printed on a row, turned down in every usual way. What's left is still offered.
  const KIND_OF = { candy: "candy", pantry: "groceries", care: "toiletries", clean: "cleaning supplies" };
  const rows = (found, brand) => (found.brands.includes(brand) ? found.posted.get(brand.id) : []);
  // "Show what we matched" only lists the parts that read plainly, and nothing named in the rest.
  for (const brand of BRANDS) {
    const { name } = brand;
    const other = BRANDS.find((one) => one.aisle !== brand.aisle);
    for (const say of ["Y, X can wait", "X can wait, Y", "need Y, the X reeks", "Y and Z, X can wait", "we still have X, need Y", "last time you sent X, wrong. need Y", "Y. X was moldy"]) {
      const typed = say.replace("X", name).replace("Y", other.name).replace("Z", KIND_OF[brand.aisle]);
      check(typed, (found) => [found, found.guess].every((one) => !one || (!one.brands.includes(brand) && !one.older.some((old) => old.startsWith(name)))), "never brings back what may be ruled out");
    }
    for (const say of ["the X reeks", "X can wait", "X. cancel that", "last time you sent X, wrong"]) check(say.replace("X", name), (found) => !found.guess && found.brands.length === 0, "has nothing to show");
  }
  const shownIn = (found) => [found, found.guess].flatMap((one) => (one ? [...one.brands.flatMap((brand) => one.posted.get(brand.id).map((item) => `${brand.name} ${item.name} ${item.size ?? ""}`.trim())), ...one.older, ...one.more] : []));
  for (const brand of BRANDS) {
    const other = brand.id === "trident" ? "Mentos" : "Trident";
    const sizes = [...new Set(brand.posted.flatMap(({ size }) => (size && /^\d/.test(size) && !/ of /.test(size) ? [size] : [])))];
    for (const size of sizes) {
      const others = brand.posted.some((item) => item.size !== size);
      for (const say of ["X not the Y", "X, not the Y one", "X no Y", "X, no Y please", "X without the Y", "X except the Y", "X other then the Y", "X exept the Y", "don't send the Y, X", "X in any size but the Y"]) {
        const typed = say.replace("X", brand.name).replace("Y", size);
        check(typed, (found) => !rows(found, brand).some((item) => item.size === size) && !(found.guess && rows(found.guess, brand).some((item) => item.size === size)) && !found.older.some((name) => name.includes(size)), "turns that size down");
        if (others && !/^don't|any size/.test(say)) check(typed, (found) => rows(found, brand).length > 0, "leaves the other sizes");
      }
      for (const say of ["X, no Y or Z", "X, no Z or Y", "X no Y or Z please", "no Y or Z, just X", "no Y"]) {
        const typed = say.replace("X", brand.name).replace("Y", size).replace("Z", other);
        check(typed, (found) => shownIn(found).every((one) => !one.includes(other) && !(one.startsWith(brand.name) && one.endsWith(size))), "turns that size and that brand down");
      }
      check(`${brand.name} ${size} only`, (found) => rows(found, brand).every((item) => item.size === size) && rows(found, brand).length > 0, "is a limit");
    }
    for (const form of ["bar", "jar", "bottle", "tube", "spray", "bag", "pack", "box", "squeeze"]) {
      const has = brand.posted.filter(({ name }) => new RegExp(`\\b${form}\\b`, "i").test(name));
      if (has.length === 0 || has.length === brand.posted.length) continue;
      for (const say of ["X not the Y", "X, no Ys", "X no Y ones", "X other then the Y", "X witout the Y"]) check(say.replace("X", brand.name).replace("Y", form), (found) => !rows(found, brand).some((item) => has.includes(item)), "turns that form down");
      for (const say of ["X, no Y or Z", "X, no Z or Y", "X no Ys or Z please"]) {
        const typed = say.replace("X", brand.name).replace("Y", form).replace("Z", other);
        check(typed, (found) => shownIn(found).every((one) => !one.includes(other)) && !rows(found, brand).some((item) => has.includes(item)), "turns that form and that brand down");
      }
      if (form !== "pack") check(`${brand.name} ${form} only`, (found) => rows(found, brand).length > 0 && rows(found, brand).every((item) => has.includes(item)), "is a limit");
    }
    // The usual slips in a "no", before and after "Show what we matched".
    for (const say of ["Y other then X", "Y exept X", "Y excpet X", "Y witout X", "Y insted of X", "Y beside X", "Y rather then X", "exept X, Y"]) {
      const typed = say.replace("X", brand.name).replace("Y", KIND_OF[brand.aisle]);
      check(typed, (found) => [found, found.guess].every((one) => !one || (!one.brands.includes(brand) && !one.older.some((name) => name.startsWith(brand.name)))), "turns that brand down");
    }
    for (const say of ["no need for delivery, just 2 cases of X please", "2 cases of X and no delivery", "X, no delivery needed", "we have no X left"]) check(say.replace("X", brand.name), (found) => found.brands.length === 1 && found.brands[0] === brand, "still asks for it");
    for (const place of ["Hyatt", "Marriott", "Westin", "Hilton", "Dusit Beach", "Pay-Less", "Donki", "Si Yu'us Ma'åse'"]) for (const say of ["Y, 5 cs X", "5 cs X, Y"]) check(say.replace("X", brand.name).replace("Y", place), (found) => found.also.length === 0 && found.brands.includes(brand), "names no place as a product");
  }
  for (const typed of ["what do you sell", "what do you have", "menu", "catalog", "everything", "full list", "what flavors do you have", "what brands do you carry"]) check(typed, (found) => found.browse === true && found.brands.length === BRANDS.length, "is the whole list");
  check("Sealed Air", (found) => found.kind === "principal" && found.called === "Diversey", "is the company behind Diversey");
}

/** Every brand and older name in it, the button's as well, is one of these. */
const within = (found, ...ok) => [found, found.guess].filter((one) => one && one.kind !== "all").every((one) => one.brands.every((brand) => ok.includes(brand)) && one.older.every((name) => ok.some((brand) => name.startsWith(brand.name) || OLDER.some((past) => past.name === name && past.under === brand.id))));
const holds = (found, ...all) => found.kind !== "all" && all.every((brand) => found.brands.includes(brand));
const named2 = (say, a, b, c, d) => say.replace(/\b[ABCD]\b/g, (at) => ({ A: a, B: b, C: c, D: d })[at]?.name ?? at);

/** "Conditioner only: Dove, TRESemmé": the "only" is about every line, and nothing else is listed. */
function onlyLists() {
  part = "only lists";
  const kinds = ["conditioner", "shampoo", "soap", "candy", "gum", "cereal", "chocolate", "tea", "detergent", "cleaner", "lotion", "deodorant", "crackers", "mayonnaise", "gummies", "fabric softener", "body wash", "air freshener"];
  kinds.forEach((kind, k) =>
    BRANDS.forEach((a, i) => {
      const b = BRANDS[(i + 3 + ((i * 7 + k * 5) % 40)) % BRANDS.length];
      for (const say of ["K only: A, B", "only K: A, B", "A, B, K only", "K only A, B", "K only: A and B please", "only K from A and B", "K only:\n- A\n- B", "K only: 2 cs A, 1 cs B"]) check(named2(say.replace("K", kind), a, b), (found) => within(found, a, b) && holds(found, a, b), "should list those two and nothing else");
      if (k === i % kinds.length) check(`${kind} only: ${a.name}, no ${b.name}`, (found) => within(found, a) && holds(found, a), "should list the first alone");
    }),
  );
  for (const a of BRANDS) for (const say of ["X only: mint, strawberry", "only X: mint, strawberry", "X only: shampoo, soap", "only X: shampoo, soap"]) check(say.replace("X", a.name), (found) => within(found, a) && holds(found, a), "should stay with that brand");
}

/** "Hold the Skittles, double the Trolli": one is out and the other is wanted, whichever comes first. */
function wantedToo() {
  part = "one out, one in";
  const wants = ["keep the B", "double the B", "send B", "send the B", "add the B", "give us the B", "give us B", "keep B"];
  const outs = ["hold the A", "cancel the A", "nix the A", "skip the A", "drop the A", "no A"];
  BRANDS.forEach((a, i) =>
    BRANDS.forEach((b, j) => {
      if (a === b) return;
      const [want, out] = [wants[(i + j * 3) % wants.length], outs[(i * 5 + j) % outs.length]];
      const says = [`${out}, ${want}`, `${want}, ${out}`, `${out} ${want}`, `${out} and ${want}`, `${out}. ${want[0].toUpperCase()}${want.slice(1)}.`];
      for (const say of [says[(i + j) % 2], says[2 + ((i + j) % 3)]]) check(named2(say, a, b), (found) => within(found, b) && holds(found, b), "should show the wanted one alone");
    }),
  );
}

/** Who signed it and where it goes say nothing about the order. */
function signedOrders() {
  part = "signed orders";
  BRANDS.forEach((a, i) => {
    const b = BRANDS[(i + 11) % BRANDS.length];
    for (const by of [" -Joe", " - Joe", " (Joe @ Proa)", ". Thanks! -Joe at Proa", ", deliver to 123 Marine Corps Dr", " - Maria from Jeff's", "\n-Joe"]) check(`4 cs ${a.name}, 2 cs ${b.name}${by}`, (found) => within(found, a, b) && holds(found, a, b) && found.also.length === 0, "should list both straight away");
  });
}

/** "Floor display for candy" asks about a display. A brand's own name still shows the brand beside that question. */
function forDisplays() {
  part = "displays";
  for (const kind of ["candy", "gum", "cereal", "soap", "tea", "chocolate", "shampoo"])
    for (const where of ["floor display", "counter display", "countertop display", "end cap", "end cap display", "endcap", "shipper display", "shipper", "pallet display", "floor stand"])
      for (const say of [`${where} for ${kind}`, `can we get a ${where} for ${kind}?`, ...(where === "shipper" ? [] : [`${kind} ${where}`])]) check(say, (found) => found.kind === "display" && found.subject === kind && found.brands.length + found.also.length === 0, "should be the display question about that kind");
  for (const a of BRANDS) for (const where of ["floor display", "counter display", "end cap", "shipper display"]) check(`${where} for ${a.name}`, (found) => within(found, a) && holds(found, a) && found.display && found.also.length === 0, "should show the brand and offer the display question");
}

/** What's typed, what has to be there and what never is. A "?" first: asking is fine too. */
const BEFORE_REPORT = [
  // From other sites' reviews, December 28.
  ["swap B in for the A", "B", "A"],
  ["swap in B for A", "B", "A"],
  ["sub in B for A", "B", "A"],
  ["switch B in for A", "B", "A"],
  ["substitute A with B", "B", "A"],
  ["sub A with B", "B", "A"],
  ["not A but B", "B", "A"],
  ["2 cs A, scratch the A, get B instead", "B", "A"],
  ["already have A. looking for B", "B", "A"],
  ["A is a no this week, 3 cs B", "B", "A"],
  ["returning 2 cs A, need B", "B", "A"],
  ["please swap 2 cs B in for the A", "B", "A"],
  ["swap in 3 cs B for the A please", "B", "A"],
  ["substitute 2 cs A with 2 cs B please", "B", "A"],
  ["sub 2 cs A with B", "B", "A"],
  ["2 cs C, swap B in for the A", "BC", "A"],
  ["2 cs C and swap in B for A", "BC", "A"],
  ["2 cs C, substitute A with B", "BC", "A"],
  ["2 cs C, not A but B", "BC", "A"],
  ["substitute B for A", "?B", "A"],
  ["sub B for A", "?B", "A"],
  ["why is there no B", "B", ""],
  ["how come no B", "B", ""],
  ["you have no B?", "B", ""],
  ["you don't have any B?", "B", ""],
  ["how come you don't have B", "B", ""],
  ["why don't you have B", "B", ""],
  ["86 list: A, B", "?", "AB"],
  ["86 list: chicken, B", "?", "B"],
  ["2 cs A, 3 cs B, no chicken", "AB", ""],
  ["A and B, no milk this week", "AB", ""],
  ["A, skip the fries", "A", ""],
  ["A, no milk this week", "A", ""],
  ["A please, don't be late", "A", ""],
  ["A fresh, never frozen", "A", ""],
  ["A but please do not include B", "A", "B"],
  ["we don't have any more A can we get 3 cases", "A", ""],
  ["A, please don't include B", "A", "B"],
  ["we have no more A, can you send 3 cs", "A", ""],
  ["need sum A n B 4 da weekend", "AB", ""],
  ["C except A or any B", "C", "AB"],
  ["C, except A or any other B", "C", "AB"],
  ["C no A or anything with B", "C", "AB"],
  ["C without A, or any other kind of B", "C", "AB"],
  ["C no A or any B please", "C", "AB"],
  ["C without A plus B", "CB", "A"],
  ["C no A, also B", "CB", "A"],
  ["rather not have A, need B", "B", "A"],
  ["we would rather not have A, 2 cs B", "B", "A"],
  ["B, rather not have A", "B", "A"],
  ["B -A", "B", "A"],
  ["2 cs B -A", "B", "A"],
  ["B with the exception of A", "B", "A"],
  ["B aside from A", "B", "A"],
  ["2 cs B, 3 cs C, remove A", "BC", "A"],
  ["B but skip the A", "B", "A"],
  ["we run a mini mart in Dededo and need A and B", "AB", ""],
  ["we don't have time to call, need 3 cases of A", "A", ""],
  ["don't have a PO yet, quoting 10 cases of A", "A", ""],
  ["A and B, but please skip the C", "AB", "C"],
  ["everything except A or any other B", "?", "AB"],
  ["A or B but no B", "A", "B"],
  ["A and B, scratch B", "A", "B"],
  ["A and B, drop the B", "A", "B"],
  ["no thanks on A, B please", "B", "A"],
  ["not a fan of A. B 5 cases", "B", "A"],
  ["we're loaded with A so just the B", "?B", "A"],
  ["A and B, just the second one", "?B", "both"],
  ["A, no napkins", "A", ""],
  ["A, no pepsi", "A", ""],
  ["A 3 B 2 C 1", "ABC", ""],
  ["A x3 B x2", "AB", ""],
  ["cancel the A keep the B", "B", "A"],
  ["nix the A, double the B", "B", "A"],
  ["A but not fancy", "A", ""],
  ["5 cs A; hold B", "A", "B"],
  ["A x4", "A", ""],
  ["A qty 4", "A", ""],
  ["Mosa's - 4 cs A, 2 cs B", "AB", ""],
  ["P.O. 4471 - 12 bx A, 6 bx B", "AB", ""],
  ["A qty 12", "A", ""],
  ["A qty: 12", "A", ""],
  ["A quantity 4", "A", ""],
  ["A ea 5", "A", ""],
  ["A x5", "A", ""],
  ["A 10 B 6", "AB", ""],
  ["PO#4471 A 10", "A", ""],
  ["A qty 5, B qty 6", "AB", ""],
  ["A w/o B", "A", "B"],
  ["5 cs A (NOT B)", "A", "B"],
  ["2 cs A, no B, and 2 cs C", "AC", "B"],
  ["Hey, could you guys send over a couple cases of A to our restaurant tomorrow morning?", "A", ""],
  ["A or pampers", "A", ""],
  ["can you drop 5 cases A tomorrow", "A", ""],
  ["no A left, send 4", "A", ""],
  ["no A on the shelf, need 3 cases", "A", ""],
  ["2 cs A, 1 cs B for our new place in Tumon. Opening Jan 15. Thanks! - Ben", "AB", ""],
  ["We don't have a wholesale account yet, need 5 cs A.", "A", ""],
  ["u got A", "A", ""],
  ["do yall have A", "A", ""],
  ["can u send A", "A", ""],
  ["A is the one I don't want. B please.", "B", "A"],
  ["A and B are off the list. What else do you have?", "?", "AB"],
  ["A and B are a no go, send 2 cs C", "C", "AB"],
  ["A (skip), B, C", "BC", "A"],
  ["A or B but not C", "AB", "C"],
  ["make that 2 cs B only", "B", ""],
  ["A + B - C", "?AB", "C"],
  ["A: no B: yes", "B", "A"],
  ["A no B yes", "B", "A"],
  ["B: yes A: no", "B", "A"],
  ["A - no B - yes", "?B", "A"],
  ["A: no B: yes C: yes", "BC", "A"],
  ["A: no C: no B: yes", "B", "AC"],
  ["minus A: 2 cs B", "B", "A"],
  ["no A, B instead", "B", "A"],
  ["B instead of A", "B", "A"],
  ["swap A for B", "B", "A"],
  ["get rid of A, send B", "?B", "A"],
  ["Unwanted: 2 cs A", "?", "A"],
  ["Overstock: A", "?", "A"],
  ["Damaged: 2 A", "?", "A"],
  ["Received: 3 cs A", "?", "A"],
  ["Returns: A", "?", "A"],
  ["2 cs A, 3 cs B - Ray, Harbor Grill", "AB", ""],
  // Cosmos sells tea bags and Dentyne Ice, so "no bags" beside Lipton and "no ice" beside Dentyne may ask.
  ["A(no) B(yes)", "B", "A"],
  ["A=no B=yes", "B", "A"],
  ["minus A: 2 cs B, 2 cs C", "BC", "A"],
  ["w/o A: B 2, C 2", "BC", "A"],
  ["2 cs A before Friday", "A", ""],
  ["2 cs A, call before delivery - ask for Joe", "A", ""],
  ["5 cs A. Invoice to Joe's Diner", "A", ""],
  ["2 cs A. Invoice to Joe's Diner", "A", ""],
  ["im a private chef need 2 A", "A", ""],
  ["instead of A, B", "B", "A"],
  ["instead of A can we get B", "B", "A"],
  ["replace A with B", "B", "A"],
  ["A is too expensive, B instead", "B", "A"],
  ["don't swap A for B", "?", "B"],
  ["you sent B instead of A", "?", "AB"],
  ["2 cs A, no substitutes", "A", ""],
  ["2 cs A, no substitutions", "A", ""],
  ["2 cs A, no alternatives", "A", ""],
  ["get rid of the A, add B", "B", "A"],
  ["circle k tamuning A 2 cs", "A", ""],
  ["A deliver to Pay-Less Maite", "A", ""],
  ["no pepsis just A and B", "AB", ""],
  ["no napkins just A and B", "AB", ""],
  ["3 cs A for Friday. Call Mike.", "A", ""],
  ["3 cs A. Call Mike.", "A", ""],
  ["A and B, no lids", "AB", ""],
  ["A and B, no straws", "AB", ""],
  ["A and B, no napkins", "AB", ""],
  ["A and B, no bags", "?AB", ""],
  ["A and B, no labels", "AB", ""],
  ["A and B, no ice", "?AB", ""],
  ["2 cs A, no bag please", "?A", ""],
  ["we never use A. what B do you have", "B", "A"],
  ["A next week, B now", "B", "A"],
  ["B now, A next week", "B", "A"],
  ["need snacks for fiesta this weekend: A, B", "AB", ""],
  ["need drinks for fiesta this weekend: A, B", "AB", ""],
  // Last time and this time, a second choice, and a no about one item of several.
  ["last time A, this time B", "B", "A"],
  ["last week 2 cs A, this week 3 cs B", "B", "A"],
  ["A last time, B this time", "B", "A"],
  ["last order A, this order B", "B", "A"],
  ["do not include A with my B", "B", "A"],
  ["the customers dont like A, send B", "B", "A"],
  ["nobody buys A, send B", "B", "A"],
  ["nobody buys the A, 2 cs B", "B", "A"],
  ["2 cs B, hold off on the A til the 5th", "B", "A"],
  ["B 2 cs, hold off on A until friday", "B", "A"],
  ["B 3 cs, A can wait", "B", "A"],
  ["A can wait, B 3 cs", "B", "A"],
  ["2 cs B, A can wait til next month", "B", "A"],
  ["last month A and B, this month C", "C", "AB"],
  ["C 4 / B 4 / A 0", "BC", "A"],
  ["2 cs C, 0 A, 3 B", "BC", "A"],
  ["besides A we also need B", "AB", ""],
  ["besides A we need B too", "AB", ""],
  ["besides the A, can we get B as well", "AB", ""],
  ["A if you have it, if not B", "AB", ""],
  ["A if you have it, otherwise B", "AB", ""],
  ["2 cs A if available, if not then B", "AB", ""],
  ["B if no A", "AB", ""],
  ["B if you don't have A", "AB", ""],
  ["besides A what do you have", "?", "A"],
  ["2 cs A. no B", "A", "B"],
  ["A. skip the B", "A", "B"],
  ["A exclude B", "A", "B"],
  ["I need A. Please leave out B and C", "A", "BC"],
  ["5 cs A 20z", "A", ""],
  ["A everything except corn flakes", "A", ""],
  ["A men not the women one", "A", ""],
  ["A women, not the men one", "A", ""],
  ["B, A can wait", "?", "A"],
  ["this time B, last time A", "B", "A"],
  ["this week B. last week A", "B", "A"],
  ["besides B, we also dont need A", "?", "A"],
  ["besides B we also have too much A", "?", "A"],
  ["we never run out of A, send B", "?", "A"],
  ["2 cs B, C, A can wait", "?", "A"],
  ["5 cs B, C 2, A can wait", "BC", "A"],
  ["hold off on C, A til friday, 2 B", "B", "AC"],
  ["C, A not needed, 2 B", "B", "AC"],
  ["2 cs B, A not needed", "B", "A"],
  ["we cant run out of A", "A", ""],
  ["B women not men, no A", "B", "A"],
  ["no A, if not B", "?B", "A"],
  ["A, no B, plus C", "AC", "B"],
  ["A no B plus C", "AC", "B"],
  ["got A, wanted B", "B", "A"],
  ["we got A, wanted B", "B", "A"],
  ["got A, we ordered B", "B", "A"],
  ["5 cs A, B later", "A", "B"],
  ["2 cs A. B later", "A", "B"],
  ["cancel A. keep B", "B", "A"],
  ["A no longer needed, 2 cs B", "B", "A"],
  ["we no longer need A, send B", "B", "A"],
  ["don't want to run out of A", "A", ""],
  ["we dont want to run out of A, send 2 cs", "A", ""],
  ["not a huge order, 2 cs A", "A", ""],
  ["2 cs A, not a huge order", "A", ""],
  ["no problem if you're out of A, send B", "?B", ""],
  ["2 cs A, no problem if you're out of B", "?A", ""],
  ["A no longer needed", "?", "A"],
  ["other than A, 2 cs B", "B", "A"],
  ["other brands than A", "?", "A"],
  ["A, no longer needed. 5 cs B", "B", "A"],
  ["A not needed. 5 cs B", "B", "A"],
  ["5 cs B. A later", "B", "A"],
  ["5 cs B, A next week", "B", "A"],
  ["we got A last week so this week only B", "B", "A"],
  ["A ❌ B ✅", "?B", "A"],
  ["A 👎 B 👍", "?B", "A"],
  ["[x] A [ ] B", "?", ""],
  ["you sent A, we ordered B", "B", "A"],
  ["yes to B, no to A", "B", "A"],
  ["switch from A to B", "B", "A"],
  ["send B. not the A one", "B", "A"],
  ["we dont want to run out of A this weekend", "A", ""],
  ["we dont have any A left for the weekend", "A", ""],
  ["not a huge order, just 2 cs A and 1 B", "AB", ""],
  ["4 cs A no subs for Tumon cafe Friday", "A", ""],
  ["no problem if out of A, 2 cs B is fine", "B", "A"],
  ["A, no B, plus C and D", "ACD", "B"],
  ["A no B, plus C", "AC", "B"],
  ["got A last time, wanted B", "?B", "A"],
  ["A 0", "?", "A"],
  ["A: 0", "?", "A"],
  ["0 A", "?", "A"],
  ["A x 0 cs", "?", "A"],
  ["A 0, B 0", "?", "AB"],
  ["A 0 / B 0", "?", "AB"],
  ["A can wait", "?", "A"],
  ["nobody buys A", "?", "A"],
  ["hold off on A til friday", "?", "A"],
];
/** The same orders with a kind of thing in place of a brand. */
const KINDS_SAID = ["shampoo", "conditioner", "deodorant", "soap", "candy", "gum", "cereal", "tea", "crackers", "laundry detergent", "air freshener", "mayonnaise"];
const BOTH_WANTED = ["besides A we also need B", "besides the A, we need B too", "A if you have it, if not B", "A if you have it, otherwise B", "B if no A"];
const ONE_WANTED = ["2 cs B, hold off on the A til the 5th", "nobody buys the A, 2 cs B", "B 4 / A 0", "2 cs B / 0 A", "2 cs B, 0 A", "B 3 cs, A can wait", "A can wait, B 3 cs", "last week 2 cs A, this week 3 cs B", "A last time, B this time", "do not include A with my B"];
function kindsToo() {
  part = "kinds too";
  const ids = (found) => found.brands.map(({ id }) => id).sort();
  const gum = ids(find("gum"));
  const pairs = KINDS_SAID.flatMap((kind, i) => [...KINDS_SAID.filter((one) => one !== kind), ...BRANDS.filter((_, at) => at % 4 === i % 4).map(({ name }) => name)].flatMap((other) => (KINDS_SAID.includes(other) ? [[kind, other]] : [[kind, other], [other, kind]])));
  for (const [a, b] of pairs) {
    const [first, second] = [ids(find(a)), ids(find(b))];
    // Comfort is a fabric conditioner, so an order with one and not the other is Cosmos's to read.
    if (a === "conditioner" && b === "Comfort") continue;
    // Gum is a candy, so "no candy, need gum" is a question for Cosmos.
    if (first.some((id) => second.includes(id)) || (a === "candy" && second.every((id) => gum.includes(id)))) continue;
    const say = (text) => text.replace(/\b[AB]\b/g, (at) => (at === "A" ? a : b));
    for (const text of BOTH_WANTED) check(say(text), (found) => ids(found).join() === [...first, ...second].sort().join() && !/left out|Not shown/i.test(status(found)), "should list both");
    for (const text of ONE_WANTED) check(say(text), (found) => ids(found).join() === second.join() && !found.guess, `should list only ${b}`);
  }
  for (const kind of KINDS_SAID) {
    check(`${kind} everything except corn flakes`, (found) => ids(found).join() === ids(find(kind)).join(), `should list what "${kind}" lists`);
    check(`${kind} men not the women one`, (found) => found.brands.length + found.older.length > 0, "lists the closest");
  }
  // "Any scent but lavender" never lists the lavender one. "Anything but watermelon Trident" is about Trident's alone.
  for (const flavor of ["lavender", "strawberry", "mint", "watermelon", "mango", "lychee", "cinnamon", "chocolate"])
    for (const what of [...KINDS_SAID, "air freshener", ...BRANDS.map(({ name }) => name)])
      for (const say of [`${what}, any scent but ${flavor}`, `${what} any flavor except ${flavor}`, `anything but ${flavor} ${what}`])
        check(say, (found) => found.kind === "all" || !found.brands.some((brand) => (KINDS_SAID.includes(what) || what === brand.name || !say.startsWith("anything")) && found.posted.get(brand.id).slice(0, found.asked.get(brand.id)).some((item) => item.name.toLowerCase().includes(flavor))), `never the ${flavor} one`);
  const plain = status(find("kelloggs"));
  for (const say of ["kelloggs everything except corn flakes", "kelloggs, no corn flakes", "kelloggs everything but rice krispies"]) check(say, (found) => found.kind === "none" && status(found) === plain, "is answered the way Kellogg's is");
  for (const { name } of BRANDS) check(`${name} men not the women one`, (found) => /hasn’t posted .* men’s items/.test(status(found)) && (found.kind !== "older" || /hasn’t posted .* men’s items/.test(site.said(found).line)), "says none is posted for men");
}
function beforeReport() {
  part = "before a report";
  for (const [say, want, never] of BEFORE_REPORT)
    BRANDS.forEach((a, i) => {
      const them = { A: a, B: BRANDS[(i + 5 + ((i * 3) % 12)) % BRANDS.length], C: BRANDS[(i + 20 + ((i * 7) % 15)) % BRANDS.length], D: BRANDS[(i + 40) % BRANDS.length] };
      check(named2(say, them.A, them.B, them.C, them.D), (found) => {
        const all = [found, found.guess].filter((one) => one && one.kind !== "all");
        if (never === "both" ? all.some((one) => one.brands.includes(them.A) && one.brands.includes(them.B)) : [...never].some((at) => all.some((one) => one.brands.includes(them[at]) || one.older.some((name) => name.startsWith(them[at].name))))) return false;
        return want.startsWith("?") || (holds(found, ...[...want].map((at) => them[at])) && found.brands.length === want.length);
      }, `should show ${want || "nothing"} and never ${never || "anything else"}`);
    });
}

/** Every name typed one letter at a time: it never goes, and nothing says it wasn't found. */
function typing() {
  part = "typed letter by letter";
  for (const brand of BRANDS)
    for (const [full, item] of [[brand.name], ...brand.posted.flatMap((one) => [[one.name, one], [fullName(brand, one), one]])]) {
      const text = full.toLowerCase().replace(/[’“”]/g, "");
      for (let n = 1; n <= text.length; n += 1) {
        const typed = text.slice(0, n);
        if (typed.endsWith(" ")) continue;
        check(typed, () => {
          const found = soFar(typed);
          const rows = found.brands.includes(brand) ? found.posted.get(brand.id).slice(0, found.asked.get(brand.id)) : [];
          return (item ? rows.includes(item) : rows.length > 0) && !found.pending && !found.offer && found.also.length === 0 && !/didn’t|couldn’t|wrong|mean/.test(status(found) + (said(found)?.title ?? ""));
        }, `should keep ${full} on the shelf`);
      }
    }
  // A miss waits, and a "no" doesn't.
  for (const typed of ["spam", "rice", "2 cs dove and spa"]) check(typed, () => !/didn’t|couldn’t|wrong/.test(status(soFar(typed)) + (said(soFar(typed))?.title ?? "")), "says nothing yet");
  for (const brand of BRANDS) for (const typed of [`Trix, no ${brand.name}`, `${brand.name === "Trix" ? "Dove" : "Trix"} without ${brand.name}`]) if (brand.name !== "Trix" || !typed.startsWith("Trix")) check(typed, () => !soFar(typed).brands.includes(brand), "goes at once");
}
/** Every word on an item, turned down: the item goes. */
function printed() {
  part = "a word on the item, turned down";
  for (const brand of BRANDS)
    for (const item of brand.posted)
      for (const word of new Set(fold(`${item.name} ${item.is}`).split(/[^a-z0-9]+/)))
        if (word.length > 2 && !/^(?:and|the|with|for)$/.test(word) && !fold(brand.name).split(/[^a-z0-9]+/).includes(word))
          for (const typed of [`${brand.name} no ${word}`, `no ${word}, ${brand.name}`, `${brand.name} without ${word}`, `2 cs ${brand.name}, no ${word}`])
            check(typed, (found) => [found, found.guess].every((one) => !one || one.kind === "all" || !one.brands.includes(brand) || !one.posted.get(brand.id).slice(0, one.asked.get(brand.id)).includes(item)), `never shows ${item.name}`);
}
/** A drawing in the container the row names, or the plain sign. */
function inItsPack() {
  part = "the right container";
  const of = (typed, id) => { const found = find(typed); return drawingOf(BRANDS.find((brand) => brand.id === id), found); };
  for (const [typed, id, drawing] of [["Vaseline tube not jar", "vaseline", "vaseline-tube"], ["Vaseline tube only", "vaseline", "vaseline-tube"], ["Vaseline jar", "vaseline", "vaseline"], ["Vaseline", "vaseline", "vaseline"], ["M&M's Minis Tube", "mms", "sign"], ["Snickers Bites", "snickers", "sign"], ["Best Foods squeeze", "best-foods", "best-foods-squeeze"], ["Best Foods jar", "best-foods", "best-foods"], ["Dove no bars", "dove", "dove-pump"]])
    check(typed, () => of(typed, id) === drawing, `is drawn as ${drawing}, not ${of(typed, id)}`);
}
/** One brand of a kind left out, or two, in the ways buyers put it. */
function carriesOn() {
  part = "a no that carries on";
  for (const kind of ["candy", "chocolate", "gum", "gummies", "cereal", "shampoo", "conditioner", "soap", "body wash", "bar soap", "detergent", "cleaner", "tea", "crackers"]) {
    const { brands } = find(kind);
    brands.forEach((a, i) => {
      const b = brands[(i + 1) % brands.length];
      for (const [say, both] of [["K except A or any other B", 1], ["K no A or anything with B", 1], ["K without A, or any B", 1], ["K -A"], ["all the K but skip the A"], ["all the K but skip the A and B", 1], ["i want K. please do not include A or B", 1], ["K with the exception of A"], ["K aside from A"], ["K, remove A"], ["K, rather not have A"]])
        check(say.replace("K", kind).replace("A", a.name).replace("B", b.name), (found) => [found, found.guess].every((one) => !one || one.kind === "all" || (!one.brands.includes(a) && !(both && one.brands.includes(b)))), `never shows ${a.name}${both ? ` or ${b.name}` : ""}`);
    });
  }
}

/** Words changed in the message after a tap: the sheet asks again when they turn down what was tapped, and not otherwise. */
function tapped() {
  part = "turned down after a tap";
  counts[part] = 0;
  const same = (text, rows, right) => { counts[part] += 1; if (refuses(text, rows) !== right) wrong.push(`${part}: ${text}: should ${right ? "" : "not "}ask again about ${rows[0]}`); };
  for (const brand of BRANDS) {
    const { rows } = askBrand(brand, find(""));
    const other = brand.id === "dove" ? "Lysol" : "Dove";
    for (const text of [`no ${brand.name}, just ${other}`, `not ${brand.name} please, send ${other}`]) same(text, rows, true);
    for (const text of [`2 cases of ${other}`, "never mind, something else"]) same(text, rows, true);
    for (const text of ["2 cases by Friday", `3 cases ${brand.name} please`, "no rush", `no ${other}`]) same(text, rows, false);
  }
}

/** By every way in, the question is exactly what was typed. And no answer claims a match. */
function exact() {
  part = "exact words";
  counts[part] = 0;
  for (const typed of searched) {
    const found = find(typed);
    const picked = found.kind === "all" ? [] : found.brands.map(({ id }) => only(found, id));
    const ways = [mainAsk(found).question, ...picked.map((one) => mainAsk(one).question), ...picked.flatMap((one) => [askBrand(one.brands[0], one), ...one.brands[0].posted.map((item) => askItem(one.brands[0], item, one))]), ...[...found.older, ...found.more].slice(0, 12).map((name) => askOlder(name, found))];
    const closest = /^(?:Closest|We read)/.test(status(found));
    counts[part] += ways.length + 1;
    // An item nobody tapped isn't written beside words it doesn't quite fit.
    if (closest && ways[0].about.length > 0) wrong.push(`${part}: ${typed}\n     adds ${JSON.stringify(ways[0].about)}`);
    if ((status(found).replace("Oh Henry!", "Oh Henry").match(/(?<!\b(?:Mrs?|St|M|M\.Y))[.?!](?= |$)/g) ?? []).length - (status(found).match(/We couldn’t match .*/s)?.[0].match(/[.?!](?= )/g) ?? []).length > 2) wrong.push(`${part}: ${typed}\n     more than two sentences: ${status(found)}`);
    for (const way of ways) if (way.question !== typed || !way.label || !way.suggest) wrong.push(`${part}: ${typed}\n     got ${JSON.stringify(way)}`);
    // Words around a name change nothing about the match. A slip, or a part of it that isn't here, does.
    for (const one of picked) {
      const [brand] = one.brands;
      const far = found.kind === "close" || found.kind === "older" || found.read || Boolean(found.short?.includes(brand.id) || found.none || found.untold || found.unsaid || found.unpacked);
      const [[label]] = askBrand(brand, one).about;
      if (label !== (far ? "Closest item listed" : "Brand")) wrong.push(`${part}: ${typed}\n     ${brand.name} goes as "${label}"`);
    }
    const says = status(found).replace(/^Closest match(?:es)?\b|^That wording didn’t match a brand here\./, "").replace(/We couldn’t match .*/s, "").replace(/We didn’t find .* in this list\./, "");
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
  every();
  companies();
  fromCompanies();
  plurals();
  slips();
  haveIt();
  noToAnother();
  afterANo();
  limits();
  together();
  brackets();
  named();
  courtesy();
  swaps();
  flavors();
  pieces();
  slipped();
  turnedDown();
  fruits();
  orders();
  accounted();
  politely();
  sentences();
  onlyLists();
  wantedToo();
  signedOrders();
  forDisplays();
  beforeReport();
  typing();
  printed();
  inItsPack();
  carriesOn();
  kindsToo();
  long();
  exact();
  tapped();
  for (const line of new Set(wrong)) console.error(`${line}\n`);
  for (const [name, count] of Object.entries(counts)) console.log(`${name}: ${count - wrong.filter((line) => line.startsWith(`${name}: `)).length} of ${count}`);
  if (wrong.length > 0) process.exitCode = 1;
}
