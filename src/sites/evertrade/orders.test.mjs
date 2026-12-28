/**
 * What a buyer rules out, limits or orders in one breath, and what stands above the rows. Run: node src/sites/evertrade/orders.test.mjs
 * The expected answers are written here by hand from Evertrade's own item text, not read back from the code.
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const { outputFiles } = await build({
  stdin: { contents: 'export { search, heading, codesLeft, sizeLeft, askFor, askAnyway } from "./search"; export { codeOf } from "./lib";', resolveDir: here, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  external: ["react"],
});
const code = outputFiles[0].text.replace(/^import .* from "react";$/m, "const createContext = () => ({}), useContext = () => null;");
const { search, heading, codesLeft, sizeLeft, askFor, askAnyway, codeOf } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
const { items } = JSON.parse(readFileSync(`${here}data/items.json`, "utf8"));
const byId = new Map(items.map((one) => [one.id, one]));

let count = 0;
const wrong = [];
const fail = (query, what) => wrong.push(`${query}: ${what}`);
const each = (answer) => (answer.parts ? answer.parts.map((part) => part.answer) : [answer]);
/** Every row shown for one thing, in every group, with the lids under each cup. */
const shown = (one) => [...one.found, ...one.near, ...one.more.flatMap((part) => part.items), ...(one.chart ? [...one.chart.sold, ...one.chart.lids, ...one.chart.cups.flatMap((cup) => [...cup.ids, ...cup.lids.flat()].map((id) => byId.get(id)))] : [])];
const all = (answer) => each(answer).flatMap(shown);
const cups = (answer) => each(answer).flatMap((one) => one.chart?.cups ?? []);
const text = (one) => `${one.title} ${one.size ?? ""} ${one.detail ?? ""}`;
/** The same rows in the same order, whatever is written above them. */
const rows = (answer) => JSON.stringify(each(answer).map((one) => [one.found.map((it) => it.id), one.near.map((it) => it.id), one.more.map((part) => [part.title, part.items.map((it) => it.id)]), (one.chart?.cups ?? []).map((cup) => [cup.ids, cup.lids])]));
const top = (answer) => heading(answer, "");

/* ---------- 1. The words above the rows ---------- */
/** Read by hand, one by one. */
for (const [query, says] of [
  ["12 oz cups, no foam", "12 oz cups, no foam: 7 items"],
  ["We need 12 oz cups, no foam", "12 oz cups, no foam: 7 items"],
  ["Just cups 12oz no lids", "12 oz cups, no lids: 8 items"],
  ["I need 9x9 box no foam thanks", "9 × 9 boxes, no foam: 3 items"],
  ["hi can i get cups without foam please", "Cups, no foam: 32 items"],
  ["napkins, no forks or knives", "Napkins, no forks or knives: 7 items"],
  ["napkins no beverage or dispenser", "Napkins, no beverage napkins or dispensers: 3 items"],
  ["napkins no dispenser or beverage", "Napkins, no beverage napkins or dispensers: 3 items"],
  ["no plastic to go boxes", "To-go boxes, no plastic: 6 items"],
  ["Gloves no large", "Gloves, no large gloves: 4 items"],
  ["knives not from china", "Knives, not made in China: 4 items"],
  ["Non-biodegradable 33 gal bags", "33 gal bags, none listed as biodegradable: 2 items"],
  ["glasses under 10 oz", "Glasses under 10 oz: 16 items"],
  ["no more than 8 oz paper cups", "Paper cups up to 8 oz: 4 items"],
  ["trash bags no black or clear", "Trash bags, not black or clear: 11 items"],
  ["steak knives no wooden handle", "Steak knives, no wooden handles: 1 item"],
  ["clear cups not 12 oz", "Clear cups, no 12 oz cups: 9 items"],
  ["straws no wrapped", "Straws, no wrap: 1 item"],
  ["16 oz cold cups, no lids, no straws", "16 oz cold cups, no lids or straws: 1 item"],
  ["Foam? Pass. paper cups", "Paper cups, no foam: 12 items"],
  ["Latex-free gloves", "Gloves, no latex: 4 items"],
  ["gloves latex-free", "Gloves, no latex: 4 items"],
  ["powder-free gloves", "3 items"],
  ["lids without straw hole", "Lids, no holes: 3 items"],
  ["foil no el dorado", "Foil, no El Dorado: 2 items"],
  ["scouring pads no scotch-brite", "Scouring pads, no Scotch-Brite: 5 items"],
  ["napkins without white", "The list doesn't say what color these are. Ask Evertrade."],
  ["Glasses no stem", "The list doesn't say which glasses have stems. Ask Evertrade."],
  ["glasses without handle", "The list doesn't say which glasses have handles. Ask Evertrade."],
  ["Plate lunch boxes", "These come closest. Your question goes as you typed it."],
]) {
  count += 1;
  const answer = search(query);
  const said = /^The list doesn't say what/.test(says) ? answer.head : top(answer);
  if (said !== says) fail(query, `"${said}", not "${says}"`);
}
/** A pronoun, a lone comma, a word nobody typed or the same thing twice is a heading built from leftovers. */
const TYPED_AS = [[/^(?:made|in)$/, /china|japan|taiwan/i], [/foam/, /foam|styro|stiro|styra|stry/i], [/^(?:no|not|or|and|none|listed|as|up|under|over|from|to)$/, /./], [/^items?$/, /./], [/^(?:oz|gal|mm|lb|mic|mil)$/, /\d|\b(?:oz|ounces?|gal|gallons?|mm|lbs?|mic|mil)\b/i], [/^dividers?$/, /compartment/i], [/wood/, /wood/i], [/^(?:scotch|brite)$/, /scotch/i], [/^latex$/, /latex|latx/i], [/biodegradable/, /bio|compost|eco/i], [/^compartments?$/, /comp/i], [/^beverage$/, /beverage|cocktail/i]];
function headed(query) {
  const answer = search(query);
  const said = top(answer);
  const title = answer.title;
  if (/\b(?:both|and)\b.*These come closest.*can't tell/i.test(`${said} ${answer.say ?? ""}`) || (/^These come closest/.test(said) && /^We can't tell/.test(answer.say ?? ""))) fail(query, "closest and can't tell at once");
  if (!title) return answer;
  if (/\b(?:i|we|you|it|its|us|me|my|our|need|needs|want|please|pls|thanks|thank|hi|hey|just|the|a|of|for|with|your|some|any)\b/i.test(title)) fail(query, `a stray word in "${title}"`);
  if (/^\W|,\s*,|\s,|,\s*$|,\S|  /.test(title)) fail(query, `a stray mark in "${title}"`);
  const words = title.toLowerCase().match(/[a-z]{2,}/g) ?? [];
  // "Knives, no steak knives" names the knives again on purpose, once in each half.
  const twice = title.toLowerCase().split(", ").some((half) => {
    const long = (half.match(/[a-z]{4,}/g) ?? []).filter((word) => !/^(?:item|items|from|under|over|listed)$/.test(word));
    return new Set(long).size < long.length;
  });
  if (twice) fail(query, `a word twice in "${title}"`);
  const typed = query.toLowerCase();
  for (const word of words) {
    const stem = word.replace(/(?:ives|ies|es|s)$/, "").slice(0, 5);
    if (!typed.includes(stem) && !TYPED_AS.some(([mine, theirs]) => mine.test(word) && theirs.test(typed))) fail(query, `"${word}" wasn't typed: "${title}"`);
  }
  return answer;
}

/* ---------- 2. "No" about every kind and brand, in either order ---------- */
const HAS = {
  foam: /foam/i, plastic: /^(?!.*(?:wrap(?:ped)?))(?=.*\bplastic\b)/i, paper: /^(?!.*paper[- ]wrapped)(?=.*\bpaper\b)/i, bagasse: /bagasse/i, latex: /latex/i, vinyl: /vinyl/i, nitrile: /nitrile/i, black: /\bblack\b/i, white: /\bwhite\b/i, clear: /\bclear\b/i, red: /\bred\b/i,
  karat: /karat/i, cambro: /cambro/i, libbey: /libbey/i, dart: /\bdart\b/i, convermex: /convermex/i, prestige: /prestige/i, wood: /wood/i, steel: /steel/i,
};
const KINDS = {
  cups: [["foam", "plastic", "paper", "clear"], ["karat", "dart", "convermex", "cambro"]],
  gloves: [["latex", "vinyl", "nitrile"], []],
  plates: [["foam", "paper", "bagasse"], []],
  "takeout boxes": [["foam", "plastic", "bagasse"], []],
  "trash bags": [["black", "clear"], []],
  napkins: [["white"], ["karat"]],
  forks: [["plastic", "wood", "steel"], []],
  straws: [["plastic", "paper"], ["karat"]],
  tongs: [["plastic", "steel"], ["cambro"]],
  tumblers: [["clear"], ["cambro"]],
  "aluminum pans": [[], ["prestige"]],
  glasses: [[], ["libbey"]],
  "paper towels": [["white"], ["karat"]],
  spoons: [["plastic", "wood", "steel"], []],
};
const about = (one) => `${one.title} ${(one.detail ?? "").replace(/for (?:paper|plastic) cups/gi, "")}`;
const refusals = [];
for (const [kind, [traits, brands]] of Object.entries(KINDS)) {
  const words = [...traits, ...brands];
  for (const no of words) {
    for (const query of [`${kind} no ${no}`, `no ${no} ${kind}`, `${kind} except ${no}`, `${kind} without ${no}`]) refusals.push([query, [no]]);
    for (const other of words) if (other !== no) for (const query of [`${kind} no ${no} or ${other}`, `${kind} except ${no} and ${other}`, `${kind} without ${no} or ${other}`]) refusals.push([query, [no, other]]);
  }
}
const seen = new Map();
for (const [query, no] of refusals) {
  count += 1;
  const answer = headed(query);
  const slip = all(answer).find((one) => no.some((word) => HAS[word].test(about(one))));
  if (slip) fail(query, `shows ${slip.title}`);
  if (!all(answer).length && !answer.head) fail(query, "nothing said");
  if (askAnyway(answer).question !== query) fail(query, "not sent as typed");
  // "No X or Y" and "no Y or X" are the same question.
  const key = `${query.split(" ")[0]} ${/ (no|except|without) /.exec(query)?.[1]} ${[...no].sort()}`;
  if (no.length > 1) {
    const same = [...rows(answer)].sort().join("");
    if (seen.has(key) && seen.get(key) !== same) fail(query, "the other way around gives other rows");
    seen.set(key, same);
  }
}

/* ---------- 3. Hi, please and thanks change nothing ---------- */
const LEAVE_OUT = [
  "napkins no dispenser", "napkins no beverage or dispenser", "napkins, no forks or knives", "cups no foam or plastic", "gloves no latex", "gloves no latex or vinyl", "takeout containers without lids", "16 oz clear cups no lids", "16 oz cold cups and flat lids only", "90mm black lids only", "wine glasses no stem", "glasses without handle",
  "hot cups without white", "knives without china", "cutting boards no red", "tongs no red", "trash bags no black", "33 gal bags no biodegradable", "9x9 no foam", "9x9 bagasse no 3 compartment", "cups not 16oz", "paper cups except 12 oz", "clear cups not 12 oz", "napkins no karat", "cups no cambro", "foil no el dorado",
  "straws no plastic", "forks no plastic", "steak knives no wooden handle", "98mm lids no dome", "98mm lids no hole", "lids without straw hole", "16 oz cups and lids no straw holes", "glasses under 10 oz", "gloves no large", "2 cases gloves no latex, 2 cases 9x9 no foam", "napkins, straws, no plastic", "latex-free gloves", "bags no 55 gal", "plates no foam or paper",
];
for (const query of LEAVE_OUT) {
  const plain = rows(headed(query));
  for (const typed of [`please ${query}`, `thanks ${query}`, `hi ${query}`, `${query} please`, `${query}, thanks`, `Hi, ${query}`]) {
    count += 1;
    if (rows(headed(typed)) !== plain) fail(typed, `not the same rows as "${query}"`);
  }
}

/* ---------- 4. What goes and what stays ---------- */
const never = (test) => (answer) => all(answer).length > 0 && !all(answer).some((one) => test.test(text(one)));
const only = (test) => (answer) => all(answer).length > 0 && all(answer).every((one) => test.test(text(one)));
const lidsUnder = (want, ...more) => (answer) => cups(answer).length > 0 && [...new Set(cups(answer).flatMap((cup) => cup.lids.flat().map((id) => codeOf(id))))].sort().join(" ") === want && more.every((test) => test(answer));
const from = (...want) => (answer) => cups(answer).map((cup) => codeOf(cup.ids[0])).join(" ") === want.join(" ");
const lines = (n, also = "") => (answer) => (answer.parts?.length ?? 1) === n && each(answer).every((one) => shown(one).length > 0) && (answer.also ?? []).join("|") === also;
const said = (words) => (answer) => top(answer) === words && all(answer).length === 0;
for (const [query, ...tests] of [
  ["16 oz cold cups and flat lids only", lidsUnder("C-KC626TS C-KC626TS-NHU"), from("C-KC16")],
  ["16 oz clear cups and flat lids", lidsUnder("C-KC626TS C-KC626TS-NHU"), from("C-KC16")],
  ["5cs 16oz cups, 5cs flat lids", lidsUnder("C-KC626TS C-KC626TS-NHU")],
  ["16 oz cups, 98mm flat lids", lidsUnder("C-KC626TS C-KC626TS-NHU"), from("C-KC16")],
  ["16 oz clear cups, dome lids only", lidsUnder("C-KDL626 C-KDL626-NH")],
  ["16 oz clear cups sipper lids", lidsUnder("C-KC626TS-SH")],
  ["16 oz clear cups lids no hole", lidsUnder("C-KC626TS-NHU C-KDL626-NH")],
  ["lids without straw hole", (answer) => answer.found.length === 3 && answer.found.every((one) => /no hole/.test(one.title)) && answer.more[0].title === "Opening not listed: ask Evertrade" && !shown(answer).some((one) => /with straw hole|sipper/i.test(one.title))],
  ["Takeout containers without lids", (answer) => !all(answer).some((one) => /microwavable/i.test(one.title) && /lid/i.test(text(one)))],
  ["Glasses no stem", said("The list doesn't say which glasses have stems. Ask Evertrade.")],
  ["wine glasses no stem", said("The list doesn't say which glasses have stems. Ask Evertrade.")],
  ["napkins no dispenser", never(/dispenser/i)],
  ["knives", (answer) => !all(answer).some((one) => /blade|rack|holder/i.test(one.title))],
  ["Knives without china", never(/china/i), (answer) => !all(answer).some((one) => /blade/i.test(one.title))],
  ["Hotel wine glasses", only(/wine/i)],
  ["toilet paper for hotel rooms", only(/toilet tissue/i)],
  ["restaurant napkins", only(/napkin/i)],
  ["cafe paper cups", only(/paper cup/i)],
  ["food truck straws", only(/straw/i)],
  ["guest rooms toilet paper", only(/toilet tissue/i)],
  ["hotel pans", only(/steam table pan/i)],
  ["latex-free gloves", never(/latex/i), (answer) => /allergy/.test(answer.say ?? ""), (answer) => answer.more.some((part) => /^Material not listed/.test(part.title))],
  ["2 cases latex-free gloves, 2 cases 9x9 no foam", lines(2), never(/latex|foam/i)],
  ["2 cases gloves no latex, 2 cases 9x9 no foam", lines(2), never(/latex|foam/i)],
  ["powder-free gloves", only(/powder free/i)],
  ["foil no el dorado", (answer) => codesLeft(shown(answer).find((one) => one.title === "Aluminum foil"), answer).map(([, mine]) => mine).join(" ") === "216 221 281 297 241 242 632SG 635"],
  ["foil no el dorado or spring grove", (answer) => codesLeft(shown(answer).find((one) => one.title === "Aluminum foil"), answer).map(([, mine]) => mine).join(" ") === "216 221 281 241 242 632SG 635"],
  ["scouring pads no 3M", (answer) => all(answer).length > 0 && !all(answer).some((one) => one.codes.some(([, mine]) => mine.startsWith("3M")))],
  ["napkins no dixie", (answer) => answer.found.length === 9 && /doesn't name any Dixie/.test(answer.say)],
  ["bagasse 9x9 and 6x6", only(/bagasse/i), (answer) => answer.found.length === 3],
  ["glasses under 10 oz", (answer) => answer.found.length > 5 && answer.found.every((one) => parseFloat(one.size) < 10)],
  ["Plate lunch boxes", (answer) => answer.found.slice(0, 5).every((one) => /^Hinged/.test(one.title)) && !all(answer).some((one) => /^Round plate|foil|cutlery/i.test(one.title))],
  ["plate lunch boxes, forks, napkins", lines(3), (answer) => /^Hinged/.test(answer.parts[0].answer.found[0].title)],
  ["9x9 bagasse 2 oz portion cups and lids 33 gal trash bags", lines(3)],
  ["9x9 bagasse napkins forks 55 gal trash bags", lines(4)],
  ["Foil film wrap parchment", lines(3)],
  ["16 oz clear cups flat lids 9x9 bagasse 33 gal trash bags", lines(3)],
  ["half pan foil full pan deep full cover", lines(3), (answer) => codeOf(answer.parts[2].answer.found[0].id) === "5000AP"],
  ["aluminum pan full deep x 2 cases, covers x 2 cases", lines(2), (answer) => codeOf(answer.parts[1].answer.found[0].id) === "5000AP"],
  ["16 oz clear cups and 12 oz paper cups, lids for both", lines(2), (answer) => answer.parts.every((part) => part.answer.chart.cups.every((cup) => cup.lids.length))],
  ["gloves L and M, hairnets, aprons", lines(3), (answer) => { const labels = answer.parts[0].answer.found.flatMap((one) => codesLeft(one, answer.parts[0].answer).map(([label]) => label)); return labels.some((label) => /^L/.test(label)) && labels.some((label) => /^M/.test(label)); }],
  ["9x9 bagasse, unicorn", lines(1, "unicorn")],
  ["paper towels toilet tissue gloves bleach", lines(3, "bleach")],
  ["catering a wedding for 300, need forks knives spoons and napkins", lines(4, "catering a wedding for 300")],
  ["plastic wrap, the big roll", (answer) => !all(answer).some((one) => /towel|tissue|produce/i.test(one.title))],
  ["bagasse boxes, the 9 inch ones", only(/bagasse/i), (answer) => answer.found.every((one) => /^9/.test(one.size))],
  ["cheaper glove than nitrile", (answer) => all(answer).some((one) => /vinyl/i.test(one.title))],
  ["9x9 bagasse, otherwise 9x9 foam", lines(2)],
  ["paper cups, if not foam cups", lines(2)],
  ["no napkins - forks and spoons only", lines(2), never(/napkin/i)],
  ["please no more 16 oz clear cups this month", (answer) => all(answer).length === 0],
  ["cutlery, no forks and knives", (answer) => !answer.found.some((one) => /\b(?:fork|knife)\b/i.test(one.title))],
]) {
  count += 1;
  const answer = headed(query);
  tests.forEach((test, i) => {
    let right = false;
    try {
      right = test(answer);
    } catch {
      right = false;
    }
    if (!right) fail(query, `check ${i + 1}: "${top(answer)}" ${each(answer).map((one) => `${one.found.length} found, ${one.near.length} near, ${one.chart?.cups.length ?? 0} cups`).join(" | ")} ${(answer.also ?? []).join("|")}`);
  });
}
// "90mm black lids only": the white one is gone from the row and from the question.
for (const query of ["90mm black lids only", "90 mm lids, black only", "black 90mm lids only"]) {
  count += 1;
  const answer = search(query);
  for (const one of all(answer).filter((it) => it.group === "lids")) if (/white/i.test(one.title) || codesLeft(one, answer).some(([label]) => /white/i.test(label)) || askFor(one, answer).pick?.of.some((choice) => /white/i.test(choice.label))) fail(query, `offers white: ${one.title}`);
}

/* ---------- 5. A row's sizes are its codes' sizes ---------- */
let trimmed = 0;
for (const one of items) {
  const sizes = /^(.*?)( oz|″)?$/.exec(one.size ?? "")?.[1].split(", ") ?? [];
  if ((one.codes ?? []).length < 2 || sizes.length < 2) continue;
  const unit = / oz$/.test(one.size) ? " oz" : /″$/.test(one.size) ? " inch" : "";
  for (const size of sizes) {
    const query = `${one.title.replace(/[(),]/g, " ")} no ${size}${unit}`;
    count += 1;
    const answer = search(query);
    const row = answer.found.find((it) => it.id === one.id);
    if (!row) continue;
    trimmed += 1;
    const left = /^(.*?)( oz|″)?$/.exec(sizeLeft(row, answer))[1].split(", ");
    if (left.includes(size)) fail(query, `the row still prints ${sizeLeft(row, answer)}`);
    if (codesLeft(row, answer).some(([label]) => label === size || label.startsWith(`${size} `))) fail(query, `still offers ${size}`);
  }
}
if (trimmed < 10) wrong.push(`only ${trimmed} rows lost a size`);

/* ---------- 6. The same order with and without commas ---------- */
const THINGS = [
  "napkins", "forks", "spoons", "knives", "straws", "foil", "film wrap", "parchment", "paper towels", "toilet paper", "hairnets", "aprons", "tongs", "toothpicks", "sponges", "chopsticks", "9x9 bagasse", "9x9 foam boxes", "6x6 clamshells", "bagasse plates", "paper plates", "foam plates", "33 gal trash bags", "55 gal trash bags",
  "45 gallon bags", "16 oz clear cups", "12 oz paper cups", "16oz cups", "2 oz portion cups", "8 oz hot cups", "32 oz foam cups", "16 oz cups lids", "12 oz paper cups with lids", "2 oz portion cups and lids", "large vinyl gloves", "nitrile gloves", "medium gloves", "gloves", "trash bags", "t-shirt bags", "brown paper bags", "half pans",
  "aluminum foil", "mop heads", "brooms", "cutting boards", "steak knives", "wine glasses", "pint glasses", "beverage napkins", "dinner napkins", "boba straws", "stir straws", "can opener", "squeeze bottles", "ice cream scoop", "wooden forks", "plastic spoons", "hotel pans", "hinged containers", "plate lunch boxes", "produce bags",
  "thermometer", "griddle screen", "cutlery kits", "C-KC16", "KE-BHC99-3C",
];
/** Two that are one thing when they stand side by side, comma or not: "paper towels" and "napkins" never are, "foil" and "half pans" are. */
const ONE_THING = /^(?:foil half pans|aluminum foil foil|hinged containers (?:9x9 bagasse|KE-BHC99-3C|.*clamshells)|parchment .*|aluminum foil half pans|gloves (?:medium|large) .*|napkins (?:beverage|dinner) napkins|(?:16oz|16 oz) .*cups.* (?:16oz|16 oz) .*cups.*|straws (?:boba|stir) straws|trash bags .*bags|knives steak knives|forks (?:wooden|plastic) .*|spoons plastic spoons|(?:beverage|dinner) napkins napkins|.* lids)$/;
let seed = 11;
const next = (n) => (seed = (seed * 48271) % 2147483647) % n;
let orders = 0;
for (let i = 0; orders < Number(process.env.ORDERS ?? 320); i += 1) {
  const picked = [];
  while (picked.length < 2 + (i % 5)) {
    const one = THINGS[next(THINGS.length)];
    if (!picked.includes(one)) picked.push(one);
  }
  if (picked.some((one, j) => j && ONE_THING.test(`${picked[j - 1]} ${one}`))) continue;
  orders += 1;
  count += 1;
  const [with_, without] = [search(picked.join(", ")), search(picked.join(" "))];
  if (rows(with_) !== rows(without)) fail(picked.join(", "), `commas give ${with_.parts?.map((part) => part.title).join(" | ") ?? 1}, none gives ${without.parts?.map((part) => part.title).join(" | ") ?? 1}`);
  if ((with_.parts?.length ?? 1) !== picked.length) fail(picked.join(", "), `${with_.parts?.length ?? 1} lines for ${picked.length} things`);
}

/* ---------- 7. Other ways to say no ---------- */
// Rows or not, nothing they turned down is ever among them. These have to give rows.
for (const [query, no] of [
  ["hinged boxes, foam is a dealbreaker", /foam/i], ["napkins, veto the beverage ones", /beverage/i], ["16 oz cups minus the foam", /foam/i], ["trash bags, black is out", /black/i], ["straws, plastic's off the table", /\bplastic\b/i],
  ["cups in anything but styrofoam", /foam/i], ["forks, scratch the plastic ones", /plastic/i], ["12 oz cups, spare me the foam", /foam/i], ["takeout boxes, rule out plastic", /plastic/i], ["paper cups, lose the 12 oz", /^12 oz/i],
  ["cutting boards, never red", /zzz/], ["foam? hard pass. 9x9 boxes", /foam/i], ["33 gal bags sans black", /black/i], ["glasses, nix the wine ones", /wine/i], ["napkins, cut out the dispenser type", /dispenser/i], ["plates, bagasse yes, paper no", /paper/i],
  ["forks yes, knives no", /knife|knives/i], ["cups and lids, foam excluded", /foam/i], ["gloves, vinyl isn't allowed here", /vinyl/i], ["foam, no thanks. Paper cups please", /foam/i],
  ["gloves but hold the latex", /latex/i], ["bowls foam excluded", /foam/i], ["wooden stirrers never plastic", /plastic/i], ["plates 9 inch hold the foam", /foam/i], ["plates: bagasse yes, foam no", /foam/i], ["forks other than wooden for us", /wood/i],
]) {
  count += 1;
  const answer = headed(query);
  const slip = all(answer).find((one) => no.test(about(one)));
  if (!all(answer).length || slip) fail(query, slip ? `shows ${slip.title}` : "nothing shown");
}
for (const [query, no] of [
  ["hot cups, wouldn't touch foam", /foam/i], ["16 oz clear cups, lids optional but no domes", /dome/i], ["we quit using foam, need 9x9 boxes", /foam/i], ["steam table pans, ditch the perforated", /zzz/],
  ["tongs, kindly drop the red ones", /zzz/], ["tyson? pass. napkins", /tyson/i], ["napkins no ldis", /lids?\b/i],
]) {
  count += 1;
  const slip = all(search(query)).find((one) => no.test(about(one)));
  if (slip) fail(query, `shows ${slip.title}`);
}
for (const [query, label] of [["steam table pans, ditch the perforated", /perforated/i], ["tongs, kindly drop the red ones", /\bred\b/i], ["cutting boards, never red", /\bred\b/i]]) {
  count += 1;
  const answer = search(query);
  if (!answer.found.length || answer.found.some((one) => codesLeft(one, answer).some(([name]) => label.test(name)))) fail(query, "still offers it");
}
// A minus against a code takes it out. A dash with a space each side, or one that starts a line, is only a list.
for (const query of ["clear cups -C-KC16", "clear cups (- C-KC16)", "C-KC20, -C-KC16", "forks [-C-KC16]"]) {
  count += 1;
  if (all(search(query)).length) fail(query, "shows rows for a code taken out");
}
for (const query of ["forks - C-KC16", "-C-KC16", "- forks\n-C-KC16"]) {
  count += 1;
  if (!all(search(query)).some((one) => /Clear plastic cup/.test(one.title))) fail(query, "loses the cup");
}

/* ---------- 9. Talk around an order ---------- */
const ids = (answer) => [...new Set(each(answer).flatMap((one) => one.found.map((it) => it.id)))].sort((a, b) => a - b).join(" ");
const NAPKINS = ids(search("napkins", ""));
for (const query of [
  "send over 3 cs napkins", "please send over 3 cases of napkins", "bring over 2 cs napkins", "napkins, nothing too expensive", "napkins, nothing fancy", "napkins, no pricing needed", "hi, no pricing, just napkins", "napkins, no rush", "no hurry, napkins", "Proa needs napkins", "Pika's Cafe needs 2 cs napkins",
  "to whom it may concern, napkins please", "it's been great working with you, need napkins", "the napkins have been great, 2 more cs", "napkins were perfect, send 3 cs more", "napkins not today, tomorrow", "napkins but not on Sunday", "napkins, not after 3pm", "napkins, not before 9 am", "napkins, don't deliver before 9", "napkins, please don't come on Monday",
  "our cook quit, need napkins", "our supplier closed, need napkins", "switching from our old supplier, need napkins", "we ran out of napkins, can u drop 6 cs", "we're out of napkins", "almost out of napkins", "running low on napkins", "need enough napkins to cover 200 people", "napkins for 80 guests", "last minute party, need napkins right now", "can the napkins make it by Friday", "can the napkins be here by Friday",
  "no napkins left, need more", "none left, need more napkins", "need the following: napkins", "can u drop off 4 cs napkins", "2x50 napkins",
  "no more napkins at the bar, send 2 cases", "no more napkins, need 2 cases", "tnx, napkins", "lookin for napkins", "how much do you charge for napkins", "is there a minimum order for napkins", "what's the lead time for napkins", "write up a quote for napkins", "Do you still carry napkins? We used to order 10 cases a month", "opening a small burger spot in Tamuning, need napkins", "need enough napkins for 200 people", "hi this is Joe from Proa, need napkins",
]) {
  count += 1;
  const answer = search(query, "");
  if (ids(answer) !== NAPKINS || answer.also || answer.left) fail(query, `not the plain napkins: "${top(answer)}" ${ids(answer)}`);
}
// Asked about delivery or paying too: the rows, and where to read about the rest.
for (const query of ["deliver napkins to Hyatt", "deliver napkins to Andersen", "deliver napkins to Inalåhan", "can you deliver 3 cs napkins to Tumon", "napkins, delivery to Tumon if not too late", "do you accept cards for napkins"]) {
  count += 1;
  const answer = search(query, "");
  if (ids(answer) !== NAPKINS || !answer.go) fail(query, `napkins and a link: "${top(answer)}" ${ids(answer)}`);
}
// Still a refusal, or nothing asked for.
for (const query of ["no napkins left", "we ran out of forks, no need for more", "no need for napkins", "Need: napkins. Don't need: forks", "napkins? not anymore", "in lieu of napkins", "no 72 ea packs", "no more napkins", "cover up the napkins", "napkins, no price increase", "napkins? not today", "no quote needed on napkins", "can you drop 2 cs napkins from my order", "enough napkins to last a year", "this is so bad with rice, napkins", "can you ship our napkins to the dump", "hi, we have C-KC16. can you send rice", "we have napkins, need more forks"]) {
  count += 1;
  const answer = search(query, "");
  if (shown(answer).length || answer.parts) fail(query, `shows ${ids(answer)}`);
}

/* ---------- 10. What's known is shown, and what isn't is said ---------- */
const code1 = (answer) => all(answer).flatMap((one) => (one.codes ?? []).map(([, mine]) => mine)).join(" ");
for (const [query, ...tests] of [
  ["hairnets and beard nets", (answer) => ids(answer) === ids(search("hairnets", "")) && answer.also?.join() === "beard nets"],
  ["2 cs napkins, 1 cs beard nets, 3 cs forks", (answer) => answer.parts.length === 2 && answer.also.join() === "beard nets"],
  ["napkins, nuke plates, forks", (answer) => shown(answer).length === 0 && !answer.parts],
  ["ez open can opener", (answer) => /92412/.test(code1(answer))],
  ["3m scrubbies", (answer) => answer.found.length > 0 && answer.found.every((one) => /3m|scotch/i.test(text(one) + code1({ found: [one], near: [], more: [] })))],
  ["16oz PET cups and lids", (answer) => cups(answer).length === 1 && codeOf(cups(answer)[0].ids[0]) === "C-KC16" && /which kind/.test(answer.say)],
  ["16oz PET cups and lids, napkins", (answer) => answer.parts.length === 2 && cups(answer).length === 1],
  ["libbey 5139 pint", (answer) => answer.missing?.join() === "5139" && code1(answer) === "1639HT"],
  ["5139", (answer) => answer.missing?.join() === "5139" && !shown(answer).length],
  ["libbey 1639 pint", (answer) => !answer.missing],
  ["1440 straws", (answer) => !answer.missing], ["need by 12/20 call 671-555-1234, napkins", (answer) => !answer.missing], ["2,500 napkins", (answer) => !answer.missing], ["napkins for 2027", (answer) => !answer.missing],
  ["foil pans", (answer) => answer.found.length > 4 && all(answer).every((one) => /^Aluminum .*(?:pan|roaster)/.test(one.title))],
  ["foil pans with lids", (answer) => all(answer).every((one) => /^Aluminum .*(?:pan|roaster)/.test(one.title))],
  ["20oz cold cups dome lids boba straws", (answer) => answer.parts.length === 2 && /C9060/.test(code1(answer)) && cups(answer).length === 1],
  ["20oz cold cups, dome lids, boba straws", (answer) => answer.parts.length === 2 && /C9060/.test(code1(answer))],
  ["16 oz cups, dome lids, straws, no paper straws", (answer) => answer.parts.length === 2 && cups(answer).some((cup) => codeOf(cup.ids[0]) === "C-K516W")],
  ["napkins, lids", lines(2)], ["forks, dome lids", lines(2)], ["16 oz cups, napkins, dome lids", lines(3)],
  ["2x50 napkins 3x40 forks", lines(2)],
  ["16 oz lids no hole", (answer) => cups(answer).filter((cup) => cup.ids.some((id) => /gourmet/i.test(byId.get(id).title))).every((cup) => !cup.lids.length && cup.ask.length)],
  ["96mm lids no hole", (answer) => all(answer).length > 0 && cups(answer).every((cup) => !cup.lids.length && cup.ask.length)],
  ["16 oz lids with holes", (answer) => cups(answer).flatMap((cup) => cup.lids.flat()).every((id) => /straw hole|sipper/i.test(byId.get(id).title))],
  ["Cups and lids paper only", (answer) => cups(answer).length > 0 && cups(answer).every((cup) => !cup.lids.length) && cups(answer).some((cup) => cup.unsaid === "material")],
  ["cups no plastic", (answer) => answer.found.every((one) => /^Paper/.test(one.title)) && answer.more[0].items.every((one) => /^Gourmet/.test(one.title))],
  ["9x9 3c", (answer) => code1(answer) === "KE-BHC99-3C SJ93"], ["9x9-3c", (answer) => code1(answer) === "KE-BHC99-3C SJ93"], ["3 cs 9x9-3C", (answer) => code1(answer) === "KE-BHC99-3C SJ93"], ["9x9 bagasse 1c", (answer) => code1(answer) === "KE-BHC99-1C"],
  ["9x9 bagasse no 3c", (answer) => code1(answer) === "KE-BHC99-1C"], ["3 cs 9x9", (answer) => answer.found.length === 5], ["3cs 9x9 1c bagasse", (answer) => code1(answer) === "KE-BHC99-1C"],
  ["9x9 without dividers", (answer) => answer.found.length === 3 && answer.found.every((one) => /1 compartment/.test(one.title))],
  ["lids no straw", (answer) => answer.found.every((one) => /no hole/.test(one.title)) && /Opening not listed/.test(answer.more[0].title)],
  ["lids without straws", (answer) => answer.found.every((one) => /no hole/.test(one.title))],
  ["u have the lids that dont need a straw?", (answer) => answer.found.length === 2 && answer.found.every((one) => /sipper/.test(one.title))],
  ["16 oz cups and lids no straws", (answer) => cups(answer).length > 0 && all(answer).every((one) => !/^(?:Boba|Jumbo|Giant) straw/.test(one.title))],
  ["3 cs milk, actually take out 16 oz clear cups", (answer) => !/C-KC16/.test(code1(answer))],
  ["do you sell aprons and beard covers", (answer) => answer.also?.join() === "beard covers" && all(answer).every((one) => /apron/i.test(one.title))],
  ["beard nets and hairnets", (answer) => answer.also?.join() === "beard nets"],
  ["quote pls: 9x9 3 comp foam x5, 16oz foam cup x3, lids for those cups", (answer) => answer.parts.length === 2 && cups(answer).length === 1 && codeOf(cups(answer)[0].ids[0]) === "16B16"],
  ["wine glasses for hotel banquet, 10 oz or so", (answer) => !answer.parts && all(answer).every((one) => /wine/i.test(one.title))],
  ["napkins, leave out 16 oz clear cups", (answer) => !answer.parts && all(answer).every((one) => !/ cup/i.test(one.title))],
  ["3 cs milk", (answer) => !all(answer).length], ["milk tea cups", (answer) => answer.found.length === 7],
  ["FP-P100-PP lid", (answer) => cups(answer).length === 1],
  ["paper straws only, no plastic or karat", (answer) => all(answer).length === 3 && /Brand not listed/.test(answer.nearTitle)],
  ["good am, 2 cs 16oz cold cups 2 cs flat lids 1 cs jumbo straws thx", (answer) => answer.parts.length === 2 && !/P600CW/.test(code1(answer))],
  ["burger flipper", (answer) => answer.found.length === 1 && /turner/.test(answer.found[0].title)],
  ["pans no aluminum", (answer) => answer.found.concat(...answer.more.map((part) => part.items)).every((one) => !/dust pan|liner|^Aluminum/.test(one.title))],
  ["pans", (answer) => answer.found.every((one) => !/dust pan|liner/.test(one.title))], ["dust pan", (answer) => answer.found.length === 2], ["pan liners", (answer) => answer.found.length === 2],
  ["boxes no kraft", (answer) => all(answer).every((one) => !/kraft|foil|fork|spoon/i.test(one.title))],
  ["12oz double wall coffee cups", (answer) => code1(answer) === "C-K512W C-K512" && answer.also.join() === "double wall"],
  ["Good morning, this is Maria from the bakery. Could we please get 2 cases of 9x9 boxes?", (answer) => answer.found.length === 5 && !answer.parts],
  ["how many come in a case of 16oz clear cups", (answer) => /C-KC16/.test(code1(answer))],
  ["napkins, the fluffy dinner kind", (answer) => answer.also.join() === "the fluffy dinner kind" && !/knife/i.test(all(answer).map((one) => one.title).join())],
  ["napkins, the dinner kind", (answer) => code1(answer) === "KN-D1517-2W"],
  ["the health inspector wants us to have a thermometer in the fridge", (answer) => answer.found.length === 2 && answer.found.every((one) => /^Refrigerator/.test(one.title))],
  ["is there a cheaper option than bagasse for togo boxes", (answer) => answer.found.length > 4 && answer.found.every((one) => !/bagasse/i.test(one.title))],
  ["Looking to buy in bulk: hot cups 12oz, sleeves, lids", (answer) => answer.also.join() === "sleeves" && cups(answer).length === 1],
]) {
  const answer = search(query, "");
  tests.forEach((test, i) => {
    count += 1;
    if (!test(answer)) fail(query, `check ${i + 1}: "${top(answer)}" ${code1(answer).slice(0, 160)} also ${answer.also} missing ${answer.missing}`);
  });
}

console.log(wrong.length ? `${wrong.join("\n")}\n\n${wrong.length} wrong of ${count}` : `${count} searches, all right. ${orders} orders with and without commas, ${trimmed} rows with a size left out.`);
process.exit(wrong.length ? 1 : 0);
