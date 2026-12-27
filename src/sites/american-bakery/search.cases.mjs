/**
 * Checks the search on /american-bakery/bread. Run it with `npm run test:american-bakery`.
 *
 * 1. `search.cases.txt` holds the expected answer for each written search, one block each:
 *      » what is typed
 *      line the page says, and a second line when the bakery publishes an answer
 *      = breads           (every word describes them, in order)
 *      ~ breads           (the closest, in order)
 *      ? breads           (what waits behind "Show what we matched": the pieces of the order that are plain by themselves)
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
 * 14. A sentence that isn't plainly a search or an order shows no bread until it's asked for, and fewer than 2 in 100 ordinary ones trip that.
 * 15. Small talk around an order (`search.chatty.txt`) seldom closes it.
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
const { find: search, askSearch, askAbout, BREADS } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);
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
    f.matched && `? ${names([...f.matched.breads, ...f.matched.near])}`,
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

/** What a search finds, also when it waits behind "Show what we matched". */
const seen = (typed) => find(typed).matched ?? find(typed);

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
    const f = seen(typed);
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
const list = (typed) => names([...seen(typed).breads, ...seen(typed).near]);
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

/* 10d. Two breads after one "no", every pair, in both orders. */
for (const a of BREADS) {
  const alone = `no ${a.name.toLowerCase()}`;
  typedAll.push(alone);
  check(alone, ![...find(alone).breads, ...find(alone).near].includes(a), `Ruled out ${a.name}:`);
  for (const b of BREADS) {
    if (a === b) continue;
    const typed = `no ${a.name.toLowerCase().replace(/,/g, "")} or ${b.name.toLowerCase().replace(/,/g, "")}`;
    typedAll.push(typed);
    const f = find(typed);
    check(typed, ![...f.breads, ...f.near].some((x) => x === a || x === b), `Ruled out ${a.name} and ${b.name}:`);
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
      const f = find(typed);
      check(typed, ![...f.breads, ...f.near, ...(f.matched ? [...f.matched.breads, ...f.matched.near] : [])].some((x) => x === a || x === b), `Ruled out ${a.name} and ${b.name}:`);
    }
  }
}

/* 10g. "Please", "thanks" and "hi" never change the answer. */
const whole = (typed) => {
  const f = find(typed);
  return [f.line, names(f.breads), names(f.near), f.matched ? names([...f.matched.breads, ...f.matched.near]) : "", f.rest ?? "", f.note ?? ""].join("\n");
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

/* 10h. One request, one answer, whichever way round it's said, and however a name is spaced. */
const rows = (typed) => names([...find(typed).breads, ...find(typed).near]);
for (const kind of ["hot dog buns", "hamburger buns", "burger buns", "dinner rolls", "english muffins", "pullman", "white bread", "buns"]) {
  for (const out of ["wheat", "seeds", "sesame seeds"]) {
    const want = rows(`${kind}, not ${out}`);
    for (const typed of [`${kind} no ${out}`, `${kind} without ${out}`, `${kind}, no ${out}`, `${kind} (no ${out})`, `no ${out}, ${kind}`, `no ${out} please, ${kind}`]) {
      typedAll.push(typed);
      check(typed, want !== "" && rows(typed) === want, `As for “${kind}, not ${out}” (${want}):`);
    }
    for (const typed of [`${kind} no ${out} allergy`, `${kind}, no ${out}, celiac`, `${kind}, can't have ${out}`]) {
      typedAll.push(typed);
      check(typed, rows(typed) === "" && !find(typed).matched, "Nothing listed when it's about their health:");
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
    // Time spent on it, not time waited: the machine may be busy.
    const began = process.cpuUsage();
    try {
      f = find(typed);
    } catch (e) {
      f = { line: String(e), breads: [], near: [] };
    }
    const { user, system } = process.cpuUsage(began), took = (user + system) / 1000;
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

/* 14. Not plainly a search. None of these shows the bread until it's asked for, and then the message is still theirs. */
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
    // "Hold the pita for us" asks to put it aside.
    for (const typed of [bare, /hold/.test(said) ? bare : `${bare} for us`, `focaccia please. ${bare}`, `20 cinnamon rolls, 10 burger buns, ${bare}, 3 pies`]) {
      typedAll.push(typed);
      const f = find(typed);
      check(typed, ![...f.breads, ...f.near].some((b) => covers.includes(b.name)), `Not plainly a search for ${what}:`);
      // "Show what we matched" never brings back something they may have ruled out.
      check(typed, ![...(f.matched?.breads ?? []), ...(f.matched?.near ?? [])].some((b) => covers.includes(b.name)), `The button would show ${what}:`);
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
  sent += 1;
  for (const b of [...f.breads, ...f.near, ...(f.matched ? [...f.matched.breads, ...f.matched.near] : [])]) {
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
