import { dietRequest } from "../../kit/diet";
import { splitOrder } from "../../kit/order";
import { fold, searchItems } from "../../kit/search";
import { BREADS, BUSINESS, bread, type Bread } from "./data";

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
  /** Every word typed describes these. */
  breads: Bread[];
  /** Part of what was typed describes these. */
  near: Bread[];
  /** Tapping one row may not cover it all, so the page offers the whole search as a question too. */
  ask: boolean;
}

const named = (...names: string[]) => names.map(bread);

/* ---------- Words ---------- */

/** "eggs" and "egg" are one word. */
const single = (w: string) => (w.length > 4 && w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.length > 4 && /(?:ss|x|z|ch|sh)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w !== "this" && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w === "loaves" ? "loaf" : w);

/** The only words that can be dropped, and only from the start: "Hi, do you have the ...". */
const LEAD_IN = new Set("hi hello hey hafa adai please pls do you u have has got sell carry make bake i we im id need want would like some any can could get me us order to send looking for just only also".split(" "));
const ANYWHERE = new Set("a an the of please pls thanks thx salamat po only".split(" "));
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
  [/\bwhole ?wheat\b/g, "wholewheat"],
  [/\bwhole ?grains?\b/g, "wholegrain"],
  [/\b(?:leave|keep|take|hold|skip) (?:out |off )?(?:the |any )?seeds?(?: (?:off|out)(?: of)?(?: the)?)?\b/g, "unseeded"],
  [/\b(?:smallest|smaller)\b/g, "small"],
  [/\b(?:largest|larger|biggest|bigger)\b/g, "large"],
  [/\b(?:without|with no|no|minus|w o) (?:the )?seeds?\b|\bun ?seeded\b|\bseedless\b/g, "unseeded"],
  [/\bwith (?:the )?seeds?\b|\bseed(?:ed|s|y)?\b/g, "seeds"],
  [/\bun ?cut\b|\bun ?sliced\b|\bnot (?:sliced|cut)\b|\bno slic\w+\b|\bwhole\b/g, "uncut"],
  [/\bpan ?de ?sall?\b/g, "pandesal"],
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
  ("gimme regularly off what when where which while with without work week weekly weekend every each many much more most best better next need price prices cost costs cheap bulk case cases box boxes bags pack packs pallet order orders ordering deliver delivery " +
    "delivered ship shipping pickup pick store stores hotel hotels school schools people party plate plan start stay stock still time today tomorrow monday tuesday wednesday thursday friday saturday sunday morning night month monthly " +
    "daily fresh from for free food foods into isnt just kids last late left less list local long look looking lunch supper make made market minimum must near open over paid pay pickup please post quote rate rest room rush said sale sample same save " +
    "date seal send serve serving shop show side some soon special stale staff take taste than that them then there these they thick thin this those three through under until used want warm water week well were will wholesale wrap your yours guests customers restaurant cafe kitchen church " +
    "this who whose write sound think mean kind spell seem seen mile shall metal speed sand smell hall shelf sick do does is are have your").split(" "),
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
  take(/\b(?:packs?|bags?|packets?|sets?) of (\d+)\b/g, (n) => (size.count = n));
  take(/(\d+)\s*-?\s*(?:ct|count|counts|pack|pk|(?:(?:pcs?|pieces?) )?(?:per pack|to a pack|in a pack))\b\.?/g, (n) => (size.count = n));
  take(/(\d+)\s*-?\s*slices?\b/g, (n) => (size.slices = n));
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
const aboutTheLabel = (typed: string, plain: string) => dietRequest(typed, { names: PRINTED_NAMES }) !== null || ON_THE_LABEL.test(plain);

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
  [/\b(?:japanese|hokkaido|asian|soft) milk\b|\bmilk (?:bread )?loa\w+\b|\bhokkaido\b/, shokupan],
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

/** Questions nothing they publish answers. */
const NOT_HERE = "We don’t list that here. Ask us.";
const UNLISTED =
  /\bminimums?\b|\bmin order\b|\bshelf ?life\b|\bexpir\w*\b|\b(?:best|sell|use) (?:by|before)\b|\bstale\b|\bhow long\b|\blead ?times?\b|\bturn ?around\b|\b(?:in advance|ahead of time|how (?:far|early|soon)|how much notice|advance notice)\b|\bcut ?offs? times?\b|\border deadline\b|\bdeliver\w* (?:days?|dates?|schedules?|times?|hours|windows?|fees?|charges?|costs?|routes?|areas?|zones?)\b|\bdays? (?:of|for) delivery\b|\b(?:what|which|when|how often|how many)\b.*\b(?:deliver\w*|ship\w*)\b|\bdeliver\w*\b.*\b(?:saipan|rota|tinian|cnmi|palau|chuuk|pohnpei|yap|kosrae|hawaii|japan|off island|homes?|house|door|residen\w*)\b|\bship\w*\b.*\b(?:saipan|rota|tinian|cnmi|palau|chuuk|hawaii|japan|off island|stateside|mainland)\b|\bsamples?\b|\bcredit\b|\bpay(?:ment|ing)?\b|\bnet ?\d+\b|\binvoic\w+\b|\breturns?\b|\brefunds?\b|\bdiscounts?\b|\bjobs?\b|\bhiring\b|\bcareers?\b|\bcan (?:i|we|you|it|they) (?:be )?fr(?:eeze|ozen)\b/;

const HOURS = "Army Drive is open every day 6 am to 7 pm, and Micronesia Mall every day 10 am to 8 pm.";
const PUBLISHED: [RegExp, string][] = [
  [/\b(?:holidays?|christmas|thanksgiving|new years?|easter)\b.*\b(?:open|closed?|hours?)\b|\b(?:open|closed?|hours?)\b.*\b(?:holidays?|christmas|thanksgiving|new years?|easter)\b/, `${HOURS} Ask us about holidays.`],
  [/(?<!\d )\bhours\b|\b(?:open|opening|closed|closing)\b|\bwhat time\b/, HOURS],
  [/\baddress(?:es)?\b|\blocations?\b|\blocated\b|\bdirections\b|\bwhere (?:are|is) (?:you|your|the (?:store|shop|bakery))\b|\bwhere (?:can|do) (?:i|we) (?:buy|get|find)\b|\b(?:factory|plant)\b|\bwhere\b.*\b(?:stores?|shops?|mall|bakery)\b|^(?:your |the )?stores?$|^(?:the )?(?:army drive|micronesia mall|mall|dededo|tamuning)(?: (?:store|shop|bakery|location|branch))?$/, "We’re at 2301 Army Drive, Tamuning, and in Micronesia Mall, Dededo."],
  [/\bdeliver(?:y|ies|s|ed|ing)?\b|\bship(?:ping|ped|s)?\b/, "We deliver to most stores, restaurants and hotels."],
  [/\bphone\b|\btelephone\b|\bcontact\b/, `Call us at ${BUSINESS.phone}.`],
  [/\baccounts?\b|\bsign ?up\b|\bregister\b|\blog ?in\b|\bpasswords?\b/, "Wholesale customers can sign up or log in from our For kitchens page."],
  [/\bprices?\b|\bpricing\b|\bcosts?\b|\bhow much\b|\bquotes?\b/, "We don’t list prices here. Ask us."],
];
const DAY_TYPED = /\b(?:mon|tues?|wednes|thurs?|fri|satur|sun)days?\b|\b(?:today|tomorrow|daily|weekly|weekends?|every day|mornings?)\b/;
/** What they publish that answers it, or that this page doesn't say. "Delivered Monday" asks about a day, and no days are published. */
const topic = (plain: string) => (UNLISTED.test(plain) || (/\bdeliver\w*\b/.test(plain) && DAY_TYPED.test(plain)) ? NOT_HERE : PUBLISHED.find(([word]) => word.test(plain))?.[1]);

/** Things they say they make that aren't in the list. An amount or a day beside one doesn't change that. */
const OFF_LIST: { word: RegExp; line: string; /** Breads in the list that come close. */ close?: boolean }[] = [
  { word: /\bfrench breads?\b(?! (?:pudding|pizza))|\bbaguettes?\b/, line: "We bake French bread too, but it isn’t in our online list." },
  { word: /\bdanish(?:es)?\b/, line: "We bake danishes too, but they aren’t in our online list.", close: true },
  { word: /(?<!\b(?:crab|fish|shrimp|salmon|rice|cup|pan|hot|tuna) )\bcakes?\b(?! (?:flour|mix|pan|pans|box|boxes|board|boards|topper|knife))/, line: "We bake cakes too, but they aren’t in our online list." },
  { word: /(?<!\b(?:for|make|making|our|my|your|these|those) (?:\w+ )?)\bsandwich(?:es)?\b(?! (?:bread|loaf|loaves|buns?|rolls?|slices?|bags?|thins?|toast|size|wrap|paper))/, line: "We make sandwiches too, but they aren’t in our online list.", close: true },
];
const offList = (plain: string) => OFF_LIST.find((o) => o.word.test(plain));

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
  // What comes after "no" or "without" is what they don't want.
  const refused = new Set(words.flatMap((w, i) => (/^(?:no|not|non|without|minus|except|instead|arent|isnt)$/.test(w) && words[i + 1] ? [meant(words[i + 1]!, false)] : [])));
  // Put together again, so "bred crums" is bread crumbs.
  const tokens = oneWord(meantTogether(words.map((w, i) => meant(w, i === words.length - 1))).join(" ")).split(" ").filter(Boolean).map(single);
  const sized = size.oz !== undefined || size.inches !== undefined || size.count !== undefined || size.slices !== undefined || size.sold !== undefined;
  return { size, sized, refused, tokens, known: tokens.filter((w) => VOCABULARY.includes(w) && !refused.has(w)) };
}
type Read = ReturnType<typeof read>;

/** Breads for one thing typed: "hot dog buns for 300 people" is hot dog buns, with words left over. */
function pick(typed: string, { size, sized, refused, tokens, known }: Read): Picked {
  const plain = foldWell(typed);
  if (!plain) return none;
  // "Pan de sal 200" is how many. "Texas toast 28" may be the size.
  const bare = size.bare !== undefined && size.bare > 36 ? undefined : size.bare;
  const allowed = (list: Bread[]) => list.filter((b) => ![...refused].some((w) => wordsOf.get(b)!.name.includes(w)));

  const dish = DISHES.find(([word]) => word.test(plain));
  const plainCheese = /\bcheese (?:rolls?|buns?|breads?)\b/.test(plain) && !/\bcream\b/.test(plain);
  const lunch = /^sandwich(?:es)?$/.test(plain);
  // On its own, milk is something else they need. "Milk bread" is a bread.
  if (tokens.length && tokens.every((w) => w === "milk")) return none;

  if (!dish && !plainCheese && !lunch) {
    let found = tokens.length ? allowed(matching(tokens)) : sized ? [...BREADS] : [];
    if (tokens.every((w) => w === "bread" || w === "all") && tokens.length) found = [...BREADS.filter((b) => b.group === "loaves"), ...named("Pita Bread")];
    // "Regular" is part of some names. For the rest it's only the ordinary one.
    if (!found.length && tokens.includes("regular")) found = allowed(matching(tokens.filter((w) => w !== "regular")));
    const fit = found.filter((b) => fits(b, size, tokens.includes("raisin")));
    if (fit.length) {
      const wheat = tokens.find((w) => w === "wholewheat" || w === "wholegrain");
      const also = wheat ? matching(tokens.map((w) => (w === wheat ? "wheat" : w))).filter((b) => !fit.includes(b) && b.group === "loaves" && (!/raisin/i.test(b.name) || tokens.includes("raisin"))) : [];
      return { breads: sizeFirst(fit, bare), all: bare === undefined && !typed.includes("%") && !tokens.includes("unseeded"), also: wheat === "wholegrain" ? [...named("Roman Meal"), ...also] : tokens.includes("milk") ? shokupan : also };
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
const REPEAT = "(?:every|each|per|this|next|(?:once|twice|\\d+ ?x|\\d+ times|\\w+ times) (?:a|per)) (?:other )?(?:day|week|weekend|month|morning|afternoon|evening)s?\\b|in the (?:morning|afternoon|evening)\\b";
const WHEN = `(?:\\b(?:by|on|for|before|until|till|from|starting|at|around|every|each|this|next|coming|the|to|through) +)*(?:${DATE.source}|${TIME.source}|\\b(?:${DAY}|${REPEAT}))`;
/** When they need it: "every Friday", "by Dec 28, 4pm", "Tuesday and Thursday mornings". It says nothing about which bread. */
const WHENS = new RegExp(`${WHEN}(?:\\s*(?:,|-|&|\\band\\b|\\bor\\b)?\\s*${WHEN.replace("\\1", "\\2")})*`, "gi");

const HOW_MANY = "(?:\\d+(?:\\.\\d+)?(?: ?(?:-|to|or) ?\\d+)?|\\d+ \\d/\\d|\\d/\\d|½|\\d+½|a couple(?: of)?|a few|few|several|some|half an?|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty)";
const ORDERED = "cases?|cs|ctns?|cartons?|boxe?s?|bx|bags|dozens?|dz|doz|pcs?|pieces?|packs|pks|packets?|trays?|racks?|crates?|pallets?|units?|sleeves?|orders?";
/** How many they want: "3 cases of", "200 pcs", "x 40". "6-pack" and "10 pcs per pack" are sizes, and stay. */
const AMOUNTS = [
  new RegExp(`(?<![\\w.,/-])(?<!\\b(?:to|in|per|by) )(?:${HOW_MANY} ?(?:${ORDERED})|(?:an?|one|1) (?:bag|pack|pk))\\b\\.?(?! of \\d| ?(?:/|per\\b|to an?\\b|in an?\\b|(?:pack|bag|ct|count)\\b))(?: of\\b)?`, "gi"),
  new RegExp(`(?<![\\w-])(?:${ORDERED}|bag|pack) of(?= +[a-z])`, "gi"),
  /(?<![\w.])\d+ each\b/gi,
  /(?<![\w"”])[x×] ?\d+\b(?! ?-?(?:oz|ounce|lb|pound|g|kg|in|inch|ct|pack|pk|["”])\b)|(?<![\w.])\d+ ?[x×](?= )|\bqty:? ?\d+\b/gi,
];
const takeAmounts = (text: string) => AMOUNTS.reduce((t, amount) => t.replace(amount, " "), text);

/* ---------- What they don't want ---------- */

const WANT = "(?:send|give|bring|include|add|want|need|deliver|pack|put|substitute|sub|use|take|get|order|like)";
const LEAVE_OUT = `(?:do not|don[’']?t|never|please no|not|no) (?:${WANT} )+|(?:not|no|never|omit|omitting|avoid|avoiding|skip|exclude|excluding|except|without|w/o|minus|hold|leave out|leave off|nothing with|anything but|instead of|rather than|in place of) (?:for )?`;
/** "No X", "do not send X", "keep the X out", "X-free". What X covers ends at a comma, "only", "just" or "but". */
const LEFT_OUT = [
  new RegExp(`(?:\\b(?:but|and|just|please)\\s+)?\\b(?:${LEAVE_OUT})(?:(?:us|me|any|more|the|a|an|your|it|with) )*([^,;.!?()\\n]+?)(?=\\s+(?:only|just|but|please|instead|for)\\b|\\s*(?:[,;.!?()\\n]|$))`, "gi"),
  /\b(?:keep|leave|take) (?:(?:the|any|all|your) )?([^,;.!?()\n]+?) (?:out|off)\b(?: of [^,;.!?()\n]+)?/gi,
  /(?<![\p{L}\p{N}])([\p{L}]+(?: de [\p{L}]+)?)[ -]free\b/giu,
];
/** "Not sliced" and "no crust" say how they want it, not which bread to leave out. */
const HOW = new Set("sliced slice cut uncut seeds seed unseeded crust shell enriched thick thickcut".split(" "));
/** "No large ones" isn't about a bread until it names one. */
const LOOKS = new Set("plain round large small big regular half pocket white brown".split(" "));
/** Foods as well as names. Leaving out the breads named for one doesn't say the rest have none. */
const FLAVORS = new Set("raisin cinnamon taro pumpkin custard apple butter cheese cream milk leche pandeleche".split(" "));

/** Which breads they ruled out, and what's left of the text. */
function leaveOut(typed: string): { wanted: string; out: Set<Bread>; sure: boolean } {
  const out = new Set<Bread>();
  let sure = true;
  const wanted = LEFT_OUT.reduce(
    (text, pattern) =>
      text.replace(pattern, (all: string, named: string, at: number) => {
        // "Why don't you", "not sure if" and "not frozen" leave no bread out.
        const [first = "", ...others] = typedWords(named).map((w) => meant(w, false));
        if (/\bwhy\b[^,;.]*$/i.test(text.slice(0, at)) || !VOCABULARY.includes(first) || HOW.has(first) || (LOOKS.has(first) && !others.some((w) => NAMES.has(w) || KINDS.has(w)))) return all;
        sure &&= !FLAVORS.has(first) || others.length > 0;
        // "No pita and 10 croutons" wants the croutons. "No pita and croutons" may not.
        const cut = /\s+(?:and|&|\+)\s+(?=\d|(?:an?|one|two|three|four|five|six|ten) )/i.exec(named)?.index ?? named.length;
        for (const part of inParts(named.slice(0, cut))) for (const b of pick(part, read(part)).breads) out.add(b);
        return ` , ${named.slice(cut)}`;
      }),
    typed,
  );
  return { wanted, out, sure };
}

/** The comma in "Wheat Bread, Regular" is part of the name. */
const withoutNameCommas = (typed: string) =>
  BREADS.reduce((t, b) => (b.name.includes(",") && fold(t).includes(fold(b.name)) ? t.replace(new RegExp(b.name.replace(", ", "\\s*,\\s*").replace(/[ -]/g, "[ -]"), "gi"), b.name.replace(",", "")) : t), typed);

/** "Pan de sal, croutons and pita" is three things. */
function inParts(typed: string): string[] {
  // "Burger buns, the 5 inch ones" is one bread. A new sentence is a new part.
  return splitOrder(typed.replace(/(?<=[\p{L}\p{N})]{2})(?<!\b(?:oz|lbs?|pcs?|pks?|ct|cs|in|doz|dz|no|st|rd))[.!?]+\s+(?=\p{L}|\d)/giu, "\n").replace(/,\s*(?:the +)?(\d+[ -]?(?:oz|ounce|inch|pack|ct|["”])) ones?\b/gi, " $1"), { names: PRINTED_NAMES })
    // The kit reads "10 rolls" as an amount. Here it's a bread.
    .flatMap((p) => p.split(/\s+(?:or|vs\.?|versus|than)\s+|,\s*(?=\d+ rolls?\b)/iu))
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

/** When a kind was typed, a bread of another kind isn't a match: wheat or white, sourdough, raisin, taro. */
function ofKind(breads: Bread[], tokens: string[], refused: Set<string>): Bread[] {
  const asked = (...words: string[]) => tokens.some((w) => words.includes(w) && !refused.has(w));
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

interface Part extends Picked {
  /** This part of the text, when it's something else they asked for and nothing here is near it. */
  rest?: string;
}

/** Every bread asked for, one part of the search at a time. */
function eachPart(typed: string): Part[] {
  const parts = inParts(typed);
  const reads = parts.map(read);
  // "Hot dog buns, 20 packs" names one bread, and "20 loaves" beside a name is only how many.
  const howMany = reads.map((r) => (r.size.other || r.size.bare !== undefined) && !r.sized && r.tokens.length > 0 && r.tokens.every((w) => KINDS.has(w)));
  const names = reads.map((r, i) => (howMany[i] ? [] : r.known.filter(naming)));
  /** Pullman comes in loaves, so "24 loaves" is how many. "10 rolls" beside it is another bread. */
  const countsNamed = (r: Read) => names.some((n) => n.some((w) => NAMES.has(w) && BREADS.some((b) => [w, ...r.tokens].every((x) => wordsOf.get(b)!.all.has(x)))));
  return parts.map((part, i) => {
    if (howMany[i] && countsNamed(reads[i]!)) return { breads: [], all: true };
    // Only a day, an amount or "please".
    if (!reads[i]!.sized && !reads[i]!.tokens.length && reads[i]!.size.bare === undefined) return { breads: [], all: parts.length > 1 };
    let text = part;
    let said = reads[i]!;
    // "2 pan de leche small, 3 large" is pan de leche twice, and "wheat and white bread" is two breads.
    if (parts.length > 1 && !howMany[i] && !names[i]!.length && (said.known.length > 0 || said.sized) && !said.tokens.some((w) => OTHER.has(w))) {
      const from = [...names.slice(0, i).reverse(), ...names.slice(i + 1)].find((n) => n.length > 0);
      // "4 wheat 28 oz" after a pullman is their wheat bread.
      if (from && !(said.sized && said.known.includes("wheat") && pick(part, said).all)) said = read((text = `${part} ${from.join(" ")}`));
    }

    const plain = foldWell(text);
    const off = offList(plain);
    if (off && !(off.close && [...DISHES, ...NEAREST].some(([word]) => off.word.test(word.exec(plain)?.[0] ?? ""))) && !/^sandwich(?:es)?$/.test(plain)) return none;
    const other = off || topic(plain) ? undefined : part.trim();

    const got = pick(text, said);
    const right = ofKind(got.breads, said.tokens, said.refused);
    const breads = right.length || !got.breads.length ? right : nearestOfKind(got.breads, said.tokens);
    if (got.all) return { ...got, breads };
    if (!breads.length) return { ...none, rest: other };
    // A bread they named in full stays on the page, whatever else they typed.
    const spelled = ofKind(
      namesTyped(typedWords(text), BREADS).filter((b) => !new RegExp(`\\b(?:no|not|without|except|minus|instead of) (?:the |a )?${oneWord(fold(b.name)).split(" ")[0]}`).test(oneWord(plain))),
      said.tokens,
      said.refused,
    ).filter((b) => !breads.some((p) => family(p) === family(b)));
    // But the one with the size they typed comes first.
    const fitting = said.sized && breads.some((b) => fits(b, said.size, false));
    return { ...got, breads: fitting ? [...breads, ...spelled.filter((b) => !fits(b, said.size, false))] : [...spelled, ...breads] };
  });
}

/** What's typed in Japanese, as the list spells it. */
const inOurLetters = (typed: string) => typed.replace(/食パン|しょくぱん|ショクパン/g, " shokupan ").replace(/ミルクパン/g, " japanese milk bread ").replace(/パン粉/g, " bread crumbs ").replace(/パン/g, " bread ");

const NO_MATCH = "We couldn’t match that wording. Ask us.";

export function find(query: string): Found {
  const typed = inOurLetters(query.trim());
  const plain = foldWell(typed);
  const cant = "We can’t tell from here. Ask us.";

  // Nothing the bakery publishes says what's in a bread, so no bread is ever shown for these.
  if (aboutTheLabel(typed, plain)) return { line: cant, breads: [], near: [], ask: true };
  // Their page says "with seeds", not which seeds.
  if (/\bsesame\b/.test(plain)) return { line: cant, breads: [], near: named("Hamburger Buns with Seeds"), ask: true };

  // What they don't want is read from the whole text first, so it can't come back as another part of the order.
  const { wanted, out, sure } = leaveOut(withoutNameCommas(typed).replace(WHENS, " "));
  const words = typedWords(wanted);
  const each = eachPart(wanted).map((e) => ({ ...e, breads: e.breads.filter((b) => !out.has(b) || spelledOut(words, b)) }));
  const breads = [...new Set(each.flatMap((e) => e.breads))];
  const note = [offList(foldWell(wanted))?.line, topic(plain)].filter(Boolean).join(" ") || undefined;
  if (!breads.length) return { line: note ?? NO_MATCH, breads: [], near: [], ask: true };

  // Beside a bread, "that" would sound like the bread.
  const beside = note?.replace(NOT_HERE, "We don’t list the rest here. Ask us.");
  const missed = each.flatMap((e) => e.rest ?? []);
  const rest = missed.length ? `Also in your question: ${missed.join(", ")}.` : undefined;
  if (rest || !sure || !each.every((e) => e.all) || offList(plain)) return { line: "These come closest. Your question goes as you typed it.", note: beside, rest, breads: [], near: breads, ask: true };
  return { line: `${breads.length} ${breads.length === 1 ? "item" : "items"}`, note: beside, breads, near: (each.length === 1 && each[0]!.also?.filter((b) => !out.has(b))) || [], ask: each.length > 1 || out.size > 0 };
}
