import { dietRequest, saysNo } from "../../kit/diet";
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
  /** It found something, and shows none of it because of how the sentence reads. */
  held?: boolean;
  /** Every word typed describes these. */
  breads: Bread[];
  /** Part of what was typed describes these. */
  near: Bread[];
  /** What the plain pieces of the order found, when the rest may mean something else. The page shows it only once it's asked for. */
  matched?: Found;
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
  ("bacon bagel ham egg rice ice milk tea coffee chip cracker cookie candy corn banana blueberry chocolate carrot bran pizza tortilla pasta noodle beef chicken turkey tuna fish spam sausage spring summer sushi paper toilet fruit cherry pecan " +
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
  [new RegExp(`\\b(?:no (?:less|smaller) than|at least|minimum(?: of)?) ${MEASURE}`, "gi"), ranged("atleast")],
  [new RegExp(`\\b(?:no (?:more|bigger|larger) than|up to|at most) ${MEASURE}`, "gi"), ranged("upto")],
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
const SINGLES = /\b(?:singles|individual(?:ly)?(?: (?:wrapped|sold|packed|packaged))?|sold singly|singly|single ones?|single(?= only)|by the piece|by the each)\b/g;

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
const KIND_AND_FOOD = /wheat|sesame|seed/;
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
  // "No taro, butter or eggs"
  if (lists.some((l) => l.between.some((t) => /^\s*n?or\b/.test(t) && typedWords(t).some((w) => OTHER.has(w))))) return true;
  const kinds = lists.flatMap((l) => l.items.map((t) => covered(t)?.words.filter((w) => !KINDS.has(w)).join() ?? ""));
  const ours = kinds.length > 1 && namesBread(typed) && kinds.some((w) => /^(?:taro|raisin|spanish|cinnamon|brioche|king|sourdough)$/.test(w)) ? /wheat|sesame|seed|butter|raisin|taro|cinnamon/ : KIND_AND_FOOD;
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
  [/\bgrilled cheese\b|\btoasties?\b|\b(?:patty|tuna) melts?\b|\bcheese melts?\b/, [...pullmans, ...named("Texas Toast, Regular", "Sourdough Loaf")]],
  [/\bpaninis?\b|\bpanino\b/, named("Focaccia", "Sourdough Loaf")],
  [/\bblts?\b|\breubens?\b|\bpb ?(?:and )?j\b|\bpeanut butter (?:and )?jelly\b|\bfinger sandwich(?:es)?\b|\bclub sandwich(?:es)?\b|\bclubs\b|\b(?:\w+ )?(?:ham|cheese|egg|tuna|chicken|turkey|salad|spam|bacon|breakfast|steak) sandwich(?:es)?\b/, [...pullmans, ...named("Wheat Bread Pullman")]],
  [/\bbread ?baskets?\b/, named("Japanese Dinner Roll", "Wheat Dinner Roll")],
  [/\b(?:eggs? )?benedicts?\b/, named("English Muffin, Regular", "English Muffin, Wheat")],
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
  /\bminimums?\b|\bmin order\b|\bshelf ?life\b|\bexpir\w*\b|\b(?:best|sell|use) (?:by|before)\b|\bstale\b|\bhow long\b|\blead ?times?\b|\bturn ?around\b|\b(?:in advance|ahead of time|how (?:far|early|soon)|how much notice|advance notice)\b|\bcut ?offs? times?\b|\border deadline\b|\bdeliver\w* (?:days?|dates?|schedules?|times?|hours|windows?|fees?|charges?|costs?|routes?|areas?|zones?)\b|\b(?:deliver\w*|shipping) free\b|\bfree (?:deliver\w*|shipping)\b|\bdays? (?:of|for) delivery\b|\b(?:what|which|when|how often|how many)\b.*\b(?:deliver\w*|ship\w*)\b|\bdeliver\w*\b.*\b(?:saipan|rota|tinian|cnmi|palau|chuuk|pohnpei|yap|kosrae|hawaii|japan|off island|homes?|house|door|residen\w*)\b|\bship\w*\b.*\b(?:saipan|rota|tinian|cnmi|palau|chuuk|hawaii|japan|off island|stateside|mainland)\b|\bsamples?\b|\bcredit\b|\bpay(?:ment|ing)?\b|\bnet ?\d+\b|\binvoic\w+\b|\breturns?\b|\brefunds?\b|\bdiscounts?\b|\bjobs?\b|\bhiring\b|\bcareers?\b|\bcan (?:i|we|you|it|they) (?:be )?fr(?:eeze|ozen)\b/;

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
  const found = scored.filter((s) => s.score === best).map((s) => s.b).slice(0, 6);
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
  [/\bwhy\b[^,;.?!\n]*?\b(?:dont|doesnt|isnt|arent|not|no|cant)\b/g, " why "],
  [/\b(?:do|did|does|can|could|would|will|are|is) (you|u|we|i|they|it) not\b/g, " do $1 "],
  [/\b(?:dont|cant|wont|arent|isnt|didnt) (you|u|we|there|this|that|it|they)\b/g, " do $1 "],
  [/\b(?:dont|do not|didnt|cant|can not|cannot|couldnt) (?:forget|know|see|find|remember|mind|wait|decide|have to(?! (?:add|send|bring|include|put|give|pack|make|bake|deliver)\b))\b(?: (?:if|about|any|the)\b)?/g, " "],
  [/\bnot sure (?:about|if|which|what|how)(?: (?:the|my|our|many|much))?(?: sizes?)?\b/g, " "],
  [/\bno(?:t)? (?:rush|hurry|problem|worries|later than|sure|yet|idea|substitut\w+|subs|exceptions)\b/g, " "],
  [/\bnot (?:quite )?(?:an? |the |my |our )?(?:(?:real |firm |final |actual |official |big |huge )?order|rush|emergency|big deal)\b(?: yet)?(?! (?:of|for|with)\b)|\bnot (?:ordering|buying|ready to (?:order|buy)|placing an order)\b(?: (?:just )?(?:yet|now|today|right now|anything)\b|(?=\s*(?:[,;.!?()\n:]|$)))/g, " "],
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
  return / (?:and|or) /.test(what) && /[^\s,]\s*,\s*$/.test(whole.slice(0, at)) ? " , not those , " : ` , no ${what} , `;
};
/** Other ways to put it, turned into "no X". */
const PUT_PLAINLY: [RegExp, string | typeof aboutAll][] = [
  [/\bany (breads?|buns?|rolls?|loa(?:f|ves)|pies?|items?) but (?=(?:the )?(?:whole )?(?:wheat|white|sourdough|raisin|taro|brioche|japanese|pullman|texas|pita|focaccia|king|seeded|pumpkin|custard|spanish|butter|pan de|cinnamon|hot ?dog|hamburger)\b)/g, "all $1 except "],
  // "Anything but wheat bread" means wheat buns too.
  [/\b((?:any|every|all)(?:thing|one)?(?: (?:of )?(?:the |your )?(?:breads?|items?|products?|kinds?))? (?:but|except(?: for)?|besides|other than|apart from|aside from|minus|not|no|without|excluding|bar)(?: (?:the|your|any))? (?:whole ?)?\p{L}+) breads?(?=\s*(?:[,;.!?()\n:]|or\b|and\b|$))/gu, "$1"],
  [/\b(?:without|with no|w o)\b/g, "without"],
  [/\bno (?:need|use) for\b/g, "no"],
  // "Skip the ones with seeds" is "skip the seeds".
  [new RegExp(`\\b((?:${NO})\\b(?: ${SMALL})*) (?:ones?|kinds?|types?|buns?|breads?|rolls?)(?: (?:with|w|that (?:have|has|come with|got)|having|containing|which have)|(?= (?:covered|topped) )) (?:the |any |sesame )*(?:covered in |topped with )?(seeds?|raisins?|cinnamon|butter|cheese|cream cheese)\\b(?: (?:on|in) (?:it|them|top|the top))?`, "g"), "$1 $2"],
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
  [/\b(any|every)(?:thing)? but\b/g, "$1thing , no "],
  [/\ball but\b/g, "all , no "],
  [/\b(?:no|without|cut off|remove|hold|take off) (?:the )?crusts?\b|\bcrusts? (?:off|cut off|removed)\b|\bcrust free\b/g, "crustless"],
  [/\bun ?seeded\b|\bseedless\b|\bseeds? free\b/g, " , no seeds , "],
  [new RegExp(`\\b(?:replace|swap|trade|exchange|change|switch)(?: out)? (?!to\\b|from\\b)${UP_TO} (?:with|for|to|into|by) ${UP_TO}${ENDS}`, "g"), " , no $1 ; $2 "],
  [new RegExp(`\\b(?:switch|change|go|move)(?:ing)? from ${UP_TO} to ${UP_TO}${ENDS}`, "g"), " , no $1 ; $2 "],
  [new RegExp(`\\b(?:substitute|sub)(?: in)? ${UP_TO} with ${UP_TO}${ENDS}`, "g"), " , no $1 ; $2 "],
  [new RegExp(`\\b(?:substitute|sub|swap in)(?: in)? ${UP_TO} for ${UP_TO}${ENDS}`, "g"), " , $1 ; no $2 "],
  [new RegExp(`\\b(?:swap|switch|sub) ${UP_TO} out\\b`, "g"), " , no $1 , "],
  [/\bswap(?: out)? (?=(?:the|those|my|our) )/g, "no "],
  [new RegExp(`\\bprefer ${UP_TO} (?:to|over|than|not) ${UP_TO}${ENDS}`, "g"), " , $1 ; no $2 "],
  // "Brioche? No." "Brioche - 0, pita - 10."
  [/([^,;.!?()\n:]+?)\s*[?:-]+\s*(?:no|nope|none|zero|0)(?= *(?:[,;.!?()\n]|$))/g, " , no $1 , "],
  [/(?<!\bcan )\b(?:switch|change|go|move)(?:ing)? (?:us |me |it )?(?:over )?to\b/g, " ; "],
  [new RegExp(`\\b(?:keep|leave|take)(?: (?:the|any|all|your))? ${UP_TO} (?:out|off|behind|away)\\b(?: of [^,;.!?()\\n]+)?`, "g"), " , no $1 , "],
  [new RegExp(`${SUBJECT} (?:is |are |was |were )?(?:not (?:needed|wanted|required|necessary|ok|okay|allowed|for us|for me)|no good|(?:a )?no ?go|a no|off limits|off the (?:list|menu|table|order)|cancell?ed|removed|excluded|dropped|discontinued|86e?d|eighty ?sixed|unwanted)\\b`, "g"), aboutAll],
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
const FLAVORS = new Set("raisin cinnamon taro pumpkin custard apple butter cheese cream milk leche seed sesame topping topped icing sweet".split(" "));
/** "The wheat ones", "that kind". */
const ONES = new Set("one kind type stuff version variety sort item thing product option style all any".split(" "));

interface LeftOut {
  /** What's left of the text. */
  wanted: string;
  out: Set<Bread>;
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

/** The breads one ruled-out thing covers, or null when it names nothing on this list. */
function covered(typed: string): { breads: Bread[]; words: string[]; listed: boolean } | null {
  const { size, rest } = takeSizes(typed.replace(/^(\W*\d+ ?-?)(?:packs|pks)\b/, "$1pack"));
  const listed = [size.oz, size.inches, size.count, size.slices, size.sold].some((n) => n !== undefined);
  const said = oneWord(fold(rest)).split(" ").filter((w) => w && !SMALL_WORD.test(w)).map(single).filter((w) => !ONES.has(w));
  const known = (w: string) => SAME_TRAIT.get(w) ?? w;
  const read = said.map((w) => {
    const word = known(w);
    if (Object.hasOwn(TRAITS, word)) return word;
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
  const words = read.slice(0, last + 1) as string[];
  const bare = size.bare;
  if (!words.length && !listed && bare === undefined) return null;
  const breads = BREADS.filter(
    (b) =>
      words.every((w) => (Object.hasOwn(TRAITS, w) ? TRAITS[w]!(b) : wordsOf.get(b)!.all.has(w))) &&
      (!listed || fits(b, size, words.includes("raisin"))) &&
      (words.length > 0 || bare === undefined || [listedOz(b), listedInches(b), listedCount(b)].includes(bare)),
  );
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

/** Which breads they ruled out, and what's left of the text. */
function leaveOut(typed: string): LeftOut {
  const out = new Set<Bread>();
  let sure = true, unread = false;
  const plain = [...HARMLESS, ...PUT_PLAINLY].reduce(
    (t, [from, to]) => t.replace(from, to as string),
    ` ${typed.replace(/[！-～]+/g, (t) => t.normalize("NFKC")).toLowerCase().replace(/['’‘`´]/g, "").replace(/\bw ?\/ ?o(?:ut)?\b/g, "without").replace(/(^|[\s(])-(?=[a-z]{3})/g, "$1no ").replace(/\bn0(?= )/g, "no")} `,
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
      if (words.length > 0 && words.every((w) => FLAVORS.has(w))) sure = false;
    }
    return ` , ${still}${things.slice(cut)} `;
  }).replace(/[([][\s,]*[)\]]/g, " , ");
  for (const b of refused(lists, listed)) out.add(b);
  // "Not wheat hamburger buns" reads like a promise too.
  if (out.size && lists.some((l) => l.items.some((t) => covered(t)?.words.includes("wheat")))) food = true;
  return { wanted, out, sure, food, doubt: lists.flatMap((l) => l.doubt), unread: unread || CANT_SAY.test(typed.toLowerCase()) || /なし|無し|抜き|ぬき|抜いて|除い|だめ|ダメ|駄目|不可|やめ|止め|キャンセル/.test(typed) || [wanted, wanted.replace(/\b\d+ ?(?:oz|ounces?|inch(?:es)?)\b ?/g, "")].some((t) => saysNo(t.replace(/\buncut\b/g, " "), PRINTED_NAMES)) || MORE_NO.test(wanted) };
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
  "hotels?|resorts?|restaurants?|cafes?|cafeterias?|canteens?|schools?|church(?:es)?|part(?:y|ies)|weddings?|fiestas?|funerals?|rosar(?:y|ies)|novenas?|baptisms?|christenings?|birthdays?|graduations?|reunions?|showers?|grills?|bbqs?|barbecues?|kids?|children|people|persons?|pax|guests?|staff|crew|team|famil(?:y|ies)|customers?|clients?|stores?|shops?|kitchens?|food ?trucks?|trucks?|(?:lunch|dinner|breakfast) (?:service|crowd|rush|buffet)|lunch(?:es)?|dinners?|breakfasts?|events?|meetings?|offices?|base|beach|class(?:es)?|students?|day ?cares?|hospitals?|diners?|delis?|bars?|stands?|booths?|home|house|weekend|picnics?|cookouts?|camps?|trips?|boats?|catering|menu|business|company|" +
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
const PURPOSE = new RegExp(`(?<![\\p{L}\\p{N}])(?:(?:to be )?(?:deliver(?:ed|y)?|dropped off|shipped|sent|picked up|pick ?up) )?(?:for|to|at|in|from|near)(?: (?:the|our|my|a|an|your|this|about|around|\\d+))*((?: [\\p{L}’']+){0,3}?) (?:${PLACE})(?: (?:${PLACE}))*(?![\\p{L}\\p{N}])|(?<![\\p{L}\\p{N}])(?:to be )?(?:delivered|picked up|pick ?up|delivery)(?= *(?:[,;.!?]|$))`, "giu");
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
    return known.some(naming) || (namesOne && !/\b(?:breakfast|brunch|lunch|supper) (?:sandwich|bread|buns?|rolls?)/i.test(bare)) ? bare.replace(/(?:\bfor (?:\w+ ){0,3})?\b(?:breakfast|brunch|lunch|supper)\b(?: (?:service|crowd|menu|rush|buffet))?/gi, " ") : whole.length > 1 && !tokens.length ? bare : asked;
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
      general: reads[i]!.tokens.length > 0 && reads[i]!.tokens.every((w) => w === "bread" || !VOCABULARY.includes(w)) && (/\bbreads?\b.*\bfor\b/i.test(whole[i]!) || (i === 0 && !/\d/.test(whole[0]!) && /^\W*(?:\p{L}+ )*(?:need|want|looking for|order|get|have|find) (?:some |a |to order |more )*breads?\b/iu.test(whole[0]!))),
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
const HELLO = /^\W*(?:(?:hi+|hello|hey+|hiya|yo|aloha|hafa ?adai|good (?:morning|afternoon|evening|day))(?: (?:there|po|guys|team|everyone|sir|maam|ma'am|again|american bakery(?=[\s,.!]+(?!only)[\p{L}\d])))*(?![\p{L}\p{N}'’-])[\s,.!:-]*)+/iu;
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
const NOW_FIRST = new RegExp(`^(\\W*)${JUST_NOW}\\b(?![\\s,:-]*(?:i|we|were|is|are)\\b)[\\s,:-]*(?=[^]*\\b(?:${NO})\\b)`, "iu");
const withoutCourtesy = (typed: string) => {
  const left = unsigned(typed.replace(LAST_WORD, "")).replace(COURTESY, " ").replace(HELLO, "").replace(NOW_FIRST, "$1").replace(NOW_AFTER, "$1").replace(/ +(?=[,.!?;])/g, "").replace(/([,;])(?:\s*,)+/g, "$1").replace(/(?<![.\s,!])[\s,.!]+$|^[\s,.!]+(?=[^\d])/g, "").replace(/ {2,}/g, " ");
  return /[\p{L}\p{N}]/u.test(left) ? left : typed;
};

function inOurLetters(typed: string): string {
  let t = SHORT.reduce((text, [from, to]) => text.replace(from, to), withoutCourtesy(typed));
  t = togetherAgain(t.replace(/\b(sixteen|twenty[ -]?four|twenty[ -]?eight)(?=[ -](?:oz|ounce))/gi, (n) => (/^s/i.test(n) ? "16" : /four/i.test(n) ? "24" : "28")));
  t = t.replace(WHT, (_, what: string) => `wheat ${what} and white `);
  // "Not whole" beside "sliced" is about slicing.
  if (/\bjapanese\b|\bshoku ?pan\b/i.test(t) && !/\b(?:un)?(?:slic|cut)/i.test(t)) t = t.replace(/\bwhole(?: (?:loaf|loaves|ones?|size))?(?= *(?:[,;.!?()\n]|$)|,? (?:japanese|shoku|pullman|and|or|but|for|to|by|only|just|on|this|every)\b)/gi, WHOLE);
  return RANGES.reduce((text, [from, to]) => text.replace(from, to), t);
}

/** The search reads lowercase words without apostrophes. The page prints them as they were typed. */
function asTyped(read: string, typed: string): string {
  const letters = [...typed].map((c, at) => ({ c, at })).filter(({ c }) => !/['’‘`´]/.test(c));
  const at = letters.map(({ c }) => c.toLowerCase()).join("").indexOf(read);
  const chars = [...typed], from = letters[at], to = letters[at + read.length - 1];
  return at >= 0 && from && to ? chars.slice(from.at, to.at + 1).join("") : read;
}

const OUR_NAME = /\b(?:(?:by|from|the) )?american bakery(?: (?:brand|made))?\b/gi;
/** Named after another bakery's bread, or a place that serves one. It says which kind they mean, and none of ours is that one. */
const ELSEWHERE =
  "(?:wonder|franz|oroweat|arnold|sara lee|kirkland|costco|sams(?: club)?|love'?s|sunbeam|bimbo|martin'?s|ball ?park|nature'?s own|pepperidge(?: farms?)?|dave'?s(?: killer)?|gardenia|mc ?donald'?s?|burger king|wendy'?s|jack in the box|jollibee|kfc|subway|arby'?s|five guys|in ?n ?out|shake shack|carl'?s jr|ihop|denny'?s|chili'?s|applebee'?s|ruby tuesday|sizzler|chick ?fil ?a|popeyes?|taco bell|panda express|hard rock|sonic|whataburger)(?:['’]?s)?(?![\\p{L}])";
const LIKE_THEIRS: RegExp[] = [
  new RegExp(`,? *\\b(?:(?:just |kind(?:a| of) |something |exactly )?(?:like|similar to|same as|comparable to|as good as)|(?:the )?(?:kind|ones?|type|style) (?:from|at|of))(?: (?:the|what))*(?: (?:kind|ones?|type|style|buns?|bread))?(?: (?:they (?:have|use|serve|sell)|you get|from|at|in))* ${ELSEWHERE}(?: (?:has|have|uses?|sells?|serves?|does|style|buns?|breads?|ones?))?`, "giu"),
  new RegExp(`\\b(?:(?:an?|the|some|good) )*(?:replacements?|substitutes?|alternatives?|equivalents?|sub)(?: (?:for|to|of))(?: (?:the|our|my))? ${ELSEWHERE}(?: (?:brand|bread))?`, "giu"),
  // "Pepperidge Farm buns", at the start of what they typed.
  new RegExp(`^\\W*${ELSEWHERE}(?: brand)? (?=(?:buns?|rolls?|wheat|white)(?!\\p{L}))`, "giu"),
];
/** "Wonder bread", "rainbow white bread": theirs is the sliced white one. */
const BRAND_BREAD = /\b(?:wonder|franz|sara lee|kirkland|love['’]?s|sunbeam|bimbo|nature['’]?s own|pepperidge(?: farms?)?|rainbow?)(?: brand)?(?: (?:classic|sandwich|enriched|white|sliced|plain|soft))*? (?:breads?|loa(?:f|ves)|white(?: breads?)?)\b(?! ?(?:crumbs?|(?:\p{L}+ )?(?:buns?|rolls?|muffins?)))/giu;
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
  /^(?:ample|bitter|bud?g|break|broad|broke|bungl|bur[gn]|bust|butt?ed|cheat|cheer|crea[ks]|crud|crumb[ly]|crumm|crump|crus[eh]|deser|dissen|halt|hal[eo]|leach|leech|load|loan|mil[dl]|pai[dn]|paltry|pander|perplex|picket|pit[hsy]|plainly|raising|rebound|refus|refun|scar|see[knmp]|sell|shed|sicke|slack|slick|slid|slip|slit|smell|spill|stab|stagn|stal|star[ekv]|stay|stir|stin[gk]|stop|stuck|swe[ap]|swell|swept|tare|tarnish|thicket|tick|trick|turno[fu]|uncouth|whin|whit[eh]r|wither)/;
/** "Brioch", "texs tost": the search already reads these as a bread. */
const slipped = (w: string) =>
  w.length > 3 && !EVERYDAY.has(w) && !NOT_A_SLIP.test(w) && (VOCABULARY.some((v) => v.length > 2 && oneSlip(w, v)) || (w.length > 5 && VOCABULARY.includes(meant(single(w), false))));
/** Ordinary ways to ask that hold a word the kit doesn't trust alone: "we still have pita" may mean they need none. */
const ASKED_PLAINLY: [RegExp, string][] = [
  [/\bturn overs?\b/g, " turnover "],
  [/\bpan ?d[aei] ?s+a+l+t?\b/g, " pandesal "],
  [/\bstrictly\b/g, " only "],
  [/\b(?:tailgates?|\w+ball|super ?bowl|bingo|quincea\w+|debut|bake sale|fun ?run|ypao)\b/g, " "],
  [/\bregularly\b|\bque precio\b/g, " "],
  [/\bstill available\b/g, " available "],
  [/\bcan the (?=[^,;.!?\n]{2,40} (?:be|come)\b)/g, " are the "],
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
  if (canned && OUR_WORDS.has(canned[1]!) && !/ (?:be|come|last|go with|fit|feed|serve)\b/.test(canned[2]!)) return true;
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
  return [...found, ...BREADS.filter((b) => words.some((w) => said(w, b)))];
}

const counted = (breads: Bread[]) => `${breads.length} ${breads.length === 1 ? "item" : "items"}`;

/** A search the page can stand behind. When it can't, only the plain pieces wait in `matched`, and nothing about them is said. */
export function find(query: string): Found {
  const { found, wanted, afterNo, out } = look(query);
  if (!(found.breads.length || found.near.length) || !mayMeanMore(wanted, afterNo)) return found;
  const held: Found = { line: MISREAD, unsure: true, held: true, breads: [], near: [] };
  const { plain, rest } = plainParts(withoutSizeTheyHave(inOurLetters(query.trim())));
  if (!plain.length) return held;
  const again = look(plain.join("\n"));
  // "10 burger buns, trim the brioche": the brioche buns are burger buns too, and stay hidden.
  const hidden = new Set([...out, ...rest.flatMap(mayRuleOut)]);
  const kept = (list: Bread[]) => list.filter((b) => !hidden.has(b));
  const breads = kept(again.found.breads);
  // Counted after everything they may have ruled out is gone.
  const matched = { ...again.found, line: breads.length ? counted(breads) : again.found.line, breads, near: kept(again.found.near) };
  return matched.breads.length || matched.near.length ? { ...held, matched } : held;
}

/** "Whole wheat, no Sungrain" is their wheat bread. */
const WHEAT_FIRST = /^(?:whole ?)?wheat (?:no|not|except|but|without|minus)\b/;
/** "No 12 slice": their pages don't say how many slices a loaf has. */
const NO_SLICES = new RegExp(`\\b(?:${NO}) (?:${SMALL} )*\\d+ ?slices?\\b`);
function look(query: string): { found: Found; wanted: string; afterNo: boolean; out: Set<Bread> } {
  const read = inOurLetters(query.trim());
  const liked = LIKE_THEIRS.reduce((t, like) => t.replace(like, " "), read);
  const theirs = (/\p{L}{3}/u.test(liked) ? liked : read).replace(BRAND_BREAD, " sliced white bread ");
  const typed = burgerPlace(theirs);
  const plain = foldWell(typed);
  const cant = "We can’t tell from here. Ask us.";


  // What they don't want is read from the whole text first, so it can't come back as another part of the order.
  const { wanted, out, sure, unread, food, doubt } = leaveOut(withoutNameCommas(typed.replace(/\b(american baker)(?:ies|ys|y[’']s)\b/gi, "$1y")).replace(NOT_WHEN, (all) => (/\d{1,2}-\d{1,2}\b(?!-)|\b(?:16|21|26|31)\/\d/.test(all) && !/[a-z]{3}/i.test(all.replace(/\b(?:not|never|no|except)\b/gi, "")) ? all : " ")).replace(WHENS, " "));
  const rulesOut = out.size > 0;
  const nothing = (line: string) => ({ found: { line, breads: [], near: [], unsure: line === MISREAD }, wanted, afterNo: rulesOut, out });
  // Nothing the bakery publishes says what's in a bread, so no bread is ever shown for these.
  if (aboutTheLabel(typed, plain)) return nothing(cant);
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
  // "Thanks for the croutons! Can I get more": nothing else says which bread.
  const thanked = !breads.length && !rulesOut ? wanted.replace(/\b(?:thanks|thank (?:you|u)) for (?:the|your|all)\b/gi, " ") : wanted;
  if (thanked !== wanted) return look(thanked);
  const sizes = each.flatMap((e: Part) => e.note ?? [])[0];
  if (!breads.length) return nothing(sizes ?? note ?? (each.some((e: Part) => e.unmet) ? NOT_HERE : rulesOut ? MISREAD : NO_MATCH));

  // Beside a bread, "that" would sound like the bread.
  const beside = [note?.replace(NOT_HERE, confirm(typed)), sizes, food && IF_ALLERGY].filter(Boolean).join(" ") || undefined;
  const missed = [...each.flatMap((e: Part) => (e.rest && couldBeGoods(e.rest, typed) ? asTyped(e.rest, typed) : [])), ...each.flatMap((e: Part) => (e.unnamed ? asTyped(e.unnamed, typed) : [])), ...doubt.map((d) => asTyped(d, typed))];
  const rest = missed.length ? `Also in your question: ${missed.join(", ")}.` : undefined;
  // A name, a place or a thank you beside the bread doesn't make it any less the one they asked for.
  const missing = theirs !== read || (!/\bburgers\b/i.test(theirs) && /\bbuns for burgers\b/.test(typed)) || /\bwht\b/i.test(query) || each.some((e: Part) => (e.rest && !e.breads.length ? !rest && couldBeGoods(e.rest, typed) : !e.all));
  const noWheat = food && /\bwheat\b/.test(plain) && !breads.some(wheat);
  if ((!sure && !noWheat) || second || each.length === 0 || missing || offList(plain)) return { found: { line: noWheat ? CLOSEST_NO_WHEAT : CLOSEST, note: beside, rest, breads: [], near: breads }, wanted, afterNo: rulesOut, out };
  const also = each.length === 1 ? kept((each[0] as Part).also ?? []).filter((b) => !breads.includes(b)) : [];
  // The breads they named are here, and the rest of the order is named under the line.
  const line = noWheat ? NO_WHEAT_NAMED : rest ? `${counted(breads)} for part of your order` : counted(breads);
  return { found: { line, note: beside, rest, breads, near: also }, wanted, afterNo: rulesOut, out };
}
