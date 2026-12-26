import { fold, searchItems } from "../../kit/search";
import { askAbout, type Ask } from "./ask";
import { BREADS, BUSINESS, bread, type Bread } from "./data";

/**
 * The search on the bread page. Two separate jobs:
 *
 * `find` picks which breads to show and which of three headings goes over them. A heading never
 * says what a bread is or isn't.
 *
 * `askRow` and `askSearch` write the message. Every word typed is accounted for: it's in the
 * bread's printed name or pack, or it's a lead-in like "do you have". If anything is left over,
 * the message is what they typed, untouched, with the bread on its own row. A few words that
 * don't ask anything get one fixed line under them. There are no phrase templates here, so
 * there's nothing for a new wording to fall through.
 *
 * `npm run test:american-bakery` checks both, with every search in `search.cases.txt` and several
 * hundred made by joining breads with other words.
 */
export interface Found {
  line: string;
  /** Something the bakery publishes that answers the question. */
  note?: string;
  /** Everything typed describes these. */
  breads: Bread[];
  /** Part of what was typed describes these. */
  near: Bread[];
}

const named = (...names: string[]) => names.map(bread);

/* ---------- Words ---------- */

/** "eggs" and "egg" are one word. */
const single = (w: string) => (w.length > 4 && w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.length > 4 && /(?:ss|x|z|ch|sh)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w === "loaves" ? "loaf" : w);

/** The only words that can be dropped, and only from the start: "Hi, do you have the ...". */
const LEAD_IN = new Set("hi hello hey hafa adai please pls do you u have has got sell carry make bake i we im id need want would like some any can could get me us".split(" "));
const ANYWHERE = new Set("a an the of please pls thanks".split(" "));
/** "Do you have" is a lead-in. "Do the buns have seeds" is a question. */
const ASKS_YOU: Record<string, string[]> = { do: ["you", "u", "we", "i"], can: ["you", "u", "we", "i"], could: ["you", "u", "we", "i"], would: ["you", "u", "like"], have: ["you", "u", "a", "an", "any", "the", "some"] };

/** Which words are only a lead-in or a "please". */
function fillers(words: string[]): boolean[] {
  let leading = true;
  return words.map((w, i) => {
    const next = words[i + 1] ?? "";
    leading &&= LEAD_IN.has(w) || ANYWHERE.has(w);
    if (leading && i === 0 && w in ASKS_YOU && !ASKS_YOU[w]!.includes(next)) leading = false;
    return leading || ANYWHERE.has(w) || (w === "thank" && next === "you") || (w === "you" && words[i - 1] === "thank");
  });
}

/* ---------- The message ---------- */

/** Words, numbers and the signs that mean something. "24oz" and "4-pack" are two words each. */
const split = (text: string) =>
  (text.normalize("NFD").replace(/[\u0300-\u036f'’‘]/g, "").toLowerCase().replace(/(\d)(\p{L})/gu, "$1 $2").match(/\d+(?:[.,/]\d+)*|\p{N}|\p{L}+|\p{Extended_Pictographic}|[&+%#$€£@=<>/*]/gu) ?? []) as string[];
/** On their own these don't say which bread: "a pack" could be any. */
const UNTELLING = new Set("a an the to by of or in it its how ask not no with pack loaf piece bag oz inch sheet sold".split(" "));

const printed = new Map(
  BREADS.map((b) => {
    const name = split(b.name).map(single);
    // The row's own label counts too: "Bread: Pullman, Regular".
    const label = askAbout(b).about[0]![0].toLowerCase();
    return [b, { name: new Set([label, ...name.filter((w) => !/\d/.test(w) && (!UNTELLING.has(w) || w === "loaf"))]), rows: [name, split(b.pack).map(single)], joined: name.flatMap((_, i) => [name.slice(i, i + 2).join(""), name.slice(i, i + 3).join("")]) }] as const;
  }),
);

/** One letter off in a long word, like "hamberger". Shorter words are too easily another word ("better", "butter"). */
function misspelled(w: string, v: string): boolean {
  if (w.length < 7 || w === v || w[0] !== v[0] || Math.abs(w.length - v.length) > 1 || w.startsWith(v) || v.startsWith(w)) return false;
  let i = 0;
  while (w[i] === v[i]) i += 1;
  const [x, y] = [w.slice(i), v.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

/** The words typed that this bread's row doesn't show. */
export function leftOver(typed: string, b: Bread): string[] {
  const raw = split(typed);
  const words = raw.map(single);
  const { name, rows, joined } = printed.get(b)!;
  const covered = fillers(raw);
  words.forEach((w, i) => {
    if (name.has(w) || (w.length > 5 && joined.includes(w)) || [...name].some((v) => misspelled(w, v))) covered[i] = true;
    // "sour dough", typed as two words.
    if (i + 1 < words.length && name.has(w + words[i + 1]!)) covered[i] = covered[i + 1] = true;
    // A run copied from the row, like "6 to a pack" or "not sliced". Numbers only count this way.
    for (let n = 2; i + n <= words.length; n += 1) {
      const run = words.slice(i, i + n);
      const tells = run.some((x) => /\d/.test(x)) || n > 2 || run.some((x) => !UNTELLING.has(x));
      if (!rows.some((row) => row.some((_, at) => run.every((x, k) => row[at + k] === x)))) break;
      if (tells) run.forEach((_, k) => (covered[i + k] = true));
    }
  });
  return raw.filter((_, i) => !covered[i]);
}

/** A question or a request, which stands on its own: "how much is taro", "need rolls by Friday". */
const ASKING =
  /[?¿]|\b(?:how|what|which|who|when|where|why|hows|whats|whos|whens|wheres|need|want|wanna|looking|please|pls|send|wondering|quote)\b|^(?:hi |hello |hey |hafa adai )?(?:is|are|isnt|arent|do|does|did|dont|doesnt|can|could|will|would|should|may|have|has|got|give|get|bring|deliver|order|save|hold|call|tell|show|make|bake|slice|cut|add|i|im|id|ill|we|were|wed|well)\b/;
export const HELP = "Can you help with this?";
/** What they typed, as they typed it. "Seedless buns" is only a name, so the fixed line makes it a question. */
function asTyped(typed: string): string {
  const text = typed.trim();
  const plain = text.toLowerCase().replace(/['’‘]/g, "");
  return ASKING.test(plain) || plain.split(/\s+/).length > 6 ? text : `${text}\n${HELP}`;
}

/** One bread was picked: its row, and their words if the row doesn't already say them all. */
export const askRow = (typed: string, b: Bread): Ask => (leftOver(typed, b).length === 0 ? askAbout(b) : askAbout(b, asTyped(typed)));

/** Its whole name was typed, in one piece: "hot dog buns and 3 loaves of wheat" doesn't name the wheat hot dog buns. */
const spelledOut = (words: string[], b: Bread) => words.some((_, at) => nameOf(b).every((w, k) => words[at + k] === w || (w === "wheat" && /^whole(?:wheat|grain)$/.test(words[at + k] ?? ""))));
const typedWords = (typed: string) => oneWord(split(typed).join(" ")).split(" ").map(single);
/** Words before something they don't want. */
const REFUSING = /\b(?:no|not|non|without|minus|except|instead of|never|dont|arent|isnt)\b/;
const nameOf = (b: Bread) => wordsOf.get(b)!.name;
/** "Wheat hot dog buns" also spells "hot dog buns". Only the longer name was meant. */
const namesTyped = (words: string[], breads: Bread[]) => {
  const spelled = breads.filter((b) => spelledOut(words, b));
  return spelled.filter((b) => !spelled.some((o) => nameOf(b).length < nameOf(o).length && nameOf(b).every((w) => nameOf(o).includes(w))));
};
const family = (b: Bread) => b.name.split(",")[0];

/** The whole search as a question. A bread gets a row only when they named that one and no other. */
export function askSearch(typed: string): Ask {
  const { breads, near } = find(typed);
  const shown = [...breads, ...near];
  const words = typedWords(typed);
  // "Not the wheat ones" and "6 of these and 3 of those" go as typed, with no bread picked for them.
  const unclear = REFUSING.test(foldWell(typed)) || inParts(typed).filter((p) => pick(p).breads.length > 0).length > 1;
  const longest = namesTyped(words, shown);
  const only = longest.length === 1 ? longest[0]! : shown.length === 1 ? shown[0]! : undefined;
  // There are two Pullmans. "Pullman 24" doesn't say it's the 28 oz one.
  const sure = !unclear && only && (spelledOut(words, only) || words.every((w) => !VOCABULARY.includes(w) || wordsOf.get(only)!.all.has(w))) && words.some((w) => nameOf(only).includes(w)) && ((only.name.includes(",") && spelledOut(words, only)) || !BREADS.some((b) => b !== only && family(b) === family(only)));
  return sure ? askRow(typed, only) : { title: "Ask a question", about: [], question: asTyped(typed) };
}

/** Do the rows on their own leave something out? Then the page offers the whole search as a question. */
export const needsAsk = (typed: string, { breads, near }: Found) => {
  const first = breads[0] ?? near[0];
  return !first || leftOver(typed, first).length > 0;
};

/* ---------- Which breads ---------- */

/** Two-word names and other spellings become one word, in the list and in what's typed. */
const ONE_WORD: [RegExp, string][] = [
  [/\bloaves\b/g, "loaf"],
  [/\bhot ?dogs?\b|\bfrankfurters?\b|\bfranks?\b|\bwieners?\b/g, "hotdog"],
  [/\bham burgers?\b/g, "hamburger"],
  [/\bbuns? for (?:the )?(hotdog|hamburger|burger)s?\b/g, "$1 bun"],
  [/\b(hotdog|hamburger|burger)s? (?:rolls?|breads?)\b/g, "$1 bun"],
  [/\bthick(?:ly)? (?:cut|sliced?|slices)\b/g, "thickcut"],
  [/\bwhole ?wheat\b/g, "wholewheat"],
  [/\bwhole ?grains?\b/g, "wholegrain"],
  [/\b(?:without|with no|no|minus|w o) (?:the )?seeds?\b|\bun ?seeded\b|\bseedless\b/g, "unseeded"],
  [/\bwith (?:the )?seeds?\b|\bseed(?:ed|s|y)?\b/g, "seeds"],
  [/\bun ?cut\b|\bun ?sliced\b|\bnot (?:sliced|cut)\b|\bno slic\w+\b|\bwhole\b/g, "uncut"],
  [/\bpan ?de ?sall?\b/g, "pandesal"],
  [/\bpan ?de ?lech?e\b/g, "pandeleche"],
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
const wordsOf = new Map(
  BREADS.map((b) => {
    const name = oneWord(fold(b.name.replace(/\d+-pack/, "")));
    return [b, { name: name.split(" ").map(single), all: new Set(`${name} ${oneWord(fold(b.also ?? ""))} ${SHELF[b.group]}`.split(" ").filter(Boolean).map(single)) }] as const;
  }),
);
const VOCABULARY = [...new Set([...wordsOf.values()].flatMap((w) => [...w.all]))];

/** Words for a whole kind of bread. On their own they don't point to one. */
const KINDS = new Set(["bread", "loaf", "bun", "roll", "toast", "pie", "pastry", "muffin"]);
/** Names strong enough that a bread carrying one is worth offering when the rest doesn't match. */
const NAMES = new Set("pullman texas sourdough roman sungrain crouton crumb hamburger burger hotdog brioche stick pandesal pandeleche leche dinner taro spanish focaccia pita english kababayan cupcake cinnamon turnover pumpkin custard crust star shokupan flatbread".split(" "));
/** Words that describe a bread. When one isn't in the list, the bread it describes is still near. */
const DESCRIBING = new Set(
  "mini small little large big jumbo giant long short round square thin thick thickcut soft crusty hard sliced white brown wheat wholewheat wholegrain plain seeds unseeded uncut toasted grilled frozen artisan homemade gourmet sweet regular extra super split classic original half pocket enriched".split(" "),
);
/** Other foods. They're never a misspelling of a bread, and nothing here is near them. */
const OTHER = new Set(
  ("bacon bagel ham egg rice ice milk tea coffee chip cracker cookie candy corn banana blueberry chocolate carrot bran pizza tortilla pasta noodle beef chicken turkey tuna fish spam sausage spring summer sushi paper toilet fruit cherry pecan " +
    "peach coconut ube mango donut doughnut croissant scone brownie waffle pancake biscuit pretzel sticky crusty toaster oven knife starter flour yeast sugar salt cheese jam jelly peanut lumpia burrito taco soda water juice breadstick rye oat multigrain wonder coco limon monay hopia ensaymada").split(" "),
);

/** Everyday words that are a letter or two from a bread: "what" isn't "wheat". They pick no bread, and always stay in the message. */
const EVERYDAY = new Set(
  ("gimme off what when where which while with without work week weekly weekend every each many much more most best better next need price prices cost costs cheap bulk case cases box boxes bags pack packs pallet order orders ordering deliver delivery " +
    "delivered ship shipping pickup pick store stores hotel hotels school schools people party plate plan start stay stock still time today tomorrow monday tuesday wednesday thursday friday saturday sunday morning night month monthly " +
    "daily fresh from for free food foods into isnt just kids last late left less list local long look looking lunch supper make made market minimum must near open over paid pay pickup please post quote rate rest room rush said sale sample same save " +
    "date seal send serve serving shop show side some soon special stale staff take taste than that them then there these they thick thin this those three through under until used want warm water week well were will wholesale wrap your yours guests customers restaurant cafe kitchen church").split(" "),
);

/** The word they meant: itself, the start of one they're still typing, or a small slip like "broiche". */
function meant(w: string, last: boolean): string {
  if (VOCABULARY.includes(w) || OTHER.has(w) || DESCRIBING.has(w) || EVERYDAY.has(w)) return w;
  if (last && w.length > 2) {
    const started = VOCABULARY.filter((v) => v.startsWith(w));
    if (started.length === 1) return started[0]!;
  }
  // "Hot" isn't the start of "hotdog" here: "hot cross buns".
  return searchItems([...OTHER, ...VOCABULARY].filter((v) => v.length > 3 && !v.startsWith(w)), w, (v) => v)[0] ?? w;
}

/* ---------- Sizes ---------- */

interface Size {
  oz?: number;
  inches?: number;
  count?: number;
  slices?: number;
  /** "By the piece", as the list says it. */
  sold?: string;
  /** A number with no unit, and whether it came before the bread ("12 buns"). */
  bare?: { n: number; first: boolean };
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
    .replace(/\bhalf (?:a )?dozen\b/g, "6 count")
    .replace(/\b(?:half (?:a )?|0\.5 )(?:pound|lb)s?\b/g, "8 oz")
    .replace(/\b(?:a|one|per) (?:pound|lb)\b/g, "16 oz")
    .replace(new RegExp(`\\b(${NUMBER_WORDS.join("|")})\\b(?=[ -](?:pack|pk|ct|count|piece|pc|inch|ounce|oz|pound|lb|dozen|bun|roll|loa))`, "g"), (w) => String(NUMBER_WORDS.indexOf(w)))
    .replace(/(\d+)\s*(?:dozens?|doz|dz)\b/g, (_, n: string) => `${Number(n) * 12} count`)
    .replace(/\b(?:a )?(?:dozens?|doz|dz)\b/g, "12 count");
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
  take(/\b(?:packs?|bags?|packets?|sets?) of (\d+)\b/g, (n) => (size.count = n));
  take(/(\d+)\s*-?\s*(?:ct|count|counts|pcs?|pieces?|packs?|pk|pks|per pack|to a pack|in a pack)\b\.?/g, (n) => (size.count = n));
  take(/(\d+)\s*-?\s*slices?\b/g, (n) => (size.slices = n));
  take(/\bx ?(\d+)\b/g, (n) => (size.count = n));
  t = t.replace(/\b(?:sold )?(?:by the|per|by) (half loaf|loaf|piece|pack|bag|sheet)\b|^ (pieces?) $/g, (_, unit?: string) => {
    size.sold = unit ?? "piece";
    return " ";
  });
  const bare = /(?<![\d.])(\d+)(?![\d.])/.exec(t);
  if (bare) size.bare = { n: Number(bare[1]), first: !/[a-z]/.test(t.slice(0, bare.index)) };
  return { size, rest: t.replace(/\d+(?:\.\d+)?/g, " ") };
}

function soldBy(b: Bread, unit: string): boolean {
  if (unit === "loaf") return /\bloaf\b/i.test(b.pack) && !/half/i.test(b.pack);
  if (unit === "pack") return /\bpack\b/.test(b.pack);
  return new RegExp(`\\b${unit}\\b`).test(b.pack);
}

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

const DIET_WORDS = ["halal", "kosher", "vegan", "vegetarian", "gluten", "glutenfree", "dairy", "lactose", "allergy", "allergies", "allergic", "celiac", "organic"];
const DIET =
  /\b(?!(?:for|feel|is|are|get|any|the|a) )\w+ free\b|\bhal+al\b|\bkosher\b|\bvegan\b|\bvegetarian\b|\bveggie\b|\bplant based\b|\bglut[ea]n\w*\b|\bgf\b|\bc(?:o|e)eliac\b|\bnon dairy\b|\b(?:dairy|milk|lactose|egg|nut|peanut|tree nut|sesame|soy|wheat|sugar|salt|sodium|fat|yeast|preservative|additive|allergen|allergy|corn syrup|carb|gmo)s? ?free\b|\b(?:no|without|zero|low|less|reduced|non) (?:added )?(?:dairy|milk|lactose|eggs?|nuts?|peanuts?|sesame|soy|wheat|sugar|salt|sodium|fat|yeast|preservatives?|carbs?|gmo|allergens?|butter|lard|pork)\b|\beggless\b|\bsugarless\b|\bdiabetics?\b|\bketo\b|\bpaleo\b|\borganic\b|\blactose\b|\ballerg\w+\b|\bintoleran\w+\b|\bingredients?\b|\bcalories?\b|\bnutrition\w*\b|\bjewish\b|\bmuslim\b|\bcontains?\b|\bmade with\b|\bnuts?\b|\b(?:does|do|are|is) (?:the|your|this) .+ (?:have|use|got)\b|\b(?:is|are) there (?:any )?(?:\w+ ){1,2}in (?:the|your|this|these|it|them)\b|\bwhats? (?:is |are )?in (?:the|your|this|these|it)\b|\b(?:eggs?|milk|dairy|soy|sesame|lard|pork|shortening|sugar|alcohol) in (?:the|your|it|them)\b/;

const wheats = named("Wheat Bread", "Wheat Bread, Regular", "Wheat Bread Pullman");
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
  [/\bciabattas?\b/, named("Focaccia")],
  [/\bpanko\b/, named("Bread Crumbs")],
  [/\b(?:japanese|hokkaido|asian|soft) milk\b|\bhokkaido\b/, named("Japanese Pullman", "Japanese Pullman, Half Loaf", "Japanese Pullman, Uncut")],
  [/\brye\b|\bmulti ?grains?\b|\b(?:seven|nine|twelve|\d+) grains?\b|\bpumpernickel\b|\boat(?:s|meal|nut)? (?:bread|loaf)\b|\bbrown toast\b/, [...named("Roman Meal", "Sungrain Whole Wheat"), ...wheats]],
  [/\b(?:whole ?)?wheat toasts?\b/, wheats],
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

const HOURS = "Army Drive is open every day 6 am to 7 pm, and Micronesia Mall every day 10 am to 8 pm.";
const PUBLISHED: [RegExp, string][] = [
  [/\b(?:holidays?|christmas|thanksgiving|new years?|easter)\b.*\b(?:open|closed?|hours?)\b|\b(?:open|closed?|hours?)\b.*\b(?:holidays?|christmas|thanksgiving|new years?|easter)\b/, `${HOURS} Ask us about holidays.`],
  [/(?<!\d )\bhours\b|\b(?:open|opening|closed|closing)\b|\bwhat time\b/, HOURS],
  [/\baddress(?:es)?\b|\blocations?\b|\blocated\b|\bdirections\b|\bwhere (?:are|is) (?:you|your|the (?:store|shop|bakery))\b|\bwhere (?:can|do) (?:i|we) (?:buy|get|find)\b|^(?:your )?stores?$/, "We’re at 2301 Army Drive, Tamuning, and in Micronesia Mall, Dededo."],
  [/\bdeliver(?:y|ies|s|ed|ing)?\b|\bship(?:ping|ped|s)?\b/, "We deliver to most stores, restaurants and hotels."],
  [/\bphone\b|\btelephone\b|\bcontact\b/, `Call us at ${BUSINESS.phone}.`],
  [/\baccounts?\b|\bsign ?up\b|\bregister\b|\blog ?in\b|\bpasswords?\b/, "Wholesale customers can sign up or log in from our For kitchens page."],
  [/\bprices?\b|\bpricing\b|\bcosts?\b|\bhow much\b|\bquotes?\b/, "We don’t show prices here."],
  [/^(?:french bread|baguettes?)$/, "We bake French bread too, but it isn’t in our online list."],
  [/^danish(?:es)?$/, "We bake danishes too, but they aren’t in our online list."],
  [/^cakes?$/, "We bake cakes too, but they aren’t in our online list."],
  [/^sandwich(?:es)?$/, "We make sandwiches too, but they aren’t in our online list."],
];

/* ---------- The search ---------- */

const foldWell = (typed: string) => fold(typed).replace(/\bfr[ae]n?ch\b/g, "french");

interface Picked {
  breads: Bread[];
  /** Every word describes them. */
  all: boolean;
  /** Not everything asked for, but worth showing beside the matches. */
  also?: Bread[];
}
const none: Picked = { breads: [], all: false };

/** Breads for one thing typed: "hot dog buns for 300 people" is hot dog buns, with words left over. */
function pick(typed: string): Picked {
  const plain = foldWell(typed);
  if (!plain) return none;
  const { size, rest } = takeSizes(typed.replace(/\b1 (?=pack|bag)|\bone (?=pack|bag)/gi, "single ").replace(/\b\d+ (?=(?:packs|bags|packets|pks)\b)/gi, "several ").replace(/\$ ?\d+(?:\.\d+)?/g, " dollars "));
  const raw = fold(rest).split(" ").filter(Boolean);
  const drop = fillers(raw);
  // What comes after "no" or "without" is what they don't want.
  const words = oneWord(raw.filter((_, i) => !drop[i]).join(" ")).split(" ").filter(Boolean).map(single);
  const refused = new Set(words.flatMap((w, i) => (/^(?:no|not|non|without|minus|except|instead|arent|isnt)$/.test(w) && words[i + 1] ? [meant(words[i + 1]!, false)] : [])));
  const tokens = words.map((w, i) => meant(w, i === words.length - 1));
  const known = tokens.filter((w) => VOCABULARY.includes(w) && !refused.has(w));
  const bare = size.bare?.n;
  const sized = size.oz !== undefined || size.inches !== undefined || size.count !== undefined || size.slices !== undefined || size.sold !== undefined;
  const allowed = (list: Bread[]) => list.filter((b) => ![...refused].some((w) => wordsOf.get(b)!.name.includes(w)));

  const dish = DISHES.find(([word]) => word.test(plain));
  const plainCheese = /\bcheese (?:rolls?|buns?|breads?)\b/.test(plain) && !/\bcream\b/.test(plain);
  const lunch = /^sandwich(?:es)?$/.test(plain);

  if (!dish && !plainCheese && !lunch) {
    let found = tokens.length ? allowed(matching(tokens)) : sized ? [...BREADS] : [];
    if (tokens.every((w) => w === "bread" || w === "all") && tokens.length) found = [...BREADS.filter((b) => b.group === "loaves"), ...named("Pita Bread")];
    // "Regular" is part of some names. For the rest it's only the ordinary one.
    if (!found.length && tokens.includes("regular")) found = allowed(matching(tokens.filter((w) => w !== "regular")));
    const fit = found.filter((b) => fits(b, size, tokens.includes("raisin")));
    if (fit.length) {
      const wheat = tokens.find((w) => w === "wholewheat" || w === "wholegrain");
      const also = wheat ? matching(tokens.map((w) => (w === wheat ? "wheat" : w))).filter((b) => !fit.includes(b) && b.group === "loaves" && (!/raisin/i.test(b.name) || tokens.includes("raisin"))) : [];
      return { breads: sizeFirst(fit, bare), all: bare === undefined && !tokens.includes("unseeded"), also: wheat === "wholegrain" ? [...named("Roman Meal"), ...also] : also };
    }
    if (found.length && tokens.length) return { breads: size.oz === undefined ? found : nearestWeight(found, size.oz), all: false };
    if (sized && !tokens.length) return { breads: nearestSize(size), all: false };
    if (!tokens.length && bare !== undefined) return { breads: BREADS.filter((b) => [listedOz(b), listedInches(b), listedCount(b)].includes(bare)), all: false };
  }

  const byName = known.some((w) => NAMES.has(w));
  const like = NEAREST.find(([word]) => word.test(tokens.includes("hotdog") ? "" : plain));
  if (dish) return { breads: allowed(dish[1]), all: false };
  if (like) return { breads: allowed(like[1]), all: false };
  if (lunch) return { breads: pullmans, all: false };
  // "Hamburger buns" says which bread. "Challah bread" only says it's a bread, and not one of these.
  const kindAlone = tokens.some((w, i) => KINDS.has(w) && !refused.has(w) && (i === 0 || VOCABULARY.includes(tokens[i - 1]!) || DESCRIBING.has(tokens[i - 1]!) || EVERYDAY.has(tokens[i - 1]!)));
  if (!byName && !kindAlone) return none;
  const wide = known.map((w) => (w === "wholewheat" || w === "wholegrain" ? "wheat" : w));
  const exact = [...new Set([...allowed(matching(known)), ...allowed(matching(wide))])];
  if (!exact.length) return { breads: allowed(nearest(tokens.filter((w) => !refused.has(w)))), all: false };
  const fit = exact.filter((b) => fits(b, size, false));
  return { breads: sizeFirst(fit.length ? fit : exact, bare), all: false };
}

/** Breads listed with that number come first: "10 pan de sal", "texas toast 28". */
function sizeFirst(breads: Bread[], n?: number): Bread[] {
  const has = (b: Bread) => n !== undefined && [listedCount(b), listedOz(b), listedInches(b)].includes(n);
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
  const weight = (w: string) => (w === "uncut" ? 2.5 : NAMES.has(w) ? 3 : KINDS.has(w) || (DESCRIBING.has(w) && w !== "wheat") ? 1 : 2);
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

/** "Pan de sal, croutons and pita" is three things. The comma in "Wheat Bread, Regular" isn't. A date is never a size. */
function inParts(text: string): string[] {
  const typed = text.replace(DATE, " date ");
  const whole = BREADS.reduce((t, b) => (b.name.includes(",") && fold(t).includes(fold(b.name)) ? t.replace(new RegExp(b.name.replace(", ", "\\s*,\\s*").replace(/[ -]/g, "[ -]"), "gi"), b.name.replace(",", "")) : t), typed);
  return whole.split(/\s*[,;+&]\s*|\s+(?:and|or|plus|vs\.?|versus|than)\s+/i).filter((p) => fold(p));
}

export function find(query: string): Found {
  const typed = query.trim();
  const plain = foldWell(typed);
  const cant = "We can’t tell from here. Ask us.";
  const note = PUBLISHED.find(([word]) => word.test(plain))?.[1];
  const near = (breads: Bread[], line = `Closest matches for “${typed}”`): Found => ({ line, note, breads: [], near: breads });

  // Nothing the bakery publishes says what's in a bread, so no bread is ever shown for these.
  if (DIET.test(plain) || plain.split(" ").some((w) => w.length > 4 && !VOCABULARY.includes(single(w)) && !EVERYDAY.has(w) && !OTHER.has(single(w)) && searchItems(DIET_WORDS, w, (d) => d).length > 0)) return { line: cant, breads: [], near: [] };
  // Their page says "with seeds", not which seeds.
  if (/\bsesame\b/.test(plain)) return near(named("Hamburger Buns with Seeds"), cant);

  const parts = inParts(typed);
  const kind = /\b(?:breads?|buns?|rolls?|pies?|loaf|loaves)$/i.exec(parts.at(-1) ?? "")?.[0];
  // "Wheat and white bread" is two breads.
  const each = parts.length > 1 ? parts.map((p) => pick(kind && fold(p).split(" ").every((w) => DESCRIBING.has(w)) ? `${p} ${kind}` : p)) : [pick(parts[0] ?? "")];
  const all = each.every((e) => e.all);
  // A bread they named in full stays on the page, whatever else they typed.
  const wanted = oneWord(foldWell(typed));
  const typedNames = all ? [] : namesTyped(typedWords(typed), BREADS).filter((b) => !new RegExp(`\\b(?:no|not|without|except|minus|instead of) (?:the |a )?${oneWord(fold(b.name)).split(" ")[0]}`).test(wanted));
  const picked = [...new Set(each.flatMap((e) => e.breads))];
  const breads = [...typedNames.filter((b) => !picked.some((p) => family(p) === family(b))), ...picked];
  if (!breads.length) return { line: note ?? "We couldn’t match that wording. Ask us.", breads: [], near: [] };
  if (!all) return near(breads);
  return { line: `${breads.length} ${breads.length === 1 ? "match" : "matches"} for “${typed}”`, note, breads, near: (each.length === 1 && each[0]!.also) || [] };
}
