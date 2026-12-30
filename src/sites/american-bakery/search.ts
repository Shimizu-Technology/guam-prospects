import { dietRequest, FOODS, RAN_OUT, saysNo, signature } from "../../kit/diet";
import { ruledOut, turnsAway } from "../../kit/guard";
import { splitOrder } from "../../kit/order";
import { partsToShow, unsureWords } from "../../kit/plain";
import { fold, searchItems } from "../../kit/search";
import { BREADS, BUSINESS, GROUPS, bread, type Bread } from "./data";

/**
 * The search on the bread page.
 *
 * `find` picks which breads to show. The line over them only counts them, or says they come
 * closest. It has no say in the message, which is always exactly what was typed (see `ask.ts`).
 *
 * `npm run test:american-bakery` checks both.
 */
export interface Found {
  line: string;
  /** Something the bakery publishes that answers the question, or that this page doesn't list it. */
  note?: string;
  /** The parts of a longer order that found nothing here, as typed. */
  rest?: string;
  /** What was typed may mean something else, so nothing is guessed. */
  unsure?: boolean;
  /** It found something, and shows none of it because a part of the sentence could be about any of it. */
  held?: boolean;
  /** Every word typed describes these. */
  breads: Bread[];
  /** Part of what was typed describes these. */
  near: Bread[];
  /** "Pita, no focaccia, croutons and taro rolls" can be read two ways, so the page asks. `yes` and `no` are the order, said each way. */
  either?: { what: string; yes: string; no: string };
}

const named = (...names: string[]) => names.map(bread);

/* ---------- Words ---------- */

/** "eggs" and "egg" are one word. */
const single = (w: string) => (w.length > 4 && w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.length > 4 && /(?:ss|x|z|ch|sh)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w !== "this" && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w === "loaves" ? "loaf" : w);

/** The only words that can be dropped, and only from the start: "Hi, do you have the ...". */
const LEAD_IN = new Set("hi hello hey hafa adai buenas aloha please pls do you u have has got sell carry make bake i we im id need want would like some any can could get me us order to send looking for just only also add give bring then actually wait sorry anything something everything".split(" "));
const ANYWHERE = new Set("a an the of please pls thanks thx salamat po only actually".split(" "));
/** "Do you have" is a lead-in. "Do the buns have seeds" is a question. */
const ASKS_YOU = new Map([
  ["do", ["you", "u", "we", "i"]],
  ["can", ["you", "u", "we", "i"]],
  ["could", ["you", "u", "we", "i"]],
  ["would", ["you", "u", "like"]],
  ["have", ["you", "u", "a", "an", "any", "the", "some"]],
]);

/** Which words are only a lead-in or a "please". */
function fillers(words: string[]): boolean[] {
  let leading = true;
  return words.map((w, i) => {
    const next = words[i + 1] ?? "";
    leading &&= LEAD_IN.has(w) || ANYWHERE.has(w);
    if (leading && i === 0 && ASKS_YOU.get(w)?.includes(next) === false) leading = false;
    return leading || ANYWHERE.has(w) || (w === "thank" && next === "you") || (w === "you" && words[i - 1] === "thank");
  });
}

/** Its whole name was typed, in one piece: "hot dog buns and 3 loaves of wheat" doesn't name the wheat hot dog buns. */
const spelledOut = (words: string[], b: Bread) => words.some((_, at) => nameOf(b).every((w, k) => words[at + k] === w || (w === "wheat" && /^whole(?:wheat|grain)$/.test(words[at + k] ?? ""))));
const typedWords = (typed: string) => oneWord(foldWell(typed)).split(" ").map(single);
const nameOf = (b: Bread) => wordsOf.get(b)!.name;
/** "Wheat hot dog buns" also spells "hot dog buns". Only the longer name was meant. */
const namesTyped = (words: string[], breads: Bread[]) => {
  const spelled = breads.filter((b) => spelledOut(words, b));
  return spelled.filter((b) => !spelled.some((o) => nameOf(b).length < nameOf(o).length && nameOf(b).every((w) => nameOf(o).includes(w))));
};
const family = (b: Bread) => b.name.split(",")[0];

/* ---------- Which breads ---------- */

/** Two-word names and other spellings become one word, in the list and in what's typed. */
const ONE_WORD: [RegExp, string][] = [
  [/\bloaves\b/g, "loaf"],
  [/\bhot ?dogs?\b|\bfrankfurters?\b|\bfranks?\b|\bwieners?\b/g, "hotdog"],
  [/\bham burgers?\b/g, "hamburger"],
  [/\bbuns? for (?:the )?(hotdog|hamburger|burger)s?\b/g, "$1 bun"],
  [/\b(hotdog|hamburger|burger)s? (?:rolls?|breads?)\b/g, "$1 bun"],
  [/\bthick(?:ly)? (?:cut|sliced?|slices)\b/g, "thickcut"],
  [/\bking ?sized?\b/g, "king"],
  [/\bwhole ?wheat\b/g, "wholewheat"],
  [/\bwhole ?grains?\b/g, "wholegrain"],
  [/\b(?:smallest|smaller)\b/g, "small"],
  [/\b(?:largest|larger|biggest|bigger)\b/g, "large"],
  [/\bwith (?:the )?seeds?\b|\bseed(?:ed|s|y)?\b/g, "seeds"],
  [/\bun ?cut\b|\bun ?sliced\b|\bnot (?:sliced|cut)\b|\bno slic\w+\b|\bwhole\b/g, "uncut"],
  [/\bpan ?d[aei] ?s+a+l+t?\b/g, "pandesal"],
  [/\b[ck]ab+ab+a[iy]+[ae]n\b/g, "kababayan"],
  [/\broman ?meal\b/g, "roman meal"],
  [/\bsun ?grain\b/g, "sungrain"],
  [/\bpan ?de ?lech?e\b/g, "pandeleche"],
  [/\bshoku ?pan\b/g, "shokupan"],
  [/\bflat ?breads?\b/g, "flatbread"],
  [/\bbread ?crumb?s?\b/g, "crumbs"],
  [/\bbread ?sticks?\b/g, "breadstick"],
  [/\bcup ?cakes?\b/g, "cupcake"],
  [/\bsour ?dough\b/g, "sourdough"],
  [/\bturn ?overs?\b/g, "turnover"],
  [/\bpizza ?(?:pie )?(?:crusts?|shells?|bases?)\b/g, "pizzacrust"],
  [/\bpie ?shells?\b/g, "pie crust"],
  [/\btoast(?:ing)? breads?\b|\bbread (?:for )?toast(?:ing)?\b/g, "toast"],
];
const oneWord = (text: string) => ONE_WORD.reduce((t, [from, to]) => t.replace(from, to), text);

/** What the shelf adds to each name: a loaf is bread even when its name doesn't say so. */
const SHELF: Record<Bread["group"], string> = { loaves: "bread", crumbs: "", buns: "bun", rolls: "roll", flat: "", sweet: "pastry sweet dessert", pies: "pie pastry dessert" };
/** The Japanese Pullman comes whole or in half. That's its size, and "uncut" is something else. */
const WHOLE = "wholeloaf";
const wordsOf = new Map(
  BREADS.map((b) => {
    const name = oneWord(fold(b.name.replace(/\d+-pack/, "")));
    return [b, { name: name.split(" ").map(single), all: new Set(`${name} ${oneWord(fold(b.also ?? ""))} ${SHELF[b.group]} ${/Japanese Pullman(?!, Half)/.test(b.name) ? WHOLE : ""}`.split(" ").filter(Boolean).map(single)) }] as const;
  }),
);
const VOCABULARY = [...new Set([...wordsOf.values()].flatMap((w) => [...w.all]))];

/** Words for a whole kind of bread. On their own they don't point to one. */
const KINDS = new Set(["bread", "loaf", "bun", "roll", "toast", "pie", "pastry", "muffin"]);
/** Names strong enough that a bread carrying one is worth offering when the rest doesn't match. */
const NAMES = new Set("pullman texas texa sourdough roman sungrain crouton crumb hamburger burger hotdog brioche stick pandesal pandeleche leche dinner taro spanish focaccia pita english kababayan cupcake cinnamon turnover pumpkin custard crust star shokupan flatbread".split(" "));
/** Words that describe a bread. When one isn't in the list, the bread it describes is still near. */
const DESCRIBING = new Set(
  "wholeloaf mini small little large big jumbo giant long short round square thin thick thickcut soft crusty hard sliced white brown wheat wholewheat wholegrain plain seeds uncut toasted grilled frozen artisan homemade gourmet sweet regular extra super split classic original half pocket enriched".split(" "),
);
/** Other foods. They're never a misspelling of a bread, and nothing here is near them. */
const OTHER = new Set(
  ("pizzacrust bacon bagel ham egg rice ice milk tea coffee chip cracker cookie candy corn banana blueberry chocolate carrot bran pizza tortilla pasta noodle beef chicken turkey tuna fish spam sausage spring summer sushi paper toilet fruit cherry pecan " +
    "peach coconut ube mango donut doughnut croissant scone brownie waffle pancake biscuit pretzel sticky crusty toaster oven knife starter flour yeast sugar salt cheese jam jelly peanut lumpia burrito taco soda water juice breadstick rye oat multigrain wonder coco limon monay hopia ensaymada " +
      "turon putok siopao siomai bibingka puto kutsinta buchi pianono mamon pilipit otap polvoron suman empanada titiyas bunelos bonelos kalamai rosketti guyuria latiya roskette").split(" "),
);

/** Everyday words that are a letter or two from a bread: "what" isn't "wheat". They pick no bread, and always stay in the message. */
const EVERYDAY = new Set(
  ("gimme regularly off what when where which while with without work week weekly weekend every each many much more most best better next need price prices cost costs cheap bulk case cases box boxes bags pack packs pallet order orders ordering deliver delivery " +
    "delivered ship shipping pickup pick store stores hotel hotels school schools people party plate plan start stay stock still time today tomorrow monday tuesday wednesday thursday friday saturday sunday morning night month monthly " +
    "daily fresh from for free food foods into isnt just kids last late left less list local long look looking lunch supper make made market minimum must near open over paid pay pickup please post quote rate rest room rush said sale sample same save " +
    "date seal send serve serving shop show side some soon special stale staff take taste than that them then there these they thick thin this those three through under until used want warm water week well were will wholesale wrap your yours guests customers restaurant cafe kitchen church " +
    "question questions quick certain day days difference different this who whose maybe perhaps possibly probably about around trying find thinking handle ourselves myself kinda sorta yo sup write sound think mean kind spell seem seen mile shall metal speed sand smell hall shelf sick do does is are have your diner diners").split(" "),
);

/** The word they meant: itself, the start of one they're still typing, or a small slip like "broiche". */
function meant(w: string, last: boolean): string {
  if (VOCABULARY.includes(w) || OTHER.has(w) || DESCRIBING.has(w) || EVERYDAY.has(w)) return w;
  if (last && w.length > 2) {
    const started = VOCABULARY.filter((v) => v.startsWith(w));
    if (started.length === 1) return started[0]!;
  }
  // "Hot" isn't the start of "hotdog" here: "hot cross buns".
  let near = SPELLED.get(w);
  if (near === undefined) {
    near = searchItems([...OTHER, ...VOCABULARY].filter((v) => v.length > 3 && !v.startsWith(w)), w, (v) => v)[0] ?? w;
    if (SPELLED.size > 2000) SPELLED.clear();
    SPELLED.set(w, near);
  }
  return near;
}
/** Looking for a near spelling is the slow part, and each word is looked up several times. */
const SPELLED = new Map<string, string>();

/** One letter wrong, missing or extra. */
function oneSlip(a: string, b: string): boolean {
  if (a[0] !== b[0] || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  return [a.slice(i + 1) === b.slice(i + 1), a.slice(i + 1) === b.slice(i), a.slice(i) === b.slice(i + 1)].includes(true);
}

/** "Texs tost": too short to be sure of alone, but a bread with the rest of the words is one slip away. */
function meantTogether(tokens: string[]): string[] {
  const unsure = (w: string) => w.length > 2 && !VOCABULARY.includes(w) && !OTHER.has(w) && !DESCRIBING.has(w) && !EVERYDAY.has(w);
  if (tokens.length < 2 || !tokens.some(unsure)) return tokens;
  for (const { name, all } of wordsOf.values()) {
    const close = tokens.map((w) => (all.has(w) ? w : unsure(w) ? name.find((v) => oneSlip(w, v)) : undefined));
    if (close.every(Boolean) && new Set(close).size === close.length) return close as string[];
  }
  return tokens;
}

/* ---------- Sizes ---------- */

/** "Bigger than 5 inch", "24 oz or less", put one way before anything is read. */
const RANGE_WORD = "morethan|atleast|lessthan|upto";
const RANGE = new RegExp(`\\b(${RANGE_WORD}) (\\d+(?:\\.\\d+)?) ?(oz|inch)`);
const MEASURE = "(?:an? )?(\\d+(?:\\.\\d+)?)[ -]?(oz|ounces?|in(?:ch(?:es)?)?\\b|[\"”])(?: across| wide| or so)?";
const ranged = (word: string) => (_: string, n: string, unit: string) => ` ${word} ${n} ${/^o/i.test(unit) ? "oz" : "inch"} `;
const RANGES: [RegExp, ReturnType<typeof ranged>][] = [
  [new RegExp(`\\b(?:no(?:t|thing)? (?:less than|smaller than|under|below)|at least|minimum(?: of)?) ${MEASURE}`, "gi"), ranged("atleast")],
  [new RegExp(`\\b(?:no(?:t|thing)? (?:more than|bigger than|larger than|over|above)|up to|at most) ${MEASURE}`, "gi"), ranged("upto")],
  [new RegExp(`${MEASURE} (?:or|and|&) (?:bigger|larger|more|over|up|above|wider|heavier)\\b`, "gi"), ranged("atleast")],
  [new RegExp(`${MEASURE} (?:or|and|&) (?:smaller|less|under|below|lighter)\\b`, "gi"), ranged("upto")],
  [new RegExp(`\\b(?:(?:bigger|larger|wider|more|greater|heavier) (?:than|then)|(?<!\\b(?:im|i[’']m|i am|we[’']re|we are|so|totally|really|get|getting|got) )over|above) ${MEASURE}`, "gi"), ranged("morethan")],
  [new RegExp(`\\b(?:(?:smaller|less|narrower|lighter) (?:than|then)|under|below) ${MEASURE}`, "gi"), ranged("lessthan")],
];
/** Only a published size counts. A bread with none isn't "bigger than 5 inches". */
function inRange(b: Bread, [, how, n, unit]: RegExpExecArray): boolean {
  const listed = unit === "oz" ? listedOz(b) : listedInches(b), than = Number(n);
  if (listed === undefined) return false;
  return how === "morethan" ? listed > than : how === "atleast" ? listed >= than : how === "lessthan" ? listed < than : listed <= than;
}
const noneInRange = ([, how, n, unit]: RegExpExecArray) => {
  const size = `${n} ${unit === "oz" ? "oz" : Number(n) === 1 ? "inch" : "inches"}`;
  return `None is listed ${how === "morethan" ? `${unit === "oz" ? "over" : "bigger than"} ${size}` : how === "lessthan" ? `${unit === "oz" ? "under" : "smaller than"} ${size}` : how === "atleast" ? `at ${size} or more` : `at ${size} or less`}. Ask us.`;
};

interface Size {
  oz?: number;
  inches?: number;
  count?: number;
  slices?: number;
  /** "By the piece", as the list says it. */
  sold?: string;
  /** A number after the bread with no unit: "texas toast 28". */
  bare?: number;
  /** Any other number, like "10 pan de sal". */
  other?: boolean;
}

const listedOz = (b: Bread) => Number(/(\d+) oz/.exec(b.pack)?.[1]) || undefined;
const listedInches = (b: Bread) => Number(/(\d+) inches/.exec(b.pack)?.[1]) || undefined;
const listedCount = (b: Bread) => Number(/(\d+) to a pack/.exec(b.pack)?.[1]) || undefined;

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** Pull the sizes out of what was typed, and hand back the words that are left. */
function takeSizes(text: string): { size: Size; rest: string } {
  const size: Size = {};
  let t = ` ${text.toLowerCase()} `
    .replace(/(?<![\d.] ?)(?:½|\b1\/2)(?= ?(?:loaf|loaves|pullman|japanese|wheat))/g, "half ")
    .replace(/(\d)\s*½|(\d)\s+1\/2/g, (_, a: string, b: string) => `${a ?? b}.5`)
    .replace(/½|\b1\/2/g, "0.5")
    .replace(/¼|\b1\/4/g, "0.25")
    .replace(/["”″]|''/g, " inch ")
    .replace(/\b(?:half (?:a )?|0\.5 )dozens?\b/g, "6")
    .replace(/\b(?:half (?:a )?|0\.5 )(?:pound|lb)s?\b/g, "8 oz")
    .replace(/\b(?:a|one|per) (?:pound|lb)\b/g, "16 oz")
    .replace(new RegExp(`\\b(${NUMBER_WORDS.join("|")})\\b(?=[ -](?:pack|pk|ct|count|piece|pc|inch|ounce|oz|pound|lb|dozen|bun|roll|loa))`, "g"), (w) => String(NUMBER_WORDS.indexOf(w)));
  const take = (pattern: RegExp, use: (n: number, unit: string) => void) => {
    t = t.replace(pattern, (_, n: string, unit = "") => {
      use(Number(n), unit);
      return " ";
    });
  };
  take(/(\d+(?:\.\d+)?)\s*-?\s*(oz|ounces?|lbs?|pounds?|g|gr|gms?|grams?|kgs?|kilos?|kilograms?)\b\.?/g, (n, unit) => {
    size.oz = /^o/.test(unit) ? n : /^[lp]/.test(unit) ? n * 16 : /^k/.test(unit) ? n * 35.27 : n / 28.35;
  });
  take(/(\d+(?:\.\d+)?)\s*-?\s*(inch(?:es)?|in|cms?)\b\.?/g, (n, unit) => (size.inches = unit.startsWith("c") ? n / 2.54 : n));
  take(/\b(?:packs?|bags?|packets?|sets?) of (\d+)\b(?! ?-?(?:inch|oz|ounce))/g, (n) => (size.count = n));
  take(/(\d+)\s*-?\s*(?:ct|count|counts|pack|pk|(?:(?:pcs?|pieces?) )?(?:per pack|to a pack|in a pack))\b\.?/g, (n) => (size.count = n));
  take(/(\d+)\s*-?\s*slices?\b/g, (n) => (size.slices = n));
  t = t.replace(SINGLES, " by the piece ").replace(/ +/g, " ");
  t = t.replace(/\b(?:sold )?(?:by the|per|by) (half loaf|loaf|piece|pack|bag|sheet)\b|^ (pieces?) $/g, (_, unit?: string) => {
    size.sold = unit ?? "piece";
    return " ";
  });
  const bare = /(?:^|[a-z]{2}) +(\d+) *$/.exec(t);
  if (bare) size.bare = Number(bare[1]);
  else size.other = /\d/.test(t);
  return { size, rest: t.replace(/\d+(?:\.\d+)?/g, " ") };
}

function soldBy(b: Bread, unit: string): boolean {
  if (unit === "loaf") return /\bloaf\b/i.test(b.pack) && !/half/i.test(b.pack);
  if (unit === "pack") return /\bpack\b/.test(b.pack);
  return new RegExp(`\\b${unit}\\b`).test(b.pack);
}

/** Sold one at a time. "A single pan de sal" is how many. */
const SINGLES = /\b(?:singles|individual(?:ly)?(?: (?:wrapped|sold|packed|packaged))?|sold singly|singly|single ones?|single(?= only)|(?<=\bthe )single(?=\s*(?:[,;.!?]|$))|by the piece|by the each)\b/g;

const near = (a: number | undefined, b: number, slack: number) => a !== undefined && Math.abs(a - b) <= slack;

/** Each number is only compared with its own kind: ounces with ounces, pieces with pieces. */
function fits(b: Bread, size: Size, byName: boolean): boolean {
  if (size.oz !== undefined && !near(listedOz(b), size.oz, 0.35)) return false;
  if (size.inches !== undefined && !near(listedInches(b), size.inches, 0.2)) return false;
  if (size.sold !== undefined && !soldBy(b, size.sold)) return false;
  // The raisin roll isn't a pack of 12. It's one roll in 12 slices.
  const slices = Number(/Sliced in (\d+)/.exec(b.pack)?.[1]) || undefined;
  if (size.slices !== undefined && slices !== size.slices) return false;
  if (byName && slices && size.count === slices) return true;
  if (size.count !== undefined && listedCount(b) !== size.count) return false;
  return true;
}

/** Of these breads, the ones nearest that weight. If no weights are listed, all of them. */
function nearestWeight(breads: Bread[], oz: number): Bread[] {
  const off = (b: Bread) => Math.abs((listedOz(b) ?? Infinity) - oz);
  const least = Math.min(...breads.map(off));
  return breads.filter((b) => off(b) === least);
}

/** Every bread that has every word. The last word may still be half typed. */
function matching(tokens: string[]): Bread[] {
  const has = (b: Bread, w: string, last: boolean) => {
    const all = wordsOf.get(b)!.all;
    return all.has(w) || (last && !OTHER.has(w) && !VOCABULARY.includes(w) && [...all].some((v) => v.startsWith(w)));
  };
  const found = BREADS.filter((b) => tokens.every((w, i) => has(b, w, i === tokens.length - 1)));
  const telling = tokens.filter((w) => w !== "bread" && w !== "loaf");
  const rank = (b: Bread) => {
    if (telling.every((w) => KINDS.has(w))) return 0;
    const { name } = wordsOf.get(b)!;
    const head = oneWord(fold(b.name.split(",")[0]!)).split(" ").map(single).filter((w) => w !== "loaf");
    const exact = head.length === tokens.length && tokens.every((w) => head.includes(w));
    // Its own name first, then breads the word only describes.
    return (exact ? 8 : 0) + (telling.every((w) => name.some((n) => n.startsWith(w))) ? 4 : 0) + (telling[0] && name[0]!.startsWith(telling[0]) ? 2 : 0);
  };
  return found.map((b, i) => ({ b, i, r: rank(b) })).sort((x, y) => y.r - x.r || x.i - y.i).map((x) => x.b);
}

/** What a label would say and this list doesn't. Foods to leave out, allergies and diets are the kit's `dietRequest`. */
const ON_THE_LABEL =
  /\b(?:sugar|salt|sodium|fat|carb|gmo|calorie|preservative|additive)s? ?free\b|\b(?:no|without|zero|low|less|reduced|non) (?:added )?(?:sugar|salt|sodium|fat|carbs?|gmo|cholesterol|calories?)\b|\b(?:sugar|salt)less\b|\bunsalted\b|\bdiabetics?\b|\bketo\b|\bpaleo\b|\borganic\b|\bingredients?\b|\bcalories?\b|\bnutrition\w*\b|\b(?:sugar|salt|sodium|fat|fiber|protein|carbs?) in\b|\bcontains?\b|\bmade with\b|\bnuts?\b|\bwhats? (?:is |are )?in (?:the|your|this|these|it)\b/;
const PRINTED_NAMES = BREADS.map((b) => b.name);
/** Words that make "no wheat" about someone's health. Then nothing is listed. */
const FOR_HEALTH =
  /\b(?:gluten\w*|celiacs?|coeliacs?|c[eio]+l+iacs?|allerg\w*|alerg\w*|intoleran\w*|sensitiv\w*|sick|ill|diet\w*|doctors?|react\w*|rash\w*|hives|epi ?pens?|anaphyla\w*|medical\w*|health\w*|autoimmune|disease|conditions?|ingredients?|flour)\b|\b(?:wheat|sesame) ?(?:less|free)\b|\b(?:without|with no|w o) (?:any )?(?:whole ?)?wheat\b(?! ?(?:\w+ )?(?:breads?|buns?|rolls?|muffins?|loa\w+|pullmans?|ones?|kinds?|toast)\b)|\b(?:wheat|sesame)(?: seeds?)? in (?:it|them|the|your|those|these|any)\b|\b(?:traces?|containing|contains?|made (?:with|from))\b|\b(?:cant|cannot|can not|dont|do not|doesnt|does not|shouldnt|not supposed to|unable to) (?:eat|have|tolerate|do|digest|handle)\b/;
/** In this list wheat and seeds are kinds of bun. Beside a bread they say which one, and by themselves they may be about an allergy. */
const KIND_AND_FOOD = /wheat|seed/;
const NO_FOOD = /\b(?:no|without|with no|zero|avoid\w*|nothing with) (?:any )?(?:whole ?)?(?:wheat|sesame)\b/;
const CANT_HAVE = /\b(?:cant|cannot|can not|shouldnt|not supposed to|unable to) (?:eat|have|tolerate|do|digest|handle) [^,;.!?\n]*\bseeds?\b/;
const namesBread = (typed: string) => typedWords(typed).some((w) => naming(w) || naming(meant(w, false)));
/** "Without wheat, raisin or sourdough" is a list of kinds. "Without wheat" by itself may be about what they can eat. */
const WITHOUT_KINDS = /\b(?:without|with no|w o)(?= (?:any )?(?:whole ?)?wheat\b)/g;
const listsKinds = (typed: string) => noLists(` ${typed.toLowerCase()} `).some((l) => l.items.length > 1 && l.items.some((t) => /^(?:whole ?)?wheat$/.test(t)) && l.items.some((t) => covered(t)?.words.some((w) => naming(w) || /^(?:sourdough|raisin|taro|brioche|king)$/.test(w))));
const aboutTheLabel = (typed: string, said: string) => {
  const plain = listsKinds(typed) ? said.replace(WITHOUT_KINDS, "no") : said;
  const diet = dietRequest(typed, { names: PRINTED_NAMES });
  // "Rolls, no taro, raisin or butter" leaves out three rolls. "Rolls, no butter" may be about what's in them.
  const lists = noLists(` ${typed.toLowerCase()} `);
  // Sesame is an allergen, and "with seeds" is all their page says.
  if (NO_SESAME.test(spelledAfterNo(plain)) || lists.some((l) => l.items.some((t) => /\bsesame\b/.test(t)))) return true;
  // "No taro, butter or eggs"
  if (lists.some((l) => l.between.some((t) => /^\s*n?or\b/.test(t) && typedWords(t).some((w) => OTHER.has(w))))) return true;
  const kinds = lists.flatMap((l) => l.items.map((t) => covered(t)?.words.filter((w) => !KINDS.has(w)).join() ?? ""));
  const ours = kinds.length > 1 && namesBread(typed) && kinds.some((w) => /^(?:taro|raisin|spanish|cinnamon|brioche|king|sourdough)$/.test(w)) ? /wheat|seed|butter|raisin|taro|cinnamon/ : KIND_AND_FOOD;
  // The Cream Cheese Roll is a roll of its own, so "cinnamon rolls, no cream cheese" says which one.
  if (diet?.kind === "avoid" && diet.foods.every((f) => /^(?:cream|cheese|cream cheese)$/.test(f)) && NO_CREAM_CHEESE.test(plain) && !FOR_HEALTH.test(plain) && !ON_THE_LABEL.test(plain) && namesBread(typed.replace(/\bcream cheese\b/gi, " "))) return false;
  return (diet !== null && !(diet.kind === "avoid" && diet.foods.every((f) => ours.test(f)) && !FOR_HEALTH.test(plain) && (namesBread(typed) || !NO_FOOD.test(plain)))) || CANT_HAVE.test(plain) || ON_THE_LABEL.test(plain);
};
/** Beside "no wheat" and "no seeds", because the list can't say more than the name does. */
const NO_WHEAT_NAMED = "Without “wheat” in the name";
const CLOSEST = "These come closest. Your question goes as you typed it.";
const CLOSEST_NO_WHEAT = "These come closest, without “wheat” in the name.";
const IF_ALLERGY = "If this is for an allergy, ask us: this list doesn’t show ingredients.";

const wheats = named("Wheat Bread", "Wheat Bread, Regular", "Wheat Bread Pullman");
const shokupan = named("Japanese Pullman", "Japanese Pullman, Half Loaf", "Japanese Pullman, Uncut");
const pullmans = named("Pullman, Regular", "Pullman");
const texas = named("Texas Toast, Regular", "Texas Toast", "Texas Toast, Uncut Loaf");
const burgerBuns = named("Hamburger Buns", "Hamburger Buns with Seeds", "King Hamburger Buns", "Wheat Hamburger Buns", "Brioche Buns");
const smallBuns = named("Hamburger Buns", "Hamburger Buns with Seeds");
const longBuns = named("Hot Dog Buns", "Wheat Hot Dog Buns");

/** What a kitchen serves, and breads that could go in it. */
const DISHES: [RegExp, Bread[]][] = [
  [/\bfrench toasts?\b/, texas],
  [/\bthick\w*\b.*\bsandwich (?:breads?|loa(?:f|ves)|slices?)\b|\bsandwich (?:breads?|loa(?:f|ves))\b.*\bthick\w*\b/, [...texas.slice(0, 2), ...pullmans]],
  [/\bgrilled cheese\b|\btoasties?\b|\b(?:patty|tuna) melts?\b|\bcheese melts?\b/, [...pullmans, ...named("Texas Toast, Regular", "Sourdough Loaf")]],
  [/\bpaninis?\b|\bpanino\b/, named("Focaccia", "Sourdough Loaf")],
  [/\bblts?\b|\breubens?\b|\bpb ?(?:and )?j\b|\bpeanut butter (?:and )?jelly\b|\bfinger sandwich(?:es)?\b|\bclub sandwich(?:es)?\b|\bclubs\b|\b(?:\w+ )?(?:ham|cheese|egg|tuna|chicken|turkey|salad|spam|bacon|breakfast|steak) sandwich(?:es)?\b/, [...pullmans, ...named("Wheat Bread Pullman")]],
  [/\bbread ?baskets?\b/, named("Japanese Dinner Roll", "Wheat Dinner Roll")],
  [/\b(?:eggs? )?benedicts?\b/, named("English Muffin, Regular", "English Muffin, Wheat")],
  [/\bpulled pork (?:sandwich(?:es)?|sliders?)\b/, smallBuns],
  [/\bsliders?\b/, smallBuns],
  [/\b(?:bbqs?|barbe[cq]ues?|grill(?:ing)?|cookout|picnic|party) buns?\b/, named("Hamburger Buns", "Hot Dog Buns")],
  [/\b(?:what|whats|which|good|best) (?:\w+ ){0,2}breads?\b.*\b(?:bbqs?|barbe[cq]ues?|cookouts?|grill(?:ing)?)\b/, named("Hamburger Buns", "Hot Dog Buns")],
  [/\b(?:cheese|ham)?burgers$|\bcheeseburgers?\b|\bsloppy joes?\b/, burgerBuns],
  [/\bhot ?dogs$|\bcorn ?dogs?\b|\bchili dogs?\b|\b(?:lobster|shrimp|crab) rolls?\b|\bbratwursts?\b|\bphilly\b|\bcheese ?steaks?\b/, longBuns],
  [/^subs?$|\bsub(?:marine)? sandwich(?:es)?\b/, longBuns],
  [/\b(?:bread|breakfast) pudding\b/, [...texas.slice(0, 2), ...named("Wheat Raisin Loaf")]],
  [/\bsoups?\b|\bsalads?\b|\bchowders?\b/, named("Croutons")],
  [/\bstuffings?\b/, named("Croutons", "Bread Crumbs")],
  [/\bmeat ?balls?\b|\bmeat ?loaf\b|\bton ?katsu\b|\bkatsu\b|\bfried (?:chicken|fish|shrimp|calamari)\b|\bcrab cakes?\b|\bfish (?:fry|sticks?|cakes?)\b|\bcutlets?\b|\bschnitzel\b|\b(?:chicken|eggplant) parm\w*\b|\bcroquettes?\b|\bbreading\b/, named("Bread Crumbs")],
  [/\bgyros?\b|\bshawarmas?\b|\bfalafels?\b|\bkebabs?\b|\bhummus\b/, named("Pita Bread")],
  [/\bgarlic (?:bread|toast)s?\b|\bbruschettas?\b|\bcrostinis?\b/, named("Texas Toast, Regular", "Sourdough Loaf")],
  [/\bbreakfasts?\b|\bbrunch\b/, named("Pan de Sal", "English Muffin, Regular", "Butter Toast")],
];

/** Breads they don't list by that name, and the nearest ones they do. */
const NEAREST: [RegExp, Bread[]][] = [
  [/\b(?:mini|small|little|3 inch) (?:ham)?burger\b|\bkaisers?\b|\b(?:potato|pretzel|bolo) (?:buns?|rolls?|bread)\b/, smallBuns],
  [/\bpoppy ?seeds? (?:buns?|rolls?)\b/, named("Hamburger Buns with Seeds")],
  [/\braisin toasts?\b/, named("Wheat Raisin Loaf")],
  [/\bcrustless\b|\b(?:no|without|cut off) (?:the )?crusts?\b|\bcrusts? (?:off|cut off|removed)\b|\bcrust ?free\b/, pullmans],
  [/\bsandwich (?:buns?|rolls?)\b/, named("Hamburger Buns", "King Hamburger Buns", "Hot Dog Buns")],
  [/\bhoag(?:ie|y|ies)s?\b|\bsub(?:marine)? (?:buns?|rolls?|breads?|loa\w+)\b|\bsubs\b|\bhero rolls?\b|\bbolillos?\b|\bgrinders?\b/, longBuns],
  [/\bfoot ?longs?\b/, longBuns],
  [/\bciabattas?\b/, named("Focaccia")],
  [/\bpanko\b/, named("Bread Crumbs")],
  [/\b(?:japanese|hokkaido|asian|soft) milk\b|\bmilk (?:bread )?loa\w+\b|\bhokkaido\b/, shokupan],
  [/\brye\b|\bmulti ?grains?\b|\b(?:seven|nine|twelve|\d+) grains?\b|\bpumpernickel\b|\boat(?:s|meal|nut)? (?:bread|loaf)\b|\bbrown toast\b/, [...named("Roman Meal", "Sungrain Whole Wheat"), ...wheats]],
  [/\b(?:whole ?)?wheat toasts?\b/, wheats],
  [/\bsweet (?:breads?|loa(?:f|ves)|rolls?|buns?)\b/, named("King Sweet Buns", "Pan de Leche Bun", "Pan de Leche, Large", "Pan de Leche, Small", "Spanish Roll", "Spanish Roll, 4-pack", "Cinnamon Rolls")],
  [/\bhawaiian\b/, named("King Sweet Buns", "Japanese Dinner Roll", "Pan de Leche, Small")],
  [/\bpan de (?!sal|leche)\w+/, named("Pan de Sal", "Pan de Leche, Small")],
  [/\bnaans?\b|\brotis?\b|\blavash\b/, named("Pita Bread")],
  [/\bapple (?:pies?|danish\w*|tarts?|strudels?)\b/, named("Apple Turnover")],
  [/\b(?:cream )?cheese (?:danish\w*|rolls?|buns?|breads?|pastr\w+)\b/, named("Cream Cheese Roll", "Cream Cheese Roll, 4-pack")],
  [/\bsticky buns?\b|\bcinnamon (?:buns?|swirls?|danish\w*|breads?|toasts?)\b/, named("Cinnamon Rolls")],
  [/\bcinnamon raisin\b/, named("Wheat Raisin Loaf", "Raisin Roll", "Cinnamon Rolls")],
  [/\b(?:cherry|pecan|peach|coconut|key lime|lemon|cream|sweet potato|fruit|berry|blueberry|egg) pies?\b/, named("Pumpkin Pie", "Custard Pie")],
  [/\begg tarts?\b|\bcustard tarts?\b/, named("Custard Pie")],
];

/* ---------- What the bakery publishes about itself ---------- */

/** Questions nothing they publish answers. */
const NOT_HERE = "We don’t list that here. Ask us.";
const UNLISTED =
  /\bminimums?\b|\bmin order\b|\bshelf ?life\b|\bexpir\w*\b|\b(?:best|sell|use) (?:by|before)\b|\bstale\b|\bhow long\b|\blead ?times?\b|\bturn ?around\b|\b(?:in advance|ahead of time|how (?:far|early|soon)|how much notice|advance notice)\b|\bcut ?offs? times?\b|\border deadline\b|\bdeliver\w* (?:days?|dates?|schedules?|times?|hours|windows?|fees?|charges?|costs?|routes?|areas?|zones?)\b|\b(?:deliver\w*|shipping) free\b|\bfree (?:deliver\w*|shipping)\b|\bdays? (?:of|for) delivery\b|\b(?:what|which|when|how often|how many)\b.*\b(?:deliver\w*|ship\w*)\b|\bdeliver\w*\b.*\b(?:saipan|rota|tinian|cnmi|palau|chuuk|pohnpei|yap|kosrae|hawaii|japan|off island|homes?|house|door|residen\w*)\b|\bship\w*\b.*\b(?:saipan|rota|tinian|cnmi|palau|chuuk|pohnpei|yap|kosrae|hawaii|japan|off island|stateside|mainland)\b|\bsamples?\b|\bcredit\b|\bpay(?:ment|ing)?\b|\bnet ?\d+\b|\binvoic\w+\b|\breturns?\b|\brefunds?\b|\bdiscounts?\b|\bjobs?\b|\bhiring\b|\bcareers?\b|\bcan (?:i|we|you|it|they) (?:be )?fr(?:eeze|ozen)\b/;

const HOURS = "Army Drive is open every day 6 am to 7 pm, and Micronesia Mall every day 10 am to 8 pm.";
const PICKUP = "\\b(?:pick(?:ing|ed)?(?: \\w+){0,2} ?up|pickup|collect|get (?:it|them))\\b";
const PUBLISHED: [RegExp, string][] = [
  [new RegExp(`${PICKUP}.*\\b(?:mall|dededo)\\b|\\b(?:mall|dededo)\\b.*${PICKUP}`), "Our store in Micronesia Mall, Dededo, is open every day 10 am to 8 pm. Ask us to confirm pickup."],
  [new RegExp(`${PICKUP}.*\\b(?:army drive|tamuning)\\b|\\b(?:army drive|tamuning)\\b.*${PICKUP}`), "Our store at 2301 Army Drive, Tamuning, is open every day 6 am to 7 pm. Ask us to confirm pickup."],
  [/\b(?:holidays?|christmas|thanksgiving|new years?|easter)\b.*\b(?:open|closed?|hours?)\b|\b(?:open|closed?|hours?)\b.*\b(?:holidays?|christmas|thanksgiving|new years?|easter)\b/, `${HOURS} Ask us about holidays.`],
  [/\bopen(?:ing)? an? (?:\w+ )?accounts?\b/, "Wholesale customers can sign up or log in from our For kitchens page."],
  [/(?<!\d )\bhours\b|\b(?:open|opening(?! (?:in|next|soon|this|day)\b)|closed|closing)\b(?! (?:up )?(?:a|an|my|our|another|up) )|\bwhat time\b/, HOURS],
  [/\baddress(?:es)?\b|\blocations?\b|\blocated\b|\bdirections\b|\bwhere (?:are|is) (?:you|your|the (?:store|shop|bakery))\b|\bwhere (?:can|do) (?:i|we) (?:buy|get|find)\b|\b(?:factory|plant)\b|\bwhere\b.*\b(?:stores?|shops?|mall|bakery)\b|^(?:your |the )?stores?$|^(?:the )?(?:army drive|micronesia mall|mall|dededo|tamuning)(?: (?:store|shop|bakery|location|branch))?$/, "We’re at 2301 Army Drive, Tamuning, and in Micronesia Mall, Dededo."],
  [/\bdeliver(?:y|ies|s|ed|ing)?\b|\bship(?:ping|ped|s)?\b/, "We deliver to most stores, restaurants and hotels."],
  [/\bphone\b|\btelephone\b|\bcontact\b/, `Call us at ${BUSINESS.phone}.`],
  [/\baccounts?\b|\bsign ?up\b|\bregister\b|\blog ?in\b|\bpasswords?\b/, "Wholesale customers can sign up or log in from our For kitchens page."],
  [/\bprices?\b|\bpricing\b|\bcosts?\b|\bhow much\b|\bquotes?\b/, "We don’t list prices here. Ask us."],
];
const DAY_TYPED = /\b(?:mon|tues?|wednes|thurs?|fri|satur|sun)days?\b|\b(?:today|tomorrow|daily|weekly|weekends?|every day|mornings?)\b/;
/** What they publish that answers it, or that this page doesn't say. "Delivered Monday" asks about a day, and no days are published. */
const topic = (plain: string) => (UNLISTED.test(plain) || (/\bdeliver\w*\b/.test(plain) && DAY_TYPED.test(plain)) ? NOT_HERE : PUBLISHED.find(([word]) => word.test(plain))?.[1]);

const DAY_WORD = "(?:mon|tues|wednes|thurs|fri|satur|sun)day";
const VILLAGE = /\b(tumon|tamuning|dededo|yigo|mangilao|barrigada|hag[aå]t[nñ]a|agana|agat|santa rita|piti|asan|maite|sinajana|ordot|yona|talofofo|inarajan|merizo|umatac|harmon|andersen|saipan|rota|tinian|cnmi|palau|chuuk|pohnpei|yap|kosrae|hawaii|japan)\b/gi;
const named_ = (place: string) => (/^cnmi$/i.test(place) ? "the CNMI" : place.toLowerCase().replace(/(^| )\p{L}/gu, (l) => l.toUpperCase()));
/** What's left to ask when the breads are on the page: "Ask us to confirm Friday delivery to Tumon." */
function confirm(typed: string): string {
  const text = typed.toLowerCase();
  const about = CONFIRM.find(([word]) => word.test(text));
  if (about) return about[1];
  if (!/\b(?:deliver\w*|ship\w*)\b/.test(text) || /\b(?:not|no|dont|don['’]t|never)\b[^,;.!?\n]*\b(?:deliver|ship)|\b(?:deliver\w*|ship\w*)\b[^,;.!?\n]*\b(?:not|no)\b/.test(text)) return "Ask us about the rest of your order.";
  const places = [...new Set((typed.match(VILLAGE) ?? []).map(named_))];
  const to = places.length === 1 ? ` to ${places[0]}` : "";
  const days = [...new Set(text.match(new RegExp(`\\b${DAY_WORD}s?\\b`, "g")) ?? [])];
  const day = days.length === 1 ? days[0]!.replace(/s$/, "").replace(/^./, (l) => l.toUpperCase()) : "";
  if (day && (/s$/.test(days[0]!) || new RegExp(`\\bevery ${DAY_WORD}`).test(text))) return `Ask us to confirm delivery${to} every ${day}.`;
  if (day) return `Ask us to confirm ${day} delivery${to}.`;
  const soon = /\b(?:today|tomorrow)\b/.exec(text)?.[0];
  if (soon && !days.length) return `Ask us to confirm delivery${to} ${soon}.`;
  if (days.length || DAY_TYPED.test(text)) return `Ask us to confirm your delivery days${to && `${to}`.replace(" to ", " for ")}.`;
  return `Ask us about delivery${to}.`;
}
const CONFIRM: [RegExp, string][] = [
  [/\bminimums?\b|\bmin order\b/, "Ask us about the smallest order."],
  [/\bshelf ?life\b|\bexpir\w*\b|\b(?:best|sell|use) (?:by|before)\b|\bhow long\b.*\b(?:last|keep|good|fresh)\w*\b/, "Ask us how long it keeps."],
  [/\bfr(?:eeze|ozen)\b/, "Ask us about freezing it."],
  [/\bsamples?\b/, "Ask us about samples."],
  [/\bcredit\b|\bpay(?:ment|ing)?\b|\bnet ?\d+\b|\binvoic\w+\b/, "Ask us about payment."],
  [/\bdiscounts?\b/, "Ask us about discounts."],
  [/\bdeliver\w* (?:fees?|charges?|costs?)\b|\b(?:deliver\w*|shipping) free\b|\bfree (?:deliver\w*|shipping)\b/, "Ask us about the delivery fee."],
  [/\blead ?times?\b|\bturn ?around\b|\b(?:in advance|ahead of time|how (?:far|early|soon)|how much notice|advance notice)\b|\bcut ?offs? times?\b|\border deadline\b/, "Ask us how far ahead to order."],
];

/** Things they say they make that aren't in the list. An amount or a day beside one doesn't change that. */
const OFF_LIST: { word: RegExp; what: string; /** It's one thing. */ one?: boolean; /** Breads in the list that come close. */ close?: boolean }[] = [
  { word: /\bfrench breads?\b(?! (?:pudding|pizza))|\bbaguettes?\b/, what: "French bread", one: true },
  { word: /\bdanish(?:es)?\b/, what: "danishes", close: true },
  { word: /(?<!\b(?:crab|fish|shrimp|salmon|rice|cup|pan|hot|tuna) )\bcakes?\b(?! (?:flour|mix|pan|pans|box|boxes|board|boards|topper|knife))/, what: "cakes" },
  { word: /(?<!\b(?:for|make|making|our|my|your|these|those) (?:\w+ ){0,3})\bsandwich(?:es)?\b(?! (?:bread|loaf|loaves|buns?|rolls?|slices?|bags?|thins?|toast|size|wrap|paper|shops?|places?|stores?|bars?|counters?|trucks?|stands?|business|menus?|boards?))/, what: "sandwiches", close: true },
];
const offList = (plain: string) => OFF_LIST.find((o) => o.word.test(plain));
/** "Danishes and cakes" names both. */
function offListLine(plain: string): string | undefined {
  const named = OFF_LIST.filter((o) => o.word.test(plain)), what = named.map((o) => o.what);
  if (!named.length) return undefined;
  const all = what.length > 1 ? `${what.slice(0, -1).join(", ")} and ${what.at(-1)}` : what[0]!;
  return `We ${what.includes("sandwiches") ? "make" : "bake"} ${all} too, but ${named.length === 1 && named[0]!.one ? "it isn’t" : "they aren’t"} in our online list.`;
}

/* ---------- The search ---------- */

const foldWell = (typed: string) => fold(typed).replace(/\bfr[ae]n?ch\b/g, "french").replace(/\bhok+aid+o\b/g, "hokkaido");

interface Picked {
  breads: Bread[];
  /** Every word describes them. */
  all: boolean;
  /** Not everything asked for, but worth showing beside the matches. */
  also?: Bread[];
}
const none: Picked = { breads: [], all: false };

/** What one part of a search says: its sizes, its words as the list spells them, and what it doesn't want. */
function read(typed: string) {
  const { size, rest } = takeSizes(takeAmounts(typed.replace(/\$ ?\d+(?:\.\d+)?/g, " dollars ")).replace(/\b(?:1|one) (?=pack|bag)/gi, "").replace(/(\d ?(?:oz|ounces?)) (?:bags?|packs?)\b/gi, "$1"));
  const raw = fold(rest).split(" ").filter(Boolean);
  const drop = fillers(raw);
  const words = oneWord(raw.filter((_, i) => !drop[i]).join(" ")).split(" ").filter(Boolean).map(single);
  // Put together again, so "bred crums" is bread crumbs.
  const spelled = oneWord(meantTogether(words.map((w, i) => meant(w, i === words.length - 1))).join(" ")).split(" ").filter(Boolean).map(single);
  // "All the rolls" is rolls.
  const tokens = spelled.some((w) => w !== "bread" && naming(w)) ? spelled.filter((w) => w !== "all" && w !== "every") : spelled;
  const sized = size.oz !== undefined || size.inches !== undefined || size.count !== undefined || size.slices !== undefined || size.sold !== undefined;
  return { size, sized, tokens, known: tokens.filter((w) => VOCABULARY.includes(w)) };
}
type Read = ReturnType<typeof read>;

/** Breads for one thing typed: "hot dog buns for 300 people" is hot dog buns, with words left over. */
function pick(typed: string, { size, sized, tokens, known }: Read): Picked {
  const plain = foldWell(typed);
  if (!plain) return none;
  // "Pan de sal 200" is how many. "Texas toast 28" may be the size.
  const bare = size.bare !== undefined && size.bare > 36 ? undefined : size.bare;

  // "Croutons for Caesar salad" names the bread, and what it goes with.
  const goesWith = /^(.+) (?:for|with|in|on) (?:(?:a|an|the|our|my|your|some) )?(.+)$/i.exec(typed);
  if (goesWith && DISHES.some(([word]) => word.test(foldWell(goesWith[2]!)))) {
    const itself = pick(goesWith[1]!, read(goesWith[1]!)), { known } = read(goesWith[1]!);
    if (itself.all && itself.breads.length && known.some((w) => NAMES.has(w)) && itself.breads.every((b) => DISHES.some(([word, breads]) => word.test(foldWell(goesWith[2]!)) && breads.includes(b)))) return itself;
    // "Soft rolls to go with soup" is rolls.
    if (itself.breads.length && known.some((w) => NAMES.has(w) || /^(?:bun|roll|muffin|pie)$/.test(w)) && !itself.breads.some((b) => DISHES.some(([word, breads]) => word.test(foldWell(goesWith[2]!)) && breads.includes(b)))) return { ...itself, all: false };
  }
  const dish = DISHES.find(([word]) => word.test(plain));
  const plainCheese = /\bcheese (?:rolls?|buns?|breads?)\b/.test(plain) && !/\bcream\b/.test(plain);
  const lunch = /^sandwich(?:es)?$/.test(plain);
  // On its own, milk is something else they need. "Milk bread" is a bread.
  if (tokens.length && tokens.every((w) => w === "milk")) return none;

  if (!dish && !plainCheese && !lunch) {
    let found = tokens.length ? matching(tokens) : sized ? [...BREADS] : [];
    if (tokens.every((w) => w === "bread" || w === "all") && tokens.length) found = [...BREADS.filter((b) => b.group === "loaves"), ...named("Pita Bread")];
    // "Regular" is part of some names. For the rest it's only the ordinary one.
    if (!found.length && tokens.includes("regular")) found = matching(tokens.filter((w) => w !== "regular"));
    const fit = found.filter((b) => fits(b, size, tokens.includes("raisin")));
    if (fit.length) {
      const wheat = tokens.find((w) => w === "wholewheat" || w === "wholegrain");
      const also = wheat ? matching(tokens.map((w) => (w === wheat ? "wheat" : w))).filter((b) => !fit.includes(b) && b.group === "loaves" && (!/raisin/i.test(b.name) || tokens.includes("raisin"))) : [];
      return { breads: sizeFirst(fit, bare), all: bare === undefined && !typed.includes("%"), also: wheat === "wholegrain" ? [...named("Roman Meal"), ...also] : tokens.includes("milk") ? shokupan : also };
    }
    if (found.length && tokens.length) return { breads: size.oz === undefined ? found : nearestWeight(found, size.oz), all: false };
    if (sized && !tokens.length) return { breads: nearestSize(size), all: false };
    if (!tokens.length && bare !== undefined) return { breads: BREADS.filter((b) => [listedOz(b), listedInches(b), listedCount(b)].includes(bare)), all: false };
  }

  const byName = known.some((w) => NAMES.has(w));
  const like = NEAREST.find(([word]) => word.test(tokens.includes("hotdog") ? "" : plain));
  if (dish) return { breads: dish[1], all: false };
  if (like) return { breads: like[1], all: false };
  if (lunch) return { breads: pullmans, all: false };
  // "Hamburger buns" says which bread. "Challah bread" only says it's a bread, and not one of these.
  const kindAlone = tokens.some((w, i) => KINDS.has(w) && (i === 0 || VOCABULARY.includes(tokens[i - 1]!) || DESCRIBING.has(tokens[i - 1]!) || EVERYDAY.has(tokens[i - 1]!)));
  if (!byName && !kindAlone) return none;
  const wide = known.map((w) => (w === "wholewheat" || w === "wholegrain" ? "wheat" : w));
  const exact = [...new Set([...matching(known), ...matching(wide)])];
  if (!exact.length) return { breads: nearest(tokens), all: false };
  const fit = exact.filter((b) => fits(b, size, false));
  return { breads: sizeFirst(fit.length ? fit : exact, bare), all: false };
}

/** Breads listed with that size come first: "texas toast 28". */
function sizeFirst(breads: Bread[], n?: number): Bread[] {
  const has = (b: Bread) => n !== undefined && [listedOz(b), listedInches(b)].includes(n);
  return [...breads.filter(has), ...breads.filter((b) => !has(b))];
}

/** Only a size was typed, and none is listed: the nearest of its own kind. */
function nearestSize(size: Size): Bread[] {
  const [listed, wanted] = size.oz !== undefined ? [listedOz, size.oz] : size.inches !== undefined ? [listedInches, size.inches] : [listedCount, size.count ?? 0];
  const off = (b: Bread) => Math.abs((listed(b) ?? Infinity) - wanted);
  const least = Math.min(...BREADS.map(off));
  return least === Infinity ? [] : BREADS.filter((b) => off(b) === least).slice(0, 6);
}

/** Breads that share the most words with what was typed, like "jumbo hot dog buns". */
function nearest(tokens: string[]): Bread[] {
  // A kind says more than a shape: sourdough buns are nearer the sourdough loaf than plain buns.
  const weight = (w: string) => (/^(?:sourdough|taro|raisin)$/.test(w) ? 5 : w === "uncut" ? 2.5 : NAMES.has(w) ? 3 : KINDS.has(w) || (DESCRIBING.has(w) && w !== "wheat") ? 1 : 2);
  const scored = BREADS.map((b) => {
    const { all } = wordsOf.get(b)!;
    const shared = tokens.filter((w) => all.has(w) || (w.startsWith("whole") && all.has("wheat")));
    return { b, score: shared.some((w) => NAMES.has(w) || KINDS.has(w)) ? shared.reduce((n, w) => n + weight(w), 0) : 0 };
  });
  const best = Math.max(...scored.map((s) => s.score));
  if (best === 0) return [];
  const alike = scored.filter((s) => s.score === best).map((s) => s.b);
  // "Bread with seeds": the ones named with seeds come first.
  const seeded = tokens.includes("seed") && tokens.every((w) => w === "seed" || KINDS.has(w)) ? BREADS.filter((b) => nameOf(b).includes("seed")) : [];
  const found = [...seeded, ...alike.filter((b) => !seeded.includes(b))].slice(0, 6);
  const white = found.filter((b) => !/wheat/i.test(b.name));
  return tokens.some((w) => w === "white" || w === "plain") && white.length ? white : found;
}

const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
/** "Jan 15", "the 5th", "12/31". But 1/2 is a half, and "4-5 inch" is a size. */
const DATE = new RegExp(
  `\\b${MONTH} ?\\d{1,2}(?:st|nd|rd|th)?\\b(?:,? \\d{4}\\b)?|\\b\\d{1,2}(?:st|nd|rd|th)?(?: of)? ${MONTH}(?![a-z])(?:,? \\d{4}\\b)?|\\b\\d{1,2}(?:st|nd|rd|th)\\b|\\b\\d{4}-\\d{2}-\\d{2}\\b|(?<![\\d/.-])(?!1/2\\b|[13]/4\\b)\\d{1,2}([/-])\\d{1,2}(?:\\1\\d{2,4})?(?![\\d/.-]| ?-?(?:oz|ounce|lb|pound|g|kg|inch|in|cm|ct|count|pc|piece|pack|pk|slice|dozen|dz)\\w*\\b)`,
  "gi",
);

/** A time isn't a size either. */
const TIME = /\b\d{1,2}(?::\d{2})? ?[ap]\.?m\b\.?|\b\d{1,2}:\d{2}\b/gi;

const PART_OF_DAY = "(?: (?:mornings?|afternoons?|evenings?|nights?|noon))?";
const DAY = `(?:mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?(?! ?dried| ?grain))s?\\b${PART_OF_DAY}|(?:today|tonight|tomorrow|weekends?|weekdays?|daily|weekly|monthly|asap|thanksgiving|christmas(?: eve)?|new year[’']?s?(?: (?:eve|day))?)\\b${PART_OF_DAY}`;
const REPEAT = "(?:a (?=(?:day|week|month)\\b(?! old))|(?:every|each|per|this|next|(?:once|twice|\\d+ ?x|\\d+ times|\\w+ times) (?:a|per)) (?:other )?)(?:day|week|weekend|month|morning|afternoon|evening)s?\\b|in the (?:morning|afternoon|evening)\\b";
const WHEN = `(?:\\b(?:by|on|for|before|until|till|from|starting|at|around|every|each|this|next|coming|the|to|through) +)*(?:${DATE.source}|${TIME.source}|\\b(?:${DAY}|${REPEAT}))`;
/** When they need it: "every Friday", "by Dec 28, 4pm", "Tuesday and Thursday mornings". It says nothing about which bread. */
const WHENS = new RegExp(`${WHEN}(?:\\s*(?:,|-|&|\\band\\b|\\bor\\b)?\\s*${WHEN.replace("\\1", "\\2")})*`, "gi");

const NOT_WHEN = new RegExp(`\\b(?:not|never|no|except) +(?!(?:today|tonight|tomorrow|this|next|again|now)\\b)(?:(?:${WHENS.source}))(?: but\\b)?`, "gi");

const HOW_MANY = "(?:\\d+(?:\\.\\d+)?(?: ?(?:-|to|or) ?\\d+)?|\\d+ \\d/\\d|\\d/\\d|½|\\d+½|a couple(?: of)?|a few|few|several|some|half an?|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty)";
const ORDERED = "cases?|cs|ctns?|cartons?|boxe?s?|bx|bags|dozens?|dz|doz|pcs?|pieces?|packs|pks|packets?|trays?|racks?|crates?|pallets?|units?|sleeves?|orders?";
/** How many they want: "3 cases of", "200 pcs", "x 40". "6-pack" and "10 pcs per pack" are sizes, and stay. */
const AMOUNTS = [
  new RegExp(`(?<![\\w.,/-])(?<!\\b(?:to|in|per|by) )(?:${HOW_MANY} ?(?:${ORDERED})|(?:an?|one|1) (?:bag|pack|pk))\\b\\.?(?! of \\d+\\b(?! ?-?(?:inch|["”]|oz|ounce))| ?(?:/|per\\b|to an?\\b|in an?\\b|(?:pack|bag|ct|count)\\b))(?: of\\b)?`, "gi"),
  new RegExp(`(?<![\\w-])(?:${ORDERED}|bag|pack) of(?= +[a-z])`, "gi"),
  /(?<![\w.])\d+ each\b/gi,
  /(?<![\w"”])[x×] ?\d+\b(?! ?-?(?:oz|ounce|lb|pound|g|kg|in|inch|ct|pack|pk|["”])\b)|(?<![\w.])\d+ ?[x×](?= )|\bqty:? ?\d+\b/gi,
  // "Two pullmans". "Five inch" and "six pack" are sizes.
  /(?<![\w-])(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|(?<=^ *|[,;\n&] *|\b(?:and|need|get|want|order|plus) )one)(?= +(?!(?:oz|ounces?|inch(?:es)?|packs?|pks?|ct|count|or|to|and|of|each|per|half|more|ones?|kinds?|types?|sizes?|thing|hundred)\b)(?:[a-z]{3}|\d+ ?-?(?:oz|ounce|inch)))/gi,
];
const takeAmounts = (text: string) => AMOUNTS.reduce((t, amount) => t.replace(amount, " "), text);

/** The comma in "Wheat Bread, Regular" is part of the name. */
const withoutNameCommas = (typed: string) =>
  BREADS.reduce((t, b) => {
    if (!b.name.includes(",") || !fold(t).includes(fold(b.name))) return t;
    const printed = new RegExp("(?<!(?:small|large|regular|half|uncut) )" + b.name.replace(", ", "\\s*,\\s*").replace(/[ -]/g, "[ -]"), "gi");
    // "No wheat bread, regular pullman only" is two breads.
    return t.replace(printed, (all: string, at: number, text: string) => (new RegExp(`\\b(?:${NO})\\b[^,;.!?\\n]*$`, "i").test(text.slice(0, at)) && (/^ only\b/i.test(text.slice(at + all.length)) || read(/^[^,;.!?\n]*/.exec(text.slice(at + all.length))![0]).known.some(naming)) ? all : b.name.replace(",", "")));
  }, typed);

const bySentence = (typed: string) => typed.replace(/(?<=[\p{L}\p{N})]{2})(?<!\b(?:oz|lbs?|pcs?|pks?|ct|cs|in|doz|dz|no|st|rd))[.!?]+\s+(?=\p{L}|\d)/giu, "\n");
/** "Wheat, hamburger buns" is two breads. */
const KIND_FIRST = /(?<=^|[,;\n&+]|\band)(\s*(?:\d+ (?:loaves )?)?(?:sliced )?(?:whole ?wheat|wheat|white)(?: sliced)?)\s*(,|&|\band\b)\s*([^,;\n]+)/gi;
/** "Pan de sal, croutons and pita" is three things. */
function inParts(typed: string): string[] {
  // "Burger buns, the 5 inch ones" is one bread. A new sentence is a new part.
  return splitOrder(bySentence(typed).replace(KIND_FIRST, (all: string, kind: string, join: string, next: string) =>
      (join === "," || !/^(?:wheat|white|whole|regular|plain|normal)\b/i.test(next)) && (typedWords(next).some(naming) || /^(?:sliced (?:whole ?)?(?:wheat|white)|(?:whole ?)?wheat|white)\W*$/i.test(next)) ? `${kind}\n${next}` : all).replace(/,\s*(?:the +)?(\d+[ -]?(?:oz|ounce|inch|pack|ct|["”])) ones?\b/gi, " $1"), { names: PRINTED_NAMES })
    // The kit reads "10 rolls" as an amount. Here it's a bread.
    .flatMap((p) => p.split(/\s+(?:or|vs\.?|versus|than)\s+|,\s*(?=\d+ rolls?\b)/iu))
    // "10 raisin rolls 10 taro" is two.
    .flatMap((p) => (/^\W*\d/.test(p) ? p.split(/(?<=\p{L}{3}) +(?=\d+ +(?!(?:oz|ounces?|inch(?:es)?|packs?|pks?|ct|count|pcs?|pieces?|slices?|lbs?|bags?|cases?|dozen|each|or|to|people|guests|days?|hours?|loa\w+)\b)(\p{L}{3,}))/u).filter((t) => t && /\s|\d/.test(t)) : [p]))
    // "Pan de leche, large and small" is two packs. The kit keeps the pair whole.
    .flatMap((p) => p.split(/(?<=\p{L}\s+(?:large|big|small|whole|sliced))\s+(?:and|&)\s+(?=(?:large|big|small|whole|sliced)\W*$)/iu))
    // "Pullman 24 oz and 28 oz" is two loaves.
    .flatMap((p) => {
      const [, ...more] = p.match(/\d+(?:\.\d+)? ?(?:oz|ounces?|inch(?:es)?)\b/gi) ?? [];
      return more.length && /,\s*\d/.test(p) ? [more.reduce((t, size) => t.replace(new RegExp(`,\\s*${size}`), ""), p), ...more] : [p];
    })
    .filter((p) => fold(p));
}

const wheat = (b: Bread) => /wheat/i.test(b.name);
/** The white ones that also come in wheat. */
const WHITE = new Set([...pullmans, ...texas, ...smallBuns, ...named("King Hamburger Buns", "Hot Dog Buns", "English Muffin, Regular", "Japanese Dinner Roll", "Japanese Pullman", "Japanese Pullman, Half Loaf", "Japanese Pullman, Uncut")]);

/* ---------- What they don't want ---------- */

/** "No" words that leave no bread out: "why don't you have", "don't forget", "no substitutions". */
const HARMLESS: [RegExp, string][] = [
  [/\bif (?:(?:theres|there is|you have|you got|its|theyre) )?(?:no|not in|out of) stock\b[^,;.!?\n]*/g, " "],
  [/\bno (?:particular |real |strong )?preferences?\b[^,;.!?\n]*/g, " "],
  [/\b(?:we |i )?had (?:it|them) (?=(?:at|in|from|before|last)\b)|\bone more stop\b|\bbefore (?:we|i|they) (?:fly|leave|head|ship|go|move)(?: (?:out|off|home))?\b|\b(?:switch|change|move|swap) (?:us|me) (?:over )?to\b/g, " "],
  [/\b(?:we|i) (?:dont|do not) have (?:any |any more |no )?(?=[a-z ]{2,30} left\b)/g, " need "],
  [/(?<=\bneed [^,;.!?\n]{2,30}) left(?=\s*(?:[,;.!?\n]|$))/g, " "],
  [/\b(?:dont|do not|no) need (?:for |to )?(?:an? |any |my |the |it |them )?(?:quotes?|deliver(?:y|ed)|to be delivered|call(?:ed)?(?: (?:me|us))?(?: back)?|invoices?|receipts?|repl(?:y|ies)|respon\w+|samples?|gate pass)\b/g, " "],
  [/\bno need to (?:individually |pre |even )*(?:wrap|bag|slice|cut|deliver|box|label|toast|heat|call|reply|respond|email|text)(?: (?:back|it|them|me|us))*\b/g, " "],
  [/\bnot (?:looking for|asking for) (?:an? |any )?(?:quote|price|discount|deal|sample|delivery|job|handout)s?\b/g, " "],
  [/\b(?:but )?not (?:\d+ ?%? |totally |completely |really |quite )+sure\b/g, " not sure "],
  [/\b(?:but |and |or )?if (?:youre|you are|its|it is|theyre|they are|thats) (?:all )?(?:sold )?out(?: of (?:it|stock|that|them|those))?\b/g, " , "],
  [/\bif (?:you|u|yall) (?:dont|do not) (?:have|carry|make|sell) (?!(?:no|any other|another)\b)/g, " "],
  [/\bwont (?:need|want) (?:it|them|these|any|this|that|delivery)(?: (?:until|till|til|before|by|for))?(?=\s*(?:[:,;.!?\n]|$))/g, " "],
  [/\bneed enough\b/g, " need "],
  [/\b(?:we|i)(?:ve)? (?:have )?never (?:ordered|tried|had|bought|used|gotten|got|carried|served|sold) (?=[^,;.!?\n]{2,40}\b(?:before|yet)\b)/g, " "],
  [/\bnot the (?:cheap(?:est)?|expensive|fancy|day old|stale)(?: (?:ones?|stuff|kinds?|brands?|types?)|(?= *(?:[,;.!?()\n]|$)))\b|\bnot (?:too|overly|so|that) (?:expensive|pricey|costly|fatty|salty|dry|hard|dense|heavy|oily|crumbly)\b/g, " "],
  [/\b(?:dont|do not) worry(?: about (?:it|that))?(?: if[^,;.!?\n]*)?/g, " "],
  [/\b(?:please )?(?:advise|let (?:me|us) know|tell (?:me|us)|call(?: (?:me|us))?|text(?: (?:me|us))?|email(?: (?:me|us))?) if (?:anything|something|any(?: of (?:it|these|this|them|those))?|it|they|its|theyre|one|some|those|these)\b[^,;.!?\n]*/g, " , "],
  [/\b(?:i |we )?havent (?:seen|found|had|tried) (?:it|them|any|one|those|these)\b[^,;.!?\n]*/g, " "],
  [/\bbut (?:theyre|they are|its|it is|it was|they were) (?:all |always )?(?:out|closed|sold out)\b/g, " "],
  [/\b(?:please )?(?:dont|do not) (?:sub|substitute|swap)(?: (?:it|them|that|anything|for me))?(?=\s*(?:[,;.!?\n]|$))/g, " "],
  [/\b(?:dont|do not|never|cant|can not) (?:deliver|ship|bring|drop|come)(?: (?:it|them|this))?(?: off)?(?: (?:until|till|til|before|after|on|at))?(?=\s*(?:[,;.!?\n)]|$))/g, " "],
  [/\bnot (?:after|before|past)\s*(?:noon|lunch|dinner|work|school|closing|hours|midnight|\d+(?::\d\d)? ?(?:am|pm)?)?(?=\s*(?:please)?\s*(?:[,;.!?\n]|$))/g, " "],
  [/\b(?:my|our|the) (?:\w+ )?(?:cook|chef|baker|manager|helper|assistant|boss|staff)s? (?:just )?(?:quit|left|walked out|is sick|called in sick|called out|is out(?: (?:sick|today))?|is away|is off)\b/g, " "],
  [/\b(?:our|my|the) (?:\w+ ){0,2}(?:guy|supplier|vendor|distributor|bakery|baker|store|driver)s? (?:just |still )?(?:cant|cannot|can not|couldnt|didnt|doesnt|never|wont|isnt|hasnt) (?:keep up|deliver(?:ed|ing)?|show(?:ed|n)?(?: up)?|come|came|make it|answer(?:ed|ing)?|call(?:ed|ing)?(?: back)?|respond(?:ed|ing)?|supply|open)(?: (?:today|this week|anymore|us|back|yet))*\b/g, " "],
  [/\b(?:looking to |want(?:ing)? to |we are |were )?(?:switch|chang)(?:e|ing)? (?:suppliers?|vendors?|bakery|bakeries|distributors?)(?: (?:for|on))?\b/g, " "],
  [/\b(?:have|got|has) no (?:more )?([a-z ]{2,25}?)(?: (?:at home|here|left|in stock|right now|on hand))+,? (?=(?:so |and )?(?:i |we )?(?:need|send|want|get)\b[^,;.!?\n]* more\b)/g, " $1 , "],
  [/\b(?:dont|do not) (?:really )?(?:care|mind) (?:which|what|about the|if|how)(?: [a-z]+){0,3}(?=\s*(?:[,;.!?\n]|$))|\b(?:(?:it|that) )?(?:doesnt|does not|dont) (?:really )?matter(?: (?:which|what|if|how)[^,;.!?\n]*)?/g, " "],
  [/\bno (?:gate pass|id|badge|escort|signature|invoice|receipt|bags?|box|appointment) (?:is )?(?:needed|required|necessary)\b/g, " "],
  [/\bthat (?:wont|doesnt|dont|will not|does not) (?:melt|fall apart|crumble|break(?: apart)?|tear|rip|get soggy|go stale|dry out|mold)\b/g, " "],
  [/\b(?:comes?|coming|sells?|sold) out(?=\s*(?:[,;.!?\n]|$|of the oven\b))/g, " "],
  [/\btrash (?=(?:bags?|cans?|liners?)\b)/g, " "],
  [/\bwhy\b[^,;.?!\n]*?\b(?:dont|doesnt|isnt|arent|not|no|cant)\b/g, " why "],
  [/\b(?:do|did|does|can|could|would|will|are|is) (you|u|we|i|they|it) not\b/g, " do $1 "],
  [/\b(?:dont|cant|wont|arent|isnt|didnt) (you|u|we|there|this|that|it|they)\b/g, " do $1 "],
  [/\b(?:dont|do not|didnt|cant|can not|cannot|couldnt) (?:forget|know|see|find|remember|mind|wait|decide|have to(?! (?:add|send|bring|include|put|give|pack|make|bake|deliver)\b))\b(?: (?:if|about|any|the)\b)?/g, " "],
  [/\bnot sure (?:about|if|which|what|how)(?: (?:the|my|our|many|much))?(?: sizes?)?\b/g, " "],
  [/\bno(?:t)? (?:rush|hurry|problem|worries|later than|sure|yet|idea|substitut\w+|subs|exceptions)\b/g, " "],
  [/\bnot (?:quite )?(?:an? |the |my |our )?(?:(?:real |firm |final |actual |official |big |huge )?order|rush|emergency|big deal)\b(?: yet)?(?! (?:of|for|with)\b)|\bnot (?:ordering|buying|ready to (?:order|buy)|placing an order)\b(?: (?:just )?(?:yet|now|today|right now|anything)\b|(?=\s*(?:[,;.!?()\n:]|$)))/g, " "],
  [/\b(?:its |thats |this is |nothing )?(?:not|nothing) (?:that |so |super |too |really |terribly |all that )?(?:urgent|(?:an? )?(?:emergency|rush|hurry)|in (?:a|any|no) (?:rush|hurry)|pressing|time sensitive|picky|fussy|particular|asap)\b/g, " "],
  [/\bwhat else (?:do you have|do you make|have you got|you got|you have|is there|can i get)(?= (?:besides|other than|apart from|aside from|except|but|that)\b)/g, " anything "],
  // "We're out of sourdough, what else is sliced?"
  [/\b(?:(?:were|we are|im|i am|we|i|you are|youre|if youre) )?(?:all |sold |run |running |ran )*out of ([^,;.!?()\n:]+?)\s*[,;.!?-]*\s*(?:so |and |but )?(?:what|anything|something|whatever) else\b(?: (?:is|are|do you have|have you got|you got|you have)(?: (?:thats|that is|that are))?)?/g, " no $1 ; bread "],
  // "Don't cancel the brioche" keeps it, and "nothing but brioche" is only brioche.
  [/\b(?:dont|do not|never)(?: (?:want|need) to)? (?:cancel|remove|drop|skip|omit|exclude|86|leave out|take off)\b|\b(?:nothing|none) (?:but|except|other than)\b/g, " "],
  [/\bnot only\b|\b(?:if|or|whether or) not\b/g, " "],
  [/\b(?:we|i|they) leave (?:on |at |for |by )?(?=\s*(?:[,;.!?]|$))|\benough (?=for (?:\d|a |my |our |the |about ))|\b(?:thick|thin|big|small|soft|sturdy|wide|long|sweet|fresh) enough\b/g, " "],
  // "Our supplier stopped carrying Texas toast": now they need it.
  [/\b(?:our|my|the|old|last|current|usual) (?:\w+ )?(?:supplier|vendor|distributor|bakery|baker|guy|store|wholesaler)s? (?:just |has |have |recently )*(?:stopped|quit|discontinued|cant get|doesnt|dont|no longer)(?: (?:carry|sell|mak|bak|stock|deliver|do|hav|offer|get)(?:ing|es|s|e)?)?\b/g, " need "],
  // "Can I drop by at 3" is a visit.
  [/\b(?:drop|stop|swing|pass|come) by\b/g, " come "],
  [/\b(?:we|i) (?:just |already |have )?(?:ran|run) out\b(?! of)/g, " "],
  [/\b(?:were|we are|i am|im|we|i|be|run|running|ran|sold|all) out of\b|\b(?:ran|run|running) (?:low|short) (?:on|of)\b/g, " "],
];

const VERB =
  "(?:(?:show|list|send|give|bring|add|want|need|deliver|pack|put|substitute|sub|take|get|order|like|serve|eat|have|stock|sell|carry|buy|make|bake|do|ship|offer|accept|use|include|care for|deal with|go for)(?:ing|s|ed)?|(?:giving|taking|having|making|baking|serving|using|including|getting|putting))";
/** What can stand between the "no" and the bread. */
const SMALL = "(?:us|me|any|more|of|the|a|an|your|our|my|those|these|that|this|it|on|with|to|please|be|extra|another|ever|again|usual|current|normal|old|weekly|daily|ko|ako|namin|kami|po|ng|nung|ang|mga|na|sa|yo)";
const NO = [
  `(?:do not|dont|does not|doesnt|can ?not|cant|could not|couldnt|will not|wont|would not|wouldnt|should not|shouldnt|rather not|nobody|no ?one|never|not|no|no longer|no need to|stop|quit)(?: ${SMALL})*(?: ${VERB})+`,
  "no (?:thanks?|thank you) (?:on|to|for)|(?:do not|dont) bother (?:with|sending|bringing)|(?:wont|will not|dont|refuse to) (?:even )?touch|no need for|no use for|not interested in|not (?:a )?fans? of|nothing (?:with|containing|that has|made with)|get rid of|(?:sick|tired) of",
  "no|not|isnt|arent|aint|nope|nothing|none|neither|nor|never|without|minus|sans|zero|0(?= [a-z]| \\d+ ?(?:oz|inch))|except(?:ing|ion)?(?: for)?|exclud(?:e|ing|es)|omit(?:s|ting)?|avoid(?:s|ing)?|skip(?:ping)?|hold(?= the| off)(?: off)?(?: on)?|lose(?= the)|spare(?= the)|ditch|stop(?= the)|nix|scrap|scratch(?= the| that| those| all)|drop(?! ?off)|cancel(?:l?ing)?|remov(?:e|ing)|delete|discontinue|86|eighty ?six|already (?:have|got)|(?:have|got) (?:enough|plenty)(?: of)?|strike|withhold|forget(?: about)?|void|eliminate|erase|ban|bar|block|reject|refuse|decline|forgo|forego|boycott|pause|suspend|deduct|subtract|yank|pull(?= the)|kill(?= the)|(?:steer|stay|keep) (?:clear|away) (?:of|from)|(?:swear|lay) off(?: of)?|negative on|(?:had|have had|had about) (?:it|enough)(?: with| of)|do without|live without|save for|hard pass on|pass on|(?:leave|take|cut|pull|cross) (?:off|out)|take away|hold back|cutting(?= the)|other than|apart from|aside from|besides|barring|instead of|rather than|in place of|hates?|dislikes?|huwag|ayaw|ayoko|walang|wala|bawal|munga|t[aå]ya|ti ya ?hu",
].join("|");
const SMALL_WORD = new RegExp(`^${SMALL}$`);
const NO_SESAME = new RegExp(`\\b(?:${NO})\\b[^,;.!?\\n]*\\bsesame\\b|\\bsesame(?: seeds?)? (?:off|out|free|less)\\b|\\bsesameless\\b`);
const NO_CREAM_CHEESE = new RegExp(`\\b(?:${NO})\\b(?: ${SMALL})*(?: [a-z]+(?: or| and)?)? cream cheese\\b`);
/** A new thought: what follows is no longer what they ruled out. */
const NEW_THOUGHT = `(?:only|just|but|instead|then|add|send|give|get|need|want|order|make|use|start|try|i|we|well|ill|${NO})`;
const ANY_NO = new RegExp(`\\b(?:${NO})\\b`);
const RULED_OUT = new RegExp(`(?:\\b(?:but|and|just|please|with|get)\\s+)?\\b(?:${NO})\\b(?:\\s+${SMALL}\\b)*(?:\\s+([^,;.!?()\\n:]+?))?(?=\\s+${NEW_THOUGHT}\\b|\\s*(?:[,;.!?()\\n:]|$))`, "g");

/** "No brioche, taro or pita": the "no" goes on through the commas, until an amount or a new thought. */
interface NoList {
  at: number;
  end: number;
  no: string;
  /** Everything the "no" covers, one thing at a time. */
  items: string[];
  /** What a bare comma leaves open: "no king, brioche" may ask for the brioche. It isn't shown, and it's named. */
  doubt: string[];
  /** Pieces between the commas that aren't a bread. */
  between: string[];
}
const NO_AT = new RegExp(`\\b(?:${NO})\\b(?:\\s+${SMALL}\\b)*`, "g");
/** "Leave out" words that are always followed by a list. */
const LEAVES_OUT = /^(?:except|exclud|omit|without|minus|sans|neither|(?:do not|dont|can ?not|cant|does not|doesnt|never) \w)/;
const AN_AMOUNT = /\b(?:an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|dozen|some|half a)\b|(?<![\d.])\d+(?:\.\d+)?(?![\d.]| ?-?(?:packs?|pks?|ct|count|oz|ounces?|inch|inches|["”])\b)|\b\d+ ?(?:packs|pks|bags|cases|boxes)\b(?! (?:or|nor)\b)/;
/** These end what came before them: "wheat but add pita". */
const TURNS = new RegExp(`\\b(?:but|then|add|send|give|get|need|want|order|make|use|start|try|i|we|well|ill|id|can|could|do|you|looking|for|to|(?<!\\b(?:or|nor|and) )with(?! (?:the |sesame )*seeds?)|on|from|this|because|since|so)\\b`);
/** And these say the whole piece is something else: "pita instead", "brioche only". */
const ITS_OWN = new RegExp(`\\b(?:only|just|instead|please|yes|ok|okay|also|fine|${NO})\\b`);
const piece = (text: string) => text.replace(/^\s*(?:(?:or|nor|and)\b|&|\+)?\s*|\s+$/g, "");
/** "No 16, 24 or 28 oz": the unit belongs to every number before it. */
const eachWithUnit = (text: string) =>
  text.replace(/(?<![\d.\w])\d+(?:\s*(?:,|&|\/|\bor\b|\bnor\b|\band\b)+\s*(?:(?:or|nor|and)\s+)?\d+)+(?=[ -]?(oz|ounces?|inch(?:es)?|packs?|pks?|ct|count|["”])(?![a-z]))/g, (all: string, unit: string, at: number, whole: string) => (new RegExp(`\\b(?:${NO})\\b[^;.!?()\\n]*$`).test(whole.slice(0, at)) ? all.replace(/\d+(?=\s*(?:,|&|\/|or|nor|and))/g, (n) => `${n} ${unit}`) : all));

/** "Not the 24 oz pullman, the 28 oz" and "instead of texas toast, pullman": the second is what they want. */
function contrasts(items: string[], next: string, no: string): boolean {
  if (/^(?:instead of|rather than|in place of)/.test(no)) return true;
  const wants = inWords(next), not = inWords(items.join(" "));
  if (!whichOnly(wants) || /\b(?:or|nor|and)\b|&/.test(next)) return false;
  // "No 24 oz, 28 oz" may be two sizes they don't want.
  if (!not.name.length && !/\b(?:the|ones?)\b/.test(next) && wants.which.every((w) => /^\d/.test(w.word)) && not.which.some((w) => w.about === wants.which[0]!.about)) return false;
  return wants.which.some((w) => ["oz", "inch", "regular"].includes(w.about) || not.which.some((n) => n.about === w.about && n.word !== w.word));
}
function noLists(text: string): NoList[] {
  const lists: NoList[] = [];
  for (const m of text.matchAll(NO_AT)) {
    const at = m.index, from = at + m[0].length;
    if (at < (lists.at(-1)?.end ?? 0)) continue;
    const run = /^[^;.!?()\n:]*/.exec(text.slice(from))![0];
    const pieces = run.split(/(,|(?<!\b[a-z]|\d)\s*\/\s*(?!\d))/);
    const list: NoList = { at, end: from, no: m[0], items: [], doubt: [], between: [] };
    let end = from, bare = 0, joined = LEAVES_OUT.test(m[0]);
    for (let i = 0; i < pieces.length; i += 2) {
      const typed = pieces[i]!, slash = i > 0 && pieces[i - 1]!.includes("/");
      let said = typed, last = false;
      if (i > 0) {
        // "No seeds, 4 packs, or brioche": a pack with no bread beside it, and an "or" by it, is one more thing on the list.
        const aPack = /^\d+ ?(?:packs|pks)\s*(?:$|n?or\b)/.test(piece(typed)) && pieces.slice(i).some((t) => /(?:^|\s)n?or\s/.test(t));
        if (ITS_OWN.test(piece(typed)) || (AN_AMOUNT.test(piece(typed).replace(/ n?or \d+ ?(?:packs|pks)$/, "")) && !aPack && !/^\s*n?or\b/.test(typed))) break;
        if (i === 2 && pieces.length < 5 && !slash && contrasts(list.items, typed, m[0])) break;
        const turn = TURNS.exec(typed);
        if (turn) {
          said = typed.slice(0, turn.index);
          last = true;
          if (!/[a-z\d]/.test(piece(said))) break;
        }
      } else {
        // The first piece ends where another thought starts: "no brioche just pita", "no pita and 10 croutons".
        const cut = [new RegExp(`\\s${NEW_THOUGHT}\\b`).exec(typed)?.index, /\s(?:and|&|\+)\s+(?=\d|(?:an?|one|two|three|four|five|six|ten|some|also) )/.exec(typed)?.index].filter((n) => n !== undefined);
        if (cut.length) {
          said = typed.slice(0, Math.min(...cut));
          last = true;
        }
      }
      const things = said.split(/\s(?:or|nor|and)\s|&|(?<!\d)\/(?!\d)/).map(piece).filter(Boolean);
      const known = things.filter((t) => covered(t));
      if (i > 0 && !known.length) {
        if (last) break;
        list.between.push(said);
      } else {
        const or = slash || /(?:^|\s)(?:or|nor)\s/.test(said) || (/(?:^|\s)(?:and|&)\s/.test(said) && (i > 2 || things.length > 1));
        if (or) joined = true;
        list.items.push(...(i > 0 ? known : things));
        if (i > 0) bare += 1;
        if (i > 0) list.doubt.push(...known);
      }
      end += (i > 0 ? pieces[i - 1]!.length : 0) + said.length;
      list.end = end;
      if (last) break;
    }
    // "No 28 oz, 24 oz, 16 oz" can only be one list.
    if (joined || (list.items.length > 2 && list.items.every((t) => !covered(t)?.words.some(naming)))) list.doubt = [];
    // "No wheat, hot dog buns" and "excluding brioche, burger buns" say what to leave out, then what they want.
    if (bare === 1 && list.items.length === 2 && !/(?:^|[\s,])(?:or|nor|and)\s|&/.test(text.slice(from, list.end)) && !/[\p{L}\d]/u.test(text.slice(0, at).replace(/\b(?:any(?:thing)?|all|every(?:thing)?|hi|hello|please)\b/g, ""))) {
      const [no, want] = list.items.map((t) => covered(t)!);
      if (want?.words.some(naming) && no && (!no.words.some(naming) || (no.breads.length < want.breads.length && no.breads.every((b) => want.breads.includes(b))))) {
        list.items.pop();
        list.doubt = [];
        list.end = from + pieces[0]!.length;
      }
    }
    lists.push(list);
  }
  return lists;
}
/** Every list after a "no" as one: "no king, brioche or wheat" is "no king or brioche or wheat". */
const carryNo = (text: string, lists: NoList[]) =>
  [...lists].reverse().reduce((t, l) => {
    const said = t.slice(l.at + l.no.length, l.end);
    return !/[,/]/.test(said) || l.items.length < 2 ? t : `${t.slice(0, l.at)}${l.no} ${l.items.join(" or ")} , ${l.between.join(" , ")} ${t.slice(l.end)}`;
  }, text);

const UP_TO = "([^,;.!?()\\n:]+?)", ENDS = "(?=\\s*(?:[,;.!?()\\n:]|$))";
/** What the end of a sentence is about: "10 taro rolls but pita is out" is about the pita. */
const SUBJECT = "(?<![^,;.!?()\\n: ])(?!(?:but|so|because|since)\\b)((?:(?!\\b(?:but|so|because|since)\\b)[^,;.!?()\\n:])+?)";
/** "Pita, taro and brioche are out" may be about all three, so nobody reads it here. */
const aboutAll = (_: string, whatever: string, at: number, whole: string) => {
  // "Anything with cream cheese is out"
  const what = whatever.replace(/^(?:any|every)(?:thing)? with /, "");
  // "Pan de sal and pita didn't sell" is about both. "Need 10 pullman and pita is out" isn't, and nor may a longer list be.
  const both = /^((?:(?!\b(?:and|or|need|want|send|get|give|order|like|please|have|is|only|just)\b)[a-z -])+?) ?(?: and | or |&|\/) ?((?:(?!\b(?:and|or)\b)[a-z -])+)$/.exec(what.replace(/^the /, ""));
  if (both && !/\b(?:is|isnt|was|wasnt|doesnt|needs)\b/.test(_.slice(whatever.length)) && !/[^\s,;.!?]\s*,\s*$/.test(whole.slice(0, at))) return ` , no ${both[1]} ; no ${both[2]} ; `;
  return / (?:and|or) /.test(what) && /[^\s,]\s*,\s*$/.test(whole.slice(0, at)) ? " , not those , " : ` , no ${what} , `;
};
/** "Pies, no crust" leaves out the Pie Crust. "Pullman, no crust" is bread with the crusts cut off. */
const noCrust = (all: string, at: number, whole: string) => {
  const last = [...whole.slice(0, at).matchAll(/\b(pies?|pumpkin|custard|tarts?)\b|\b(?:pullman|toast|bread|loaf|loaves|sandwich\w*|wheat|white|sourdough|buns?|rolls?)\b/g)].at(-1);
  // "No crust, pumpkin pie" says what to leave out, then what they want.
  const after = whole.slice(at + all.length);
  return /\bpie\b/.test(all) || last?.[1] || (!last && /\bpies?\b/.test(whole)) ? (!last && /^\s*,(?!.*\b(?:n?or|and)\b)[^,;.!?\n]*\bpies?\b[^,;.!?\n]*(?:[;.!?\n]|$)/.test(after) ? " , no pie crust ; " : " , no pie crust ") : "crustless";
};
/** Other ways to put it, turned into "no X". */
const PUT_PLAINLY: [RegExp, string | typeof aboutAll | typeof noCrust][] = [
  [/\bany (breads?|buns?|rolls?|muffins?|loa(?:f|ves)|pies?|items?) but (?=(?:the )?(?:whole )?(?:wheat|white|sourdough|raisin|taro|brioche|japanese|pullman|texas|pita|focaccia|king|seeded|pumpkin|custard|spanish|butter|pan de|cinnamon|hot ?dog|hamburger)\b)/g, "all $1 except "],
  // "Anything but wheat bread" means wheat buns too.
  [/\b((?:any|every|all)(?:thing|one)?(?: (?:of )?(?:the |your )?(?:breads?|items?|products?|kinds?))? (?:but|except(?: for)?|besides|other than|apart from|aside from|minus|not|no|without|excluding|bar)(?: (?:the|your|any))? (?:whole ?)?\p{L}+) breads?(?=\s*(?:[,;.!?()\n:]|or\b|and\b|$))/gu, "$1"],
  [/\b(?:without|with no|w o)\b/g, "without"],
  [/\bno (?:need|use) for\b/g, "no"],
  // "Skip anything with seeds or wheat"
  [new RegExp(`\\b((?:${NO})\\b(?: ${SMALL})*) (?:anything|everything|things?|stuff|whatever) (?:with|w|(?:that )?(?:has|have)|containing)(?: (?:any|the))?\\b`, "g"), "$1"],
  // "Skip the ones with seeds" is "skip the seeds".
  [new RegExp(`\\b((?:${NO})\\b(?: ${SMALL})*) (?:ones?|kinds?|types?|buns?|breads?|rolls?)(?: (?:with|w|that (?:have|has|come with|got)|having|containing|which have)|(?= (?:covered|topped) )) (?:the |any |sesame )*(?:covered in |topped with )?(seeds?|raisins?|cinnamon|butter|cheese|cream cheese|(?:whole )?wheat|taro|pumpkin|custard|apple)\\b(?: (?:on|in) (?:it|them|top|the top))?`, "g"), "$1 $2"],
  // "Pullman, not sliced" rules out every sliced one.
  [/\b(?:not|never|no|dont|do not) (?:pre ?)?(?:sliced?|cut)(?: (?:it|them))?(?= *(?:[,;.!?()\n:]|$|please|for))|\bno slic(?:es|ing)\b/g, " uncut , no sliced , "],
  [/\b(?:dont|do not|never) (?:pre ?)?(?:slice|cut) /g, " , no sliced , uncut "],
  [/\b(?:dont|do not) (?:think|believe|guess) (?:that )?(?:i|we|you|they)?(?: will| ll)? ?(?=need|want|like|order|use)/g, "do not "],
  // "Last time we got wheat buns by mistake" says which ones they don't want.
  [new RegExp(`(?:\\blast (?:time|week|month|order) )?\\b(?:we|i|you|they) (?:\\w+ )?(?:got|received|sent|gave|delivered|brought|ordered)(?: (?:us|me))?(?: (?:the|some))? ${UP_TO} (?:by|in) (?:mistake|accident|error)\\b(?: last (?:time|week|month|order))?`, "g"), " , no $1 ; "],
  // "Leave the brioche, king and seeded buns out"
  [/\b(?:leave|keep|take)(?: (?:the|any|all|your))? ([^;.!?()\n:]*?,[^;.!?()\n:]*? (?:and|or|&) [^,;.!?()\n:]+?) (?:out|off)\b(?: of [^,;.!?()\n]+)?/g, " , no $1 ; "],
  [/\b(?:everything|anything|all)(?: else)? (?:on|from|in) (?:the|your) ([a-z ]+?) (?:list|menu|section|page)\b/g, "all $1"],
  [/\bany other ([a-z]+)(?: (?:is|are|would be|will be))? (?:ok|okay|fine|good|great)\b/g, " ; all $1 ; "],
  // "Non-sweet buns"
  [/\bnon[- ]?(?=(?:sweet|seed|wheat|slice|white)\w*\b)/g, "no "],
  // "Pullman yes, texas toast no"
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*${UP_TO}[ ,:-]+yes\\b[ ,;.-]*(?:and |but )?${UP_TO}[ ,:-]+no${ENDS}`, "g"), " , no $2 ; $1 , "],
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*${UP_TO}[ ,:-]+no\\b[ ,;.-]*(?:and |but )?${UP_TO}[ ,:-]+yes${ENDS}`, "g"), " , no $1 ; $2 , "],
  // "We stopped using texas toast. Need sandwich bread"
  [new RegExp(`\\b(?:we|i|they)(?:ve| have)? (?:just |recently |already )?(?:stopped|quit|discontinued)(?: (?:using|buying|ordering|serving|getting|selling|eating|carrying|making|doing|taking|with))? (?:the |our |your )?${UP_TO}(?: (?:last|this) (?:week|month|year)| (?:a while )?ago)?${ENDS}`, "g"), " , no $1 ; "],
  // "Anything but pumpkin for pie" is about the pies.
  [new RegExp(`\\b(?:any|every)(?:thing|one)? but ${UP_TO} for (?:an? |the |our |my )?(pies?|breads?|buns?|rolls?|loa(?:f|ves))${ENDS}`, "g"), " all $2 , no $1 ; "],
  [/\b(any|every)(?:thing)? but\b/g, "$1thing , no "],
  // "Pan de sal is the one I don't want", "pan de sal I don't need", "pan de sal isn't what I want"
  [new RegExp(`${SUBJECT} (?:(?:is|are|was|were) (?:the )?(?:ones?|kinds?|things?|what|type) )?(?:that )?(?:i|we) (?:really |just )?(?:dont|do not|didnt|did not|never|cant|wont) (?:want|need|like|use|order|eat|sell|buy|take)(?: (?:any ?more|this time|right now|today|at all))?${ENDS}`, "g"), aboutAll],
  [new RegExp(`${SUBJECT} (?:isnt|arent|is not|are not|wasnt|werent) (?:what|the (?:ones?|kinds?|things?|type)|something) (?:that )?(?:i|we)(?:m|re| am| are)? (?:want|need|like|use|order|asked for|ordered|wanted|looking for|after)${ENDS}`, "g"), aboutAll],
  // "The 28 oz was a flop": good or bad, nobody here can say.
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*(?:but |the |your )*(?:big |small |regular )?\\d+ ?-?(?:oz|ounces?|inch|packs?)(?: (?:ones?|loa(?:f|ves)|size))? (?:is|are|was|were) (?!(?:fine|ok|okay|good|great|perfect|best|better|right|what|the|for|enough|in|available|how|there|cheaper|nice|ideal|all|also)\\b)[^,;.!?()\\n]+`, "g"), " , not those , "],
  // "The wheat ones didn't sell", "small ones won't work", "wheat need not apply"
  [new RegExp(`${SUBJECT} (?:(?:didnt|did not|dont|do not|doesnt|does not|never|wont|will not) (?:sell|move|work|do|cut it)(?: (?:out|well|at all|here|for (?:us|me|this)))*|needs? not apply)${ENDS}`, "g"), aboutAll],
  // "Crumbs we have plenty of"
  [new RegExp(`${SUBJECT} (?:we|i) (?:have|got|already have) (?:plenty|enough|lots|tons|too many|too much)(?: of)?(?: already)?${ENDS}`, "g"), aboutAll],
  [new RegExp(`\\b(?:(?:im|i am|were|we are|weve|got|getting|so) )*(?:sick|tired|done|finished|through) (?:of|with) (?:the |your )?${UP_TO}${ENDS}(?!\\s*,[^;.!?()\\n]*\\b(?:and|or)\\b)`, "g"), " , no $1 ; "],
  [/\ball but\b/g, "all , no "],
  [/\b(?:no|not|without|minus|cut off|remove|hold|skip|take off) (?:the |any )?(?:pie )?crusts?\b|\bcrusts? (?:off|cut off|removed)\b|\bcrust free\b|\bcrustless\b/g, noCrust],
  [/\bun ?seeded\b|\bseedless\b|\bseeds? free\b/g, " , no seeds , "],
  [new RegExp(`\\b(?:replace|swap|trade|exchange|change|switch)(?: out)? (?!to\\b|from\\b)${UP_TO} (?:with|for|to|into|by) ${UP_TO}${ENDS}`, "g"), " , no $1 ; $2 "],
  [new RegExp(`\\b(?:switch|change|go|move)(?:ing)? from ${UP_TO} to ${UP_TO}${ENDS}`, "g"), " , no $1 ; $2 "],
  [new RegExp(`\\b(?:substitute|sub)(?: in)? ${UP_TO} with ${UP_TO}${ENDS}`, "g"), " , no $1 ; $2 "],
  [new RegExp(`\\b(?:substitute|sub|swap in)(?: in)? ${UP_TO} for ${UP_TO}${ENDS}`, "g"), " , $1 ; no $2 "],
  [new RegExp(`\\b(?:swap|switch|sub) ${UP_TO} out\\b`, "g"), " , no $1 , "],
  [/\bswap(?: out)? (?=(?:the|those|my|our) )/g, "no "],
  [new RegExp(`\\bprefer ${UP_TO} (?:to|over|than|not) ${UP_TO}${ENDS}`, "g"), " , $1 ; no $2 "],
  // "Brioche? No." "Brioche - 0, pita - 10."
  [/([^,;.!?()\n:]{1,80}?)\s*[?:-]+\s*(?:no|nope|none|zero|0)(?= *(?:[,;.!?()\n]|$))/g, " , no $1 , "],
  [/(?<!\bcan )\b(?:switch|change|go|move)(?:ing)? (?:us |me |it )?(?:over )?to\b/g, " ; "],
  [new RegExp(`\\b(?:keep|leave|take)(?: (?:the|any|all|your))? ${UP_TO} (?:out|off|behind|away)\\b(?: of [^,;.!?()\\n]+)?`, "g"), " , no $1 , "],
  [new RegExp(`${SUBJECT} (?:is |are |was |were )?(?:not (?:needed|wanted|required|necessary|ok|okay|allowed|for us|for me)|no good|(?:a )?no ?go|a no|(?:a )?deal ?breakers?|out of the question|off limits|off the (?:list|menu|table|order)|cancell?ed|removed|excluded|dropped|discontinued|86e?d|eighty ?sixed|unwanted)\\b`, "g"), aboutAll],
  [/\b(?:that(?:s| is| are)? |but )?not (?:too|very|overly|super|so) sweet\b/g, " , no sweet , "],
  [new RegExp(`${SUBJECT} (?:absolutely|definitely|certainly|def|hell) (?:not|no|nope)${ENDS}`, "g"), aboutAll],
  [new RegExp(`${SUBJECT} ?[x×] ?(?:none|zero|0)${ENDS}`, "g"), aboutAll],
  [new RegExp(`${SUBJECT} (?:is |are )?(?:no|out|off)(?: for \\w+)?${ENDS}`, "g"), aboutAll],
  [/(?<![\p{L}\p{N}])(?!(?:for|the|a|any|is|are|get|some|your|our|give|feel|of|and|or|us|me|have|offer|be|delivery|shipping|samples?) )((?:\p{L}+(?: \p{L}+){0,2} (?:or|and) )?\p{L}+(?: de \p{L}+)?)[ -]free\b/gu, " , no $1 , "],
];

const SEEDED = new Set(named("Hamburger Buns with Seeds", "King Hamburger Buns")); // The King bun's own photo shows seeds, and its name doesn't say.
const TOPPED = new Set([...SEEDED, ...named("Focaccia", "Cinnamon Rolls", "Star Roll Butter", "Spanish Roll", "Spanish Roll, 4-pack")]);
const SWEET = new Set([...BREADS.filter((b) => b.group === "sweet" || b.group === "pies"), ...named("King Sweet Buns", "Spanish Roll", "Spanish Roll, 4-pack", "Raisin Roll", "Wheat Raisin Loaf", "Taro Rolls", "Pan de Leche Bun", "Pan de Leche, Large", "Pan de Leche, Small")]);
const notSliced = (b: Bread) => /not sliced/.test(b.pack);
/** Every bread that has this about it, or may have. A page that isn't sure doesn't offer it to someone who said no. */
const TRAITS: Record<string, (b: Bread) => boolean> = {
  seed: (b) => SEEDED.has(b),
  sesame: (b) => SEEDED.has(b),
  topping: (b) => TOPPED.has(b),
  topped: (b) => TOPPED.has(b),
  icing: (b) => TOPPED.has(b),
  sliced: (b) => (b.group === "loaves" && !notSliced(b)) || wordsOf.get(b)!.all.has("sliced"),
  uncut: notSliced,
  wheat: (b) => wheat(b) || b.name === "Roman Meal",
  brown: (b) => wheat(b) || b.name === "Roman Meal",
  white: (b) => WHITE.has(b) || (!wheat(b) && (b.group === "loaves" || b.group === "buns")),
  sweet: (b) => SWEET.has(b),
  big: (b) => /large|king/i.test(b.name),
  thick: (b) => /texas/i.test(b.name),
};
const SAME_TRAIT = new Map(Object.entries({ slice: "sliced", wholewheat: "wheat", wholegrain: "wheat", grain: "wheat", thickcut: "thick", large: "big", jumbo: "big", iced: "icing", glazed: "icing", dessert: "sweet", pastry: "sweet", mini: "small", little: "small" }));
/** Foods as well as names. Leaving out the breads named for one doesn't say the rest have none. */
/** Flavors that say which bread, and that nobody types about an allergy. */
const JUST_A_FLAVOR = /^(?:raisin|cinnamon|taro|pumpkin|apple)$/;
const MAY_BE_FOOD = /\b(?:cant|cannot|can not|free|eats?|serve|tolerate|hates?|picky|in (?:it|them))\b/;
const FLAVORS = new Set("raisin cinnamon taro pumpkin custard apple butter cheese cream milk leche seed sesame topping topped icing sweet".split(" "));
/** "The wheat ones", "that kind". */
const ONES = new Set("one kind type stuff version variety sort item thing product option style all any".split(" "));

interface LeftOut {
  /** What's left of the text. */
  wanted: string;
  out: Set<Bread>;
  /** The flavors they said no to. */
  left: string[];
  sure: boolean;
  /** Some "no" couldn't be read. */
  unread: boolean;
  /** They said "no wheat" or "no seeds", and not of which bread. */
  food: boolean;
  /** What a bare comma after a "no" leaves open. It's named, and never shown. */
  doubt: string[];
}

/** Things other bakeries make. */
const BAKED = new Set("croissant bagel donut doughnut tortilla biscuit scone pretzel waffle pancake brownie cookie baguette ciabatta naan danish cracker".split(" "));

/** Words that only say how a size looks. */
const HOW_BIG = new Set("big small medium regular normal standard usual ordinary plain".split(" "));
/** The breads one ruled-out thing covers, or null when it names nothing on this list. */
function covered(typed: string): { breads: Bread[]; words: string[]; listed: boolean } | null {
  const { size, rest } = takeSizes(typed.replace(new RegExp(`\\b(${NUMBER_WORDS.join("|")})(?=[ -](?:packs?|pks?)\\b)`), (n) => String(NUMBER_WORDS.indexOf(n))).replace(/^(\W*(?:(?:the|those|these|big|large|small|little|medium|regular|normal|standard|usual|ordinary|plain) )*\d+ ?-?)(?:packs|pks)\b/, "$1pack"));
  const listed = [size.oz, size.inches, size.count, size.slices, size.sold].some((n) => n !== undefined);
  const sizes = listed || size.bare !== undefined;
  const said = oneWord(fold(rest)).split(" ").filter((w) => w && !SMALL_WORD.test(w)).map(single).filter((w) => !ONES.has(w));
  const known = (w: string) => SAME_TRAIT.get(w) ?? w;
  const read = said.map((w) => {
    const word = known(w);
    if (Object.hasOwn(TRAITS, word) || (sizes && HOW_BIG.has(word))) return word;
    const near = known(meant(w, false));
    if (VOCABULARY.includes(near) || Object.hasOwn(TRAITS, near)) return near;
    // "No tarro": the closest word on the list is the one to leave out.
    return EVERYDAY.has(w) || OTHER.has(w) || w.length < 4 ? undefined : VOCABULARY.find((v) => v.length > 3 && oneSlip(w, v));
  });
  const last = read.reduce((n, w, i) => (w ? i : n), -1);
  // "No croissants, just burger buns": they aren't on this list, so there's nothing to take off it.
  if (said.length > 0 && said.every((w) => BAKED.has(w))) return { breads: [], words: [], listed: false };
  // "No frozen pan de sal" and "no ham rolls" say something this list can't.
  if (read.slice(0, last + 1).includes(undefined) || said.some((w) => OTHER.has(w) && !VOCABULARY.includes(w))) return null;
  let words = read.slice(0, last + 1) as string[];
  const bare = size.bare;
  // "The big 28 oz ones", "the regular 6-pack": the number says which, and the word before it only says how it looks.
  // The Butter Toast is a 16 oz pack, and "no 16 oz loaves" leaves it out too.
  let other: RegExp | undefined;
  if (listed || (bare !== undefined && words.every((w) => HOW_BIG.has(w)))) {
    const called = words.find((w) => HOW_BIG.has(w));
    if (called) words = words.filter((w) => !HOW_BIG.has(w));
    // "The small 5 inch": the number says which, so the word doesn't narrow it.
    if (called && !listed) other = called === "small" ? /large|king/i : called === "big" ? /small|half/i : undefined;
  }
  if (listed && words.every((w) => w === "loaf" || w === "bread")) words = [];
  if (!words.length && !listed && bare === undefined) return null;
  const breads = BREADS.filter(
    (b) =>
      !other?.test(b.name) &&
      words.every((w) => (Object.hasOwn(TRAITS, w) ? TRAITS[w]!(b) : wordsOf.get(b)!.all.has(w))) &&
      (!listed || fits(b, size, words.includes("raisin"))) &&
      (words.length > 0 || bare === undefined || [listedOz(b), listedInches(b), listedCount(b)].includes(bare)),
  );
  // "No pita focaccia" is two breads with nothing between them, and no to both.
  const each = words.filter((w) => NAMES.has(w) || (VOCABULARY.includes(w) && !KINDS.has(w) && !DESCRIBING.has(w)));
  if (!breads.length && !listed && each.length > 1) return { breads: BREADS.filter((b) => each.some((w) => wordsOf.get(b)!.all.has(w))), words, listed };
  // There are no pullman rolls, and "no king, wheat or pullman rolls" is about the pullman.
  if (!breads.length && !listed && words.some((w) => NAMES.has(w)) && words.some((w) => KINDS.has(w))) return covered(words.filter((w) => !KINDS.has(w)).join(" "));
  // "Not taro - 10 packs": no taro, whatever the number is.
  if (!breads.length && listed && words.some(naming)) return { breads: BREADS.filter((b) => words.every((w) => (Object.hasOwn(TRAITS, w) ? TRAITS[w]!(b) : wordsOf.get(b)!.all.has(w)))), words, listed: false };
  return { breads, words, listed };
}

/* "No wheat hot dog buns, regular only": the bread is named once, beside what they don't want. */

/** Words that say which one of a bread, and what they're about. "Regular" is the ordinary one of any. */
const ASPECT = new Map(
  Object.entries({ grain: "wheat wholewheat wholegrain brown white", size: "small large big mini little jumbo king medium", cut: "sliced uncut thick thickcut thin", half: `half ${WHOLE}`, seeds: "seeds seed sesame", sweet: "sweet", style: "japanese", regular: "regular plain normal ordinary original classic standard" }).flatMap(([about, words]) =>
    words.split(" ").map((w) => [w, about] as const),
  ),
);
/** Small words around them: "just the regular ones please". */
const AROUND = new Set(
  "only just strictly the a an some any we i want wants need needs please pls plz po lang use send get give us me take make it that those these them ones one kind kinds type types version versions instead rather but and or nor so go with for have like prefer d ll will would id ill well do thanks thank you ok okay fine then yes in of sort bring order they to stick ours is are size sizes sized".split(" "),
);
interface Said {
  /** What says which one, as typed: "wheat", "24 oz". */
  which: { word: string; about: string }[];
  /** The words that name the bread. */
  name: string[];
  /** A number with no unit. */
  bare?: string;
  only: boolean;
  /** Words this can't place. */
  other: boolean;
}
function inWords(text: string): Said {
  const said: Said = { which: [], name: [], only: /\b(?:only|just|strictly)\b/.test(text), other: false };
  const rest = text.replace(/(\d+(?:\.\d+)?)[ -]?(oz|ounces?|inch(?:es)?|["”]|packs?|pks?|ct|counts?)(?![a-z])/g, (_,  n: string, unit: string) => {
    const about = /^o/.test(unit) ? "oz" : /^(?:i|["”])/.test(unit) ? "inch" : "pack";
    said.which.push({ word: `${n} ${about}`, about });
    return " ";
  }).replace(SINGLES, () => {
    said.which.push({ word: "by the piece", about: "pack" });
    return " ";
  });
  for (const w of oneWord(rest.replace(/[^a-z\d ]/g, " ").replace(/ +/g, " ")).split(" ").filter(Boolean)) {
    const about = ASPECT.get(w) ?? ASPECT.get([...ASPECT.keys()].find((k) => k.length > 4 && !VOCABULARY.includes(w) && oneSlip(w, k)) ?? "");
    const one = single(w);
    if (about) said.which.push({ word: w, about });
    // "Just 20 pita" is how many.
    else if (/^\d+$/.test(w)) said.bare = new RegExp(`(?<!\\bthe )\\b${w}\\W+(?!(?:only|ones?|please|pls)\\b)[a-z]`).test(text) ? undefined : w;
    else if (AROUND.has(w) || SMALL_WORD.test(w)) continue;
    else if (naming(one) || VOCABULARY.includes(one)) said.name.push(w);
    else if (VOCABULARY.includes(meant(one, false))) said.name.push(meant(one, false));
    else said.other = true;
  }
  return said;
}
/** Only says which one, and names no bread: "regular only", "just the 28 oz". */
const whichOnly = (s: Said) => !s.other && !s.name.length && s.which.length > 0;

/** Give the bread's name to the words beside a "no" that only say which one. `unclear` when those words may be ruled out too. */
function carryName(typed: string): { text: string; unclear: boolean; loose: boolean } {
  let text = typed.replace(/ +/g, " "), unclear = false, loose = false;
  // "No wheat hot dog buns regular only" has no comma.
  text = text.replace(/\b(buns?|rolls?|lo(?:af|aves)|breads?|toasts?|pullmans?|muffins?|sal|leche)( (?:(?:the|please|pls) )*(?:regular|plain|white|wheat|small|large|sliced|uncut|\d+(?: ?oz)?)(?: ones?)? only)\b/g, "$1 ,$2");
  for (const found of [...text.matchAll(RULED_OUT)].reverse()) {
    if (found[1] === undefined) continue;
    const no = inWords(found[1]);
    if (no.other || (!no.name.length && !no.which.length)) continue;
    // "Not wheat hot dog buns regular" may be either.
    if (no.name.length && no.which.length > 1 && !/ (?:or|nor|and) |&/.test(found[1]) && !covered(found[1])?.breads.length) unclear = true;
    const end = found.index + found[0].length;
    const before = text.slice(0, found.index), after = text.slice(end);
    const next = /^[\s,;.!?()\n:-]*([^,;.!?()\n:]+)/.exec(after);
    const says = next && !ANY_NO.test(next[1]!) ? inWords(next[1]!) : undefined;
    // "Not 24 oz, 28 only"
    const unit = no.which.find((w) => /^\d/.test(w.word))?.about;
    const measured = (s: Said) => (s.bare && unit && !s.name.length && !s.other ? { ...s, bare: undefined, which: [...s.which, { word: `${s.bare} ${unit}`, about: unit }] } : s);
    // "20 packs" after "no wheat" is how many.
    const amountsOut = (s: Said) => ({ ...s, which: s.which.filter((w) => w.about !== "pack" || unit === "pack" || s.only) });
    // Beside "no half loaf", "whole" is the other size, not the uncut one.
    const notHalf = (s: Said) => (no.which.some((w) => w.about === "half") ? { ...s, which: s.which.map((w) => (w.word === "uncut" ? { word: "", about: "half" } : w)) } : s);
    const wants = says && notHalf(amountsOut(measured(says)));
    const named = (s: Said, words: string[]) => {
      const abouts = new Set(s.which.map((w) => w.about));
      const shared = !abouts.has("regular") && no.which.some((w) => abouts.has(w.about));
      const kept = shared ? no.which.filter((w) => !abouts.has(w.about) && w.about !== "regular").map((w) => w.word) : [];
      return ` ; ${s.only ? "only " : ""}${[...kept, ...s.which.map((w) => w.word), ...words].join(" ")} ; `;
    };
    if (wants && whichOnly(wants)) {
      const words = no.name.length ? no.name : wants.which.length > (says?.which.length ?? 0) ? (before.split(/[,;.!?()\n]/).map((t) => inWords(t).name).filter((n) => n.length).pop() ?? []) : [];
      if (words.length) text = text.slice(0, end) + named(wants, words) + after.slice(next![0].length);
      // "No 4 pack, wheat": a second thing to leave out, or the one they want?
      else if (!no.name.length && !wants.only && !/\b(?:ones?|please|pls|ok|okay|fine|yes|want|need|instead|send|give|get|use)\b/.test(next![1]!) && !/\b(?:or|nor)\b/.test(found[1]) && wants.which.some((w) => !["oz", "inch", "regular"].includes(w.about) && !no.which.some((n) => n.about === w.about))) unclear = true;
      continue;
    }
    if (!no.name.length) continue;
    // "Regular, no wheat hot dog buns"
    const first = measured(inWords(before));
    if (whichOnly(first)) {
      // "Whole wheat, no Sungrain" is their wheat bread: the Sungrain is all there'd be of the two together.
      const both = covered([...first.which.map((w) => w.word), ...no.name].join(" ")), refused = covered(found[1])?.breads ?? [];
      if (both?.breads.length && both.breads.every((b) => refused.includes(b))) continue;
      text = named(first, no.name) + text.slice(found.index);
      continue;
    }
    // "No seeds hamburger buns" says which, then what. Said by itself, they want the others.
    if (!no.which.length || !/^\s*(?:(?:please|pls|just|with|get|but|and) )?(?:no|not|without|with no|minus|zero|(?:hold|skip|leave off|leave out)(?= the (?:sesame |seeds?\b)))\b/.test(found[0])) continue;
    if ((no.name.every((w) => /^(?:bread|loaf|loaves)$/.test(w)) && !no.which.some((w) => w.about === "grain" && /wheat|grain/.test(w.word))) || !/^\s*(?:the |an? |any )?\S/.test(found[1])) continue;
    // "No need for wheat buns" and "no wheat buns or focaccia" only leave out.
    if (/\bno (?:need|use|more|longer)\b/.test(found[0]) || found[1].split(/ (?:or|nor|and) |&/).filter((t) => inWords(t).name.length).length > 1) continue;
    const elsewhere = inWords(`${before} ${after}`.replace(/\b(?:hi|hello|hafa adai|good (?:morning|afternoon|evening)|looking|can|could|today|tomorrow)\b/g, " "));
    if (!elsewhere.name.length && !elsewhere.other && !elsewhere.which.length) {
      // "No wheat japanese pullman" still wants a Japanese one.
      const style = no.which.some((w) => w.about !== "style") ? no.which.filter((w) => w.about === "style").map((w) => w.word) : [];
      text = `${text.slice(0, end)} ; ${[...style, ...no.name].join(" ")} ; ${after}`;
      // Their page doesn't say the others have none.
      loose = no.which.some((w) => w.about === "seeds" || w.about === "sweet");
    }
  }
  return { text, unclear, loose };
}

/** "No:" at the end of a line, "except (brioche, king)": the lines under it and what's in the parentheses are its list, until an amount or a new thought. */
const HEADS = new RegExp(`\\b(${NO})[ \\t]*[:–—-]*[ \\t]*\\n((?:[^\\n]*[\\p{L}\\d][^\\n]*(?:\\n|$))+)`, "gu");
const HOLDS = new RegExp(`\\b(${NO})\\s*[:–—-]*\\s*\\(([^()]*)\\)`, "g");
const underNo = (text: string) =>
  text.replace(HOLDS, "$1 $2 , ").replace(HEADS, (_: string, no: string, under: string) => {
    const lines = under.split("\n").map((l) => l.replace(/^\s*[-•*–—]+\s*/, "").trim()).filter(Boolean);
    const ends = lines.findIndex((l) => AN_AMOUNT.test(l) || TURNS.test(l) || ITS_OWN.test(l));
    const list = ends < 0 ? lines : lines.slice(0, ends);
    return list.length ? `${no} ${list.join(" or ")}\n${lines.slice(list.length).join("\n")}` : `${no} ${lines.join("\n")}`;
  });

/** Every word a "no" can be about, as the list spells it. */
const CAN_REFUSE = [...new Set([...VOCABULARY, ...Object.keys(TRAITS), ...SAME_TRAIT.keys(), "whole", "wheat", "grain", "white", "seeds", "seeded", "sliced", "sesame", "crust", "loaf", "loaves", "bread", "breads", "buns", "rolls", "burger", "raisins", "regular", "large", "small", "half", "uncut"])].filter((w) => w.length > 3 && /^[a-z]+$/.test(w));
/** Two letters the wrong way round is one slip too: "wehat". */
const swapped = (a: string, b: string) => a.length === b.length && [...a].some((_, i) => a.slice(0, i) + (a[i + 1] ?? "") + a[i] + a.slice(i + 2) === b);
/** "Not whole weat" is about wheat, so the spelling comes first and the "no" after it. */
/** English words that are a slip away from a bread word, and are more likely meant: "no text, call me", "nothing spiced". */
const MEANT_AS_IS = new Set("batter barge breed breeds cheesy cram crest gain leaf leave leaves loves mind mine mint mints milo meat meats medal pantry packet packets pasty pica plaid plait role roles row sear seed seer sends sheep sheer sleet slime sluice speed speeds spice spices spiced splice stack stacks stag stair stairs steed stitch sweep tapping text texts tipped tipping topper whale mani tarp star".split(" "));
function asSpelled(w: string): string {
  if (w.length < 4 || MEANT_AS_IS.has(w) || OUR_WORDS.has(w) || EVERYDAY.has(w) || LEAD_IN.has(w) || AROUND.has(w) || SMALL_WORD.test(w) || SAME_TRAIT.has(w) || /^slic/.test(w) || NOT_A_SLIP.test(w) || new RegExp(`^(?:${NO}|${NEW_THOUGHT})$`).test(w)) return w;
  const near = CAN_REFUSE.filter((v) => oneSlip(w, v) || swapped(w, v));
  return near.find((v) => VOCABULARY.includes(v)) ?? near[0] ?? w;
}
const SPELL_AFTER_NO = new RegExp(`(\\b(?:${NO})\\b)([^;.!?\\n]*)`, "g");
const spelledAfterNo = (text: string) => text.replace(SPELL_AFTER_NO, (_, no: string, after: string) => no + after.replace(/\p{L}+/gu, asSpelled));
/** "Whole weat", "hole wheat". */
const WHOLE_WHEAT = /\b(?:whole|whol|hole|wole|whoel|wholle|whle) ?-?([a-z]{4,6})\b/gi;
const wholeWheat = (text: string) => text.replace(WHOLE_WHEAT, (all: string, grain: string) => ["wheat", "grain"].reduce((t, v) => (grain.toLowerCase() === v || ((oneSlip(grain.toLowerCase(), v) || swapped(grain.toLowerCase(), v)) && !/^(?:great|treat|cheat|wheal|train|brain|drain)$/i.test(grain)) ? `whole ${v}` : t), all));

/** Which breads they ruled out, and what's left of the text. */
function leaveOut(typed: string): LeftOut {
  const out = new Set<Bread>(), left: string[] = [];
  let sure = true, unread = false;
  const plain = [...HARMLESS, ...PUT_PLAINLY].reduce(
    (t, [from, to]) => t.replace(from, to as string),
    spelledAfterNo(` ${typed.replace(/[！-～]+/g, (t) => t.normalize("NFKC")).toLowerCase().replace(/['’‘`´]/g, "").replace(/\bw ?\/ ?o(?:ut)?\b/g, "without").replace(/(^|[\s(])-(?=[a-z]{3})/g, "$1no ").replace(/\bn0(?= )/g, "no")} `),
  );
  // "Pullman - no wheat - 5 pan de sal" is a list. "No - brioche and pita" and "excluding: brioche" are one "no".
  const listed = eachWithUnit(underNo(plain)).replace(new RegExp(`\\b(${NO})\\s*(?:[:–—]+|-+(?= ))\\s*`, "g"), "$1 ").replace(new RegExp(` [-–—]+ (?=(?:${NO})\\b)`, "g"), " , ").replace(new RegExp(`(\\b(?:${NO})\\b[^,;.!?()\\n]*?) [-–—]+ `, "g"), "$1 , ");
  // "No seeds hamburger buns", and nothing else, may be about what's in them.
  let food = /^\s*(?:no|without) (?:wheat|seeds?|sesame(?: seeds?)?) (?:(?:hamburger|burger|hot ?dog|dinner|english) )?(?:buns?|rolls?|muffins?)\s*$/.test(plain);
  const lists = noLists(listed);
  const carried = carryName(carryNo(listed, lists));
  if (carried.unclear) unread = true;
  if (carried.loose) sure = false;
  const wanted = carried.text.replace(RULED_OUT, (all: string, named: string | undefined, at: number, whole: string) => {
    if (named === undefined) return all;
    // "86 pan de sal, 40 pita" is how many.
    if (/^\s*86 (?!the|all|on)/.test(all) && /\d/.test(whole.replace("86", ""))) return all;
    // "Nothing over 24 oz" is a range, not a size.
    if (new RegExp(`\\b(?:than|over|under|above|below|between|up to|${RANGE_WORD})\\b`).test(named)) unread = true;
    // "No seeds on the hot dog buns" still wants the buns.
    const on = / on (.+)$/.exec(named)?.[1];
    // So does "not wheat for burgers".
    const dish = / (for .+)$/.exec(named)?.[1];
    const still = on && covered(on)?.words.some(naming) ? ` ${on} ` : dish && DISHES.some(([word]) => word.test(dish)) ? ` ${dish} ` : "";
    // "No brioche for us or taro" rules out both.
    const things = named.replace(/\b(?:for|from|with|in|on|at|this|until|because|since|today|right now|as) (?:(?!\b(?:or|and|nor)\b|[&+/]).)*/g, " ");
    // "No pita and 10 croutons" wants the croutons. "No pita and croutons" may not.
    const cut = /\s(?:and|&|\+)\s+(?=\d|(?:an?|one|two|three|four|five|six|ten|some|also) )/.exec(things)?.index ?? things.length;
    const parts = things.slice(0, cut).split(/\s(?:or|and|nor|plus)\s|[&+/]/).filter((p) => p.trim());
    const all_ = parts.map(covered);
    if (!parts.length || all_.includes(null)) return all;
    const after = whole.slice(at + all.length);
    // "Pan de sal instead of rolls" names it first.
    const inFull = typedWords(/^\s*(?:instead of|rather than|in place of|other than|besides)\b/.test(all) ? `${whole.slice(0, at)} ${after}` : after);
    for (const { breads, words, listed } of all_ as NonNullable<ReturnType<typeof covered>>[]) {
      // "No rolls, just pan de sal": a kind is ruled out, and one of them named in full isn't.
      const kindOnly = !listed && words.length > 0 && words.every((w) => KINDS.has(w) || !Object.hasOwn(TRAITS, w));
      for (const b of breads) if (!(kindOnly && !nameOf(b).every((w) => words.includes(w)) && spelledOut(inFull, b))) out.add(b);
      if (words.length > 0 && (words.every((w) => /^(?:wheat|seed|sesame)$/.test(w))) && !/\b(?:ones?|kinds?|types?|versions?)\b/.test(all)) food = true;
      // The Cream Cheese Roll is an item, and cream cheese may be about what's in the others.
      if (words.join() === "cream,cheese" && !listed) food = true;
      // "Can't have raisins" and "raisin free" may be about what's in the others.
      else if (words.length > 0 && words.every((w) => FLAVORS.has(w)) && (!words.every((w) => JUST_A_FLAVOR.test(w)) || MAY_BE_FOOD.test(typed.toLowerCase().replace(/['’]/g, "")))) sure = false;
      left.push(...words);
    }
    return ` , ${still}${things.slice(cut)} `;
  }).replace(/[([][\s,]*[)\]]/g, " , ");
  for (const b of refused(lists, listed)) out.add(b);
  // "Not wheat hamburger buns" reads like a promise too.
  if (out.size && lists.some((l) => l.items.some((t) => covered(t)?.words.includes("wheat")))) food = true;
  return { wanted, out, sure, food, left: [...new Set(left)], doubt: lists.flatMap((l) => l.doubt), unread: unread || CANT_SAY.test(typed.toLowerCase()) || /なし|無し|抜き|ぬき|抜いて|除い|だめ|ダメ|駄目|不可|やめ|止め|キャンセル/.test(typed) || [wanted, wanted.replace(/\b\d+ ?(?:oz|ounces?|inch(?:es)?)\b ?/g, "")].some((t) => saysNo(t.replace(/\buncut\b/g, " "), PRINTED_NAMES)) || MORE_NO.test(wanted) };
}
/** The last check, and it doesn't care how the rest was read: every bread that anything after a "no" could name. */
function refused(lists: NoList[], text: string): Set<Bread> {
  const no = new Set<Bread>();
  for (const l of lists) {
    // "86 pan de sal, 40 pita" is how many.
    if (/^86$/.test(l.no.trim()) && /\d/.test(text.replace("86", ""))) continue;
    const after = text.slice(l.end);
    const inFull = typedWords(/^(?:instead of|rather than|in place of|other than|besides)\b/.test(l.no) ? `${text.slice(0, l.at)} ${after}` : after);
    for (const item of l.items) {
      const said = item.replace(/(?<!^)\b(?:for|from|with|in|on|at|this|until|because|since|today|right now|as) .*$/, " ");
      // "The snack bar at the ballpark" isn't a no.
      const its = covered(said) ?? (/^(?:no|nor|not|never|neither|with|without|minus|except|exclud\w*|omit\w*|skip\w*|avoid\w*|leave|cancel|remove|do|dont|does|doesnt|cant?|can ?not|wont)\b/.test(l.no) ? covered(typedWords(said).filter((w) => naming(w) || Object.hasOwn(TRAITS, SAME_TRAIT.get(w) ?? w)).join(" ")) : null);
      if (!its) continue;
      const kindOnly = !its.listed && its.words.length > 0 && its.words.every((w) => KINDS.has(w) || !Object.hasOwn(TRAITS, w));
      for (const b of its.breads) if (!(kindOnly && !nameOf(b).every((w) => its.words.includes(w)) && spelledOut(inFull, b))) no.add(b);
    }
  }
  return no;
}
/** "Brioche, no 16 to 20" and "no 12 x 1 lb" leave out a size this list doesn't have, and "switch to the other one from pita" doesn't say which. */
const CANT_SAY = /\bno \d+ ?(?:-|–|\/|x|×|to|thru|through) ?\d+\b|\bswitch(?:ing|ed)? to (?:the|that|this|another|a|some) ?(?:other|different|new) (?:\w+ )?from\b/;
/** Beside the kit's own list: words that may mean "leave it out". One of these left over, and no bread is shown. */
const MORE_NO = new RegExp(
  `\\b(?:${[
    "not|nobody|no ?one|nope|nah|nay|nyet|nein|ayoko|(?:do|did|does|wo|ca|is|are|was|were|has|have|had|should|would|could|must|need|ai)nt",
    "(?:hold|lose|kill|cut|pull|bin|chop) the|(?:swear|lay|back|keep|stay|knock|come|call|sign)(?:ing)? off|(?:clear|rid|sick|tired) of|away from|to yourself|spare (?:me|us)|leave (?:it|them)|give up|turn(?:ed)? down|out of the question",
    "take away|hold(?:ing)? back|cross(?:ed|ing)? (?:off|out)|(?:has|have|had|got|gotta|needs?) (?:to )?go|(?:sent|send|sending|came|went) back|cutting|leave(?!(?: (?:it|them|these|the order))? (?:at|by|with|in|on|outside)\\b)|(?:do|live|doing) without|(?:done|finished|through|had it) with|(?:good|set) on|moved? on|moving on|(?:im|were|are|so|totally) over|over it|fed up|had (?:it|enough)|enough|can (?:go|wait)|(?:another|next) time|by mistake|by accident|go(?:es)? to waste|thumbs down|bad idea",
    "veto\\w*|ditch\\w*|scrap\\w*|delet\\w*|discontinu\\w*|halt\\w*|reject\\w*|refus\\w*|declin\\w*|deny|denied|forbid\\w*|prohibit\\w*|disallow\\w*|ban|bann\\w*|barred|void\\w*|eliminat\\w*|eras\\w*|strike|struck|withh\\w+|forget|forgo|forego|retir(?:e|ed|es|ing)|phas\\w+ out|suspend\\w*|paus\\w+|boycott\\w*|refrain\\w*|abstain\\w*|ax|axed?|nuke|trash|dump|toss|boot|shelve|bench|quit\\w*|ceas(?:e[ds]?|ing)|stop\\w*",
    "no longer|unwanted|unnecessary|unneeded|unpopular|against|negative|rather|less|pass|despise|detest|loathe|gross|yuck\\w*|ew+|boo|goodbye|bye",
  ].join("|")})(?![\\p{L}\\p{N}])`,
  "u",
);

/** When a kind was typed, a bread of another kind isn't a match: wheat or white, sourdough, raisin, taro. */
function ofKind(breads: Bread[], tokens: string[]): Bread[] {
  const asked = (...words: string[]) => tokens.some((w) => words.includes(w));
  const [brown, white] = [asked("wheat", "wholewheat", "wholegrain"), asked("white")];
  const flavors = ["sourdough", "raisin", "taro"].filter((w) => asked(w));
  return breads.filter((b) => (brown === white || (brown ? !WHITE.has(b) : !wheat(b))) && flavors.every((w) => nameOf(b).includes(w)));
}

/** There's no wheat Texas Toast and no sourdough bun, so these are the nearest of the kind they typed. */
function nearestOfKind(instead: Bread[], tokens: string[]): Bread[] {
  const flavor = ["sourdough", "raisin", "taro"].find((w) => tokens.includes(w));
  if (flavor) return BREADS.filter((b) => nameOf(b).includes(flavor));
  const { group } = instead[0]!;
  if (tokens.includes("white")) return BREADS.filter((b) => b.group === group && WHITE.has(b));
  return group === "loaves" ? wheats : BREADS.filter((b) => b.group === group && wheat(b));
}

/** Words that name a bread, as against the ones that only say which size or kind. */
const naming = (w: string) => NAMES.has(w) || KINDS.has(w) || w === "japanese" || w === "butter";

/* ---------- Everything around the bread ---------- */

const PLACE =
  "hotels?|resorts?|restaurants?|cafes?|cafeterias?|canteens?|schools?|church(?:es)?|part(?:y|ies)|weddings?|fiestas?|funerals?|rosar(?:y|ies)|novenas?|baptisms?|christenings?|birthdays?|graduations?|reunions?|showers?|grills?|bbqs?|barbecues?|kids?|children|people|persons?|pax|guests?|staff|crew|team|famil(?:y|ies)|customers?|clients?|stores?|shops?|kitchens?|food ?trucks?|trucks?|(?:lunch|dinner|breakfast) (?:service|crowd|rush|buffet)|lunch(?:es)?|dinners?|breakfasts?|events?|meetings?|offices?|base|beach|class(?:es)?|students?|day ?cares?|hospitals?|diners?|delis?|steak ?houses?|bistros?|eater(?:y|ies)|lounges?|pizzerias?|taverns?|bars?|stands?|booths?|home|house|weekend|picnics?|cookouts?|camps?|trips?|boats?|catering|menu|business|company|" +
  "micronesia mall|army drive|tumon|tamuning|dededo|yigo|mangilao|barrigada|hagatna|agana|agat|santa rita|piti|asan|maite|sinajana|ordot|yona|talofofo|inarajan|merizo|umatac|harmon|guam|andersen|saipan|rota|tinian|ypao|marina|gym|field|park";
/** Greetings, thanks and ways to ask. They never say which bread. */
const CHAT = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${[
    "(?:hafa ?adai|hi|hello|hey|aloha|buenas|good (?:morning|afternoon|evening|day)|magandang (?:umaga|hapon|gabi)|kumusta)(?: (?:po|there|sir|maam|team|guys|everyone|all|again|american baker(?:y|s)))*",
    "(?:thanks|thank (?:you|u)) for (?:the|your|all)(?: \\p{L}+){1,4}(?= *(?:[!.,;]|$))",
    "(?:we|i|we[’']re|i[’']m)? ?(?:are |am )?(?:just |recently |about to )?(?:opened|opening|open|run|running|own|have|operate|started|starting) (?:up )?(?:a|an|our|my) (?:\\p{L}+ ){0,3}(?:place|shop|joint|stand|truck|bar|cafe|restaurant|diner|deli|business|store)(?: (?:here )?(?:in|at|on|near) (?!need|want|for)\\p{L}+)?(?: next \\p{L}+)?",
    "(?:many )?(?:thanks|thank (?:you|u)|thx|tysm|salamat)(?: (?:so much|very much|a lot|po|again|in advance))*|si yuus maase|god bless",
    "magkano(?: (?:po|ang|yung|ba|naman))*|(?:meron|may)(?: (?:po|ba|kayo|kayong))+|pabili(?: (?:po|ng))*|gusto (?:ko|namin)(?: ng)?|kailangan (?:ko|namin)(?: ng)?",
    "how much (?:is|are|for|does|do|would)?(?: (?:the|your|a|an))?|(?:whats|what is|what are) the (?:prices?|costs?) (?:of|for|on)|(?:whole ?sale |bulk |per case |per pack )?(?:prices?|pricing|costs?|quotes?)(?: (?:of|for|on|list|check|please))?|(?:in )?bulk|whole ?sale|per case",
    "(?:id|i would|we would|wed|we|i) (?:like|want|need) to (?:order|buy|get|have)|(?:can|could|may) (?:i|we) (?:please )?(?:get|have|order|buy|pick up)|(?:place|put in|make) an order(?: (?:of|for))?|looking (?:to (?:buy|order|get)|for)|(?:in stock|available|ready)(?: (?:now|today))?(?= *(?:[?.!]|$))|asap|urgent(?:ly)?|right away|(?:is (?:that|this|it) )?(?:possible|doable)(?= *(?:[?.!,]|$))",
  ].join("|")})(?![\\p{L}\\p{N}])`,
  "giu",
);
const OCCASION =
  "part(?:y|ies)|weddings?|fiestas?|funerals?|rosar(?:y|ies)|novenas?|baptisms?|christenings?|birthdays?|graduations?|reunions?|grill(?:ing)?|bbqs?|barbe[cq]ues?|picnics?|cookouts?|games?|tournaments?|festivals?|parades?|holidays?|christmas|thanksgiving|easter|new years?|liberation day|anniversar(?:y|ies)|potlucks?|luaus?|feasts?|celebrations?|gatherings?|ceremon(?:y|ies)|fundraisers?|carnivals?|fairs?|brunch(?:es)?|suppers?|tailgates?|retreats?|conferences?|banquets?|receptions?|events?|meetings?|catering|appreciation|debut|quincea[nñ]eras?|(?:\\p{L}+ball|super ?bowl|bingo|fun ?run|bake sale|steak night|movie night|game day)(?: (?:game|party|night|tournament|practice))?";
const JUST_THAT = new RegExp(`^(?:${PLACE}|${OCCASION})$`, "u");
/** "Saturday grill in Tamuning", "church fundraiser": the end of a request that says what it's for. "Grill brushes" doesn't. */
const FOR_WHAT = new RegExp(`(?<![\\p{L}\\p{N}])(?:(?:for|at|to|in) )?(?:(?:the|our|my|a|an|this|big|${PLACE}) )*(?:${OCCASION})(?: +(?:in|at|on|near|this|the|our|my|${PLACE}|${OCCASION}))*(?= *(?:[,;:.!?\\n]|$))|(?<![\\p{L}\\p{N}])(?:${OCCASION}) (?=(?:hamburger|burger|hot ?dog|dinner|pan de|pullman|pita|brioche|croutons?|rolls?)(?![\\p{L}]))`, "giu");
/** Who it's for, and where it goes: "for the Tumon hotel", "delivered to our school". */
const PURPOSE = new RegExp(`(?<![\\p{L}\\p{N}])(?:(?:to be )?(?:deliver(?:ed|y)?|dropped off|shipped|sent|picked up|pick ?up) )?(?:for|to|at|in|from|near)(?: (?:the|our|my|a|an|your|this|about|around|\\d+))*((?: [\\p{L}’']+){0,3}?) (?:${PLACE})(?: (?:${PLACE}))*(?![\\p{L}\\p{N}])(?! (?:rolls?|buns?|breads?|sandwich(?:es)?)(?!\\p{L}))|(?<![\\p{L}\\p{N}])(?:to be )?(?:delivered|picked up|pick ?up|delivery)(?= *(?:[,;.!?]|$))`, "giu");
/** "For a wine tasting", "for staff appreciation breakfast": whatever it's for, unless a bread or a dish is in it. */
const FOR_THEIRS = /(?<![\p{L}\p{N}])for (?:a|an|the|our|my|your|this|staff|church|school|office|team|family)(?: (?!(?:and|or|but|plus|then|with|no|not|without|also|instead)\b)[\p{L}’']+){1,5}(?= *(?:[,;:.!?\n]|$))/giu;
const withoutChat = (text: string) => text.replace(/(?<=\p{L})['’](?=\p{L})/gu, "").replace(CHAT, " ");
/** "For chicken katsu at the hotel" says what it goes with, so it stays. */
const withoutPurpose = (text: string) => text.replace(PURPOSE, (all: string, between: string | undefined) => (between && /\p{L}/u.test(between) && read(between).tokens.some((w) => VOCABULARY.includes(w) || OTHER.has(w) || DESCRIBING.has(w)) ? all : " "))
    .replace(FOR_WHAT, " ")
    .replace(FOR_THEIRS, (all: string) => (read(all).tokens.some((w) => VOCABULARY.includes(w) || OTHER.has(w) || DESCRIBING.has(w)) || [...DISHES, ...NEAREST].some(([word]) => word.test(foldWell(all))) || offList(foldWell(all)) ? all : " "));

const ASKING = /^(?:(?:and|also|then|please|pls|ok|so|but) )*(?:(?:can|could|do|did|would|will|may) (?:i|we|you|u) |(?:i|we) )?(?:(?:please|also|just|only|still|really|d|ll|will|would|guys|even) )*(?:need|want|like|get|have|got|order|take|send|give|bring|add|look(?:ing)? for|sell|carry|make|bake)\b(?: (?:me|us|to (?:order|buy|get|have)))*/;
const SENTENCE = /\b(?:sorry|no need|whats|whos|hows|everything|anything|i|id|im|ive|we|wed|were|weve|my|our|your|ur|you|u|it|its|that|this|they|he|she|is|are|was|am|be|how|what|which|who|when|where|why|can|could|do|does|did|will|would|has|if|because|same|any|like|last|usual|come|run|sooner|rather|wide|long|across)\b/;
/** Other things they buy, as against a name, a place or a thank you. */
function couldBeGoods(part: string, typed: string): boolean {
  const said = withoutPurpose(withoutChat(part)).replace(/^[^\p{L}\p{N}]+/u, "").trim();
  if (/^\p{L}+ here\b/iu.test(said) || /^(?:the |any )?(?:others?|another|the rest)(?: (?:ones?|kinds?|types?))?\W*$/i.test(said) || /^(?:this is|its|i am|im|my name is|name is|from|for|to|at|attn|care of|call|text|email|sincerely|regards)\b/i.test(said)) return false;
  // "Drop at the back of the restaurant"
  if (/^(?:drop|leave|bring|deliver|put|come|call|ring|knock|park|use)\b.*\b(?:at|by|in|to|on|through)\b/i.test(part.trim())) return false;
  const { tokens } = read(said);
  const words = tokens.filter((w) => !EVERYDAY.has(w) && !LEAD_IN.has(w) && !DESCRIBING.has(w) && !NUMBER_WORDS.includes(w) && w.length > 1);
  // "Saturday grill in Tamuning" says what it's for.
  if (!words.length || words.every((w) => JUST_THAT.test(w))) return false;
  // "My son's birthday is Saturday" and "how many come in one pack?" are sentences, and what they buy is a thing.
  if (!words.some((w) => OTHER.has(w)) && SENTENCE.test(foldWell(said).replace(ASKING, " ").split(/ (?:for|to|at|in|from|on|by|with) /)[0]!)) return false;
  // "10 pita. Maria" is signed.
  const asWritten = asTyped(said.toLowerCase().replace(/['’‘`´]/g, ""), typed);
  if (words.some((w) => OTHER.has(w)) || /\d/.test(said) || !/^(?:\p{Lu}[\p{Ll}.’']+ ?){1,3}$/u.test(asWritten)) return true;
  // Unless they write everything that way, or it opens the list.
  const others = typed.match(/\p{L}{3,}/gu) ?? [];
  return others.filter((w) => /^\p{Lu}/u.test(w)).length > others.length * 0.6 || (typed.trimStart().startsWith(asWritten) && typed.trim().split(asWritten).length === 2);
}

/** "Regular only", "wheat only": of these breads, the ones that are. */
function onlyThose(breads: Bread[], said: Said, size: Size): Bread[] {
  const small = { ...size, bare: undefined };
  let left = breads.filter((b) => fits(b, small, false) && (said.bare === undefined || [listedOz(b), listedInches(b), listedCount(b)].includes(Number(said.bare))));
  for (const { word, about } of said.which) {
    if (!ASPECT.has(word)) continue;
    if (about === "regular") {
      const called = left.filter((b) => /regular/i.test(b.name));
      const usual = left.filter((b) => !wheat(b) && !SEEDED.has(b) && !/large|half|uncut|sweet/i.test(b.name));
      left = called.length ? called : usual.length ? usual : left;
    } else if (word === "white") left = left.filter((b) => !wheat(b));
    else {
      const trait = SAME_TRAIT.get(word) ?? single(word);
      left = left.filter((b) => (Object.hasOwn(TRAITS, trait) ? TRAITS[trait]!(b) : wordsOf.get(b)!.all.has(trait)));
    }
  }
  return left;
}

/** "Hamburger buns, wheat only" is one bread and how they want it. Nothing that isn't may stay beside it. */
function narrowed(parts: (Part & { said: Said; size: Size })[], oneThing: boolean): Part[] {
  // "Texas toast, sliced" says the bread, then which one. When none is, both parts stand.
  const which = oneThing ? parts.findIndex((p) => whichOnly(p.said)) : -1;
  const [item, p] = [parts[1 - which], parts[which]];
  // "Wheat, hamburger buns" is two breads.
  const twoBreads = which === 0 && p!.said.which.some((w) => /wheat|white/.test(w.word)) && p!.breads.some((b) => !item!.breads.includes(b));
  if (p && !twoBreads && item?.said.name.length) {
    const left = onlyThose(item.breads, p.said, p.size);
    if (left.length) return [{ ...item, breads: left, also: undefined }];
  }
  parts.forEach((p, i) => {
    if (!p.said.only) return;
    const asked = p.said.which.length > 0 || p.said.bare !== undefined || [p.size.oz, p.size.inches, p.size.count, p.size.sold].some((n) => n !== undefined);
    if (asked && p.breads.length) {
      p.breads = onlyThose(p.breads, p.said, p.size);
      p.also = undefined;
      p.unmet = !p.breads.length;
    }
    const others = [...parts.slice(0, i).reverse(), ...parts.slice(i + 1)].filter((o) => o.breads.length);
    others.forEach((o, k) => {
      const left = p.named && !asked ? o.breads.filter((b) => p.breads.includes(b)) : asked ? onlyThose(o.breads, p.said, p.size) : o.breads;
      if (left.length || (k === 0 && !p.named)) {
        o.unmet = !left.length;
        o.breads = left;
        o.also = undefined;
      }
    });
  });
  return parts;
}

interface Part extends Picked {
  /** They said "only", and nothing here is that. */
  unmet?: boolean;
  /** This part names a bread by itself. */
  named?: boolean;
  /** It says a size or a kind, and nothing here says of which bread. */
  vague?: boolean;
  /** Only "bread for the food truck": anything else they say is more exact. */
  general?: boolean;
  /** This part of the text, when it's something else they asked for and nothing here is near it. */
  rest?: string;
  /** What to say when nothing has the size they typed. */
  note?: string;
  /** This part, as it's read. */
  text?: string;
  /** It took its name from the part beside it, and there's no such bread: "pita, king". */
  apart?: boolean;
  /** What a "no" leaves unsure, so it isn't guessed. It's named instead. */
  unnamed?: string;
}

/** "Wheat" or "white" with a comma, an "and", a new line or an amount of its own is their bread. In "wheat and white hot dog buns" it's a bun. */
function kindAlone(whole: string[], i: number, said: Read, names: string[][], typed: string): "wheat" | "white" | "theirs" | undefined {
  const kinds = said.tokens.filter((w) => /^(?:wheat|wholewheat|wholegrain|white)$/.test(w));
  if (kinds.length !== 1 || said.sized || said.tokens.some((w) => !kinds.includes(w) && w !== "sliced")) return undefined;
  if (/\b(?:only|just)\b/i.test(typed)) return "theirs";
  const kind = kinds[0] === "white" ? "white" : "wheat", next = whole[i + 1];
  const comma = (a: string, b: string) => typed.replace(/\s+/g, " ").includes(`${a.trim()}, ${b.trim()}`.replace(/\s+/g, " "));
  if (names[i + 1]?.length) {
    // "Wheat or brioche buns" and "wheat and white hot dog buns" name the bun once.
    const once = !/\d/.test(whole[i]!) && !comma(whole[i]!, next!) && !typed.includes("\n") && !said.tokens.includes("sliced");
    return once && (/^\W*(?:wheat|whole|white|regular|plain|normal)\b/i.test(next!) || new RegExp(`${kind}\\W+(?:or|vs\\.?|versus|than)\\s`, "i").test(typed)) ? "theirs" : kind;
  }
  // "Hamburger buns, wheat" and "english muffins, regular and wheat" say which one, when they come that way.
  const of = names.slice(0, i).map((n) => n.length > 0).lastIndexOf(true);
  const onlySays = of === 0 && whole.slice(of + 1).every((p) => !/\d/.test(p) && whichOnly(inWords(foldWell(p))));
  // "Hamburger buns, wheat, white" is three things.
  const listed = whole.slice(of + 2).some((p, k) => comma(whole[of + 1 + k]!, p));
  if (onlySays && !listed && comma(whole[of]!, whole[of + 1]!)) {
    const text = `${kind} ${names[of]!.join(" ")}`;
    if (kind === "white" ? pick(whole[of]!, read(whole[of]!)).breads.some((b) => WHITE.has(b)) : pick(text, read(text)).all) return "theirs";
  }
  return whole.length > 1 ? kind : undefined;
}

/** Every bread asked for, one part of the search at a time. */
function eachPart(typed: string): Part[] {
  // "Pan de sal for breakfast" named the bread. On its own, "breakfast" is a question about which.
  const whole = inParts(typed);
  const namesOne = whole.some((p) => read(withoutPurpose(withoutChat(p))).known.some(naming));
  const parts = whole.map((p) => {
    const asked = withoutChat(p), bare = withoutPurpose(asked), { known, tokens } = read(bare);
    // "Pan de sal, eggs and milk for breakfast service": the pan de sal is what they want, and the breakfast adds no bread.
    return known.some(naming) || (namesOne && !/\b(?:breakfast|brunch|lunch|supper) (?:sandwich|bread|buns?|rolls?)/i.test(bare)) ? bare.replace(/(?:\bfor (?:\w+ ){0,3})?\b(?:breakfast|brunch|lunch|supper)\b(?! sandwiches\b)(?: (?:service|crowd|menu|rush|buffet))?/gi, " ") : whole.length > 1 && !tokens.length ? bare : asked;
  });
  const ranges = parts.map((p) => RANGE.exec(p));
  ranges.forEach((range, i) => range && (parts[i] = parts[i]!.replace(range[0], " ")));
  const reads = parts.map(read);
  // "Hot dog buns, 20 packs" names one bread, and "20 loaves" beside a name is only how many.
  const howMany = reads.map((r) => (r.size.other || r.size.bare !== undefined) && !r.sized && r.tokens.length > 0 && r.tokens.every((w) => KINDS.has(w)));
  const names = reads.map((r, i) => (howMany[i] ? [] : r.known.filter(naming)));
  /** Pullman comes in loaves, so "24 loaves" is how many. "10 rolls" beside it is another bread. */
  const countsNamed = (r: Read) => names.some((n) => n.some((w) => NAMES.has(w) && BREADS.some((b) => [w, ...r.tokens].every((x) => wordsOf.get(b)!.all.has(x)))));
  const inSize = (p: Part, i: number): Part => {
    const range = ranges[i];
    if (!range) return p;
    // With no bread beside it, it's any bread of that size.
    const from = p.breads.length || reads[i]!.tokens.length ? p.breads : BREADS;
    const breads = from.filter((b) => inRange(b, range));
    return breads.length ? { ...p, breads, all: p.all || from === BREADS, also: undefined, vague: false } : { ...none, note: noneInRange(range) };
  };
  const found = parts.map((part, i): Part => {
    if (howMany[i] && countsNamed(reads[i]!)) return { breads: [], all: true };
    // "Want 6" is how many, and "the loaf, not the roll" says which of the one they named.
    if (names.some((n, k) => k !== i && n.length > 0) && !reads[i]!.sized && ((!reads[i]!.tokens.length && /\b(?:want|need|take|get|order|about|around|like|say|maybe)\b.*\d/i.test(part)) || (i > 0 && /^\W*the (?:loaf|roll|bun|bread|pack)\W*$/i.test(part)))) return { breads: [], all: true };
    // Only a day, an amount or "please".
    if (!reads[i]!.sized && !reads[i]!.tokens.length && reads[i]!.size.bare === undefined) return { breads: [], all: parts.length > 1 };
    let text = part;
    let said = reads[i]!;
    let borrowed = false;
    // "2 pan de leche small, 3 large" is pan de leche twice, and "wheat and white bread" is two breads.
    if (parts.length > 1 && !howMany[i] && !names[i]!.length && (said.known.length > 0 || said.sized) && !said.tokens.some((w) => OTHER.has(w))) {
      const from = [...names.slice(0, i).reverse(), ...names.slice(i + 1)].find((n) => n.length > 0);
      const alone = kindAlone(whole, i, said, names, typed);
      if (alone && alone !== "theirs") {
        // "Hamburger buns and wheat" is their wheat bread, or the buns in wheat. Both are here.
        const same = names[i - 1]?.length ? ofKind(pick(`${part} ${names[i - 1]!.join(" ")}`, read(`${part} ${names[i - 1]!.join(" ")}`)).breads, said.tokens) : [];
        const bread = alone === "wheat" ? wheats : pullmans;
        return { breads: [...same, ...bread.filter((b) => !same.includes(b))], all: true };
      }
      // "40 pullman, 20 wheat": there's no wheat Pullman on the list, so it's their wheat bread.
      if (from && said.tokens.join() === "wheat" && !said.sized && names.flat().includes("pullman")) return { breads: wheats, all: true };
      // "4 wheat 28 oz" after a pullman is their wheat bread.
      if (from && !(said.sized && said.known.includes("wheat") && pick(part, said).all)) {
        said = read((text = `${part} ${from.join(" ")}`));
        // "Wheat or brioche buns": there's no wheat brioche, and there are wheat buns.
        if (alone && names[i + 1]?.length && from.length > 1 && !pick(text, said).all) said = read((text = `${part} ${from.at(-1)!}`));
        borrowed = true;
      }
    }

    const plain = foldWell(text);
    const off = offList(plain);
    if (off && !(off.close && [...DISHES, ...NEAREST].some(([word]) => off.word.test(word.exec(plain)?.[0] ?? ""))) && !/^sandwich(?:es)?$/.test(plain)) return none;
    const other = off || topic(plain) ? undefined : part.trim().replace(/ {2,}/g, " ");

    const first = pick(text, said);
    const vague = !borrowed && !said.known.some(naming) && !DISHES.some(([word]) => word.test(plain)) && !NEAREST.some(([word]) => word.test(plain));
    // "Half" or "large" puts that one first.
    const shape = said.tokens.filter((w) => DESCRIBING.has(w) && !/wheat|white|grain/.test(w)).map((w) => (/^(?:big|jumbo)$/.test(w) ? "large" : /^(?:mini|little)$/.test(w) ? "small" : w));
    const shaped = (b: Bread) => shape.filter((w) => wordsOf.get(b)!.all.has(w)).length;
    const got = first.all || !shape.length ? first : { ...first, breads: [...first.breads].sort((a, b) => shaped(b) - shaped(a)) };
    const right = ofKind(got.breads, said.tokens);
    const breads = right.length || !got.breads.length ? right : nearestOfKind(got.breads, said.tokens);
    if (got.all) return { ...got, breads, vague };
    if (!breads.length) return { ...none, rest: other };
    // A bread they named in full stays on the page, whatever else they typed.
    const spelled = ofKind(namesTyped(typedWords(text), BREADS), said.tokens).filter((b) => !breads.some((p) => family(p) === family(b)));
    // But the one with the size they typed comes first.
    const fitting = said.sized && breads.some((b) => fits(b, said.size, false));
    return { ...got, vague, apart: borrowed, breads: fitting ? [...breads, ...spelled.filter((b) => !fits(b, said.size, false))] : [...spelled, ...breads] };
  });
  return narrowed(
    found.map(inSize).map((p, i) => ({
      ...p,
      said: inWords(foldWell(parts[i]!)),
      size: reads[i]!.size,
      text: parts[i]!.trim().replace(/ {2,}/g, " "),
      named: names[i]!.length > 0,
      general: reads[i]!.tokens.length > 0 && reads[i]!.tokens.every((w) => w === "bread" || !VOCABULARY.includes(w)) && (/\bbreads?\b.*\bfor\b/i.test(whole[i]!) || (i === 0 && !/\d/.test(whole[0]!) && /^[^\p{L}\p{N}]*(?:\p{L}+ ){0,12}(?:need|want|looking for|order|get|have|find) (?:some |a |to order |more )*breads?\b/iu.test(whole[0]!))),
    })),
    whole.length === 2 && !/\d|[&+\n;]|\b(?:and|or|also|plus|too|ok|okay|fine|works)\b/i.test(typed),
  );
}

/** What's typed in Japanese or for short, as the list spells it. */
const SHORT: [RegExp, string][] = [
  [/食パン|しょくぱん|ショクパン/g, " shokupan "],
  [/ミルクパン/g, " japanese milk bread "],
  [/パン粉/g, " bread crumbs "],
  [/パン/g, " bread "],
  [/\bw\/ ?(?!o)/gi, "with "],
  [/\b(16|24|28)[’']?s\b/g, "$1 oz"],
  // "6 piece pack", "6-piece"
  [/\b(\d+|four|six|nine|ten|twelve)[ -]?(?:pcs?|pieces?)[ -]?(?:packs?|pks?|pkgs?)\b/gi, "$1 pack"],
  [/\b(\d+)-(?:pcs?|pieces?|packs?|pks?)\b(?: of\b)?/gi, "$1 pack"],
  [/(?<!\bout of [^,;.!?\n]{1,30}[\s,;.!?-]{1,4}(?:so |and |but )?)\bwhat(?:['’]?s| is| are| else is| else are| else)(?: (?:there|available))?(?: thats| that is)? sliced\b/gi, "sliced bread"],
  // Kitchen shorthand, only where a bread is what follows.
  [/\bhb(?=[ -]?(?:buns?|rolls?|breads?|brd)\b|(?: ?(?:and|&|\/|,|\+|or) ?)hd\b)/gi, "hamburger"],
  [/\bhd(?=[ -]?(?:buns?|rolls?|breads?|brd)\b|(?: ?(?:and|&|\/|,|\+|or) ?)(?:hb|hamburger)\b)/gi, "hot dog"],
  [/\bbrds?\b/gi, "bread"],
  [/\bcrmbs?\b/gi, "crumbs"],
  [/\bwhl (?:wht|wheat)\b|\bww(?=[ -](?:breads?|buns?|rolls?|loa\p{L}+|pullmans?|toast|hot|ham|burger|dinner|english|eng|japanese)\b)/giu, "whole wheat"],
  [/\beng\.? (?=muff)/gi, "english "],
  [/\bcinn?\.? (?=rolls?\b)/gi, "cinnamon "],
  [/\bt(?:e?xs|x)\.? (?=toast)/gi, "texas "],
  [/\btsts?\b/gi, "toast"],
  [/\bpds\b|\bpan d[' ]?sal\b/gi, "pan de sal"],
  [/\breg\b\.?/gi, "regular"],
  [/\bsml?\b\.?/gi, "small"],
  [/\b(?:lg|lrg)\b\.?/gi, "large"],
  [/\bmga (?=\d)/gi, ""],
  [/\bpara sa (?=\p{L})/giu, "for the "],
  [/\bcea?ser\b|\bceasar\b/gi, "caesar"],
];
/** "Wht" is short for both, so both are near. */
const WHT = /\bwht (?=(\p{L}+(?: dogs? buns?| buns?| rolls?| muffins?)?))/giu;

/** Names people run together, split up or hyphenate: "pande leche", "sun-grain", "texastoast". */
const TOGETHER = new Map(
  "cream cheese roll,butter roll,pan de leche,pan de sal,sungrain,roman meal,hot dog,hamburger,brioche,focaccia,sourdough,kababayan,cinnamon roll,bread crumb,texas toast,english muffin,crouton,shokupan,dinner roll,pie crust,cream cheese,butter toast,spanish roll,pullman,taro roll,raisin roll,pumpkin pie,custard pie,star roll,stick bun,hot dog bun,hamburger bun,burger bun,brioche bun,pita bread,wheat bread,whole wheat"
    .split(",")
    .flatMap((name) => [name, `${name}s`])
    .map((name) => [name.replace(/ /g, ""), name]),
);
function togetherAgain(typed: string): string {
  const bits = typed.split(/([^\p{L}]+)/u);
  let out = "";
  for (let i = 0; i < bits.length; i += 1) {
    let used = 0;
    // Words are at the even places, and what's between them at the odd ones.
    for (let to = Math.min(i + 8, bits.length - 1); i % 2 === 0 && bits[i] && to >= i; to -= 2) {
      const between = bits.slice(i, to + 1).filter((_, k) => k % 2 === 1);
      if ((to - i) % 2 || !between.every((b) => /^(?: +|-)$/.test(b))) continue;
      const name = TOGETHER.get(bits.slice(i, to + 1).filter((_, k) => k % 2 === 0).join("").toLowerCase());
      if (!name) continue;
      const as = bits.slice(i, to + 1).join("");
      out += as.toLowerCase() === name ? as : name;
      used = to - i + 1;
      break;
    }
    if (used) i += used - 1;
    else out += bits[i];
  }
  return out;
}

/** A please, a thank you or a hello says nothing about the bread. It's taken out before anything is read, and never from the message. */
const THANKS = "(?:(?:many )?(?:thanks|thank (?:you|u)|thx|tnx|ty|tysm|salamat)(?: (?:so much|very much|a lot|po|again|in advance|guys|all))*)";
const COURTESY = new RegExp(
  `(?<![\\p{L}\\p{N}'’-])(?:(?<!\\b(?:no|not|nope|nah),? )${THANKS}(?! (?:for|to|on|but|god|anyway)\\b)|(?<=\\b(?:no|nope|nah),? )${THANKS}(?=\\s*(?:[,;.!?\\n]|$))|(?<=\\b(?:absolutely|definitely|certainly|def|hell) not,? )${THANKS}(?=\\s*(?:[,;.!?\\n]|$))|(?:pretty )?(?:please|pls|plz|plse|pleas)(?: (?:and|&) ${THANKS})?|po(?! ?(?:box|#|numbers?|no\\b|\\d))|(?<=^\\W*)ok(?:ay)?(?= )|(?<=, ?)ok(?:ay)?(?=\\W*$))(?![\\p{L}\\p{N}'’-])`,
  "giu",
);
/** A please or a thank you at the very end, which would hide a signature before it. */
const LAST_WORD = new RegExp(`(?<=\\p{L}[^\\p{L}\\p{N}]*)(?<![\\p{L}\\p{N}])(?<!\\b(?:no|not|nope|nah)[,.]? )(?:please|pls|plz|po|${THANKS})[\\s.!]*$`, "iu");
const HELLO = /^\W*(?:(?:hi+|hello|hey+|hiya|yo|aloha|hafa ?adai|good (?:morning|afternoon|evening|day))(?: (?:there|po|guys|team|everyone|sir|maam|ma'am|again|bud|buddy|man|bro|boss|dude|chief|friend|american bakery(?=[\s,.!]+(?!only)[\p{L}\d])))*(?![\p{L}\p{N}'’-])[\s,.!:-]*)+/iu;
/** "Thanks. John Cruz" is signed. "Thanks. Croutons" isn't, and neither is "thanks, cancel". */
const SIGNED = /(?<![\p{L}\p{N}])(?<!\b(?:no|not|No|Not),? )(?:[Tt]hanks|[Tt]hank (?:you|u)|[Tt]hx|[Ss]alamat|[Mm]ahalo|[Rr]egards|[Ss]incerely)[^\p{L}\p{N}]{1,6}(\p{L}[\p{L}’'.]+|\p{Lu}[\p{L}’'.]*(?: \p{Lu}[\p{L}’'.]*){1,2})[\s,.!]*$/u;
const NOT_A_NAME = /^(?:later|though|next|still|again|never\w*|nvm|cancel\w*|stop|jk|kidding|psych|god|bye|so|very|all|guys|everyone|in|much|many|too|yes|no)$/;
const unsigned = (typed: string) =>
  typed.replace(SIGNED, (all: string, name: string) => {
    const said = name.toLowerCase();
    return (said.match(/\p{L}+/gu) ?? []).some((w) => OUR_WORDS.has(w) || EVERYDAY.has(w) || LEAD_IN.has(w) || ANYWHERE.has(w) || NOT_A_NAME.test(w)) || MORE_NO.test(said) || ANY_NO.test(said) ? all : " ";
  });
/** "No brioche or king for now" refuses the same two. "We have pita for now" is something else, and stays. */
const JUST_NOW = "(?:(?:just |at least )?for now|(?:for |on |in )?this (?:time(?: around)?|order|one time)|for (?:today|the moment)|at the moment|today)";
const NOW_AFTER = new RegExp(`(\\b(?:${NO})\\b(?:(?!\\b(?:i|we|were|have|got|is|are|good|enough|fine|set)\\b)[^;.!?\\n])*?),?\\s+${JUST_NOW}(?=\\s*(?:[,;.!?\\n]|$))`, "giu");
const NOW_FIRST = new RegExp(`^([^\\p{L}\\p{N}]*)${JUST_NOW}\\b(?![\\s,:-]*(?:i|we|were|is|are)\\b)[\\s,:-]*(?=[^]*\\b(?:${NO})\\b)`, "iu");
const withoutCourtesy = (typed: string) => {
  const left = unsigned(typed.replace(LAST_WORD, "")).replace(COURTESY, " ").replace(HELLO, "").replace(NOW_FIRST, "$1").replace(NOW_AFTER, "$1").replace(/ +(?=[,.!?;])/g, "").replace(/([,;])(?:\s*,)+/g, "$1").replace(/(?<![.\s,!])[\s,.!]+$|^[\s,.!]+(?=[^\d])/g, "").replace(/ {2,}/g, " ");
  return /[\p{L}\p{N}]/u.test(left) ? left : typed;
};

/* Who's writing, and where from. It's never part of the order, whatever the name is. */

const CUSTOMER_FIRST = /^\s*(\p{Lu}[\p{L}\d'’&. ]{1,40}?)\s+[-–—:]+\s+(?=\d)/u;
const A_NAME = "\\p{L}(?:[\\p{L}’'-]|(?<=\\b(?:st|mr|mrs|ms|dr|jr|chef))\\.|\\.(?=\\p{L}))*";
/** What a request starts with, right after the name. */
const ASKS = "(?:i|we|id|i['’]?d|i['’]?m|we['’]?re|need|needs|want|wants|can|could|may|would|do|does|did|please|pls|looking|just|ordering|order|send|get|give|bring|with an order|how|is|are|what|whats|who|where|when|\\d+|hoping|checking|asking|calling|texting|wondering|wanted|have|any|got|again|(?:and|so) (?:i|we)|for (?:\\d|delivery|pickup))(?![\\p{L}’'])";
const ENDS_IN = "(?:cafe|café|cafeteria|coffee ?shop|restaurant|steak ?house|grill|grille|hotel|resort|inn|lodge|diner|deli|bistro|eatery|kitchen|catering|pizzeria|tavern|pub|lounge|club|buffet|market|mart|school|church|hospital|canteen|commissary|food ?truck|bar|shack|cantina|izakaya|plaza|company|store|shop)(?:['’]?s)?";
const JOINS = /^(?:and|or|but|no|not|without|with|for|at|in|on|to|of|from|by|only|just|the|a|an|our|my|your|their|his|her|this|that|these|those|some|any|every|each|another|other|different|need|want|please|plus|also|except|minus|instead|we|i|you|is|are|was|were|\d.*)$/i;
/** Words that start "this is ..." or "I'm ..." and aren't anyone's name. */
const NOT_NAMES = new Set(
  ("a an the my our your his her their its this that these those here there it all some any every each no not none never nothing so too very really pretty just only also still now then again always maybe probably actually about around for from to in on at with by of off out over up down under through past near after before until since if when what which who whose why how where because but and or nor yes yeah yep nope ok okay fine good great bad better best worse worst nice perfect awful terrible horrible gross nasty disgusting rubbish garbage trash stale moldy mouldy old new fresh hard soft dry wet cold hot warm sweet sour bitter bland weird wrong right true false sure " +
    "sorry afraid sad happy glad mad angry upset sick ill tired done finished set ready open closed gone back late early low short full empty busy broke broken cancelled canceled urgent important possible available allergic celiac coeliac vegan vegetarian halal kosher muslim diabetic pregnant intolerant sensitive interested hungry curious new here like looking trying calling ordering hosting planning having making opening wondering hoping needing wanting running going getting doing asking checking texting writing emailing starting catering cooking baking feeding serving selling buying thinking gonna gotta wanna kind sort more less most much many few enough time day today tonight tomorrow yesterday monday tuesday wednesday thursday friday saturday sunday weekly daily monthly " +
    "christmas easter thanksgiving order orders list message question request reorder repeat usual regular same big small large medium half whole extra cheap expensive free delivery pickup party birthday wedding fiesta chef cook baker owner manager buyer customer someone somebody anybody anyone everyone everybody something anything everything nobody us me we you they he she them one two three four five six seven eight nine ten first second last next both unacceptable ridiculous rancid spoiled expired burnt burned raw undercooked awesome amazing delicious yummy tasty pasty mushy soggy crumbly against anti rather pass pause stop quit cancel skip hold drop remove").split(" "),
);
const isName = (words: string, sure: boolean): boolean => {
  const said = words.trim().split(/ +/);
  if (!said.length || said.length > 3) return false;
  return said.every((w, i) => {
    const low = w.toLowerCase().replace(/[’'.]s?$/, ""), capital = /^\p{Lu}/u.test(w);
    if (NOT_NAMES.has(low) || new RegExp(`^(?:${NO})$`).test(low) || MORE_NO.test(low)) return /^(?:chef|cook|manager|owner)$/.test(low) && i === 0 && said.length > 1;
    // "It's brioche, 10 packs" is the bread. "This is Taro from Tumon" is a person.
    if (OUR_WORDS.has(low) || EVERYDAY.has(low) || LEAD_IN.has(low)) return sure || (capital && /^(?:taro|star|king|candy|ham|cherry|bun|frank)$/.test(low)) || /^(?:rye|grace|joy|rose|art|will|bill|mark|may|june|ginger|sage|dill|basil|olive|honey|herb|penny|don|dee|sandy|frank|tan|stan)$/.test(low);
    return capital || !/(?:[a-z]{3}ing|[a-z]{3}ed)$/.test(low);
  });
};
/** "Pika's Cafe", "Lone Star Steakhouse", or a short name nobody here sells: "Proa", "Hilton". */
const isPlace = (words: string): boolean => {
  const said = words.trim().replace(/^the /i, "").split(/ +/);
  if (said.length > 6 || said.slice(0, -1).some((w) => JOINS.test(w)) || JOINS.test(said.at(-1)!)) return false;
  if (new RegExp(`(?:^| )${ENDS_IN}$`, "iu").test(words.trim()) && said.length > 1) return true;
  return said.length < 5 && !said.some((w) => { const low = w.toLowerCase().replace(/['’]s$/, ""); return VOCABULARY.includes(single(low)) || VOCABULARY.includes(meant(single(low), false)) || OTHER.has(single(low)) || DESCRIBING.has(low); });
};
const PLACE_NAME = `(?:the )?(?:(?!${ASKS})(?:[\\p{L}\\d&’'-]|(?<=\\b(?:st|mr|mrs|ms|dr|jr|chef))\\.|\\.(?=\\p{L}))+)(?: +(?!${ASKS})(?:[\\p{L}\\d&’'-]|(?<=\\b(?:st|mr|mrs|ms|dr|jr|chef))\\.|\\.(?=\\p{L}))+){0,5}?`;
const PERSON = (more: number) => `${A_NAME}(?: +(?!${ASKS})(?!(?:here|from|with|at|of|over|calling)(?!\\p{L}))${A_NAME}){0,${more}}?`;
const FROM = `(?:(?:here|calling|writing|texting|ordering|over)? *(?:from|with|at|of|for|w/)) +(${PLACE_NAME})`;
const BREAK = `(?= *(?:[,;:!?\\n—–]|\\.(?!\\p{L})| -|$)| +${ASKS})[\\s,.;:!—–-]*(?:(?:and|so) (?=(?:i|we) ))?`;
const SAYS_WHO = new RegExp(`^([^\\p{L}\\p{N}]*)(?:this is|it['’]?s|it is|i['’]?m|i am|my name is|my name['’]?s|name is|name['’]?s|name:) +(${PERSON(2)})(?: +here)?(?: +${FROM})?${BREAK}`, "iu");
const NAME_HERE = new RegExp(`^([^\\p{L}\\p{N}]*)(${PERSON(1)}) +here(?: +${FROM})?${BREAK}`, "iu");
const NAME_FROM = new RegExp(`^([^\\p{L}\\p{N}]*)(${PERSON(1)}) +${FROM}${BREAK}`, "iu");
const FROM_FIRST = new RegExp(`^([^\\p{L}\\p{N}]*)(?:(?:we['’]?re|we are|i['’]?m|i am) )?${FROM}${BREAK}`, "iu");
const LAST_WHO = new RegExp(`(?<=[.!?\\n] *)(?:this is|it['’]?s|i['’]?m|i am|my name is|name is|name['’]?s) +(${PERSON(2)})(?: +${FROM})?[\\s.!]*$`, "iu");
/** "For Pika's Cafe", "at the Lone Star Steakhouse": the words before "cafe" are its name, and never a bread. */
const AT_PLACE = new RegExp(`(?<![\\p{L}\\p{N}])(for|from|with|at) (?:the )?((?:[\\p{L}\\d&’'.-]+ ){1,4}?${ENDS_IN})(?![\\p{L}\\p{N}’'])(?! ?(?:style|buns?|rolls?|breads?|toast)(?!\\p{L}))`, "giu");
/** What a place serves isn't its name: "buns for a burger shack". */
const SERVES = /^(?:(?:burgers?|hamburgers?|hot ?dogs?|hot|dogs?|sandwich(?:es)?|subs?|breakfast|brunch|lunch|dinner|pizza|taco|food|snack|coffee|school|church|hotel|small|new|little|local|family|big|busy|beach|fried|chicken|fish|seafood|salad|soup|bbq|grill(?:ed)?|cheese|french|garlic|egg|eggs|katsu|noodle|sushi|ramen) ?)+$/i;
function withoutWho(typed: string): string {
  // "Mosa's - 4 cs brioche", "Tumon Bay Mall - 12 brioche"
  // "4 cs pita, 2 cs brioche -Joe", "(Joe @ Proa)": a dash before a name isn't a minus.
  const signed = signature(typed);
  let t = (signed ? typed.slice(0, typed.length - signed.length) : typed).replace(CUSTOMER_FIRST, (all: string, name: string) => {
    const words = name.trim().split(/\s+/);
    const theirs = words.length === 1 ? /['’]s$/.test(name.trim()) : words.every((w) => /^[\p{Lu}&\d]/u.test(w)) && words.some((w) => w.length > 2 && !EVERYDAY.has(w.toLowerCase()));
    return theirs && (!namesBread(name) || new RegExp(`${ENDS_IN}$`, "iu").test(name.trim())) && !/\b(?:no|not|never|cancel\w*|skip\w*|without|except\w*|minus|hold|drop\w*|stop\w*|remove\w*|out|less|spoil\w*|return\w*|refus\w*|mold\w*|reject\w*)\b/i.test(name) ? "" : all;
  });
  const health = (said: string) => dietRequest(said, { names: PRINTED_NAMES }) !== null || FOR_HEALTH.test(foldWell(said));
  // "I'm Star, 10 pullman" and "this is Pita, need 10 pullman" can only be people.
  t = t.replace(SAYS_WHO, (all: string, before: string, name: string, place: string | undefined, at: number, whole: string) => (isName(name, /\bname\b|^\W*i['’]?\s?a?m\b/i.test(all) || !!place || (/^\W*this is\b/i.test(all) && /^\W*(?:i|we|need|want|can|could|may)\b/i.test(whole.slice(at + all.length)))) && (!place || isPlace(place)) && !health(all) ? before : all));
  // "Star here, need 10 pullman"
  if (t === typed) t = t.replace(NAME_HERE, (all: string, before: string, name: string, place: string | undefined) => (isName(name, false) && (!place || isPlace(place)) && !health(all) ? before : all));
  if (t === typed) t = t.replace(NAME_FROM, (all: string, before: string, name: string, place: string) => (isName(name, false) && isPlace(place) && (/^\p{Lu}/u.test(name) || new RegExp(`${ENDS_IN}$`, "iu").test(place.trim())) && !health(all) ? before : all));
  if (t === typed) t = t.replace(FROM_FIRST, (all: string, before: string, place: string) => (isPlace(place) && new RegExp(`${ENDS_IN}$`, "iu").test(place.trim()) && !SERVES.test(place.trim()) && !health(all) ? before : all));
  t = t.replace(LAST_WHO, (all: string, name: string, place: string | undefined) => (/^\p{Lu}/u.test(name) && isName(name, false) && (!place || isPlace(place)) && !health(all) ? "" : all));
  t = t.replace(AT_PLACE, (all: string, prep: string, place: string) => {
    const words = place.split(" ").slice(0, -1);
    if (words.some((w) => JOINS.test(w)) || SERVES.test(words.join(" ")) || /\bamerican baker/i.test(place) || health(place)) return all;
    return /for/i.test(prep) ? "for our restaurant" : " ";
  });
  return /[\p{L}\p{N}]/u.test(t) ? t : typed;
}

const DROPS = "(cancel|nix|scratch|hold|drop|skip|ditch|scrap|cut|lose)", KEEPS = "(keep|double(?: up on)?|leave in|stick with|send(?: (?:me|us))?|add)";
/** Beside each other these are two kinds of bread, and by itself "no wheat" may be about an allergy. */
const WHEAT_OR_WHITE = "(?:whole ?)?wheat|white";
const AMOUNT_OF = "(?:(?:\\d+|an?|some|one|two|three|four|five|six|eight|ten|twelve)(?: ?(?:cases?|cs|packs?|bags?|loa(?:f|ves)|dozen|doz))?(?: of)? )?";
const JUST_KIND = new RegExp(`^(${AMOUNT_OF})(${WHEAT_OR_WHITE})(?: ones?)?$`, "i");
/** "10 white" is ten white loaves. */
const asKind = (what: string) => what.trim().replace(JUST_KIND, "$1$2 bread");
/** "Hold the white, double the texas toast": they want a white bread by name, so "the white" is the plain Pullman. */
const isWhite = (kept: string) => {
  const its = covered(foldWell(kept.replace(/ (?:please|pls)$/i, "")));
  return Boolean(its?.breads.length && its.words.some((w) => NAMES.has(w)) && its.breads.some((b) => TRAITS.white!(b)));
};
const leaveOff = (what: string, beside: string) => (new RegExp(`^(?:${WHEAT_OR_WHITE})(?: ones?)?$`, "i").test(what.trim()) ? (/white/i.test(what) && isWhite(beside) ? "no white pullman" : `cancel the ${what.trim()}`) : `no ${what}`);
const isOurs = (what: string) => Boolean(covered(foldWell(what.replace(/ (?:please|pls)$/i, "")))?.breads.length);
/** "Send" and "add" go with a "hold" or a "drop" only when it's a bread that's held: "drop 5 pita at the back, send the bill". */
const isSwap = (drop: string, keep: string, what: string, kept: string) => !/^(?:send|add)/i.test(keep) || (isOurs(what) && !(/^(?:hold|drop)$/i.test(drop) && /^(?:\d+(?! ?-?(?:oz|ounces?|inch))|an? |some )/i.test(what)) && !/\b(?:bill|invoice|quote|receipt)\b/i.test(kept));
const dropThenKeep = (all: string, drop: string, what: string, keep: string, kind: string | undefined, at: number, whole: string) => (isSwap(drop, keep, what, "") ? ` , ${leaveOff(what, /^[^,;.!?()\n:]*/.exec(whole.slice(at + all.length))![0])} ; need ${kind ? asKind(kind) : ""}` : all);
const keepThenDrop = (all: string, keep: string, kept: string, drop: string, what: string) => (isSwap(drop, keep, what, kept) ? ` need ${asKind(kept)} ; ${leaveOff(what, kept)} ; ` : all);
/** They have enough of the first. What comes after "just", or alone after the comma, is what they want. */
const enoughOf = (all: string, rest: string) => {
  const cut = /\s*,\s*|\s+(?=(?:just|only|but|need|send|give|get|want|please|pls)\b)/i.exec(rest), next = cut ? rest.slice(cut.index + cut[0].length) : "";
  const what = (cut ? rest.slice(0, cut.index) : rest).replace(/ (?:for now|for today|today|right now|at the moment|this (?:week|time|month)|thanks|thank you)$/i, "").replace(/ and | ?& ?/gi, " or ");
  if (!what.split(/ or /i).every(isOurs)) return all;
  // "We're good on pita, focaccia and brioche" is one list.
  if (next && !/^(?:(?:and|please|pls|so) )*(?:just|only|but|need|send|give|get|want|we|i)\b/i.test(next) && /,|\b(?:and|or|nor)\b|&/i.test(next)) return ` , no ${what}, ${next}`;
  const [, before = "", item = next] = /^((?:(?:and|but|so|please|pls|just|only|need|send|give|get|want|us|me|the|some) )*)(.*)$/i.exec(next) ?? [];
  return ` , ${what.split(/ or /i).map((w) => leaveOff(w, item)).join(" ; ")} ; ${before}${asKind(item)}`;
};

const LATER = "(?:(?:for )?(?:the )?next (?:week|month|time|order|year)|later(?: on)?(?: this (?:week|month))?)", NOW = "(?:right now|for now|now|today|this (?:week|time|order))";
const bare = (what: string) => what.trim().replace(/^(?:(?:hi|hello|hey|please|pls|can|could|i|we|you|need|want|get|send|give|us|me|the|some|have|like|will|take|just)\b[\s,]*)+/i, "");
/** Only for wheat and white. Beside a bread's own name, "instead" is already read. */
const notButInstead = (all: string, not: string, wanted: string) => (JUST_KIND.test(bare(not)) || JUST_KIND.test(bare(wanted)) ? (isOurs(bare(not)) && isOurs(withoutAmount(bare(wanted))) ? ` ${leaveOff(bare(not), withoutAmount(bare(wanted)))} ; need ${asKind(bare(wanted))} ` : all) : all);
/** "Wheat(no) white(yes)", "pita (yes), brioche (no)" */
const TICKED = /(?:\b(?:and|but)\s+)?([^,;()\n]*[^,;()\s])\s*\((no|yes)\)\s*[,;]?/gi;
const ticked = (all: string) => {
  const each = [...all.matchAll(TICKED)], yes = each.find((m) => /yes/i.test(m[2]!));
  if (!yes || !each.some((m) => /no/i.test(m[2]!))) return all;
  return all.replace(TICKED, (_, what: string, say: string) => (/yes/i.test(say) ? ` ; need ${asKind(bare(what))} ` : ` ; ${leaveOff(bare(what), bare(yes[1]!))} `));
};
const withoutAmount = (what: string) => what.replace(new RegExp(`^${AMOUNT_OF}`, "i"), "");
/** One is for now and the other isn't. "10 white next week" is an order of its own. */
const nowNotLater = (all: string, now: string, later: string) => {
  const [wanted, not] = [bare(now), bare(later)];
  if (JUST_KIND.test(not) && JUST_KIND.test(wanted) && withoutAmount(not) !== not) return ` need ${asKind(not)} , ${asKind(wanted)} `;
  return withoutAmount(not) === not && isOurs(not) && isOurs(withoutAmount(wanted)) ? ` ${leaveOff(not, withoutAmount(wanted))} ; need ${asKind(wanted)} ` : all;
};

/** Both are breads here: the first is turned down, and the second is what they want. */
const onlySecond = (all: string, not: string, wanted: string) => {
  const [no, yes] = [withoutAmount(bare(not)), bare(wanted)];
  return isOurs(no) && isOurs(withoutAmount(yes)) ? ` ${leaveOff(no, withoutAmount(yes))} ; need ${asKind(yes)} ` : all;
};
/** Both are wanted. */
const bothOf = (all: string, a: string, b: string) => (isOurs(withoutAmount(bare(a))) && isOurs(withoutAmount(bare(b))) ? ` need ${asKind(bare(a))} , ${asKind(bare(b))} ` : all);
/** "Focaccia if no pita" takes either. "Rolls if no wheat" and "buns if no seeds" are about what's in them. */
const eitherOf = (all: string, wanted: string, out: string) => {
  const named = covered(foldWell(withoutAmount(bare(out))))?.words.some((w) => (NAMES.has(w) || KINDS.has(w)) && !FLAVORS.has(w)) ?? false;
  return named || (JUST_KIND.test(bare(wanted)) && JUST_KIND.test(bare(out))) ? bothOf(all, wanted, out) : all;
};
/** "Pita can wait, focaccia 5 cs Friday": the first is turned down, and the clause after it says what they want. */
const notThisOne = (all: string, not: string, next: string) => {
  const no = withoutAmount(bare(not)), wanted = next.replace(new RegExp(`^(\\s*(?:(?:need|want|get|send|give me|just|please|only|but|and|i|we) )*${AMOUNT_OF}(?:${WHEAT_OR_WHITE}))(?= \\d| (?:for|by|on|please|pls|today|now|this)\\b|\\s*$)`, "i"), "$1 bread");
  return isOurs(no) && (namesBread(next) || wanted !== next) ? ` ${leaveOff(no, withoutAmount(bare(next)))} ; ${wanted}` : all;
};
/** "Wheat - 2, white - 0, brioche - 3": nought is a no. */
const COUNTED = /^\s*(\p{L}[\p{L} '’]*?)\s*[-–—:=x]?\s*(\d+)(\s*(?:cases?|cs|packs?|bags?|loaves|dozen|doz))?\s*$/iu;
const noughts = (all: string) => {
  const each = all.split(/[,;\n]/).filter((x) => x.trim()).map((x) => COUNTED.exec(x));
  if (each.length < 2 || !each.every((m) => m && isOurs(bare(m[1]!))) || !each.some((m) => Number(m![2]) === 0) || each.every((m) => Number(m![2]) === 0)) return all;
  const wanted = each.filter((m) => Number(m![2]) > 0).map((m) => bare(m![1]!));
  return each.map((m) => (Number(m![2]) > 0 ? `${m![2]}${m![3] ?? ""} ${asKind(bare(m![1]!))}` : leaveOff(bare(m![1]!), wanted.find(isWhite) ?? ""))).join(" ; ");
};
/** "No buns, just hot dog buns" is the hot dog buns. Two names for one bread can't be told. */
const oneOfThem = (all: string, kind: string, one: string) => {
  const every = covered(foldWell(bare(kind)))?.breads ?? [], its = covered(foldWell(withoutAmount(bare(one)).replace(/ (?:please|pls)$/i, "")))?.breads ?? [];
  const name = (what: string) => foldWell(withoutAmount(bare(what))).split(" ").filter((w) => !KINDS.has(w) && !/^(?:buns?|rolls?|breads?|lo(?:af|aves)|pies?)$/.test(w)).join(" ");
  // "No brioche, just brioche buns" says both. A hot dog isn't its bun.
  if (name(kind) && name(kind) === name(one)) return its.length && !/^(?:hot ?dog|hamburger|burger)s?$/i.test(bare(kind)) ? ` no ${bare(kind)} ` : all;
  return its.length > 0 && its.length < every.length && its.every((b) => every.includes(b)) ? ` need ${bare(one)}` : all;
};
/** "Swap our wheat hot dog buns for the white" is about the white hot dog buns. */
const swapFor = (all: string, not: string, wanted: string) => (/\b(?:wheat|white)\b/i.test(not) && !JUST_KIND.test(bare(not)) && JUST_KIND.test(bare(wanted)) ? all : notButInstead(all, not, wanted));
/** "You have no wheat?" may be about an allergy, and so may "you have no seeds?". */
const askFor = (all: string, what: string) => (isOurs(bare(what)) && !/^(?:seeds?|sesame)$/i.test(bare(what)) && !(/^\W*(?:(?:so|wait|hey|hi) ,?\s*)*(?:you|u|yall)\b/i.test(all) && /^(?:whole ?)?wheat$/i.test(bare(what))) ? ` do you have ${asKind(bare(what))} ` : all);
const LAST = "(?:(?:last|the other) (?:time|week|month|order|day)|yesterday|previously)", THIS = "(?:this (?:time|week|month|order)|today|now)", HAD = "(?:(?:i|we) )?(?:(?:had|got|ordered|bought|used|did|was|were) )?";
const PEOPLE = "(?:(?:the|our|my) )?(?:customers?|guests?|clients?|kids|people|diners|family|staff|they|nobody|no ?one)", DISLIKE = "(?:don['’]?t|do not|doesn['’]?t|won['’]?t|never|didn['’]?t)? ?(?:really )?(?:likes?|buys?|eats?|wants?|orders?|touch(?:es)?|cares? for)";

type Plainer = string | ((all: string) => string) | typeof notButInstead | typeof dropThenKeep | typeof keepThenDrop | typeof enoughOf;
/** Ordinary ways to ask that hold a word the search would take for a "no". Each says the same thing without it. */
const SAID_PLAINLY: [RegExp, Plainer][] = [
  [/(?<![\p{L}\p{N}])['’]?cept\b/giu, "except"],
  // "240z" and "24z" are 24 oz
  [/(?<![\d.])(\d{2,})0z\b/gi, "$1 oz"],
  [/(?<![\d.])(\d+) ?z\b/gi, "$1 oz"],
  // "Need sum pita 4 da weekend"
  [/(?<=\b(?:need|want|get|send|have|got|gimme|order) (?:me |us )?)sum (?=\p{L})/giu, "some "],
  [/\b(?:4|for) da (?=\p{L})/giu, "for the "],
  // "Pita, please don't be late", "pita fresh, never frozen"
  [/\s*[,;.!]?\s*\b(?:(?:and|but|please|pls) )*(?:don['’]?t|do not|never) (?:be|come|arrive|show up) (?:too )?late(?: (?:again|please|pls|this time|today|thanks))*(?=\s*(?:[,;.!?\n]|$))/gi, " "],
  [/\bfresh\s*,?\s*(?:and )?(?:never|not) frozen\b/gi, "fresh"],
  // "We don't have any more pita can we get 3 cases"
  [new RegExp(`(?<=^\\s*|[,;.!?\\n]\\s*)(?:i|we) (?:(?:don['’]?t|do not) have any|have no|got no)(?: more)? ${UP_TO}(?: left)?\\s*[,;.]?\\s+(?=(?:can|could|may) (?:i|we) (?:please )?(?:get|have|order) (?:\\d|some|more|an? ))`, "giu"), "we need $1, "],
  [new RegExp(`(?<=^\\s*|[,;.\\n]\\s*)((?:(?:need|want|get|send|i|we|please) )*${AMOUNT_OF}(?:${WHEAT_OR_WHITE})) fresh${ENDS}`, "giu"), "$1 bread fresh"],
  // "Swap white in for the wheat", "swap in white for wheat", "swap 2 cs pita for 3 cs focaccia"
  [new RegExp(`(?<![\\p{L}\\p{N}])(?<!\\b(?:don['’]?t|do not|not|never|no need to|you|they|u) )(?:swap|switch|sub|substitute|trade|change|put|bring|send) (?:in (?:the |some )?${UP_TO}|(?:the |some )?${UP_TO} in) (?:for|instead of|in place of) (?:the |my |our )?${UP_TO}(?: please| pls)?${ENDS}`, "giu"), (all: string, a: string | undefined, b: string | undefined, not: string) => onlySecond(all, not, (a ?? b)!)],
  [new RegExp(`(?<![\\p{L}\\p{N}])(?<!\\b(?:don['’]?t|do not|not|never|no need to|you|they|u) )(?:swap|switch|trade|exchange|replace|change)(?: out)? (?=(?:the |my |our )?(?:\\d|an? ))${UP_TO} (?:for|with|to) ${UP_TO}(?: please| pls)?${ENDS}`, "giu"), onlySecond],
  // "Swap pita for white", "sub pita with wheat", "sub wheat for pita"
  [new RegExp(`(?<![\\p{L}\\p{N}])(?<!\\b(?:don['’]?t|do not|not|never|no need to|you|they|u) )(?:swap|switch|trade|exchange|replace|change)(?: out)? (?:the |my |our )?${UP_TO} (?:for|with|to) (?:the |some )?${UP_TO}(?: please| pls)?${ENDS}`, "giu"), swapFor],
  [new RegExp(`(?<![\\p{L}\\p{N}])(?<!\\b(?:don['’]?t|do not|not|never|no need to|you|they|u) )(?:sub|substitute) (?:the |my |our )?${UP_TO} with (?:the |some )?${UP_TO}(?: please| pls)?${ENDS}`, "giu"), swapFor],
  [new RegExp(`(?<![\\p{L}\\p{N}])(?<!\\b(?:don['’]?t|do not|not|never|no need to|you|they|u) )(?:sub|substitute) (?:the |some )?${UP_TO} for (?:the |my |our )?${UP_TO}(?: please| pls)?${ENDS}`, "giu"), (all: string, wanted: string, not: string) => swapFor(all, not, wanted)],
  // "Already have pita. Looking for white", "pita is a no this week, 3 cs wheat"
  [new RegExp(`(?<=^\\s*|[;.\\n]\\s*)(?:(?:i|we)(?:['’]ve)? )?already (?:have|got) (?:the |some |enough )?${UP_TO}\\s*[,;.\\n]\\s*(?:(?:i['’]?m|we['’]?re|i|we|just|but|so) )*(?:looking for|need|want|get|send) (?:some )?${UP_TO}(?: please| pls)?${ENDS}`, "giu"), notButInstead],
  [new RegExp(`(?<=^\\s*|[;.\\n]\\s*)${UP_TO} (?:is|are) a no(?: (?:this (?:week|time|order)|today|for now))?\\s*[,;.\\n]\\s*${UP_TO}(?: please| pls)?${ENDS}`, "giu"), notButInstead],
  // "Wheat - 2, white - 0, brioche - 3"
  [/^[^]*\p{L}\s*[-–—:=x]?\s*0+(?:\s*(?:cases?|cs|packs?|bags?|loaves|dozen|doz))?\s*(?:[,;\n][^]*)?$/iu, noughts],
  // "2 cs wheat, scratch the wheat, get white instead"
  [new RegExp(`(?<=^\\s*|[,;.\\n]\\s*)${UP_TO}\\s*[,;.\\n]\\s*(?:(?:actually|wait|oh|oops|no|sorry) ,?\\s*)*(?:scratch|cancel|forget|drop|skip|nix|scrap|lose|remove) (?:the |that |those )?${UP_TO}\\s*[,;.\\n]\\s*(?:(?:and|just|please|pls) )*(?:get|send|give me|need|want|do|make it|make that)? ?${UP_TO}(?: instead)?(?: please| pls)?${ENDS}`, "giu"), (all: string, had: string, not: string, wanted: string) => (foldWell(withoutAmount(bare(had))) === foldWell(withoutAmount(bare(not))) ? onlySecond(all, not, wanted) : all)],
  // "Not wheat but white"
  [new RegExp(`(?<![\\p{L}\\p{N}])not (?:the |any )?${UP_TO}\\s*,?\\s+but (?:rather |the |some |just )*${UP_TO}(?: please| pls)?${ENDS}`, "giu"), onlySecond],
  // "You have no white?", "why is there no white", "how come no white"
  [new RegExp(`(?<=^\\s*|[,;.!?\\n]\\s*)(?:(?:so|wait|hey|hi) ,?\\s*)*(?:you|u|yall|you guys) (?:guys )?(?:have no|got no|(?:don['’]?t|do not) (?:have|carry|sell|make|got)(?: any)?) (?:more )?${UP_TO}(?: anymore| today| left)?\\s*(?=\\?)`, "giu"), askFor],
  [new RegExp(`(?<=^\\s*|[,;.!?\\n]\\s*)(?:(?:so|wait|hey|hi) ,?\\s*)*(?:(?:why|how come) (?:(?:is|are) there |(?:do |don['’]?t )?(?:you|u) (?:guys )?(?:have |got |sell |carry |make )?|there(?:['’]?s| is| are) |(?:you|u)(?:['’]ve)? )?(?:no|not any|any)) (?:more )?${UP_TO}(?: anymore| today| left)?${ENDS}`, "giu"), askFor],
  [new RegExp(`(?<=^\\s*|[,;.!?\\n]\\s*)(?:why|how come) (?:don['’]?t|do not) (?:you|u|yall) (?:guys )?(?:have|carry|sell|make|bake|got) (?:any |the )?${UP_TO}(?: (?:anymore|any more|today))?${ENDS}`, "giu"), askFor],
  [new RegExp(`(?<=^\\s*|[,;.!?\\n]\\s*)(?:how come|why) (?:you|u|yall) (?:guys )?(?:don['’]?t|do not) (?:have|carry|sell|make|bake|got) (?:any |the )?${UP_TO}(?: (?:anymore|any more|today))?${ENDS}`, "giu"), askFor],
  // "Japanese pullman but only the uncut one", "instead of the large pan de leche can you do the small"
  [/\s*,?\s*\bbut (?:only|just) the (uncut|unsliced|sliced|regular|small|large|\d+ ?-?oz)(?: (?:ones?|kind|size))?(?=\s*(?:[,;.!?\n]|$))/giu, " $1"],
  [new RegExp(`\\binstead of (?:the |a |our )?(large|small|regular|big) ${UP_TO}\\s*,? (?:can|could|may|will) (?:you|u|we|i) (?:please )?(?:do|get|have|send|give (?:me|us)) (?:the |a )?(small|large|regular|big)(?: (?:ones?|size))?${ENDS}`, "giu"), "$3 $2"],
  // "And whatever rolls you got fresh today"
  [/\bwhatever ((?:sweet )?(?:buns?|rolls?|muffins?|loa(?:f|ves)|breads?|pies?)) (?:you|u|yall)(?:['’]ve)? (?:have|got)(?: (?:left|fresh|ready|today|on hand|in stock))*(?=\s*(?:[,;.!?\n]|$))/giu, "any $1"],
  // "No buns, just hot dog buns"
  [new RegExp(`(?<=^\\s*|[;.\\n]\\s*)no (?:other )?${UP_TO}\\s*[,;.]?\\s+(?:but )?(?:just|only) (?:the |some )?${UP_TO}${ENDS}`, "giu"), oneOfThem],
  // "Wheat(no) white(yes)"
  [/^[^]*\p{L}\s*\((?:no|yes)\)[^]*\p{L}\s*\((?:no|yes)\)[^]*$/iu, ticked],
  // "No wheat, white instead"
  [new RegExp(`(?<![\\p{L}\\p{N}])(?:no|not|skip|(?:i |we )?(?:don['’]?t|do not) (?:want|need|send)) (?:the |any )?${UP_TO}(?:\\s*[,;.\\n]\\s*|\\s+[-–—]\\s+|\\s+(?=(?:${WHEAT_OR_WHITE})\\b))(?:(?:but|and|just|please|need|send|give me|want) )*(?:the |some )?${UP_TO} instead(?: please| pls)?${ENDS}`, "giu"), notButInstead],
  // "Wheat: no white: yes", "white yes wheat no"
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*${UP_TO}\\s*[:=-]?\\s*\\bno\\b\\s*[,;.]?\\s*(?:(?:and|but) )?${UP_TO}\\s*[:=-]?\\s*\\byes\\b${ENDS}`, "giu"), notButInstead],
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*${UP_TO}\\s*[:=-]?\\s*\\byes\\b\\s*[,;.]?\\s*(?:(?:and|but) )?${UP_TO}\\s*[:=-]?\\s*\\bno\\b${ENDS}`, "giu"), (all: string, wanted: string, not: string) => notButInstead(all, not, wanted)],
  // "White next week, wheat now", "wheat now, white next week"
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*${UP_TO} ${LATER}(?:\\s*[,;.\\n]\\s*|\\s+)(?:(?:and|but|then) )?${UP_TO} ${NOW}(?: please| pls)?${ENDS}`, "giu"), (all: string, later: string, now: string) => nowNotLater(all, now, later)],
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*${UP_TO} ${NOW}(?:\\s*[,;.\\n]\\s*|\\s+)(?:(?:and|but|then) )?${UP_TO} ${LATER}(?: please| pls)?${ENDS}`, "giu"), nowNotLater],
  // "Wheat pullman out, white pullman in"
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*${UP_TO} out\\s*[,;]?\\s+(?:and )?${UP_TO} in(?: please| pls)?${ENDS}`, "giu"), (all: string, out: string, wanted: string) => nowNotLater(all, wanted, out)],
  // "Raisin roll 3, spanish roll 6, nothing else"
  [/,\s*(?:and )?nothing else(?: please| pls| thanks| thank you)?[\s.!]*$/gi, ""],
  // "Last time pita, this time focaccia", "pita last time, focaccia this time"
  [new RegExp(`(?<![\\p{L}\\p{N}])${LAST},? ${HAD}${UP_TO}\\s*[,;.\\n]\\s*(?:(?:and|but|so) )?${THIS},? ${UP_TO}(?: please| pls)?${ENDS}`, "giu"), onlySecond],
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*${UP_TO} ${LAST}\\s*[,;.\\n]\\s*(?:(?:and|but|so) )?${UP_TO} ${THIS}(?: please| pls)?${ENDS}`, "giu"), onlySecond],
  // "Besides pita we also need focaccia". "Besides pita, what do you have" is a no.
  [new RegExp(`(?<![\\p{L}\\p{N}])(?:besides|in addition to|on top of|aside from|apart from) (?:the |our |my )?${UP_TO}\\s*,?\\s+(?:i|we)(?:['’]ll| will)? (?:also |still )(?:need|want|get|take) ${UP_TO}(?: too| also| as well)?(?: please| pls)?${ENDS}`, "giu"), bothOf],
  [new RegExp(`(?<![\\p{L}\\p{N}])(?:besides|in addition to|on top of|aside from|apart from) (?:the |our |my )?${UP_TO}\\s*,?\\s+(?:i|we)(?:['’]ll| will)? (?:need|want|get|take) ${UP_TO} (?:too|also|as well)(?: please| pls)?${ENDS}`, "giu"), bothOf],
  // "Don't include pita with my focaccia"
  [new RegExp(`(?<![\\p{L}\\p{N}])(?:do not|don['’]?t) (?:include|put|add|pack|send|throw in) (?:the |any )?${UP_TO} (?:with|in) (?:the|my|our) ${UP_TO}(?: order)?${ENDS}`, "giu"), onlySecond],
  // "Pita if you have it, if not focaccia", "focaccia if no pita"
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*${UP_TO} if (?:you|u) (?:have|got) (?:it|them|any|some)\\s*[,;.]?\\s*(?:(?:and|or|but) )?(?:if not|otherwise|or else|or),? (?:then )?${UP_TO}(?: please| pls)?${ENDS}`, "giu"), bothOf],
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*${UP_TO} if (?:there(?:['’]?s| is| are) |(?:you|u) (?:have|got) )?no (?:more )?${UP_TO}(?: left)?(?: please| pls)?${ENDS}`, "giu"), eitherOf],
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*if (?:there(?:['’]?s| is| are) |(?:you|u) (?:have|got) )?no (?:more )?${UP_TO}(?: left)?(?:\\s*,\\s*(?:then )?| then )${UP_TO}(?: please| pls)?${ENDS}`, "giu"), (all: string, out: string, wanted: string) => eitherOf(all, wanted, out)],
  // "The customers don't like pita, send focaccia", "nobody buys pita, send focaccia"
  [new RegExp(`(?<![\\p{L}\\p{N}])(${PEOPLE}) (${DISLIKE}) (?:the |our |any )?${UP_TO}(?:\\s*[,;.\\n]\\s*|\\s+)(?:(?:so|and|but|just|please) )*(?:send|need|get|give me|we need|i need|want) ${UP_TO}(?: please| pls| instead)*${ENDS}`, "giu"), (all: string, who: string, how: string, not: string, wanted: string) => (/^(?:nobody|no ?one)$/i.test(who) !== /(?:n['’]?t|not|never)\b/i.test(how) ? onlySecond(all, not, wanted) : all)],
  // "Other buns than brioche", "another kind than pita", "any other bread than Pullman"
  [/(?<![\p{L}\p{N}])(?:(?:any|some|the|your|all|an) )?(?:other|another) ((?:\p{L}+ )?)(breads?|buns?|rolls?|muffins?|loa(?:f|ves)|pies?|items?|products?|things?|ones?|kinds?|types?|sorts?|flavou?rs?|varieties|options?)(?: of (?:breads?|items?|products?))? (?:than|besides|other than|aside from|apart from|but|except(?: for)?)(?= (?:\p{L}|\d))/giu, (_: string, before: string, what: string) => (/^(?:bun|roll|muffin|loa|pie)/i.test(what) ? `any ${before}${what} except` : `any ${before}bread except`)],
  // "Pita, no longer needed. 5 cs focaccia"
  [new RegExp(`(?<=(?:^|[.;!?\\n])\\s*)${UP_TO}\\s*,?\\s*(?:is |are )?(?:no longer|not) (?:needed|wanted|required|necessary)\\s*[,;.\\n]\\s*(?=(?:\\d|need|want|just|send|get))${UP_TO}(?: please| pls)?${ENDS}`, "giu"), notButInstead],
  [new RegExp(`(?<=(?:^|[.;!?\\n])\\s*)${UP_TO}\\s*,\\s*(?:is |are )?no longer (?:needed|wanted|required|necessary)${ENDS}`, "giu"), (all: string, what: string) => (isOurs(withoutAmount(bare(what))) ? ` no ${withoutAmount(bare(what))} ; ` : all)],
  // "Yes to white, no to pita", "switch from pita to wheat", "send wheat. Not the pita one"
  [new RegExp(`(?<![\\p{L}\\p{N}])yes to ${UP_TO}\\s*[,;.]?\\s*(?:(?:and|but) )?no to ${UP_TO}${ENDS}`, "giu"), (all: string, wanted: string, not: string) => notButInstead(all, not, wanted)],
  [new RegExp(`(?<![\\p{L}\\p{N}])(?:switch|change|switching|changing) (?:us |me |it )?from ${UP_TO} to ${UP_TO}(?: please| pls)?${ENDS}`, "giu"), notButInstead],
  [new RegExp(`(?<=^\\s*)${UP_TO}\\s*[,;.]\\s*not (?:the |any )?${UP_TO} ones?${ENDS}`, "giu"), (all: string, wanted: string, not: string) => (JUST_KIND.test(bare(wanted)) ? notButInstead(all, not, wanted) : all)],
  // "Just 2 cs pita and 1 white"
  [new RegExp(`(?<![\\p{L}\\p{N}])((?:just|only) \\d+(?: ?(?:cases?|cs|packs?|bags?|loa(?:f|ves)))?(?: of)? (?:${WHEAT_OR_WHITE}))(?= (?:and|&) \\d)`, "giu"), "$1 bread"],
  [new RegExp(`(?<![\\p{L}\\p{N}])((?:just|only) \\d[^;.!?()\\n]*? and \\d+(?: ?(?:cases?|cs|packs?|bags?|loa(?:f|ves)))?(?: of)? (?:${WHEAT_OR_WHITE}))${ENDS}`, "giu"), "$1 bread"],
  // "5 cs focaccia. Pita later", "5 cs focaccia, pita next week". "Pita, focaccia next week" is both, next week.
  [new RegExp(`(?<=(?:^|[,.;!?\\n])\\s*)${UP_TO}\\s*[.;\\n]\\s*(?:(?:and|but|then) )?${UP_TO} ${LATER}(?: please| pls)?${ENDS}`, "giu"), nowNotLater],
  [new RegExp(`(?<=(?:^|[,.;!?\\n])\\s*)(?=(?:(?:need|want|get|send|i|we|just|please|pls) )*(?:\\d|an? ))${UP_TO}\\s*,\\s*(?:(?:and|but|then) )?${UP_TO} ${LATER}(?: please| pls)?${ENDS}`, "giu"), nowNotLater],
  // "We got pita last week so this week only focaccia"
  [new RegExp(`(?<![\\p{L}\\p{N}])(?:(?:i|we) )?(?:had|got|ordered|bought|did) ${UP_TO} ${LAST}(?:\\s*[,;.\\n]\\s*|\\s+)(?:(?:and|but|so|then) )?(?=(?:${THIS}|only|just|need|want|(?:i|we) (?:need|want|only|just))\\b)(?:${THIS},? )?(?:(?:it['’]?s|i|we|only|just|need|want) )*${UP_TO}(?: ${THIS})?(?: please| pls)?${ENDS}`, "giu"), onlySecond],
  // "Got pita, wanted focaccia", "you sent pita, we ordered focaccia"
  [new RegExp(`(?<![\\p{L}\\p{N}])(?:(?:you|u|i|we|they) )?(?:got|received|sent|delivered|brought|gave (?:me|us)) (?:me |us )?(?:the )?${UP_TO}(?:\\s*[,;.\\n]\\s*|\\s+)(?:(?:and|but) )?(?:(?:i|we) )?(?:wanted|ordered|asked for|needed) (?:the )?${UP_TO}(?: please| pls)?${ENDS}`, "giu"), onlySecond],
  // "Don't want to run out of pita this weekend"
  [/(?<![\p{L}\p{N}])(?:(?:i|we) )?(?:(?:really|just|also) )?(?:don['’]?t|do not|can['’]?t|cannot|can not|never|would hate to|hate to) (?:(?:want|like|need|afford) to )?(?:run|be|get|end up) (?:out of|low on|short (?:on|of)|without) (?=\p{L})/giu, " need "],
  // "No problem if out of pita, 2 cs focaccia is fine"
  [new RegExp(`(?<![\\p{L}\\p{N}])(?:no (?:problem|worries|biggie|big deal)|(?:it['’]?s |that['’]?s )?(?:ok|okay|fine|alright|all good)) if (?:you['’]?re |your |you are |ur |u r )?(?:all )?(?:out of|sold out of|short on|missing) (?:the )?${UP_TO}\\s*[,;.]\\s*(?:then )?${UP_TO} (?:is|are|works?|will do|will work|would be|['’]s)(?: (?:just |also |totally )?(?:fine|ok|okay|good|great|enough|alright))?(?: too| instead)?${ENDS}`, "giu"), onlySecond],
  // "Pita, no focaccia, plus croutons and brioche"
  [new RegExp(`(?<=(?:^|[,;.\\n]|\\b(?:but|and))\\s*)((?:no|not|without|skip|minus|leave out) (?:the |any )?${UP_TO})\\s*,\\s*(?:and )?(?:plus|also|add)(?: also)? (?=\\p{L}|\\d)`, "giu"), "$1 ; need "],
  // "Wheat exclude Sungrain" is "wheat except Sungrain".
  [new RegExp(`^${UP_TO} exclude (?=\\p{L}|\\d)`, "iu"), (all: string, what: string) => (isOurs(withoutAmount(bare(what))) ? `${what} except ` : all)],
  // "2 cs wheat. No pullman"
  [new RegExp(`^(\\s*${AMOUNT_OF}(?:${WHEAT_OR_WHITE}))\\s*[.;\\n]\\s*(?:please )?(?:no|skip|not|leave out|without) (?:the |any )?${UP_TO}${ENDS}`, "giu"), (all: string, wanted: string, not: string) => onlySecond(all, not, wanted)],
  // "Cancel the pita keep the brioche", "hold the wheat, double the white", and the other way round
  [new RegExp(`\\b${DROPS} (?:the |my |our )?${UP_TO}\\s*[,;.]?\\s+(?:and |but )?${KEEPS} (?:the |my |our )?(?=\\p{L}|\\d)(?:(${WHEAT_OR_WHITE})(?: ones?)?${ENDS})?`, "giu"), dropThenKeep],
  [new RegExp(`\\b${KEEPS} (?:the |my |our )?${UP_TO}\\s*[,;.]?\\s+(?:and |but )?${DROPS} (?:the |my |our )?${UP_TO}${ENDS}`, "giu"), keepThenDrop],
  // "We're all good on pita, just the focaccia"
  [new RegExp(`(?<![\\p{L}\\p{N}])(?:(?:i|we)(?:['’]?m|['’]?re| am| are) |(?<=(?:^|[,;.!?\\n])\\s*))(?:(?:all|still|totally|pretty|already|really) )*(?:good on|set on|loaded (?:up )?(?:with|on)) (?:the |our |any |your )?([^;.!?\\n]+)`, "giu"), enoughOf],
  // "Not into sourdough, any other loaf", "nobody ate the kababayan so just send cinnamon rolls", "no turnovers but yes to cinnamon rolls"
  [new RegExp(`\\bnot (?:really |too |that |very )?(?:into|big on|crazy about|keen on|wild about) (?:the |your )?${UP_TO}${ENDS}`, "giu"), " , no $1 "],
  [new RegExp(`\\b(?:nobody|no ?one) (?:here )?(?:ate|eats|touched|touches|bought|buys|finished|likes|liked|wants|wanted) (?:the |our |any )?${UP_TO}(?:,? so)?(?=\\s*(?:[,;.!?\\n]|$)|\\s+(?:just|send|need|give|get|only)\\b)`, "giu"), " , no $1 ; "],
  [/[,\s]*\b(?:but |and )?(?:a )?(?:big )?yes to (?:the |some |your )?(?=\p{L}|\d)/giu, " ; need "],
  [/(?<=\p{L})[,\s]+(?:tho|though)(?=\s*(?:[,;.!?\n]|$))/giu, ""],
  [/\btinapay\b/gi, "bread"],
  [/\bsweet (?:stuff|things|treats)\b/gi, "something sweet"],
  [new RegExp(`\\b((?:something |anything )sweet) for (?:(?:a|an|the|our|my|this) )?(?:\\p{L}+ )?(?:${OCCASION})(?![\\p{L}\\p{N}])`, "giu"), "$1"],
  [/\b(sandwich (?:bread|loaf|loaves)), (?=thick)/gi, "$1 "],
  // "Pita and brioche, scratch brioche"
  [/(?<=[,;.\n]\s*(?:and |but |please |actually |then )?)scratch (?:the |my |our )?(?!that\b|it\b|this\b|them\b|those\b|all\b|every|my\b|made\b|bak|cook|kitchen|recipe|paper|pad|card|off\b|and\b|free\b|proof\b|resistant\b)(?=\p{L})/giu, "no "],
  [/\b(?:hold|w ?\/ ?o|without) (?:the |any )?(?=cream cheese rolls?\b)/gi, "no "],
  // "All the buns but the brioche one"
  [new RegExp(`\\b(?:all|every) (?:of )?(?:the |your )?(\\p{L}+(?: \\p{L}+)?) but (?:the )?(?!not\\b|no\\b)${UP_TO}(?: ones?)?${ENDS}`, "giu"), "all $1 except $2"],
  // "No substitutions such as brioche", "don't substitute pita with brioche", "don't substitute brioche for the pita"
  [new RegExp(`\\bno (?:substitut\\w+|subs|swaps?|replacements?) (?:such as|like|with|including) (?:the )?${UP_TO}${ENDS}`, "gi"), " , no $1"],
  [new RegExp(`\\b(?:do not|don['’]?t|never|no need to) (?:substitute|sub|swap|replace|switch)(?: out)? (?:the |my |our )?${UP_TO} (?:with|by) (?:the |some |your )?${UP_TO}${ENDS}`, "gi"), " ; $1 ; no $2 ; "],
  [new RegExp(`\\b(?:do not|don['’]?t|never|no need to) (?:substitute|sub) (?:the |some |your )?${UP_TO} for (?:the |my |our )?${UP_TO}${ENDS}`, "gi"), " ; $2 ; no $1 ; "],
  // "No need to quote the brioche", and not "no need to deliver the brioche, we'll pick it up"
  [new RegExp(`\\bno need (?:to (?:quote|price|deliver|ship|send|bring|bake|make|pack)(?: (?:me|us))?|for (?:a |any )?(?:quotes?|prices?|deliver(?:y|ies)) (?:on|for|of)) (?:any |the |your )?(?!(?:me|us|it|this|that|them|an?|my|our|one|anything|extra|early|fast|over|out)\\b)(?:\\d+ ?-?(?:oz|ounces?|inch) )?${UP_TO}${ENDS}(?![^]*\\b(?:pick(?:ing)?(?: (?:it|them))? ?up|come (?:get|by)|pick ?up)\\b)`, "gi"), " , no $1"],
  [new RegExp(`\\b(?:do not|don['’]?t) worry about (?:the |any |your )?(?!\\w+ing\\b)${UP_TO}${ENDS}`, "gi"), " , no $1"],
  // "Brioche, please don't deliver it"
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*${UP_TO}\\s*,?\\s*(?:please |pls )?(?:do not|don['’]?t) (?:deliver|ship|pack|include|bake) (?:it|them|any|those|that|these)(?: (?:to|for) us)?${ENDS}(?![^]*\\b(?:pick(?:ing)?(?: (?:it|them))? ?up|come (?:get|by))\\b)`, "gi"), " , no $1 ; "],
  // "Rice now, brioche next week" is not about today's order. "10 brioche next week" is an order.
  [new RegExp(`(?<=(?:\\b(?:now|today|only)\\s*[,;.\\n]\\s*))(?!\\s*(?:and |then )?\\d+(?! ?-?(?:oz|ounces?|inch)\\b|\\d))(?:and |then |the )?${UP_TO} (?:next (?:week|month|time)|later(?: on)?)(?: please| for us)?${ENDS}`, "gi"), " , no $1 ; "],
  [new RegExp(`(?<![^,;.!?()\\n:])(?!\\s*\\d+(?! ?-?(?:oz|ounces?|inch)\\b|\\d))\\s*${UP_TO} (?:next (?:week|month|time)|later(?: on)?)(?: please)?(?=\\s*[,;.\\n][^,;.!?\\n]*\\b(?:now|today)(?: for us)?\\s*(?:[,;.!?\\n]|$))`, "gi"), " , no $1 ; "],
  // "Can you drop 5 cases tomorrow", and not "from my order"
  [/\b(?:can|could|will|would) (?:you|u|yall) (?:please )?drop (?=(?:\d+|a|some|two|three|four|five|six|ten) [^,;.!?\n]*\b(?:today|tonight|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day|morning|afternoon|by \d)\b)(?![^;.!?\n]*\b(?:from|off|out)\b)/gi, "can you send "],
  [/\b(send|sending|bring|bringing) over\b/gi, "$1"],
  [/\b(?:can|could) (?:someone|somebody|anyone|you|u) (?:please )?(?:run|bring) over (?=\d|a |some )/gi, "can you send "],
  [/\b(send|bring) ([^,;.!?\n]+?) over to\b/gi, "$1 $2 to"],
  [/\b(?:do |would |will )?(?:yall|y['’]all|you|u) mind (?:sending|bringing)\b/gi, "can you send"],
  // "Hold the brioche until January", and not "until Friday"
  [new RegExp(`\\bhold (?:off on )?(?:the |any |my |our )?(?:\\d+ ?-?(?:oz|ounces?|inch) )?${UP_TO} (?:until|till?|til) (?:(?:the |next )?(?:jan|feb|mar|apr|may|june?|july?|aug|sep|oct|nov|dec)[a-z]*|next (?:month|year|season)|further notice|(?:we|i) (?:say|call|ask))${ENDS}`, "gi"), " , no $1 ; "],
  [/\by['’]?all\b/gi, "you"],
  [/\b(you|u) guys\b/gi, "you"],
  [/\bother (?=(?:\p{L}+ )?(?:breads?|buns?|rolls?|muffins?|loa(?:f|ves)|pies?|items?) (?:besides|than|other than|aside from|apart from|but|except)\b)/giu, ""],
  [/\br (?=(?:you|u|the|these|those|they)\b)/gi, "are "],
  [/\bare (?:you|u)(?: guys)? (?:still )?(?:selling|carrying|making|baking|offering) (?!out\b)/gi, "do you have "],
  [/(?:[,.;]\s*)?\b(?:(?:we|we['’]re|we are|and|its|it['’]s|which is) )*(?:grand )?opening (?:up )?(?:soon|(?:on |in |around |by |the )*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}*\.?(?: \d{1,2}(?:st|nd|rd|th)?)?|(?:next|this) \p{L}+|\d{1,2}\/\d{1,2})(?=\s*(?:[,;.!?\n]|$))/giu, " "],
  [/(?<=\p{L}) ['’]?n['’]? (?=\p{L}|\d)/gu, " and "],
  [/\b(?:we |i )?ran short(?: (?:on bread|last (?:night|week|time|weekend)|yesterday|today|this morning|again))*(?: so\b)?(?! (?:of|on)\b)/gi, " "],
  [/\b(?:sorry|oh|hey|and|ps)?,? *(?:just )?one (?:more|last|other) thing\b/gi, " "],
  [/\badd (?=(?:an?|some|\d+|one|two|three|four|five|six|ten|twelve)\b[^,;.!?\n]*\bto (?:my|our|the|that|this) order\b)/gi, "need "],
  [/(?<=\bneed [^,;.!?\n]{0,80}) to (?:my|our|the|that|this) order\b/gi, " "],
  [/\b(?:we['’]?re |i['’]?m )?(?:looking|trying|hoping|want|wanting|need) to (?:swap|switch|change|replace) (?:our |my )?(?:current |bread )?(?:suppliers?|vendors?|bakery|bakeries|distributors?)\b/gi, " "],
  [/\bwhat['’]?s (?:the|your) (?:biggest|largest) (?=(?:\p{L}+ )?(?:buns?|rolls?|breads?|loa(?:f|ves))\b)/giu, "large "],
  [/\bsmash ?burgers?\b/gi, "burgers"],
  // "No need to send an invoice, 3 cs pita"
  [/\bno need (?:to|for) (?:(?:quote|send|write|mail|email|bring|print|make|call) )?(?:(?:me|us) )?(?:an? |the |my |our )?(?:me|us|invoice|receipt|bill|quote|email|copy|catalog|menu|samples?|call)(?: (?:for (?:this|it|me|us)|back|first|ahead))?(?=\s*(?:[,;.!\n]|$))/gi, " "],
  [/\bwhat (?:other|else)(?: (?:kinds?|types?|sorts?) of)? ((?:\p{L}+ )?(?:buns?|rolls?|breads?|loa(?:f|ves)|pies?)) (?:do |d)?(?:you|u|ya|yall|you guys) (?:guys )?(?:have|got|carry|sell|make|bake)\b/giu, "$1"],
  [/\bbut (?:double|triple|twice|up)(?: up)?(?: on)? (?=the |my |our )/gi, ", "],
  [/\b(?:kinda |kind of |really |just )*craving\b/gi, "need"],
  [/[,\s]*\bwhat['’]?s good(?: here| today)?(?=\s*(?:[?.!,;\n]|$))/gi, " "],
  [/\bno-go\b/gi, "no go"],
  [/\bhalves\b/gi, "half loaves"],
  [/\b(?:until|till|til|before|around) \d{1,2}(?=\s*(?:[,;.!?\n]|$))/gi, " "],
  [/\bif (?:possible|you can|(?:it['’]?s|that['’]?s) (?:ok|okay|possible|available))\b/gi, " "],
  [/\bcost[ -]?u[ -]?less\b/gi, "Costco"],
  [/\bkaso(?: ng)?\b/gi, "cases of"],
  [/\bpiraso(?: ng)?\b/gi, "pieces of"],
  [/\bfor the money\b/gi, " "],
  [/\bto try(?: (?:it|them))? out\b/gi, "to try"],
  [/\b(?:grill|cook) outs?\b/gi, "cookout"],
  [/\bnot(?: (?:today|tonight|now|this week))?, ?(?:but )?(?=(?:tomorrow|next week|(?:for |on |by )?(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b)/gi, " "],
  [/\b(?:can|could|would) (?:you|u) (?:please )?(?:pass|forward|send|give) (?:this|it)(?: along)? to [\p{L} ]{2,20}(?=\s*[:;,.\n])/giu, " "],
  [/\b(?:just )?checking (?:if|whether|to see if) (?=(?:you|u)\b)/gi, "do "],
  [/\b(?:just )?checking (?:if|whether|to see if)\b/gi, " "],
  [/[,\s]*\b(?:or )?(?:are|r) (?:you|u|ya|you guys|yall|they|those|these)(?: (?:all|already|totally))? (?:sold )?out(?: (?:of (?:it|them|those|stock)|already|today|for today|yet))?(?=\s*(?:[?.!,;\n]|$))/gi, " "],
  [/[,\s]*\bor (?:is it|are they|did (?:you|they)(?: guys)?)(?: all)? (?:sold out|sell out|run out|out)(?: (?:of (?:it|them)|already|today))?(?=\s*(?:[?.!,;\n]|$))/gi, " "],
  // "Hold 2 bags for me". "Hold the seeds" is a no.
  [/\b(?:hold|reserve|save|set aside|put aside|put away)(?: (?:back|onto|on to))? (?=(?:about |around )?(?:\d+|an?|some|one|two|three|four|five|six|eight|ten|twelve)\b[^,;.!?\n]*\b(?:for (?:me|us|my|our|pick ?up)|until|till|til|at the (?:counter|store))\b)/gi, "get "],
  [/\b(?:hold|reserve|set aside|put aside) (?=(?:about |around )?(?:\d+|an?|some|one|two|three|four|five|six|eight|ten|twelve) (?:bags?|packs?|loa(?:f|ves)|cases?|box(?:es)?|dozen|pieces?|pcs|trays?)\b(?![^.!?\n]*\b(?:off|out|back)\b))/gi, "get "],
  [/(?<!\b(?:not|only|just|good|enough|ok|okay|fine|is|are|works?) )\bfor (?:me|us)(?=\s*(?:[,;.!?\n]|$))/gi, " "],
  // "Do you have any pullman left for today?"
  [/(\b(?:(?:do|does) (?:you|u|ya|you guys|yall)|(?:is|are) there|got|(?<=^\W*)any|(?<=^\W*)have (?:you|u)) [^,;.!?\n]{2,50}?) left(?: over)?(?: (?:for )?(?:today|now|tonight))?(?=\s*(?:[,;.!?\n]|$|or\b))/gi, "$1"],
  [/\b(?:(?:no|not) (?:more|fewer|less) than|not over|at most|a max(?:imum)? of|max) (?=(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|a dozen)\b(?! ?-?(?:oz|ounces?|in|inch|inches)\b|["”]))/gi, " "],
  [/\b(?:i |we |i['’]ve |we['’]ve )?(?:do not|don['’]?t|dont|haven['’]?t|have not) (?:have|got|set up|opened?)(?: (?:an?|any|my|our))?(?: \w+)? (?:accounts?|suppliers?|vendors?|distributors?|baker(?:y|s)?|log ?in|contract)(?: (?:yet|with you(?: guys)?|set up|here))*/gi, " "],
  [/\b(?:my|our|the) (?:\w+ )?(?:boss|manager|chef|cook|wife|husband|mom|mother|dad|father|sister|brother|son|daughter|auntie?|uncle|lola|nana|owner|teacher|coach|pastor|office|supervisor|partner|friend|neighbor|boyfriend|girlfriend|team|captain) (?:just |has |have )?(?:asked|told|sent|wants|needs|said for|begged|tasked)(?: (?:me|us))?(?: (?:to|for me to)(?: (?:find|get|order|buy|pick up|grab|look for|ask for|ask about|check on|bring|source))?)?(?: some)?(?= )/gi, "need"],
  [/\b(?:our|my|the) (?:(?:usual|regular|normal|old|other|current|last|bread|bakery|delivery|grocery|corner) )*(?:guy|supplier|vendor|distributor|bakery|baker|wholesaler|store|driver|source|provider)s? (?:is|are|was|were|went|got|has been|['’]s)? ?(?:all |already )?(?:out(?: (?:sick|today|tomorrow|this week|of town|of (?:bread|stock|commission|business|everything)))?|closed(?: down)?|sick|away|off(?: today)?|shut(?: down)?|sold out|late|gone|unavailable|not (?:around|available|here)|bankrupt)(?=\s*(?:[,;.!?\n—–-]|$|so\b|and\b))/gi, " "],
];
/** "No other brands" after a bread says it's only that one. */
const NO_OTHERS = /[,\s]*\b(?:(?:and|but|please) )?(?:no|not|without|dont (?:want|need|send)|don['’]t (?:want|need|send)) (?:any |the )?(?:others?|other (?:brands?|kinds?|types?|ones?|breads?|items?|products?|styles?|bakery|bakeries|makers?|labels?)|substitutes?|subs|substitutions?)(?: (?:brands?|please|though))?(?=\s*(?:[,;.!?\n]|$))/gi;
/** "Pan de sal (skip), pita": the brackets are about the name before them, and any tied to it by "and". */
const BRACKETED = /([^,;.!?\n()+]+?) ?\((?:skip|no|none|cancel|out|not (?:needed|now|this time)|no need|0)(?: (?:it|this|that|one))?\)/gi;
/** "No brioche left, send 4": they've run out, and want more of the same. */
const MORE_OF_IT = /\bno (\p{L}+(?: (?!left|on|in)\p{L}+){0,3}) (?:left(?: (?:here|now|at all))?|on (?:the|our) shel(?:f|ves)|in stock here)\s*[,;.]+\s*(?:so )?(?:(?:we|i|please|pls) )*(?:need|send|want)(?: (?:us|me))? (\d+)( (?:cases?|cs|packs?|bags?|bx|boxes|dozen|more))?(?=\s*(?:please|pls)?\s*(?:[,;.!?\n]|$))/giu;
/** Things they may turn down that aren't on this list, and say nothing about what's in a bread. "No milk" and "no eggs" may, so they aren't here. */
const NOT_OURS = [...[...OTHER].filter((w) => !FOODS.has(w) && !/^(?:sugar|salt|sticky|crusty|spring|summer|wonder|paper|toilet|oven|starter|jam|spam|multigrain|bran|soda|water)$/.test(w)), "(?:(?:plastic|paper|extra|individual|separate|printed|price|cardboard|shopping|carry) )*(?:bag|box|label|sticker|tag|twist ties?|tie|wrapper|wrapping|packaging|carton|container|lid|tray)", "plastic", "pizza crust", "paper towel", "toilet paper", "napkin", "(?:french )?fr(?:y|ies?)", "onion rings?", "chicken(?: wings?| nuggets?| tenders?)?", "beef", "steak", "turkey", "coffee", "(?:soft )?drink", "cup", "plate", "bowl", "fork", "spoon", "knives", "straw", "utensil", "lid", "glove", "foil", "soda pop", "bottled water", "salad", "soup", "sandwich", "cake", "ice cream"].join("|");
const NO_OF_THOSE = new RegExp(`(?:^\\s*|\\s*[,;.\\n]\\s*|\\s+)(?:and |but |also |just |please )*(?:no|not|without|skip|hold|(?:don['’]?t|do not) (?:need|want|send|include)) (?:the |any )?(?:${NOT_OURS})(?:s|es)?(?: wrappers?| rolls?(?= *[,;.!?]| *$))?(?:(?:\\s*,\\s*(?:or |and )?| or | and )(?:no )?(?:${NOT_OURS})(?:s|es)?)*(?: on (?:(?:the|any|your) (?:wrap(?:per)?|bag|box|pack|outside|bread|loaf|loave)s?|it|them|these))?(?: please| pls| thanks| thank you| today| this time)*(?=\\s*(?:[,;.!?)\\n]|$))`, "gi");
/** "Wheat only: hamburger buns, hot dog buns": the kind goes for every line. */
const KIND_ONLY = /^(\W*(?:(?:need|want|hi|hello|please|get|order)\W+)*)(?:((?:whole ?)?wheat|white|japanese) only|only ((?:whole ?)?wheat|white|japanese)|just ((?:whole ?)?wheat|white|japanese)) ?:\s*([^.;!?]+)/i;
const eachOfKind = (_: string, before: string, a: string | undefined, b: string | undefined, c: string | undefined, list: string) => {
  const kind = (a ?? b ?? c)!, bare = new RegExp(`\\b${kind.replace(/^whole ?/i, "")}\\b`, "i");
  return before + list.split(/\s*[,\n&]\s*(?:and )?|\s+and\s+/i).filter(Boolean).map((item) => (bare.test(item) ? item : item.replace(/^(\W*(?:\d+\s*(?:(?:cases?|cs|packs?|bags?|loaves|dozen|doz)\b)?\s*(?:of )?)?)/i, `$1${kind.replace(/^whole ?/i, "")} `))).join(", ");
};
const plainlySaid = (typed: string): string => {
  // "No more pita, need 2 cases": they've run out, and want more of the same.
  const others = typed.replace(NO_OF_THOSE, " "), ours = (namesBread(others) || new RegExp(`\\b(?:${WHEAT_OR_WHITE})\\b`, "i").test(others) ? others : typed).replace(KIND_ONLY, eachOfKind);
  const more = ours.replace(MORE_OF_IT, "need $2$3 $1").replace(new RegExp(RAN_OUT.source, "gi"), (all) => all.replace(/\b(?:have|has|had|got|theres|there is|there are|no|more|left|is|are|was|were|all|completely|totally|out|any)\b/gi, " "));
  const t = SAID_PLAINLY.reduce((x, [from, to]) => x.replace(from, to as string), more).replace(BRACKETED, (_: string, what: string) => ` , no ${what.replace(/ and | ?& ?/gi, " or ")} ; `).replace(NO_OTHERS, (all: string, _: number, whole: string) => (namesBread(whole.replace(all, " ")) && !OUR_NAME.test(whole) ? " " : all));
  OUR_NAME.lastIndex = 0;
  return /[\p{L}\p{N}]/u.test(t) ? t : typed;
};

/* What they turn down, and the size or the count that goes with what they want. The kit's last check reads the same words its own way. */
const COUNTS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const COUNT = `(?:\\d+|${COUNTS.slice(2).join("|")})`;
const COUNT_OF = `(\\d+|${COUNTS.slice(2).join("|")})`;
const NO_SESAME_SEEDS = /\b(no|without|w\/o|minus|hold the|skip the) sesame seeds?(?=(?: (?:please|pls|thanks))?[\s.!?]*$| (?:(?:ham)?burger|hot ?dog|buns?|rolls?|breads?)\b[^,;]*$|\s*[,;\n]\s*\d)/giu;
const inDigits = (n: string) => (COUNTS.includes(n.toLowerCase()) ? String(COUNTS.indexOf(n.toLowerCase())) : n);
const A_SIZE = `(${COUNT}(?:\\.\\d+)?[ -]?(?:oz|ounces?|inch(?:es)?|packs?|pks?|ct|count|pcs|pieces?)(?![\\p{L}\\p{N}]))`;
const TURNED_DOWN = "(?:no|not|without|minus|skip|except|w\\/o)(?: the| any)?";
const SIZE_NAME = `(?:${A_SIZE}|(small|large|regular|half|uncut|unsliced|sliced))`;
const A_KIND = "((?:(?:burger|hamburger|hot ?dog|dinner|sweet|sliced|wheat|white|sandwich|different) )*(?:breads?|buns?|rolls?|loa(?:f|ves)|muffins?|pies?))";
/** The bread by itself: "send 2 cs of the pullman" is the pullman. */
const isBread = (what: string) => isOurs(what) || isOurs(withoutAmount(bare(what)).replace(new RegExp(`${A_SIZE}(?: of)?`, "giu"), " ").trim());
const turnsDown = (what: string) => (isOurs(what) && !/^(?:(?:the|any) )?(?:big|little|small|large|regular|medium)$/i.test(what.trim())) || /^(?:(?:the|any) )?(?:seeds?|seeded|uncut|unsliced|half|halves|king|wheat|white|whole ?wheat|plain)$/i.test(what.trim());
/** White bread that isn't a Pullman: none says so, and Texas toast is the plain one. */
const kindBut = (all: string, kind: string, not: string) => (!turnsDown(not) ? all : /^(?:[^]*\W)?white (?:bread|loa(?:f|ves))$/i.test(kind.trim()) && /\bpullmans?\b/i.test(not) ? "white texas toast" : `${kind}, no ${not}`);
const TOO = "(?:(?:is|are|was|were|be) )?(?:(?:way|much|just|a (?:bit|little)|kind of|kinda|really) )*too (?:small|big|large|little|short|long|heavy|much)(?: for (?:us|me|our \\p{L}+))?";
const SEND_IT = "(?:(?:so|and|but|then|please|pls|can|could|you|we|i|lets) )*(?:(?:send|add|need|want|give|get|bring|take|use|go with|make it|do|have|prefer|well take) )?(?:(?:me|us) )?(?:the |a |some )?";
const thatSize = (all: string, what: string, size: string | undefined, named: string | undefined, bareSize?: string) => (isBread(what) ? ` ${what} ${size ?? named ?? `${bareSize} oz`} ` : all);
type Rules = [RegExp, string | ((...parts: never[]) => string)][];
/** "Pan de Leche, Large" has a comma of its own. */
const NAMED_IN_FULL = "([^,;.!?()\\n:]+?(?:, (?:large|small|regular|uncut(?: loaf)?|half loaf|4[ -]pack))?)";
const LAST_WORDS = `(?: (?:please|pls|thanks|thank you|thx|today|instead))*${ENDS}`;
const turnedRound = (all: string, what: string, not: string) => (isBread(what) && turnsDown(not) ? ` ${what}, no ${not} ` : all);
const turnedAfter = (all: string, not: string, what: string) => turnedRound(all, what, not);
/** "Pandesal no 10 pc" is about "10 to a pack". "10 pc pandesal" is how many. */
const NO_COUNT: Rules[number] = [new RegExp(`(?<![\\p{L}\\p{N}])((?:${NO}|don['’]?t (?:want|need|send|give me|bring)|do not (?:want|need|send|bring))(?: (?:the|any|your|those|in|of|a|more))*) ?[-:]? ?${COUNT_OF} ?-?(?:pcs?|pieces?|to (?:a|the) pack(?:age)?|(?:in|per) (?:a |each )?pack(?:age)?)(?![\\p{L}\\p{N}])(?:['’]?s)?(?: (?:per|to a|in a|a) pack(?:age)?| packs?(?![\\p{L}]))?`, "giu"), (_: string, no: string, n: string) => `${no.replace(/ more$/i, "")} ${inDigits(n)} pack`];
/** Read by the kit's last check too. */
const LIMITS_FIRST: Rules = [
  NO_COUNT,
  // "I said pullman not texas toast"
  [new RegExp(`^\\W*(?:(?:no|hey|hi|sorry|but|um|wait|again)\\W+)*i (?:said|meant|asked for) (?:the |some )?${NAMED_IN_FULL},? (?:and )?not (?:the |any )?${UP_TO}${LAST_WORDS}`, "iu"), turnedRound],
  // "Stop the texas toast, continue the pullman 24 oz"
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*(?:please )?(?:stop|pause|cancel|discontinue|end) (?:sending |delivering )?(?:(?:us|me) )?(?:the |my |our )?${UP_TO}(?:\\s*[,;.\\n]\\s*(?:(?:and|but) )?| (?:and|but) )(?:please )?(?:continue|resume|keep) (?:(?:sending|delivering|with|on|us|me) )*(?:the |my |our )?${NAMED_IN_FULL}${LAST_WORDS}`, "giu"), turnedAfter],
  // "Not pita, focaccia", and not "no pita, focaccia", which may be two they don't want.
  [new RegExp(`^\\s*not (?:the |any )?${UP_TO}\\s*,\\s*${NAMED_IN_FULL}${LAST_WORDS}(?=[\\s.!]*$)`, "iu"), (all: string, not: string, what: string) => (/\b(?:or|nor|and|not?|either)\b/i.test(`${not} ${what}`) ? all : turnedRound(all, what, not))],
  // "Not looking for wheat bread, just white pullman"
  [/(?<![\p{L}\p{N}])(?:(?:i['’]?m|i am|we['’]?re|we are) )?not (?:really )?(?:looking for|after|here for) (?=[^,;.!?\n]+[,;.\n]\s*(?:but |just |only |i |we |want |need |looking for ))/giu, "no "],
  // "Other than sourdough what loaves do you have"
  [new RegExp(`^\\s*(?:other than|besides|apart from|aside from|except(?: for)?) (?:the |your )?${UP_TO}\\s*,?\\s+(?:what|which)(?: other| else)? (?:kinds? of |types? of )?${A_KIND}(?: (?:do|can|could|would|are|is|you|u|i|we|there|have|got|sell|make|bake|carry|get|recommend|suggest|offer|available|guys))*${ENDS}`, "iu"), (all: string, not: string, kind: string) => kindBut(all, kind, not)],
  // "Hot dog buns over hamburger buns"
  [new RegExp(`^\\s*(?:(?:i|we)(?:['’]?d| would|['’]?ll| will)? )?(?:(?:prefer|want|need|like|take|choose|pick) )?(?:the )?${UP_TO} over (?:the )?${UP_TO}${LAST_WORDS}`, "iu"), (all: string, what: string, not: string) => (/^\d/.test(not) ? all : turnedRound(all, what, not))],
  // "Don't cut the pullman"
  [/\b(?:don['’]?t|do not) (?:pre-?)?(?:cut|slice) (?:the |my |our )?(?=\p{L}{3})/giu, "uncut "],
  // "No-seed burger buns", "burger buns wo seeds"
  [/\bno-(?=seeds?\b)/gi, "no "],
  [/(?<![\p{L}\p{N}])wo (?=\p{L}{3})/giu, "without "],
  // Their page says "with seeds" and not which, so "no sesame seeds" beside a bread is "no seeds", with its line about allergies.
  [/^[^]*$/u, (all: string) => (all.search(NO_SESAME_SEEDS) >= 0 && !FOR_HEALTH.test(foldWell(all.replace(NO_SESAME_SEEDS, " "))) && !/\bsafe\b|\bcross\b|\b(?:cant|cannot|can not|can['’]t)\b/i.test(all) && namesBread(all.replace(NO_SESAME_SEEDS, " ")) ? all.replace(NO_SESAME_SEEDS, "$1 seeds") : all)],
  // "Do you have an app" isn't the start of "apple".
  [/(?<![\p{L}\p{N}])(?:an|the|your|mobile|phone|web|ios|iphone|android|online|ordering|delivery) apps?(?![\p{L}\p{N}'’-])/giu, " "],
  // "Buns with at least six in a pack", "6 or more per pack", "12 per pack max", "28 oz or bigger"
  [new RegExp(`(?<![\\p{L}\\p{N}])(${COUNTS.slice(2).join("|")})(?=(?: or (?:more|less|fewer|bigger|smaller))?[ -](?:per|to (?:a|the)|in (?:a|the|each)|a|each) pack(?:age)?\\b)`, "giu"), (_: string, n: string) => inDigits(n)],
  [/,?\s*\b(?:(?:that|which) (?:have|has|come|comes) |with |in packs of )?(at least|at most|minimum(?: of)?|max(?:imum)?(?: of)?|(?:no|not) (?:fewer|less|more) than) (\d+) (?:per|to (?:a|the)|in (?:a|the|each)|a|each) pack(?:age)?\b/gi, ", $1 $2 per pack"],
  [/,?\s*\b(?:with |in packs of )?(\d+) or (more|less|fewer) (?:per|to (?:a|the)|in (?:a|the|each)|a|each) pack(?:age)?\b/gi, (_: string, n: string, how: string) => `, at ${/more/i.test(how) ? "least" : "most"} ${n} per pack`],
  [/,?\s*\b(\d+) (?:per|to (?:a|the)|in (?:a|the|each)|a|each) pack(?:age)? (max(?:imum)?|min(?:imum)?|or (?:more|less|fewer))\b/gi, (_: string, n: string, how: string) => `, at ${/^(?:min|or more)/i.test(how) ? "least" : "most"} ${n} per pack`],
  [/\b(\d+(?:\.\d+)?[ -]?(?:oz|ounces?|inch(?:es)?)) (or|and) (bigger|larger|more|up|over|above|smaller|less|under|below)\b/gi, (_: string, size: string, _or: string, how: string) => ` at ${/^(?:bigger|larger|more|up|over|above)$/i.test(how) ? "least" : "most"} ${size}`],
  // "No Spanish Roll 4 pack, singles only", "cancel the pullman 24 oz, add the 28 oz": the bread stays and the size goes.
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*(?:no|not|cancel|drop|skip|hold|scratch|remove|without)(?: the| my| any)? ${UP_TO} ${A_SIZE}\\s*[,;.]\\s*${SEND_IT}(?:(?:just|only) )?(?:(?:singles?|single ones?|the single one)|${A_SIZE})(?: (?:one|ones|loaf|bag|size|only|instead|please|pls))*${ENDS}`, "giu"), (all: string, what: string, not: string, size: string | undefined) => (isBread(what) ? ` ${what}${size ? ` ${size}` : ""}, no ${not} ` : all)],
  // "No more 24 oz, go with the 28 oz pullman"
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*no more (?:of )?(?:the )?${A_SIZE}\\s*[,;.]\\s*${SEND_IT}${UP_TO}${ENDS}`, "giu"), (all: string, not: string, what: string) => (isBread(what) ? ` ${what}, no ${not} ` : all)],
  // "No singles, just the 4 pack"
  [/(?<![\p{L}\p{N}])(?:no|not)(?: the)? singles?(?: ones?)?\s*[,;.]\s*(?=(?:(?:just|only|i|we|want|need|send) )*(?:the )?\d+[ -]?packs?\b)/giu, ""],
  // "Butter roll instead of rolls": it's a roll too.
  [/\b(\p{L}+(?: \p{L}+)* (roll|bun|loa|bread|muffin|pie)\p{L}*) instead of (?:the |our )?(?:plain |regular )?\2(?:s|f|ves)?(?=\s*(?:[,;.!?\n]|$))/giu, "$1"],
];
const saidFirst = (text: string, rules = LIMITS_FIRST) => rules.reduce((x, [from, to]) => x.replace(from, to as string), text);
const PIECES_TOO = LIMITS_FIRST.filter((rule) => rule !== NO_COUNT);
const NOT_THOSE: Rules = [
  // "Wheat bread y pita n"
  [new RegExp(`^\\s*${UP_TO} (?:y|yes)[,;]? ${UP_TO} (?:n|no)[\\s.!]*$`, "iu"), (all: string, what: string, not: string) => (isBread(what) && isBread(not) && !JUST_KIND.test(not.trim()) ? `${what}, no ${not}` : all)],
  [new RegExp(`^\\s*${UP_TO} (?:n|no)[,;]? ${UP_TO} (?:y|yes)[\\s.!]*$`, "iu"), (all: string, not: string, what: string) => (isBread(what) && isBread(not) && !JUST_KIND.test(not.trim()) ? `${what}, no ${not}` : all)],
  // "My other guy brings the pita, i need wheat bread": that one is taken care of.
  [new RegExp(`(?<![\\p{L}\\p{N}])(?:(?:my|our|the|an?) (?:(?:other|usual|regular|old|current|own|baking|pastry|bread) )*(?:guy|supplier|vendor|distributor|bakery|baker|store|driver|wholesaler|chef|kitchen|cook)|someone else|somebody else|another (?:bakery|supplier|vendor|guy|store|place)) (?:already |always |still )?(?:brings?|has|does|makes?|bakes?|supplies|covers?|handles?|delivers?|sells us|gives us|gets us|takes care of) (?:the |our |my |all the |all our )?${UP_TO}(?: already| for us| for me)?\\s*[,;.\\n]\\s*(?=[^]*\\p{L})`, "giu"), (all: string, what: string, at: number, whole: string) => (isBread(what) && namesBread(whole.slice(at + all.length)) ? ` no ${what} ; ` : all)],
  [new RegExp(`(?<![\\p{L}\\p{N}])(?:we|i) (?:already |always )?(?:make|bake|get|buy) (?:(?:our|my) (?:own )?|the )${UP_TO}(?: (?:from (?:someone else|somebody else|another \\p{L}+|\\p{Lu}[\\p{L}'’]*)|elsewhere|somewhere else|ourselves|myself|in ?house|here))\\s*[,;.\\n]\\s*(?=[^]*\\p{L})`, "giu"), (all: string, what: string, at: number, whole: string) => (isBread(what) && namesBread(whole.slice(at + all.length)) ? ` no ${what} ; ` : all)],
  // "2 dz pita, scratch that, 3 dz hamburger buns"
  [new RegExp(`^\\s*${UP_TO}[\\s,;.-]+(?:actually |no |wait )*(?:scratch|strike|forget|cancel|never ?mind) that(?! (?:order|one|idea|item)\\b)[\\s,;:.-]+${SEND_IT}([^;!?\\n]+)$`, "iu"), (all: string, first: string, then: string) => (namesBread(first) && namesBread(then) ? then : all)],
];
const TURNED_FIRST: Rules = [
  // "Pullman 24oz is too small, send the 28oz", "the 24 oz pullman is too small send 28"
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*(?:the |our |your )?${UP_TO} (?:the )?${SIZE_NAME}(?: (?:one|ones|loaf|bag|size))? ${TOO}\\s*[,;.\\n]?\\s*${SEND_IT}(?:${SIZE_NAME}|(12|16|24|28))(?: (?:one|ones|loaf|bag|size|instead|please|pls))*${ENDS}`, "giu"), (all: string, what: string, _a: string, _b: string, size: string | undefined, named: string | undefined, n: string) => thatSize(all, what, size, named, n)],
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*(?:the |our |your )?${A_SIZE} ${UP_TO} ${TOO}\\s*[,;.\\n]?\\s*${SEND_IT}(?:${SIZE_NAME}|(12|16|24|28))(?: (?:one|ones|loaf|bag|size|instead|please|pls))*${ENDS}`, "giu"), (all: string, _: string, what: string, size: string | undefined, named: string | undefined, n: string) => thatSize(all, what, size, named, n)],
  // "Taro rolls are too big, send pan de sal"
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*(?:the |our |your )?${UP_TO} ${TOO}\\s*[,;.\\n]\\s*${SEND_IT}${UP_TO}${ENDS}`, "giu"), (all: string, not: string, what: string) => (isOurs(not) && isBread(what) ? ` ${what}, no ${not} ` : all)],
  // "No pullman 24 oz, pita please": two breads.
  [new RegExp(`^\\s*${TURNED_DOWN} ${UP_TO} ${A_SIZE}\\s*[,;.]\\s*${SEND_IT}${UP_TO}(?: please| pls)?${ENDS}`, "giu"), (all: string, not: string, _: string, what: string) => (isOurs(not) && isBread(what) && !lettersOf(what).some((w) => lettersOf(not).includes(w)) ? ` ${what}, no ${not} ` : all)],
  // "No wheat 28 oz pullman"
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*${TURNED_DOWN} ([\\p{L}][\\p{L} ]*?) ${A_SIZE} ${UP_TO}${ENDS}`, "giu"), (all: string, not: string, size: string, what: string) => (turnsDown(not) && isBread(what) ? ` ${size} ${what}, no ${not} ` : all)],
  // "Hamburger buns, not the king ones, those are too big"
  [new RegExp(`(?<=(?:no|not|without|skip) [^,;.!?\\n]+?)\\s*[,;.(-]+\\s*(?:(?:because|cuz|cause|since) )?(?:those|they|these|it|that|them|theyre|they['’]re|its|it['’]s|thats|that['’]s) ?${TOO}\\)?${ENDS}`, "giu"), ""],
  // "20 pullman no 24oz 28oz only", "no 16oz wheat bread 28oz"
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*(?:${UP_TO} )?${TURNED_DOWN} ${A_SIZE}(?: ${UP_TO})?,? (?:only |just )?${A_SIZE}(?: only| just| please| pls)*${ENDS}`, "giu"), (all: string, before: string | undefined, not: string, after: string | undefined, size: string) => {
    const what = [before, after].filter(Boolean).join(" ");
    return isBread(what) ? ` ${what} ${size}, no ${not} ` : all;
  }],
  // "Pullman no wheat 28 oz": the size is about what they want.
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*${UP_TO}(?:\\s*,)? ${TURNED_DOWN} ((?!(?:more|less|fewer|over|under|bigger|smaller|larger)\\b)[\\p{L}][\\p{L} ]*?),? (?:only |just |in )?${A_SIZE}(?: only| just| please| pls)*(?=\\s*(?:[,;.!?()\\n:]|$)| (?:and|plus|for|by)\\b)`, "giu"), (all: string, what: string, not: string, size: string) => (isBread(what) && turnsDown(not) ? ` ${what} ${size}, no ${not} ` : all)],
  // "10 pullman no wheat 5 texas toast"
  [new RegExp(`(?<=\\p{L}[^;.!?\\n]* )(${TURNED_DOWN}) ((?!(?:more|less|fewer|over|under|bigger|smaller|larger)\\b)[\\p{L}][\\p{L} ]*?) (?=${COUNT} (?!or\\b|to\\b)([^,;.!?\\n]+))`, "giu"), (all: string, no: string, not: string, next: string) => (turnsDown(not) && isOurs(next.replace(/^(?:cases?|cs|packs?|bags?|boxes|dozen|doz|loaves)(?: of)? /i, "").replace(/ (?:and|no|not|without)\b.*$/i, "")) ? `${no} ${not}, ` : all)],
  // "Buns, no regular hamburger buns": no name says regular on that shelf, so it's the plain one.
  [/(?<=\b(?:buns?)\b[^;.!?\n]*?\b(?:no|not|without|skip|minus|except)(?: the| any)? )(?:regular|normal|ordinary|basic|standard|plain)(?: ones?| kind)?(?=\s*(?:[,;.!?\n]|$)| (?:ham)?burger| hot ?dog| buns?)/gi, "plain"],
  [new RegExp(`^\\W*(?:japanese pullmans?|shokupan),? (?:no|not|without|skip|minus|except)(?: the| any)? (?:regular|normal|ordinary|basic|standard|plain)(?: ones?| kind| japanese pullmans?| shokupan)?${ENDS}`, "giu"), "japanese pullman half, japanese pullman uncut, wheat japanese pullman"],
  // "I don't want sourdough, what other loaves do you have", "instead of brioche what burger bun do you recommend"
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*(?:(?:i|we) )?(?:really )?(?:do not|don['’]?t) (?:want|like|need)(?: the| any| your)? ${UP_TO}(?:\\s*[,;.\\n]\\s*|\\s+)(?:(?:so|and|but) )?(?:what|which|any) (?:other|else) (?:kinds? of |types? of )?${A_KIND}(?: (?:do|can|could|would|will|are|is|you|u|i|we|there|have|got|sell|make|bake|carry|get|recommend|suggest|offer|available|guys))*${ENDS}`, "giu"), (all: string, not: string, kind: string) => kindBut(all, kind, not)],
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*(?:instead of|rather than|in place of) (?:the |your )?${UP_TO}\\s*,?\\s+(?:what|which) (?:other )?(?:kind of |type of )?${A_KIND} (?:do|can|could|would|will|should|is|are)(?: \\p{L}+){1,6}${ENDS}`, "giu"), (all: string, not: string, kind: string) => kindBut(all, kind, not)],
  // "White bread but not pullman", "pullman but unsliced"
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*${UP_TO},? but (?:not?|without)(?: the| any| a)? ${UP_TO}(?: ones?| kind)?${ENDS}`, "giu"), (all: string, kind: string, not: string) => (isBread(kind) ? kindBut(all, kind, not) : all)],
  [new RegExp(`(?<![^,;.!?()\\n:])\\s*(?!any\\b|all\\b|every)${UP_TO},? but (?:the )?(unsliced|uncut|sliced|half|whole|small|large)(?: (?:ones?|kind|loaf))?${ENDS}`, "giu"), (all: string, what: string, how: string) => (isBread(what) ? ` ${what} ${how}` : all)],
  // The whole loaf and sliced is neither the half nor the uncut one.
  [/\b((?:wheat )?japanese pullmans?)(?: bread)?,? (?:whole (?:loaf|loaves|size|one),? (?:but |and )?sliced|sliced,? whole (?:loaf|loaves|size|one))\b/gi, "$1, no half, no uncut"],
  // "Pullmanx10 pandesalx5"
  [/(?<=\p{L}{3} ?x ?\d+) (?=\p{L}[\p{L} ]*x ?\d)/giu, ", "],
  // "Ran out of pandesal need 10 packs"
  [new RegExp(`(?<=\\b(?:ran|run|running|sold|were|we are|all) out of [^,;.!?\\n]+?) (?=(?:(?:so|and|we|i|please|pls) )*(?:need|send|want|get)(?: (?:me|us))? ${COUNT}\\b)`, "giu"), ", "],
  // "Just 2 dozen taro rolls for now please", "is pita on the shelf today"
  [/^((?![^]*\b(?:no|not|dont|don['’]t|without|skip|hold|later|next|cancel|stop|then|have|got)\b)[^,;.!?\n]*\p{L}) (?:for now|for today|for the moment)(?=(?: (?:please|pls|thanks|thank you))*[\s.!]*$)/giu, "$1"],
  [/\b(?:is|are)(?: there)?(?: any| the| your| some)? ([^,;.!?\n]{3,40}?) (?:still )?(?:on (?:the|your) shel(?:f|ves)|on display|out)(?: (?:today|now|right now|tonight|this (?:morning|afternoon)|yet|at the store|in the store))*(?=\s*(?:[,;.!?\n]|$))/gi, (all: string, what: string) => (isBread(what) ? `do you have ${what}` : all)],
  // "Looking for a bread supplier" says who they are. "A vendor for hot dog buns" is the hot dog buns.
  [new RegExp(`(?<![^,;.!?()\\n:])([^,;.!?()\\n:]*?)\\b(?:looking|searching|shopping|hunting|in the market) (?:around )?(?:for|to find) (?:an? |some )?(?:(?:new|good|local|reliable|better|steady|regular|wholesale|affordable) )*(?:(?:bread|bakery|baked goods|bun) )?(?:suppliers?|vendors?|distributors?|wholesalers?|providers?|partners?|baker(?:y|ies|s)?)\\b(?: (?:for|of|to (?:supply|provide|sell|deliver|bring)(?: us)?|(?:who|that|which) (?:(?:can|could|will) )?(?:sells?|makes?|has|have|supply|supplies|delivers?|carr(?:y|ies))))?([^,;.!?()\\n:]*)`, "giu"), (_: string, before: string, after: string) => (namesBread(after) ? ` need ${after}` : namesBread(before) ? ` ${before} ` : " ")],
];

/** Read before "today" is dropped. */
const NOT_NOW: [RegExp, Plainer][] = [
  // "White (x wheat)"
  [/\(x (?=\p{L}{3})(?!(?:large|small|long|thick)\b)/giu, "(not "],
  // "Wheat not today, 2 cs white", "pita can wait, focaccia 5 cs friday"
  [new RegExp(`(?<=^\\s*|[;.\\n]\\s*)${UP_TO} (?:not (?:today|now|yet|this (?:time|week|order))|can wait(?: (?:till?|until|for) [^,;.!?\\n]+)?)\\s*[,;.\\n]\\s*([^,;.!?\\n]+)`, "giu"), notThisOne],
  // Something the list doesn't have, turned down beside a bread. "No milk" by itself may be about what's in it.
  [/(?<=\p{L}[^;.!?\n]*)\s*[,;.\n]\s*(?:(?:and|but) )?(?:no|skip|hold)(?: the| any)? (?:rye(?: breads?| loa(?:f|ves))?|(?:milk|eggs?)(?= (?:this|today|for)\b)(?: (?:this (?:week|time|order)|today|for (?:now|this (?:week|order)))))(?: please| pls| thanks)?(?=\s*(?:[,;.!?\n]|$))/giu, " "],
];
/** "No thanks on the pita, brioche please" */
const NO_THANKS = new RegExp(`\\bno,? (?:thanks|thank (?:you|u)|thx) (?:on|to|for) (?:the |any |your )?${UP_TO}${ENDS}(?!\\s*,[^;.!?\\n]*\\b(?:and|or)\\b)`, "giu");
function inOurLetters(asked: string): string {
  const typed = [...LIMITS_FIRST, ...NOT_THOSE, ...TURNED_FIRST, ...NOT_NOW].reduce((x, [from, to]) => x.replace(from, to as string), asked).replace(NO_THANKS, " , no $1 ; ");
  let t = SHORT.reduce((text, [from, to]) => text.replace(from, to), wholeWheat(plainlySaid(withoutCourtesy(withoutWho(withoutCourtesy(typed))))));
  t = togetherAgain(t.replace(/\b(sixteen|twenty[ -]?four|twenty[ -]?eight)(?=[ -](?:oz|ounce))/gi, (n) => (/^s/i.test(n) ? "16" : /four/i.test(n) ? "24" : "28")));
  t = t.replace(WHT, (_, what: string) => `wheat ${what} and white `);
  // "Not whole" beside "sliced" is about slicing.
  if (/\bjapanese\b|\bshoku ?pan\b/i.test(t) && !/\b(?:un)?(?:slic|cut)/i.test(t)) t = t.replace(/\bwhole(?: (?:loaf|loaves|ones?|size))?(?= *(?:[,;.!?()\n]|$)|,? (?:japanese|shoku|pullman|and|or|but|for|to|by|only|just|on|this|every)\b)/gi, WHOLE);
  // "Pullman, not over 24 oz" is about the pullman.
  return RANGES.reduce((text, [from, to]) => text.replace(from, to), t).replace(new RegExp(`(\\p{L})\\s*,\\s*(?=(?:${RANGE_WORD}) \\d)`, "gu"), "$1 ");
}

/** The search reads lowercase words without apostrophes. The page prints them as they were typed. */
function asTyped(read: string, typed: string): string {
  const letters = [...typed].map((c, at) => ({ c, at })).filter(({ c }) => !/['’‘`´]/.test(c));
  const at = letters.map(({ c }) => c.toLowerCase()).join("").indexOf(read);
  const chars = [...typed], from = letters[at], to = letters[at + read.length - 1];
  // The page puts its own full stop after it.
  return (at >= 0 && from && to ? chars.slice(from.at, to.at + 1).join("") : read).replace(/[\s.,;:?!]+$/, "");
}

const OUR_NAME = /\b(?:(?:by|from|the) )?american bakery(?: (?:brand|made))?\b/gi;
/** Named after another bakery's bread, or a place that serves one. It says which kind they mean, and none of ours is that one. */
const ELSEWHERE =
  "(?:wonder|franz|oroweat|arnold|sara lee|kirkland|costco|sams(?: club)?|love'?s|sunbeam|bimbo|martin'?s|ball ?park|nature'?s own|pepperidge(?: farms?)?|dave'?s(?: killer)?|gardenia|mc ?donald'?s?|burger king|wendy'?s|jack in the box|jollibee|kfc|subway|arby'?s|five guys|in ?n ?out|shake shack|carl'?s jr|ihop|denny'?s|chili'?s|applebee'?s|ruby tuesday|sizzler|chick ?fil ?a|popeyes?|taco bell|panda express|hard rock|sonic|whataburger)(?:['’]?s)?(?![\\p{L}])";
const LIKE_THEIRS: RegExp[] = [
  new RegExp(`,? *\\b(?:(?:just |kind(?:a| of) |something |exactly )?(?:like|similar to|same as|comparable to|as good as)|(?:the )?(?:kind|ones?|type|style) (?:from|at|of))(?: (?:the|what))*(?: (?:kind|ones?|type|style|buns?|bread))?(?: (?:they (?:have|use|serve|sell)|you get|from|at|in))* ${ELSEWHERE}(?: (?:has|have|uses?|sells?|serves?|does|style|buns?|breads?|ones?))?`, "giu"),
  new RegExp(`\\b(?:(?:an?|the|some|good) )*(?:replacements?|substitutes?|alternatives?|equivalents?|sub)(?: (?:for|to|of))(?: (?:the|our|my))? ${ELSEWHERE}(?: (?:brand|bread))?`, "giu"),
  // "Pepperidge Farm buns", at the start of what they typed.
  new RegExp(`^[^\\p{L}\\p{N}]*${ELSEWHERE}(?: brand)? (?=(?:buns?|rolls?|wheat|white)(?!\\p{L}))`, "giu"),
];
/** "Wonder bread", "rainbow white bread": theirs is the sliced white one. */
const BRAND_BREAD = /\b(?:wonder|franz|sara lee|kirkland|love['’]?s|sunbeam|bimbo|nature['’]?s own|pepperidge(?: farms?)?|rainbow?)(?: brand)?(?: (?:classic|sandwich|enriched|white|sliced|plain|soft))*? (?:breads?|loa(?:f|ves)|white(?: breads?)?)\b(?! ?(?:crumbs?|(?:\p{L}+ )?(?:buns?|rolls?|muffins?)))/giu;
/** Another company, and what it's known for. */
const CINNABON = /(?<![\p{L}\p{N}])c[iy]nn?a ?bon(?:['’]?s)?(?: (?:style|brand|type|like))?(?: cinnamon)?(?: (?:rolls?|buns?))?(?![\p{L}\p{N}])/giu;
/** "Buns" for a burger place are burger buns. */
const burgerPlace = (typed: string) =>
  /\bburger (?:joint|place|spot|restaurant|truck|stand|shop|bar|shack|business|cafe)\b/i.test(typed)
    ? typed.replace(/\b(burger (?:joint|place|spot|restaurant|truck|stand|shop|bar|shack|business|cafe)\b[^]*?)(?<!\b(?:hot ?dog|hamburger|burger|brioche|king|sweet|stick|wheat|white|sub|pan de leche)s? )\bbuns\b/i, "$1buns for burgers").replace(/\bburger (?=(?:joint|place|spot|restaurant|truck|stand|shop|bar|shack|business|cafe)\b)/gi, "")
    : typed;
const MISREAD = "We may have read that wrong, so we haven’t guessed.";
const NO_MATCH = "We couldn’t match that wording. Ask us.";

/* ---------- When the sentence may mean something else ---------- */

/** Kitchen and bakery words the list itself doesn't print. None of them can turn a sentence around. */
const BAKERY =
  "toasties melt melts panini paninis blt blts reuben pbj club slider sliders cheeseburger cheeseburgers sloppy joe joes corndog lobster shrimp crab bratwurst bratwursts philly cheesesteak sub subs submarine meatball meatballs meatloaf tonkatsu calamari cutlet cutlets schnitzel parm croquettes breading gyro gyros shawarma falafel kebab kebabs hummus bruschetta crostini " +
  "kaiser poppy crustless crust crusts hoagie hoagies hero bolillo bolillos grinder ciabatta panko hokkaido pumpernickel rye multigrain hawaiian naan roti lavash tart tarts strudel swirl challah boule monay hopia caesar quiche quiches shokupan shoku desal breadcrum breadcrums unsliced basket baskets benedict benedicts key baguette baguettes baker bakers baking";
const OUR_WORDS = new Set(
  [...BREADS.map((b) => `${b.name} ${b.also ?? ""} ${b.pack.replace(/\bnot\b/, "")}`), ...GROUPS.map((g) => g.name), ...VOCABULARY, ...OTHER, ...DESCRIBING, ...NAMES, ...KINDS, BAKERY, RANGE_WORD.replace(/\|/g, " ")]
    .flatMap((words) => words.toLowerCase().match(/[a-z]+/g) ?? [])
    .flatMap((w) => [w, single(w)]),
);
/** English words a slip away from a bread word: "give the pita a break", "stuck with pita". They're never taken for a spelling. */
const NOT_A_SLIP =
  /^(?:ample|appl[yi]|bitter|bud?g|break|broad|broke|bungl|bur[gn]|bust|butt?ed|cheat|cheer|crea[ks]|crud|crumb[ly]|crumm|crump|crus[eh]|deser|dissen|halt|hal[eo]|leach|leech|load|loan|mil[dl]|pai[dn]|paltry|pander|perplex|picket|pit[hsy]|plainly|raising|rebound|refus|refun|scar|see[knmp]|sell|shed|sicke|slack|slick|slid|slip|slit|smell|spill|stab|stagn|stal|star[ekv]|stay|stir|stin[gk]|stop|stuck|swe[ap]|swell|swept|tare|tarnish|thicket|tick|trick|turno[fu]|uncouth|whin|whit[eh]r|wither)/;
/** "Brioch", "texs tost": the search already reads these as a bread. */
const slipped = (w: string) =>
  w.length > 3 && !EVERYDAY.has(w) && !NOT_A_SLIP.test(w) && (VOCABULARY.some((v) => v.length > 2 && oneSlip(w, v)) || (w.length > 5 && VOCABULARY.includes(meant(single(w), false))));
/** Ordinary ways to ask that hold a word the kit doesn't trust alone: "we still have pita" may mean they need none. */
const ASKED_PLAINLY: [RegExp, string][] = [
  [/\bturn overs?\b/g, " turnover "],
  [/\bpan ?d[aei] ?s+a+l+t?\b/g, " pandesal "],
  [/\bstrictly\b/g, " only "],
  [/\bpulled pork\b/g, " pork "],
  [/\b(?:tailgates?|\w+ball|super ?bowl|bingo|quincea\w+|debut|bake sale|fun ?run|ypao)\b/g, " "],
  [/\bregularly\b|\bque precio\b/g, " "],
  [/\bstill available\b/g, " available "],
  [/\b(?:we |i )?had (?:it|them|some|this|these) (?:at|in|from)\b|\b(?:landed|arrived)\b|\bone more stop\b|\bbefore (?:we|i|they) (?:fly|leave|head|ship|go)(?: (?:out|off|home))?\b|\b(?:make|makes|made) it(?= (?:by|in|on|to|here|today|before)\b|\s*(?:[,;.!?]|$))|\bhey (?:bud|buddy|man|bro|boss)\b|\bstill (?=(?:carry|have|sell|make|stock)\b[^,;.!?\n]*\?)/g, " "],
  [/\bcan the (?=[^,;.!?\n]{2,40} (?:be|come|make it|arrive|get here)\b)/g, " are the "],
  [/\bbut also\b/g, " and "],
  [/\bbut (?=(?:the |only )?(?:plain|regular|white|wheat|small|large|big|sliced|uncut) (?:one|kind|type|size)s?\b|(?:sliced )?(?:thinner|thicker|smaller|larger|bigger)\s*(?:[,.!?]|$))/g, " "],
  // How a customer texts: who they are, who it's for, and small talk. Whole phrases, so no loose word can hide a "no".
  [/\b(?:write|put|print) (?:\w+ ){0,3}(?:name|happy birthday)\b(?: on (?:it|them|top|the cake))?/g, " "],
  [/\bset aside (?=\d|a |some |one |two )|\b(?:same|usual) as always\b|\b(?:after|before|on the way (?:to|from)|on my way (?:to|from)) (?:work|school|church|class)\b|\bgrew up (?:on|with|eating)\b|\bdoing (?=(?:a|our|my) )/g, " "],
  [/\bare (?:they|those|these|the) (?:\w+ ){0,3}back(?=\s*(?:\?|$|yet|today|this))/g, " "],
  [/\b(?:lol|omg|yo+|hi{2,}|hiya|heya|he+y{2,}|gonna|any chance|checking if|kinda|mostly|likes|craving|lunchtime|haha+|hehe+|homeless|shack|lola|lolo|tita|tito|kuya)s?\b|\b(?:he|she|theyll|hell|shell) (?=(?:drives?|will|ll|wants?|loves?|likes?|needs?|asked|can)\b)/g, " "],
  [/\b(send|give|get|bring|buy) (?:her|him) (?=\d|a |some )/g, "$1 "],
  // No word is this long, and looking for a slip in one is slow.
  [/([a-z]{24})[a-z]+/g, "$1"],
  [/\bsorry (?:for|about) (?:the |my |our )?(?:late|short|last minute) (?:notice|order|message|reply|request)\b/g, " "],
  [/^\s*sorry\s*[,!.]|\bkeep (?:it|them) (?=un ?(?:cut|sliced)\b|whole\b)/g, " "],
  // "Thank you! - Rosa"
  [/\b(?:thanks|thank you|thx|salamat|mahalo|regards|sincerely)\b[^a-z\d]{1,6}(?!later\b|though\b|next\b|still\b)[a-z]{2,}\s*$/g, " "],
  // What's left when "that aren't sweet" has been read.
  [/\bthat (?:is |are )?(?=\s*(?:uncut\b|sliced\b|,|$))/g, " "],
  // Ordinary kitchen talk with a word in it that could mean a no.
  [/\bhold up (?=(?:to|in|with|for|well)\b)|\b(?:mid|during|after|before|end of|start of) (?:my |our |the )?(?:mid ?)?shift\b|\bmid (?=shift|week|month)|\bthe following\b|\bgo(?:es|ing)? (?:thru|through) (?=\d|about|around|like|maybe|a lot)|\bcut (?:it|them) (?:ourselves|myself)\b|\bdrop (?:it |them )?(?:off )?(?:at|by|in) (?:the )?(?:back|front|side)\b(?: (?:door|of the \w+|entrance))?/g, " "],
  [/\b(?:burger|food|bbq|pizza|lunch|breakfast|sandwich|new|little|small|taco|noodle) (?:joint|spot|eatery|stand|truck|place|cart|shack)s?\b/g, " restaurant "],
  [/^\s*this is (?!(?:it|all|done|over|finished|enough|wrong|the|a|my|our|not|too)\b)[a-z]+(?: [a-z]+)? (?=(?:from|at|here)\b)/g, " "],
  [/\b(?:pag|mga|para(?: sa)?|sa|ng|yung|lang|namin|kami|ba|meron)\b/g, " "],
  [/\bdoing (?=(?:eggs?|brunch|breakfast|lunch|dinner|burgers?|sliders|sandwich(?:es)?|some|catering)\b)|\b(?:softest|freshest|thickest|cheapest|sturdiest|nicest)\b/g, " "],
  [/\bswitching (?:over )?((?:our|my|the) [^,;.!?\n]*) from (?:another|a different|an old|our old|our current) (?:brand|bakery|supplier|vendor|company)\b/g, " $1 "],
  [/\b(?:at|by|to|through) the back door\b|\b\d+ ?(?:%|percent) off\b/g, " "],
];
/** Plain words that turn a sentence around when they're together: "send the pita home", "cut the pita from the order". */
const TURNED =
  /\b(?:send|sending|sent|take|taking|took)\b[^.;!?\n]{1,60}\b(?:home|back|away)\b|\b(?:cut|pull|strike|take)\b[^.;!?\n]{1,60}\bfrom (?:the|my|our|this|that) (?:order|list|menu|delivery|truck)\b|\b(?:we|i|they) (?:only |just )?did\b|\bneeds? (?:some |more |a lot of |serious )*work\b|\b(?:red card|wrong|mistakes?|mistaken|credit (?:me|us)|can go|last thing|qty:? ?0)\b(?!\.\d)|\b(?:got|have) all (?:of )?(?:the|my|our)\b|\bother (?:store|shop|branch|bakery|bakers?|guys?|place|supplier|vendor)s?\b|\bswimming in\b|\b(?:is|are|was|were) (?:all )?(?:handled|covered|sorted|taken care of)\b|\bbak(?:e|es|ing) (?:all )?(?:of )?(?:our|my|their) own\b|\btalk about\b|\breasons? (?:for|why)\b|\bchok\w+|\bshrink|\bdo (?:we|i) (?:\w+ )?need\b[^,;.!?\n]*\breally\b|\b(?:is|are) [^,;.!?\n]*\b(?:required|necessary|needed)\b|\bout of (?:my|our)\b|\bsmell|\bi (?:said|meant)\b|\blook at the\b|\bneed a (?:long )?break\b|\b(?:broke|break|breaking) up\b|\bstay (?:with|at|in)\b|\bfor now\b|\bon the shelf\b|\bdogs? (?:can|ate|eats?|gets?|will|loves?)\b|\bcome on\b|\band (?:me|i|us|we) are (?:finished|done|through)\b|\btypo\b|\b(?:better|nicer|softer|cheaper|fresher) than\b(?! costco)|\b(?:do|did) (?:you|u) really\b|\bhow much (?:do|will|can|would) (?:i|we) get\b|\bget out of\b|\bcome (?:and )?(?:get|take|collect|pick up)\b|\bmoney\b|\b(?:is|are) (?:only )?for (?!me|us|you|my|our|the|a|an|\d|\w+day)|\bshort last\b|\b(?:need|want|have|like) to cut (?!\w+ (?:into|in half|thick|thin))|\b(?:have|got) (?!an? )[^.;!?\n]{1,40}\bcoming from\b|(?<=[a-z]) ?[x×*] ?0\b(?![.\d])|\btrim the\b|\bany(?:thing| of (?:them|those|these))? (?:accept|expect|exept)\b|\bsend (?:someone|somebody|anyone|a driver|the truck) to (?:take|get|collect|haul|pick up)\b|\? ?really\b|\bturn(?:ing|ed)? the\b[^.;!?\n]{1,60}\baround\b|\bstocked up on\b|\b(?:we|i) (?:r|are|am) good\b(?! (?:to|with))|\bsorry (?!for\b|about\b|to\b|i\b|we\b|im\b|if\b|its?\b|my\b|were\b|but\b|this\b|that\b)[a-z\d]|\bwho (?:asked|ordered|put|added|keeps)\b|\bcontract\b[^.;!?\n]*\b(?:up|over|done|ended|expired)\b|\bcan stay\b(?! (?:fresh|soft|good|out))/;
/** What a Japanese search can say beside a bread, and still be only a search. */
const PLAIN_JAPANESE = /(?:ください|下さい|お願いします|おねがいします|ありますか|はありますか|欲しい|ほしい|注文|配達|値段|価格|いくら|ですか|です|ます|個|袋|箱|枚|本|斤|毎週|毎日|今日|明日|月曜|火曜|水曜|木曜|金曜|土曜|日曜|日|まで|から|グアム|[をはがのとでにもへや、。！？ー・\s])+/g;

/** Whether a piece of text names a bread, or what's on one. */
const namesOurs = (part: string) => /\bseed/.test(part) || typedWords(part).some((w) => VOCABULARY.includes(w)) || eachPart(part).some((e) => e.breads.length > 0);

/** "We have 24 oz pullman. Can you send pita": a number there reads as an amount, so the size steps aside while we check what they have. */
const withoutSizeTheyHave = (typed: string) => typed.replace(/\b((?:have|got) (?:(?:already|still|got|the|some) )*)\d+[ -]?(?:oz|ounces?|inch(?:es)?) (?=[a-z])/gi, "$1");

/** Whether the text around the breads could be saying something this page doesn't understand. */
function mayMeanMore(said: string, afterNo: boolean): boolean {
  const wanted = withoutSizeTheyHave(said);
  if (TURNED.test(wanted)) return true;
  // "Can the brioche" is a no. "Can the brioche be sliced" isn't.
  const canned = /\bcan the (?:\d+ ?(?:oz|inch) )?([a-z]+)([^,;.!?\n]*)/.exec(wanted);
  if (canned && OUR_WORDS.has(canned[1]!) && !/ (?:be|come|last|go with|fit|feed|serve|make it|arrive|get here|get delivered)\b/.test(canned[2]!)) return true;
  if (/[👎🤮🤢💀🗑🙅✗✘]/u.test(wanted)) return true;
  if (/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\p{Script=Hangul}\p{Script=Cyrillic}]/u.test(wanted.replace(PLAIN_JAPANESE, " "))) return true;
  // "No pita, brioche instead" and "brioche but keep the pita out": the "no" is read, so what's left is what they want.
  const rest = ASKED_PLAINLY.reduce((t, [from, to]) => t.replace(from, to), afterNo ? wanted.replace(/\binstead\b|\bbut\s+(?:(?:we|i|anything|everything|hello|hi|definitely|please|also|just|actually)\b\s*)*(?=[,;.!?]|$)/g, " ") : wanted);
  const typed = rest.toLowerCase().match(/[a-z]+/g) ?? [];
  const slips = new Set(typed.filter(slipped));
  // "Pan de sal, brioc" is a bread still being typed.
  const last = /[a-z]\s*$/i.test(rest) ? typed.at(-1)! : "";
  if ((last.length > 2 || typed.length === 1) && !NOT_A_SLIP.test(last) && VOCABULARY.some((v) => v.startsWith(last))) slips.add(last);
  const parts = splitOrder(rest, { names: PRINTED_NAMES }), ours = (w: string) => OUR_WORDS.has(w) || slips.has(w);
  // "Pita, forks, jettison all that" points back at the pita with a word nobody knows.
  if (parts.some((p) => /\b(?:it|that|this|them|those|these)\b|\ball\s*$/.test(p.toLowerCase()) && !namesOurs(p) && unsureWords(p, ours).length > 0)) return true;
  // A part that names a bread, or what's on one, is read as a sentence. Any other short one is only something they don't list.
  return unsureWords(rest, ours, parts, namesOurs).length > 0;
}

/** "Big mistake" only has a word a bread also has. "The wheat can stay" says which. */
const saysWhich = (part: string) => typedWords(part).some((w) => /^(?:wheat|seed|seeds|sweet|sliced|uncut)$/.test(w) || (VOCABULARY.includes(w) && !DESCRIBING.has(w))) || eachPart(part).some((e) => !e.vague && e.breads.length > 0);

/** The pieces of an order that are plain by themselves. A piece that may be a "no" hides itself, and the bare names after it. */
function plainParts(typed: string): { plain: string[]; rest: string[] } {
  // "10 brioche? I said pan de sal" is one thought.
  const parts = splitOrder(typed.split(/(?<=\?)/).map((t) => (t.endsWith("?") ? t.replace(/[.!]\s+(?=[^.!]*$)/, "\n") : bySentence(t))).join(""), { names: PRINTED_NAMES });
  // "Pita is all good" says how it is. It doesn't ask for any.
  const unclear = parts.map((p) => mayMeanMore(p, false) || /\S\s+(?:is|are|was|were)\b/i.test(p));
  // "Brioche. Scratch that" may be about any of them, and so may words that only turn around when they're together.
  if (/\bmake (?:that|it|them|those)\b/i.test(typed) || parts.some((p, i) => (unclear[i] ? !saysWhich(p) : /\b(?:it|that|this|them|they|those|these|ones?)\b/i.test(p) && !namesOurs(p))) || (TURNED.test(typed.toLowerCase()) && !parts.some((p) => TURNED.test(p.toLowerCase())))) return { plain: [], rest: parts };
  const clear = new Set(partsToShow(parts, namesOurs, (w) => OUR_WORDS.has(w) || slipped(w)));
  let refusing = false;
  const plain = parts.filter((p, i) => {
    if (unclear[i]) refusing = true;
    else if (/\d(?!\d* ?-?(?:oz|ounce|inch|in\b))|\b(?:need|want|get|send|give|order|bring|just|only|please|pls|like)\b/i.test(p)) refusing = false;
    return !refusing && clear.has(p);
  });
  return { plain, rest: parts.filter((p) => !plain.includes(p)) };
}

/** Every bread a piece of the order could be turning down, by its name or by what's on it. */
function mayRuleOut(part: string): Bread[] {
  const words = typedWords(part), found = eachPart(part).flatMap((e) => e.breads);
  const said = (w: string, b: Bread) =>
    Object.hasOwn(TRAITS, w) ? (/^(?:seed|sesame|topping|topped|icing|wheat)$/.test(w) || !words.some(naming)) && TRAITS[w]!(b) : NAMES.has(w) && !found.some((f) => nameOf(f).includes(w)) && nameOf(b).includes(w);
  // "King size is overkill", "the japanese ones are too soft"
  const half = words.filter((w) => w !== "regular" && !KINDS.has(w) && !found.some((f) => nameOf(f).includes(w)));
  // "The 28 oz is too heavy", and not "10 packs in all"
  const { size } = takeSizes(foldWell(part).replace(/\b(\d+) packs\b/g, "$1 pack")), about = !found.length && /\b(?:is|are|was|were|too|ones?)\b/.test(part) && [size.oz, size.inches, size.count].some((n) => n !== undefined);
  return [...found, ...BREADS.filter((b) => words.some((w) => said(w, b)) || half.some((w) => nameOf(b).includes(w)) || (about && fits(b, size, false)))];
}

const counted = (breads: Bread[]) => `${breads.length} ${breads.length === 1 ? "item" : "items"}`;

/** No bread has a word this long or a gap this wide, and reading one is slow. Only the search sees it shortened. */
const noRuns = (text: string) => text.replace(/([\p{L}\p{M}]{200})[\p{L}\p{M}]+/gu, "$1").replace(/[^\S\n]{20,}/g, " ").replace(/\n{20,}/g, "\n");
const OWN_NO = new RegExp(`^\\s*${UP_TO},? (?:no|without|not) (wheat|white|seeds?|slices)\\s*(?:,|;| and | & )\\s*${UP_TO},? (?:no|without|not) (wheat|white|seeds?|slices)(?: please| pls)?[\\s.!?]*$`, "iu");
/** Everything a row prints. */
const printed = (b: Bread) => `${b.name}, ${b.pack}`;
/** What the last check reads. "No 12 pcs" is a no to "12 to a pack" and to "sliced in 12 pieces". */
const refusal = (asked: string) => {
  const after = afterNo(saidPlainly(asked)), typed = after?.sure ? `${after.start}, ${after.items[0]}, no ${after.not}` : saidPlainly(asked);
  const said = [...new Set([saidFirst(typed), saidFirst(typed, PIECES_TOO)])];
  return (b: Bread) => said.some((text) => ruledOut(text, printed(b))) || [asked, typed].some((text) => noToCount(text, listedCount(b)));
};
/** A look of its own at their words as typed: a no, and then this many with anything like "pc", "to a bag" or "per sleeve" after it. "No 10 packs of pita" is how many. */
const noToCount = (typed: string, count: number | undefined) =>
  count !== undefined &&
  new RegExp(`(?<![\\p{L}\\p{N}])(?:${NO}|don['’]?t (?:want|need|send|bring)|do not (?:want|need|send|bring))(?: (?:the|any|a|your|those|more|in|come|comes|by))*(?:[ -]*(?:${count}|${COUNTS[count]})(?:[ -]?(?:pcs?|pieces?|ct|counts?|pack|pk)(?![\\p{L}\\p{N}])(?! of (?!them|those))| ?(?:per|to an?|to the|in an?|in the|in each|a|each|\\/) ?${HOLDER}(?![\\p{L}\\p{N}]))| ${HOLDER}s? (?:of|with) (?:${count}|${COUNTS[count]})(?![\\p{L}\\p{N}]))`, "iu").test(typed);
/** Whether a bread prints what they said no to. Asked again before one is put on a message. */
export const refuses = (typed: string, b: Bread) => refusal(noRuns(typed))(b);
/** The last check, after everything else: a row that prints what they said no to never shows. It only takes rows away. */
const lastCheck = (typed: string, found: Found): Found => {
  const refused = refusal(typed), stays = (b: Bread) => !refused(b);
  const breads = found.breads.filter(stays), near = found.near.filter(stays);
  if (breads.length === found.breads.length && near.length === found.near.length) return found;
  if (!breads.length && !near.length) return { line: MISREAD, unsure: true, breads, near };
  const line = !breads.length && found.breads.length ? CLOSEST : found.line.replace(/^\d+ items?/, counted(breads));
  return { ...found, line, breads, near };
};
/** "Brioche? No thanks": they asked about it, turned it down and named nothing else. A comma is fine only inside a name we print: "Pullman, Regular? No thanks." */
const ASKED_THEN_NO = /^([^?.!;\n]*\p{L}[^?.!;\n]*)\?+\s*(?:no,? (?:thanks|thank (?:you|u))|not for us)(?: for us)?[\s.!]*$/iu;
const turnedDown = (asked: string): boolean => {
  const item = ASKED_THEN_NO.exec(asked)?.[1]?.trim().toLowerCase();
  return item !== undefined && (!item.includes(",") || BREADS.some((b) => b.name.toLowerCase() === item));
};
/** A search the page can stand behind. A piece that isn't clear is named beside the breads that are, and one that could be about any of them holds everything back. */
export const find = (asked: string): Found => {
  if (turnedDown(asked)) return { line: MISREAD, unsure: true, breads: [], near: [] };
  const typed = saidPlainly(noRuns(asked)), after = afterNo(typed);
  if (!after) return lastCheck(typed, withoutUnlisted(typed));
  const { start, not, items, sure } = after;
  if (sure) {
    const found = find(`${start}, ${items[0]}, no ${not}`);
    return { ...found, line: found.line.replace(/^\d+ items?$/, (n) => `${n}, leaving out ${not.replace(/^(\d+) pack$/i, "$1 to a pack").replace(/ (?:for now|today|this (?:week|time|order))$/i, "")}`) };
  }
  // What they may not want isn't shown until they say.
  const no = `${start}, ${[not, ...items].map((w) => `no ${w}`).join(", ")}`, found = find(no);
  if (found.unsure || !(found.breads.length || found.near.length)) return lastCheck(typed, withoutUnlisted(typed));
  return { ...found, line: found.line.replace(/,? leaving out.*/, ""), either: { what: items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items[0]!, yes: `${start}, ${items.join(", ")}, no ${not}`, no } };
};

/* ---------- Orders in shorthand, reasons, and a bare name after a "no" ---------- */

/** "Milc" and "porck" are the foods they sound like, so a no to one is as careful as a no to the other. */
const foodMeant = (w: string) => {
  const one = w.toLowerCase();
  if (one.length < 4 || NUMBER_WORDS.includes(one) || [one, single(one)].some((x) => VOCABULARY.includes(x) || FOODS.has(x) || OTHER.has(x) || DESCRIBING.has(x) || EVERYDAY.has(x))) return w;
  return [...FOODS].find((v) => v.length > 2 && !v.includes(" ") && ((v.length > 3 && oneSlip(one, v)) || oneSlip(one, `${v}s`))) ?? w;
};
const A_NO = "(?:no|not|without|skip|minus|hold|stop|cancel|drop)(?: the| any)?";
/** What bread comes in. */
const HOLDER = "(bag|pack|package|packet|pkg|pk|sleeve|bundle|tray|wrapper)";
/** "At least 6 per bag" and "12 per bag max" stay a range. */
const asCount = (all: string, n: string, _holder: string, at: number, whole: string) =>
  /(?:at (?:least|most)|min(?:imum)?(?: of)?|max(?:imum)?(?: of)?|(?:fewer|less|more) than|or (?:more|less|fewer|bigger|smaller))\s*$/i.test(whole.slice(0, at)) || /^\s*(?:max|min|or (?:more|less|fewer|up))/i.test(whole.slice(at + all.length)) || /\bor (?:more|less|fewer)\b/i.test(all) ? `${inDigits(n)} per pack` : `${inDigits(n)} pack`;
const NOT_ABOUT_FOOD = (reason: string) => !FOR_HEALTH.test(foldWell(reason)) && !/\b(?:eat|safe|(?:can|could|should|may)(?:not|n['’]?t| not) have|(?:not|never) have|religio\w*|fast(?:ing)?|lent|pregnan\w*|vegan|vegetarian)\b/i.test(reason);
/** A bread of ours, or of another bakery's. */
const aBread = (what: string) => isOurs(what) || new RegExp(`^(?:${ELSEWHERE_BAKED})(?: (?:rolls?|buns?|breads?|loa(?:f|ves)))?$`, "i").test(what.trim());
/** Why they don't want it isn't part of the order. A reason about someone's health stays. */
const IN_SHORT: Rules = [
  // "A dozen to a bag"
  [new RegExp(`(?<![\\p{L}\\p{N}])(half (?:a )?|(?:a |one )?)dozen(?= ?(?:per|to|in|a|each|\\/) ?(?:(?:a|the|each|every) )?${HOLDER}(?![\\p{L}\\p{N}]))`, "giu"), (_: string, half: string) => (/half/i.test(half) ? "6" : "12")],
  // However the bag is put, it's how many come in one: "10 pc per bag", "nine to a bag", "9 a bag", "9/bag", "9 count bags". "$5 a bag" is a price.
  [new RegExp(`(?<![\\p{L}\\p{N}$.])${COUNT_OF}[ -]?(?:(?:pcs?|pieces?|ct|counts?|buns?|rolls?)[ -]?)?(?:(?:per|to|in|to (?:a|the|each|every)|in (?:a|the|each|every|one)|a|an|each|every|come in (?:a|the|each))|\\/) ?${HOLDER}(?![\\p{L}\\p{N}])`, "giu"), asCount],
  [new RegExp(`(?<![\\p{L}\\p{N}$.])${COUNT_OF}[ -]?(?:pcs?|pieces?|ct|counts?)[ -]?${HOLDER}s?(?![\\p{L}\\p{N}])`, "giu"), (_: string, n: string) => `${inDigits(n)} pack`],
  // "Not in bags of 9"
  [new RegExp(`(?<![\\p{L}\\p{N}])(${NO}|don['’]?t (?:want|need|send)|do not (?:want|need|send))(?: (?:in|any|the|by|a|more|your|those))* ${HOLDER}s? (?:of|with) ${COUNT_OF}(?: (?:pcs?|pieces?|buns?|rolls?|each|in (?:it|them)))?(?![\\p{L}\\p{N}])`, "giu"), (_: string, no: string, _holder: string, n: string) => `${no} ${inDigits(n)} pack`],
  // "Burger buns, the 4 to a bag is too small for us"
  [new RegExp(`(?<=\\p{L}[^;!?\\n]*?)[\\s,.]+(?:(?:but|and|the|your) )*(\\d+ pack) (?:(?:is|are|was|were) )?(?:(?:way|much|just|a (?:bit|little)|kind of|kinda|really) )*too (?:small|big|large|little|many|few|much)(?: for (?:us|me|our \\p{L}+))?(?=\\s*(?:[,;.!?\\n]|$))`, "giu"), ", no $1 ;"],
  // "Brioche sliders" are brioche buns, whatever size they have in mind.
  [/(?<![\p{L}\p{N}])(brioche|king|wheat|seeded) sliders?(?: (?:buns?|rolls?))?(?![\p{L}\p{N}])/giu, "$1 buns for sliders"],
  [/(?<![\p{L}\p{N}])(no|without) (\p{L}{4,})(?![\p{L}'’-])/giu, (_: string, no: string, w: string) => `${no} ${foodMeant(w)}`],
  // "No taro, our customers hate it", "no brioche because it goes stale"
  [new RegExp(`(?<![\\p{L}\\p{N}])(${A_NO}) ([^,;.!?()\\n]+?)(\\s*[,;.(-]*\\s*(?:(?:because|cuz|coz|cause|since) [^,;.!?()\\n]+|(?:(?:our|my|the|most) )?(?:(?:customers?|guests?|people|kids?|everyone|everybody|staff|boss|chef|they|we|i) (?:(?:just|really|all) )*(?:hates?|(?:don['’]?t|doesn['’]?t|do not|does not|never|won['’]?t) (?:\\p{L}+ )?(?:like|want|buy|order|sell|touch)s?)|(?:nobody|no ?one) (?:(?:here|ever|really) )*(?:buys?|likes?|wants?|orders?|touches)) (?:it|them|that|those|these)|(?:we|i)(?:['’]?ve)? (?:(?:still|already) )?(?:have |got |have got )?(?:enough|plenty|lots|a lot|too many|too much)(?: (?:of (?:it|them|those|that)|already|left|here|now|in stock|on hand|for now|as it is))*)\\)?)(?=\\s*(?:[,;.!?\\n]|$))`, "giu"), (all: string, no: string, not: string, why: string) => (aBread(not) && NOT_ABOUT_FOOD(why) ? `${no} ${not} ; ` : all)],
  // "Taro x, pan de sal 2 cs"
  [/^\s*([^,;.!?()\n]+?) x\s*[,;\n]\s*(?=[^]*\p{L})/iu, (all: string, not: string) => (isBread(not) ? `no ${not} ; ` : all)],
  // "Rolls !taro"
  [/(?<=^|[\s,(])!(?=\p{L}{3})/gu, "no "],
  // "Cut the taro, 3 cs pan de sal"
  [/^\s*cut (?:out )?(?:the |all the )?([^,;.!?()\n]+?)\s*[,;.\n]\s*(?=(?:(?:and|just|only|need|send) )*\d+ [^]*\p{L})/iu, (all: string, not: string, at: number, whole: string) => (isBread(not) && !/\b(?:into|in|thick|thin)\b/i.test(not) && namesBread(whole.slice(at + all.length)) ? `no ${not} ; ` : all)],
  // "No need taro, pan de sal lang"
  [/(?<![\p{L}\p{N}])no need (?:of |ng |na )?([^,;.!?()\n]+?)\s*[,;.\n]\s*(?=[^]*\p{L})/giu, (all: string, not: string) => (isBread(not) ? `no ${not} ; ` : all)],
  // "Is there no more taro?" asks for it.
  [/^\s*(?:is there|are there|do you have|you have|you got|u have)(?: really)? no more (?:of the |of your )?([^,;.!?()\n]+?)(?: left| today| now)?\s*\?*\s*$/iu, (all: string, what: string) => (isBread(what) ? `do you have ${what}` : all)],
];
const saidPlainly = (text: string) => saidFirst(text, IN_SHORT);

/** A word that may only say which kind: "rolls, no taro, raisin". */
const JUST_WHICH = /^(?:wheat|white|whole ?wheat|king|sweet|raisin|taro|cinnamon|butter|japanese|spanish|pumpkin|apple|custard|seeded|plain)$/i;
/** "Pan de leche, large" is one name. */
const ITS_SIZE = /^(?:large|small|regular|half(?: loaf)?|uncut(?: loaf)?|\d+[ -]?pack|sliced|(?:un)?cut|half)$/i;
const AFTER_NO = /^([^;.!?\n]*\p{L}[^;.!?\n]*?)\s*,\s*(?:(?:and|but) )?(?:no|not|without|skip|minus|hold the) (?:the |any )?([^,;.!?\n]+?)\s*,\s*([^;.!?\n]+?)(?:,? (?:please|pls|thanks|thank you))*[\s.!?]*$/iu;
/**
 * What comes after a no and a comma. One bread by itself is wanted: "pita, no focaccia, croutons". A list, or a word that
 * only says which kind, may go either way: "pita, no focaccia, croutons and taro rolls", "rolls, no taro, raisin".
 */
function afterNo(typed: string): { start: string; not: string; items: string[]; sure: boolean } | null {
  const [, start, not, end] = AFTER_NO.exec(typed) ?? [];
  if (!start || !not || !end || /\d(?! ?-?(?:oz|inch|pack))|\b(?:also|plus|just|only|need|want|send|get|give|but|or|nor|instead|for|by|on|is|are|with)\b/i.test(end)) return null;
  const no = new RegExp(`(?<![\\p{L}\\p{N}])(?:${NO})(?![\\p{L}\\p{N}])`, "iu");
  if (no.test(start) || no.test(end) || /\b(?:and|or|nor)\b/i.test(not) || !(isBread(not) || /^\d+ pack$/i.test(not)) || !namesBread(start)) return null;
  const items = end.replace(/^(?:and|&)\s+/i, "").split(/\s*,\s*(?:(?:and|&) )?|\s+(?:and|&)\s+|\s*\+\s*/i).map((w) => w.trim()).filter(Boolean);
  if (!items.length || items.some((w) => !isBread(w) || ITS_SIZE.test(w))) return null;
  // "Buns, no king, brioche" and "bread, no wheat, sourdough" say which. Beside a pita they're a bread of their own.
  const which = /^(?:and|&)\s/i.test(end) || JUST_WHICH.test(items[0]!) || (/^(?:brioche|sourdough)$/i.test(items[0]!) && /\b(?:buns?|breads?|loa(?:f|ves))\b/i.test(start));
  return { start, not, items, sure: items.length === 1 && !which };
}

/* ---------- Breads they name that aren't on the list ---------- */

/** Bakers' names for things this list doesn't have. Any other word before "rolls", "buns" or "bread" is found by not being one of ours. */
const ELSEWHERE_BAKED =
  "bagels?|donuts?|doughnuts?|donut holes?|croissants?|scones?|brownies?|waffles?|pancakes?|biscuits?|pretzels?|cookies?|crackers?|breadsticks?|tortillas?|baguettes?|ciabattas?|naan|danish(?:es)?|hoag(?:ies?|y|eys?)|kaisers?|bolillos?|teleras?|conchas?|churros?|arepas?|injera|crumpets?|parathas?|rotis?|chapatis?|lavash|matzo|challah|brat(?:wurst)? buns?|babkas?|brioches? a tete|panettones?|stollen|strudels?|eclairs?|cream puffs?|cannolis?|macarons?|macaroons?|madeleines?|muffin tops?|bear claws?|fritters?|beignets?|crullers?|kolaches?|popovers?|cornbread|flatbreads? pizzas?|pizza(?: crusts?| dough| shells?)?|po ?boys?|bao(?: buns?)?|siopao|ensaymadas?|ensaimadas?|pianono|mamon|hopia|monay|putok|empanadas?|lumpia(?: wrappers?)?|wraps?|cakes?|cheesecakes?|tarts?|quiches?|crepes?|pastelillos?|bunelos|bonelos|rosketti|guyuria|latiya|titiyas|(?:garlic|pretzel|dough) (?:knots?|twists?|sticks?)|(?:sub(?:marine)?|sandwich|hero|grinder|deli|lobster|potato|hawaiian|onion|yeast|crescent|parker house|garlic|rye|pumpernickel|multigrain|corn|french|italian|cuban|portuguese|vienna|hot cross|steamed|monkey|soda|banana|zucchini) (?:rolls?|buns?|breads?|loa(?:f|ves))";
const HOW_IT_LOOKS = "(?:(?:\\d+ ?-?inch|whole ?wheat|wheat|white|plain|soft|hard|crusty|sweet|sliced|large|small|big|little|mini|jumbo|long|fresh|frozen|toasted|regular|seeded|glazed|day old)[ -])";
const BAKED_NAME = new RegExp(`(?<![\\p{L}\\p{N}'’-])${HOW_IT_LOOKS}*(?:(?:${ELSEWHERE_BAKED})(?: (?:rolls?|buns?|breads?|loa(?:f|ves)))?|(\\p{L}{3,})(?: sweet)? (?:rolls?|buns?|breads?|loa(?:f|ves)|muffins?|cakes?|pies?))(?![\\p{L}\\p{N}'’-])`, "giu");
/** Words that say how a bread is, or name an allergen. "No holes" and "no nut bread" are never read as another bread. */
const ABOUT_THE_BREAD = /^(?:holes?|crusts?|slices?|ends?|edges?|heels?|spots?|pieces?|toppings?|flavou?rs?|seeds?|grains?|fillings?|swirls?|creases?|cuts?|sizes?|colou?rs?|extras?|additives?|preservatives?|chemicals?|calories|carbs|sugars?|spices?|herbs?|oils?|fats?|allergens?|allergies|traces?|ingredients?|nuts?|gluten|wheat|dairy|milk|eggs?|soy|sesame|vegan|kosher|halal|keto|free|ounces?|oz|inch(?:es)?|pounds?|lbs?|whole|seeded|unseeded|wrong|right|same|new|old|full|thanks|yes|yesterday|leftover|stale|moldy|dog)$/i;
/** Ours by another name: "no wiener rolls" is a no to the hot dog buns. */
const OURS_TOO = /^(?:frank\w*|wieners?|weiners?|hot ?dogs?|red ?hots?|coneys?|pandes\w*|pand[ei]s\w*|loaf|sliced|bakery|american|day|every|other|another|some|more|which|what|your|this|that|these|those|any|all|the|our|for|and|with|but|not|just|only|need|want|send|get|have|like|bring|brings|give|buy|sell|make|bake|dinner|sandwich bread)$/i;
const bones = (w: string) => w.toLowerCase().replace(/ph/g, "f").replace(/c(?=[eiy])/g, "s").replace(/[cq]/g, "k").replace(/ck/g, "k").replace(/z/g, "s").replace(/(.)\1+/g, "$1").replace(/(?!^)[aeiouyh]/g, "").replace(/s$/, "");
/** "Kinnamon" sounds like one of ours, so it's a slip and not another bread. */
const soundsLikeOurs = (w: string) => bones(w).length > 1 && [...VOCABULARY, ...FOODS].some((v) => v.length > 3 && (oneSlip(single(w), v) || bones(v) === bones(w)));
const strange = (w: string) => {
  const one = single(fold(w));
  return !ABOUT_THE_BREAD.test(one) && !OURS_TOO.test(one) && !VOCABULARY.includes(one) && !DESCRIBING.has(one) && !EVERYDAY.has(one) && !NUMBER_WORDS.includes(one) && !Object.hasOwn(TRAITS, one) && !VOCABULARY.includes(meant(one, false));
};
/** Listed breads that stand in for the ones that aren't. Two sets, because "what else is sweet" would miss the first one. */
const STAND_INS = [["kababayan", "croutons", "pumpkin pie"], ["custard pie", "bread crumbs", "apple turnovers"]].map((set) => set.map((typed) => ({ typed, is: (b: Bread) => fold(b.name).startsWith(typed.replace(/s$/, "")) })));

/**
 * "10 wheat bread no hoagie rolls 5 hamburger buns": there's nothing to take off the list, and the rest of the order is as clear as it would be
 * beside a bread we do list. So a listed one stands in for the name, and the order is read. If the stand-in is turned down, so was the name,
 * and what's left is the answer. If the stand-in is wanted, they're asking for something that isn't here, and the usual search answers.
 */
function withoutUnlisted(typed: string): Found {
  const names: string[] = [], guessed: string[] = [];
  for (const m of typed.matchAll(BAKED_NAME)) if ((m[1] === undefined || (strange(m[1]) && !FOODS.has(single(m[1].toLowerCase())) && !soundsLikeOurs(m[1]))) && !names.includes(m[0])) {
    names.push(m[0]);
    if (m[1] !== undefined) guessed.push(m[0]);
  }
  const usual = findAll(typed);
  // "No rye bread" and "no garlic knots" are breads. Any other word for a food may be about what they can eat.
  if (/^We can’t tell from here/.test(usual.line) && (guessed.length || !names.length)) return usual;
  // A word nobody taught the page, in an order it can't read otherwise.
  if (!names.length && !usual.breads.length && !usual.near.length) for (const m of typed.matchAll(/(?<![\p{L}\p{N}'’-])\p{L}{3,}s(?![\p{L}\p{N}'’-])/gu)) if (!/ss$/i.test(m[0]) && strange(m[0]) && !OTHER.has(single(m[0].toLowerCase())) && !FOODS.has(single(m[0].toLowerCase())) && !soundsLikeOurs(m[0]) && !names.includes(m[0])) {
    names.push(m[0]);
    guessed.push(m[0]);
  }
  if (!names.length || names.length > 3) return usual;
  // "No hoagie rolls, white bread" is one no, because the name isn't a bread they could be listing with ours.
  const leading = new RegExp(`^\\s*((?:no|not|skip|without|minus|forget|hold)(?: the| any)?) (${names[0]!.replace(/[^\p{L}\p{N} ]/gu, ".")})\\s*,\\s*([^,;.!?\\n]+)$`, "iu").exec(typed);
  const order = leading && !/\b(?:or|nor)\b/i.test(leading[3]!) && isBread(leading[3]!) ? `${leading[3]}, no ${leading[2]}` : typed;
  const inPlace = (set: (typeof STAND_INS)[number], which: string[]) => which.reduce((t, name) => t.split(` x ${name}`).join(`, no ${name}`).split(name).join(set[names.indexOf(name)]!.typed), order);
  const rowsOf = (f: Found) => [...f.breads, ...f.near];
  // A word nobody taught the page may still mean one of ours. What a no to it alone rules out stays out.
  const out = new Set(guessed.flatMap((name) => [...look(`no ${name}`).out]));
  const gone = (f: Found, set: (typeof STAND_INS)[number], name: string) => {
    const stand = set[names.indexOf(name)]!;
    return !rowsOf(f).some(stand.is) && !(f.rest ?? "").toLowerCase().includes(stand.typed);
  };
  const [first, second] = STAND_INS as [(typeof STAND_INS)[number], (typeof STAND_INS)[number]];
  if ([...first, ...second].some((s) => typed.toLowerCase().includes(s.typed.replace(/s$/, "")))) return usual;
  const read = findAll(inPlace(first, names));
  if (read.unsure || !rowsOf(read).length) return usual;
  const not = names.filter((name) => gone(read, first, name));
  if (!not.length) return usual;
  const [a, b] = [findAll(inPlace(first, not)), findAll(inPlace(second, not))];
  if (a.unsure || !rowsOf(a).length || rowsOf(a).some((x) => out.has(x)) || not.some((name) => !gone(a, first, name))) return usual;
  // Each stand-in goes back in where the other reading shows it.
  const back = (list: Bread[], other: Bread[]) => BREADS.filter((x) => list.includes(x) || (first.some((s) => s.is(x)) && other.includes(x)));
  const agree = not.every((name) => gone(b, second, name)) && !b.unsure;
  const breads = agree ? back(a.breads, b.breads) : a.breads, near = agree ? back(a.near, b.near) : a.near;
  const same = breads.length === a.breads.length && near.length === a.near.length;
  return same ? a : { ...a, breads, near, line: a.line.replace(/^\d+ items?/, counted(breads)) };
}
function findAll(asked: string): Found {
  const query = noRuns(asked);
  // "Pullman no wheat and hamburger buns no seeds": each keeps its own "no".
  const own = OWN_NO.exec(query);
  if (own && isOurs(withoutAmount(bare(own[1]!))) && isOurs(withoutAmount(bare(own[3]!)))) {
    const each = [find(`${own[1]} no ${own[2]}`), find(`${own[3]} no ${own[4]}`)], both = [...new Set(each.flatMap((f) => [...f.breads, ...f.near]))];
    if (each.every((f) => f.breads.length || f.near.length)) return { line: CLOSEST, note: IF_ALLERGY, breads: [], near: both };
  }
  const base = () => {
    const only = KIND_ONLY.exec(query);
    return only ? onlyKind(findPlain(query), (only[2] ?? only[3] ?? only[4])!, only[5]!) : findPlain(query);
  };
  // "Pita but not frozen", "cinnamon rolls no icing": the bread may be the one, and nothing here says.
  const parts: string[] = [];
  const known = query.replace(NOT_PRINTED, (all) => (parts.push(all.replace(/^[\s,]*(?:(?:but|and|just|please|with)\s+)*|\s+$/gi, "")), " "));
  if (!parts.length || !namesBread(known)) return base();
  const cantTell = `We can’t tell the ${parts.map((p) => `“${p}”`).join(" or ")} part from here. Ask us.`;
  const topped = parts.some((p) => ON_TOP.test(p)), sliced = parts.every((p) => SLICES.test(p));
  // The Raisin Roll is listed as sliced, so "no slices" turns it down.
  const about = findPlain(known), all = [...about.breads, ...about.near].filter((b) => !(sliced && /^sliced/i.test(b.pack)));
  if (sliced) {
    // "Pullman, no slices" has an answer: one is listed as not sliced. An uncut loaf of another bread isn't one.
    const now = base(), shown = [...now.breads, ...now.near];
    if (shown.some((b) => all.includes(b))) return now.near.length && !shown.some(notSliced) ? { ...now, note: [cantTell, now.note].filter(Boolean).join(" ") } : now;
  }
  // "Not sliced, pullman and pita": one of those comes uncut, so this isn't a thing we can't tell.
  if (!all.length || (sliced && all.some(notSliced) && !parts.some((p) => /\b(?:thick|thin|big)\b/i.test(p)))) return base();
  // "Rolls, no icing" leaves the topped ones off. "Cinnamon rolls no icing" asks for one by name.
  const typed = typedWords(known), plain = topped ? all.filter((b) => !TOPPED.has(b) || namesTyped(typed, all).some((n) => family(n) === family(b))) : all;
  return { ...about, line: CLOSEST, note: [cantTell, about.note].filter(Boolean).join(" "), breads: [], near: plain.length ? plain : all };
}
/** "Wheat only: hamburger buns, pita": there's no wheat pita here, so the pita is named and not shown. */
function onlyKind(found: Found, kind: string, list: string): Found {
  const is = (b: Bread) => (/japanese/i.test(kind) ? /japanese/i.test(b.name) : TRAITS.wheat!(b) === /wheat/i.test(kind));
  if ([...found.breads, ...found.near].every(is)) return found;
  const breads = found.breads.filter(is), near = found.near.filter(is), shown = [...breads, ...near];
  if (!shown.length) return { line: NOT_HERE, breads: [], near: [] };
  const missing = list.split(/\s*[,\n&]\s*(?:and )?|\s+and\s+/i).filter((item) => /\p{L}/u.test(item) && !shown.some((b) => [...findPlain(item).breads, ...findPlain(item).near].includes(b)));
  return { ...found, breads, near, line: breads.length ? `${counted(breads)}${missing.length ? " for part of your order" : ""}` : CLOSEST, rest: missing.length ? `Also in your question: ${missing.map((m) => m.trim()).join(", ")}.` : found.rest };
}
/** What the list never says about a bread: how it's made, what's on top, the color of its crust, how it's sliced. */
const ON_TOP = /\b(?:ic(?:ing|ed)|glazed?|frost(?:ing|ed)|sugar|unglazed|un-?iced|unfrosted)\b/i, SLICES = /\bslic\w+/i;
const MADE = "(?:organic|imported|local|locally made|frozen|day[- ]old|homemade|handmade|gourmet|artisan|(?:too |so |very )(?:oily|greasy|salty|dry|hard|crumbly|dense|chewy|doughy|crusty))(?: (?:ones?|kind|type))?";
const TOP = "(?:white |sugar |sweet |extra |thick |powdered )?(?:icing|glaze|frosting)(?: on (?:top|it|them|the top))?|(?:powdered |any |white )?sugar (?:on (?:top|it|them|the top)|coating|topping|glaze)|(?:iced|glazed|frosted)(?: ones?)?";
const CRUST = "(?:too )?(?:dark|light|brown|golden|burnt|burned|pale|black)(?:er)? crusts?|crusts? (?:too )?(?:dark|light|brown|golden|burnt|burned|pale|black)|(?:too |over ?)(?:dark|brown|burnt|baked)|burnt|burned";
/** Not "no 12 slice": the Raisin Roll is listed in 12 slices, so a number may turn it down. */
const CUTS = "(?:thick |thin |big )?slices?|slicing";
const NOT_PRINTED = new RegExp(`\\s*,?\\s*\\b(?:(?:but|and|just|please|with) )*(?:(?:not|non) (?:the )?${MADE}|not (?:pre-?)?sliced|(?:not|no|without|w/o|minus|hold|skip|leave off|dont want|don['’]t want|do not want) (?:the |any |a )?(?:${TOP}|${CRUST}|${CUTS})(?: (?:or|and) (?:no )?(?:${TOP}|${CRUST}))*|(?:unglazed|un-?iced|unfrosted))(?=(?:\\s*(?:please|pls|plz|thanks|thank you|thx|tnx))*\\s*(?:[,;.!?)\\n]|$))`, "gi");
function findPlain(query: string): Found {
  const { found, wanted, afterNo, out } = look(query);
  if (!(found.breads.length || found.near.length) || !mayMeanMore(wanted, afterNo)) return found;
  const held: Found = { line: MISREAD, unsure: true, held: true, breads: [], near: [] };
  const typed = withoutSizeTheyHave(inOurLetters(query.trim()));
  const { plain, rest } = plainParts(typed);
  if (!plain.length) return held;
  const again = look(plain.join("\n")).found;
  // "10 burger buns, trim the brioche": the brioche buns are burger buns too, and stay hidden.
  const hidden = new Set([...out, ...rest.flatMap(mayRuleOut)]);
  const kept = (list: Bread[]) => list.filter((b) => !hidden.has(b));
  const breads = kept(again.breads), near = kept(again.near);
  if (!breads.length && !near.length) return held;
  const left = rest.map((p) => p.trim()).filter((p) => namesOurs(p) || couldBeGoods(p, typed)).map((p) => asTyped(p.toLowerCase().replace(/['’‘`´]/g, ""), query));
  const also = [again.rest?.replace(/^Also in your question: |\.$/g, ""), ...left].filter(Boolean).join(", ");
  // Counted after everything they may have ruled out is gone.
  return { ...again, line: breads.length ? `${counted(breads)} for part of your order` : again.line, rest: also ? `Also in your question: ${also}.` : undefined, breads, near };
}

/** "Also 10 pita", "5 of these and 10 pita", "we make burgers with it": what they add beside the bread they tapped. */
const BESIDE_IT = /^\W*(?:and|also|plus)\b|\b(?:also|too|as well|along with|on top of|both)\b|\b(?:of|with|use|slice|cut|bake|serve|toast) (?:it|them|this|these|those)\b/i;
/** They tapped the 28 oz Pullman and wrote "can I get the 24 oz": that's the other Pullman. */
const SIZE_SAID = /\b\d+(?=[ -]?(?:oz|ounces?)\b)|\b(?:small|large)\b(?! (?:orders?|part(?:y|ies)|groups?|events?|amounts?|quantit(?:y|ies)|batch(?:es)?|cafe|restaurant|kitchen|hotel|store|business)\b)|\bhalf\b(?= loa(?:f|ves)\b)|\buncut\b/gi;
function otherSize(text: string, from: Bread): boolean {
  const said = text.toLowerCase().match(SIZE_SAID) ?? [], prints = (b: Bread, size: string) => new RegExp(`\\b${size}\\b(?! to a)`, "i").test(printed(b)), kind = (b: Bread) => b.name.split(",")[0];
  return !said.some((size) => prints(from, size)) && BREADS.some((b) => b !== from && kind(b) === kind(from) && said.some((size) => prints(b, size)));
}
/**
 * They tapped one bread, then wrote about another: "make that 2 cs focaccia only", "no pullman". The sheet asks whether
 * the first still belongs, and their words stay as they are either way.
 */
export function movedOn(asked: string, from: Bread): boolean {
  const text = saidPlainly(noRuns(asked));
  if (look(text).out.has(from) || turnsAway(saidFirst(text), from.name.replace(/ (?:bread|loaf)$/i, ""), printed(from))) return true;
  if (refuses(text, from) || otherSize(text, from)) return true;
  // "Can I get pita instead" is still the pita they tapped.
  const { breads, near, unsure } = find(text.replace(/\s+instead(?=(?: (?:please|pls))?[\s.?!]*$)/i, ""));
  // Nothing was guessed, but it does name a bread, this one or another.
  if (unsure) return mayRuleOut(text).length > 0;
  const about = [...breads, ...near];
  // "Need 5 by Friday" and "unsliced possible?" are about the bread they tapped.
  const names = typedWords(text).some((w) => w !== "bread" && w !== "loaf" && (naming(w) || naming(meant(w, false))));
  return names && about.length > 0 && !about.includes(from) && !BESIDE_IT.test(text);
}

/** "Hamburger buns > brioche", "x wheat": the sign may turn it down, or may not. */
const MAYBE_NO = /(?<=^|[\s,;(])(?<!\d\s*(?:(?:cases?|cs|bags?|packs?|pks?|box(?:es)?|dozen|doz|pcs|pieces?|loa(?:f|ves)|trays?)\s*)?)(?:x|×|[<>]+|≠|!=|~+)\s*(?!(?:large|lg|big|tra)\b)(\p{L}[^,;.!?\n<>×≠~]*?)(?=\s*(?:[,;.!?\n<>×≠~]|\bx (?!\d)|$))/giu;
/** "Whole wheat, no Sungrain" is their wheat bread. */
const WHEAT_FIRST = /^(?:whole ?)?wheat (?:no|not|except|but|without|minus)\b/;
/** All that's left after a "no" is "what else". */
const OPEN_QUESTION = /^[\s,;.!?-]*(?:(?:i|we|so|and|but|then|ok|well)\b[\s,;.!?-]*)*(?:(?:whats|what|anything|something|got anything|have anything|any) else|(?:got )?(?:any|what|which) other (?:loa(?:f|ves)|breads?|buns?|rolls?|muffins?|pies?|pastr(?:y|ies)|kinds?|types?|ones?|flavors?)|what (?:do|would|can|could) (?:you|u|yall)(?: guys)? (?:recommend|suggest|have|got)|(?:any |what |got )*(?:other )?(?:alternatives?|suggestions?|recommendations?|options?|ideas))(?: (?:do|can|could|would|is|are|you|u|yall|guys|we|i|have|got|there|sell|make|bake|carry|offer|recommend|suggest|good|available|get|try|today|instead|please|pls))*[\s,;.!?]*$/;
/** "No 12 slice": their pages don't say how many slices a loaf has. */
const NO_SLICES = new RegExp(`\\b(?:${NO}) (?:${SMALL} )*\\d+ ?slices?\\b`);
function look(query: string): { found: Found; wanted: string; afterNo: boolean; out: Set<Bread> } {
  const read = inOurLetters(query.trim());
  const liked = LIKE_THEIRS.reduce((t, like) => t.replace(like, " "), read);
  const theirs = (/\p{L}{3}/u.test(liked) ? liked : read).replace(BRAND_BREAD, " sliced white bread ").replace(CINNABON, " cinnamon rolls ");
  // What they named first is shown, and what the sign may turn down is held back and named.
  const signs = new Set<Bread>(), signed: string[] = [];
  const typed = burgerPlace(theirs).replace(MAYBE_NO, (all: string, item: string) => {
    const about = covered(foldWell(takeAmounts(item)));
    if (!about?.breads.length) return all;
    about.breads.forEach((b) => signs.add(b));
    signed.push(item.trim());
    return " , ";
  });
  const plain = foldWell(typed);
  const cant = "We can’t tell from here. Ask us.";


  // What they don't want is read from the whole text first, so it can't come back as another part of the order.
  const { wanted, out, sure, unread, food, left, doubt } = leaveOut(withoutNameCommas(typed.replace(/\b(american baker)(?:ies|ys|y[’']s)\b/gi, "$1y")).replace(NOT_WHEN, (all) => (/\d{1,2}-\d{1,2}\b(?!-)|\b(?:16|21|26|31)\/\d/.test(all) && !/[a-z]{3}/i.test(all.replace(/\b(?:not|never|no|except)\b/gi, "")) ? all : " ")).replace(WHENS, " "));
  const rulesOut = out.size > 0, open = rulesOut && OPEN_QUESTION.test(wanted.toLowerCase());
  for (const b of signs) out.add(b);
  const nothing = (line: string) => ({ found: { line, breads: [], near: [], unsure: line === MISREAD }, wanted, afterNo: rulesOut, out });
  // Nothing the bakery publishes says what's in a bread, so no bread is ever shown for these.
  if (aboutTheLabel(typed, plain)) return nothing(cant);
  if (signed.length && !namesOurs(typed)) return nothing(MISREAD);
  // A "no" this page can't read may be about any of them.
  if (unread || NO_SLICES.test(plain)) return nothing(MISREAD);
  // "American Bakery only" leaves out the two that carry another brand's name.
  const goods = wanted.replace(CHAT, " ").replace(OUR_NAME, " ");
  const ours = goods !== wanted.replace(CHAT, " ") && !/\broman\b|\bsun ?grain\b|\bbrands\b/.test(plain);
  const everything = ours && !rulesOut && !/[\p{L}\p{N}]/u.test(goods.replace(/\b(?:only|the|all|just|your|items?|products?|list|full|please)\b/g, ""));
  const byUs = ours && !(everything && !/\bonly\b/.test(goods));
  // After a "no", a size or a color alone never brings in a bread of another kind.
  const namesKind = typedWords(typed).some((w) => naming(w) || naming(meant(w, false)));
  /** The last look at every bread before the page has it. */
  const kept = (list: Bread[]) => list.filter((b) => !out.has(b) && !(byUs && /\bbrand\b/.test(b.pack)));
  // Their page says "with seeds", not which seeds.
  if (/\bsesame\b/.test(foldWell(wanted))) return { found: { line: cant, breads: [], near: kept(named("Hamburger Buns with Seeds")) }, wanted, afterNo: rulesOut, out };
  const each = rulesOut && /^[\s,;.!?]*(?:(?:i|we|need|want|get|send|us|me|show|give|have) )*(?:any|every|all)(?:thing| (?:of )?(?:the |your )?(?:breads?|items?|products?))?[\s,;.!?]*$/.test(wanted) ? [{ breads: kept(BREADS), all: true }] : everything ? [{ breads: kept(BREADS), all: true }] : eachPart(ours ? goods : wanted).map((e) => (e.vague && rulesOut && namesKind && !WHEAT_FIRST.test(foldWell(typed)) ? { ...e, breads: [], unnamed: e.breads.length ? e.text : undefined } : { ...e, breads: kept(e.breads), unnamed: e.apart && rulesOut && !/\b(?:wheat|white|plain|regular|normal|ordinary)\b/i.test(e.text ?? "") ? e.text : undefined }));
  const exact = each.filter((e: Part) => !e.general && e.breads.length);
  const breads = [...new Set((exact.length ? exact : each).flatMap((e) => e.breads))];
  // "Whole wheat, no Sungrain": the one that says "whole" is out, and their other wheat bread is near.
  const second = !breads.length && rulesOut;
  if (second) breads.push(...new Set(each.flatMap((e: Part) => kept(e.also ?? []))));
  const note = [offListLine(foldWell(wanted)), topic(plain)].filter(Boolean).join(" ") || undefined;
  if (!breads.length && rulesOut && /\b(?:any|some)thing\b.*\b(?:sandwich|toast)/.test(plain)) breads.push(...kept(BREADS.filter((b) => b.group === "loaves" && !/^(?:Croutons|Bread Crumbs)$/.test(b.name))));
  // "Not a fan of raisin bread, what else": the rest of that shelf.
  if (!breads.length && open) {
    const shelves = new Set([...out].map((b) => b.group)), shelf = kept(BREADS.filter((b) => shelves.has(b.group)));
    if (shelf.length) return { found: { line: food ? CLOSEST_NO_WHEAT : CLOSEST, note: food ? IF_ALLERGY : undefined, breads: [], near: shelf }, wanted: "", afterNo: true, out };
  }
  // "Thanks for the croutons! Can I get more": nothing else says which bread.
  const thanked = !breads.length && !rulesOut ? wanted.replace(/\b(?:thanks|thank (?:you|u)) for (?:the|your|all)\b/gi, " ") : wanted;
  if (thanked !== wanted) return look(thanked);
  const sizes = each.flatMap((e: Part) => e.note ?? [])[0];
  if (!breads.length) return nothing(sizes ?? note ?? (each.some((e: Part) => e.unmet) || /\bpizza ?(?:pie )?(?:crusts?|shells?|bases?)\b/.test(plain) ? NOT_HERE : rulesOut ? MISREAD : NO_MATCH));

  // Beside a bread, "that" would sound like the bread.
  const beside = [note?.replace(NOT_HERE, confirm(typed)), sizes, food && IF_ALLERGY].filter(Boolean).join(" ") || undefined;
  const missed = [...each.flatMap((e: Part) => (e.rest && couldBeGoods(e.rest, typed) ? asTyped(e.rest, typed) : [])), ...each.flatMap((e: Part) => (e.unnamed ? asTyped(e.unnamed, typed) : [])), ...doubt.map((d) => asTyped(d, typed)), ...signed];
  const rest = missed.length ? `Also in your question: ${missed.join(", ")}.` : undefined;
  // A name, a place or a thank you beside the bread doesn't make it any less the one they asked for.
  const missing = theirs !== read || (!/\bburgers\b/i.test(theirs) && /\bbuns for burgers\b/.test(typed)) || /\bwht\b/i.test(query) || each.some((e: Part) => (e.rest && !e.breads.length ? !rest && couldBeGoods(e.rest, typed) : !e.all));
  const noWheat = food && /\bwheat\b/.test(plain) && !breads.some(wheat);
  if ((!sure && !noWheat) || second || each.length === 0 || missing || offList(plain)) return { found: { line: noWheat ? CLOSEST_NO_WHEAT : CLOSEST, note: beside, rest, breads: [], near: breads }, wanted, afterNo: rulesOut, out };
  const also = each.length === 1 ? kept((each[0] as Part).also ?? []).filter((b) => !breads.includes(b)) : [];
  // The breads they named are here, and the rest of the order is named under the line.
  // "Rolls but no taro" got what it asked for. With other names turned down too, the count is enough.
  const without = left.length && left.every((w) => JUST_A_FLAVOR.test(w)) ? `, leaving out ${left.length > 1 ? `${left.slice(0, -1).join(", ")} and ${left.at(-1)}` : left[0]}` : "";
  const line = noWheat ? NO_WHEAT_NAMED : rest ? `${counted(breads)} for part of your order` : `${counted(breads)}${without}`;
  return { found: { line, note: beside, rest, breads, near: also }, wanted, afterNo: rulesOut, out };
}

/** A name can be typed by its own words, by what else it's called, or by the shelf it's on. */
const SHELF_WORDS: Record<Bread["group"], string> = { loaves: "loaf loaves toast bread breads", buns: "bun buns", rolls: "roll rolls", flat: "", sweet: "sweet rolls pastries", crumbs: "", pies: "pie pies" };
const lettersOf = (text: string) => fold(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const STARTS = new Map(
  BREADS.map((b) => {
    const own = [...lettersOf(b.name), ...lettersOf(b.also ?? "")];
    return [b, [...new Set([...own.flatMap((w) => [w, `${w}s`]), lettersOf(b.name).join(""), ...lettersOf(SHELF_WORDS[b.group]), ...(/hamburger|brioche|king/i.test(b.name) ? ["burger", "burgers"] : [])])]];
  }),
);
/** The breads whose names have a word beginning with each of these: "ham" and "hamburger b" are on the way to "hamburger buns". */
const begunBy = (text: string): Bread[] => {
  const said = lettersOf(withoutAmount(bare(text)));
  if (!said.some((w) => /\p{L}/u.test(w))) return [];
  const all = BREADS.filter((b) => said.every((w) => STARTS.get(b)!.some((n) => n.startsWith(w))));
  // "Pan" is the pan de sal before it's the focaccia's pan.
  const named = all.filter((b) => lettersOf(b.name).join(" ").startsWith(said.join(" ")));
  return [...named, ...all.filter((b) => !named.includes(b))];
};

/**
 * What the page shows while a word is still being typed. Any beginning of a name is a match, and an answer that finds nothing
 * is null, so the page can wait for a pause before it says so. What they turn down is gone at once, and so is everything when
 * it may be about an allergy.
 */
export function soFar(typed: string, search: (text: string) => Found = find): Found | null {
  const found = begunSoFar(typed, search), checked = found && lastCheck(typed, found);
  return checked?.unsure ? null : checked;
}
function begunSoFar(typed: string, search: (text: string) => Found): Found | null {
  const now = search(typed);
  if (/^We can’t tell/.test(now.line) || now.note?.includes("allergy")) return now;
  let begun = begunBy(typed);
  // "2 cs pita, ham": the last one is still on its way. After any "no", the search alone decides.
  const cut = begun.length ? null : /^([^]*\p{L}[^]*?)(?:\s*[,;\n&+]\s*|\s+and\s+)([^,;\n&+]*\p{L}[^,;\n&+]*)$/iu.exec(typed);
  if (cut) {
    const before = search(cut[1]!), last = begunBy(cut[2]!);
    if (last.length && before.breads.length && !before.unsure && !before.near.length && !before.note && !TURNED.test(typed) && !new RegExp(`\\b(?:${NO})\\b`, "iu").test(typed)) begun = [...before.breads, ...last];
  }
  const failed = now.unsure || !(now.breads.length || now.near.length);
  if (!begun.length) return failed ? null : now;
  // Each word is whole already, and the search has its answer.
  const said = lettersOf(typed), whole = said.every((w) => begun.some((b) => STARTS.get(b)!.includes(w))) && begun.every((b) => now.breads.includes(b) || !lettersOf(b.name).join(" ").startsWith(said.join(" ")));
  if (!failed && !now.rest && (begun.every((b) => now.breads.includes(b)) || (whole && now.breads.length))) return now;
  const breads = [...new Set([...(failed ? [] : now.breads), ...begun])];
  return { line: counted(breads), breads, near: [] };
}
