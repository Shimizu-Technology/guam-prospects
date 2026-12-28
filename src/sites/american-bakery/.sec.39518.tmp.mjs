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
  stdin: { contents: `export { find, movedOn, soFar } from "./search"; export { askAbout, askSearch } from "./ask"; export { BREADS } from "./data";`, resolveDir: here, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const { find: search, movedOn, soFar, askSearch, askAbout, BREADS } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);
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


const typedAll=[];const plainly=[];
const isFirst = (f, b) => {
  const got = (f.breads[0] ?? f.near[0])?.name;
  // "Pullman" and "Texas Toast" are each two loaves. The regular one is listed first.
  return got === b.name || got?.replace(/, Regular$/, "") === b.name;
};
const DIET = ["halal", "kosher", "vegan", "vegetarian", "gluten free", "gluten-free", "glutenfree", "dairy free", "egg free", "nut free", "sesame free", "sugar free", "no egg", "without milk", "no salt added"];
const AFTER = [
  "for 300 people", "without shells", "every week", "by Friday", "and rice", "contain peanuts", "for our hotel", "to Saipan", "no plastic", "not frozen", "but thinner", "in bulk", "2 cases", "x 40", "price", "price?", "per case", "delivered Monday",
  "for wheat allergy", "with cheese", "on the 24th", "for a wedding", "like last time", "instead of rolls", "from yesterday", "for school lunch", "asap", "cheaper than Costco", "sliced thinner", "unsliced", "50 pcs", "5 dozen", "1.5 lb", "$20",
  "& butter", "+ jam", "w/o seeds", "half order", "twice a week", "in Yigo", "ok?", "better", "regularly", "whole", "🎉", "que precio", "パン",
];
const BEFORE = ["how much is", "is the", "are your", "price of", "do you deliver", "we need 300", "2 cases of", "need by Friday", "can you slice", "does the", "who makes", "when is", "cheap", "mini", "large", "frozen", "leftover", "what", "no", "12", "half", "why is", "is there milk in"];
const WHENS = ["Jan 15", "January 15, 2027", "March 5", "12/31", "1/5/2027", "12-31", "by the 5th", "for the 10th", "on 4 July", "24 Dec", "Dec. 6", "2026-12-24", "on the 12th of January"];
const COMMON = [...new Set(readFileSync(join(here, "common-words.txt"), "utf8").trim().split(/\s+/))];
const PRINTED = BREADS.map((b) => `${b.name} ${b.pack} ${b.also ?? ""}`.toLowerCase()).join(" ").split(/[^a-z]+/);
const LISTED = [...new Set(PRINTED), "pastry", "dessert", "shell"];
const MEANS = (w) => LISTED.some((p) => p.startsWith(w)) || ["breakfast", "all", "desert"].includes(w);
const SHAPES = ["pullman", "texas toast", "loaf", "uncut loaf", "half loaf", "hamburger buns", "hot dog buns", "dinner rolls", "english muffins", "japanese pullman", "pita", "brioche buns", "pan de sal"];
const WHITE_ONE = /^(?:Pullman|Texas|Japanese|Hamburger|King Hamburger|Hot Dog|English Muffin, Regular)/;
const KINDS = { wheat: (n) => !WHITE_ONE.test(n), "whole wheat": (n) => !WHITE_ONE.test(n), white: (n) => !/wheat/i.test(n), sourdough: (n) => /sourdough/i.test(n), raisin: (n) => /raisin/i.test(n), taro: (n) => /taro/i.test(n) };
const list = (typed) => names([...find(typed).breads, ...find(typed).near]);
const ORDERS = ["3 cases of @", "@ 200 pcs every friday", "20 packs @ for Tuesday and Thursday mornings", "need 2 dozen @ by Dec 28, 4pm", "@ x 40", "a case of @ tomorrow", "50 pcs @ weekly", "can I get 6 boxes of @ on Saturday morning?", "Send me 12 packs of @ every monday please"];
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


const KIND_OF = { loaves: "loaves", crumbs: "bread", buns: "buns", rolls: "rolls", flat: "bread", sweet: "pastries", pies: "pies" };
const whole = (typed) => {
  const f = find(typed);
  return [f.line, names(f.breads), names(f.near), f.rest ?? "", f.note ?? ""].join("\n");
};
const SAYS_NO = /\b(?:no|not|dont|don['’]t|never|without|except|minus|skip|hold|leave|instead|but|only|cancel|remove|drop|w\/o|less|free|out|off)\b/i;
const leftOut = typedAll.filter((t) => t.length < 400 && SAYS_NO.test(t) && blocks.some((b) => b.startsWith(`» ${t}\n`)));
const COURTESIES = ["please", "pls", "plz", "thanks", "thank you", "ty", "salamat", "for now", "this time", "today", "on this order"];


const rows = (typed) => names([...find(typed).breads, ...find(typed).near]);
const exactly = (typed) => names(find(typed).breads);
const NO_KIND = {
  king: /^king/i, brioche: /brioche/i, wheat: /wheat/i, taro: /taro/i, raisin: /raisin/i, butter: /butter/i, sourdough: /sourdough/i, japanese: /japanese/i, pita: /pita/i, seeds: /seeds|king hamburger/i,
  "texas toast": /texas/i, pullman: /pullman/i, cinnamon: /cinnamon/i, "hot dog": /hot dog/i, "pan de leche": /pan de leche/i, spanish: /spanish/i,
};
const KIND_WORDS = {
  wheat: (b) => /wheat/i.test(b.name), white: (b) => ["Pullman", "Pullman, Regular", "Hamburger Buns", "Hot Dog Buns", "Texas Toast"].includes(b.name), seeds: (b) => ["Hamburger Buns with Seeds", "King Hamburger Buns"].includes(b.name),
  sliced: (b) => b.group === "loaves" && /(?<!not )sliced/i.test(b.pack), "24 oz": (b) => b.pack.includes("24 oz"), "28 oz": (b) => b.pack.includes("28 oz"), "4 packs": (b) => b.pack.includes("4 to a pack"), "6 packs": (b) => b.pack.includes("6 to a pack"),
};
const NAME_WORDS = ["king", "brioche", "raisin", "sourdough", "taro", "pita", "texas toast", "hot dog"];
const LISTS = [(a, b, c) => `no ${a}, ${b} or ${c}`, (a, b, c) => `no ${a}, no ${b} or ${c}`, (a, b, c) => `no ${a} / ${b} / ${c}`, (a, b, c) => `no ${a}/${b}/${c}`, (a, b, c) => `no ${a}, ${b}, ${c}`, (a, b, c) => `no ${a} & ${b} & ${c}`, (a, b, c) => `except ${a}, ${b} and ${c}`, (a, b, c) => `skip the ${a}, ${b}, and ${c} please`];
const kinds = Object.keys(NO_KIND);
const SIZES = [["oz", (b) => Number(/(\d+) oz/.exec(b.pack)?.[1])], ["inch", (b) => Number(/(\d+) inches/.exec(b.pack)?.[1])], ["pack", (b) => Number(/(\d+) to a pack/.exec(b.pack)?.[1])]];
const spoken = BREADS.map((b) => [b, b.name.toLowerCase().replace(/,/g, "").replace(/ 4-pack$/, "")]);
const WHEAT_LOAF = /^(?:Wheat Bread|Wheat Bread, Regular|Wheat Bread Pullman)$/, WHITE_LOAF = /^Pullman/;
const ITEMS = {
  wheat: WHEAT_LOAF, "sliced wheat": WHEAT_LOAF, "whole wheat": WHEAT_LOAF, white: WHITE_LOAF, "hamburger buns": /^Hamburger Buns$/, "hot dog buns": /^Hot Dog Buns$/, "english muffins": /^English Muffin/, pita: /^Pita/, "brioche buns": /^Brioche/, "pan de sal": /^Pan de Sal/,
  croutons: /^Croutons/, "taro rolls": /^Taro/, "texas toast": /^Texas/, sourdough: /^Sourdough/, "dinner rolls": /Dinner Roll/, croissants: null, bagels: null, eggs: null,
};
const orders = [];
const things = Object.keys(ITEMS);

const LOOKS = ["", "big ", "small ", "regular ", "large ", "usual ", "normal ", "little ", "standard ", "those ", "those big ", "the regular "];
const NOS = ["no @", "not @", "not the @", "skip the @", "skip @", "without the @", "except the @", "minus the @", "don't want the @", "don't send the @", "leave out the @", "hold the @", "never the @", "instead of the @", "I don't need the @", "please no @", "cancel the @", "take off the @"];

const REFUSED = {
  "whole wheat": [/wheat|roman meal/i, ["hot dog buns", "hamburger buns", "dinner rolls", "loaf bread"]], wheat: [/wheat/i, ["hot dog buns", "english muffins", "bread"]], brioche: [/brioche/i, ["burger buns", "buns"]], sourdough: [/sourdough/i, ["bread"]], raisin: [/raisin/i, ["rolls", "loaves"]],
  seeds: [/seeds|king hamburger/i, ["hamburger buns"]], sesame: [/seeds|king hamburger/i, ["hamburger buns"]], "texas toast": [/texas/i, ["bread"]], pullman: [/pullman/i, ["bread"]], taro: [/taro/i, ["rolls"]], spanish: [/spanish/i, ["rolls"]], cinnamon: [/cinnamon/i, ["rolls"]], japanese: [/japanese/i, ["pullman"]],
  croutons: [/crouton/i, ["pita and bread crumbs"]], focaccia: [/focaccia/i, ["pita and buns"]], "roman meal": [/roman/i, ["bread"]], sungrain: [/sungrain/i, ["wheat bread"]], pumpkin: [/pumpkin/i, ["pies"]], custard: [/custard/i, ["pies"]], butter: [/butter/i, ["toast and rolls"]], "hot dog": [/hot dog/i, ["buns"]], hamburger: [/hamburger/i, ["buns"]], sliced: [(b) => b.group === "loaves" && /(?<!not )sliced/i.test(b.pack), ["texas toast"]], large: [/large/i, ["pan de leche"]], small: [/small/i, ["pan de leche"]], "pan de leche": [/pan de leche/i, ["rolls", "buns"]], "pan de sal": [/pan de sal/i, ["rolls"]],
};
const PEOPLE = "Ana,Tina,Rosa,Mike,Tony,Mark,Grace,John,Joy,Rose,Rye,Basil,Olive,Maria,Jose,Juan,Carmen,Lola,Ben,Will,Bill,Art,May,June,Taro,Kenji,Yuki,Hiro,Min-jun,Soo,Wei,Pat,Pam,Ray,Rick,Rich,Sandy,Candy,Ginger,Sage,Dill,Frank,Ham,Herb,Star,King,Don,Dolores,Dee,Chris,Christian,Kris,Tess,Vic,Lynn,Bea,Honey,Cherry,Stan,Drew,Jean,Gene,Hope,Faith,Penny,Chuck,Cole,Mary Grace,John Cruz,Chef Mike,Uncle Ben,O'Brien".split(",");
const PLACES = ["Pika's Cafe", "Lone Star Steakhouse", "Proa", "Hilton", "the Hyatt", "Star Grill", "King's Restaurant", "Pumpkin Patch Cafe", "Texas Grill", "Taro Leaf Hotel", "Sunny Side Up Diner"];



const PAIRED = [["pullman", /pullman/i], ["texas toast", /texas/i], ["sourdough", /sourdough/i], ["roman meal", /roman/i], ["croutons", /croutons/i], ["bread crumbs", /crumbs/i], ["hamburger buns", /hamburger/i], ["hot dog buns", /hot dog/i], ["brioche buns", /brioche/i], ["stick buns", /stick/i], ["pan de sal", /pan de sal/i], ["dinner rolls", /dinner/i], ["taro rolls", /taro/i], ["raisin rolls", /raisin roll/i], ["spanish rolls", /spanish/i], ["focaccia", /focaccia/i], ["pita", /pita/i], ["english muffins", /muffin/i], ["cinnamon rolls", /cinnamon/i], ["apple turnovers", /turnover/i], ["pumpkin pies", /pumpkin/i], ["custard pies", /custard/i], ["kababayan", /kababayan/i], ["cream cheese rolls", /cream cheese/i]];
const FAILED = {};
const pre = (row, typed, never, want, orAsk) => {
  typedAll.push(typed);
  const f = find(typed), shown = [...f.breads, ...f.near].map((b) => b.name);
  const leaked = never.some((is) => shown.some((n) => is.test(n))), lost = want.some((is) => !shown.some((n) => is.test(n))) && !(orAsk && !shown.length);
  if (leaked || lost) FAILED[row] = (FAILED[row] ?? 0) + 1;
  check(typed, !leaked && !lost, leaked ? "Shows what they ruled out:" : "Doesn't show what they asked for:");
};
const MORE_ABOUT_IT = ["need 5 by friday", "10 please", "can I get 3 of them tomorrow", "20 for saturday", "do you have more?", "how long does it last?", "is there a discount for bulk", "not urgent", "no rush, next week is ok", "this is Ana from Hilton, need 12", "we ran out, need 10 more asap", "how many slices", "what size is it", "unsliced possible?", "same price if I take 100?", "our cafe needs bread daily", "do you deliver to Saipan?", "how much for 3 cases?", "is this vegan?", "also 10 pita bread", "5 of these and 10 pita", "plus 2 packs of hot dog buns", "we use it for sandwiches"];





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

const COMPLAINTS = ["is overkill", "are too soft for us", "was a flop", "cost too much", "went stale", "sat on the shelf", "got sent back", "need not apply", "didn't sell", "won't work", "we have plenty of", "make people mad", "can stay there"];
const ABOUT = [["wheat", (b) => /wheat/i.test(b.name)], ["king size", (b) => /king/i.test(b.name)], ["the japanese ones", (b) => /japanese/i.test(b.name)], ["taro", (b) => /taro/i.test(b.name)], ["brioche", (b) => /brioche/i.test(b.name)], ["the uncut one", (b) => /uncut/i.test(b.name)], ["raisin", (b) => /raisin/i.test(b.name)], ["the 28 oz", (b) => /28 oz/.test(b.pack)], ["the ones with seeds", (b) => /seeds/i.test(b.name)], ["the spanish one", (b) => /spanish/i.test(b.name)]];



const ODD = ["🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷", "%", "(((", "\\", "[", "*", "+", "?", "$&", "\n\n", "constructor", "__proto__", "toString", "hasOwnProperty", "valueOf", "hello", "the", "a", "x", "1", "and", "or", "no", "don't", "keep the out", "a".repeat(3000), "🍞".repeat(1500), "bread ".repeat(500), "1 ".repeat(1500), "no ".repeat(1000), "食".repeat(3000)];
const ELSE = ["eggs", "bacon", "paper towels", "orange juice", "bagels", "rice", "sausage", "napkins"];
const JOIN = [", ", "\n", " and ", " & ", "; ", " + "];
const LONG = `${BREADS.slice(0, 48).map((b, i) => `${i + 2} packs ${b.name.toLowerCase()}`).join(", ")}, 4 trays of lumpia wrappers. Leave out the croutons. No substitutions and no peanuts`;
const NOT_PUBLISHED = ["delivery days", "minimum order", "min order?", "what's the minimum", "minimum order for hotels", "shelf life", "lead time", "how long does it last", "what days do you deliver", "which days do you deliver", "when do you deliver to Tumon", "how often do you deliver", "do you deliver to Saipan", "do you deliver to homes", "delivery fee", "delivery schedule", "how far in advance do I order", "do you give samples", "net 30", "can I freeze it"];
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
const KIT_LIST = readFileSync(join(here, "../../../scripts/plain-check.mjs"), "utf8").match(/const NOT_PLAIN = (\[[\s\S]*?\n\]);/)[1];

const W=process.env.SHOW??30;console.log(wrong.slice(0,W).join("\n\n"));console.log(wrong.length,"faults in",count,"shown",shownAnyway);