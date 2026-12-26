import { fold, searchItems } from "../../kit/search";
import type { Ask } from "./ask";
import { BREADS, bread, type Bread } from "./data";

/**
 * The search on the bread page. Every answer comes with its own status line and its own question,
 * so the message a buyer sends says what they typed. `search.cases.txt` holds the expected
 * answers, and `npm run test:american-bakery` checks them.
 */
export interface Found {
  /** What was asked for. */
  breads: Bread[];
  /** Not what was asked for, but near it. Never counted as matches. */
  closest: Bread[];
  /** Over `closest`. */
  heading: string;
  /** What the page says out loud. */
  line: string;
  /** The question for the whole search, when a row alone wouldn't carry it. */
  ask?: Ask;
  /** The question a tapped row starts with, when it should say more than the usual one. */
  rowQuestion?: string;
  closestQuestion?: string;
}

const CLOSEST = "Closest we list";
const named = (...names: string[]) => names.map(bread);

/* ---------- Words ---------- */

/** "eggs" and "egg" are one word. */
const single = (w: string) => (w.length > 4 && w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.length > 4 && /(?:ss|x|z|ch|sh)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w === "loaves" ? "loaf" : w);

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

/** Words that say nothing about which bread. */
const SMALL = new Set(
  ("a an the of for with in on at and or to my our your us we i it its is are be this that these some any size sized pack package packaged packet bag box carton case bulk wholesale by per each piece pc sold " +
    "what when where who how which do does did you have has can could will would time much many order fresh freshly baked good best nice local guam american bakery product item type kind variety normal please bread bakeries").split(" "),
);
SMALL.delete("bread");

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

/* ---------- Matching ---------- */

function tokensOf(rest: string): string[] {
  const words = oneWord(fold(rest)).split(" ").map(single).filter((w) => w && !SMALL.has(w));
  return words.map((w, i) => {
    if (VOCABULARY.includes(w) || OTHER.has(w) || DESCRIBING.has(w)) return w;
    if (i === words.length - 1 && VOCABULARY.some((v) => v.startsWith(w))) return w;
    // A small slip of the keyboard, like "broiche".
    return searchItems([...OTHER, ...VOCABULARY].filter((v) => v.length > 3), w, (v) => v)[0] ?? w;
  });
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

/** Breads that share the name asked for but not everything else, like "jumbo hot dog buns". */
function nearest(tokens: string[]): Bread[] {
  const unknown = tokens.filter((w) => !VOCABULARY.includes(w) && !DESCRIBING.has(w));
  if (unknown.some((w) => OTHER.has(w))) return [];
  const weight = (w: string) => (w === "uncut" ? 2.5 : NAMES.has(w) ? 3 : KINDS.has(w) ? 1 : DESCRIBING.has(w) && w !== "wheat" ? 1 : 2);
  const scored = BREADS.map((b) => {
    const { all } = wordsOf.get(b)!;
    const shared = tokens.filter((w) => all.has(w) || (w.startsWith("whole") && all.has("wheat")));
    const byName = shared.some((w) => NAMES.has(w));
    const byKind = shared.some((w) => KINDS.has(w)) && unknown.length === 0;
    return { b, score: byName || byKind ? shared.reduce((n, w) => n + weight(w), 0) : 0 };
  });
  const best = Math.max(...scored.map((s) => s.score));
  const kinds = tokens.filter((w) => KINDS.has(w));
  // "Star bread" is near the star roll, but "X bread" alone is near nothing.
  if (best === 0 || (best <= kinds.length && !tokens.some((w) => DESCRIBING.has(w)))) return [];
  const found = scored.filter((s) => s.score === best).map((s) => s.b).slice(0, 6);
  return tokens.some((w) => w === "white" || w === "plain") ? preferring(found, (b) => !/wheat/i.test(b.name)) : found;
}
const preferring = (breads: Bread[], keep: (b: Bread) => boolean) => (breads.some(keep) ? breads.filter(keep) : breads);

/* ---------- Things that aren't one bread in the list ---------- */

/** Nothing the bakery publishes says any of these, so the search never guesses. */
const DIET =
  /\bhal+al\b|\bkosher\b|\bvegan\b|\bvegetarian\b|\bveggie\b|\bplant based\b|\bglut[ea]n\b|\bgf\b|\bc(?:o|e)eliac\b|\bnon dairy\b|\b(?:dairy|milk|lactose|egg|nut|peanut|tree nut|sesame|soy|wheat|sugar|salt|sodium|fat|yeast|preservative|additive|allergen|allergy|corn syrup|carb|gmo)s? ?free\b|\b(?:no|without|zero|low|less|reduced|non) (?:added )?(?:dairy|milk|lactose|eggs?|nuts?|peanuts?|sesame|soy|wheat|sugar|salt|sodium|fat|yeast|preservatives?|carbs?|gmo|allergens?|butter|lard|pork)\b|\beggless\b|\bsugarless\b|\bdiabetics?\b|\bketo\b|\bpaleo\b|\borganic\b|\blactose\b|\ballerg\w+\b|\bintoleran\w+\b|\bingredients?\b|\bcalories?\b|\bnutrition\w*\b|\bjewish\b|\bmuslim\b|\bcontains?\b|\bmade with\b|\bnuts?\b|\b(?:does|do|are|is) (?:the|your|this) .+ (?:have|use|got)\b|\b(?:is|are) there (?:any )?(?:\w+ ){1,2}in (?:the|your|this|these|it|them)\b|\bwhats? (?:is |are )?in (?:the|your|this|these|it)\b|\b(?:eggs?|milk|dairy|soy|sesame|lard|pork|shortening|sugar|alcohol) in (?:the|your|it|them)\b/;
const DIET_FIRST = /^(?:hal+al|kosher|vegan|vegetarian|plant based|gluten free|gf|dairy free|milk free|lactose free|egg free|nut free|peanut free|sesame free|soy free|sugar free|eggless|sugarless|organic|keto|paleo|low (?:carb|sugar|sodium|salt|fat)|no sugar|non gmo|non dairy)$/;

const BRANDS = /\bwonder ?bread\b|\bkings? hawaiian\b|\bfranz\b|\bloves bread\b|\bsara lee\b|\bnatures own\b|\bdaves killer\b|\bthomas\b|\bentenmanns?\b|\bpepperidge\b|\bgardenia\b|\bmartins\b|\bcinnabon\b|\bkrispy\b|\boroweat\b|\bball ?park\b|\bgoldilocks\b|\bred ribbon\b|\bcrown bakery\b|\bpanera\b|\bsubway\b/;

const wheats = named("Wheat Bread", "Wheat Bread, Regular", "Wheat Bread Pullman");
const pullmans = named("Pullman, Regular", "Pullman");
const texas = named("Texas Toast, Regular", "Texas Toast", "Texas Toast, Uncut Loaf");
const burgerBuns = named("Hamburger Buns", "Hamburger Buns with Seeds", "King Hamburger Buns", "Wheat Hamburger Buns", "Brioche Buns");
const smallBuns = named("Hamburger Buns", "Hamburger Buns with Seeds");
const longBuns = named("Hot Dog Buns", "Wheat Hot Dog Buns");

/** What a kitchen serves, and breads that might suit it. */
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
  [/\bkelaguen\b|\bbarbecue\b|\bbbq\b|\badobo\b|\bsteaks?\b|\bpasta\b|\bspaghetti\b|\blasagna\b|\bchili\b|\bstew\b|\bcurry\b|\bpulled pork\b|\btacos?\b|\bfiesta\b|\bbuffets?\b|\blunch(?:es)?\b|\bdinners\b/, []],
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
  [/\bnaans?\b|\brotis?\b|\blavash\b/, named("Pita Bread")],
  [/\bapple (?:pies?|danish\w*|tarts?|strudels?)\b/, named("Apple Turnover")],
  [/\b(?:cream )?cheese (?:danish\w*|rolls?|buns?|breads?|pastr\w+)\b/, named("Cream Cheese Roll", "Cream Cheese Roll, 4-pack")],
  [/\bsticky buns?\b|\bcinnamon (?:buns?|swirls?|danish\w*|breads?|toasts?)\b/, named("Cinnamon Rolls")],
  [/\bcinnamon raisin\b/, named("Wheat Raisin Loaf", "Raisin Roll", "Cinnamon Rolls")],
  [/\b(?:cherry|pecan|peach|coconut|key lime|lemon|cream|sweet potato|fruit|berry|blueberry|egg) pies?\b/, named("Pumpkin Pie", "Custard Pie")],
  [/\begg tarts?\b|\bcustard tarts?\b/, named("Custard Pie")],
];

/** Their About page names these too, though none of them is in the online list. */
const ALSO_BAKED: { word: RegExp; plain: RegExp; name: string; line: string }[] = [
  { word: /\bfrench (?:breads?|loa(?:f|ves)|rolls?|sticks?)\b|\bfrench$|\bbaguettes?\b/, plain: /^french(?: breads?)?$/, name: "French bread", line: "We bake French bread too, but it isn’t in our online list." },
  { word: /\bdanish(?:es)?\b/, plain: /^danish(?:es)?$/, name: "danishes", line: "We bake danishes too, but they aren’t in our online list." },
  { word: /\bcakes?\b/, plain: /^cakes?$/, name: "cakes", line: "We bake cakes too, but they aren’t in our online list." },
  { word: /^sandwich(?:es)?$/, plain: /^sandwich(?:es)?$/, name: "sandwiches", line: "We make sandwiches too, but they aren’t in our online list." },
];

const OPEN = /\bhours?\b|\bopen(?:ing)?\b|\bclosed?\b|\bholidays?\b/;
const PLACES = /\baddress\b|\blocations?\b|\blocated\b|\bstores?\b|\bdirections\b|\bwhere\b/;

/** Questions about the bakery, not about one bread. */
const TOPICS: [RegExp, string][] = [
  [/\bminimums?\b|\bsmallest order\b|\bmoq\b/, "What’s the smallest wholesale order you take?"],
  [/\bcater\w*\b/, "Do you supply bread for catering?"],
  [/\bjobs?\b|\bhiring\b|\bcareers?\b|\bemploy\w*\b|\bapply\b|\bvacanc\w+\b/, "Are you hiring? How do we apply?"],
  [/\bcredit\b|\binvoic\w+\b|\bpay(?:ment)?s?\b|\bterms\b|\bvisa\b|\bcash\b/, "How do wholesale customers pay?"],
  [/\baccounts?\b|\bsign ?up\b|\bregister\b|\blog ?in\b|\bpasswords?\b/, "How do we set up a wholesale account?"],
  [/\bsamples?\b|\btasting\b|\btry\b/, "Could we try a few of your breads before we order?"],
  [/\bpick ?up\b|\bcollect\b/, "Can we pick up a wholesale order, and where?"],
  [/\bcustom\b|\bspecial orders?\b|\bprivate label\b|\bcatalogs?\b|\bcatalogues?\b/, ""],
  [OPEN, "Are you open on holidays too?"],
  [PLACES, ""],
  [/\bphone\b|\bcontact\b|\bemail\b|\bmanager\b/, ""],
  [/\breturns?\b|\brefunds?\b|\bcomplain\w*\b|\bstale\b|\bmou?ldy?\b|\bshelf life\b|\bexpir\w+\b/, ""],
  [/\bbulk\b|\bwholesale\b|\borders?\b|\bordering\b|\bsuppl(?:y|ier|iers)\b|\bdistribut\w+\b/, "We’d like to start ordering. What’s the minimum, which days do you deliver, and how do we set up an account?"],
];

const BAKED =
  /\b(?:breads?|loaf|loaves|rolls?|buns?|pies?|muffins?|bagels?|do(?:ugh)?nuts?|croissants?|cookies?|brownies?|scones?|cakes?|\w*cakes?|pastr\w+|tarts?|biscuits?|crackers?|naans?|tortillas?|rotis?|pretzels?|waffles?|crepes?|empanadas?|pizzas?|ensa[iy]madas?|hopia|mamon|monay|pan de \w+|dough|toasts?|breadsticks?|titiyas|strudels?|churros?|eclairs?|baguettes?|ciabattas?|hoagies?|kaisers?|crumbs?|croutons?|shortbread|macarons?|focaccias?|pitas?|sourdough|brioches?|danish(?:es)?|challah|crumpets?|pullmans?|subs|rye|panko|turnovers?|custards?)\b/;

/* ---------- What's around the bread: a greeting, a price, a day, a place ---------- */

interface Asked {
  /** The thing itself, as they typed it. */
  what: string;
  price: boolean;
  deliver: boolean;
  bulk: boolean;
  minimum: boolean;
  amount?: string;
  when?: string;
  where?: string;
  who?: string;
}

/** A whole question goes in the message as it is. "We need is it halal" isn't a sentence. */
const question = (typed: string) => {
  const t = typed.trim().replace(/[\s?!.]+$/, "");
  return /^(?:what|when|where|who|how|is|are|do|does|can|could|which|will)(?:'s|’s)?\s+\S+\s+\S/i.test(t) ? `${t[0]!.toUpperCase()}${t.slice(1)}?` : undefined;
};

const DAY = "(?:mon|tues|wednes|thurs|fri|satur|sun)days?";
const WHEN = new RegExp(`[\\s,]+((?:(?:by|for|before|on|every|this|next|starting)\\s+)?(?:${DAY}|tomorrow|today|tonight|(?:the |this |next )?weekend|next week|this week|christmas|new year'?s?(?: eve| day)?|thanksgiving|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.? \\d{1,2}|\\d{1,2}\\/\\d{1,2})(?:\\s+(?:morning|afternoon|night))?|every (?:day|week|morning|month)|daily|weekly|asap)$`, "i");
const PLACE = /[\s,]+(?:(?:delivered|delivery|shipped|shipping)\s+)?(?:to|in|for)\s+(saipan|tinian|rota|palau|yigo|dededo|tamuning|tumon|harmon|mangilao|barrigada|hag[aå]t[nñ]a|agana(?: heights)?|agat|santa rita|sinajana|mongmong|toto|maite|chalan pago|ordot|yona|talofofo|inarajan|merizo|umatac|piti|asan|andersen(?: afb)?|naval base|the base|base)$/i;
const WHO = /[\s,]+(for (?:(?:my|our|the|a) (?:[a-z]+ )?(?:restaurant|cafe|café|hotel|store|shop|school|kitchen|food truck|canteen|church|office|team|staff|diner|deli|bar|resort)|(?:about )?\d+ (?:people|guests|pax|kids|students|persons)))$/i;

function listen(typed: string): Asked {
  const out: Asked = { what: "", price: false, deliver: false, bulk: false, minimum: false };
  let t = typed.replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
  const cut = (pattern: RegExp, then?: (found: string, all: string) => void) => {
    const m = pattern.exec(t);
    if (!m) return false;
    const left = `${t.slice(0, m.index)} ${t.slice(m.index + m[0].length)}`.replace(/\s+/g, " ").trim();
    then?.(m[1] ?? "", m[0]);
    t = left;
    return true;
  };
  for (let again = true, turns = 0; again && turns < 12; turns += 1) {
    again =
      cut(/[\s?!.,;:]+$/) ||
      cut(/^(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening)|excuse me)\b[\s,!.]*/i) ||
      cut(/^(?:please|pls|also|just)\s+/i) ||
      cut(/[\s,]+(?:please|pls|thanks|thank you|asap please)$/i) ||
      cut(/^(?:how much (?:is|are|for|does|do|would)?|what(?:'s| is| are|s)? (?:the |your )?(?:wholesale )?(?:price|cost)s?(?: (?:of|for|on))?|(?:wholesale )?(?:price|cost|rate)s? (?:of|for|on)|pricing (?:of|for|on))\s+/i, () => (out.price = true)) ||
      cut(/[\s,]+(?:cost|costs|price|prices|pricing|price list|each|per (?:loaf|pack|case|piece))$/i, (_, all) => (out.price ||= /cost|pric/i.test(all))) ||
      cut(/^(?:do|does|can|could|would|will) (?:you|u|ya|they)(?: guys)?(?: still| also| even)? (?:deliver|ship)\s*/i, () => (out.deliver = true)) ||
      cut(/^(?:do|does|did|can|could|would|will|may) (?:you|u|ya|i|we|they)(?: guys| all)?(?: still| also| even| please)? (?:have|sell|carry|stock|make|bake|do|offer|get|buy|order|provide|supply|bring|send|find)(?: got)?(?:\s+|$)/i) ||
      cut(/^(?:have|has) (?:you|u) got\s+/i) ||
      cut(/^(?:i|we)(?:'m| am|'re| are)? (?:need|want|would like|looking for|looking to buy|look for|serve|make|require|use)\s+/i) ||
      cut(/^(?:i|we)'d (?:like|love|want)\s+/i) ||
      cut(/^(?:to )?(?:need|want|looking for|look for|searching for|serving|we're serving|buying|buy|ordering|order|get|getting|find|where (?:can|do) (?:i|we) (?:buy|get|find)|where to (?:buy|get|find)|is there|are there|got|i|we)\s+(?=\S)/i) ||
      cut(/^(?:some|any|the|your|me|more|an?(?! (?:case|box|carton|dozen|pack|bag|tray|pound|lb|loaf|half)))\s+(?=\S)/i) ||
      cut(WHEN, (w) => (out.when = w)) ||
      cut(PLACE, (w) => {
        out.where = w;
        out.deliver = true;
      }) ||
      cut(WHO, (w) => (out.who = w)) ||
      cut(/[\s,]+(?:near me|on guam|in guam|guam|online|available|in stock|for sale|for wholesale|wholesale)$/i) ||
      cut(/^wholesale\s+(?=\S)/i) ||
      cut(/(?:^|\s)(?:minimum order|minimum|smallest order)(?: (?:of|for|on))?(?=\s+\S)/i, () => (out.minimum = true)) ||
      cut(/(?:^|\s)in bulk\b|^bulk\s+(?=\S)|\s+bulk$/i, () => (out.bulk = true)) ||
      (!/,|&| and /i.test(t) &&
        cut(/^((?:\d+|an?|one|two|three|four|five|six|ten|a few|half a)?\s*(?:cases?|boxes|box|cartons?|trays?|racks?|packs|bags|packages|loaves))\s+of\s+(?=\S)/i, (w) => (out.amount = w))) ||
      cut(/[\s,]+(?:by the (?:case|box|tray)|(\d+ (?:cases?|boxes|trays?|packs|bags|loaves)))$/i, (w) => (out.amount = w || "a case")) ||
      cut(/^(?:cases?|bags?|packages?|packs?|box)\s+of\s+(?=\D)/i, (_, all) => (out.amount = /^case/i.test(all) ? "a case" : out.amount)) ||
      cut(/(?:^|\s)(?:deliver(?:y|ed)?|shipping)(?: (?:of|for|to))?(?=\s+\S)/i, () => (out.deliver = true));
  }
  if (/^(?:case|box|tray)$/i.test(out.amount ?? "")) out.amount = `a ${out.amount!.toLowerCase()}`;
  out.what = t;
  return out;
}

/* ---------- The words they'll send ---------- */

const PROPER: [RegExp, string][] = [
  [/\bfr[ae]n?ch\b/gi, "French"], [/\bcaesar\b/gi, "Caesar"], [/\bblts?\b/gi, "BLTs"], [/\btexas\b/gi, "Texas"], [/\bjapanese\b/gi, "Japanese"], [/\bhawaiian\b/gi, "Hawaiian"], [/\benglish\b/gi, "English"],
  [/\bspanish\b/gi, "Spanish"], [/\bpullman/gi, "Pullman"], [/\bbenedict\b/gi, "Benedict"], [/\breuben/gi, "Reuben"], [/\bitalian\b/gi, "Italian"], [/\bsandwich$/i, "sandwiches"], [/^bread ?basket$/i, "a bread basket"], [/^sub$/i, "subs"], [/^benedict$/i, "eggs Benedict"],
];
const proper = (text: string) => PROPER.reduce((t, [from, to]) => t.replace(from, to), text);
/** "Do you bake baguettes", not "bake baguette". */
const COUNTED = /\b(?:baguette|bagel|croissant|do(?:ugh)?nut|muffin|roll|bun|cookie|scone|brownie|waffle|pretzel|tart|turnover|cupcake|biscuit|cracker|tortilla|empanada|pie|hoagie|kaiser|breadstick|eclair|macaron|crumpet)$/i;
const some = (what: string) => (COUNTED.test(what) ? `${what}s` : /\bdanish$/i.test(what) ? `${what}es` : what);
const many = (what: string) => /[^s]s$/i.test(what) || /\bpastries$/i.test(what);
const them = (what: string) => (many(what) ? "them" : "it");
const ORDER = "how do you pack it for wholesale, and which days can you deliver?";
/** A pie isn't a bread. */
const matches = (found: Bread[]) => {
  const thing = found.some((b) => b.group === "sweet" || b.group === "pies" || b.group === "crumbs") ? "item" : "bread";
  return found.length === 1 ? `1 ${thing} matches` : `${found.length} ${thing}s match`;
};

const askWith = (what: string, question: string): Ask => ({ title: `Ask about “${what}”`, about: [["You searched for", what]], question });
/** "Do you bake pullman no crust" isn't a sentence, and nobody bakes yesterday's bread. */
const UNBAKED = /\b(?:no|without|with|off|dozen|\d+|inch|oz|thin sliced)\b|"|^(?:day old|leftover|old|stale|expired|used|frozen)\b|\b(?:ends|scraps|pieces|sliced|slices|bags?|racks?|trays?|machine|knife|warmer)$/i;
const doYouBake = (what: string) =>
  UNBAKED.test(what) ? `We’re looking for “${what}”. Do you have it, or something close? If so, ${ORDER}` : `Do you bake ${proper(some(what))}? If you do, how ${many(some(what)) ? "are they" : "is it"} packed, and which days can you deliver?`;
const wouldThisSuit = (what: string) => `We’re looking for “${what}”. Would this suit? If so, ${ORDER}`;

const onDay = (when: string) => (new RegExp(`^${DAY}`, "i").test(when) ? `on ${when}` : when).replace(/\b(?:mon|tues|wednes|thurs|fri|satur|sun)days?\b|\b(?:christmas|thanksgiving)\b/gi, (d) => d[0]!.toUpperCase() + d.slice(1).toLowerCase());

/** The day, the place and the rest of what they told us, in sentences. */
function details(a: Asked): string {
  return [
    a.when && `We need it ${onDay(a.when)}.`,
    a.where && `It’s for delivery to ${/^(?:the |naval )?base$/i.test(a.where) ? a.where : a.where.replace(/\b[a-z]/g, (c) => c.toUpperCase())}.`,
    a.who && `It’s ${a.who}.`,
    a.bulk && "We’d like to buy in bulk.",
    a.minimum && "What’s the smallest order?",
  ]
    .filter(Boolean)
    .join(" ");
}

/** The usual question for one bread, plus anything else they said. Nothing extra, no change. */
function rowQuestion(a: Asked, number?: number): string | undefined {
  const more = details(a);
  if (!more && !a.amount && !a.price && !number) return undefined;
  const order = a.amount ? `We’d like ${a.amount} of this for our kitchen.` : number ? `We need ${number} of this for our kitchen.` : "We’d like to order this for our kitchen.";
  return [order, more, a.price ? `How much is it, ${ORDER}` : `H${ORDER.slice(1)}`].filter(Boolean).join(" ");
}

/* ---------- The search ---------- */

export function find(query: string, alone = false): Found {
  const asked = listen(query);
  const what = asked.what || query.trim().replace(/[?!.]+$/, "");
  const typed = fold(what).replace(/\bfr[ae]n?ch\b/g, "french");
  const more = details(asked);
  const price = asked.price ? " We don’t show prices here, so ask us." : "";
  const answer = (line: string, text: string, extra: Partial<Found> = {}): Found => ({
    breads: [],
    closest: [],
    heading: CLOSEST,
    line,
    ask: askWith(what, [text, asked.price && !/how much|prices/i.test(text) ? "How much would it be?" : "", /smallest/.test(text) ? "" : more].filter(Boolean).join(" ")),
    closestQuestion: [wouldThisSuit(what), more].filter(Boolean).join(" "),
    ...extra,
  });
  const missing = `We couldn’t match “${what}” in our list.`;

  // Diet and allergy words come before everything else, and are never matched to a bread.
  if (DIET.test(fold(query))) {
    const whole = question(query);
    const need = DIET_FIRST.test(typed) ? `${what} bread` : what;
    const lead = whole && !/^(?:do|does|can|could) (?:you|i|we)\b/i.test(whole) ? whole : /^(?:hal+al|kosher|vegan|vegetarian|\w+ free|eggless|sugarless|organic|keto|low \w+)\b/.test(typed) ? `We need ${need}.` : `We’re asking about “${need}”.`;
    return answer("We can’t tell from here. Ask us.", `${lead} Which of your breads would fit, and what’s in them?`);
  }

  // "Is the wheat bread 100% whole wheat?" is a question about a bread, not a search for one.
  const about = !alone && /^(?:is|are) (?:the|your) (.+)$/i.exec(query.trim().replace(/[\s?!.]+$/, ""));
  if (about && question(query) && !OPEN.test(typed)) {
    const { breads } = find(about[1]!.replace(/\d+ ?%/g, ""), true);
    return answer("We can’t tell from here. Ask us.", question(query)!, { closest: breads.slice(0, 6), heading: "You could ask about" });
  }

  const { size, rest } = takeSizes(what);
  const tokens = tokensOf(rest);
  const sized = size.oz !== undefined || size.inches !== undefined || size.count !== undefined || size.slices !== undefined || size.sold !== undefined || size.bare !== undefined;

  // Their page says "with seeds", not which seeds.
  if (tokens.includes("sesame")) {
    const buns = named("Hamburger Buns with Seeds");
    return answer("Our list says “with seeds”, but not which seeds. Ask us.", `We’re looking for ${typed === "sesame" ? "buns with sesame seeds" : proper(what)}. Are the seeds on your hamburger buns sesame?`, { closest: buns });
  }

  if (BRANDS.test(typed)) return answer(`We haven’t listed “${what}” here. Ask us.`, `Do you carry ${what.replace(/\b[a-z]/g, (c) => c.toUpperCase())}, or bake something like it?`, { closest: nearest(tokens.filter((w) => w !== "king" && w !== "wonder")) });

  const topic = TOPICS.find(([word]) => word.test(fold(query)));
  const nothing = !asked.what || (tokens.length === 0 && !sized && !BAKED.test(typed));
  if (nothing || /^(?:deliver(?:y|ies)?|shipping|prices?|pricing|price list|costs?|quotes?|menu)$/.test(typed)) {
    if (/pric|cost|quote/.test(typed) || (asked.price && nothing)) return answer("We don’t show prices here. Ask us.", "Could you send us your wholesale prices?");
    if (asked.deliver || /deliver|ship/.test(typed)) return answer("We deliver to most stores, restaurants and hotels. Ask us about yours.", "Do you deliver to our address, and on which days?", asked.when && !asked.where ? { ask: askWith(query.trim(), `Do you deliver to our address ${onDay(asked.when)}?`) } : asked.where ? { ask: askWith(query.trim(), `Do you deliver to ${asked.where.replace(/\b[a-z]/g, (c) => c.toUpperCase())}, and on which days?`) } : {});
  }

  // "Croutons for caesar salad" is croutons, with the salad as a detail.
  const use = /^(.+?) (?:for|with|to go with) (.+)$/i.exec(what);
  if (use && !alone && DISHES.some(([word]) => word.test(fold(use[2]!)))) {
    const item = find(use[1]!, true);
    const kindOnly = tokensOf(use[1]!).every((w) => KINDS.has(w));
    if (item.breads.length && !kindOnly) return { ...item, line: `${matches(item.breads)} “${use[1]}”.${price}`, rowQuestion: rowQuestion({ ...asked, who: `for ${proper(use[2]!)}` }) };
  }

  const dish = DISHES.find(([word]) => word.test(typed));
  const allBread = /^(?:all |your )?breads?$/.test(typed);
  const before = /\bcheese (?:rolls?|buns?|breads?)\b/.test(typed) && !/\bcream\b/.test(typed);

  const lunch = /^sandwich(?:es)?$/.test(typed);
  if (!dish && !before && !lunch && (tokens.length > 0 || sized)) {
    let breads = allBread ? [...BREADS.filter((b) => b.group === "loaves"), ...named("Pita Bread")] : tokens.length > 0 ? matching(tokens) : [...BREADS];
    // "Regular" is part of some names. For the rest it's only the ordinary one.
    if (!breads.length && tokens.includes("regular")) breads = matching(tokens.filter((w) => w !== "regular"));

    if (breads.length) {
      let fit = breads.filter((b) => fits(b, size, tokens.includes("raisin")));
      let number: number | undefined;
      const { bare } = size;
      if (bare) {
        const packs = fit.filter((b) => listedCount(b) === bare.n);
        const weights = fit.filter((b) => listedOz(b) === bare.n);
        const across = fit.filter((b) => listedInches(b) === bare.n);
        const alike = [4, 5, 6, 8, 9, 10, 12].includes(bare.n) && fit.some((b) => listedCount(b));
        if (packs.length) fit = packs;
        else if (weights.length && (!bare.first || !tokens.length) && !fit.some((b) => listedCount(b) && listedOz(b) === bare.n)) fit = weights;
        else if (across.length && !tokens.length) fit = across;
        else if (!tokens.length || alike || (!bare.first && bare.n <= 48 && fit.some(listedOz))) fit = [];
        // "100 pan de sal" is how many they need, not a pack.
        else number = bare.n;
      }
      const wheat = tokens.find((w) => w === "wholewheat" || w === "wholegrain");
      if (fit.length) {
        const also = wheat ? matching(tokens.map((w) => (w === wheat ? "wheat" : w))).filter((b) => !fit.includes(b) && b.group === "loaves" && (!/raisin/i.test(b.name) || tokens.includes("raisin"))) : [];
        return {
          breads: fit,
          closest: wheat === "wholegrain" ? [...named("Roman Meal"), ...also] : also,
          heading: CLOSEST,
          line: `${matches(fit)} “${what}”.${price}`,
          rowQuestion: rowQuestion(asked, number),
          closestQuestion: wouldThisSuit(what),
        };
      }
      if (tokens.length) {
        const count = size.count ?? (size.oz === undefined && size.inches === undefined ? bare?.n : undefined);
        return answer(count ? `We don’t list ${count} to a pack.` : size.oz !== undefined ? "We don’t list that weight." : "We don’t list that size.", count ? `${bare?.first ? `We need ${proper(what)}.` : `We’re looking for “${what}”.`} Which pack would you suggest, and which days can you deliver?` : `We’re looking for “${what}”. Do you make that size? If so, ${ORDER}`, {
          closest: size.oz === undefined ? breads : nearestWeight(breads, size.oz),
        });
      }
      // Only a size was typed, and it isn't one we list: offer the nearest size.
      const [listed, wanted] = size.oz !== undefined ? [listedOz, size.oz] : size.inches !== undefined ? [listedInches, size.inches] : [listedCount, size.count ?? bare?.n ?? 0];
      const off = (b: Bread) => Math.abs((listed(b) ?? Infinity) - wanted);
      const least = Math.min(...BREADS.map(off));
      return answer(size.oz !== undefined ? "We don’t list that weight." : size.inches !== undefined ? "We don’t list that size." : `We don’t list ${wanted} to a pack.`, `We’re looking for “${what}”. What do you make near that size, and which days can you deliver?`, { closest: BREADS.filter((b) => off(b) === least).slice(0, 6) });
    }
  }

  // Two things in one search: answer each.
  if (!alone && !dish) {
    const parts = what.split(/\s*[,;+&]\s*|\s+(?:and|or|plus)\s+/i).filter(Boolean);
    if (parts.length > 1) {
      // "Wheat and white bread" is two breads.
      const kind = /\b(?:breads?|buns?|rolls?|pies?|loaf|loaves)$/i.exec(parts.at(-1)!)?.[0];
      if (kind) parts.forEach((p, i) => (parts[i] = tokensOf(p).every((w) => DESCRIBING.has(w)) ? `${p} ${kind}` : p));
      const each = parts.map((p) => ({ p, found: find(p, true) }));
      const got = each.filter((e) => e.found.breads.length > 0);
      if (got.length) {
        const lost = each.filter((e) => !e.found.breads.length).map((e) => `“${e.p}”`);
        const breads = [...new Set(got.flatMap((e) => e.found.breads))];
        const list = proper(/,|;|\+/.test(what) ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : what);
        return answer(`${matches(breads)}${lost.length ? ` ${got.map((e) => `“${e.p}”`).join(" and ")}. We couldn’t match ${lost.join(" or ")}` : ` “${what}”`}.${price}`, `We’d like to order ${list}. ${lost.length ? "Do you have them all? " : ""}How do you pack them for wholesale, and which days can you deliver?`, {
          breads,
          closest: [...new Set(each.filter((e) => !e.found.breads.length).flatMap((e) => e.found.closest))].filter((b) => !breads.includes(b)),
          rowQuestion: rowQuestion(asked),
        });
      }
    }
  }

  if (dish) {
    const left = typed.replace(dish[0], " ");
    const forIt = /\b(?:breads?|buns?|rolls?|loaf|loaves|toast|crumbs)\b/.test(left);
    return answer(dish[1].length ? `These might suit “${what}”. Ask us to be sure.` : `Ask us which bread suits “${what}”.`, forIt ? `We need ${proper(what)}. Which of your breads would you suggest?` : `We’re serving ${proper(what)}. Which bread would you suggest?`, {
      closest: dish[1],
      heading: "You could ask about",
      closestQuestion: [`${forIt ? "We need" : "We’re serving"} ${proper(what)}. Would this suit? If so, ${ORDER}`, more].filter(Boolean).join(" "),
    });
  }

  const close = NEAREST.find(([word]) => word.test(oneWord(typed).includes("hotdog") ? "" : typed))?.[1] ?? [];
  const extra = ALSO_BAKED.find((e) => e.word.test(typed));
  if (extra) {
    const plainName = extra.plain.test(typed);
    return answer(extra.line, plainName ? `Do you sell ${extra.name} wholesale? If you do, how do you pack ${them(extra.name)}, and which days can you deliver?` : `Do you bake ${proper(some(what))}, and do you sell ${them(some(what))} wholesale? If you do, which days can you deliver?`, {
      closest: close.length ? close : extra.name === "sandwiches" ? pullmans : [],
      heading: extra.name === "sandwiches" ? "Bread for your own" : CLOSEST,
    });
  }

  if (topic && !close.length && !tokens.some((w) => NAMES.has(w) || KINDS.has(w))) return answer(OPEN.test(typed) ? "We’re open every day: Army Drive 6 am to 7 pm, Micronesia Mall 10 am to 8 pm." : PLACES.test(typed) ? "We’re at 2301 Army Drive, Tamuning, and in Micronesia Mall, Dededo." : "That isn’t in the bread list. Ask us.", topic[1] || question(query) || `We have a question about “${what}”. Who can help us?`);

  const closest = close.length ? close : nearest(tokens);
  if (closest.length || BAKED.test(typed)) return answer(missing, doYouBake(what), { closest });
  return answer(missing, `We’re looking for “${what}”. Do you have it, or something close?`);
}
