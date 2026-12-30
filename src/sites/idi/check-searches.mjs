/**
 * Checks the bread search and every message it can lead to. `node src/sites/idi/check-searches.mjs`
 * 1. Every search in searches.txt gives the rows and the pointer written beside it.
 * 2. Every name, brand, size and pack printed on the page, however it's spaced, brings up its own row first.
 * 3. The question is exactly what they typed, with no exceptions, and the rows beside it say only what was picked.
 * 4. A diet, allergy or religious word never has a row beside it.
 * 5. Whatever they rule out, in any of the usual ways of saying it, never shows.
 * 6. Any text at all gets an answer with a way to ask, and nothing breaks the search.
 * 7. A sentence that isn't a plain search lists nothing until they ask to see it (refusals.txt and the kit's own list), and ordinary searches stay open.
 * 8. "Except A and B" leaves out both, for every pair of kinds and of flavors, however the two are joined.
 * 9. "Please", "thanks" and "hi" never change what's left out.
 * 10. The ten days on IDI's calendar, with a year, without one, and in another year.
 * 11. Made-up orders of two to five things: none is dropped without a word.
 * 12. Every two names in one order, both kept, and every two price sheets.
 * 13. Every size and count on the 47 rows, refused in seven ways: no row that holds it.
 * 14. "We're good on X, need Y" and six more shapes over every two kinds and flavors.
 * 15. Every "no" with every way to say a count, a dash or a 0 for none, each sheet's own name, a "no" of its own for every item, and "non-" with every flavor: the same rows as the plain way of saying it.
 * 16. "A and B are off the list", every brand left out of the whole list, and questions joined two and three deep.
 * 17. A "no" after the name, one item skipped out of several, "other than" within a kind, and everyday orders with a note around them.
 * 18. Every food word written beside `AS_OF` leads to its own sheet, and a food on no sheet leads to Sales.
 * 19. One kind off and another on, now and later, all but one group, and a "no" about something the list doesn't print, over every kind.
 * 20. One thing swapped for another, a yes or no on each item, this week against last week, a "no" about packing, and a bread that isn't here, over every two kinds. `--trios` runs every pair.
 * 21. What they got against what they wanted, a first and a second choice, every flavor against the others of its kind, every item with another brand on it, what only the Le Chef sheet prints, and a line nobody can read. `--trios` runs every pair.
 * 22. Swaps every way round, questions about something they want, a no on something not listed, and one kind out of a refused one. `--swaps` runs every pair.
 * 23. Every item, brand and group, one letter at a time.
 * 25. Every sheet's date line before and after its last day, and the date printed on its sticker, against sheet-dates.json.
 * `IDI_SHEETS=<folder> … --sheets` reads IDI's seven sheets as text (produce.txt, air.txt and so on) and checks that every food word is printed on its sheet, and that the foods we send to Sales are on none.
 * `--part=2/6` does a sixth of it, so a busy Mac can run six at once.
 * `--write` only rewrites the expected results from the current ones; read the diff before keeping it.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const sheetDates = JSON.parse(readFileSync(join(here, "sheet-dates.json"), "utf8"));
const { outputFiles } = await build({
  stdin: { contents: 'export * from "./find"; export * from "./asks"; export { askedDay, comingUp, POSTED } from "./time"; export { askNext, BREADS, dated, SHEET_FOODS, SHEETS, sheetById } from "./data"; export { LOOKS, NO_SHEET, SHEET_SAME, TOPPINGS } from "./words";', resolveDir: here, loader: "ts" },
  bundle: true,
  format: "esm",
  write: false,
});
const { askNext, dated, find, midway, namesAnother, noPicture, askedDay, comingUp, POSTED, askBread, askSheet, askAnything, headline, BREADS, SHEET_FOODS, SHEETS, sheetById, LOOKS, NO_SHEET, SHEET_SAME, TOPPINGS } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);
const failures = { "expected results": [], "printed text": [], "not their words": [], "needs": [], "ruled out": [], "no answer": [], "not a plain search": [] };

/** "green-bean" is two words, printed "Beans, round green". These are typed as one here. */
const TWO = { frenchfry: "french fr(?:y|ies)", hashbrown: "hash ?browns?", tatertot: "tater ?tots?", dragonfruit: "dragon ?fruits?", swedishfish: "swedish fish", bittermelon: "bitter ?melons?", veggieburger: "veggie ?burgers?", breadfruit: "bread ?fruits?" };
/** Printed on a sheet only as part of another food. */
const BUT = { chip: /chocolate chip|semi sweet chips/, pea: /snow peas/, cherry: /tomato cherry/, oyster: /mushroom oyster/, goat: /goat cheese/, hazelnut: /cappuccino hazelnut/ };
const foodWords = Object.entries(SHEET_FOODS).flatMap(([id, words]) => words.split(" ").map((w) => [id, w]));
if (process.argv.includes("--sheets")) {
  const folder = process.env.IDI_SHEETS;
  if (!folder) {
    console.log("Not compared: set IDI_SHEETS to a folder with the seven sheets as text.");
    process.exit(2);
  }
  const text = Object.fromEntries(SHEETS.map(({ id }) => [id, readFileSync(join(folder, `${id}.txt`), "utf8").toLowerCase().replaceAll("ñ", "n").replace(/[^a-z]+/g, " ")]));
  const says = (id, w) => new RegExp(`\\b(?:${TWO[w] ?? w.replace(/y$/, "(?:y|ie)")})(?:e?s)?\\b`).test(text[id]);
  const wrong = [
    ...foodWords.filter(([id, w]) => !w.split("-").every((x) => says(id, x))).map(([id, w]) => `“${w}” isn’t printed on ${id}`),
    ...[...NO_SHEET].flatMap((w) => SHEETS.filter(({ id }) => says(id, w) && !BUT[w]?.test(text[id])).map(({ id }) => `“${w}” is printed on ${id}, and we send it to Sales`)),
  ];
  for (const w of wrong) console.log(`✗ ${w}`);
  console.log(`${foodWords.length} food words on their own sheet and ${NO_SHEET.size} on none, ${wrong.length} wrong.`);
  process.exit(wrong.length > 0 ? 1 : 0);
}

const [part, of] = (/--part=(\d+)\/(\d+)/.exec(process.argv.join(" ")) ?? [0, 1, 1]).slice(1).map(Number);
let turn = 0;
/** Whether the next one is ours to do. */
const mine = () => (turn += 1) % of === part % of;

/* 1. The written searches */
const file = join(here, "searches.txt");
const lines = readFileSync(file, "utf8").split("\n");
const lists = Object.fromEntries(lines.filter((l) => l.startsWith("* ")).map((l) => l.slice(2).split("=").map((s) => s.trim())));
const abbreviate = (rows) => {
  const text = rows.map((b) => b.name).join("; ");
  if (rows.length > 8) return `${rows.slice(0, 2).map((b) => b.name).join("; ")} … ${rows.length}`;
  return Object.entries(lists).reduce((t, [name, list]) => (t === list ? `*${name}` : t), text);
};
const result = (typed) => {
  const f = find(typed);
  return [abbreviate(f.matches), abbreviate(f.closest), f.need ? "can’t tell" : [f.unsure && "asks first", f.sheet && `${f.sheet} sheet`, f.sheets && `${f.sheets.join(" + ")} sheets`, f.help && `show ${f.help}`, f.other && `ask Sales about ${f.other}`].filter(Boolean).join(", ")].join(" | ").trimEnd();
};
const searches = lines.filter((l) => l.trim() && !/^[#*]/.test(l)).map((l) => l.split(" | ")[0].trim());
if (process.argv.includes("--write")) {
  writeFileSync(file, lines.map((l) => (l.trim() && !/^[#*]/.test(l) ? `${l.split(" | ")[0].trim()} | ${result(l.split(" | ")[0].trim())}` : l)).join("\n"));
  process.exit();
} else
  for (const l of lines)
    if (l.trim() && !/^[#*]/.test(l) && mine()) {
      const [typed, ...want] = l.split(" | ");
      if (result(typed.trim()).trim() !== want.join(" | ").trim()) failures["expected results"].push(`${typed.trim()}\n      wanted ${want.join(" | ")}\n      got    ${result(typed.trim())}`);
    }

/* 2. Everything printed on a row finds that row */
let printed = 0;
const order = (typed) => {
  const f = find(typed);
  return [...f.matches, ...f.closest];
};
const plainOnes = [];
const first = (typed, right, why) => {
  if (!mine()) return;
  printed += 1;
  plainOnes.push(typed);
  const got = order(typed);
  const own = BREADS.filter(right);
  const top = got.slice(0, own.length);
  if (!own.every((b) => top.includes(b))) failures["printed text"].push(`${why}: “${typed}” starts with ${got.slice(0, 2).map((b) => b.name).join("; ") || "nothing"}`);
};
/** The same size as other people type it. */
const spellings = (text) =>
  new Set([text, text.replace(/\s*\/\s*/g, "/"), text.replace(/\s*\/\s*/g, " per "), text.replace(/\s+/g, ""), text.replace(/"/g, ""), text.replace(/"/g, " in"), text.replace(/"/g, "”"), text.replace(/ x /g, "x").replace(/"/g, ""), text.replace(/ x /g, " × "), text.replace(/ x /g, " X ").toUpperCase(), text.replace(/\bea\b/g, "each"), text.replace(/\bea\b/g, "pcs"), text.replace(/\boz\b/g, "ounce")]);
for (const b of BREADS) {
  const full = [b.name, b.brand, b.size, b.pack].filter(Boolean).join(" ");
  const straight = b.brand.replace("’", "'");
  for (const typed of [b.name, b.name.toUpperCase(), `${b.brand} ${b.name}`, `${b.name} ${straight}`, `do you have ${b.name}?`, `need 3 cases of ${b.name}`, `how much is the ${b.name}`, `${b.name} by Friday`, full]) first(typed, (x) => x === b, "name");
  for (const typed of [b.brand, straight, straight.replace("'", ""), straight.replace(/\s/g, "")]) first(typed, (x) => x.brand === b.brand, "brand");
  for (const field of ["size", "pack"]) {
    if (!b[field]) continue;
    for (const typed of spellings(b[field])) {
      // "15x23" alone is printed on two rows; the one with 4mm as well belongs behind it only if it doesn't say 15 x 23 itself.
      first(typed, (x) => x[field] === b[field], field);
      first(`${b.name} ${typed}`, (x) => x === b, `name and ${field}`);
      first(`${typed} ${b.name}`, (x) => x === b, `${field} and name`);
    }
  }
}

/* 3. The question is what they typed, to the letter. Nothing typed gets the plain one. */
let messages = 0;
const PLAIN = "What does this cost, and is it available now?";
const follow = (typed) => {
  if (!mine()) return [];
  const f = find(typed);
  for (const kept of [f, f.offer]) if (kept && kept.typed !== typed) failures["not their words"].push(`“${typed}” opens as “${kept.typed}”`);
  const rows = [...f.matches, ...f.closest];
  const head = headline(f);
  if (/match(?:es)?\b(?! that wording| the whole order\. Ask Sales)|closest(?!\. Ask Sales if you don’t see yours\.)/i.test(head)) failures["not their words"].push(`“${typed}” is headed “${head}”`);
  const all = [
    ...f.matches.map((b) => [askBread(b, typed, !f.all && !f.clear), ["Item|Closest item listed", "Brand", "Pack"], [b.name, b.brand, b.size ? `${b.size}, ${b.pack}` : b.pack]]),
    ...f.closest.map((b) => [askBread(b, typed, true), ["Closest item listed", "Brand", "Pack"], [b.name, b.brand, b.size ? `${b.size}, ${b.pack}` : b.pack]]),
    ...(f.sheets ?? (f.sheet ? [f.sheet] : [])).map(sheetById).map((s) => [askSheet(s, typed, sheetDates.checked), ["Price sheet", s.dated[0]], [s.name, s.dated[1]]]),
    [askAnything(typed), [], []],
  ];
  for (const [ask, labels, values] of all) {
    messages += 1;
    const wrong = (why) => failures["not their words"].push(`“${typed}” to ${ask.title}: ${why}`);
    // Every row beside it is printed on the item that was picked.
    if (ask.about.length !== labels.length || !ask.about.every(([k, v], i) => labels[i].split("|").includes(k) && (/^(?:Prices|Effective|(?:Special o|O)rders due)$/.test(k) ? v.startsWith(values[i]) : v.replace("\nCheck the case count with Sales.", "") === values[i]))) wrong(`rows ${JSON.stringify(ask.about)}`);
    if (ask.question !== typed.trim() || ask.typed !== typed) wrong(`says “${ask.question}”`);
    // Ours is only offered, and only beside something it can be about.
    if (labels[1] === "Brand" ? ask.suggest !== PLAIN : labels.length > 0 ? !ask.suggest : ask.suggest) wrong(`offers “${ask.suggest}”`);
  }
  return rows;
};
const AFTER = ["for 300 people", "without shells", "every week", "by Friday", "and rice", "contain peanuts", "to Saipan", "no price", "not frozen", "halal", "by 12/31", "in bulk", "for Jan 15", "x 24", "with sesame", "at 6 am", "cheaper than last month"];
const BEFORE = ["2 cases of", "a dozen", "half a case of", "whole wheat", "can you deliver", "how much is", "small", "6 oz", "24", "no", "frozen", "do you guys have", "2 cases and 3 boxes of", "hafa adai do you have", "fresh"];
let joined = 0;
for (const b of BREADS) {
  for (const typed of [...AFTER.map((a) => `${b.name} ${a}`), ...BEFORE.map((a) => `${a} ${b.name}`), `${b.name} and ${BREADS[(BREADS.indexOf(b) + 11) % BREADS.length].name}`, `3 cases of ${b.name}, 5 cases of ${BREADS[(BREADS.indexOf(b) + 20) % BREADS.length].name}`]) {
    joined += 1;
    follow(typed);
  }
}
searches.forEach(follow);
for (const b of BREADS) for (const typed of [b.name, `${b.brand} ${b.name}`, b.name.toUpperCase(), b.brand]) follow(typed);
// An order longer than any box shows, with what matters most at the end.
const order1200 = `${BREADS.map((b, i) => `${(i % 9) + 1} cases of ${b.name}`).join(", ")}, `.repeat(2).slice(0, 1150) + ", all by Friday 6 am. No substitutions and no peanuts.";
follow(order1200);
if (!find(order1200).need) failures.needs.push("the long order that ends in “no peanuts”");
for (const b of BREADS) if (askBread(b).question !== PLAIN || askBread(b).typed) failures["not their words"].push(`${b.name}, tapped with nothing typed`);
for (const s of SHEETS) for (const t of [`${s.name} price sheet`, `${s.name} sheet for Rota`, `when did the ${s.inline} sheet change`]) if (find(t).sheet !== s.id) failures["expected results"].push(`${t} doesn’t go to ${s.name}`);
  else follow(t);

/* 4. A diet, allergy or religious word never has a row offered beside it. */
for (const need of ["gluten free", "vegan", "halal", "kosher", "nut free", "sugar free", "dairy free", "no nuts", "contains peanuts", "egg allergy", "low sodium", "without milk"])
  for (const b of BREADS)
    for (const typed of [`${need} ${b.name}`, `${b.name} ${need}`]) {
      if (!mine()) continue;
      const f = find(typed);
      if (f.need !== "diet" || f.matches.length + f.closest.length > 0) failures.needs.push(typed);
    }

/* 5. A ruled-out item, brand or flavor never shows */
let ruled = 0;
const OUT = [(x) => `keep the ${x} out`, (x) => `keep ${x} out of it`, (x) => `leave the ${x} out`, (x) => `leave out ${x}`, (x) => `leave out the ${x}`, (x) => `nothing with ${x}`, (x) => `omit ${x}`, (x) => `avoid ${x}`, (x) => `skip the ${x}`, (x) => `no ${x}`, (x) => `without ${x}`, (x) => `${x}-free`, (x) => `${x} free`, (x) => `free of ${x}`, (x) => `exclude ${x}`, (x) => `hold the ${x}`, (x) => `anything but ${x}`, (x) => `with the ${x} left out`, (x) => `w/out ${x}`, (x) => `sans ${x}`, (x) => `-${x}`, (x) => `none of the ${x}`, (x) => `do not send ${x}`, (x) => `no longer need ${x}`, (x) => `don't show ${x} for me`, (x) => `pass on ${x}`, (x) => `hold off on the ${x}`, (x) => `we have enough ${x}`, (x) => `zero ${x}`, (x) => `not a fan of ${x}`, (x) => `lose the ${x}`];
const never = (typed, wrong) => {
  if (!mine()) return;
  ruled += 1;
  const f = find(typed);
  // What a sentence that isn't plain can bring up is only what's behind "Show what we matched".
  const at = f.unsure ? f.offer : f;
  const got = at ? [...at.matches, ...at.closest].filter(wrong) : [];
  if (got.length > 0) failures["ruled out"].push(`“${typed}” shows ${got[0].name}, ${got[0].brand}`);
  // "3 muffins, leaving out batter" has to be true of all three.
  const said = /^(\d+) [^,]*, leaving out (.*)$/.exec(headline(f));
  if (said && (Number(said[1]) !== f.matches.length || said[2].split(/, (?:and )?| and /).some((w) => f.matches.some((b) => b.name.toLowerCase().includes(w.toLowerCase()) || b.brand.startsWith(w))))) failures["ruled out"].push(`“${typed}” is headed “${said[0]}”`);
};
for (const out of OUT) {
  for (const b of BREADS) never(out(b.name), (x) => x.name === b.name);
  for (const brand of new Set(BREADS.map((b) => b.brand))) for (const typed of [out(brand), `bagels, ${out(brand)}`, `${out(brand)}, muffins please`]) never(typed, (x) => x.brand === brand);
  for (const kind of ["bagel", "muffin", "croissant", "donut", "cookie", "danish", "brownie"]) for (const typed of [out(`${kind}s`), `${out(`${kind}s`)}, just hot dog buns`]) never(typed, (x) => x.name.toLowerCase().includes(kind));
  for (const flavor of ["blueberry", "chocolate", "almond", "banana", "cinnamon", "raisin", "cheese", "sesame"]) for (const typed of [out(flavor), `muffins, ${out(flavor)}`, `croissants ${out(flavor)}`, `${out(flavor)}, 3 cases of bagels`]) never(typed, (x) => x.name.toLowerCase().includes(flavor) || (flavor === "sesame" && /everything/i.test(x.name)) || (flavor === "chocolate" && /fudge|oreo|brownie/i.test(x.name)));
}

// "No X or Y" over every pair of neighbors, "X x" beside another item, and "no <group>" for every group a kitchen names.
const PAIR = [(a, b) => `no ${a} or ${b}`, (a, b) => `pastries, no ${a} or ${b}`, (a, b) => `need bagels, muffins and danish, no ${a} and no ${b}`, (a, b) => `${a} x, ${b} x`, (a, b) => `${a} ❌ ${b} ❌`];
BREADS.forEach((a, i) => {
  for (const gap of [1, 5, 13]) {
    const b = BREADS[(i + gap) % BREADS.length];
    for (const say of PAIR) never(say(a.name, b.name), (x) => x.name === a.name || x.name === b.name);
  }
});
// A flavor ruled out anywhere counts for the whole order, unless that same item asks for it.
const JOINS15 = [", and ", " and ", ", ", "\n", "; ", " ", " + ", " & ", " / ", " plus ", ". ", " | "];
for (const [a, b] of [["croissants", "bagels"], ["bagels", "croissants"], ["muffins", "cookies"], ["scones", "danish"], ["donuts", "cheesecake"]])
  for (const [flavor, words] of [["blueberry", /blueberry/i], ["chocolate", /choc|fudge|oreo/i], ["cinnamon", /cinnamon/i], ["almond", /almond/i], ["banana", /banana/i]])
    for (const join of [". ", " + ", " & ", " / ", "! ", "\n", " and "]) never(`${a} no ${flavor}${join}${b}`, (x) => words.test(x.name));
for (const flavor of ["blueberry", "chocolate", "almond", "banana", "raisin", "cinnamon", "cream cheese", "cheese", "sesame", "apple", "peanut butter", "plain", "everything", "powdered", "frosted", "oreo", "cappuccino", "fudge", "fruit", "custard"])
  for (const join of JOINS15)
    for (const [a, b] of [["croissants", "bagels"], ["bagels", "croissants"], ["muffins", "cookies"], ["scones", "danish"], ["donuts", "cheesecake"], ["pastries", "muffins"]]) {
      const words = flavor === "fruit" ? /blueberry|banana|apple|raisin/i : new RegExp(flavor.split(" ").join(".*"), "i");
      const wrong = (x) => words.test(x.name);
      // Peanuts are an allergy question, and a cheesecake asked for by name is asked for.
      if (/peanut/.test(flavor) || (flavor === "cheese" && b === "cheesecake")) continue;
      for (const typed of [`2 cases ${a}, no ${flavor}${join}1 case ${b}, no plain`, `2 cases ${a} no ${flavor}${join}1 case ${b}`, `2 cases ${a}${join}1 case ${b} no ${flavor}`, `no ${flavor}, 2 cases ${a}${join}1 case ${b}`, `2 cases ${a}, no ${flavor}${join}3 cases hot dog buns${join}1 case ${b}`]) never(typed, wrong);
    }
for (const join of JOINS15)
  for (const [typed, own] of [[`2 cases blueberry muffins${join}1 case croissants no blueberry`, "Blueberry muffin"], [`2 cases croissants, no chocolate${join}1 case chocolate muffins`, "Chocolate muffin"], [`1 case cinnamon rolls${join}2 cases cookies no cinnamon`, "Large cinnamon roll"]]) {
    const f = find(typed);
    if (!f.need && !order(typed).some((b) => b.name === own)) failures["expected results"].push(`“${typed}” lost ${own}`);
  }
// The name doesn't say chocolate, but it may well be in there.
for (const typed of ["donuts no chocolate", "donuts without chocolate", "mini donuts, no choc", "2 cases donuts, no chocolate, and 1 case bagels"]) {
  const f = find(typed);
  if (f.maybe.map((b) => b.name).join() !== "Frosted mini donuts" || order(typed).some((b) => b.name === "Frosted mini donuts")) failures["expected results"].push(`“${typed}” should leave out Frosted mini donuts and say so`);
}
// A flavor with only chat around it lists what the flavor alone does.
for (const flavor of ["chocolate", "blueberry", "cinnamon", "almond", "banana", "raisin", "cheese", "sesame", "apple", "oreo", "cappuccino"])
  for (const say of [(x) => `anything ${x} for a 50 person meeting at Hyatt`, (x) => `something ${x} for hotel breakfast`, (x) => `anything with ${x}`, (x) => `do you have anything ${x}?`, (x) => `${x} for our office party on friday`, (x) => `need something with ${x} by tomorrow`, (x) => `hafa adai, got anything ${x}`]) {
    const names = (t) => order(t).map((b) => b.name).sort().join("; ");
    if (names(say(flavor)) !== names(flavor)) failures["expected results"].push(`“${say(flavor)}” lists ${names(say(flavor)) || "nothing"}, not ${names(flavor)}`);
    if (find(say(flavor)).unsure) failures["expected results"].push(`“${say(flavor)}” asks first`);
  }
// "Also in your question" is only for a food or product with no row.
for (const [typed, want] of [["12 / case", ""], ["12 pkg / box", ""], ["10 trays / case", ""], ["good morning, need hot dog buns for BBQ at Ypao Beach", ""], ["plain bagels, no rush, for Friday", ""], ["do you carry croissants and red rice?", "red rice"], ["2 cases bagels, 1 box for the office", ""], ["bagels, 3 cases ube!!", "3 cases ube"], ["Plain bagels, butter croissants. Thanks, Jen", ""], ["bagels, milk, napkins", "milk; napkins"]])
  if (find(typed).missed.join("; ") !== want) failures["expected results"].push(`“${typed}” also has “${find(typed).missed.join("; ")}”, not “${want}”`);
for (const s of SHEETS) if (headline(find(`${s.name} price sheet`)) !== "1 price sheet") failures["expected results"].push(`${s.name} price sheet is headed “${headline(find(`${s.name} price sheet`))}”`);

/* "No X", "no X or Y" and "no Y or X" over every name, flavor and pack */
const FLAVOR = ["blueberry", "chocolate", "almond", "banana", "cinnamon", "raisin", "cheese", "cream cheese", "fudge", "oreo", "custard", "cappuccino", "apple", "honey", "powdered", "frosted", "crunch", "plain", "everything"];
const PACKS = [...new Set(BREADS.map((b) => b.pack))];
const is = { name: (x) => (b) => b.name === x, flavor: (x) => (b) => b.name.toLowerCase().includes(x), pack: (x) => (b) => b.pack === x };
const RULE = [...BREADS.map((b) => [b.name, is.name(b.name)]), ...FLAVOR.map((x) => [x, is.flavor(x)]), ...PACKS.map((x) => [x, is.pack(x)])];
RULE.forEach(([x, out]) => {
  for (const say of [`no ${x}`, `bagels, muffins and Swedish horns, no ${x}`, `breads and pastries but not the ${x} ones`, `pastries, no need to send ${x}`, `${x} is the exception, send pastries`, `ixnay on the ${x}`]) never(say, out);
});
RULE.forEach(([x, a], i) =>
  RULE.slice(i + 1).forEach(([y, b], j) => {
    if ((i + j) % (process.argv.includes("--trios") ? 1 : 7) === 0) for (const say of [`no ${x} or ${y}`, `no ${y} or ${x}`]) never(say, (k) => a(k) || b(k));
  }),
);

/* What's behind "Show what we matched" is only the items that read plainly on their own, and "only" covers the whole order */
const shownOf = (typed) => {
  const f = find(typed);
  const at = f.unsure ? f.offer : f;
  return at ? [...at.matches, ...at.closest].map((b) => b.name) : [];
};
for (const [typed, has, hasnt] of [
  ["bagels only, scones can wait", "Plain bagel", "scone"], ["muffins, scones on hold", "Chocolate muffin", "scone"], ["muffins. cancel that", "", "muffin"], ["we still have bagels, need muffins", "Blueberry muffin", "bagel"],
  ["bagels were moldy, need muffins", "Blueberry muffin", "bagel"], ["the danish got squished, send bagels", "Plain bagel", "danish"], ["the cookies reek", "", "cookie"],
  ["Tastykake, powdered only", "Powdered mini donuts", "frosted"], ["bagels, just plain", "Plain bagel", "blueberry"], ["strictly blueberry, bagels", "Blueberry bagel", "plain"], ["2 cs bagels, 3 cs muffins, blueberry only", "Blueberry muffin", "chocolate"],
  ["bagels, plain and everything only", "Everything bagel", "blueberry"], ["donuts, tastykake only, powdered", "Powdered mini donuts", "crunch"], ["bagels, muffins, no batter, blueberry only", "Blueberry bagel", "batter"], ["bagels, plain only, muffins can walk", "", "blueberry"],
]) {
  const got = shownOf(typed);
  if ((has && !got.includes(has)) || got.some((n) => n.toLowerCase().includes(hasnt))) failures["ruled out"].push(`“${typed}” can show ${got.join("; ") || "nothing"}`);
}

const named = (re) => (x) => re.test(`${x.name} ${x.brand}`);
const GROUPS = {
  fruit: named(/blueberry|banana|apple|raisin/i), fruits: named(/blueberry|banana|apple|raisin/i), berries: named(/blueberry/i), berry: named(/blueberry/i), cheese: named(/cheese/i), chocolate: named(/choc|fudge|oreo|brownie/i),
  "cream cheese": named(/cream cheese/i), bagels: named(/bagel/i), muffins: named(/muffin/i), croissants: named(/croissant/i), danish: named(/danish/i), cookies: named(/cookie/i), donuts: named(/donut/i), scones: named(/scone/i),
  brownies: named(/brownie/i), cheesecakes: named(/cheesecake/i), dough: named(/dough/i), batter: named(/batter/i), buns: named(/buns?\b/i), "hot dog buns": named(/hot dog/i), "white bread": named(/white round/i), raisins: named(/raisin/i),
};
for (const [group, wrong] of Object.entries(GROUPS))
  for (const typed of [`no ${group}`, `pastries, no ${group}`, `pastries but no ${group}`, `everything except ${group}`, `bread and pastries without ${group}`, `${group} x`, `need cookies, muffins and danish, no ${group} please`, `no ${group} or croissants, send cheesecake and muffins`]) never(typed, wrong);

// Every brand against its own products, and every trio of items and of brands. `--trios` tries all of them; without it, one in eleven.
const brands = [...new Set(BREADS.map((b) => b.brand))];
for (const brand of brands) for (const b of BREADS.filter((x) => x.brand === brand)) for (const typed of [`${b.name}, no ${brand}`, `${b.name} no ${brand} for me`, `no ${brand}, ${b.name}`]) never(typed, (x) => x.brand === brand);
for (const b of BREADS) never(`2 cases ${b.name} (no ${b.brand}), 3 cases of ${b.name.includes("scone") ? "bagels" : "scones"}`, (x) => x === b);
for (const a of brands) for (const b of brands) for (const c of brands) if (a !== b && b !== c && a !== c) for (const typed of [`no ${a}, ${b} or ${c}`, `bread, no ${a}, ${b} and ${c}`, `donuts, no ${a}, ${b}, or ${c} for us`]) never(typed, (x) => [a, b, c].includes(x.brand));
const step = process.argv.includes("--trios") ? 1 : 11;
let trio = 0;
BREADS.forEach((a, i) =>
  BREADS.slice(i + 1).forEach((b, j) =>
    BREADS.slice(i + j + 2).forEach((c) => {
      trio += 1;
      if (trio % step !== 0) return;
      const names = [a.name, b.name, c.name];
      const typed = [`no ${names[0]}, ${names[1]} or ${names[2]}`, `3 cases of apple danish, no ${names[0]}, ${names[1]} and ${names[2]}`][trio % 2];
      never(typed, (x) => names.includes(x.name) && !(trio % 2 && x.name === "Apple danish"));
    }),
  ),
);

/* 8. "Except A and B" leaves out both */
const KIND_OUT = { bagels: /bagel/i, muffins: /muffin/i, croissants: /croissant/i, danish: /danish/i, cookies: /cookie/i, donuts: /donut/i, scones: /scone/i, brownies: /brownie/i, cheesecakes: /cheesecake/i, dough: /dough/i, batter: /batter/i, "hot dog buns": /hot dog/i, "hamburger buns": /hamburger/i, tiramisu: /tiramisu/i, ciabatta: /ciabatta/i, "cinnamon rolls": /cinnamon roll/i, "raisin snails": /raisin snail/i, "puff pastry": /puff/i, "Swedish horns": /swedish/i, napoleon: /napoleon/i, snowballs: /snowball/i };
const FLAVOR_OUT = { blueberry: /blueberry/i, chocolate: /choc|fudge|oreo|brownie/i, almond: /almond/i, "banana nut": /banana/i, cinnamon: /cinnamon/i, raisin: /raisin/i, "cream cheese": /cream cheese/i, oreo: /oreo/i, cappuccino: /cappuccino/i, apple: /apple/i, powdered: /powdered/i, frosted: /frosted/i, plain: /plain/i, everything: /everything/i, "peanut butter": /peanut/i };
const ASKED = ["desserts", "pastries", "bread", "breads and pastries", "everything", "le chef", "muffins", "bagels, muffins and cookies", "", "2 cs bagels", "anything chocolate"];
const EXCEPT = ["except", "but no", "without", "not", "minus", "besides", "apart from", "other than", "no", ", no", ", not", "but hold the", "excluding", "but skip the"];
const AND = [" and ", " or ", ", ", " / ", " & ", " + ", ", and ", "/"];
let pairs = 0;
let pairsShown = 0;
for (const set of [KIND_OUT, FLAVOR_OUT])
  Object.entries(set).forEach(([a, reA], i, all) =>
    all.forEach(([b, reB], j) => {
      if (i === j) return;
      ASKED.forEach((asked, h) =>
        EXCEPT.forEach((no, n) =>
          AND.forEach((and, k) => {
            // Every pair with every joint each time, going round the ways of asking and of saying no. `--trios` tries far more of them.
            if ((i * 7 + j * 11 + h * 5 + n * 3 + k) % (process.argv.includes("--trios") ? 29 : 154) !== 0 || asked.includes(a) || asked.includes(b)) return;
            pairs += 1;
            const typed = `${asked}${no.startsWith(",") ? "" : " "}${no} ${a}${and}${b}`.trim();
            // "No A, B": the one after the comma is the next thing they want.
            const next = /^, (?:and )?$/.test(and) && /\b(?:no|not|without)$/.test(no);
            never(typed, (x) => reA.test(x.name) && !(next && reB.test(x.name)) || (!next && reB.test(x.name)));
            if (shownOf(typed).length > 0) pairsShown += 1;
          }),
        ),
      );
    }),
  );
// "X except Y and Z", for every name on the page with two others.
BREADS.forEach((x, i) => {
  for (const [g, h] of [[3, 9], [14, 22], [30, 41]]) {
    const [y, z] = [BREADS[(i + g) % BREADS.length], BREADS[(i + h) % BREADS.length]];
    never(`${x.name} except ${y.name} and ${z.name}`, (b) => b === y || b === z);
  }
});
// The orders that must open, with the rows they name and nothing they left out.
for (const [typed, want] of [
  ["Can I get plain bagels, not blueberry, and chocolate muffins?", "Plain bagel; Chocolate muffin"], ["plain bagels, no blueberry and 2 cs chocolate muffins", "Plain bagel; Chocolate muffin"], ["2 cs choc muffin, 1 cs blueberry scones, no banana nut", "Chocolate muffin; Blueberry scone"],
  ["blueberry bagels: no. plain: yes", "Plain bagel"], ["blueberry bagels? no. plain bagels? yes", "Plain bagel"], ["plain bagels yes, blueberry bagels no", "Plain bagel"], ["bagels !blueberry", "Plain bagel; Everything bagel"], ["bagels (-blueberry)", "Plain bagel; Everything bagel"],
  ["Order for Dec 28: 3 plain bagel, 2 everything bagel, 0 blueberry bagel", "Plain bagel; Everything bagel"], ["PO no 4512 bagels 3 cs", "Plain bagel; Everything bagel; Blueberry bagel"], ["cookies other than peanut butter", "Chocolate chip cookie; Cinnamon oat raisin cookie"],
  ["desserts apart from cookies, brownies and tiramisu, send 2 cs plain bagels", "New York cheesecake; Plain bagel"], ["donuts: powdered yes / frosted no / crunch no", "Powdered mini donuts"], ["bagels if you have them, if not muffins", "Plain bagel; Everything bagel; Blueberry bagel; Chocolate muffin; Banana nut muffin; Blueberry muffin"],
]) {
  const f = find(typed);
  if (f.unsure || f.matches.map((b) => b.name).join("; ") !== want) failures["ruled out"].push(`“${typed}” should list ${want}, not ${f.matches.map((b) => b.name).join("; ") || "nothing"}`);
}
// Peanut butter and banana nut are flavors here only beside the thing they come in, and never beside an allergy.
for (const typed of ["no peanut butter", "bagels, no peanut butter", "cookies, no peanut butter, we have an allergy", "muffins, allergic to banana nut", "muffins, no nuts", "cookies no peanuts", "nut-free cookies, no peanut butter"]) if (find(typed).need !== "diet" || order(typed).length > 0) failures.needs.push(typed);
// Each kind of "nothing to show" has its own words.
for (const [typed, want] of [["no bagels", "Tell Sales what to leave out."], ["no bagels or muffins please", "Tell Sales what to leave out."], ["gluten free bagels", "We can’t tell from here. Ask us."], ["do the muffins contain nuts", "We can’t tell from here. Ask us."], ["milk (-croissants)", "We couldn’t match the whole order. Ask Sales with your exact wording."], ["ribeye", "The Freeze sheet covers frozen meat and seafood."], ["ahi tuna", "This list is breads and pastries. Ask Sales about ahi tuna."], ["longanisa", "This list is breads and pastries. Ask Sales about longanisa."]])
  if (headline(find(typed)) !== want) failures["expected results"].push(`“${typed}” is headed “${headline(find(typed))}”`);

/* 9. Manners */
let polite = 0;
const SAYS_NO = /\b(?:no|not|none|never|without|w\/o|w\/out|minus|except|exclud\w+|besides|other than|apart from|but|dont|don't|skip|omit|avoid|hold|leave|keep|pass|zero|free|cancel|remove|lose|instead|x|0)\b| -\w/i;
const drawn = (typed) => {
  const f = find(typed);
  // With nothing to see, which of the "ask Sales" lines it is doesn't matter.
  return JSON.stringify((f.unsure ? [f.offer?.closest ?? []] : [f.matches, f.closest]).map((l) => l.map((b) => b.id)).filter((l) => l.length > 0));
};
for (const typed of searches.filter((t) => SAYS_NO.test(t) && !/\?$/.test(t))) {
  if (!mine()) continue;
  const was = drawn(typed);
  for (const said of [`${typed} please`, `${typed}, thanks`, `hi ${typed}`, `${typed} tnx`, `thanks ${typed}`, `${typed}, hi`, `${typed} ${["for now", "this time", "today", "on this order", "salamat", "ty"][polite % 6]}`, `please, ${typed}`]) {
    polite += 1;
    if (drawn(said) !== was) failures["ruled out"].push(`“${said}” doesn’t give what it gives without the manners`);
  }
}

// The same words at either end of every way of refusing two or three things.
const COURTESY = ["please", "pls", "plz", "thanks", "tnx", "tysm", "thank you", "ty", "salamat", "for now", "this time", "today", "on this order", "sir", "po"];
for (const set of [KIND_OUT, FLAVOR_OUT]) {
  const all = Object.keys(set);
  all.forEach((a, i) =>
    [1, 4, 9].forEach((gap, g) => {
      const [b, c] = [all[(i + gap) % all.length], all[(i + gap + 2) % all.length]];
      for (const typed of [`no ${a} or ${b}`, `no ${a} and ${b}`, `no ${a}, ${b} or ${c}`, `${["pastries", "breads and pastries", "desserts"][g]}, no ${a} or ${b}`]) {
        if (!mine()) continue;
        const was = drawn(typed);
        for (const word of COURTESY)
          for (const said of [`${typed}${word === "sir" || word === "po" ? "," : ""} ${word}`, `${word === "sir" || word === "po" ? "please" : word}, ${typed}`, `${word === "sir" ? "hi sir," : word === "po" ? "attn sales:" : word} ${typed}`]) {
            polite += 1;
            if (drawn(said) !== was) failures["ruled out"].push(`“${said}” doesn’t give what “${typed}” gives`);
          }
      }
    }),
  );
}

/* 10. The calendar */
const CLOSED = ["01-01 January 1|New Year’s Day", "02-09 February 9|Super Bowl", "07-21 July 21|Liberation Day", "09-07 September 7|Labor Day", "11-26 November 26|Thanksgiving", "12-08 December 8|Santa Marian Kamalen", "12-25 December 25|Christmas Day"];
const HALF = ["04-03 April 3|Good Friday", "12-24 December 24|Christmas Eve", "12-31 December 31|New Year’s Eve"];
for (const [list, half] of [[CLOSED, false], [HALF, true]])
  for (const line of list) {
    const [, on, date, name] = /^(\S+) (.+)\|(.+)$/.exec(line);
    const [m, d] = on.split("-").map(Number);
    const wrong = (typed, got) => failures["expected results"].push(`the hours for “${typed}” read ${JSON.stringify(got)}`);
    for (const say of [date, name, `${m}/${d}`]) {
      for (const typed of [`What are your hours on ${say}${say.includes("/") ? "/" : ", "}2026?`]) {
        const got = askedDay(typed, "2026-12-27");
        if (find(typed).help !== "hours" || got?.posted?.date !== `2026-${on}` || got.posted.half !== half || got.call !== undefined) wrong(typed, got);
      }
      const next = `are you open on ${say}${say.includes("/") ? "/" : ", "}2027?`;
      const other = askedDay(next, "2026-12-27");
      if (find(next).help !== "hours" || other?.posted || other?.call !== 2027) wrong(next, other);
      // Without a year it's the next one: IDI's calendar while that day is still ahead, and a call to Sales once it has gone by.
      const bare = `are you open on ${say}?`;
      const early = askedDay(bare, "2026-01-01");
      if (find(bare).help !== "hours" || early?.posted?.date !== `2026-${on}` || early.call !== undefined) wrong(bare, early);
      const late = askedDay(bare, "2027-01-02");
      if (late?.posted || !(late?.call >= 2027)) wrong(`${bare} (in 2027)`, late);
    }
  }
if (POSTED.length !== 10 || comingUp("2026-12-27").map((d) => d.name).join() !== "New Year’s Eve" || comingUp("2027-01-01").length !== 0) failures["expected results"].push("“Coming up” isn’t only what’s ahead");

/* 11. Made-up orders: every item in one is on the list, named under "Also in your question", or left out by name */
let seed = 7;
const any = (list) => list[(seed = (seed * 48271) % 2147483647) % list.length];
const FOODS_HERE = [...BREADS.map((b) => [b.name, (x) => x === b]), ...Object.entries(KIND_OUT).filter(([k]) => !/dough|batter/.test(k)).map(([k, re]) => [k, (x) => re.test(x.name)])];
const ELSEWHERE = ["milk", "napkins", "white rice", "paper towels", "coffee", "ketchup", "sugar", "canola oil"];
const HOW_MANY = ["", "2 cs ", "3 cases of ", "1 case ", "5 cs ", ""];
const orders = process.argv.includes("--trios") ? 10000 : 2000;
let held = 0;
for (let n = 0; n < orders; n += 1) {
  const counted = any([true, false]);
  const wants = Array.from({ length: any([2, 3, 3, 4, 5]) }, () => (any([1, 1, 1, 0]) ? any(FOODS_HERE) : [any(ELSEWHERE)]));
  const said = wants.map(([w]) => `${counted ? any(HOW_MANY.slice(1, 5)) : ""}${w}`);
  const and = any([", ", "\n", " and ", "; ", ", and "]);
  const no = any(["", "", ", no blueberry", ", no scones", " (no almond)", ", without raisin or cinnamon"]);
  const typed = `${any(["", "hi, ", "need ", "can I get "])}${said.slice(0, -1).join(and.includes("and") ? ", " : and)}${and}${said[said.length - 1]}${no}${any(["", " please", " by Friday", ". Thanks"])}`;
  if (!mine()) continue;
  const f = find(typed);
  if (f.unsure || f.need) {
    held += 1;
    continue;
  }
  const rows = [...f.matches, ...f.closest, ...f.maybe];
  // Nothing on the list at all: the page says so, and their words go to Sales.
  if (rows.length === 0) continue;
  const left = [/blueberry/i, /scone/i, /almond/i, /raisin|cinnamon/i][[", no blueberry", ", no scones", " (no almond)", ", without raisin or cinnamon"].indexOf(no)];
  for (const [name, is_] of wants) {
    const gone = is_ && left && BREADS.filter(is_).every((b) => left.test(b.name));
    if (is_ ? !gone && !rows.some(is_) : !f.missed.join("; ").includes(name)) failures["expected results"].push(`“${typed.replaceAll("\n", "⏎")}” dropped ${name} without a word`);
  }
}

/* 12. "Honey wheat and hot dog buns": a name beside another one keeps its own meaning */
let beside = 0;
const lastWord = (b) => b.name.split(" ").pop().replace(/s$/, "");
for (const a of BREADS)
  for (const b of BREADS) {
    if (lastWord(a) === lastWord(b) || !mine()) continue;
    const short = a.name.split(" ").slice(0, -1).join(" ");
    // "Blueberry and plain bagels" is two bagels, so a short name counts only when it's nothing with the other's last word.
    const alone = short.includes(" ") && find(short).matches.concat(find(short).closest).includes(a) && !BREADS.some((x) => `${short} ${lastWord(b)}`.toLowerCase().split(" ").every((w) => x.name.toLowerCase().includes(w)));
    for (const [typed, want] of [[`3 cases ${a.name} and 2 cases ${b.name}`, [a, b]], [`${a.name} and ${b.name}`, [a, b]], ...(alone ? [[`3 cases ${short} and 2 cases ${b.name}`, [a, b]], [`${short} and ${b.name}`, [a, b]]] : [])]) {
      beside += 1;
      const f = find(typed);
      const rows = [...f.matches, ...f.closest];
      for (const x of want) if (f.unsure || !rows.includes(x)) failures["expected results"].push(`“${typed}” lost ${x.name}`);
    }
  }
// Two or more sheets, all of them.
for (const a of SHEETS)
  for (const b of SHEETS)
    if (a !== b)
      for (const typed of [`price sheets for ${a.name} and ${b.name}`, `${a.name} sheet and ${b.name} sheet`, `${a.name} & ${b.name} price list please`]) {
        const f = find(typed);
        if (headline(f) !== "2 price sheets" || f.sheets.join() !== `${a.id},${b.id}`) failures["expected results"].push(`“${typed}” shows ${f.sheets ?? f.sheet ?? "no sheet"}`);
      }
// The heading names every brand that was left out, as it's written.
for (const [typed, want] of [["bread no wonder no honey", "2 items, leaving out Wonder and honey"], ["bread not wonder", "3 items, leaving out Wonder"], ["bread no natures own", "4 items, leaving out Nature’s Own"], ["bagels no blueberry", "2 bagels, leaving out blueberry"]])
  if (headline(find(typed)) !== want) failures["expected results"].push(`“${typed}” is headed “${headline(find(typed))}”`);

/* 13. Every size and count on the 47 rows, refused: no row that holds it, wherever it would have shown */
/** "6 boxes / case" isn't a 6 count, and it is 6 per case. */
const PER_CASE = /\bcases?\b|\/ ?cs\b/;
const holds = (n, unit, typed) => (b) => {
  const text = `${b.size ?? ""}, ${b.pack}`;
  const boxes = unit === "ct" && !PER_CASE.test(typed) && new RegExp(`(?<![\\d.])${n} (?:trays|boxes)`).test(b.pack) && !new RegExp(`(?<![\\d.])${n} (?:count|pkg)`).test(b.size ?? "");
  if (boxes) return false;
  return unit === "oz" || unit === "lb" ? new RegExp(`(?<![\\d.])${n} ${unit}`).test(text) : [...text.matchAll(/(?<![\d.x] ?)(\d+) (?:ea|ct|count|pkg|trays|boxes|cut|\/)/g)].some((m) => m[1] === String(n));
};
const SIZES = [...new Set(BREADS.flatMap((b) => [...`${b.size ?? ""}, ${b.pack}`.matchAll(/([\d.]+) (oz|lb)/g)].map((m) => `${m[1]} ${m[2]}`)))].map((t) => t.split(" "));
const COUNTS = [...new Set(BREADS.flatMap((b) => [...`${b.size ?? ""}, ${b.pack}`.matchAll(/(?<![\d.x] ?)(\d+) (?:ea|ct|count|pkg|trays|boxes|cut|\/ case)/g)].map((m) => m[1])))];
const NO_SIZE = [(x, u) => `no ${x} ${u}`, (x, u) => `no ${x}${u} packs`, (x, u) => `not the ${x} ${u}`, (x, u) => `without ${x}${u}`, (x, u) => `nothing in ${x} ${u} bags`, (x, u) => `but no ${x} ${u} packs please`, (x, u) => `leave out the ${x}-${u} ones`];
const NO_COUNT = [(x) => `no ${x} ea`, (x) => `no ${x} per case`, (x) => `without ${x}ct`, (x) => `not the ${x} ea packs`, (x) => `no ${x}/cs`, (x) => `no packs of ${x}`, (x) => `but no ${x} ea packs please`];
const LEADS = ["", "pastries", "breads and pastries", "I need croissants", "bagels", "Wonder buns", "muffins", "donuts", "desserts", "Swedish horns", "Le Chef", "bread"];
let sizes = 0;
let sizesShown = 0;
for (const [list, ways] of [[SIZES, NO_SIZE], [COUNTS.map((n) => [n, "ct"]), NO_COUNT]])
  for (const [n, unit] of list)
    for (const say of ways)
      for (const lead of LEADS)
        for (const typed of lead ? [`${lead} ${say(n, unit)}`, `${lead}, ${say(n, unit)}`] : [say(n, unit)]) {
          sizes += 1;
          never(typed, holds(n, unit, typed));
          if (lead && shownOf(typed).length > 0) sizesShown += 1;
        }
for (const [typed, want] of [["bagels no 4 oz packs", "2 bagels, leaving out 4 oz"], ["Wonder buns no 13 oz packs", "1 bun, leaving out 13 oz"], ["I need croissants, but no 72 ea packs please", "5 croissants, leaving out 72 ea"], ["scones no blueberry", "1 scone, leaving out blueberry"], ["5 cs hamburger buns, 5 cs hotdog buns, 2 cs Wonder white, tysm!!", "3 items on the list. Ask Sales about your order."], ["Muffins, no raw batter", "3 muffins, leaving out batter"]])
  if (headline(find(typed)) !== want) failures["expected results"].push(`“${typed}” is headed “${headline(find(typed))}”`);
// The note about what's in them goes with a food they left out, not with a size.
if (find("bagels no 4 oz packs").byName || !find("scones no blueberry").byName) failures["expected results"].push("the note about ingredients is on the wrong search");

/* 14. Six ordinary ways to say what they need beside what they don't, over every two kinds: the one shows, the other never does */
const KIND_IN = Object.entries(KIND_OUT).filter(([k]) => !/dough|batter|puff/.test(k));
const FLAVORED = [["bagels", "plain", "blueberry", "everything"], ["muffins", "chocolate", "blueberry", "banana nut"], ["donuts", "powdered", "frosted", "crunch"], ["cookies", "chocolate chip", "cinnamon oat raisin", ""], ["scones", "chocolate", "blueberry", ""], ["cheesecakes", "new york", "oreo", ""], ["danish", "apple", "bear claw", ""], ["croissants", "butter", "almond", "blueberry cream cheese"]];
let shapes = 0;
const wanted = (typed, yes, no) => {
  if (!mine()) return;
  shapes += 1;
  const f = find(typed);
  const rows = [...f.matches, ...f.closest];
  if (f.unsure || f.need || !rows.some((b) => yes.test(b.name)) || rows.some((b) => no.test(b.name))) failures["ruled out"].push(`“${typed}” lists ${f.unsure ? "nothing yet" : rows.map((b) => b.name).join("; ") || "nothing"}`);
};
for (const [a, reA] of KIND_IN)
  for (const [b, reB] of KIND_IN) {
    if (a === b) continue;
    for (const typed of [`we're good on ${a}, need ${b}`, `got enough ${a}, send ${b}`, `${b} yes ${a} no`, `5 cs ${b}, ${a} not needed`, `${b}, no ${a}, no other kinds`, `we have plenty of ${a}, please send 2 cs ${b}`, `${a} not needed, ${b} please`]) wanted(typed, reB, reA);
  }
for (const [kind, x, y, z] of FLAVORED) {
  const re = (w) => new RegExp(w.split(" ").join(".*"), "i");
  for (const [p, q] of [[x, y], [y, x], ...(z ? [[x, z], [z, x], [y, z], [z, y]] : [])])
    for (const typed of [`all the ${kind} but not ${q}`, `all the ${kind} but not the ${q} ones`, `only ${p} ${kind}, no other flavors`, `just ${p} ${kind}, no others`, `5 ${p} ${kind}, ${q} not needed`, `got enough ${q} ${kind}, send ${p}`, `we're good on ${q} ${kind}, need ${p} ${kind}`, `${p} ${kind} yes ${q} ${kind} no`])
      // "Croissants, no butter" may be about what's in them, so that one goes to Sales.
      if (q !== "butter" || typed.includes("butter croissants")) wanted(typed, re(p), re(q));
}
// A no that says the item's name again narrows it, and what comes after ", and" is still wanted.
for (const [kind, x, y] of FLAVORED)
  for (const [other, re] of [["hot dog buns", /hot dog/i], ["tiramisu", /tiramisu/i], ["brownies", /brownie/i]])
    for (const no of [x, y]) for (const typed of [`${kind}, no ${no} ${kind}, and ${other}`, `${kind} and ${other} but no ${no} ${kind}`, `${kind}, not the ${no} ${kind}, and 2 cs ${other}`]) wanted(typed, re, new RegExp(`${no.split(" ").join(".*")}.*${kind.replace(/s$/, "")}`, "i"));

/* 15. The same thing said another way gives the same rows. */
let twice = 0;
const said = (typed) => {
  const f = find(typed);
  const all = (l) => l.map((b) => b.id).sort().join();
  return `${f.need || ""}|${f.unsure ?? ""}|${all(f.matches)}|${all(f.closest)}|${f.sheet ?? ""}|${f.unsure && f.offer ? all([...f.offer.matches, ...f.offer.closest]) : ""}`;
};
const same = (typed, as) => {
  if (!mine()) return;
  twice += 1;
  if (said(typed) !== said(as)) failures["expected results"].push(`“${typed}” isn’t “${as}”: ${headline(find(typed))} / ${headline(find(as))}`);
};
/** Every count printed on a row, read from the digits. */
const countsOn = (b, typed = "per case") => [...`${b.size ?? ""} , ${b.pack}`.matchAll(/(?<![\d.])(\d+) ?(ct|count|cut|ea|pkg|pack|trays?|box|bags?|\/)/g)].filter((m) => PER_CASE.test(typed) || !/^(?:tray|box)/.test(m[2])).map((m) => Number(m[1]));
const NOUNS = { bagels: /bagel$/, "Wonder buns": /buns$/, loaves: /loaf$/, croissants: /croissant$/, cheesecakes: /cheesecake$/, brownies: /brownie$/, cookies: /cookie$/, muffins: /muffin$/, "muffin batter": /muffin batter$/, scones: /scone$/, danish: /danish$/, donuts: /donuts$/, "cinnamon rolls": /cinnamon roll$/i, tiramisu: /tiramisu/i, claws: /claw/ };
const NO_VERBS = ["no", "not", "leave out", "exclude", "excluding", "skip", "without", "minus", "except", "hold", "omit", "avoid", "w/o", "no more", "leave out the", "skip the", "hold the", "don't send"];
const COUNT_SAID = [(n) => `packs of ${n}`, (n) => `cases of ${n}`, (n) => `${n} packs`, (n) => `${n}-packs`, (n) => `${n} in a pack`, (n) => `${n} to a pack`, (n) => `${n} per case`, (n) => `${n} ea`, (n) => `${n} count`, (n) => `${n}ct`, (n) => `${n}/case`, (n) => `${n}s`, (n) => `${n} pcs`];
const politely = (typed) => ["please", "thanks", "tnx", "hi"].flatMap((m) => [`${m} ${typed}`, `${typed} ${m}`]);
for (const [noun, re] of Object.entries(NOUNS)) {
  const kin = BREADS.filter((b) => re.test(b.name));
  if (kin.length === 0) failures["expected results"].push(`no rows for ${noun}`);
  for (const n of new Set(kin.flatMap(countsOn))) {
    const as = `${noun} no ${n} ct`;
    never(as, (b) => countsOn(b, as).includes(n));
    for (const no of NO_VERBS) for (const count of COUNT_SAID) {
      const typed = `${noun} ${no} ${count(n)}`;
      const plainly = PER_CASE.test(typed) ? `${noun} no ${n} per case` : as;
      const out = (b) => countsOn(b, typed).includes(n);
      same(typed, plainly);
      never(typed, out);
      if (no === "leave out" || no === "no") for (const t of politely(typed)) same(t, plainly);
      // The no first, and the no last.
      if (no === "leave out" || no === "no") never(`${no} ${count(n)}, ${noun}`, out);
    }
    for (const count of COUNT_SAID) for (const typed of [`${noun}, leave ${count(n)} out`, `${noun}, ${count(n)}: no`]) same(typed, PER_CASE.test(typed) ? `${noun} no ${n} per case` : as);
  }
}
/* "Scones. Chocolate no blueberry yes", for every two flavors of a kind, in both orders. */
const FLAVORS_OF = { bagels: ["plain", "everything", "blueberry"], muffins: ["chocolate", "blueberry"], scones: ["chocolate", "blueberry"], croissants: ["almond", "blueberry", "fudge"], donuts: ["powdered", "frosted", "crunch"], danish: ["apple"], brownies: ["fudge"], batter: ["blueberry", "cappuccino", "double chocolate chip"], "mini donuts": ["powdered", "frosted", "crunch"] };
const other = (flavor) => (b) => new RegExp(flavor.split(" ")[0], "i").test(b.name);
for (const [kind, flavors] of Object.entries(FLAVORS_OF))
  for (const a of flavors) for (const c of flavors) {
    if (a === c) continue;
    const as = `${kind}: ${a} no, ${c} yes`;
    for (const typed of [`${kind}. ${a} no ${c} yes`, `${kind}. ${c} yes ${a} no`, `${kind}: ${a} no ${c} yes`, `${kind} - ${a} no ${c} yes`, `${kind} / ${a} no / ${c} yes`, `${kind}\n${a} no\n${c} yes`]) {
      same(typed, as);
      never(typed, other(a));
      for (const t of politely(typed)) never(t, other(a));
    }
    // A dash or a 0 where the amount goes orders none of it.
    for (const none of [" -", " 0", " x0", " 0 cs", ": 0", " none", " –"]) for (const typed of [`2 cs ${c} ${kind}, ${a} ${kind}${none}`, `${c} ${kind} 2 cs\n${a} ${kind}${none}`, `${a} ${kind}${none}\n${c} ${kind} 2 cs`]) never(typed, other(a));
    same(`${kind} ${a} x2, ${c} x3`, `2 cs ${a} ${kind}, 3 cs ${c} ${kind}`);
    same(`Order for Monday: ${kind} ${a} x2, ${c} x3`, `2 cs ${a} ${kind}, 3 cs ${c} ${kind}`);
  }
/* Each sheet by its own name, with every word for a price list, in any order, and with a slip in it. */
const SHEET_SAID = { produce: ["produce", "prodcue", "poduce"], air: ["air-flown", "airflown", "air flown produce", "airflwn"], cheese: ["cheese", "chese", "cheeze"], freeze: ["freeze", "frozen", "freze"], specialty: ["specialty", "specalty", "speciality"], lechef: ["le chef", "lechef", "le chef bakery", "le cheff"], snack: ["snack", "bread and snack", "snacks", "bread & snack", "snak"] };
const DOCS = ["sheet", "sheets", "list", "price list", "price sheet", "prices", "pricing", "specials", "shet"];
for (const [id, names] of Object.entries(SHEET_SAID)) for (const name of names) for (const doc of DOCS)
  for (const typed of [`${name} ${doc}`, `${doc} ${name}`, `${doc} for ${name}`, `the latest ${name} ${doc} please`, `do you have the ${name} ${doc}?`, `can i get this week's ${name} ${doc}`]) {
    if (!mine()) continue;
    twice += 1;
    const f = find(typed);
    if (f.sheet !== id || f.matches.length + f.closest.length > 0 || f.sheets || f.unsure || headline(f) !== "1 price sheet") failures["expected results"].push(`“${typed}” gives ${f.sheet ?? f.sheets ?? "no sheet"}, wanted ${id} (${headline(f)})`);
  }
/* "Muffins no batter and croissants no dough": every two kinds, each with its own no. */
const OWN_NO = { bagels: "blueberry", muffins: "batter", croissants: "dough", donuts: "powdered", scones: "chocolate", cookies: "oreo", danish: "apple", cheesecakes: "oreo", batter: "cappuccino" };
for (const [x, nx] of Object.entries(OWN_NO)) for (const [y, ny] of Object.entries(OWN_NO)) {
  if (x === y || /batter/.test(x + nx) && /batter/.test(y + ny)) continue;
  const typed = `${x} no ${nx} and ${y} no ${ny}`;
  for (const t of [`${x} no ${nx}, ${y} no ${ny}`, `${x} without ${nx} and ${y} without ${ny}`, `2 cs ${x} no ${nx} and 1 cs ${y} no ${ny}`]) same(t.replace(/2 cs |1 cs /g, ""), typed);
  if (!mine()) continue;
  twice += 1;
  const f = find(typed);
  const rows = [...f.matches, ...f.closest];
  const kinds = [x, y].map((k) => k.replace(/s$/, "").replace("cheesecake", "cheesecake"));
  if (f.need || f.unsure || !kinds.every((k) => rows.some((b) => b.name.toLowerCase().includes(k)))) failures["expected results"].push(`“${typed}” gives ${rows.length} rows (${headline(f)})`);
}
/* "Non-blueberry muffins", for every flavor and kind. */
const FLAVOR_WORDS = [...new Set(BREADS.flatMap((b) => b.name.toLowerCase().split(/[^a-z]+/)))].filter((w) => /^(?:plain|everything|blueberry|almond|chocolate|butter|fudge|oreo|apple|cinnamon|raisin|custard|cappuccino|banana|powdered|frosted|crunch|cheese|honey|cream)$/.test(w));
const kindOf = (b) => (/(bagel|muffin batter|muffin|croissant dough|croissant|donut|scone|cookie|danish|brownie|cheesecake|loaf|roll|snail)s?$/i.exec(b.name) ?? [])[1]?.toLowerCase();
for (const kind of new Set(BREADS.map(kindOf).filter(Boolean))) for (const w of FLAVOR_WORDS) {
  const many = kind.replace(/loaf$/, "loave").replace(/$/, "s").replace("batters", "batter").replace("doughs", "dough").replace("danishs", "danish");
  for (const typed of [`non-${w} ${many}`, `non ${w} ${many}`]) {
    same(typed, `${many}, not ${w}`);
    never(typed, (b) => kindOf(b) === kind && b.name.toLowerCase().includes(w));
  }
}

/* 16. A "no" after two or three names covers all of them, however they're joined. Run out and wanting more is still an order. */
const JOINS = [" and ", " or ", " & ", " / ", ", "];
const AFTERWARDS = ["are off the list", "are a no go", "are out", "didn't sell", "are not needed", "are both a no"];
const KINDS_SAID = ["muffins", "scones", "croissants", "brownies", "hot dog buns", "tiramisu"];
const rowsOf = (noun) => (b) => b.name.toLowerCase().includes(noun.replace(/s$/, ""));
for (const a of KINDS_SAID) for (const c of KINDS_SAID) {
  if (a === c) continue;
  for (const join of JOINS) for (const no of AFTERWARDS) {
    never(`${a}${join}${c} ${no}`, (b) => rowsOf(a)(b) || rowsOf(c)(b));
    never(`2 cs plain bagels, ${a}${join}${c} ${no}`, (b) => rowsOf(a)(b) || rowsOf(c)(b));
    never(`${a}${join === ", " ? ", " : join}${c}${join}cookies ${no}`, (b) => rowsOf(a)(b) || rowsOf(c)(b) || rowsOf("cookies")(b));
  }
  if (!mine()) continue;
  const f = find(`${a} and ${c} are sold out here, send 2 cases`);
  const got = [...f.matches, ...f.closest];
  if (!got.some(rowsOf(a)) || !got.some(rowsOf(c))) failures["expected results"].push(`${a} and ${c} are sold out here: ${headline(f)}`);
}
for (const [kind, flavors] of Object.entries(FLAVORS_OF)) for (const a of flavors) for (const c of flavors) {
  if (a === c || flavors.length < 3) continue;
  for (const join of JOINS) for (const no of AFTERWARDS) for (const typed of [`${kind}, ${a}${join}${c} ${no}`, `${a}${join}${c} ${kind} ${no}`]) never(typed, (b) => rowsOf(kind)(b) && (other(a)(b) || other(c)(b)));
}
/* Every brand left out of the whole list, and out of the bakery. */
for (const brand of new Set(BREADS.map((b) => b.brand.replace("’", "'").replace(/ Bakery$/, ""))))
  for (const say of [(x) => `bakery without ${x}`, (x) => `items not from ${x}`, (x) => `everything except ${x}`, (x) => `all items but no ${x}`, (x) => `any brand but ${x}`, (x) => `products other than ${x}`, (x) => `bakery items, no ${x}`]) {
    if (!mine()) continue;
    twice += 1;
    const rest = BREADS.filter((b) => !b.brand.replace("’", "'").startsWith(brand));
    const f = find(say(brand));
    if (f.matches.length !== rest.length || !rest.every((b) => f.matches.includes(b)) || f.closest.length > 0) failures["ruled out"].push(`“${say(brand)}” shows ${f.matches.length} of ${rest.length} (${headline(f)})`);
  }
/* Joined questions, two and three deep: always an answer or a way to ask, and the item in them is shown. */
const CLAUSES = ["the office is open saturday", "we can pick up on friday", "you deliver to saipan", "you have scones"];
for (const start of ["do you know if", "can you tell me if", "not sure whether", "wondering if"]) for (const a of CLAUSES) for (const join of [" or if ", " and if ", ", if not, whether ", " and whether "]) for (const c of CLAUSES) {
  if (a === c) continue;
  for (const typed of [`${start} ${a}${join}${c}`, `${start} ${a}${join}${c}${join}${CLAUSES.find((x) => x !== a && x !== c)}`]) {
    if (!mine()) continue;
    twice += 1;
    const f = find(typed);
    const got = [...f.matches, ...f.closest];
    if (!headline(f) || (typed.includes("scones") && !f.need && !got.some((b) => /scone$/.test(b.name)))) failures["no answer"].push(`${typed}: ${headline(f)}`);
  }
}

/* 6. Nothing typed goes unanswered or stops the page */
const ODD = ["hello", "the", "hi there", "and", "please", "a", "?", "%", "(((", "\\", "|", ";", "'", '"', "🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷", "constructor", "__proto__", "toString", "hasOwnProperty", "x".repeat(3000), "bagel ".repeat(500), "without", "no", "free", "keep out"];
for (const typed of ODD) {
  try {
    const f = find(typed);
    const rows = f.matches.length + f.closest.length;
    // The page puts "Ask us" beside every answer that isn't a full list of rows, and an Ask on every row.
    if (f.all && rows === 0 && !f.sheet) failures["no answer"].push(`“${typed.slice(0, 20)}”`);
    if (/isn’t|don’t (?:have|sell|carry)|no such/i.test(headline(f))) failures["no answer"].push(`“${typed.slice(0, 20)}” is headed “${headline(f)}”`);
    follow(typed);
  } catch (e) {
    failures["no answer"].push(`“${typed.slice(0, 20)}” broke the search: ${e.message}`);
  }
}

/* 7. Sentences that aren't plain searches */
let sentences = 0;
const lists7 = [readFileSync(join(here, "refusals.txt"), "utf8").split("\n").filter((l) => l.trim() && !l.startsWith("#"))];
const kit = readFileSync(join(here, "../../../scripts/plain-check.mjs"), "utf8");
const theirs = (name) => [...(kit.match(new RegExp(`const ${name} = \\[([^]*?)\\n\\];`))?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => JSON.parse(`"${m[1]}"`));
const SIX = ["croissants", "blueberry bagels", "hot dog buns", "cheesecake", "muffin batter", "tiramisu cake"];
lists7.push(SIX.flatMap((x) => theirs("NOT_PLAIN").map((t) => t.replaceAll("X", x))));
const names = SIX.map((x) => x.replace(/s$/, "").split(" "));
for (const typed of lists7.flat()) {
  // "Can the hot dog blueberry bagels order" names nothing anyone sells. The croissant one is checked.
  if (/can the hot dog (?!croissants)/.test(typed)) continue;
  if (!mine()) continue;
  sentences += 1;
  const f = find(typed);
  const about = names.filter((words) => typed.includes(words.join(" ")));
  const showing = f.unsure ? [] : [...f.matches, ...f.closest].filter((b) => about.length === 0 || about.some((words) => words.every((w) => b.name.toLowerCase().includes(w))));
  // Nothing here is packed 12 x 1 lb, so leaving that size out leaves every row in.
  const size = /no 12 [x×] 1 lb/.test(typed) ? /\b12 \/ 1 lb/ : /no 16/.test(typed) ? /\b(?:16|24|28) oz/ : /no 24\/cs/.test(typed) ? /\b24\b/ : /no 72 ea/.test(typed) ? /\b72 ea/ : /no 6 per case/.test(typed) ? /(?:^| )6 (?:ea|count|boxes)/ : /no 12 slice/.test(typed) ? /\b12 (?:ea|cut|count)/ : /no 6 or 12/.test(typed) ? /\b(?:6|12) (?:ea|ct|pkg|pack)/ : /no 5[ -]in/.test(typed) ? /\b5(?:-| )?(?:in|")/ : /./;
  if (showing.some((b) => size.test(`${b.size ?? ""} ${b.pack}`))) failures["not a plain search"].push(`“${typed}” shows ${showing[0].name}`);
}
if (lists7[1].length < 600) failures["not a plain search"].push("the kit's list couldn't be read");
for (const typed of SIX.flatMap((x) => theirs("PLAIN").map((t) => t.replaceAll("X", x)))) {
  if (!mine()) continue;
  sentences += 1;
  const f = find(typed);
  // No pack here is 14 pounds, so "no smaller than 14 lb croissants" rightly lists nothing.
  if (f.unsure || (f.need && !/no smaller than/.test(typed))) failures["not a plain search"].push(`“${typed}” is plain, and it closed`);
}
const opens = [...new Set([...searches, ...plainOnes])].filter(mine).map((t) => find(t)).filter((f) => f.matches.length + f.closest.length > 0 || f.sheet);
const asksFirst = new Set(lines.filter((l) => / \| asks first/.test(l)).map((l) => l.split(" | ")[0].trim()));
const closed = opens.filter((f) => f.unsure && !asksFirst.has(f.typed));
if (closed.length / opens.length > 0.02) failures["not a plain search"].push(`${closed.length} of ${opens.length} ordinary searches closed`);

/* 17. The lead's list before a report: a "no" after the name, one item of several, and everyday orders. */
let precheck = 0;
{
  const tame = BREADS.map((b) => b.name.toLowerCase().replace(/[’']/g, "'"));
  let seed = 7;
  const pick = (n) => ((seed = (seed * 16807) % 2147483647), seed % n);
  const clash = (x, y) => x === y || tame[x].includes(tame[y]) || tame[y].includes(tame[x]) || find(tame[x]).matches.includes(BREADS[y]) || find(tame[y]).matches.includes(BREADS[x]);
  const trio = () => { for (;;) { const t = [pick(47), pick(47), pick(47)]; if (!clash(t[0], t[1]) && !clash(t[0], t[2]) && !clash(t[1], t[2])) return t; } };
  const PRE = [
    ["A is the one I don't want. B please.", "B", "A"], ["A I don't need. B please", "B", "A"], ["A isn't what I want. B please", "B", "A"],
    ["A and B are off the list. What else do you have?", "", "AB"], ["A and B are a no go, send 2 cs C", "C", "AB"], ["A & B didn't sell, C please", "C", "AB"],
    ["A, B and C are out", "", "ABC"], ["A and B are sold out here, send 2 cs", "AB", ""],
    ["A (skip), B, C", "BC", "A"], ["B, A (skip), C", "BC", "A"], ["A or B but not C", "AB", "C"], ["A + B - C", "", "C"],
    ["2 cs A, 1 cs B for our new place in Tumon. Opening Jan 15. Thanks! - Ben", "AB*", ""], ["We don't have a wholesale account yet, need 5 cs A", "A", ""],
    ["u got A", "A!", ""], ["do yall have A", "A!", ""], ["can u send A", "A!", ""], ["do ur guys have A", "A", ""],
    // A "no" beats a "yes", wherever each one is.
    ["A or B but no B", "A", "B"], ["A and B, scratch B", "A", "B"], ["A and B, drop the B", "A", "B"], ["no thanks on A, B please", "B", "A"], ["not a fan of A. B 5 cases", "B", "A"],
    ["we're loaded with A so just the B", "", "A"], ["A and B, just the second one", "", "A"], ["got burned on A last time. 2 cs B", "B", "A"], ["drowning in A here. 3 cs B", "B", "A"], ["hold back on the A, B please", "B", "A"], ["B 2 cs, A 1 cs, cancel A", "B", "A"],
    ["Mosa's - 4 cs A, 2 cs B", "AB*", ""], ["P.O. 4471 - 12 bx A, 6 bx B", "AB*", ""], ["Tumon Bay Mall - 12 A, 6 B", "AB*", ""], ["can you drop 5 cases A tomorrow", "A", ""], ["no A left, send 4", "A", ""], ["no A on the shelf, need 3 cases", "A", ""], ["no A left, send 4 cs B", "B", ""],
    // The amount on either side, the "no" however it's typed, and something else beside it.
    ["A qty 12", "A", ""], ["A qty: 12", "A", ""], ["A quantity 4", "A", ""], ["A ea 5", "A", ""], ["A x5", "A", ""], ["A 10 B 6", "AB", ""], ["PO#4471 A 10", "A", ""], ["A qty 5, B qty 6", "AB*", ""],
    ["A w/o B", "", "B"], ["5 cs A (NOT B)", "A", "B"], ["2 cs A, no B, and 2 cs C", "AC", "B"], ["Hey, could you guys send over a couple cases of A to our restaurant tomorrow morning?", "A*", ""],
    // Signed, addressed, held, and a "no" for something that isn't on the list.
    ["4 cs A, 2 cs B -Joe", "AB*", ""], ["4 cs A, 2 cs B - Joe", "AB*", ""], ["4 cs A, 2 cs B (Joe @ Proa)", "AB*", ""], ["4 cs A, 2 cs B. Thanks! -Joe at Proa", "AB*", ""], ["4 cs A, 2 cs B from Proa", "AB*", ""], ["4 cs A, 2 cs B -Mia", "AB*", ""], ["4 cs A, 2 cs B -- Vic", "AB*", ""],
    ["It's Dan from Cove Bakery, need 3 cs A", "A*", ""], ["2 cs A, deliver to 123 Marine Corps Dr", "A*", ""], ["2 cs A, 1 cs B, deliver to 45 Route 4", "AB*", ""], ["5 cs A; hold B", "A", "B"], ["5 cs A, no mangoes", "A", ""], ["A, no toilet paper", "A", ""], ["cancel the A keep the B", "B", "A"], ["nix the A, double the B", "B", "A"],
    ["A 3 B 2 C 1", "ABC", ""], ["A x3 B x2", "AB", ""], ["A x4", "A", ""], ["A qty 4", "A", ""], ["2 boxes A", "A", ""], ["can you quote a case each of A, B and C", "ABC", ""], ["order: 5 A, 5 B, 10 C", "ABC", ""],
    ["A or mangoes", "A?", ""], ["A or toilet paper", "A?", ""],
  ];
  for (let round = 0; round < 200; round += 1) {
    const t = trio();
    const of_ = (letters) => [...letters].map((l) => BREADS[t["ABC".indexOf(l)]]);
    for (const [shape, want, out] of PRE) {
      if (!mine()) continue;
      precheck += 1;
      const typed = shape.replace(/\b[ABC]\b/g, (l) => tame[t["ABC".indexOf(l)]]);
      const f = find(typed);
      const on = f.unsure ? [] : [...f.matches, ...f.closest];
      const behind = f.unsure && f.offer ? [...f.offer.matches, ...f.offer.closest] : [];
      for (const b of of_(out)) if (on.includes(b) || behind.includes(b)) failures["ruled out"].push(`“${typed}” shows ${b.name}`);
      for (const b of of_(want.replace(/\W/g, ""))) if (!on.includes(b)) failures["expected results"].push(`“${typed}” doesn’t show ${b.name} (${headline(f)})`);
      if (want.includes("*") && f.missed.length > 0) failures["expected results"].push(`“${typed}” also names ${f.missed.join(", ")}`);
      if (want.includes("?") && !f.missed.some((m) => /mango|toilet paper/i.test(m))) failures["expected results"].push(`“${typed}” drops the other thing (${headline(f)})`);
    if (want.includes("!") && !f.matches.includes(of_("A")[0])) failures["expected results"].push(`“${typed}” is only close (${headline(f)})`);
      if (/leaving out/.test(headline(f)) && of_(want.replace(/\W/g, "")).some((b) => headline(f).toLowerCase().split("leaving out")[1].includes(b.name.toLowerCase()))) failures["ruled out"].push(`“${typed}” is headed “${headline(f)}”`);
    }
  }
  // They tapped A and wrote about B: Preview asks first. It never asks when their words name A too, or nothing at all.
  for (let round = 0; round < 200; round += 1) {
    const [x, y] = trio();
    if (!mine()) continue;
    precheck += 1;
    // "Chocolate muffin" could still be the double chocolate one.
    if (tame[y].split(" ").every((w) => tame[x].includes(w))) continue;
    for (const typed of [`make that 2 cs ${tame[y]} only`, `no ${tame[x]}, 2 cs ${tame[y]}`]) if (!namesAnother(typed, BREADS[x].name)) failures["expected results"].push(`“${typed}” goes out with ${BREADS[x].name}`);
    for (const typed of [`2 cs ${tame[x]} and 1 cs ${tame[y]}`, "2 cs please, for Friday", "do they come sliced?"]) if (namesAnother(typed, BREADS[x].name)) failures["expected results"].push(`“${typed}” asks about ${BREADS[x].name}`);
  }
  // They tapped an item and then asked about something else altogether.
  for (const typed of ["I changed my mind, how do I open an account instead?", "how do I open an account?", "never mind, do you carry rice?", "what are your office hours?", "what's your fax number?"]) for (const b of [BREADS[0].name, SHEETS[0].name]) if (!namesAnother(typed, b)) failures["expected results"].push(`“${typed}” goes out with ${b}`);
  for (const typed of ["what does this cost?", "can I pick this up Friday?", "do you deliver to Saipan?", "how many per case?", "please call me", "what's the price?"]) if (namesAnother(typed, BREADS[0].name)) failures["expected results"].push(`“${typed}” asks about ${BREADS[0].name}`);
  // Any two or three items counted without commas are the same rows as with them.
  for (let round = 0; round < 80; round += 1) {
    if (!mine()) continue;
    precheck += 1;
    const t = trio().map((i) => tame[i]);
    const [bare, commas] = [" ", ", "].map((joint) => find(t.map((name, i) => `${i + 1} ${name}`).join(joint)));
    const names = (f) => [...f.matches, ...f.closest].map((b) => b.name).sort().join("; ");
    if (names(bare) !== names(commas) || !bare.several) failures["expected results"].push(`“${bare.typed}” gives ${names(bare)}, and with commas ${names(commas)}`);
  }
  // A no to a group leaves out every item the sheet puts in it, in the rows, the closest and the offers.
  const SWEDISH = /^(?:swedish horns|raisin snails|breakfast claw)/i;
  const GROUPS = [
    [["croissants", "pastries", "breakfast"], ["filled croissants"], /^(?:almond filled|chocolate bar|blueberry cream cheese|rectangle chocolate fudge) croissant$|filled croissant dough$/i],
    [["danish", "pastries"], ["filled danish"], /^apple danish$/i],
    [["pastries", "snack packs", "svenhards"], ["danish", "danishes"], new RegExp(`danish$|${SWEDISH.source}`, "i")],
    [["pastries", "danish", "snack packs"], ["swedish danish"], SWEDISH],
    [["croissants", "pastries"], ["dough", "croissant dough"], /dough/i],
    [["muffins", "desserts"], ["batter", "muffin batter"], /batter/i],
    [["donuts", "snack packs", "desserts"], ["mini", "mini donuts"], /mini donuts/i],
    [["bread", "breads"], ["loaves"], /loaf$/i],
    [["bread", "breads"], ["buns"], /buns$/i],
  ];
  for (const [wholes, outs, re] of GROUPS) for (const whole of wholes) for (const out of outs) for (const shape of ["K no G", "K, no G", "K without G", "K, but no G", "no G, K", "K (no G)", "K, leave out the G", "K except G"]) {
    if (!mine()) continue;
    precheck += 1;
    const typed = shape.replace("K", whole).replace("G", out);
    const f = find(typed);
    for (const b of [...f.matches, ...f.closest, ...(f.offer?.matches ?? []), ...(f.offer?.closest ?? [])]) if (re.test(b.name)) failures["ruled out"].push(`“${typed}” shows ${b.name}`);
  }
  const FAMILY = { bagels: /bagel$/, muffins: /muffin$/, croissants: /croissant$/, donuts: /donuts$/, scones: /scone$/, cookies: /cookie$/ };
  for (const [kind, re] of Object.entries(FAMILY)) for (const b of BREADS.filter((x) => re.test(x.name) && !/cheesecake/.test(x.name))) {
    const flavor = b.name.toLowerCase().replace(re, "").trim();
    for (const shape of ["K other than F", "K besides F", "any K but F", "K, any but F", "K, any but the F ones", "all K cept F", "K (no F)", "K apart from the F"]) {
      if (!mine()) continue;
      precheck += 1;
      const typed = shape.replace("K", kind).replace("F", flavor);
      const f = find(typed);
      const on = f.unsure ? [...(f.offer?.matches ?? []), ...(f.offer?.closest ?? [])] : [...f.matches, ...f.closest];
      if (on.includes(b)) failures["ruled out"].push(`“${typed}” shows ${b.name}`);
      if (!f.need && !on.some((x) => re.test(x.name))) failures["expected results"].push(`“${typed}” shows no other ${kind} (${headline(f)})`);
    }
  }
  // "Blueberry muffins and plain bagels, no bagels": the bagel is out, and the muffin isn't.
  const KINDS_ = Object.entries(FAMILY).flatMap(([kind, re]) => BREADS.filter((b) => re.test(b.name) && !/cheesecake/.test(b.name)).map((b) => [kind, b]));
  for (const [k1, a] of KINDS_) for (const [k2, b] of KINDS_) for (const typed of [`${tame[BREADS.indexOf(a)]} and ${tame[BREADS.indexOf(b)]}, no ${k2}`, `${tame[BREADS.indexOf(b)]}, ${tame[BREADS.indexOf(a)]}, but no ${k2}`]) {
    if (k1 === k2 || !mine()) continue;
    precheck += 1;
    const f = find(typed);
    const on = f.unsure ? [...(f.offer?.matches ?? []), ...(f.offer?.closest ?? [])] : [...f.matches, ...f.closest];
    if (on.some((x) => FAMILY[k2].test(x.name))) failures["ruled out"].push(`“${typed}” shows a refused kind`);
    if (!on.includes(a)) failures["expected results"].push(`“${typed}” doesn’t show ${a.name} (${headline(f)})`);
  }
  for (const island of ["Saipan", "Rota", "Tinian", "Palau", "Chuuk", "Pohnpei"]) for (const typed of [`do u deliver to ${island}`, `do you deliver to ${island}?`, `can u ship to ${island}`]) if (find(typed).help !== "islands") failures["expected results"].push(`${typed}: ${headline(find(typed))}`);
}

/* 18. The sheet that covers each food, and Sales for a food on none. */
{
  const flavors = /^(?:almond|apple|banana|blueberry|chocolate|cheese|cinnamon|garlic|onion|nut|cranberry|macaroon)$/;
  for (const [id, w] of [...foodWords, ...Object.entries(SHEET_SAME).map(([w, as]) => [foodWords.find(([, x]) => x === as)?.[0], w])]) {
    const typed = w.replace("-", " ");
    const f = find(typed);
    // A flavor lists its breads, and may name the sheet as well.
    if (f.sheet !== id && !(flavors.test(w) && f.matches.length + f.closest.length > 0)) failures["expected results"].push(`“${typed}” gives ${f.sheet ?? headline(f)}, not ${id}`);
    if (/in stock|we have|available/i.test(headline(f))) failures["expected results"].push(`“${typed}” says it’s in stock`);
  }
  for (const w of NO_SHEET) {
    const f = find(w);
    if (f.sheet || f.sheets || !(f.other || (w === "chip" && f.closest.length > 0))) failures["expected results"].push(`“${w}” gives ${f.sheet ?? headline(f)}, not Sales`);
  }
}

/* 19. One kind off and another on, now and later, all but one group, and a "no" about something the list doesn't print. */
{
  const KIND = { bagels: /bagel$/i, buns: /buns$/i, loaves: /loaf$/i, croissants: /croissant$/i, cheesecakes: /cheesecake$/i, cookies: /cookie$/i, brownies: /brownie$/i, muffins: /muffin$/i, "muffin batter": /batter$/i, scones: /scone$/i, "cinnamon rolls": /cinnamon roll$/i, danishes: /danish$/i, donuts: /donuts$/i, ciabatta: /ciabatta/i, snowballs: /snowball$/i, "puff pastry": /puff pastry/i, "croissant dough": /croissant dough/i, tiramisu: /tiramisu/i, "chocolate muffins": /^chocolate muffin$/i, "snack packs": /horns|donuts|snails|snowball|breakfast claw/i };
  const rows = (k) => BREADS.filter((b) => KIND[k].test(b.name));
  const ways = [];
  for (const no of ["im good on", "we're set on", "loaded with", "hold the", "cancel the", "nix the", "drop the", "lose the", "scratch the"]) for (const yes of ["just the", "keep the", "double the", "send", "add"]) for (const c of [", ", " "]) ways.push((a, b) => `${no} ${a}${c}${yes} ${b}`, (a, b) => `${yes} ${b}${c}${no} ${a}`);
  for (const later of ["next week", "next month", "later", "not till friday"]) for (const c of [", ", " "]) ways.push((a, b) => `${a} ${later}${c}${b} now`, (a, b) => `${b} now${c}${a} ${later}`);
  // All of them is a minute more: `--trios`.
  const step = process.argv.includes("--trios") ? 1 : 13;
  let n = 0;
  for (const a of Object.keys(KIND)) for (const b of Object.keys(KIND)) {
    // The Oreo cookie cheesecake says "cookie", and the double chocolate batter says "chocolate muffin": a no takes those too.
    const said = a === "cookies" ? /cookie/i : a === "chocolate muffins" ? /chocolate.*muffin/i : /^danish/.test(a) ? /danish|horns|claw|snails/i : KIND[a];
    const want = rows(b).filter((x) => !said.test(x.name));
    if (a === b || want.length === 0) continue;
    for (const way of ways) {
      if ((n += 1) % step !== 0 || !mine()) continue;
      const typed = way(a, b);
      const f = find(typed);
      if ([...f.matches, ...f.closest].some((x) => rows(a).includes(x) && !rows(b).includes(x))) failures["ruled out"].push(`“${typed}” shows ${a}`);
      if (f.need || f.unsure || !want.every((x) => f.matches.includes(x))) failures["expected results"].push(`“${typed}” doesn’t show ${b} (${headline(f)})`);
    }
  }
  const PART = { "le chef": (b) => /Le Chef/.test(b.brand), wonder: (b) => b.brand === "Wonder", "nature's own": (b) => /Nature/.test(b.brand), tastykake: (b) => b.brand === "Tastykake", "svenhard's": (b) => /Svenhard/.test(b.brand) };
  for (const g of new Set(BREADS.map((b) => b.group))) PART[g.toLowerCase()] = (b) => b.group === g;
  // A croissant and a Swedish horn are pastries too, so leaving out pastries leaves them out.
  PART.pastries = (b) => b.group === "Pastries" || /croissant$|horns|claw|snails/i.test(b.name);
  for (const [k, is] of Object.entries(PART)) for (const way of [`everything except ${k}`, `all but ${k}`, `everything but the ${k}`, `all except ${k}`, `we need everything on the list except ${k}`]) {
    const f = find(way);
    const rest = BREADS.filter((b) => !is(b));
    if (!f.grouped || f.matches.length !== rest.length || f.matches.some(is) || !headline(f).startsWith(`${rest.length} items, leaving out`)) failures["expected results"].push(`“${way}” gives ${headline(f)}`);
  }
  for (const k of Object.keys(KIND)) {
    for (const w of [...LOOKS, ...TOPPINGS]) {
      if (!mine() || (w === "cut" && /^(?:cheesecakes|cookies|tiramisu)$/.test(k))) continue;
      for (const typed of TOPPINGS.has(w) ? [`${k} w/o ${w}`, `no ${w} on the ${k}`] : [`${k} not ${w}`, `${k}, not too ${w} please`]) {
        const f = find(typed);
        // How to pack it isn't about the food, so the item is simply listed.
        if (/^(?:wrapp(?:er|ing)|packag|sticker|label|logo|plastic)/.test(w)) {
          if (f.unsaid || !rows(k).every((b) => f.matches.includes(b))) failures["expected results"].push(`“${typed}” gives ${headline(f)}`);
          continue;
        }
        if (!f.unsaid || f.matches.length > 0 || !rows(k).every((b) => f.closest.includes(b) || f.maybe.includes(b))) failures["expected results"].push(`“${typed}” gives ${headline(f)}`);
      }
    }
    for (const w of ["sugar", "nuts", "gluten", "dairy", "eggs", "milk", "salt", "soy", "yeast"]) for (const typed of [`${k} w/o ${w}`, `no ${w} in the ${k}`, `${k} not sliced, no ${w}`]) {
      const f = find(typed);
      if (f.matches.length + f.closest.length > 0) failures.needs.push(`“${typed}” gives ${headline(f)}`);
    }
  }
  for (const [typed, said] of Object.entries({
    "cinnamon rolls w/o icing": "The list doesn’t say about icing. Ask Sales.",
    "baguette not sliced": "There’s no baguette on this list. Ask Sales.",
    "burger buns 4 inch not 5": "The list doesn’t say the size in inches. Ask Sales.",
    "sliced bread not wheat": "2 loaves, leaving out Honey wheat loaf",
    "no wheat": "We can’t tell from here. Ask us.",
    "bread without wheat": "We can’t tell from here. Ask us.",
    "wheat allergy, sliced bread not wheat": "We can’t tell from here. Ask us.",
    "everything except muffins": "40 items, leaving out muffins",
  })) if (headline(find(typed)) !== said) failures["expected results"].push(`“${typed}” says ${headline(find(typed))}`);
}

/* 20. One thing for another, a mark on each item, this week against last week, a "no" about packing, and a kind of bread that isn't here. */
{
  const KIND = { bagels: /bagel$/i, buns: /buns$/i, loaves: /loaf$/i, croissants: /croissant$/i, cheesecakes: /cheesecake$/i, cookies: /cookie$/i, brownies: /brownie$/i, muffins: /muffin$/i, "muffin batter": /batter$/i, scones: /scone$/i, "cinnamon rolls": /cinnamon roll$/i, danish: /danish$/i, donuts: /donuts$/i, ciabatta: /ciabatta/i, snowballs: /snowball$/i, "puff pastry": /puff pastry/i, "croissant dough": /croissant dough/i, tiramisu: /tiramisu/i, napoleons: /napoleon$/i, claws: /claw/i, horns: /horns/i, snails: /snails$/i, "hot dog buns": /hot dog buns/i, "blueberry muffins": /^blueberry muffin$/i };
  const rows = (k) => BREADS.filter((b) => KIND[k].test(b.name));
  // `a` is out and `b` is wanted.
  const WAYS = [
    (a, b) => `swap the ${a} for ${b}`, (a, b) => `swap ${a} for ${b} please`, (a, b) => `can we swap the ${a} for ${b} this week?`, (a, b) => `swap out the ${a} for ${b}`, (a, b) => `swap ${b} in for the ${a}`, (a, b) => `switch the ${a} to ${b}`, (a, b) => `switch ${a} for ${b}`, (a, b) => `switch out the ${a} with ${b}`,
    (a, b) => `replace the ${a} with ${b}`, (a, b) => `please replace ${a} with ${b}`, (a, b) => `change the ${a} to ${b}`, (a, b) => `trade the ${a} for ${b}`, (a, b) => `substitute ${b} for ${a}`, (a, b) => `sub out the ${a} for ${b}`,
    (a, b) => `get rid of the ${a}, add ${b}`, (a, b) => `get rid of the ${a} add ${b}`, (a, b) => `get rid of ${a} and add ${b}`, (a, b) => `add ${b}, get rid of the ${a}`, (a, b) => `add ${b} and get rid of the ${a}`, (a, b) => `lose the ${a}, add ${b}`, (a, b) => `lose the ${a} and add ${b}`, (a, b) => `add ${b}, lose the ${a}`,
    (a, b) => `${b} instead of ${a}`, (a, b) => `instead of ${a}, ${b}`, (a, b) => `instead of the ${a} send ${b}`,
    (a, b) => `${a}(no) ${b}(yes)`, (a, b) => `${b}(yes) ${a}(no)`, (a, b) => `${a}: no ${b}: yes`, (a, b) => `${b}: yes ${a}: no`, (a, b) => `${a} no ${b} yes`, (a, b) => `${b} yes ${a} no`, (a, b) => `${a} (no), ${b} (yes)`, (a, b) => `${a} - no, ${b} - yes`, (a, b) => `${a} no\n${b} yes`, (a, b) => `${a}: no; ${b}: yes, thanks`,
    (a, b) => `last week we got ${a}, this week ${b}`, (a, b) => `last week ${a}, this week ${b}`, (a, b) => `this week ${b}, last week we got ${a}`, (a, b) => `we had ${a} last time, ${b} this time`, (a, b) => `yesterday we ordered ${a}, today we need ${b}`, (a, b) => `last week 2 cs ${a}, this week 3 cs ${b}`, (a, b) => `we got ${a} last week, now we need ${b}`, (a, b) => `last month we ordered ${a}, this order ${b}`,
  ];
  const step = process.argv.includes("--trios") ? 1 : 7;
  let n = 0;
  for (const a of Object.keys(KIND)) for (const b of Object.keys(KIND)) {
    const said = a === "cookies" ? /cookie/i : a === "blueberry muffins" ? /blueberry muffin/i : KIND[a];
    const want = rows(b).filter((x) => !said.test(x.name));
    if (a === b || want.length === 0) continue;
    for (const way of WAYS) {
      if ((n += 1) % step !== 0 || !mine()) continue;
      const typed = way(a, b);
      const f = find(typed);
      if ([...f.matches, ...f.closest].some((x) => rows(a).includes(x) && !rows(b).includes(x))) failures["ruled out"].push(`“${typed}” shows ${a}`);
      if (f.need || f.unsure || !want.every((x) => f.matches.includes(x))) failures["expected results"].push(`“${typed}” doesn’t show ${b} (${headline(f)})`);
    }
  }
  const PACKING = ["bags", "lids", "napkins", "boxes", "straws", "labels", "plastic bags", "paper bags or napkins", "lids, straws or forks", "packaging", "stickers", "utensils"];
  const OUT = [(o, p) => `${o}, no ${p}`, (o, p) => `${o} no ${p}`, (o, p) => `no ${p}, ${o}`, (o, p) => `${o} without ${p}`, (o, p) => `${o}, no ${p} please`, (o, p) => `${o}, we don't need ${p}`, (o, p) => `${o} (no ${p})`, (o, p) => `${o}. no ${p}.`, (o, p) => `${o}, no ${p} on them`, (o, p) => `${o}, ${p} not needed`];
  const names = (list) => list.map((b) => b.name).sort().join();
  for (const order of [...Object.keys(KIND), "muffins and donuts", "2 cs plain bagels, 1 cs scones", "croissants, no chocolate"]) for (const p of PACKING) for (const way of OUT) {
    if (!mine()) continue;
    const typed = way(order, p);
    const [f, plain] = [find(typed), find(order)];
    // The donuts are packed "12 pkg / box, 6 boxes", so there it's a no on the pack.
    if (p === "boxes" && !typed.endsWith("on them") && [...plain.matches, ...plain.closest].some((b) => /box/.test(b.pack))) continue;
    if (f.need || f.unsure || f.missed.length > 0 || names(f.matches) !== names(plain.matches) || names(f.closest) !== names(plain.closest)) failures["expected results"].push(`“${typed}” gives ${headline(f)}`);
  }
  // Asked not to swap, they keep what they had. Said less plainly, nothing is listed.
  for (const a of Object.keys(KIND)) for (const b of Object.keys(KIND)) for (const typed of [`don't swap the ${a} for ${b}`, `please don't replace the ${a} with ${b}`, `never sub ${b} for ${a}`, `don't you dare switch the ${a} to ${b}`, `we don't want you to swap the ${a} for ${b}. thank you!`, `don't swap the ${a} for ${b}, ty :)`]) {
    if (a === b || (n += 1) % step !== 0 || !mine()) continue;
    const f = find(typed);
    if ([...f.matches, ...f.closest, ...(f.offer?.matches ?? []), ...(f.offer?.closest ?? [])].some((x) => rows(b).includes(x) && !rows(a).includes(x))) failures["ruled out"].push(`“${typed}” shows ${b}`);
  }
  // A "no" about packing never hides one about food.
  for (const k of Object.keys(KIND)) for (const typed of [`${k}, no bags, no nuts`, `${k}, no nuts or bags`, `no lids, ${k}, gluten free`, `${k}, no rye flour`, `${k}, rye allergy`, `rye free ${k}`, `${k}, no rye in it`]) {
    if (!mine()) continue;
    const f = find(typed);
    if (f.matches.length + f.closest.length > 0) failures.needs.push(`“${typed}” gives ${headline(f)}`);
  }
  for (const typed of ["white bread, wheat bread, no rye", "white and wheat bread, no rye", "wheat bread and white bread, no rye bread", "2 cs white bread, 2 cs wheat bread, no rye pls", "need white bread and wheat bread but no rye", "white bread, wheat bread, hold the rye", "white bread, wheat bread. no rye.", "white bread, wheat bread, not rye"]) {
    const f = find(typed);
    if (headline(f) !== "2 items. There’s no rye on this list." || names(f.matches) !== "Classic white round top loaf,Honey wheat loaf") failures["expected results"].push(`“${typed}” gives ${headline(f)}`);
  }
  for (const typed of ["no rye", "rye allergy", "rye free", "no rye flour", "white bread, wheat bread, no rye flour", "white bread, wheat bread, rye allergy", "rye free white bread, wheat bread", "white bread, wheat bread, no rye, no gluten", "white bread, wheat bread, no rye in it", "bagels, no rye", "celiac, white bread, wheat bread, no rye", "white bread, wheat bread, without rye", "no rye, white bread, wheat bread", "muffins and scones, no rye"]) {
    const f = find(typed);
    if (headline(f) !== "We can’t tell from here. Ask us." || f.matches.length + f.closest.length > 0) failures["expected results"].push(`“${typed}” gives ${headline(f)}`);
  }
}

/* 21. What they got against what they wanted, a change of order, a second choice, a kind but for one, the wrong brand, what only the Le Chef sheet prints, and a line nobody can read. */
{
  const KIND = { bagels: /bagel$/i, buns: /buns$/i, loaves: /loaf$/i, croissants: /croissant$/i, cheesecakes: /cheesecake$/i, cookies: /cookie$/i, brownies: /brownie$/i, muffins: /muffin$/i, "muffin batter": /batter$/i, scones: /scone$/i, "cinnamon rolls": /cinnamon roll$/i, danish: /danish$/i, donuts: /donuts$/i, ciabatta: /ciabatta/i, snowballs: /snowball$/i, "puff pastry": /puff pastry/i, "croissant dough": /croissant dough/i, tiramisu: /tiramisu/i, napoleons: /napoleon$/i, claws: /claw/i, horns: /horns/i, snails: /snails$/i, "hot dog buns": /hot dog buns/i, "blueberry muffins": /^blueberry muffin$/i };
  const rows = (k) => BREADS.filter((b) => KIND[k].test(b.name));
  const both = (f) => [...f.matches, ...f.closest];
  const head = (f) => headline(f).toLowerCase();
  const bad = (what, typed, f) => failures[what].push(`“${typed}” gives ${headline(f)}: ${both(f).slice(0, 5).map((b) => b.name).join("; ")}`);
  const step = process.argv.includes("--trios") ? 1 : 5;
  let n = 0;
  // `a` is out and `b` is wanted.
  const ONLY_B = [
    (a, b) => `last time ${a}, this time ${b}`, (a, b) => `${a} last time, ${b} this time`, (a, b) => `last week 2 cs ${a}, this week 3 cs ${b}`, (a, b) => `we got ${a} last week so this week only ${b}`,
    (a, b) => `do not include ${a} with my ${b}`, (a, b) => `the customers dont like ${a}, send ${b}`, (a, b) => `nobody buys ${a}, send ${b}`, (a, b) => `send ${b}, nobody buys the ${a}`, (a, b) => `no one wants ${a} so send ${b}`,
    (a, b) => `2 cs ${b}. no ${a}`, (a, b) => `I need ${b}. Please leave out ${a}`, (a, b) => `${b}. skip the ${a}`, (a, b) => `cancel ${a}. keep ${b}`, (a, b) => `${a}, no longer needed. 5 cs ${b}`, (a, b) => `${a} not needed. 5 cs ${b}`, (a, b) => `5 cs ${b}, ${a} no longer needed`,
    (a, b) => `5 cs ${b}. ${a} later`, (a, b) => `5 cs ${b}, ${a} next week`, (a, b) => `${a} later. 5 cs ${b}`, (a, b) => `5 cs ${b}; ${a} next month`,
    (a, b) => `got ${a}, wanted ${b}`, (a, b) => `we got ${a} but wanted ${b}`, (a, b) => `got ${a}. needed ${b}`, (a, b) => `you sent ${a}, we ordered ${b}`, (a, b) => `you sent us ${a} but we asked for ${b}`, (a, b) => `we ordered ${b}, you sent ${a}`, (a, b) => `wanted ${b}, got ${a}`,
    (a, b) => `yes to ${b}, no to ${a}`, (a, b) => `no to ${a}, yes to ${b}`, (a, b) => `yes to ${b} but no to the ${a}`, (a, b) => `switch from ${a} to ${b}`, (a, b) => `we'd like to switch from ${a} to ${b} please`, (a, b) => `can we change from ${a} to ${b}?`, (a, b) => `switching from ${a} to ${b}`,
    (a, b) => `send ${b}. not the ${a}`, (a, b) => `do you have ${b}? not the ${a}`, (a, b) => `no ${a} just ${b}`, (a, b) => `no ${a} only ${b}`, (a, b) => `${a} ❌ ${b} ✅`,
    (a, b) => `${a} - no, ${b} - yes`, (a, b) => `${a}: no; ${b}: yes`, (a, b) => `${b} yes, ${a} no`, (a, b) => `${a} no / ${b} ok`, (a, b) => `send ${b}, the ${a} don't sell`, (a, b) => `${b} please, ${a} didn't move`, (a, b) => `${a} not needed, ${b} please`,
  ];
  // `a` is what they'd rather have, or also have.
  const BOTH = [
    (a, b) => `besides ${a} we also need ${b}`, (a, b) => `besides ${a} we need ${b} too`, (a, b) => `in addition to ${a}, we need ${b}`, (a, b) => `${a} if you have it, if not ${b}`, (a, b) => `${b} if no ${a}`, (a, b) => `${b} if you don't have ${a}`, (a, b) => `if you're out of ${a}, send ${b}`, (a, b) => `if no ${a} then send ${b}`,
  ];
  const taken = (a) => (a === "cookies" ? /cookie/i : a === "blueberry muffins" ? /blueberry muffin/i : KIND[a]);
  for (const a of Object.keys(KIND)) for (const b of Object.keys(KIND)) {
    const want = rows(b).filter((x) => !taken(a).test(x.name));
    if (a === b || want.length === 0) continue;
    for (const way of ONLY_B) {
      if ((n += 1) % step !== 0 || !mine()) continue;
      const typed = way(a, b);
      const f = find(typed);
      if ([...both(f), ...(f.offer ? both(f.offer) : [])].some((x) => rows(a).includes(x) && !rows(b).includes(x))) bad("ruled out", typed, f);
      if (f.need || f.unsure || !want.every((x) => f.matches.includes(x))) bad("expected results", typed, f);
    }
    for (const way of BOTH) {
      if ((n += 1) % step !== 0 || !mine()) continue;
      const typed = way(a, b);
      const f = find(typed);
      if (f.need || f.unsure || ![...rows(a), ...rows(b)].every((x) => both(f).includes(x)) || /leaving out/.test(head(f))) bad("expected results", typed, f);
    }
  }
  // Two out and two wanted.
  const names = Object.keys(KIND);
  for (const a of names) for (const b of names) for (const way of [(a2, b2) => `no ${a} or ${a2} just ${b} and ${b2}`, (a2, b2) => `no ${a} or ${a2}, just ${b} and ${b2}`, (a2) => `I need ${b}. Please leave out ${a} and ${a2}`, (a2) => `${b}, leave out ${a} and ${a2}`]) {
    if (!mine()) continue;
    const [a2, b2] = [1, 2].map((i) => names[(names.indexOf(a) * 3 + names.indexOf(b) * 5 + i * 4) % names.length]);
    const out = [a, a2];
    const typed = way(a2, b2);
    const wanted = typed.includes(b2) ? [b, b2] : [b];
    if (new Set([...out, ...wanted]).size < 2 + wanted.length || out.some((o) => wanted.some((w) => rows(w).some((x) => taken(o).test(x.name)))) || wanted.some((w) => wanted.some((v) => v !== w && v.includes(w)))) continue;
    const f = find(typed);
    if ([...both(f), ...(f.offer ? both(f.offer) : [])].some((x) => out.some((o) => rows(o).includes(x)))) bad("ruled out", typed, f);
    if (f.need || f.unsure || !wanted.flatMap(rows).every((x) => f.matches.includes(x)) || wanted.some((w) => head(f).split("leaving out")[1]?.includes(w))) bad("expected results", typed, f);
  }
  for (const k of names) for (const typed of [`besides ${k} what do you have`, `other than ${k}, what else do you sell?`, `tired of ${k} need something new`, `tired of ${k}, want something different`, `no more ${k}, something else`]) {
    if (!mine()) continue;
    const f = find(typed);
    if (both(f).some((x) => rows(k).includes(x))) bad("ruled out", typed, f);
    if (!f.grouped) bad("expected results", typed, f);
  }
  // One of a kind against the others.
  const FAMILY = { bagels: /bagel$/, muffins: /muffin$/, croissants: /croissant$/, scones: /scone$/, cookies: /cookie$/ };
  for (const [kind, re] of Object.entries(FAMILY)) {
    const all = BREADS.filter((b) => re.test(b.name));
    const one = kind.slice(0, -1);
    const flavor = (b) => b.name.toLowerCase().replace(re, "").trim();
    for (const b of all) {
      const f1 = flavor(b);
      for (const typed of [`other ${kind} than ${f1}`, `${kind} other than ${f1}`, `other kind of ${kind} than ${f1}`, `any other ${one} than ${f1}`, `another ${one} than ${f1}`, `any other kind of ${one} than ${f1}`, `another kind of ${one} than ${f1}`, `${kind} exclude ${f1}`, `${kind}. not the ${f1} one`, `do you have ${kind}? not the ${f1} one`, `I need ${kind}. Please leave out ${f1}`, `${kind}, no ${f1}`, `${kind} besides ${f1}`]) {
        if (!mine()) continue;
        const f = find(typed);
        if ([...both(f), ...(f.offer ? both(f.offer) : [])].includes(b)) bad("ruled out", typed, f);
        if (f.need || f.unsure || !all.some((x) => x !== b && f.matches.includes(x))) bad("expected results", typed, f);
      }
      for (const c of all) {
        const f2 = flavor(c);
        // "Chocolate chip" says "chocolate" too.
        if (b === c || f2.includes(f1) || f1.includes(f2)) continue;
        for (const typed of [`got ${f1}, wanted ${f2} ${kind}`, `got ${f1} ${kind}, wanted ${f2} ${kind}`, `you sent ${f1} ${kind}, we ordered ${f2} ${kind}`, `switch from ${f1} ${kind} to ${f2} ${kind}`, `yes to ${f2} ${kind}, no to ${f1} ${kind}`, `${f1} ${kind} last time, ${f2} ${kind} this time`]) {
          if (!mine()) continue;
          const f = find(typed);
          if ([...both(f), ...(f.offer ? both(f.offer) : [])].includes(b)) bad("ruled out", typed, f);
          if (f.need || f.unsure || !f.matches.includes(c)) bad("expected results", typed, f);
        }
      }
    }
  }
  for (const typed of ["croissants without butter", "butter free croissants", "croissants with no butter in them", "croissants, dairy allergy, no butter", "croissants, no butter in it"]) if (both(find(typed)).length > 0) failures.needs.push(`“${typed}” gives ${headline(find(typed))}`);
  // The item with somebody else's brand on it comes first.
  const BRANDS = { "le chef": /Le Chef/, wonder: /Wonder/, "nature's own": /Nature/, "natures own": /Nature/, tastykake: /Tastykake/, svenhards: /Svenhard/ };
  for (const b of BREADS) for (const [brand, re] of Object.entries(BRANDS)) {
    if (re.test(b.brand) || !mine()) continue;
    const typed = `${brand} ${b.name.toLowerCase()}`;
    const f = find(typed);
    if (both(f)[0] !== b) bad("expected results", typed, f);
  }
  const PRINTED = { bagel: ["jalapeno", "jalapeno cheese", "jalapeño"], croissant: ["spinach", "strawberry", "strawberry cream cheese", "spinach and cheese", "kale"], muffin: ["mini", "bran"], cookie: ["white chocolate macadamia", "macadamia", "white chocolate", "macademia nut"], brownie: ["double chocolate"], danish: ["mini", "raspberry", "apricot"] };
  for (const [kind, flavors] of Object.entries(PRINTED)) for (const flavor of flavors) for (const way of ["F K", "F Ks", "2 cs F Ks", "do you have F Ks?", "need F Ks please"]) {
    if (!mine()) continue;
    const typed = way.replace("F", flavor).replace("Ks", kind === "danish" ? kind : `${kind}s`).replace("K", kind);
    const f = find(typed);
    if (f.sheet !== "lechef" || !f.closest.some((x) => new RegExp(kind, "i").test(x.name)) || f.matches.length > 0) bad("expected results", typed, f);
  }
  for (const k of ["bagels", "croissants", "muffins", "cookies"]) for (const typed of [k, `plain ${k}`, `${k} for the mini mart`]) if (find(typed).sheet) bad("expected results", typed, find(typed));
  // A line of an order that says nothing we know is still named.
  for (const k of Object.keys(KIND)) for (const word of ["zorvit", "florbles", "gribbet packs", "wizzle"]) for (const way of [(x) => `${k} x10, ${x} x5`, (x) => `${x} x5, ${k} x10`, (x) => `${k} 10\n${x} 5`, (x) => `10 cs ${k}, 5 cs ${x}`, (x) => `${k} - 10 cs\n${x} - 5 cs`]) {
    if (!mine()) continue;
    const typed = way(word);
    const f = find(typed);
    if (!f.unsure && !f.need && !f.missed.some((m) => m.toLowerCase().includes(word.split(" ")[0]))) failures["expected results"].push(`“${typed}” never says ${word} (${headline(f)})`);
  }
}

/* 22. Swaps, every way round, over items and kinds. A normal run takes every 23rd; `--swaps` runs them all. */
{
  const both = (f) => [...f.matches, ...f.closest];
  const bad = (what, typed, f) => failures[what].push(`“${typed}” → ${headline(f)} ${both(f).map((x) => x.name).slice(0, 6).join("; ")}`);
  const things = ["bagels", "muffins", "scones", "croissants", "danish", "cookies", "brownies", "donuts", "cheesecake", "hot dog buns", "hamburger buns", "cinnamon rolls", "sliced bread", ...new Set(BREADS.map((b) => b.name.toLowerCase()))].map((n) => ({ n, wanted: find(n).matches, all: both(find(n)) })).filter((x) => x.wanted.length > 0);
  const WAYS = [
    (a, b) => `swap ${b} in for the ${a}`, (a, b) => `swap in ${b} for ${a}`, (a, b) => `sub in ${b} for ${a}`, (a, b) => `switch ${b} in for ${a}`, (a, b) => `substitute ${a} with ${b}`, (a, b) => `sub ${a} with ${b}`, (a, b) => `substitute ${b} for ${a}`, (a, b) => `swap ${a} for ${b}`, (a, b) => `replace ${a} with ${b}`,
    (a, b) => `not ${a} but ${b}`, (a, b) => `2 cs ${a}, scratch the ${a}, get ${b} instead`, (a, b) => `already have ${a}. looking for ${b}`, (a, b) => `${a} is a no this week, 3 cs ${b}`, (a, b) => `returning 2 cs ${a}, need ${b}`, (a, b) => `please swap 2 cs ${b} in for the ${a}, thanks`, (a, b) => `${a}? not today. ${b}`,
  ];
  let at = 0;
  for (const a of things) for (const b of things) {
    if (a === b || a.all.some((x) => b.all.includes(x))) continue;
    for (const way of WAYS) {
      if ((at++ % 23 !== 0 && !process.argv.includes("--swaps")) || !mine()) continue;
      const typed = way(a.n, b.n);
      const f = find(typed);
      if (both(f).some((x) => a.all.includes(x))) bad("ruled out", typed, f);
      // "Substitute B for A" may go to a person.
      if (!f.need && !b.wanted.some((x) => both(f).includes(x))) bad("expected results", typed, f);
    }
  }
  for (const { n, wanted } of things) {
    for (const typed of [`why is there no ${n}`, `how come no ${n}`, `you have no ${n}?`, `you don't have any ${n}?`, `${n} please, don't be late`, `${n} fresh, never frozen`, `2 cs ${n}, no chicken`, `${n}, skip the fries`, `${n}, no milk this week`]) {
      if (!mine()) continue;
      const f = find(typed);
      if (f.need || !wanted.some((x) => both(f).includes(x))) bad("expected results", typed, f);
    }
    for (const typed of [`86 list: ${n}`, `86 list: ${n}, squid`, `banned items: ${n}`, `cancelled items: ${n}`, `not this week: ${n}`, `no ${n}, just ${n}`, `halal ${n}, no chicken`]) if (mine() && both(find(typed)).length > 0) bad("ruled out", typed, find(typed));
  }
  // One kind of what's refused is all they want.
  for (const [kind, one] of [["buns", "hot dog buns"], ["buns", "hamburger buns"], ["donuts", "powdered"], ["danish", "apple danish"], ["pastries", "danish"], ["croissants", "butter croissants"], ["cheesecake", "oreo cheesecake"], ["bread", "wheat bread"]]) {
    const typed = `no ${kind}, just ${one}`;
    const f = find(typed);
    if (f.matches.length === 0 || f.without?.length || both(f).some((x) => !both(find(one)).includes(x))) bad("expected results", typed, f);
  }
}

/* 23. Letter by letter: on the way to every item, brand and kind, no step says we couldn't match it or loses the row. */
{
  const wholes = [...BREADS.flatMap((b) => [[b.name, [b]], [`${b.brand} ${b.name}`, [b]]]), ...[...new Set(BREADS.map((b) => b.brand))].map((x) => [x, BREADS.filter((b) => b.brand === x)]), ...[...new Set(BREADS.map((b) => b.group))].map((g) => [g, BREADS.filter((b) => b.group === g)])];
  for (const [name, own] of wholes) for (let i = 1; i <= name.length; i++) {
    if (!mine()) continue;
    const typed = name.slice(0, i).toLowerCase();
    const f = midway(typed);
    if (!f || f.need || f.unsure || f.other || !own.every((b) => f.matches.includes(b) || f.closest.includes(b))) failures["expected results"].push(`“${typed}” on the way to ${name} → ${f ? headline(f) : "nothing"}`);
  }
}

/* 24. What follows a "no" and a comma: one thing is wanted, two are asked about, an amount or "also" decides it. And no picture of what they turned down. */
{
  const both = (f) => [...f.matches, ...f.closest];
  const FAMILY = { bagels: /bagel$/, muffins: /muffin$/, croissants: /croissant$/, scones: /scone$/, cookies: /cookie$/, donuts: /donuts$/, "hot dog buns": /^Hot dog buns$/, brownies: /brownie$/ };
  const has = (f, kind) => both(f).some((b) => FAMILY[kind].test(b.name));
  const wrong = (typed, f, why) => failures["ruled out"].push(`“${typed}” ${why} → ${headline(f)} ${both(f).map((b) => b.name).slice(0, 6).join("; ")}`);
  const kinds = Object.keys(FAMILY);
  for (const [i, a] of kinds.entries()) for (const [j, no] of kinds.entries()) for (const [k, b] of kinds.entries()) {
    if (new Set([a, no, b]).size < 3) continue;
    const c = kinds.find((x) => ![a, no, b].includes(x));
    if (mine()) for (const typed of [`${a}, no ${no}, ${b}`, `${a}, no ${no}, and ${b} please`, `${a}, no ${no}, 2 cs ${b}`, `${a}, no ${no}, also ${b}`, `${no} x, ${a} 2 cs, ${b} 1 cs`, `cut the ${no}, 3 cs ${a}, 2 cs ${b}`, `${a} and ${b}, no ${no}, our customers hate it`]) {
      const f = find(typed);
      if (!has(f, a) || !has(f, b) || has(f, no) || f.either) wrong(typed, f, "wants both");
    }
    if ((i + j + k) % 3 !== 0 || !mine()) continue;
    for (const typed of [`${a}, no ${no}, ${b} and ${c}`, `${a}, no ${no}, ${b}, and ${c} thanks`]) {
      const [f, yes, not] = [find(typed), find(typed, "yes"), find(typed, "no")];
      if (f.either !== `${b} and ${c}` || !has(f, a) || has(f, no) || has(f, b) || has(f, c)) wrong(typed, f, "asks which");
      if (yes.either || ![a, b, c].every((x) => has(yes, x)) || has(yes, no)) wrong(typed, yes, "said yes");
      if (not.either || !has(not, a) || [no, b, c].some((x) => has(not, x))) wrong(typed, not, "said no");
      if (namesAnother(typed, both(yes)[0].name) || !namesAnother(typed, BREADS.find((x) => FAMILY[no].test(x.name)).name)) wrong(typed, f, "keeps the item");
    }
    const list = `${a}, no ${no}, ${b} or ${c}`;
    if ([no, b, c].some((x) => has(find(list), x))) wrong(list, find(list), "refuses all three");
  }
  for (const [typed, away] of [["no croissants, bagels only", true], ["bagels, no croissants", true], ["bagels no pastries", true], ["no crossants, bagels", true], ["muffins, hold the croissants", true], ["everything except croissants", true], ["bagels, no cro", true], ["croissants, no almond", false], ["bagels, no blueberry", false], ["croissants", false], ["", false], ["no butter croissants, bagels", true], ["bagels, no muffins, croissants", false], ["bagels, no muffins, buns and croissants", true]])
    if (noPicture(typed, "lechef") !== away) failures["ruled out"].push(`“${typed}” ${away ? "keeps" : "loses"} the croissant picture`);
  for (const [typed, sheet, away] of [["no donuts, snack sheet", "snack", true], ["snack sheet", "snack", false], ["no oranges, produce sheet", "produce", true], ["produce sheet, no rush", "produce", false]]) if (noPicture(typed, sheet) !== away) failures["ruled out"].push(`“${typed}” and the ${sheet} picture`);
  // Words every list in the code answers to by accident.
  for (const typed of ["constructor", "no constructor", "muffins hasOwnProperty", "no toString, bagels", "__proto__"]) find(typed);
}

/* 25. One date for each sheet, the same everywhere it's said */
{
  const off = (id, why) => failures["expected results"].push(`The ${id} sheet: ${why}`);
  const say = (date) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
  const later = (date) => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  if (SHEETS.length !== 7) off("seven", `there are ${SHEETS.length}`);
  for (const s of SHEETS) {
    const { says, from, day } = sheetDates.sheets[s.id];
    const until = from?.slice(0, 7) === day.slice(0, 7) ? String(Number(day.slice(8))) : say(day);
    const now = `${says} ${from ? `${say(from)} to ${until}` : say(day)}`;
    const then = { Prices: `Prices ended ${say(day)}. Ask for the current sheet.`, "Orders due": `Orders were due ${say(day)}. Ask about the next order.`, "Special orders due": `Special orders were due ${say(day)}. Ask about the next order.`, Effective: now }[says];
    for (const [today, want] of [[day, now], [later(day), then], ["2027-06-01", then]]) {
      const got = `${dated(s, today)} ${askNext(s, today)}`.trim().replaceAll("\u00a0", " ");
      if (got !== want) off(s.id, `on ${today} it says “${got}”, not “${want}”`);
    }
    const sticker = /data-printed="([^"]*)"/.exec(readFileSync(join(here, `stickers/${s.id}.svg`), "utf8"))?.[1];
    if (sticker !== now.toUpperCase()) off(s.id, `its sticker is printed “${sticker}”, not “${now.toUpperCase()}”. Run make.py`);
  }
}

for (const [what, list] of Object.entries(failures)) for (const f of list.slice(0, 40)) console.log(`✗ ${what}: ${f}`);
const count = (k) => failures[k].length;
console.log(`${searches.length} written searches, ${count("expected results")} wrong.`);
console.log(`${printed} searches made from what’s printed on ${BREADS.length} rows, ${count("printed text")} without their own row first.`);
console.log(`${messages} messages from ${joined + searches.length} searches, ${count("not their words")} not exactly what was typed.`);
console.log(`${BREADS.length * 24} searches with a diet or allergy word, ${count("needs")} offered a row.`);
console.log(`${ruled} searches that rule something out, ${count("ruled out")} showed it.`);
console.log(`${pairs} of them “except A and B”: ${pairsShown} still listed something, and none may list A or B. ${polite} searches with manners around them.`);
console.log(`${orders} made-up orders, ${held} held for Sales.`);
console.log(`${beside} orders for two names. ${sizes} refused sizes and counts, ${sizesShown} still listed something. ${shapes} orders that say what they need beside what they don't.`);
console.log(`${twice} orders said another way.`);
console.log(`${precheck} searches with the "no" after the name, or a note around the order.`);
console.log(`${ODD.length} odd searches, ${count("no answer")} without an answer.`);
console.log(`${sentences} sentences for the plain-search check, ${count("not a plain search")} wrong. ${closed.length} of ${opens.length} ordinary searches closed: ${closed.slice(0, 12).map((f) => f.typed).join("; ")}`);
if (Object.values(failures).some((l) => l.length > 0)) process.exitCode = 1;
