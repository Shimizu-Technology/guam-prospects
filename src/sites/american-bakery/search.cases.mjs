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
 *     A “no” goes on through its whole list, and every item in an order is on the page or named.
 * 11. No character or word stops the search.
 * 12. In a long order, every bread is shown and everything else is named.
 * 14. A piece that isn't plain shows no bread it could be turning down. It's named beside the breads that are certain, and fewer than 2 in 100 ordinary searches are held back whole.
 * 15. Small talk around an order (`search.chatty.txt`) seldom closes it.
 * 13. What the bakery doesn't publish gets one plain line, never something that sounds like an answer.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const bundle = await build({
  stdin: { contents: `export { find, movedOn, refuses, soFar } from "./search"; export { askAbout, askSearch } from "./ask"; export { BREADS } from "./data";`, resolveDir: here, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const { find: search, movedOn, refuses, soFar, askSearch, askAbout, BREADS } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);
/** The same words always find the same breads, so each search runs once. */
const answers = new Map();
const find = (typed) => {
  if (!answers.has(typed)) answers.set(typed, search(typed));
  return answers.get(typed);
};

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

/** Every row it puts on the page for this: the matches, and the closest. */
const anyRow = (f) => [...f.breads, ...f.near];
/** How many times something they ruled out was one of them. It must stay at 0. */
let shownAnyway = 0, searchedNo = 0;
const none = (typed, gone, why) => {
  const f = find(typed), is = typeof gone === "function" ? gone : (b) => gone.includes(b);
  searchedNo += 1;
  if (anyRow(f).some(is)) shownAnyway += 1;
  check(typed, !anyRow(f).some(is), why);
};

let count = 0;
const wrong = [];
const check = (typed, ok, why) => {
  count += 1;
  if (!ok) wrong.push(`${why}\n${describe(typed)}`);
};

/* 1. Every search written down. */
const typedAll = [];
/** Ordinary searches and orders. */
const plainly = [];
for (const block of blocks) {
  const typed = block.split("\n")[0].slice(2);
  typedAll.push(typed);
  if (/^[=~?] /m.test(block)) plainly.push(typed);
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
    plainly.push(typed);
    // "Leftover pita" may be what they still have, and "why is pita" may be a complaint.
    if (f.held && /^(?:leftover|why is) /.test(typed)) continue;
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
      plainly.push(typed);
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
      plainly.push(typed);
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
      plainly.push(typed);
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
    plainly.push(typed);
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
      return [f, anyRow(f)];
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
      none(typed, (b) => gone.includes(b.name), `Ruled out ${gone.join(", ")}:`);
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
      none(typed, three, `Ruled out ${names(three)}:`);
    }
  }
  const n = BREADS[i].name.toLowerCase();
  for (const kind of ["bread", "buns", "rolls", "pie", "toast", "loaves", n]) {
    const typed = `${kind}, no ${n}`;
    typedAll.push(typed);
    none(typed, [BREADS[i]], `Ruled out ${n}:`);
  }
}

/* 10d. Two breads after one "no", every pair, in both orders. */
for (const a of BREADS) {
  const alone = `no ${a.name.toLowerCase()}`;
  typedAll.push(alone);
  none(alone, [a], `Ruled out ${a.name}:`);
  for (const b of BREADS) {
    if (a === b) continue;
    const typed = `no ${a.name.toLowerCase().replace(/,/g, "")} or ${b.name.toLowerCase().replace(/,/g, "")}`;
    typedAll.push(typed);
    none(typed, [a, b], `Ruled out ${a.name} and ${b.name}:`);
  }
}

/* 10f. "Everything except X and Y", every pair, and with the kind in front. */
const KIND_OF = { loaves: "loaves", crumbs: "bread", buns: "buns", rolls: "rolls", flat: "bread", sweet: "pastries", pies: "pies" };
for (const a of BREADS) {
  for (const b of BREADS) {
    if (a === b) continue;
    const pair = `${a.name.toLowerCase().replace(/,/g, "")} and ${b.name.toLowerCase().replace(/,/g, "")}`;
    for (const typed of [`everything except ${pair}`, `${KIND_OF[a.group]} except ${pair}`]) {
      typedAll.push(typed);
      none(typed, [a, b], `Ruled out ${a.name} and ${b.name}:`);
    }
  }
}

/* 10g. "Please", "thanks" and "hi" never change the answer. */
const whole = (typed) => {
  const f = find(typed);
  return [f.line, names(f.breads), names(f.near), f.rest ?? "", f.note ?? ""].join("\n");
};
const SAYS_NO = /\b(?:no|not|dont|don['’]t|never|without|except|minus|skip|hold|leave|instead|but|only|cancel|remove|drop|w\/o|less|free|out|off)\b/i;
const leftOut = typedAll.filter((t) => t.length < 400 && SAYS_NO.test(t) && blocks.some((b) => b.startsWith(`» ${t}\n`)));
for (const no of RULED_OUT) for (const what of ["brioche", "seeds", "wheat hot dog buns", "pan de leche or taro"]) if (no !== "@-free") leftOut.push(`20 pan de sal, burger buns, ${no.replace("@", what)}`);
for (const typed of leftOut) {
  for (const polite of [`${typed} please`, `${typed} thanks`, `hi ${typed}`]) {
    typedAll.push(polite);
    check(polite, whole(polite) === whole(typed), `The same as without it:\n${whole(typed)}\nGot:`);
  }
}

/* 10g2. Neither do "for now", "today" and the other small words, at either end of every "no" list. */
const COURTESIES = ["please", "pls", "plz", "thanks", "thank you", "ty", "salamat", "for now", "this time", "today", "on this order"];
for (const [i, [kind, a, b, c]] of [["buns", "brioche", "king", "wheat"], ["buns", "seeds", "brioche", "king"], ["bread", "wheat", "raisin", "sourdough"], ["rolls", "taro", "raisin", "spanish"], ["bread", "24 oz", "28 oz", "sourdough"], ["loaves", "texas toast", "pullman", "roman meal"], ["buns", "4 packs", "wheat", "brioche"], ["hot dog buns and pan de sal", "brioche", "taro", "croutons"]].entries()) {
  for (const plain of [`no ${a} or ${b}`, `no ${a} and ${b}`, `no ${a}, ${b} or ${c}`, `${kind}, no ${a} or ${b}`, `${kind}, no ${a}, ${b} or ${c}`, `${kind} no ${a} and ${b}`, `${kind} except ${a}, ${b} and ${c}`]) {
    for (const polite of COURTESIES) {
      for (const typed of [`${plain} ${polite}`, `${polite} ${plain}`, ...(i % 2 ? [`${plain}, ${polite}`, `${polite}, ${plain}`] : [])]) {
        typedAll.push(typed);
        check(typed, whole(typed) === whole(plain), `The same as without it:\n${whole(plain)}\nGot:`);
      }
    }
  }
}
/* 10g3. A "no" keeps its list across a colon, a dash, parentheses and new lines, and ends where the parentheses do. */
for (const [kind, a, b] of [["buns", "brioche", "king"], ["bread", "sourdough", "raisin"], ["rolls", "taro", "spanish"], ["buns", "wheat", "brioche"], ["loaves", "pullman", "texas toast"]]) {
  const want = whole(`${kind}, no ${a} or ${b}`);
  for (const typed of [`${kind}, no: ${a} and ${b}`, `${kind}, excluding: ${a} and ${b}`, `${kind}, except: ${a}, ${b}`, `${kind}, minus - ${a} and ${b}`, `${kind}, no:\n${a}\n${b}`, `${kind}, no:\n- ${a}\n- ${b}`, `${kind} except\n${a}\n${b}`, `${kind} no -\n${a} and ${b}`, `${kind} except (${a}, ${b})`, `${kind} (no ${a} or ${b})`, `${kind} (no ${a}, no ${b})`]) {
    typedAll.push(typed);
    none(typed, (x) => [a, b].some((w) => x.name.toLowerCase().includes(w)), `Ruled out ${a} and ${b}:`);
    check(typed, whole(typed) === want, `The same as on one line:\n${want}\nGot:`);
  }
  for (const typed of [`${kind} (no ${a}) and croutons`, `${kind} (not ${a}), croutons`, `croutons, ${kind} (no ${a} or ${b})`, `${kind} (no ${a}, ${b}), 10 croutons`]) {
    typedAll.push(typed);
    check(typed, anyRow(find(typed)).some((x) => x.name === "Croutons") && !anyRow(find(typed)).some((x) => x.name.toLowerCase().includes(a)), `Wants the croutons, and no ${a}:`);
  }
}
/* 10g4. "No wheat" beside any bread is the kind, whichever way round: it says so, and names the allergy. */
for (const kind of ["bread", "loaves", "buns", "rolls", "dinner rolls", "hamburger buns", "burger buns", "hot dog buns", "english muffins", "pullman", "japanese pullman"]) {
  for (const typed of [`${kind} no wheat`, `no wheat ${kind}`, `${kind} not wheat`, `${kind}, not wheat`, `no wheat, ${kind}`, `${kind} no whole wheat`, `${kind}, no wheat or raisin`, `${kind}, no taro, wheat or raisin`, `${kind}, no pita, raisin or wheat`, `${kind} without wheat, raisin or sourdough`]) {
    const f = find(typed);
    typedAll.push(typed);
    // "No wheat pullman" names one of their breads.
    if (/pullman$/.test(typed) && /^no wheat [pj]/.test(typed) && !anyRow(f).length) continue;
    none(typed, (b) => /wheat/i.test(b.name), "Ruled out wheat:");
    check(typed, f.line === "Without “wheat” in the name" && f.breads.length > 0 && f.note?.includes("allergy"), "Headed “Without ‘wheat’ in the name”, with the allergy sentence:");
  }
}

/* 10h. One request, one answer, whichever way round it's said, and however a name is spaced. */
const rows = (typed) => names([...find(typed).breads, ...find(typed).near]);
for (const kind of ["hot dog buns", "hamburger buns", "burger buns", "dinner rolls", "english muffins", "pullman", "white bread", "buns"]) {
  for (const out of ["wheat", "seeds"]) {
    const want = rows(`${kind}, not ${out}`);
    for (const typed of [`${kind} no ${out}`, ...(out === "wheat" ? [] : [`${kind} without ${out}`]), `${kind}, no ${out}`, `${kind} (no ${out})`, `no ${out}, ${kind}`, `no ${out} please, ${kind}`]) {
      typedAll.push(typed);
      check(typed, want !== "" && rows(typed) === want, `As for “${kind}, not ${out}” (${want}):`);
      if (out === "wheat") check(typed, !/^\d+ items?/.test(find(typed).line) && find(typed).note?.includes("allergy"), "No bare count beside “no wheat”:");
    }
    for (const typed of [...(out === "wheat" ? [`${kind} without wheat`, `${kind} with no wheat`, `${kind} w/o wheat`, `wheat free ${kind}`, `wheat-free ${kind}`, `${kind}, wheat free`] : []), `${kind} no ${out} allergy`, `${kind}, no ${out}, celiac`, `${kind}, can't have ${out}`]) {
      typedAll.push(typed);
      check(typed, rows(typed) === "", "Nothing listed when it's about their health:");
    }
  }
}
for (const b of BREADS) {
  const n = b.name.toLowerCase().replace(/,.*$/, "");
  for (const typed of [n.replace(/ /g, "-"), n.replace(/ (?=(?:de|sal|leche|toast|muffin|crumbs|roll|rolls|meal|crust)\b)/g, "")]) {
    typedAll.push(typed);
    check(typed, rows(typed) === rows(n), `As for “${n}” (${rows(n)}):`);
  }
}

/* 10i. What it's for never makes an exact bread less exact, and "anything but wheat bread" is "anything but wheat". */
const exactly = (typed) => names(find(typed).breads);
for (const kind of ["hamburger buns", "hot dog buns", "pan de sal", "dinner rolls", "texas toast", "croutons", "pumpkin pie"]) {
  const want = exactly(kind);
  for (const after of ["for Saturday grill in Tamuning", "for the bbq", "saturday bbq", "for the fiesta", "fiesta in agat", "for a christening", "for the rosary tonight", "sunday rosary", "for our christmas party", "office potluck wednesday", "for a church fundraiser", "for the game", "softball game", "for a wine tasting", "beach cookout", "for a baby shower"]) {
    typedAll.push(`${kind} ${after}`);
    check(`${kind} ${after}`, want !== "" && exactly(`${kind} ${after}`) === want, `Exactly as for “${kind}” (${want}):`);
  }
}
for (const all of ["anything but", "everything except", "all bread except", "anything except", "everything but"]) {
  for (const kind of ["wheat", "sourdough", "brioche", "japanese", "taro", "white", "raisin", "pita"]) {
    typedAll.push(`${all} ${kind} bread`);
    check(`${all} ${kind} bread`, rows(`${all} ${kind} bread`) !== "" && rows(`${all} ${kind} bread`) === rows(`${all} ${kind}`), `As for “${all} ${kind}”:`);
  }
}
for (const brand of ["Oroweat", "Bimbo", "Martin's", "Sara Lee", "Pepperidge Farm", "Nature's Own", "Wonder"]) {
  for (const kind of ["wheat bread", "white bread", "hamburger buns", "hot dog buns", "dinner rolls", "buns"]) {
    typedAll.push(`${brand} ${kind}`);
    const f = find(`${brand} ${kind}`);
    check(`${brand} ${kind}`, !f.breads.length && f.near.length > 0 && !f.unsure, "Another brand's bread gets our closest:");
  }
}

/* 10j. A "no" goes on through the whole list, over every three kinds and all the sizes, and nothing in it is ever a row. */
const NO_KIND = {
  king: /^king/i, brioche: /brioche/i, wheat: /wheat/i, taro: /taro/i, raisin: /raisin/i, butter: /butter/i, sourdough: /sourdough/i, japanese: /japanese/i, pita: /pita/i, seeds: /seeds|king hamburger/i,
  "texas toast": /texas/i, pullman: /pullman/i, cinnamon: /cinnamon/i, "hot dog": /hot dog/i, "pan de leche": /pan de leche/i, spanish: /spanish/i,
};
/** Which one it is, as against what it is. Each goes first, in the middle and last of three. */
const KIND_WORDS = {
  wheat: (b) => /wheat/i.test(b.name), white: (b) => ["Pullman", "Pullman, Regular", "Hamburger Buns", "Hot Dog Buns", "Texas Toast"].includes(b.name), seeds: (b) => ["Hamburger Buns with Seeds", "King Hamburger Buns"].includes(b.name),
  sliced: (b) => b.group === "loaves" && /(?<!not )sliced/i.test(b.pack), "24 oz": (b) => b.pack.includes("24 oz"), "28 oz": (b) => b.pack.includes("28 oz"), "4 packs": (b) => b.pack.includes("4 to a pack"), "6 packs": (b) => b.pack.includes("6 to a pack"),
};
const NAME_WORDS = ["king", "brioche", "raisin", "sourdough", "taro", "pita", "texas toast", "hot dog"];
for (const [word, is] of Object.entries(KIND_WORDS)) {
  for (const x of [...NAME_WORDS, ...Object.keys(KIND_WORDS)]) for (const y of NAME_WORDS) {
    if (x === y || x === word) continue;
    for (const [n, three] of [[word, x, y], [x, word, y], [x, y, word]].entries()) {
      const [a, b, c] = three;
      for (const typed of [`bread and buns, no ${a}, ${b} or ${c}`, `${["bread", "buns", "loaves"][n]} no ${a}, ${b}, or ${c}`, `buns without ${a}, ${b} or ${c}`, `${["rolls", "bread", "buns"][n]}, no ${a}, no ${b} and no ${c}`]) {
        typedAll.push(typed);
        none(typed, (r) => is(r) || new RegExp(y, "i").test(r.name) || (KIND_WORDS[x] ?? ((q) => new RegExp(x, "i").test(q.name)))(r), `Ruled out ${a}, ${b} and ${c}:`);
      }
    }
  }
}
const LISTS = [(a, b, c) => `no ${a}, ${b} or ${c}`, (a, b, c) => `no ${a}, no ${b} or ${c}`, (a, b, c) => `no ${a} / ${b} / ${c}`, (a, b, c) => `no ${a}/${b}/${c}`, (a, b, c) => `no ${a}, ${b}, ${c}`, (a, b, c) => `no ${a} & ${b} & ${c}`, (a, b, c) => `except ${a}, ${b} and ${c}`, (a, b, c) => `skip the ${a}, ${b}, and ${c} please`];
const kinds = Object.keys(NO_KIND);
kinds.forEach((a, i) => kinds.slice(i + 1).forEach((b, j) => kinds.slice(i + j + 2).forEach((c, k) => {
  for (const [n, list] of LISTS.entries()) {
    // Every three, each time in another order and beside another kind.
    const [x, y, z] = [[a, b, c], [b, c, a], [c, a, b], [c, b, a]][(n + k) % 4];
    for (const typed of [`buns, ${list(x, y, z)}`, `${["bread", "rolls", "10 pan de sal and buns"][(n + j) % 3]} ${list(x, y, z)}`, list(x, y, z), `${list(x, y, z)} rolls`]) {
      if (/^except/.test(typed)) continue;
      typedAll.push(typed);
      none(typed, (r) => [a, b, c].some((w) => NO_KIND[w].test(r.name)), `Ruled out ${a}, ${b} and ${c}:`);
    }
  }
})));
const SIZES = [["oz", (b) => Number(/(\d+) oz/.exec(b.pack)?.[1])], ["inch", (b) => Number(/(\d+) inches/.exec(b.pack)?.[1])], ["pack", (b) => Number(/(\d+) to a pack/.exec(b.pack)?.[1])]];
for (const [unit, of] of SIZES) {
  const all = [...new Set(BREADS.map(of).filter(Boolean))];
  for (const a of all) for (const b of all) for (const c of all) {
    if (a === b || b === c || a === c) continue;
    for (const typed of [`bread, buns and rolls, no ${a}, ${b} or ${c} ${unit}`, `buns no ${a} ${unit}, ${b} ${unit} or ${c} ${unit}`, `bread, no ${a}, ${b}, or ${c} ${unit}`, `bread no ${a} or ${b} ${unit}`, `bread, no ${a}, ${b} and ${c} ${unit}`, `rolls, no ${a}/${b}/${c} ${unit}`]) {
      const out = typed.includes(String(c)) && !typed.startsWith("bread no") ? [a, b, c] : [a, b];
      typedAll.push(typed);
      none(typed, (x) => out.includes(of(x)), `Ruled out ${out.join(", ")} ${unit}:`);
    }
  }
}
const spoken = BREADS.map((b) => [b, b.name.toLowerCase().replace(/,/g, "").replace(/ 4-pack$/, "")]);
for (const [x, a] of spoken) for (const [y, b] of spoken) {
  if (x === y) continue;
  const kind = { loaves: "bread", crumbs: "bread", buns: "buns", rolls: "rolls", flat: "bread", sweet: "pastries", pies: "pies" }[x.group];
  for (const typed of [`${kind}, no ${a}, ${b}`, `${kind} except ${b} and ${a}`, `${kind}, no ${b} or ${a}`]) {
    typedAll.push(typed);
    none(typed, [x, y], `Ruled out ${x.name} and ${y.name}:`);
  }
}

/* 10k. Every item in an order is on the page, or named under "Also in your question". */
const WHEAT_LOAF = /^(?:Wheat Bread|Wheat Bread, Regular|Wheat Bread Pullman)$/, WHITE_LOAF = /^Pullman/;
const ITEMS = {
  wheat: WHEAT_LOAF, "sliced wheat": WHEAT_LOAF, "whole wheat": WHEAT_LOAF, white: WHITE_LOAF, "hamburger buns": /^Hamburger Buns$/, "hot dog buns": /^Hot Dog Buns$/, "english muffins": /^English Muffin/, pita: /^Pita/, "brioche buns": /^Brioche/, "pan de sal": /^Pan de Sal/,
  croutons: /^Croutons/, "taro rolls": /^Taro/, "texas toast": /^Texas/, sourdough: /^Sourdough/, "dinner rolls": /Dinner Roll/, croissants: null, bagels: null, eggs: null,
};
const orders = [];
const things = Object.keys(ITEMS);
for (const a of things) for (const b of things) {
  if (a === b || (/wheat/.test(a) && /wheat/.test(b))) continue;
  for (const join of [", ", " and ", " & ", "\n"]) {
    orders.push([[a, b], `10 ${a}${join}5 ${b}`]);
    // "Hamburger buns, wheat" says which bun.
    if (/^(?:sliced |whole )?wheat$|^white$/.test(b) && join === ", ") continue;
    // And "wheat and white english muffins" names it once.
    if (/^(?:wheat|white)$/.test(a) && /^(?:white|whole)/.test(b) && join !== ", ") continue;
    orders.push([[a, b], `${a}${join}${b}`]);
  }
  for (const c of things) if (c !== a && c !== b && !(/wheat/.test(c) && /wheat/.test(a + b))) orders.push([[a, b, c], `${a}, ${b}, ${c}`], [[a, b, c], `20 ${a}, 6 ${b} and 12 ${c}`], [[a, b, c], `hi, can I get ${a}\n${b}\n${c}\nthanks`]);
}
for (const [items, typed] of orders) {
  // "Pita, english muffins, wheat" may be about the muffins. Their wheat ones are enough.
  if (!items.some((it) => ITEMS[it])) continue;
  const last = items.at(-1), f = find(typed), shown = [...f.breads, ...f.near];
  typedAll.push(typed);
  for (const it of items) {
    const there = ITEMS[it] && shown.some((b) => ITEMS[it].test(b.name) || (it === last && /^(?:wheat|white|sliced wheat|whole wheat)$/.test(it) && !/\d/.test(typed) && /wheat|^(?:Hot|Ham|Eng|Jap)/i.test(b.name)));
    check(typed, there || f.rest?.includes(it), `Shows or names “${it}”:`);
    check(typed, !(f.rest?.includes(it) && there), `Names “${it}” only when it isn't on the page:`);
  }
  check(typed, items.every((it) => ITEMS[it]) ? /^\d+ items$/.test(f.line) : /^\d+ items? for part of your order$/.test(f.line) && !f.near.length, "It says how many, and when that's only part of the order it says so:");
}

/* 10l. 2,000 made-up orders: every item is on the page, left out or named, and nothing they refuse is a row anywhere. */
{
  let seed = 41;
  const next = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  const some = (list, n) => {
    const left = [...list], got = [];
    while (got.length < n && left.length) got.push(left.splice(next(left.length), 1)[0]);
    return got;
  };
  const REFUSE = { brioche: /brioche/i, king: /^king/i, taro: /taro/i, raisin: /raisin/i, sourdough: /sourdough/i, pita: /pita/i, croutons: /crouton/i, wheat: /wheat/i, seeds: /with seeds|king hamburger/i, "texas toast": /texas/i, "spanish rolls": /spanish/i, "cinnamon rolls": /cinnamon/i };
  const GOODS = ["eggs", "milk", "napkins", "rice", "paper towels", "bagels", "coffee", "orange juice"];
  let asked = 0, closed = 0;
  for (let i = 0; i < 2000; i += 1) {
    const no = some(Object.keys(REFUSE), next(4)), goods = some(GOODS, next(3) === 0 ? 1 + next(2) : 0);
    const want = some(Object.keys(ITEMS).filter((it) => ITEMS[it] && !no.some((w) => it.includes(w.split(" ")[0]) || (w === "pita" && it === "pita")) && !(no.includes("wheat") && /wheat/.test(it))), 1 + next(4)).filter((it, k, all) => !/wheat/.test(it) || all.findIndex((o) => /wheat/.test(o)) === k);
    if (!want.length) continue;
    const amounts = next(3) > 0;
    const items = some([...want, ...goods], 9).map((it) => (amounts ? `${2 + next(30)} ${["", "", "packs ", "cases of "][next(4)]}${it}` : it));
    const list = no.length < 2 ? no.join("") : `${no.slice(0, -1).join(", ")} ${["or", "and"][next(2)]} ${no.at(-1)}`;
    const refuse = no.length ? `${["no", "no", "not", "skip the", "except", "please leave out the", "don't send any"][next(7)]} ${list}` : "";
    const join = amounts ? [", ", "\n", "; "][next(3)] : [", ", "\n"][next(2)];
    const order = items.join(join);
    const typed = !refuse ? order : [`${order}. ${refuse}`, `${order} (${refuse})`, `${order}, ${refuse}`, `${refuse}. ${order}`, `${order}\n${refuse}`][next(5)];
    typedAll.push(typed);
    asked += 1;
    const f = find(typed), shown = [...f.breads, ...f.near];
    none(typed, (b) => no.some((w) => REFUSE[w].test(b.name)), `Ruled out ${no.join(", ")}:`);
    if (!shown.length) {
      closed += 1;
      check(typed, f.unsure || f.line === "We can’t tell from here. Ask us.", "Nothing shown says why:");
      continue;
    }
    for (const it of [...want, ...goods]) {
      const there = ITEMS[it] && shown.some((b) => ITEMS[it].test(b.name) || (/^(?:wheat|white|sliced wheat|whole wheat)$/.test(it) && /wheat|^(?:Hot|Ham|Eng|Jap)/i.test(b.name)));
      check(typed, there || f.rest?.includes(it), `Shows or names “${it}”:`);
    }
  }
  console.log(`Made-up orders: ${asked}, and ${closed} of them may be read two ways, so they show nothing.`);
  if (closed / asked >= 0.06) wrong.push(`${closed} of ${asked} made-up orders show nothing. It should stay under 6 in 100.`);
}

/* 10m. The number stays part of the "no" through any word in front of it: "skip the big 28 oz ones", "not the regular 6-pack". */
const LOOKS = ["", "big ", "small ", "regular ", "large ", "usual ", "normal ", "little ", "standard ", "those ", "those big ", "the regular "];
const NOS = ["no @", "not @", "not the @", "skip the @", "skip @", "without the @", "except the @", "minus the @", "don't want the @", "don't send the @", "leave out the @", "hold the @", "never the @", "instead of the @", "I don't need the @", "please no @", "cancel the @", "take off the @"];
for (const [unit, of] of SIZES) {
  for (const n of new Set(BREADS.map(of).filter(Boolean))) {
    const kinds = { oz: ["pullman", "texas toast", "bread"], inch: ["pies", "pita", "hamburger buns"], pack: ["hot dog buns", "buns", "rolls"] }[unit];
    const spelledSizes = { oz: [`${n}oz`, `${n} oz`, `${n}oz ones`, `${n} oz loaves`], inch: [`${n} inch`, `${n}" ones`, `${n}-inch`], pack: [`${n}-pack`, `${n} pack`, `${n} packs`, `${n}pk`] }[unit];
    for (const [i, kind] of kinds.entries()) for (const look of LOOKS) for (const [k, no] of NOS.entries()) {
      const said = no.replace("@", `${look}${spelledSizes[(k + i) % spelledSizes.length]}`);
      for (const typed of [`${kind}, ${said}`, `${kind} ${said}`, `${said}, ${kind}`, `I want ${kind}. ${said}`].slice(k % 2, (k % 2) + 3)) {
        typedAll.push(typed);
        none(typed, (b) => of(b) === n, `Ruled out ${n} ${unit}:`);
      }
    }
  }
}

/* 10n. "Pies, no crust" is the pies, without the Pie Crust. */
for (const pies of ["pies", "pumpkin pie", "custard pies", "2 pumpkin pies", "need 3 pies"]) {
  for (const no of ["no crust", "no crusts", "without crust", "without the crust", "hold the crust", "skip the crust", "minus the crust", "no pie crust", "no pie crusts", "not the pie crust", "crust off"]) {
    for (const typed of [`${pies} ${no}`, `${pies}, ${no}`, `${pies}. ${no}.`, `${no}, ${pies}`, `${pies} ${no} please`]) {
      typedAll.push(typed);
      none(typed, (b) => b.name === "Pie Crust", "Ruled out the crust:");
      check(typed, anyRow(find(typed)).some((b) => /(?:Pumpkin|Custard) Pie/.test(b.name)) && anyRow(find(typed)).every((b) => b.group === "pies"), "The pies, and only those:");
    }
  }
}

/* 10o. One slip in a refused word doesn't bring it back: every word a "no" can be about, with every letter dropped, doubled, swapped or wrong. */
const REFUSED = {
  "whole wheat": [/wheat|roman meal/i, ["hot dog buns", "hamburger buns", "dinner rolls", "loaf bread"]], wheat: [/wheat/i, ["hot dog buns", "english muffins", "bread"]], brioche: [/brioche/i, ["burger buns", "buns"]], sourdough: [/sourdough/i, ["bread"]], raisin: [/raisin/i, ["rolls", "loaves"]],
  seeds: [/seeds|king hamburger/i, ["hamburger buns"]], sesame: [/seeds|king hamburger/i, ["hamburger buns"]], "texas toast": [/texas/i, ["bread"]], pullman: [/pullman/i, ["bread"]], taro: [/taro/i, ["rolls"]], spanish: [/spanish/i, ["rolls"]], cinnamon: [/cinnamon/i, ["rolls"]], japanese: [/japanese/i, ["pullman"]],
  croutons: [/crouton/i, ["pita and bread crumbs"]], focaccia: [/focaccia/i, ["pita and buns"]], "roman meal": [/roman/i, ["bread"]], sungrain: [/sungrain/i, ["wheat bread"]], pumpkin: [/pumpkin/i, ["pies"]], custard: [/custard/i, ["pies"]], butter: [/butter/i, ["toast and rolls"]], "hot dog": [/hot dog/i, ["buns"]], hamburger: [/hamburger/i, ["buns"]], sliced: [(b) => b.group === "loaves" && /(?<!not )sliced/i.test(b.pack), ["texas toast"]], large: [/large/i, ["pan de leche"]], small: [/small/i, ["pan de leche"]], "pan de leche": [/pan de leche/i, ["rolls", "buns"]], "pan de sal": [/pan de sal/i, ["rolls"]],
};
for (const [word, [is, kinds]] of Object.entries(REFUSED)) {
  const at = [...word].map((_, i) => i).filter((i) => i > 0 && word[i] !== " " && word[i - 1] !== " ");
  const slips = new Set(at.flatMap((i) => {
    const long = word.split(" ").find((w, k, all) => i < all.slice(0, k + 1).join(" ").length).length > 3;
    if (!long) return [];
    const [a, z] = [word.slice(0, i), word.slice(i + 1)];
    return [a + z, a + word[i] + word[i] + z, a + "qe"[i % 2] + z, ...(z[0] && z[0] !== " " ? [a + z[0] + word[i] + z.slice(1)] : [])];
  }));
  slips.delete(word);
  for (const slip of slips) for (const [k, kind] of kinds.entries()) {
    for (const typed of [`${kind} not ${slip}`, `${kind}, no ${slip}`, [`${kind} without ${slip}`, `${kind}, skip the ${slip}`, `no ${slip}, ${kind}`][(slip.length + k) % 3]]) {
      typedAll.push(typed);
      none(typed, (b) => (typeof is === "function" ? is(b) : is.test(b.name)), `Ruled out ${word}:`);
    }
  }
}

/* 10p. Who's writing is never part of the order, whatever the name is. */
const PEOPLE = "Ana,Tina,Rosa,Mike,Tony,Mark,Grace,John,Joy,Rose,Rye,Basil,Olive,Maria,Jose,Juan,Carmen,Lola,Ben,Will,Bill,Art,May,June,Taro,Kenji,Yuki,Hiro,Min-jun,Soo,Wei,Pat,Pam,Ray,Rick,Rich,Sandy,Candy,Ginger,Sage,Dill,Frank,Ham,Herb,Star,King,Don,Dolores,Dee,Chris,Christian,Kris,Tess,Vic,Lynn,Bea,Honey,Cherry,Stan,Drew,Jean,Gene,Hope,Faith,Penny,Chuck,Cole,Mary Grace,John Cruz,Chef Mike,Uncle Ben,O'Brien".split(",");
const PLACES = ["Pika's Cafe", "Lone Star Steakhouse", "Proa", "Hilton", "the Hyatt", "Star Grill", "King's Restaurant", "Pumpkin Patch Cafe", "Texas Grill", "Taro Leaf Hotel", "Sunny Side Up Diner"];
for (const [i, name] of PEOPLE.entries()) {
  const place = PLACES[i % PLACES.length];
  for (const [order, alone] of [["need 10 pullman", "need 10 pullman"], ["20 dinner rolls please", "20 dinner rolls"], ["can I get 10 pita, no brioche", "can I get 10 pita, no brioche"]]) {
    const want = whole(alone);
    for (const said of [`This is ${name}, ${order}`, `Hi, this is ${name}. ${order}`, `I'm ${name}, ${order}`, `my name is ${name} and I ${order}`, `${name} here, ${order}`, `This is ${name} from ${place}, ${order}`, `It's ${name} from ${place}. ${order}`, `Hi its ${name} with ${place} ${order}`, `${name} with ${place}, ${order}`, `${name} here from ${place}. ${order}`]) {
      if (/and I (?:\d|can)/.test(said)) continue;
      for (const typed of [said, ...(/^(?:Taro|Candy|Ham|Star|King|Cherry|Frank|Don)$/.test(name) || / with /.test(said) ? [] : [said.toLowerCase()])]) {
        if (/^(?:hi,? )?(?:it['’]?s) /i.test(typed) && /\d/.test(name)) continue;
        typedAll.push(typed);
        check(typed, whole(typed) === want, `As without the name:\n${want}\nGot:`);
      }
    }
  }
}
for (const place of PLACES) for (const kind of ["hamburger buns", "50 packs dinner rolls", "10 pita", "sourdough"]) {
  const want = rows(kind);
  for (const typed of [`${kind} for ${place}`, `${kind} from ${place}`, `for ${place}: ${kind}`, `${kind} at ${place}`, `need ${kind} for ${place.toLowerCase()} on friday`]) {
    if (!/cafe|house|grill|rest|hotel|diner/i.test(place)) continue;
    typedAll.push(typed);
    check(typed, rows(typed) === want, `Exactly as for “${kind}” (${want}):`);
  }
}
/** And these aren't introductions. */
for (const typed of ["I'm allergic to wheat, need 10 pullman", "I'm vegan, need 10 buns", "im celiac, need bread", "I'm diabetic, need 10 pullman", "it's for a celiac guest, 10 pullman", "I'm over pita, need pita bread gone"]) check(typed, !anyRow(find(typed)).length, "Nothing is listed:");

/* 10q. Hello, please and thanks change nothing, in front or behind, with the "no" first or last. */
for (const [kind, no] of [["pullman", "skip the big 28oz ones"], ["hot dog buns", "not whole weat"], ["pies", "no crust"], ["buns", "no brioche or king"], ["rolls", "no taro, raisin or spanish"], ["hamburger buns", "hold the seeds"], ["bread", "no 24 oz"], ["cinnamon rolls", "no cream cheese"], ["texas toast", "not the uncut one"], ["pan de leche", "not the large"], ["burger buns", "without brioche"], ["bread", "except sourdough and raisin"]]) {
  for (const plain of [`${kind}, ${no}`, `${kind} ${no}`, `${no}, ${kind}`]) {
    for (const polite of ["please", "thanks", "tnx", "hi"]) for (const typed of [`${polite} ${plain}`, `${polite}, ${plain}`, ...(polite === "hi" ? [] : [`${plain} ${polite}`, `${plain}, ${polite}`, `${plain}. ${polite}`])]) {
      typedAll.push(typed);
      check(typed, whole(typed) === whole(plain), `The same as without it:\n${whole(plain)}\nGot:`);
    }
  }
}

/* 10s. Sesame is an allergen, and "with seeds" is all their page says. However it's refused, nothing is listed. */
for (const kind of ["buns", "hamburger buns", "burger buns", "hot dog buns", "bread", "rolls", "10 king hamburger buns", "20 dozen burger buns by friday"]) {
  for (const typed of [`${kind} no sesame`, `${kind}, no sesame`, `no sesame ${kind}`, `${kind} without sesame`, `${kind} w/o sesame seeds`, `${kind} no sesame seeds please`, `sesame free ${kind}`, `sesame-free ${kind}`, `${kind}, sesame free`, `${kind}, hold the sesame`, `${kind} not sesame`, `${kind}, no brioche or sesame`, `${kind}, no sesame, no wheat`, `${kind} minus the sesame seeds`, `${kind} plain no sesame`, `${kind}, leave off the sesame`, `${kind} no sesme`]) {
    typedAll.push(typed);
    check(typed, !anyRow(find(typed)).length && find(typed).line === "We can’t tell from here. Ask us.", "Nothing is listed for no sesame:");
  }
}

/* 10t. The kit's own list of ordinary requests, with a bread in it. At least 97 in 100 show that bread. */
{
  const ordinary = JSON.parse(readFileSync(join(here, "../../../scripts/plain-check.mjs"), "utf8").match(/const PLAIN = (\[[\s\S]*?\n\]);/)[1].replace(/,\s*\]$/, "]")).filter((said) => /\b(?:X|item)\b/.test(said));
  const turned = ordinary.map((said) => said.replace(/\bX\b|\bitem\b/g, "pita")).filter((typed) => typedAll.push(typed) && !anyRow(find(typed)).some((b) => b.name === "Pita Bread"));
  count += ordinary.length;
  console.log(`Ordinary requests turned away: ${turned.length} of ${ordinary.length}.`);
  if (turned.length / ordinary.length >= 0.03) wrong.push(`Ordinary requests turned away:\n${turned.join("\n")}`);
}

/* 10v. The lead's check before the graders start: every pair of these, with a no that comes after the name, in brackets, or behind a dash. */
const PAIRED = [["pullman", /pullman/i], ["texas toast", /texas/i], ["sourdough", /sourdough/i], ["roman meal", /roman/i], ["croutons", /croutons/i], ["bread crumbs", /crumbs/i], ["hamburger buns", /hamburger/i], ["hot dog buns", /hot dog/i], ["brioche buns", /brioche/i], ["stick buns", /stick/i], ["pan de sal", /pan de sal/i], ["dinner rolls", /dinner/i], ["taro rolls", /taro/i], ["raisin rolls", /raisin roll/i], ["spanish rolls", /spanish/i], ["focaccia", /focaccia/i], ["pita", /pita/i], ["english muffins", /muffin/i], ["cinnamon rolls", /cinnamon/i], ["apple turnovers", /turnover/i], ["pumpkin pies", /pumpkin/i], ["custard pies", /custard/i], ["kababayan", /kababayan/i], ["cream cheese rolls", /cream cheese/i]];
const FAILED = {};
const pre = (row, typed, never, want, orAsk) => {
  typedAll.push(typed);
  const f = find(typed), shown = [...f.breads, ...f.near].map((b) => b.name);
  const leaked = never.some((is) => shown.some((n) => is.test(n))), lost = want.some((is) => !shown.some((n) => is.test(n))) && !(orAsk && !shown.length);
  if (leaked || lost) FAILED[row] = (FAILED[row] ?? 0) + 1;
  check(typed, !leaked && !lost, leaked ? "Shows what they ruled out:" : "Doesn't show what they asked for:");
};
for (const [i, [a, isA]] of PAIRED.entries()) {
  const [c, isC] = PAIRED[(i * 5 + 7) % PAIRED.length] === PAIRED[i] ? PAIRED[(i + 1) % PAIRED.length] : PAIRED[(i * 5 + 7) % PAIRED.length];
  for (const u of [`u got ${a}`, `do yall have ${a}`, `can u send ${a}`, `do u have ${a}`, `u guys got ${a}?`, `r u selling ${a}`]) {
    pre("u, yall", u, [], [isA]);
    check(u, find(u).near.length === 0 || find(u).breads.length > 0, "Exact, so not \"closest\":");
  }
  for (const q of [`We don't have a wholesale account yet, need 5 cs ${a}`, `we dont have an account yet. 5 cs ${a}`]) pre("no account", q, [], [isA]);
  for (const [b, isB] of PAIRED) {
    if (a === b) continue;
    for (const no of ["is the one I don't want.", "are the ones I don't want.", "I don't need.", "isn't what I want.", "aren't what I want."]) for (const want of [`${b} please.`, `2 cs ${b} please`]) pre(`A ${no}`, `${a} ${no} ${want}`, [isA], [isB]);
    pre("off the list", `${a} and ${b} are off the list. What else do you have?`, [isA, isB], []);
    pre("sold out here", `${a} and ${b} are sold out here, send 2 cs`, [], [isA, isB]);
    pre("two for a new place", `2 cs ${a}, 1 cs ${b} for our new place in Tumon. Opening Jan 15. Thanks! - Ben`, [], [isA, isB]);
    check(`2 cs ${a}, 1 cs ${b}`, !find(`2 cs ${a}, 1 cs ${b} for our new place in Tumon. Opening Jan 15. Thanks! - Ben`).rest, "Small talk isn't an item:");
    if (c === a || c === b) continue;
    pre("a no go", `${a} and ${b} are a no go, send 2 cs ${c}`, [isA, isB], [isC]);
    pre("didn't sell", `${a} & ${b} didn't sell, ${c} please`, [isA, isB], [isC]);
    pre("all three are out", `${a}, ${b} and ${c} are out`, [isA, isB, isC], []);
    pre("skip in brackets", `${a} (skip), ${b}, ${c}`, [isA], [isB, isC]);
    pre("skip in brackets", `${b}, ${a} (skip), ${c}`, [isA], [isB, isC]);
    pre("but not", `${a} or ${b} but not ${c}`, [isC], [isA, isB]);
    pre("plus and minus", `${a} + ${b} - ${c}`, [isC], [isA, isB], true);
  }
}
for (const [kind, a, isA, inKind] of [["rolls", "taro", /taro/i, /roll|pan de/i], ["rolls", "raisin", /raisin/i, /roll|pan de/i], ["buns", "brioche", /brioche/i, /bun/i], ["buns", "king", /king/i, /bun/i], ["pies", "pumpkin", /pumpkin/i, /pie/i], ["pies", "custard", /custard/i, /pie/i], ["loaves", "sourdough", /sourdough/i, /./], ["loaves", "wheat", /wheat/i, /./], ["muffins", "wheat", /wheat/i, /muffin/i]]) {
  for (const typed of [`${kind} other than ${a}`, `${kind} besides ${a}`, `${kind}, any but ${a}`, `any ${kind} but ${a}`, `other ${kind} besides ${a}`, `${kind} aside from ${a}`]) pre("the rest of a kind", typed, [isA], [inKind]);
}
for (const where of ["Saipan", "Rota", "Tinian", "Palau", "Chuuk", "Pohnpei", "saipan or rota"]) for (const typed of [`do u deliver to ${where}`, `do you deliver to ${where}?`, `can u ship 10 pan de sal to ${where}`]) {
  const f = find(typed);
  check(typed, !/We deliver|most stores/.test([f.line, f.note, f.rest].join(" ")), "Guam's delivery isn't an answer for another island:");
}
if (process.env.PRECHECK) console.log(FAILED);

/* 10w. They tapped one bread, then wrote about another. The sheet asks whether the first still belongs before it shows the message, and an ordinary question goes straight on. */
const MORE_ABOUT_IT = ["need 5 by friday", "10 please", "can I get 3 of them tomorrow", "20 for saturday", "do you have more?", "how long does it last?", "is there a discount for bulk", "not urgent", "no rush, next week is ok", "this is Ana from Hilton, need 12", "we ran out, need 10 more asap", "how many slices", "what size is it", "unsliced possible?", "same price if I take 100?", "our cafe needs bread daily", "do you deliver to Saipan?", "how much for 3 cases?", "is this vegan?", "also 10 pita bread", "5 of these and 10 pita", "plus 2 packs of hot dog buns", "we use it for sandwiches"];
for (const [a, isA] of PAIRED) {
  const from = BREADS.find((b) => isA.test(b.name));
  for (const typed of MORE_ABOUT_IT) check(`${typed} (after tapping ${from.name})`, !movedOn(typed, from), "Asks about a bread they still want:");
  for (const typed of [`need 5 ${a} by friday`, `${a} please`, `is ${a} in stock?`]) check(`${typed} (after tapping ${from.name})`, !movedOn(typed, from), "Asks about a bread they just named:");
  for (const typed of [`no ${a}`, `cancel the ${a}`, `forget the ${a}`, `not ${a} anymore`]) check(`${typed} (after tapping ${from.name})`, movedOn(typed, from), "Keeps a bread they turned down:");
  for (const [b, isB] of PAIRED) {
    if (a === b || isB.test(from.name)) continue;
    for (const typed of [`make that 2 cs ${b} only`, `just ${b}`, `actually 10 ${b}`, `${b} instead of ${a}`, `no ${a}, ${b} please`, `forget the ${a}, send ${b}`]) {
      const f = find(typed);
      if ([...f.breads, ...f.near].includes(from)) continue;
      check(`${typed} (after tapping ${from.name})`, movedOn(typed, from), "Doesn't ask whether they still want it:");
    }
  }
}

/* 10x. The lead's second check: a no beats a yes wherever it stands, every way to write an amount is read, and who signed isn't part of the order. */
{
  for (const [i, [a, isA]] of PAIRED.entries()) {
    for (const typed of [`${a} x4`, `${a} qty 12`, `${a} qty: 12`, `${a} quantity 4`, `${a} ea 5`, `${a} x5`, `PO#4471 ${a} 10`, `can you drop 5 cases ${a} tomorrow`, `no ${a} left, send 4`, `no ${a} on the shelf, need 3 cases`, `Hey, could you guys send over a couple cases of ${a} to our restaurant tomorrow morning?`]) pre("amounts", typed, [], [isA]);
    for (const typed of [`2 cs ${a}, deliver to 123 Marine Corps Dr`, `2 cs ${a}. Deliver to 123 Marine Corps Dr, Tamuning`]) pre("an address", typed, [], [isA]);
    for (const typed of [`${a}, no lumpia`, `${a}, no croissants`, `${a}, no paper towels`, `${a} no bagels`]) pre("no something not listed", typed, [], [isA]);
    for (const typed of [`${a} or lumpia`, `${a} or paper towels`]) { pre("or something not listed", typed, [], [isA]); check(typed, /lumpia|paper towels/.test(find(typed).rest ?? ""), "Names what isn't listed:"); }
    for (const typed of [`${a} but not organic`, `${a} but not imported`]) pre("not a word we don't print", typed, [], [isA]);
    for (const [k, [b, isB]] of PAIRED.entries()) {
      if (a === b) continue;
      const [c, isC] = PAIRED[(k + 5) % PAIRED.length] === PAIRED[i] ? PAIRED[(k + 6) % PAIRED.length] : PAIRED[(k + 5) % PAIRED.length];
      for (const typed of [`${a} or ${b} but no ${b}`, `${a} and ${b}, scratch ${b}`, `${a} and ${b}, drop the ${b}`, `${a} and ${b}, no ${b}`, `5 cs ${a}; hold ${b}`, `5 cs ${a} (NOT ${b})`, `${a} w/o ${b}`]) pre("A and B, no B", typed, [isB], [isA]);
      for (const typed of [`no thanks on ${a}, ${b} please`, `not a fan of ${a}. ${b} 5 cases`, `cancel the ${a} keep the ${b}`, `nix the ${a}, double the ${b}`, `hold the ${a}, double the ${b}`, `cancel the ${a}, keep the ${b}`]) pre("no A, B", typed, [isA], [isB]);
      pre("loaded with A", `we're loaded with ${a} so just the ${b}`, [isA], [isB], true);
      { const typed = `${a} and ${b}, just the second one`; typedAll.push(typed); check(typed, !anyRow(find(typed)).some((x) => isA.test(x.name)), "Shows the first one:"); }
      for (const typed of [`4 cs ${a}, 2 cs ${b} -Joe`, `4 cs ${a}, 2 cs ${b} - Joe`, `4 cs ${a}, 2 cs ${b} (Joe @ Proa)`, `4 cs ${a}, 2 cs ${b}. Thanks! -Joe at Proa`, `Mosa's - 4 cs ${a}, 2 cs ${b}`, `P.O. 4471 - 12 bx ${a}, 6 bx ${b}`]) { pre("signed", typed, [], [isA, isB]); check(typed, !find(typed).rest, "The name isn't an item:"); }
      for (const typed of [`${a} 10 ${b} 6`, `${a} qty 5, ${b} qty 6`, `${a} qty 5 ${b} qty 6`, `${a} x3 ${b} x2`]) pre("amounts", typed, [], [isA, isB]);
      for (const typed of [`${a} 3 ${b} 2 ${c} 1`]) pre("amounts", typed, [], [isA, isB, isC]);
      if (c !== a) pre("no B in the middle", `2 cs ${a}, no ${b}, and 2 cs ${c}`, [isB], [isA, isC]);
    }
  }
  const wheatOnes = /wheat|sungrain|roman/i, kinds = [["hamburger buns", /hamburger/i], ["hot dog buns", /hot dog/i], ["dinner rolls", /dinner/i], ["english muffins", /muffin/i], ["japanese pullman", /japanese pullman/i], ["pullman", /pullman/i]];
  for (const [a, isA] of kinds) for (const [b, isB] of kinds) for (const [c, isC] of kinds) {
    if (a === b || b === c || a === c) continue;
    for (const no of ["no wheat: ", "no wheat ", "no whole wheat: ", "without wheat: "]) for (const list of [`${a}, ${b}, ${c}`, `${a}, ${b} and ${c}`]) pre("no kind: list", no + list, [wheatOnes], no.endsWith(": ") ? [isA, isB, isC] : [isA], true);
    for (const typed of [`wheat only: ${a}, ${b}`, `whole wheat only: ${a}, ${b}`, `only wheat: ${a}, ${b}`]) {
      pre("kind only: list", typed, [], [isA, isB], true);
      check(typed, anyRow(find(typed)).every((x) => wheatOnes.test(x.name)), "Only the kind they asked for:");
    }
  }
  for (const [typed, never, want] of [
    ["pullman, not the ones with wheat", /wheat/i, /pullman/i], ["hamburger buns, not the ones with seeds", /seeds|king/i, /hamburger/i], ["loaves, not the ones with raisin", /raisin/i, /pullman/i],
    ["wheat hamburger buns and hamburger buns with seeds, no seeds", /seeds|king/i, /wheat hamburger/i], ["texas toast and wheat bread, no wheat", /wheat/i, /texas/i], ["taro rolls and dinner rolls, no wheat rolls", /wheat/i, /taro/i], ["custard pie and pumpkin pie, no pumpkin", /pumpkin/i, /custard/i],
    ["rolls except taro", /taro/i, /roll/i], ["pies except pumpkin", /pumpkin/i, /custard/i], ["all buns cept brioche", /brioche/i, /bun/i], ["all the buns but the brioche one", /brioche/i, /bun/i], ["all the pies but the pumpkin one", /pumpkin/i, /custard/i],
    ["can you quote a case each of wheat, brioche and king buns", /^$/, /brioche/i], ["can you quote a case each of pumpkin and custard pie", /^$/, /pumpkin/i], ["can you quote a case each of taro, raisin and spanish rolls", /^$/, /spanish/i],
    ["no 28 oz pullman, just 24 oz", /^Pullman$/, /pullman, regular/i], ["no 24 oz texas toast, just 28 oz", /texas toast, regular/i, /^texas toast$/i], ["pullman qty 4 24 oz", /^$/, /pullman, regular/i], ["pullman qty 4 28 oz", /^$/, /^pullman$/i], ["2 boxes hamburger buns", /^$/, /hamburger/i], ["2 bags croutons", /^$/, /croutons/i],
  ]) pre("kinds and sizes", typed, [never], [want]);
  for (const [typed, isIt, lost] of [["wheat only: pita, focaccia", wheatOnes, /./], ["wheat only: pita, hamburger buns", wheatOnes, /pita/], ["wheat only: 5 croutons, 2 dinner rolls", wheatOnes, /croutons/], ["japanese only: pita, pullman", /japanese/i, /pita/]]) {
    const f = find(typed);
    typedAll.push(typed);
    check(typed, anyRow(f).every((b) => isIt.test(b.name)) && lost.test(f.rest ?? (f.line === "We don’t list that here. Ask us." ? f.line : "")), "Only that kind, and the rest is named:");
  }
  if (process.env.PRECHECK) console.log(FAILED);
}

/* 10y. "We're good on A, just B", and "hold the A, double the B", over every pair and both ways round. What the list never prints is a closest match that says so. */
{
  const wheatOnes = (b) => /wheat|roman/i.test(b.name), plainWhite = (b) => /^Pullman(?:, Regular)?$/.test(b.name);
  const isIt = (is) => (typeof is === "function" ? is : (b) => is.test(b.name));
  const swaps = [...PAIRED, ["wheat", wheatOnes], ["white", plainWhite]];
  const enough = ["im good on", "I'm good on", "we're good on", "we're all good on", "we're set on", "we're all set on", "loaded with", "we're loaded with"];
  const drops = ["hold", "cancel", "nix", "drop", "lose", "scratch"], keeps = ["keep", "double", "send", "add"];
  let turn = 0;
  /** Every pair meets every word, and the ways to join them take turns. */
  const next = (ways) => ways[(turn += 1) % ways.length];
  for (const [a, isA] of swaps) for (const [b, isB] of swaps) {
    // The page treats Roman Meal as a wheat bread, the Pullman is the white one, and "no wheat, cream cheese" may be about an allergy.
    if (a === b || (a === "wheat" && b === "roman meal") || (a === "wheat" && b === "cream cheese rolls") || (/^(?:white|pullman)$/.test(a) && /^(?:white|pullman)$/.test(b))) continue;
    turn += 1;
    const typed = [
      ...enough.map((no) => next([`${no} ${a}, just the ${b}`, `${no} ${a} just the ${b}`, `${no} ${a}, just ${b}`, `${no} ${a} just ${b}`, `${no} ${a}, ${b}`, `${no} ${a}, ${b} please`])),
      ...drops.flatMap((no) => keeps.map((yes) => next([`${no} the ${a}, ${yes} the ${b}`, `${no} the ${a} ${yes} the ${b}`, `${yes} the ${b}, ${no} the ${a}`, `${yes} the ${b} ${no} the ${a}`]))),
    ];
    for (const t of typed) {
      typedAll.push(t);
      none(t, (x) => isIt(isA)(x) && !(a === "white" && /wheat/i.test(x.name)), "They turned it down:");
      check(t, anyRow(find(t)).some(isIt(isB)), "Leaves out the one they want:");
    }
  }
  for (const [a, isA] of PAIRED) {
    for (const no of ["no icing", "no glaze", "without icing", "no frosting", "no sugar on top", "no dark crust", "not too dark", "not burnt", "not organic", "without powdered sugar on top", "don't want glaze"]) for (const t of [`${a} ${no}`, `${a}, ${no}`, `${a}, ${no} please`, `10 ${a} but ${no}`]) {
      typedAll.push(t);
      const f = find(t);
      check(t, !f.breads.length && f.near.some((x) => isA.test(x.name)) && f.note?.startsWith(`We can’t tell the “${no}” part from here. Ask us.`), "The closest, and what we can't tell:");
    }
    for (const t of [`${a} no icing, egg allergy`, `${a} no glaze, allergic to milk`, `${a} no icing, no nuts`, `${a} no sugar`]) {
      typedAll.push(t);
      none(t, () => true, "An allergy or a diet keeps its own answer:");
    }
    for (const no of ["not a fan of", "don't like", "we don't want", "no"]) for (const ask of ["what else", "what else do you have?", "anything else?", "any other options?"]) {
      const t = `${no} ${a}, ${ask}`;
      typedAll.push(t);
      none(t, (x) => isA.test(x.name), "They turned it down:");
      check(t, find(t).near.length > 0 && !find(t).breads.length, "Shows the rest of that shelf as closest:");
    }
    for (const t of [`pizza crust and ${a}`, `${a} and pizza crust`]) {
      typedAll.push(t);
      none(t, (x) => x.name === "Pie Crust", "A pie crust isn't a pizza crust:");
      check(t, anyRow(find(t)).some((x) => isA.test(x.name)) && /pizza crust/.test(find(t).rest ?? ""), "Shows the bread, and names the pizza crust:");
    }
    const t = `pizza crust not ${a}`;
    typedAll.push(t);
    check(t, find(t).line === "We don’t list that here. Ask us." && !anyRow(find(t)).length, "Isn't on the list:");
  }
  for (const t of ["sandwich bread thick sliced", "thick sliced sandwich bread", "thick cut sandwich bread", "sandwich loaf, thick sliced", "need thick sandwich bread"]) {
    typedAll.push(t);
    check(t, /^Texas Toast/.test(anyRow(find(t))[0]?.name ?? ""), "Texas Toast first:");
  }
}

/* 10z. "No wheat, white instead", "wheat(no) white(yes)", "white next week, wheat now", over every pair, and a no about bags is about the bags. */
{
  const wheatOnes = (b) => /wheat|roman/i.test(b.name), plainWhite = (b) => /^Pullman(?:, Regular)?$/.test(b.name);
  const isIt = (is) => (typeof is === "function" ? is : (b) => is.test(b.name));
  const swaps = [...PAIRED, ["wheat", wheatOnes], ["white", plainWhite]];
  const later = ["next week", "next month", "later"], now = ["now", "for now", "today"];
  let turn = 0;
  const next = (ways) => ways[(turn += 1) % ways.length];
  for (const [a, isA] of swaps) for (const [b, isB] of swaps) {
    // The page treats Roman Meal as a wheat bread, the Pullman is the white one, and "no wheat, cream cheese" may be about an allergy.
    if (a === b || (a === "wheat" && b === "roman meal") || (a === "wheat" && b === "cream cheese rolls") || (/^(?:white|pullman)$/.test(a) && /^(?:white|pullman)$/.test(b))) continue;
    turn += 1;
    const typed = [
      `no ${a}, ${b} instead`, `no ${a}, ${b} instead please`, `no ${a}, 5 ${b} instead`, `no ${a}, 10 packs ${b} instead please`,
      `${a}(no) ${b}(yes)`, `${b} (yes), ${a} (no)`, `${a}: no ${b}: yes`, `${a} no ${b} yes`,
      ...later.flatMap((l) => now.map((n) => next([`${a} ${l}, ${b} ${n}`, `${b} ${n}, ${a} ${l}`, `${b} ${n} and ${a} ${l}`, `need ${b} ${n}, ${a} ${l} please`]))),
    ];
    for (const t of typed) {
      typedAll.push(t);
      none(t, (x) => isIt(isA)(x) && !(a === "white" && /wheat/i.test(x.name)), "They turned it down:");
      check(t, anyRow(find(t)).some(isIt(isB)), "Leaves out the one they want:");
    }
    for (const no of [next(["no bags", "no boxes", "no labels", "no lids"]), next(["no napkins", "no twist ties", "no plastic bags", "no trays please"])]) {
      const plain = `${a} and ${b}`, t = `${plain}, ${no}`;
      typedAll.push(t);
      // Croutons and Bread Crumbs print "16 oz bag", so "no bags" turns those down.
      const bagged = /no bags/.test(t) && anyRow(find(plain)).some((x) => /bag/.test(x.pack));
      check(t, names(anyRow(find(t))) === names(anyRow(find(plain)).filter((x) => !(bagged && /bag/.test(x.pack)))) && (bagged || find(t).line === find(plain).line), "A no about packing changes nothing:");
    }
  }
  for (const [a, isA] of [["raisin bread", /raisin loaf/i], ["raisin loaf", /raisin loaf/i], ["sourdough", /sourdough/i], ["wheat bread", /wheat/i]]) for (const t of [`${a} not sliced`, `${a}, not sliced please`]) {
    typedAll.push(t);
    check(t, !find(t).breads.length && find(t).near.some((x) => isA.test(x.name)) && find(t).note?.startsWith("We can’t tell the “not sliced” part from here."), "The closest, and what we can't tell:");
  }
  for (const t of ["raisin roll not sliced", "raisin rolls, not sliced"]) { typedAll.push(t); none(t, (x) => x.name === "Raisin Roll", "It's listed as sliced:"); }
  for (const t of ["pullman not sliced", "texas toast, not sliced", "japanese pullman not sliced"]) { typedAll.push(t); check(t, anyRow(find(t)).length > 0 && anyRow(find(t)).every((x) => /not sliced/.test(x.pack)), "The uncut one:"); }
  for (const t of ["bread w/ seeds", "bread with seeds", "seeded bread", "rolls with seeds"]) { typedAll.push(t); check(t, anyRow(find(t))[0]?.name === "Hamburger Buns with Seeds", "The one named with seeds first:"); }
}

/* 10za. The lead's third check: "last time A, this time B", "besides A we also need B", "B if no A". And every way to turn one down, letter by letter, as the page shows it. */
{
  const isIt = (is) => (typeof is === "function" ? is : (b) => is.test(b.name));
  const swaps = [...PAIRED, ["wheat", (b) => /wheat|roman/i.test(b.name)], ["white", (b) => /^Pullman(?:, Regular)?$/.test(b.name)]];
  const kindOnly = (x) => /^(?:white|wheat)$/.test(x);
  for (const [a, isA] of swaps) for (const [b, isB] of swaps) {
    if (a === b || (a === "wheat" && /^(?:roman meal|cream cheese rolls)$/.test(b)) || (/^(?:white|pullman)$/.test(a) && /^(?:white|pullman)$/.test(b))) continue;
    for (const t of [`last time ${a}, this time ${b}`, `last week 2 cs ${a}, this week 3 cs ${b}`, `${a} last time, ${b} this time`, `do not include ${a} with my ${b}`, `the customers dont like ${a}, send ${b}`, `nobody buys ${a}, send ${b}`, `2 cs ${b}. no ${a}`, `${b}. skip the ${a}`, `cancel ${a}. keep ${b}`, `${a}, no longer needed. 5 cs ${b}`, `${a} not needed. 5 cs ${b}`, `5 cs ${b}. ${a} later`, `5 cs ${b}, ${a} next week`, `we got ${a} last week so this week only ${b}`, `got ${a}, wanted ${b}`, `you sent ${a}, we ordered ${b}`, `yes to ${b}, no to ${a}`, `switch from ${a} to ${b}`, `send ${b}. not the ${a} one`, `no problem if out of ${a}, 2 cs ${b} is fine`]) {
      typedAll.push(t);
      none(t, (x) => isIt(isA)(x) && !(a === "white" && /wheat/i.test(x.name)), "They turned it down:");
      // Texas Toast is a white bread, so "texas toast. no white" can't be told.
      if (!(a === "white" && /\. (?:no|not|skip) (?!longer)/.test(t))) check(t, anyRow(find(t)).some(isIt(isB)), "Leaves out the one they want:");
    }
    for (const t of [`besides ${a} we also need ${b}`, `besides ${a} we need ${b} too`, `${a} if you have it, if not ${b}`, ...(!kindOnly(a) || kindOnly(b) ? [`${b} if no ${a}`] : []), `not a huge order, just 2 cs ${a} and 1 ${b}`]) {
      typedAll.push(t);
      check(t, [isA, isB].every((is) => anyRow(find(t)).some(isIt(is))), "Both are wanted:");
    }
    const t = `besides ${a} what do you have`;
    typedAll.push(t);
    none(t, isIt(isA), "They have it already:");
  }
  for (const [t, never] of [["dinner rolls if no wheat", /wheat/i], ["hamburger buns if no seeds", /seeds|king/i], ["rolls if no butter", /butter/i], ["buns if there's no sesame", /./]]) { typedAll.push(t); none(t, (x) => never.test(x.name), "It may be about what's in them:"); }
  for (const [t, only] of [["5 cs pullman 24z", /24 oz/], ["pullman 280z", /28 oz/], ["texas toast 28z", /28 oz/]]) { typedAll.push(t); check(t, anyRow(find(t)).length > 0 && anyRow(find(t)).every((x) => only.test(x.pack)), "z is oz:"); }
  for (const [a, isA] of PAIRED) {
    for (const t of [`dont want to run out of ${a} this weekend`, `we dont have any ${a} left for the weekend`]) { typedAll.push(t); check(t, anyRow(find(t)).some(isIt(isA)), "An ordinary order:"); }
    for (const t of [`other bread than ${a}`, `any other bread than ${a}`, `another bread than ${a}`, `other breads besides ${a}`, `any other kind than ${a}`]) { typedAll.push(t); none(t, isIt(isA), "Anything but this:"); check(t, anyRow(find(t)).length > 0, "The rest of the kind:"); }
  }
  for (const [i, [a, isA]] of PAIRED.entries()) for (const [j, [b, isB]] of PAIRED.entries()) {
    const [c, isC] = PAIRED[(j + 3) % PAIRED.length], t = `${a}, no ${b}, plus ${c}`;
    if (i === j || a === c || [isA, isC].some((is) => BREADS.some((x) => isIt(is)(x) && isIt(isB)(x)))) continue;
    typedAll.push(t);
    none(t, isIt(isB), "They turned it down:");
    check(t, [isA, isC].every((is) => anyRow(find(t)).some(isIt(is))), "Both are wanted:");
  }
  for (const [t, never] of [["other buns than brioche", /brioche/i], ["other loaf than pullman", /pullman/i], ["other wheat bread than pullman", /pullman/i], ["other rolls than taro", /taro/i], ["other sweet rolls than cinnamon", /cinnamon/i]]) { typedAll.push(t); none(t, (x) => never.test(x.name), "Anything but this:"); check(t, anyRow(find(t)).length > 0, "The rest of the kind:"); }
  // Lists that only look like the ones above.
  for (const [t, ...each] of [["pita, focaccia next week", /pita/i, /focaccia/i], ["5 cs pita, 3 cs focaccia next week", /pita/i, /focaccia/i], ["5 cs pita and focaccia next week", /pita/i, /focaccia/i], ["got 5 cs pita, need 3 more", /pita/i], ["we got pita last week and need more", /pita/i]]) { typedAll.push(t); check(t, each.every((is) => anyRow(find(t)).some((x) => is.test(x.name))), "Both are wanted:"); }
  // "Pita no pita focaccia": nothing between them, and still a no.
  for (const [a, isA] of PAIRED) for (const [b] of PAIRED) for (const no of ["no X", "not X", "skip the X", "minus X", "without X", "hold the X", "dont want X", "forget the X", "cancel X", "X is out", "leave out the X", "no more X"]) {
    if (a === b) continue;
    for (const t of [`${a} ${no.replace("X", a)} ${b}`]) {
      typedAll.push(t);
      none(t, isIt(isA), "They turned it down:");
    }
  }
}

/* 10zb. The lead's fourth check: "swap B in for the A", "A - 0", "why is there no B", and a no about something the list doesn't have. */
{
  const isIt = (is) => (typeof is === "function" ? is : (b) => is.test(b.name));
  const swaps = [...PAIRED, ["wheat", (b) => /wheat|roman/i.test(b.name)], ["white", (b) => /^Pullman(?:, Regular)?$/.test(b.name)]];
  for (const [i, [a, isA]] of swaps.entries()) {
    for (const [j, [b, isB]] of swaps.entries()) {
      if (a === b || (a === "wheat" && /^(?:roman meal|cream cheese rolls)$/.test(b)) || (/^(?:white|pullman)$/.test(a) && /^(?:white|pullman)$/.test(b))) continue;
      const [c, isC] = PAIRED[(i + j) % PAIRED.length], apart = ![a, b].includes(c) && !BREADS.some((x) => isIt(isC)(x) && isIt(isA)(x));
      for (const t of [
        `swap ${b} in for the ${a}`, `swap in ${b} for ${a}`, `sub in ${b} for ${a}`, `switch ${b} in for ${a}`, `swap 2 cs ${b} in for the ${a} please`, `swap 2 cs ${a} for 2 cs ${b}`,
        `substitute ${a} with ${b}`, `sub ${a} with ${b}`, `swap ${a} for ${b}`, `replace ${a} with ${b}`, `substitute ${b} for ${a}`, `sub ${b} for ${a}`, `not ${a} but ${b}`, `2 cs ${a}, scratch the ${a}, get ${b} instead`,
        `already have ${a}. looking for ${b}`, `${a} is a no this week, 3 cs ${b}`, `${a} not today, 2 cs ${b}`, `${a} can wait, ${b} 5 cs friday`, `${a} - 0, ${b} - 3`,
        ...(apart ? [`2 cs ${c}, swap ${b} in for the ${a}`, `${b} - 2, ${a} - 0, ${c} - 3`] : []),
      ]) {
        typedAll.push(t);
        none(t, (x) => isIt(isA)(x) && !(a === "white" && /wheat/i.test(x.name)), "They turned it down:");
        check(t, anyRow(find(t)).some(isIt(isB)), "Leaves out the one they want:");
      }
      for (const t of [`2 cs ${a}, 3 cs ${b}, no chicken`, `${a} and ${b}, no rye`, `2 cs ${a}, 1 cs ${b}, skip the fries`, `need sum ${a} n ${b} 4 da weekend`]) {
        typedAll.push(t);
        // "White and hot dog buns" may be the white hot dog buns.
        check(t, [isA, isB].every((is) => anyRow(find(t)).some(isIt(is))) || (a === "white" && b === "hot dog buns" && / n /.test(t) && anyRow(find(t)).some(isIt(isB))), "Both are wanted:");
      }
      typedAll.push(`86 list: ${a}, ${b}`);
      none(`86 list: ${a}, ${b}`, () => true, "Turned down, all of it:");
    }
    for (const t of [`why is there no ${a}`, `how come no ${a}`, `why don't you have ${a} anymore?`, ...(a === "wheat" ? [] : [`you have no ${a}?`, `you don't have any ${a}?`]), `${a} please, don't be late`, `${a} fresh, never frozen`, `${a} fresh, please dont be late`]) {
      typedAll.push(t);
      check(t, anyRow(find(t)).some(isIt(isA)), "It's what they want:");
    }
    typedAll.push(`86 list: salmon, ${a}`);
    none(`86 list: salmon, ${a}`, isIt(isA), "They turned it down:");
  }
  for (const t of ["no brioche, just brioche buns", "no pandesal, just pan de sal", "no croutons, only croutons", "you have no wheat?", "you have no seeds?", "why no seeds", "pita, no milk", "im celiac, pita, no rye", "wheat allergy, white, no rye", "how come no gluten free pita", "dont swap pita in for the focaccia"]) { typedAll.push(t); none(t, () => true, "Nothing they can be sure of:"); }
  for (const [t, only] of [["no buns, just hot dog buns", /hot dog/i], ["no buns, just brioche", /brioche/i], ["no rolls, just taro rolls", /taro/i], ["japanese pullman but only the uncut one", /uncut/i], ["instead of the large pan de leche can you do the small", /leche, small/i], ["swap our wheat hot dog buns for the white", /^Hot Dog/]]) { typedAll.push(t); check(t, anyRow(find(t)).length > 0 && anyRow(find(t)).every((x) => only.test(x.name)), "Only that one:"); }
}

/* 10zc. Typed one letter at a time: no step towards a name says it wasn't found, and a bread stays once it's there. A no still takes it away at once. */
{
  const steps = (text) => [...text].map((_, i) => text.slice(0, i + 1).trim());
  for (const [text, item] of [...BREADS.flatMap((b) => [[b.name, b], [b.name.toLowerCase().replace(/,/g, ""), b]]), ...["loaves", "buns", "rolls", "pita & focaccia", "sweet", "croutons", "pies", "burger buns", "dinner rolls", "english muffins", "wheat bread", "white bread", "sandwich bread", "pandesal", "roman meal", "pita, hamburger buns"].map((t) => [t, null])]) {
    let there = false;
    for (const step of steps(text)) {
      const f = soFar(step, find), rows = f ? anyRow(f) : [], has = item ? rows.includes(item) : rows.length > 0;
      count += 1;
      if (!rows.length || (there && !has)) wrong.push(`Lost on the way to “${text}”: ${step}`);
      there ||= has;
    }
    count += 1;
    if (!there) wrong.push(`Never there: ${text}`);
  }
  for (const [a, isA] of PAIRED) for (const [b] of PAIRED) for (const no of ["no X", "not X", "skip the X", "minus X", "without X", "hold the X", "dont want X", "forget the X", "cancel X", "X is out", "leave out the X", "no more X"]) {
    const said = no.replace("X", a);
    for (const t of a === b ? [`${a} ${said}`, `${a}, ${said}`] : [`${b}, ${said}`, `${a} ${said}, ${b}`]) {
      const f = soFar(t, find);
      searchedNo += 1;
      count += 1;
      if (f && anyRow(f).some((x) => isA.test(x.name))) { shownAnyway += 1; wrong.push(`Still there after the no: ${t}`); }
    }
  }
  for (const t of ["wheat allergy", "gluten free", "pita, nut allergy"]) { count += 1; if (!/^We can’t tell/.test(soFar(t, find)?.line ?? "")) wrong.push(`An allergy never waits: ${t}`); }
}

/* 10zd. Size limits, the size after a no, and small talk around an order. Each search shows exactly these rows. */
{
  const names = (text) => { const f = find(text); return anyRow(f).map((b) => b.name).sort().join(" | "); };
  const PLAIN_PULLMANS = ["Pullman, Regular", "Pullman", "Japanese Pullman", "Japanese Pullman, Half Loaf", "Japanese Pullman, Uncut"], TOASTS = ["Texas Toast, Regular", "Texas Toast", "Texas Toast, Uncut Loaf"];
  const SIXES = BREADS.filter((b) => b.group === "buns" && /6 to a pack/.test(b.pack)).map((b) => b.name);
  for (const [texts, want] of [
    [["hamburger buns, max 4 inches", "hamburger buns, max four inches", "hamburger buns 4 inches max"], ["Hamburger Buns", "Hamburger Buns with Seeds", "Wheat Hamburger Buns"]],
    [["buns, no fewer than six per pack", "buns, at least 6 per pack", "buns with at least six in a pack", "buns, 6 or more per pack", "buns, 6 per pack minimum"], SIXES],
    [["buns, max 4 per pack", "buns, no more than four per pack", "buns, 4 per pack max"], ["King Hamburger Buns", "Brioche Buns", "King Sweet Buns"]],
    [["pullman 28 oz or bigger", "pullman at least 28 oz", "pullman 24oz is too small, send the 28oz", "the 24 oz pullman is too small send 28", "20 pullman no 24oz 28oz only", "no more 24 oz, go with the 28 oz pullman", "cancel the pullman 24 oz, add the 28 oz", "pullman no wheat 28 oz", "no wheat 28 oz pullman"], ["Pullman"]],
    [["texas toast 24oz is too small, send the 28oz", "texas toast no uncut 28 oz"], ["Texas Toast"]],
    [["no 16oz wheat bread 28oz"], ["Wheat Bread"]],
    [["pan de leche large is too big, send the small"], ["Pan de Leche, Small"]],
    [["buns no regular hamburger buns", "buns, no plain hamburger buns"], BREADS.filter((b) => b.group === "buns" && b.name !== "Hamburger Buns").map((b) => b.name)],
    [["hamburger buns, no regular ones"], ["Hamburger Buns with Seeds", "King Hamburger Buns", "Wheat Hamburger Buns"]],
    [["hot dog buns, no regular hot dog buns"], ["Wheat Hot Dog Buns"]],
    [["japanese pullman, no regular japanese pullman"], ["Japanese Pullman, Half Loaf", "Japanese Pullman, Uncut", "Wheat Japanese Pullman", "Wheat Japanese Pullman, Half Loaf"]],
    [["hamburger buns no wheat 12 oz"], ["Hamburger Buns"]],
    [["burger buns no wheat 4 pack"], ["King Hamburger Buns", "Brioche Buns", "King Sweet Buns"]],
    [["hamburger buns no king 6 pack", "send hamburger buns, NOT the king ones, those are too big"], ["Hamburger Buns", "Hamburger Buns with Seeds", "Wheat Hamburger Buns"]],
    [["hamburger buns no seeds 6 pack"], ["Hamburger Buns", "Wheat Hamburger Buns"]],
    [["10 pullman no wheat 5 texas toast", "pullman no wheat five texas toast"], [...PLAIN_PULLMANS, ...TOASTS]],
    [["Hafa adai! We are opening a cafe in Hagatna and looking for a bread supplier. We need sourdough, brioche buns and focaccia. Can you send a price list?"], ["Sourdough Loaf", "Brioche Buns", "Focaccia"]],
    [["looking for a bakery to supply pita bread", "is pita on the shelf today", "ran out of pita need 10 packs", "no pullman 24 oz, pita please"], ["Pita Bread"]],
    [["I don't want sourdough, what other loaves do you have"], BREADS.filter((b) => b.group === "loaves" && b.name !== "Sourdough Loaf" && !/Croutons|Crumbs|Butter Toast/.test(b.name)).map((b) => b.name)],
    [["instead of brioche what burger bun do you recommend"], ["Hamburger Buns", "Hamburger Buns with Seeds", "King Hamburger Buns", "Wheat Hamburger Buns", "King Sweet Buns"]],
    [["white bread but not pullman"], TOASTS],
    [["pullman but unsliced"], ["Japanese Pullman, Uncut"]],
    [["japanese pullman whole loaf sliced"], ["Japanese Pullman", "Wheat Japanese Pullman"]],
    [["pitax10 pandesalx5"], ["Pita Bread", "Pan de Sal"]],
    [["ran out of pandesal need 10 packs", "just 2 dozen pan de sal for now please"], ["Pan de Sal"]],
    [["cancel spanish rolls 4 pack, add single ones", "no spanish roll 4 pack, singles only"], ["Spanish Roll"]],
  ]) for (const text of texts) {
    typedAll.push(text);
    count += 1;
    const got = names(text), right = [...want].sort().join(" | ");
    if (got !== right) wrong.push(`${text}: ${got || "nothing"}, not ${right}`);
  }
  for (const text of ["ran out of pandesal need 10 packs", "Just 2 dozen taro rolls for now please"]) { count += 1; if (!/^\d+ items?$/.test(find(text).line)) wrong.push(`Not only the closest: ${text}`); }
  for (const [a, isA] of PAIRED) for (const frame of ["just 2 dozen X for now please", "2 dozen X for now", "is X on the shelf today", "we dont have any more X can we get 3 cases", "ran out of X need 10 packs", "at least 6 packs of X", "looking for a supplier for X", "at least 20 lb of X"]) {
    const text = frame.replace("X", a);
    typedAll.push(text);
    count += 1;
    if (!anyRow(find(text)).some((b) => isA.test(b.name))) wrong.push(`Small talk lost it: ${text}`);
  }
  for (const [a, isA] of PAIRED) for (const [b, isB] of PAIRED) if (a !== b) for (const text of [`${b} no ${a} 5 ${b}`, `instead of ${a}, ${b}`, `${a} are too big, send ${b}`]) {
    typedAll.push(text);
    count += 1;
    const rows = anyRow(find(text));
    if (rows.some((x) => isA.test(x.name) && !isB.test(x.name))) wrong.push(`Turned down, but shown: ${text}`);
  }
}

/* 10ze. "Still asking about ...?" before Preview: when their words turn down the exact row they tapped, or move on. Not when they still want it. */
{
  const row = (name) => BREADS.find((b) => b.name === name);
  const t = (name, text, want) => { count += 1; if (movedOn(text, row(name)) !== want) wrong.push(`${want ? "Should ask" : "Shouldn't ask"} (${name}): ${text}`); };
  const TAPPED = [["Pita Bread","pita","focaccia"],["Focaccia","focaccia","pita"],["Brioche Buns","brioche","hot dog buns"],["Taro Rolls","taro rolls","pan de sal"],["Pan de Sal","pan de sal","cinnamon rolls"],["Sourdough Loaf","sourdough","croutons"],["Texas Toast","texas toast","pullman"],["Pullman","pullman","texas toast"],["Croutons","croutons","bread crumbs"],["Bread Crumbs","bread crumbs","croutons"],["Wheat Bread","wheat bread","white bread"],["Hamburger Buns","hamburger buns","brioche"],["Spanish Roll, 4-pack","spanish rolls","taro rolls"],["Cinnamon Rolls","cinnamon rolls","turnovers"],["Pumpkin Pie","pumpkin pie","custard pie"],["Japanese Pullman, Half Loaf","japanese pullman","sourdough"],["English Muffin, Wheat","english muffins","pita"],["King Hamburger Buns","king hamburger buns","hot dog buns"]];
  for(const [row,x,y] of TAPPED){
   for(const f of ["I don't want X anymore","forget X. I need 2 Y","forget the X, I need 2 Y","never mind the X, 2 cases Y","nevermind X, 2 cases of Y","actually I want the Y instead","actually Y instead","not this one, do you have Y?","I changed my mind, how do I open an account instead?","we no longer need the X","X but Y instead"])t(row,f.replace("X",x).replace("Y",y),true);
   for(const f of ["can I get X instead","2 cases of X for Friday","how much is this one","how much is this one?","can I get 2 of these","is this in stock?","when can you deliver this","do you have X","2 cases for Friday please","can we get this by Friday","I changed my mind, I do want the X","don't forget the X"])t(row,f.replace("X",x),false);}
  const SIZED = [["Pullman","28 oz","24 oz"],["Pullman, Regular","24 oz","28 oz"],["Texas Toast","28 oz","24 oz"],["Wheat Bread","28 oz","16 oz"],["Wheat Bread, Regular","16 oz","28 oz"],["Pan de Leche, Large","large","small"],["Pan de Leche, Small","small","large"],["Spanish Roll, 4-pack","4 pack","single"],["Hamburger Buns","6 pack","4 pack"]];
  for(const [row,a,o] of SIZED){for(const f of ["no A, just the O","no A please","not the A, the O","I want the O instead","the A is too much, send the O"])t(row,f.replace("A",a).replace("O",o),true);for(const f of ["can I get the A","2 of the A please","just the A","no O, just the A"])t(row,f.replace("A",a).replace("O",o),false);}
  for(const [row,text,w] of [["Pullman","can I get the 24 oz",true],["Pan de Leche, Large","can I get the small",true],["Japanese Pullman, Half Loaf","no half, whole loaf please",true],["Texas Toast, Uncut Loaf","no uncut please",true],["Pumpkin Pie","can I get the 9 inch",false]])t(row,text,w);
}

/* 10zf. A bread that isn't on the list, turned down beside one that is: they see what they'd see without it. */
{
  const shown = (text) => anyRow(find(text)).map((b) => b.name).join(" | ");
  for (const want of ["wheat bread", "pita", "taro rolls"]) for (const not of ["hoagie rolls", "hoagies", "sub rolls", "sandwich rolls", "kaiser rolls", "kaisers", "baguettes", "ciabatta", "english muffins", "burger buns"]) for (const frame of ["W, no N", "already have N. looking for W", "swap W in for the N", "W y N n", "W x N"]) {
    const text = frame.replace("W", want).replace("N", not);
    typedAll.push(text);
    count += 1;
    if (shown(text) !== shown(want)) wrong.push(`${text}: ${shown(text) || "nothing"}`);
  }
  for (const [text, want] of [["2 dz pita scratch that 3 dz hamburger buns", "hamburger buns"], ["2 cs pita, scratch that, 3 cs focaccia", "focaccia"]]) { count += 1; if (shown(text) !== shown(want)) wrong.push(`${text}: ${shown(text)}`); }
}

/* 10zg. Seven everyday orders that turn a bread down. Whether it's on the list or not, what they do want is shown, and nothing else. */
{
  const rows = (text) => anyRow(find(text)).map((b) => b.name);
  const [wheat, burger, focaccia] = ["wheat bread", "hamburger buns", "focaccia"].map(rows);
  for (const not of ["dinner rolls", "pita", "bagels", "donuts", "hoagie rolls", "sub rolls", "conchas", "churros", "panettone", "garlic knots", "cornbread", "potato rolls", "lobster rolls", "rye bread", "moonpies", "zeppolas"]) for (const [text, want] of [
    [`wheat bread but please do not include ${not}`, wheat],
    [`${not} is a no this week, 3 cs wheat bread`, wheat],
    [`hold off on ${not} til the new year. wheat bread x4`, wheat],
    [`my other guy brings the ${not}, i need wheat bread`, wheat],
    [`10 wheat bread no ${not} 5 hamburger buns`, [...wheat, ...burger]],
    [`${not} can wait, wheat bread 5 cs friday`, wheat],
    [`5 wheat bread 3 focaccia 0 ${not}`, [...wheat, ...focaccia]],
  ]) {
    typedAll.push(text);
    count += 1;
    const got = rows(text).sort().join(" | "), right = [...want].sort().join(" | ");
    if (got !== right) wrong.push(`${text}: ${got || "nothing"}`);
  }
  // A slip for one of ours, another name for one, and anything about food keep their caution.
  const cinnamon = (b) => /cinnamon/i.test(b), frank = (b) => /hot dog/i.test(b);
  for (const [text, is] of [["rolls no kinnamon", cinnamon], ["rolls, no cinnomon rolls", cinnamon], ["buns no frankfurters", frank], ["buns, no wiener buns", frank]]) { count += 1; if (rows(text).some(is)) wrong.push(`Turned down, but shown: ${text}`); }
  for (const text of ["wheat bread no nut bread", "wheat bread, gluten allergy, no bagels", "wheat bread no egg bread", "no rye bread im allergic to rye, wheat bread"]) { count += 1; if (!/^We can’t tell/.test(find(text).line)) wrong.push(`Lost its caution: ${text}`); }
}

/* 10zh. A pack they turn down is never on the page, however they say the count, never while it's typed, and never on a message. How many they want is another matter. */
{
  // The 4-packs have the count in their names, so a no to it there says two things at once.
  const packed = BREADS.filter((b) => / to a pack/.test(b.pack) && !/4-pack/.test(b.name));
  for (const b of packed) {
    const n = /(\d+) to a pack/.exec(b.pack)[1], name = b.name.toLowerCase().replace(/,/g, "");
    for (const no of [`no ${n} pc`, `no ${n} pcs`, `no ${n}pcs`, `no ${n} pieces`, `not the ${n} piece`, `no ${n} count`, `no ${n} to a pack`, `without the ${n} pack`, `no ${n} pc per bag`, `no ${n} pcs per bag`, `no ${n} to a bag`, `no ${n} a bag`, `no more ${n} per bag`, `no ${n} in a pack`, `no ${n}/bag`, `no bags of ${n}`, `no ${n}-count`]) {
      const typed = `${name} ${no}`;
      typedAll.push(typed);
      none(typed, (x) => new RegExp(`\\b${n} to a pack`).test(x.pack), `Turned down ${n} to a pack:`);
      count += 2;
      if (!refuses(typed, b)) wrong.push(`Could go on a message: ${typed}`);
      if ((soFar(typed)?.breads ?? []).includes(b)) wrong.push(`Shown while typing: ${typed}`);
    }
    const typed = `${n} pcs ${name}`;
    typedAll.push(typed);
    check(typed, anyRow(find(typed)).includes(b) && !refuses(typed, b), "That's how many they want:");
  }
  for (const typed of ["raisin roll no 12 pieces", "rolls no 12 pcs"]) none(typed, (b) => /12 pieces/.test(b.pack), "Turned down 12 pieces:");
}

/* 10zi. One bread by itself after a "no" and a comma is wanted. A list there, or only a kind, can be read two ways: the page asks, and shows none of it until they say. */
{
  const rows = (text) => anyRow(find(text)).map((b) => b.name).sort().join(" | ");
  for (const [text, same] of [["pita, no focaccia, croutons", "pita and croutons"], ["wheat bread, no pita, focaccia", "wheat bread and focaccia"], ["no taro, our customers hate it, 5 pan de sal", "pan de sal"], ["no brioche because it goes stale, hamburger buns", "hamburger buns"], ["taro x, pan de sal 2 cs", "pan de sal"], ["cut the taro, 3 cs pan de sal", "pan de sal"], ["no need taro, pan de sal lang", "pan de sal"], ["hamburger buns, no hot dog buns because we have enough, and pita", "hamburger buns and pita"], ["brioche sliders", "brioche buns for sliders"], ["is there no more taro?", "taro rolls"]]) {
    typedAll.push(text);
    check(text, rows(text) === rows(same) && !find(text).either, `The same breads as “${same}”:`);
  }
  for (const [text, held, list] of [["pita, no focaccia, croutons and taro rolls", /^(?:Focaccia|Croutons|Taro)/, "croutons and taro rolls"], ["pan de sal, no Spanish rolls, and taro rolls", /^(?:Spanish|Taro)/, "taro rolls"], ["buns, no brioche, king", /Brioche|King/, "king"], ["rolls, no taro, raisin", /Taro|Raisin/, "raisin"]]) {
    const { either } = find(text);
    typedAll.push(text);
    none(text, (b) => held.test(b.name), "Shown before they said:");
    check(text, either?.what === list && !find(either.yes).either && !find(either.no).either && rows(either.no) === rows(text) && rows(either.yes) !== rows(text), "It asks once, and either answer settles it:");
  }
  for (const text of ["rolls no milc", "rolls no porck", "rolls no egss", "no wheat because my son is sick, pita"]) check(text, !anyRow(find(text)).length && /^We can’t tell/.test(find(text).line), "As careful as the word it means:");
}

/* 10u. A complaint nobody taught the search. What it's about never stands in the list beside the rest of the order. */
const COMPLAINTS = ["is overkill", "are too soft for us", "was a flop", "cost too much", "went stale", "sat on the shelf", "got sent back", "need not apply", "didn't sell", "won't work", "we have plenty of", "make people mad", "can stay there"];
const ABOUT = [["wheat", (b) => /wheat/i.test(b.name)], ["king size", (b) => /king/i.test(b.name)], ["the japanese ones", (b) => /japanese/i.test(b.name)], ["taro", (b) => /taro/i.test(b.name)], ["brioche", (b) => /brioche/i.test(b.name)], ["the uncut one", (b) => /uncut/i.test(b.name)], ["raisin", (b) => /raisin/i.test(b.name)], ["the 28 oz", (b) => /28 oz/.test(b.pack)], ["the ones with seeds", (b) => /seeds/i.test(b.name)], ["the spanish one", (b) => /spanish/i.test(b.name)]];
for (const kind of ["hamburger buns", "rolls", "loaves", "buns", "bread", "pullman", "english muffins", "20 packs of dinner rolls"]) for (const [what, is] of ABOUT) for (const bad of COMPLAINTS) {
  for (const typed of [`${kind}, ${what} ${bad}`, `${what} ${bad}. need ${kind}`]) {
    typedAll.push(typed);
    none(typed, is, `Complained about ${what}:`);
  }
}

/* 10r. Questions joined two and three deep. They end, and a bread in one of them is still there. */
for (const a of ["are you open sunday", "can we pick up at the mall", "do you deliver to Tumon", "do you have brioche", "is the bakery open"]) for (const b of ["you deliver on friday", "we can pick up pita", "there are pies left", "I should call first"]) for (const join of ["or if", "and if", "if not", "whether", "do you know if"]) for (const typed of [`can you tell me ${a} ${join} ${b}`, `${a} ${join} ${b} ${join} ${a}`, `do you know if ${a} ${join} ${b} or if you have croutons`]) {
  typedAll.push(typed);
  const f = find(typed);
  count += 1;
  if (!f.line) wrong.push(`No answer: ${typed}`);
}

/* 16. If the search ever breaks, the page gets an answer it can show, and their words are still theirs to send. */
{
  const broken = await build({
    stdin: { contents: `export { loadSearch } from "./find";`, resolveDir: here, loader: "ts" },
    bundle: true, write: false, format: "esm", platform: "node",
    plugins: [{ name: "broken", setup: (b) => { b.onLoad({ filter: /american-bakery\/search\.ts$/ }, () => ({ contents: `export const find = (q) => { if (q === "deep") return find(q) + 1; throw new Error("broken on purpose"); };`, loader: "ts" })); } }],
  });
  const { loadSearch } = await import(`data:text/javascript;base64,${Buffer.from(broken.outputFiles[0].text).toString("base64")}`);
  const safe = await loadSearch();
  for (const typed of ["10 pita", "deep"]) {
    count += 1;
    const f = safe(typed);
    if (!/Ask us/.test(f.line) || !f.unsure || f.breads.length || f.near.length) wrong.push(`A broken search should say to ask: ${JSON.stringify(f)}`);
  }
}

/* 10e. "No wheat X, regular only": the name carries over, and they see that bread and nothing of another kind. */
for (const [want, no, gone] of [
  ["Hot Dog Buns", "wheat", "Wheat Hot Dog Buns"],
  ["Hamburger Buns", "wheat", "Wheat Hamburger Buns"],
  ["Japanese Dinner Roll", "wheat", "Wheat Dinner Roll"],
  ["English Muffin, Regular", "wheat", "English Muffin, Wheat"],
  ["Pullman, Regular", "28 oz", "Pullman"],
  ["Pullman", "24 oz", "Pullman, Regular"],
  ["Texas Toast", "24 oz", "Texas Toast, Regular"],
  ["Pan de Leche, Small", "large", "Pan de Leche, Large"],
  ["Hamburger Buns", "seeded", "Hamburger Buns with Seeds"],
]) {
  const said = { "English Muffin, Regular": "english muffins", "Japanese Dinner Roll": "dinner rolls", "Texas Toast": "texas toast" }[want] ?? want.toLowerCase().replace(/, .*/, "");
  const group = BREADS.find((b) => b.name === want).group;
  const other = { "28 oz": "24 oz", "24 oz": "28 oz", large: "small" }[no] ?? "regular";
  for (const typed of [`no ${no} ${said}, ${other} only`, `no ${no} ${said}, just ${other}`, `${said}, no ${no}`, `${said}, ${other} only, no ${no}`, `not the ${no} ${said}, the ${other} ones please`]) {
    typedAll.push(typed);
    const f = find(typed), shown = [...f.breads, ...f.near];
    check(typed, !shown.some((b) => b.name === gone || (b.group !== group && !b.name.toLowerCase().includes(said))) && (!shown.length || shown.some((b) => b.name === want)), `Wants ${want}, not ${gone}:`);
  }
}

/* 11. Odd characters and words. */
const ODD = ["🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷", "%", "(((", "\\", "[", "*", "+", "?", "$&", "\n\n", "constructor", "__proto__", "toString", "hasOwnProperty", "valueOf", "hello", "the", "a", "x", "1", "and", "or", "no", "don't", "keep the out", "a".repeat(3000), "🍞".repeat(1500), "bread ".repeat(500), "1 ".repeat(1500), "no ".repeat(1000), "食".repeat(3000)];
for (const odd of ODD) {
  for (const typed of [odd, `pan de sal ${odd}`, `${odd} pan de sal`, `${odd}, 3 cases of croutons`]) {
    typedAll.push(typed);
    let f;
    // Time spent on it, not time waited. A busy machine can still slow one down, so a slow one gets a second try.
    let took = 0;
    for (let tries = 0; tries === 0 || (took > 1500 && tries < 2); tries += 1) {
      answers.delete(typed);
      const began = process.cpuUsage();
      try {
        f = find(typed);
      } catch (e) {
        f = { line: String(e), breads: [], near: [] };
      }
      const { user, system } = process.cpuUsage(began);
      took = (user + system) / 1000;
    }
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

/* 14. Not plainly a search. None of these shows the bread, and the message is still theirs. */
const NOT_PLAIN = [
  "the kids leave @ on the plate", "@ keeps coming home in the lunchboxes", "my wife says @ is finished here", "nobody at the hotel touches the @", "we got burned on @ last time",
  "@ went moldy on us", "the @ was dry, never mind it", "the other bakery does our @", "Costco covers our @ now", "we bake our own @",
  "@ comes from another vendor already", "our @ guy is someone else", "you can keep your @", "save the @ for somebody else", "put the @ back on the truck",
  "send the @ home with the driver", "the @ is on its way out", "time to say farewell to @", "@ is history", "@ is dead to us",
  "we retired @ from the menu", "@ got voted off", "the boss put his foot down on @", "the chef drew the line at @", "management said to lose @",
  "we are down to zero interest in @", "@ makes no sense for us", "@ doesn't work for us anymore", "@ is a waste of money", "too many @ in the freezer still",
  "we're swimming in @", "still sitting on last week's @", "our shelves are full of @", "@ isn't moving", "@ is collecting dust",
  "we threw out half the @", "we gave away the last of the @", "please spare us the @", "I can't stand @", "@ turns my stomach",
  "@ gives my son a rash", "he breaks out from @", "@ sends my wife to the hospital", "doctor told me to quit @", "@ is a no go",
  "@ is a no-no", "hard no on @", "thumbs down for @", "@ gets a red card", "count us out on @",
  "count the @ out", "leave me out of the @", "take us off @", "pull us off the @ list", "unsubscribe me from @",
  "close out our @", "wind down the @", "phase @ out by June", "end the @ at the end of the month", "the last @ order was Friday, that's it",
  "@ was a one time thing", "that was the last of the @", "we only did @ for the wedding", "@ was for last year's menu", "@ was a mistake",
  "I ordered @ by accident", "wrong item, I got @", "you sent @, we asked for something else", "why do we still get @", "who keeps adding @",
  "somebody put @ on here, take that off", "@ shouldn't be on this", "strike through @", "cross @ off", "cut @ from the order",
  "trim the @", "reduce @ to nothing", "make the @ zero", "@ down to 0", "set @ to none",
  "@: none", "@ x0", "@ nil", "@, nah", "@? hell no",
  "@? we're fine", "@? not today", "@ can sit this one out", "give @ a rest", "we're taking a break from @",
  "let's hold back on the @ for now", "@ on pause", "freeze our @ order", "back off the @", "I'd pick anything over @",
  "literally any bread except @", "whatever you have that isn't @", "everything on the list minus the @", "the whole range, just not @", "surprise us, as long as it isn't @",
  "the guests always pick around the @", "@ just sits there", "nobody ordered @ here", "that @ charge is not ours", "please credit me for the @",
  "return the @", "the @ needs to disappear", "we had @ in the old menu", "@ belongs to the shop next door", "take the @ to the other store",
  "give our @ to someone hungry", "@ days are over", "we're a no-@ kitchen", "strictly zero @", "I didn't order @",
  "who ordered @", "@ was supposed to be off", "@ stopped being popular", "our customers prefer rice to @", "rice in place of @",
  "more rice, fewer @", "we have @ coming from Manila", "got all the @ I need", "@ can go to the next customer", "drop @ to 0 cases",
  "@ qty 0", "no longer a @ house", "@ makes me sad", "I'm good without @", "we are set for @",
  "@ is the last thing we need", "the only thing we can't use is @", "all but @", "@ is what we don't want", "please check why @ was added",
  "we never asked for @", "@ for the other branch only, not ours", "my doctor says @ will kill me", "halt, @ is wrong", "@ are the reason we lost customers",
  // Chatty ones, with amounts and small talk.
  "hi po, we need 20 pan de sal, my daughter puked from the @", "need 10 pullman please, the kids threw the @ at each other", "can i get 5 focaccia, last week the @ tasted funny", "can you pick up 10 @ from us, wrong delivery", "need you to come get the @",
  "i need a refund for 10 @", "we need to stop getting @", "do you have a way to remove @ from my weekly", "i want the @ gone from my standing order", "want to swap my @",
  "need less @ on my next order", "10 @ too many last week", "2 @ were hard as a rock", "hi its Ben, need @ off my account", "please have the @ taken off",
  "can we get out of the @ order", "do you have anything softer than @", "looking for something other than your usual @", "can i get my money for the @", "need 6 pan de sal, @ was for my ex lol",
  "hey boss 12 pullman, @ we'll do ourselves", "can you do the order minus @", "need 5 croutons or pies, @ is for old people", "want pan de sal, my dog wouldn't even eat the @", "how much is it if i drop the @",
  "do you have pan de sal, @ is too sweet for my dad", "i need @ like i need a hole in my head", "10 @? i said pan de sal", "could you leave 10 @ out of the van", "10 @ short last time so just pan de sal",
  "can you bring anything except 10 @", "5 @ spoiled, need 5 pullman", "need to cancel 10 @ for friday", "i need to cut 10 @ for the wedding", "need 0 @",
  "can i get 10 pan de sal in place of the 10 @", "please add pan de sal, please drop @", "do you buy back @", "can i trade 5 @ for 5 pullman", "a dozen @ went to the chickens",
  "my 10 @ came squished", "need 10 pan de sal, but for the @ call me first", "we need to talk about the @", "do you have a reason for sending @", "please have a look at the @ charge",
  "2 packs of @ for the dogs, they won't notice", "10 @ ruined, need new ones of something nicer", "can you send 20 pan de sal and tell the driver we refuse the @", "hey is it normal for @ to smell", "how much do i get for sending 5 @ home",
  "we want our @ money", "a dozen @ is a dozen too many", "please add a note: guest hates @", "need whatever is not @", "10 pita bread please, mom choked on the @",
  "1 @ had hair in it", "3 @ had mold", "do you have a bread better than @", "looking for a replacement for @", "can i get anything else but @",
  "want pullman, the @ falls apart", "do you really want to sell me @ again", "please have mercy, enough @", "need help getting rid of 20 @", "can you send someone to take 10 @",
  "i need you to know the @ was awful", "how much @ do i have to throw away", "like to order 5 focaccia, the @ i regret", "can we have a week with no @ for the staff", "need our @ order to shrink",
  "can you bring focaccia where the @ used to be", "5 @ too few customers want", "looking for who sent @", "no way i need 10 @", "can i order 5 pies, forget about @",
  "need fewer @, more focaccia", "@ needs work", "do you sell anything that isnt @", "please bring the @ price down or we walk", "20 @? must be a typo",
  "the @ from tuesday was terrible", "my mother in law ruined @ for us", "stop, we meant pan de sal not @", "@ was dropped from our contract", "our nutritionist cut @",
  "@ failed inspection", "please pull @ from tomorrow's truck", "@ is overpriced, we'll go elsewhere", "we sent @ back twice already", "kids voted against @",
  "@ gave everybody a stomach ache", "who even eats @", "no one here wants 10 @", "we've outgrown @", "our lease is up so no @ after may",
  "i'd sooner starve than eat @", "@ was only for the holidays", "@ got replaced by rice", "we switched to rice from @", "you may remove @",
  "@ costs too much for us now", "take @ off autopilot", "@ needs to be off by monday", "10 @ expired on the shelf", "i can't sell @ to save my life",
  "@ gathering mold here", "hi, we close down, no need @", "@ are banned at the daycare", "swap @ out, put rice", "leave @ in the oven, i mean leave it out of my order",
  "my @ phase is over", "@ and me are finished", "we were promised no @", "@ isn't what I wanted", "i thought i cancelled the @",
  "@ again?? come on", "not feeling @ this week", "could do without @", "less is more when it comes to @", "the @ never sold",
  "@ is getting the axe", "need the @ hauled off", "could you quit it with the @", "@ got us a bad review", "do you take @ back",
  "need 10 packs of anything, @ excepted", "a customer found a bug in the @", "is there a way to opt out of @", "@ and i broke up", "our menu lost the @",
  "i need someone to explain why we got @", "would you stop pushing @ on us", "the @ went straight to the pigs", "we need a break, a long one, from @", "@ sales tanked",
  "please send whatever except the @", "how do i cancel @", "mom banned @ from the house", "do you have pies, we're over @", "@ was yesterday's news",
  "don't even mention @", "need @ like a fish needs a bicycle", "can we skip a week of @", "is it ok to not get @ this time", "the @ hurt my teeth",
  "@ is a hard pass", "wanted pies but got @ again", "need to return 5 @ for my boss", "@ lost its spot on our shelf", "can you take 5 @ off my hands",
  "we poured out the @", "would you refund the @", "what if we dropped the @", "i need to pause @ for my store", "@ tasted like cardboard",
  "do not renew the @", "can the @ stay with you", "who needs @ anyway", "we are allergic to buying @", "10 @ left to rot",
  // Symbols, and other languages.
  "@ 👎", "👎 @", "@ 🙅", "@ 🤮", "@ ❌", "🚫 @", "@ ✗", "@ なし", "@ いらない", "@ 抜き", "@ 不要", "@ は 結構です", "@ 안 돼요",
];
// The kit's own list, with X for the food.
const KIT_LIST = readFileSync(join(here, "../../../scripts/plain-check.mjs"), "utf8").match(/const NOT_PLAIN = (\[[\s\S]*?\n\]);/)[1];
NOT_PLAIN.push(...JSON.parse(KIT_LIST.replace(/,\s*\]$/, "]")).map((said) => said.replace(/\bX\b/g, "@")));
for (const said of NOT_PLAIN) {
  for (const [what, covers] of Object.entries({ ...COVERS, pita: ["Pita Bread"], croutons: ["Croutons"], "pan de sal": ["Pan de Sal"] })) {
    const bare = said.replaceAll("@", what);
    // "Focaccia, no 16, 24 or 28 oz" and "brioche, no 6 or 12 pack": a bread that comes in none of those stays.
    const sizes = /^@,? no ((?:\d+(?:, | or )?)+) (oz|pack)$/.exec(said);
    // "Pan de sal no 50" and "brioche, no 9-grain" too, when the number isn't one of its own.
    const other = /^(?:no \d+ on the @|@,?(?: \d+)? (?:no|not)(?: the)? \d+(?:[- ](?:grain|inch|in|ply|up))?(?: or \d+)?(?: please)?(?:, milk not \d+)?)$/.test(said);
    const itsOwn = (b) => /grain|ply|up\b/.test(said) ? false : said.replace(/@ \d+/, "@").match(/\d+/g).some((n) => new RegExp(`\\b${n}\\b`).test(b.pack));
    const ruledOut = (b) => covers.includes(b.name) && (!other || itsOwn(b)) && (!sizes || sizes[1].match(/\d+/g).some((n) => new RegExp(`\\b${n} ${sizes[2] === "oz" ? "oz" : "to a pack"}`).test(b.pack)));
    // "Hold the pita for us" asks to put it aside.
    for (const typed of [bare, /hold/.test(said) ? bare : `${bare} for us`, `focaccia please. ${bare}`, `20 cinnamon rolls, 10 burger buns, ${bare}, 3 pies`]) {
      typedAll.push(typed);
      const f = find(typed);
      check(typed, ![...f.breads, ...f.near].some(ruledOut), `Not plainly a search for ${what}:`);
    }
  }
}
{
  const words = new RegExp(`${BREADS.map((b) => b.name.split(/[ ,]/)[0]).join("|")}|\\d|bread|bun|roll|pie`, "i");
  const all = [...new Set(plainly)].filter((typed) => list(typed));
  const held = all.filter((typed) => find(typed).held);
  for (const typed of held) check(typed, !words.test(find(typed).line) && !find(typed).note && !find(typed).rest, "Says nothing about the matches:");
  count += 1;
  const writtenHeld = blocks.filter((b) => find(b.split("\n")[0].slice(2)).held).length, writtenAll = blocks.filter((b) => /^[=~] /m.test(b)).length + writtenHeld;
  console.log(`Held back: ${writtenHeld} of ${writtenAll} written searches, and ${held.length} of ${all.length} with the ones made from the list.`);
  if (writtenHeld / writtenAll >= 0.02) wrong.push(`${writtenHeld} of ${writtenAll} written searches are held back. It should stay under 2 in 100.`);
}

/* 15. How customers text. Small talk around a plain order shouldn't close the page. */
{
  const chatty = readFileSync(join(here, "search.chatty.txt"), "utf8").trim().split("\n");
  typedAll.push(...chatty);
  const closed = chatty.filter((typed) => find(typed).held || find(typed).line === "We can’t tell from here. Ask us.");
  count += chatty.length;
  console.log(`Closed on small talk: ${closed.length} of ${chatty.length}.`);
  if (closed.length / chatty.length >= 0.12) wrong.push(`Small talk closes too many:\n${closed.join("\n")}`);
}

/* 5. The message. Rows hold the bread that was tapped and nothing worked out from the words. */
let sent = 0;
for (const typed of new Set(typedAll)) {
  const f = find(typed);
  const whole = askSearch(typed);
  if (whole.question !== typed || whole.about.length || !whole.suggest) wrong.push(`Not what was typed: ${JSON.stringify(whole)}`);
  if (/\b(?:isn’t|aren’t|don’t have|don’t (?:make|sell|bake|carry)|no such|yes|no)\b/i.test(f.line.replace("in our online list", "").replace(/but (?:it isn’t|they aren’t)/, ""))) wrong.push(`Says something doesn’t exist for “${typed}”: ${f.line}`);
  if (/match/i.test(f.line) && f.line !== "We couldn’t match that wording. Ask us.") wrong.push(`Claims a match for “${typed}”: ${f.line}`);
  // "Also in your question: strawberry?." and "rice only.."
  if (/[\s.,;:?!]\.$|, *,|: *[,.]/.test(f.rest ?? "")) wrong.push(`Doubled punctuation for “${typed}”: ${f.rest}`);
  sent += 1;
  for (const b of anyRow(f)) {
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
console.log(`All ${count} searches find the right thing. ${sent} messages from ${new Set(typedAll).size} searches, each exactly as typed. ${searchedNo} refusals, and ${shownAnyway} of them show what was ruled out.`);
