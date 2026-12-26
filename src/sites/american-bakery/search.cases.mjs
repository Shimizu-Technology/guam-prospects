/**
 * Checks the search on /american-bakery/bread. Run it with `npm run test:american-bakery`.
 *
 * 1. `search.cases.txt` holds the expected answer for each written search, one block each:
 *      » what is typed
 *      line the page says, and a second line when the bakery publishes an answer
 *      = breads           (every word describes them, in order)
 *      ~ breads           (the closest, in order)
 * 2. Every bread's own name finds it first.
 * 3. A diet word never shows a bread.
 * 4. A date is never a size or a count.
 * 5. The message is exactly what was typed, for every search here and every bread joined with other words.
 * 6. None of the thousand commonest English words is taken for a bread.
 * 7. Kinds: wheat never shows white, or the other way around.
 * 8. The size typed comes first, and an amount is never a size.
 * 9. "3 cases of" and "every Friday" leave a bread they named an exact one.
 * 10. A bread they ruled out is never shown, however they said it.
 *     "Seeds", "24 oz" and "wheat bread" can be ruled out too, and a "no" nobody listed shows no bread at all.
 * 11. No character or word stops the search.
 * 12. In a long order, every bread is shown and everything else is named.
 * 13. What the bakery doesn't publish gets one plain line, never something that sounds like an answer.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const bundle = await build({
  stdin: { contents: `export { find } from "./search"; export { askAbout, askSearch } from "./ask"; export { BREADS } from "./data";`, resolveDir: here, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const { find, askSearch, askAbout, BREADS } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);

const names = (list) => list.map((b) => b.name).join(" | ");
const describe = (typed) => {
  const f = find(typed);
  return [
    `» ${typed}`,
    f.line,
    f.note !== f.line && f.note,
    f.rest,
    f.breads.length && `= ${names(f.breads)}`,
    f.near.length && `~ ${names(f.near)}`,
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

/* 2. Every bread, by its name and as its row prints it, comes first. */
const isFirst = (f, b) => {
  const got = (f.breads[0] ?? f.near[0])?.name;
  // "Pullman" and "Texas Toast" are each two loaves. The regular one is listed first.
  return got === b.name || got?.replace(/, Regular$/, "") === b.name;
};
for (const b of BREADS) {
  for (const typed of [b.name, b.name.toLowerCase().replace(/,/g, ""), `${b.name} ${b.pack}`, `Do you have ${b.name.toLowerCase()}?`]) {
    const f = find(typed);
    const there = typed === `${b.name} ${b.pack}` ? [...f.breads, ...f.near].includes(b) : f.breads.includes(b) && isFirst(f, b);
    check(typed, there, `“${b.name}” should come first:`);
  }
}

/* 3. A diet word never shows a bread. */
const DIET = ["halal", "kosher", "vegan", "vegetarian", "gluten free", "gluten-free", "glutenfree", "dairy free", "egg free", "nut free", "sesame free", "sugar free", "no egg", "without milk", "no salt added"];
for (const need of DIET) {
  for (const typed of [need, `${need} bread`, `${need} sandwich bread`, `${need} hamburger buns`, `${need} pan de sal`, `pullman ${need}`, `do you have ${need} rolls?`]) {
    typedAll.push(typed);
    const f = find(typed);
    check(typed, !f.breads.length && !f.near.length && f.line === "We can’t tell from here. Ask us." && askSearch(typed).question === typed, "No bread shown, and the message is what they typed:");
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
      check(typed, list(find(typed)) === list(find(b)), `A date changed the breads. Without it: ${list(find(b))}\nWith it:`);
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

/* 9. An amount and a day are understood. */
const ORDERS = ["3 cases of @", "@ 200 pcs every friday", "20 packs @ for Tuesday and Thursday mornings", "need 2 dozen @ by Dec 28, 4pm", "@ x 40", "a case of @ tomorrow", "50 pcs @ weekly", "can I get 6 boxes of @ on Saturday morning?", "Send me 12 packs of @ every monday please"];
for (const b of BREADS) {
  const n = b.name.toLowerCase();
  for (const order of ORDERS) {
    const typed = order.replace("@", () => n);
    typedAll.push(typed);
    check(typed, names(find(typed).breads) === names(find(n).breads), `As many as for “${n}” alone (${names(find(n).breads)}):`);
  }
}

/* 10. Ruled out. */
const RULED_OUT = ["no @", "do not send @", "don't send @", "don’t want any @", "never @", "omit @", "omit the @", "avoid @", "leave out @", "leave out the @", "leave the @ out", "keep the @ out", "keep @ out", "nothing with @", "without @", "skip the @", "hold the @", "exclude @", "minus @", "please no @", "@-free", "anything but @", "hello, no @ please",
  "86 the @", "cancel the @", "cancel @", "remove @", "remove the @", "drop the @", "scratch the @", "take off the @", "stop sending @", "no longer need @", "we no longer want the @", "not interested in @", "0 @", "zero @", "other than @", "apart from @", "aside from the @", "rather than @", "lose the @", "get rid of the @", "we can't serve @", "can't use @", "won't eat @", "we don't like @", "nobody eats @", "huwag @", "huwag po ang @", "ayaw ko ng @", "walang @", "-@", "w/o @", "w/out @", "n0 @", "no more @", "none of the @", "neither @", "quit sending @", "pass on the @", "ditch the @", "not @", "definitely not @", "the @ is a no", "@ not needed", "@ is off the list", "@ are out", "no @ for me", "no @ for us", "hate @", "no need for @", "delete @ from the order"];
for (const [i, b] of BREADS.entries()) {
  const n = b.name.toLowerCase().replace(/, 4-pack$/, "");
  const other = BREADS[(i * 11 + 20) % BREADS.length];
  const apart = !b.name.split(/[ ,]+/).some((w) => other.name.includes(w));
  for (const no of RULED_OUT) {
    // One word, or "pan de sal", can carry "-free".
    if (no === "@-free" && / /.test(n) && !/^pan de sal$/.test(n)) continue;
    const shown = (typed) => {
      typedAll.push(typed);
      const f = find(typed);
      return [f, [...f.breads, ...f.near]];
    };
    const said = no.replace("@", () => n);
    const [, left] = shown(said);
    check(said, !left.some((x) => x.name.replace(/, 4-pack$/, "").toLowerCase() === n), `Ruled out ${b.name}:`);
    if (!apart) continue;
    for (const typed of [`${said}, just ${other.name.toLowerCase()}`, `${other.name.toLowerCase()}, ${said}`, `10 ${other.name.toLowerCase()} but ${said}`]) {
      const [f, both] = shown(typed);
      check(typed, !both.some((x) => x.name.replace(/, 4-pack$/, "").toLowerCase() === n), `Ruled out ${b.name}:`);
      if (f.line !== "We can’t tell from here. Ask us.") check(typed, both.includes(other), `Still wants ${other.name}:`);
    }
  }
}

/* 10b. The same for a kind, a size and what's on it, with "for me", a second bread after "or", and inside an order. */
const SAID_NO = [
  "let's not do @","steer clear of @","@ can go","leave @ for another time","strike the @","we've had enough @","please withhold the @","forget the @","@ don't sell here","no use for @","swear off @","pull the @","keep the @ to yourself","I'd rather die than eat @","@ gives us trouble, skip","anything save for @","all except for @","we're allergic to waste so no @","kill the @","@ isn't wanted","can live without @","shouldn't include @","less @","@? no thanks","negative on the @","void the @","halt @","won't be needing @","had it with @","don't bother with @",
  "we're good on @","all set on @","enough of the @ already","take the @ off my order","the @ didn't sell, leave it","please lose the @","@ is a hard no","@ - no","no way on the @","under no circumstances @","we've moved on from @","the kids refuse @","I'm over @","cut the @","cut out @","knock off the @","@ gets the boot","axe the @","spare me the @","@ should come off","anything except for @","what else besides @","everything minus @","@ excluded","@ not included","sold my last @, don't restock","never again @","@ nyet","nix on @","we do not carry @ anymore","@ is unnecessary","stay off @","@, forget it","can you leave off @","leave @ off","@ must not be in the box","not a single @","not one @","@? nah","ix-nay on the @",
  "leave @ for the other guys","swap out the @","can we ditch @","no need of @","we stopped using @","@ got sent back last time","our chef won't touch @","the @ has to go","keep it @ free","please take away the @","I would skip @","not keen on @","@ isn't selling","let's drop @","minus any @","no to the @","never mind the @","we're cutting @","@ aren't for us","cross off the @","hold back the @","do not include any @ whatsoever","anything besides @","we can do without @","we don't stock @ anymore","don't put @ in","forgo the @","wala nang @","scrap that @","@ not this time",
];
const called = (test) => BREADS.filter(test).map((b) => b.name);
const COVERS = {
  brioche: ["Brioche Buns"],
  "taro rolls": ["Taro Rolls"],
  "pan de leche": called((b) => b.name.startsWith("Pan de Leche")),
  "wheat hot dog buns": ["Wheat Hot Dog Buns"],
  seeds: ["Hamburger Buns with Seeds", "King Hamburger Buns"],
  "wheat bread": ["Wheat Bread", "Wheat Bread, Regular"],
  "sliced wheat bread": ["Wheat Bread", "Wheat Bread, Regular", "Sungrain Whole Wheat"],
  "24 oz pullman": ["Pullman, Regular"],
};
for (const no of [...RULED_OUT.filter((r) => r !== "@-free"), ...SAID_NO]) {
  for (const [what, covers] of Object.entries(COVERS)) {
    // "Pullman -24 oz" may be a dash.
    if (no === "-@" && /^\d/.test(what)) continue;
    const said = no.replace("@", what);
    for (const [typed, gone] of [[said, covers], [`${said} for us`, covers], [no.replace("@", `${what} or focaccia`), [...covers, "Focaccia"]], [`20 pan de sal, 10 burger buns, ${said}, 3 cases of croutons`, covers]]) {
      typedAll.push(typed);
      const f = find(typed);
      check(typed, ![...f.breads, ...f.near].some((b) => gone.includes(b.name)), `Ruled out ${gone.join(", ")}:`);
    }
  }
}

/* 10c. "No A, B or C" leaves out all three, whatever else they want, and each one beside its own kind. */
for (let i = 0; i < BREADS.length; i += 1) {
  for (const step of [1, 5, 11, 23]) {
    const three = [0, 1, 2].map((k) => BREADS[(i + k * step) % BREADS.length]);
    const [a, b, c] = three.map((x) => x.name.toLowerCase().replace(/,/g, ""));
    for (const typed of [`no ${a}, ${b} or ${c}`, `no ${a}, ${b}, and ${c}`, `skip the ${a}, ${b} and ${c}`, `20 bagels and rice, no ${a}, ${b} or ${c}`, `bread, buns and rolls, no ${a}, ${b} or ${c}`, `no ${a}, no ${b} and no ${c}`]) {
      typedAll.push(typed);
      const f = find(typed);
      check(typed, ![...f.breads, ...f.near].some((x) => three.includes(x)), `Ruled out ${names(three)}:`);
    }
  }
  const n = BREADS[i].name.toLowerCase();
  for (const kind of ["bread", "buns", "rolls", "pie", "toast", "loaves", n]) {
    const typed = `${kind}, no ${n}`;
    typedAll.push(typed);
    const f = find(typed);
    check(typed, ![...f.breads, ...f.near].includes(BREADS[i]), `Ruled out ${n}:`);
  }
}

/* 11. Odd characters and words. */
const ODD = ["🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷", "%", "(((", "\\", "[", "*", "+", "?", "$&", "\n\n", "constructor", "__proto__", "toString", "hasOwnProperty", "valueOf", "hello", "the", "a", "x", "1", "and", "or", "no", "don't", "keep the out", "a".repeat(3000), "🍞".repeat(1500), "bread ".repeat(500), "1 ".repeat(1500), "no ".repeat(1000), "食".repeat(3000)];
for (const odd of ODD) {
  for (const typed of [odd, `pan de sal ${odd}`, `${odd} pan de sal`, `${odd}, 3 cases of croutons`]) {
    typedAll.push(typed);
    let f;
    const began = performance.now();
    try {
      f = find(typed);
    } catch (e) {
      f = { line: String(e), breads: [], near: [] };
    }
    const took = performance.now() - began;
    count += 1;
    if (/Error/.test(f.line) || took > 1500) wrong.push(`Stopped or slow (${Math.round(took)} ms): ${typed.slice(0, 60)}\n${f.line}`);
  }
}

/* 12. Whole orders: every bread in it is shown, and everything else is named. */
const ELSE = ["eggs", "bacon", "paper towels", "orange juice", "bagels", "rice", "sausage", "napkins"];
const JOIN = [", ", "\n", " and ", " & ", "; ", " + "];
for (let i = 0; i < 240; i += 1) {
  const picked = [0, 1, 2].map((k) => BREADS[(i * 13 + k * 17) % BREADS.length]);
  const extra = ELSE[i % ELSE.length];
  const items = [...picked.map((b, k) => `${k + 2} ${["cases of ", "packs ", "", "dozen "][(i + k) % 4]}${b.name.toLowerCase()}`), `3 ${extra}`];
  const typed = [...items.slice(i % 4), ...items.slice(0, i % 4)].join(JOIN[i % JOIN.length]);
  typedAll.push(typed);
  const f = find(typed);
  const shown = [...f.breads, ...f.near];
  check(typed, picked.every((b) => shown.includes(b)) && f.rest?.includes(extra), `Shows ${names(picked)}, and names “${extra}”:`);
}
const LONG = `${BREADS.slice(0, 48).map((b, i) => `${i + 2} packs ${b.name.toLowerCase()}`).join(", ")}, 4 trays of lumpia wrappers. Leave out the croutons. No substitutions and no peanuts`;
typedAll.push(LONG);
check(LONG, LONG.length > 1200 && askSearch(LONG).question.endsWith("No substitutions and no peanuts") && find(LONG).line === "We can’t tell from here. Ask us.", "A long order keeps its last words, and an allergy in them comes first:");

/* 13. Not published. */
const NOT_PUBLISHED = ["delivery days", "minimum order", "min order?", "what's the minimum", "minimum order for hotels", "shelf life", "lead time", "how long does it last", "what days do you deliver", "which days do you deliver", "when do you deliver to Tumon", "how often do you deliver", "do you deliver to Saipan", "do you deliver to homes", "delivery fee", "delivery schedule", "how far in advance do I order", "do you give samples", "net 30", "can I freeze it"];
for (const typed of NOT_PUBLISHED) {
  typedAll.push(typed);
  const f = find(typed);
  check(typed, f.line === "We don’t list that here. Ask us." && !f.breads.length && !f.near.length && !f.note?.includes("deliver"), "One plain line:");
}

/* 5. The message. Rows hold the bread that was tapped and nothing worked out from the words. */
let sent = 0;
for (const typed of new Set(typedAll)) {
  const f = find(typed);
  const whole = askSearch(typed);
  if (whole.question !== typed || whole.about.length || !whole.suggest) wrong.push(`Not what was typed: ${JSON.stringify(whole)}`);
  if (/\b(?:isn’t|aren’t|don’t have|don’t (?:make|sell|bake|carry)|no such|yes|no)\b/i.test(f.line.replace("in our online list", "").replace(/but (?:it isn’t|they aren’t)/, ""))) wrong.push(`Says something doesn’t exist for “${typed}”: ${f.line}`);
  if (/match/i.test(f.line) && f.line !== "We couldn’t match that wording. Ask us.") wrong.push(`Claims a match for “${typed}”: ${f.line}`);
  sent += 1;
  for (const b of [...f.breads, ...f.near]) {
    sent += 1;
    const a = askAbout(b, typed);
    const own = askAbout(b);
    if (JSON.stringify(a.about) !== JSON.stringify(own.about)) wrong.push(`A row of our own for “${typed}”: ${JSON.stringify(a.about)}`);
    if (askAbout(b, typed, true).about[0].join() !== `Closest item listed,${b.name}` || askAbout(b, typed, true).question !== typed) wrong.push(`The closest one should say so: ${typed}`);
    if (a.question !== typed || a.suggest !== own.question || own.suggest !== own.question || !a.typed || own.typed || !whole.typed) wrong.push(`Not what was typed for “${typed}”: ${JSON.stringify(a)}`);
  }
}

if (wrong.length) {
  console.error(`${wrong.slice(0, Number(process.env.SHOW ?? 40)).join("\n\n")}\n\n${wrong.length} faults in ${count} searches.`);
  process.exit(1);
}
console.log(`All ${count} searches find the right thing. ${sent} messages from ${new Set(typedAll).size} searches, each exactly as typed.`);
