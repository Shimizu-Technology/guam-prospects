import { dietRequest, saysNo } from "../../kit/diet.ts";
import { splitOrder } from "../../kit/order.ts";
import { searchItems } from "../../kit/search.ts";
import type { Product } from "./hours";
import { withoutPlaces } from "./places.ts";
import { digits, has, list, SIZE, sizesIn, UNIT } from "./words.ts";

/**
 * Two jobs, kept apart. This file finds products: it may tidy what was typed, because nothing it tidies is ever
 * shown or sent. message.ts writes the message, and there what they typed is the question, exactly.
 *
 * What a product is (`is`), its brand and its maker can find it. Its flavors, sizes and the rest of its name
 * only narrow that down: "lemon tea" finds the lemon tea, "bleach" doesn't find a bleach alternative.
 */
export interface Found {
  /** What the buyer typed. Never changed. */
  text: string;
  items: Product[];
  /** The nearest things we list, when nothing is the thing itself. Never counted. */
  like: Product[];
  /** The words were misspelled and `items` is the nearest spelling. */
  respelled: boolean;
  /** Every part of what was typed led to `items`. When not, the page says "closest". */
  whole: boolean;
  /** The last word is the start of a word on `items`. */
  started: boolean;
  /** Asks about diet, allergy or religion, in words none of our products print. */
  untold: boolean;
  /** They ruled something out, so an hour of the day narrows this search and doesn't replace it. */
  refused: boolean;
  /** Parts of a list that found nothing, in the buyer's words. The page names them, so nothing is dropped quietly. */
  missing: string[];
  /** Asks about us, not about a product. */
  service?: Service;
}
export type Service = "delivery" | "address" | "hours" | "contact";
type Hits = Pick<Found, "items" | "like" | "respelled" | "started">;

const AMOUNT = /(?<!#\s*)\b(?:\d+|half(?:\s+an?)?|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|a dozen|a couple(?: of)?|a few)\s*(?:cases?|cs|cartons?|ctns?|boxes|box|bx|bottles?|btls?|cans?|bags?|jars?|tubs?|pallets?|dozens?|pcs|ea)\b(?:\s+of\b)?/gi;
const PER_CASE = /\b(?:cases?|packs?|boxe?s?)\s+of\s+\d+\b/gi;
/* ---------- words that say nothing about the thing ---------- */
const CHATTER =
  /\b(?:do (?:you|u|y'?all)(?: guys)? (?:have|sell|carry|stock|got)|have you got|looking for|i(?: would|'d)? (?:need|want|like)|we (?:need|want)|can i (?:get|buy|order)|where can i (?:get|buy)|is there|price (?:of|for|on)|cost of|how much (?:is|are|for)|in stock|on hand|please|wholesale|bulk|by the case|cases? of|(?:for|to) (?:my|our|a|the) (?:restaurant|hotel|store|shop|cafe|kitchen|bakery|office|party)|for (?:restaurants?|hotels?|stores?|baking))\b/gi;
const SMALL = new Set(["a", "an", "and", "of", "the", "for", "with", "some", "any", "your", "my", "n", "brand", "brands", "product", "products", "case", "cases", "guam", "saipan"]);
const HOLDS = /\b(?:bottles?|cans?|jars?|tubs?|cartons?|bags?|box(?:es)?|pouch(?:es)?|packs?|packets?) of\b/gi;
const HOLDER = new Set(["bottle", "can", "jar", "tub", "carton"]);

/* ---------- fish, poultry and US beef are listed without cuts or species ---------- */
const CUT = new Set(
  ("thigh wing breast drumstick leg quarter feet foot gizzard liver tender tenderloin fillet filet loin sirloin ribeye rib eye short brisket chuck shank flank skirt striploin " +
    "new york round ground patty steak roast stew strip cut whole half boneless skinless bone in skin on frozen fresh chilled raw cube cubed sliced diced minced lean us usa american usda choice prime grade").split(" "),
);
const KINDS_OF: [Set<string>, string][] = [
  [new Set(["chicken", "poultry"]), "poultry"],
  [new Set(["beef"]), "us-beef"],
  [new Set(["fish"]), "fish"],
];
const BY_CUT: [RegExp, string][] = [
  [/^(?:(?:boneless|skinless|frozen|fresh) )*(?:thigh|wing|gizzard|leg quarter|drumette)$/, "poultry"],
  [/^(?:(?:boneless|frozen|fresh|ground|new york|bone in) )*(?:ribeye|rib eye|brisket|sirloin|short rib|striploin|strip steak|steak|chuck|flank|skirt steak|t bone|prime rib|porterhouse|tomahawk|tri tip)$/, "us-beef"],
];
const SPECIES: [RegExp, string][] = [
  [/^(?:salmon|tuna|ahi|mahi|mahi mahi|snapper|red snapper|cod|tilapia|bangu|milkfish|marlin|wahoo|ono|trout|halibut|mackerel|catfish|sea ?bas|barramundi|pollock|swordfish|grouper|basa|swai)$/, "fish"],
  [/^(?:turkey|duck|cornish hen|whole turkey|ground turkey|turkey breast)$/, "poultry"],
];

/* ---------- what counts as the same sort of thing ---------- */
/** "Salted butter" is close to our butter. "Peanut butter" isn't. */
/** Whole aisles. They stand alone or beside a brand: "frozen", "Anchor dairy". "Baking powder" isn't for baking, it's a powder we don't list. */
const AISLE = new Set(["dairy", "baking", "drink", "beverage", "snack", "candy", "sweet", "frozen", "frozen food", "dessert", "meat", "seafood", "cleaning", "laundry", "condiment", "baby", "infant", "toiletries"]);
const NOTHING = /^(?!)/;
const SORT = new Map(Object.entries({
  butter: /popcorn|garlic|peanut|almond|apple|cookie|body|shea|cocoa|nut|seed/, milk: /coconut|breast|magnesia/, cheddar: NOTHING, cheese: /mac|macaroni|chip|cracker|steak|cake/, juice: /clam|pickle/,
  "ice cream": NOTHING, coffee: /table/, tea: /tree/, chip: /chocolate|wood|poker|paint|fish/, chocolate: /hot/, gum: /xanthan|guar/, pizza: NOTHING, water: /coconut|rose|toilet|micellar/,
  toothpaste: NOTHING, shampoo: /carpet|dog|pet/, soap: NOTHING, detergent: /dishwasher/, cleaner: /pipe|vacuum|air/, creamer: NOTHING, spaghetti: NOTHING, macaroni: /salad/, pasta: /salad/, lasagna: NOTHING,
  oat: NOTHING, cereal: NOTHING, ketchup: NOTHING, "body wash": NOTHING, "hand wash": NOTHING, mouthwash: NOTHING, macadamia: /oil/, shake: /milk/, "baby food": NOTHING, "infant formula": NOTHING, "baby formula": NOTHING,
  "bbq sauce": NOTHING, "barbecue sauce": NOTHING, "pasta sauce": NOTHING, "spaghetti sauce": NOTHING, "whipping cream": NOTHING, "corned beef": NOTHING, beef: /corned|roast deli/, chicken: /butter|fried/, fish: /gold|sword|aquarium|jelly|cray/,
}));
/** After the thing itself, these only say which one: "ketchup packets", "coffee decaf". */
const WHICH = new Set("pack package packet sachet single serve individual travel large small big mini jumbo bulk decaf organic plain original light diet low fat free sugar unsweetened sweetened salted unsalted regular size refill loaf block slice brick jug tray pail bucket wheel pouch drum stage filipino pinoy".split(" "));
/** A flavor by itself is close to the things flavored with it. */
const FLAVORS = new Set("strawberry vanilla mango apple orange peach lychee lemon lime raspberry watermelon coconut cherry tangerine grape taro matcha caramel mocha oolong pomegranate".split(" "));
const SCENTED = new Set(["Dishes and surfaces", "Laundry", "Hands and body"]);
const FLAVORED = new Set(["Juice", "Cold tea and water", "Milk", "Shakes", "Coffee and creamer", "Ice cream and frozen treats", "Chocolate and candy"]);

/** Real things we don't list, so never a slip of the finger or the start of another word. */
const OTHER = new Set<string>(
  ("almond fruit nacho anchovy cheesecake chickpea splenda bleach soda toilet dishwasher tissue paper towel napkin cup lid fork straw plate foil wrap glove bag trash onion garlic salt sugar honey oil olive ham bacon pork lamb egg rice bread bun tortilla flour yeast corn bean " +
    "pea peanut mustard mayo mayonnaise vinegar soy shoyu syrup jam jelly cracker popcorn pretzel tuna sardine spam shrimp crab lobster squid clam lettuce tomato potato carrot cabbage pepper ice bar cone fresh " +
    "spring party hot white dark royal pure original premium cookie cake donut bagel wine beer rum vodka soju sake coke pepsi sprite tofu ramen cocoa can pan candle conditioner lotion razor deodorant sanitizer " +
    "wipe diaper battery mop broom bucket sponge meatball pepperoni parmesan mozzarella bar jar tub pouch carton bottle box ginger cinnamon curry salsa pickle relish broth soup stew steamer grill knife spoon " +
    "chopstick tray cream-of-tartar gelatin sour yogurt margarine lard shortening water-filter cracker granola waffle pancake sausage hotdog nugget fries fry dumpling lumpia gyoza kimchi seaweed nori spice " +
    "straws cooler charcoal lighter glass gel air freshener").split(" "),
);
/** Another thing entirely, right after one of ours: "shampoo conditioner", "ketchup mustard". */
const BESIDE = new Set("conditioner lotion mustard mayo mayonnaise vinegar jam jelly bacon flour sugar syrup egg bread rice noodle soda".split(" "));
/** Words on a pack that say nothing about what's in it, or name something else when they stand alone. */
const NO_HELP = new Set(
  ("premium style mix minis mini miniature party variety everyday more flavor flavored powder drink single serve bar cup jar tub can carton bottle cone pouch size original light fresh pure natural new gold label king royal ultra complete " +
    "advance grow gain old fashioned fix total liquid multi purpose thick crust rising hand body dish wash soft sweet low full fat strength triple action us candy sauce water salt honey sea garlic onion oil hot white dark big red fruit fruity " +
    "ice tomato charcoal special house road professional french brown choice traditional double host city classic blossom spring mountain breeze vibe ginger small large ct piece g ml l oz kg protein cookie cream bleach alternative peroxide apple lucky charm crunch meat").split(" "),
);
/** Kitchen words in CHamoru and Tagalog, for the things on our list. Sources are in the fact map. */
const LOCAL = new Map(Object.entries({
  mannok: "chicken", manok: "chicken", guihan: "fish", isda: "fish", katne: "meat", karne: "meat", baka: "beef", guaka: "beef", gatas: "milk", leche: "milk", keso: "cheese", kesu: "cheese", sabon: "soap",
  mantikilya: "butter", mantekiya: "butter", tubig: "water", kape: "coffee", kafe: "coffee", tsaa: "tea", tsokolate: "chocolate", sorbetes: "ice cream",
}));
/** Tools for the last mop of the day. We list what goes in the bucket, not the mop. */
const CLEANUP = new Set(["mop", "mopping", "broom", "bucket", "mop bucket", "sponge", "scrub", "scrubber", "degreaser"]);
/** Describing words in our own list, not worth correcting anything to. */
const DULL = new Set("life good cold small stable spreadable cooking canned drinking bottled personal professional supply special hawaiian american stuffed covered dipped long shelf care mate advantage chewing washing cleaning baking spicy smoked aged school choice taster surface floor tool black".split(" "));
/** Everyday English words that look like a slip or the start of a word on our list. Found by running the 10,000 commonest through this file. */
const NOT_A_SLIP = new Set(
  ("alpha america anti batch better bunch butler car cart checked chelsea chinese choice cleanup cleared coastal confident continent cornell corner counted cover created " +
    "creation creator cricket crisi daisy denial derived desert diary double essential ferrari flood form framing get gold greek greene hairy heavily host house install " +
    "instance instantly italia italiano justice king limitation manga mean medal metal mongolia nutritional outline outside packard part past person possible powered " +
    "professional purpose purse raising roller royalty scene select selected shade shame shape share sheep sheer shopper shorter show showed similar snake speak spent stack " +
    "stake steal steam stuff stuffed sunrise total whatever winter wrapped wrapping").split(" "),
);
const own = (p: Product) => [p.brand, p.maker ?? "", ...p.is].join(" ");

const minus = (all: string[], some: string[]) => all.filter((w) => !some.includes(w));

/** "Jan 15", "12/31" and "the 5th" are days, never sizes or counts. */
const MONTH = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const DATE = new RegExp(
  String.raw`\b(?:by|on|before|after|until)?\s*(?:the\s+)?(?:\b(?:${MONTH})\.?\s+\d{1,2}(?:st|nd|rd|th)?\b|\b\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:${MONTH})\b|\b\d{1,2}(?:st|nd|rd|th)\b|\b(?:0?[1-9]|1[0-2])/(?:0?[1-9]|[12]\d|3[01])(?:/\d{2,4})?\b(?!\s*(?:${[...UNIT.keys()].join("|")})\b))`,
  "gi",
);

/** "Dulce de leche" is a flavor, not a milk. "Not salted" is what the butter calls unsalted. */
const inEnglish = (text: string) => text.replace(/\bnot salted\b/gi, "unsalted").replace(/dulce de leche|[\p{L}’']+/giu, (word) => LOCAL.get(word.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")) ?? word);

const printedWords = (p: Product) => list(printed(p).replace("T.Grand", "tgrand"));
const words = new WeakMap<readonly Product[], Set<string>>();
/** Every word a product can be found by. */
function vocabulary(products: readonly Product[]): Set<string> {
  const known = words.get(products);
  if (known) return known;
  const made = new Set(products.flatMap((p) => [...list(own(p)), ...(p.kinds ?? []).flatMap((kind) => list(kind)).filter((w) => w.length > 6)]).filter((w) => w.length > 3 && !/\d/.test(w) && (w === "cream" || !NO_HELP.has(w)) && !DULL.has(w)));
  words.set(products, made);
  return made;
}
/** The word on our list that this one is a slip of the finger from. Undefined for a word that is fine as it is. */
export function nearest(products: readonly Product[], word: string): string | undefined {
  const known = vocabulary(products);
  if (products.some((p) => printedWords(p).includes(word))) return undefined;
  if (word.length < 5 || /\d/.test(word) || known.has(word) || OTHER.has(word) || WHICH.has(word) || CUT.has(word) || SMALL.has(word) || NOT_A_SLIP.has(word) || CLEANUP.has(word)) return undefined;
  if (list(word.replace(ORDER, " ")).length === 0) return undefined;
  let best: string | undefined;
  const most = word.length >= 7 ? 3 : 2;
  let least = most;
  for (const target of known) {
    if (target[0] !== word[0] || Math.abs(target.length - word.length) >= most) continue;
    // Two as near as each other: the one that ends the same.
    const many = slips(word, target) - (word.at(-1) === target.at(-1) ? 0.5 : 0);
    if (Math.ceil(many) < most && many < least) [best, least] = [target, many];
  }
  return best;
}
/** Letters added, dropped, changed or swapped with a neighbor. */
function slips(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      let best = Math.min((last[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, (last[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, (before[j - 2] ?? 0) + 1);
      row.push(best);
    }
    before = last;
    last = row;
  }
  return last[b.length] ?? 0;
}

/** Longer than any one product, with everything printed on it. */
const MOST_WORDS = 30;

/** One phrase, one thing: "ribeye", "2 lb butter", "Anchor UHT skim". Kept, so the next letter of a long order only looks up its last line. */
const looked = new WeakMap<readonly Product[], Map<string, Hits>>();
function findOne(products: readonly Product[], query: string): Hits {
  const known = looked.get(products) ?? new Map<string, Hits>();
  looked.set(products, known);
  const before = known.get(query);
  if (before) return before;
  const hits = lookUp(products, query);
  if (known.size > 2000) known.clear();
  known.set(query, hits);
  return hits;
}
function lookUp(products: readonly Product[], query: string): Hits {
  const pick = (id: string) => products.filter((p) => p.id === id);
  const text = digits(inEnglish(query.replace(CLOCK, " ").replace(MONEY, " ").replace(DATE, " ")));
  const sizes = sizesIn(text);
  const perCase = text.match(PER_CASE) !== null;
  const bare = text.replace(PER_CASE, " ").replace(SIZE, " ").replace(AMOUNT, " ").replace(CHATTER, " ").replace(HOLDS, " ").replace(/\bt[\s.-]*grand\b/gi, "tgrand");
  let said = list(bare).filter((w) => !SMALL.has(w));
  const numbers = said.filter((w) => /^\d+$/.test(w));
  said = minus(said, numbers);
  const asSaid = said.join(" ");
  if (said.length > 1 && HOLDER.has(said.at(-1) ?? "") && !AISLE.has(said.at(-2) ?? "")) said = said.slice(0, -1);
  const phrase = said.join(" ");
  /** The size asked for is one this product is listed in. No size listed is no match: ask. */
  const fits = (p: Product) => {
    if (perCase) return false;
    const packs = sizesIn([p.pack ?? "", ...(p.kinds ?? [])].join(" "));
    const counts: string[] = digits(p.pack ?? "").match(/\d+(?:\.\d+)?/g) ?? [];
    return sizes.every((s) => packs.includes(s)) && numbers.every((n) => counts.includes(n));
  };
  const answer = (items: Product[], like: Product[] = []): Hits => ({ items, like, respelled: false, started: false });

  if (said.length === 0) {
    // Only a size: the packs listed in exactly that size.
    return answer(sizes.length > 0 ? products.filter(fits) : []);
  }

  // No product has this many words, so a sentence this long is only worth reading in parts.
  if (said.length > MOST_WORDS) return answer([]);

  /** Every word is somewhere on the product, and at least one phrase says it is this thing. */
  const about = (p: Product, words: string[]) => {
    // "Nestlé" also finds Nestlé Toll House.
    const family = products.filter((other) => other.brand && p.brand.startsWith(`${other.brand} `)).map((other) => other.brand);
    const names = [p.brand, ...family, p.maker ?? "", ...(p.maker === "Abbott Nutrition" ? ["Abbott"] : [])].filter(Boolean).flatMap((b) => {
      const name = list(b.replace("T.Grand", "tgrand"));
      return name.length > 1 ? [name, [name.join("")]] : [name];
    });
    const is = p.is.map(list);
    const label = new Set([...names.flat(), ...list([p.name, ...(p.kinds ?? [])].join(" "))]);
    const all = new Set([...label, ...is.flat()]);
    return [...names, ...is].some((name) => {
      if (!has(words, name)) return false;
      const rest = [...words];
      for (const w of name) rest.splice(rest.indexOf(w), 1);
      if (AISLE.has(name.join(" ")) && !rest.every((w) => names.flat().includes(w) || AISLE.has(w) || (FLAVORS.has(w) && label.has(w)))) return false;
      // The cream in "cookies and cream ice cream" has to be more than the ice cream's own.
      return rest.every((w) => (name.includes(w) ? label : all).has(w));
    });
  };
  /** "Chocolate milk" is a milk, not milk chocolate: a phrase that is a product's own name for itself comes first. */
  const search = (words: string[]) => {
    const exact = products.filter((p) => p.is.some((phrase_) => list(phrase_).join(" ") === words.join(" ")));
    const hits = words.length > 1 && exact.length > 0 ? exact : products.filter((p) => about(p, words));
    const inName = (p: Product) => (has(list(`${p.brand} ${p.name}`), words) ? 1 : 0);
    return [...hits].sort((a, b) => inName(b) - inName(a));
  };

  // A name exactly as we print it is that product, first, whatever else the words could mean.
  const named = products.filter((p) => [p.name, `${p.brand} ${p.name}`].some((name) => list(name).join(" ") === list(text).join(" ") || (!perCase && sizes.length + numbers.length === 0 && list(name).filter((w) => !SMALL.has(w)).join(" ") === asSaid)));
  if (named.length > 0) return answer([...new Set([...named, ...search(said).filter(fits)])]);

  if (said.every((w) => CLEANUP.has(w))) return answer([], products.filter((p) => p.group === "Dishes and surfaces"));

  const cut = BY_CUT.find(([pattern]) => pattern.test(phrase))?.[1] ?? KINDS_OF.find(([names]) => said.some((w) => names.has(w)) && said.length > 1 && said.every((w) => names.has(w) || CUT.has(w)))?.[1];
  if (cut) return phrase === "chicken" || phrase === "beef" ? answer(pick(cut)) : answer([], pick(cut));

  const hits = search(said);
  const items = hits.filter(fits);
  if (items.length > 0) return answer(items);
  // "Salted butter" isn't the butter that says unsalted.
  if (hits.length > 0) return answer([], hits);
  if (said.includes("salted")) {
    const like = search(minus(said, ["salted"])).filter((p) => !printedWords(p).includes("unsalted"));
    if (like.length > 0) return answer([], like);
  }

  // Printed on the pack, but not what the thing is: "nori", "macapuno", "unsalted".
  // A soap's scent only counts from its first word: "spring water" isn't laundry crystals.
  const says = (p: Product) => has(list(p.brand), said) || has(list(p.name), said) || (p.kinds ?? []).some((kind) => (SCENTED.has(p.group) ? `${list(kind).join(" ")} `.startsWith(`${phrase} `) : has(list(kind), said)));
  const saying = phrase !== "chocolate chip" && (said.length > 1 || !NO_HELP.has(phrase)) ? products.filter(says) : [];
  if (saying.length > 0 && !(said.length === 1 && FLAVORS.has(phrase))) return answer([], saying);

  if (said.length === 1 && FLAVORS.has(phrase)) {
    const like = products.filter((p) => FLAVORED.has(p.group) && list([p.name, ...(p.kinds ?? [])].join(" ")).includes(phrase));
    return answer([], like);
  }

  // Still typing ("ketch"), or a slip of the finger ("spagetti"). Real words for other things are neither.
  if ((phrase.length > 2 && !said.some((w) => OTHER.has(w))) || said.some((w) => w === "hot" || w === "white" || w === "royal")) {
    const asked = said.join(" ");
    // Whole words that only happen to sit on one product ("baking", "powder") were already turned down above.
    const whole = (p: Product) => said.every((w) => list(own(p)).includes(w)) && !has(list(p.brand), said);
    const near = searchItems(products, asked, own).filter((p) => !whole(p));
    const joined = (p: Product) => [p.brand, ...p.is].some((phrase_) => list(phrase_).join("") === said.join(""));
    const starts = (p: Product) => joined(p) || (!said.some((w) => NOT_A_SLIP.has(w)) && said.every((w) => list(own(p)).some((o) => o.startsWith(w))));
    const started = near.filter(starts);
    const fit = started.filter(fits);
    if (fit.length > 0) return { ...answer(fit), started: !fit.some(joined) };
    if (started.length > 0) return answer([], started);
  }

  const species = SPECIES.find(([pattern]) => pattern.test(phrase) || pattern.test(said.filter((w) => !CUT.has(w)).join(" ")));
  if (species) return answer([], pick(species[1]));
  // "Cool Ranch Doritos": the brand is here, that one isn't.
  const branded = products.filter((p) => p.brand && has(said, list(p.brand)));
  if (branded.length > 0 && branded.length <= 5) return answer([], branded);
  // A slip of the finger, one word at a time: "anchor buttr unsalted".
  const spelled = said.map((w) => nearest(products, w) ?? w);
  if (spelled.join(" ") !== phrase) {
    const { items: right, like } = findOne(products, [...spelled, ...sizes, ...numbers].join(" "));
    if (right.length + like.length > 0) return { ...answer(right, like), respelled: true };
  }
  const core = said.filter((w) => !/percent$/.test(w));
  while (core.length > 1 && WHICH.has(core.at(-1) ?? "")) core.pop();
  if (core.length > 1 && BESIDE.has(core.at(-1) ?? "") && !SORT.has(core.join(" "))) core.pop();
  if (core.length > 0 && core.length < said.length) {
    const front = search(core);
    if (front.length > 0) return answer([], front);
  }
  for (const start of core.keys()) {
    const sort = core.slice(start).join(" ");
    const not = SORT.get(sort) ?? (core.length - start > 1 && products.some((p) => p.is.some((name) => list(name).join(" ") === sort)) ? NOTHING : undefined);
    if (!not) continue;
    const like = not.test(core.slice(0, start).join(" ")) ? [] : search(core.slice(start));
    return answer([], like);
  }
  return answer([]);
}

/* ---------- a whole sentence, or several things at once ---------- */
/** When it's needed and what it may cost. Neither says what it is. */
const CLOCK = /\b(?:(?:by|at|before|after|until|around)\s+)?(?:\d{1,2}(?::\d{2})?\s*(?:am|pm|a\.m\.?|p\.m\.?|o'?clock)|\d{1,2}:\d{2}|noon|midnight)(?![\p{L}\d])/giu;
const MONEY = /(?:\b(?:under|below|less than|around|about|at|for|over|up to|max(?:imum)?|budget(?: of)?)\s+)?(?:(?:[$@]|usd)\s*\d+(?:[.,]\d+)*|(?<!\d)\d+(?:\.\d+)?\s*(?:dollars?|bucks|usd))(?:\s*(?:\/|an?|per|each)\s*(?:case|cs|lb|pound|bag|box|bottle|can|each|unit)?\b)?/gi;

/** Joined names that a split at "and" would break. */
const JOINED = /\b(mac|macaroni|meat|ox|kisses|grow|fish|salt|oil|sweet|half|surf|peanut butter|ham|cookies?|hot|pork|rice|bread) (?:and|&|n) (cheese|sauce|palm|hugs|gain|thick|cheddar|chips?|vinegar|pepper|sour|half|turf|jelly|eggs?|cream|creme|spicy|beans?|butter)\b/gi;
/** Between two parts of a sentence. */
const BETWEEN = /[,;:.?!+()\n]+(?=\s|$)|(?<!\d\s*)\/(?!\s*\d)|&|\b(?:for|without|with|no|not|by|every|each|per|before|after|from|to|in|on|at|or|and|plus|para(?: sa)?|that|which|if|but|until|instead|than|because|about|via|as|contains?|containing|come|comes|does|do|can (?:you|i|we|they)|will|is|are)\b/gi;
/** Said about an order, not about a product. Only skipped while looking. */
const ORDER =
  /\b(?:how (?:much|many|soon|long|often)|price[sd]?|pricing|cost|costs|quote|cheap(?:er|est)?|order|orders|ordering|buy|sells?|sold|have|has|got|get|use|returns?|returned|need|needed|people|persons?|guests?|pax|kids|week|weeks|weekly|weekends?|day|days|daily|month|months|monthly|today|tomorrow|tonight|starting|starts?|beginning|asap|soon|now|next|this|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|january|february|march|april|june|july|august|september|october|november|december|christmas|thanksgiving|wedding|party|event|catering|restaurants?|hotels?|stores?|schools?|guam|saipan|tinian|rota|cnmi|marianas|available|availability|lasts?|keeps?|expired?|deliver(?:y|ed|ies)?|ship(?:ped|ping)?|pick ?up|samples?|discount|what|when|you|your|we|our|i|my|me|it|they|the|a|an|of|please|thanks?|hi|hello)\b/gi;

/** After one of these it isn't food or soap any more: "ice cream scoop". */
const HARDWARE = new Set("scoop dispenser machine maker glass cup lid holder dish spoon bowl box warmer cutter rack stand mold cake cracker popcorn salad powder".split(" "));

/** "Detergent, not crystals": what follows isn't wanted, so it isn't looked for. */
const REFUSED = /\b(?:without|no|not|minus|except|omit|avoid|skip|exclude|leave out|nothing (?:with|from|by))\s+(?:any\s+|the\s+)?[\p{L}'’-]+(?:\s+[\p{L}'’-]+)?/giu;
/** Says something about who or what it's for that no row answers, so nothing here is more than close. */
const UNANSWERED = /\b(?:kids?|child(?:ren)?|people|persons?|guests?|pax|expir\w*|lasts?|keeps?)\b/i;

/**
 * Sugar, salt, fat and the like are facts a pack prints, so they only match a product that prints them. Foods to
 * leave out, allergies, diets and religious rules are read by the kit (src/kit/diet.ts), never here.
 */
const FACT = "sugar|salt|sodium|fat|caffeine|carbs?|cholesterol|fragrance|scent|dye|preservatives?";
const PRINTED = new RegExp(
  String.raw`\b(?:organic|keto|paleo|diabetics?|diabetes|hypoallergenic|non gmo|sugarless|(?:${FACT}) free|(?:low|lower|reduced|less|no|zero|without) (?:added )?(?:${FACT}))\b`,
  "gi",
);
/** Our own foods, for the kit's reader: "no pepperoni", "ube free". */
const NOT_FOODS = new Set("drink beverage snack dessert frozen baking dairy sweet baby infant formula condiment puff crystal cleaning cleaner janitorial soap handsoap handwash shampoo toothpaste mouthwash detergent laundry bodywash".split(" "));
const EXTRA_FOODS = "macapuno langka jackfruit raisin fruit salt sugar parmesan mozzarella cheddar pepperoni ube taro matcha caramel vanilla strawberry mango honey sugarcane rice bread tomato pepper mushroom bean pearl".split(" ");
const foodsOf = new WeakMap<readonly Product[], { foods: Set<string>; names: string[] }>();
function printedFoods(products: readonly Product[]) {
  const known = foodsOf.get(products);
  if (known) return known;
  const foods = new Set([...EXTRA_FOODS, ...products.flatMap((p) => p.is.map((name) => list(name))).flatMap((name) => (name.length === 1 && !NOT_FOODS.has(name[0] ?? "") ? name : []))]);
  const names = products.flatMap((p) => [p.brand, p.name, ...(p.kinds ?? [])]).filter(Boolean);
  const made = { foods, names };
  foodsOf.set(products, made);
  return made;
}

/** "Milk eggs butter": three things or more with nothing between them. Two could be one thing ("rice milk"). */
function thingsInARow(products: readonly Product[], text: string): string[] {
  const words = list(text);
  const names = new Set(products.flatMap((p) => p.is.map((name) => list(name).join(" "))));
  const things: string[] = [];
  for (let at = 0; at < words.length; ) {
    const long = [3, 2, 1].find((n) => names.has(words.slice(at, at + n).join(" ")) && at + n <= words.length);
    const thing = words.slice(at, at + (long ?? 1)).join(" ");
    if (!long && !OTHER.has(thing)) return [];
    // "Peanut butter" is one thing we don't list, not butter.
    if (SORT.get(thing)?.test(words[at - 1] ?? " ")) things.pop();
    else things.push(thing);
    at += long ?? 1;
  }
  return things.length >= 3 ? things : [];
}

const SERVICE: [RegExp, Service][] = [
  [/\b(?:deliver(?:y|ies|ing|ed)?|ship(?:ping|s|ped)?)\b/i, "delivery"],
  [/\b(?:address|locat(?:ed|ions?)|directions?|where (?:are|is|s) (?:you|your|mbi|the (?:office|warehouse|store)))\b/i, "address"],
  [/\b(?:hours|what time|opening|closing|(?:are|is|you|they) (?:\w+ )?(?:open|closed)|open (?:on|today|now|late|sundays?|saturdays?|weekends?|holidays?))\b/i, "hours"],
  [/\b(?:accounts?|credit|payment|invoices?|minimum|minimums|will call|pick ?up|jobs?|hiring|careers?|phone|telephone|fax|email|contact|sales ?(?:rep|person|man)|returns?|refunds?|my order|price list|catalog(?:ue)?|samples?)\b/i, "contact"],
];

/** What a buyer reads on a product's row. */
export const printed = (p: Product) => [p.brand, p.name, ...(p.kinds ?? []), p.pack ?? ""].join(" ");

/** "Chips, not Doritos", "chocolate except Hershey's": what they ruled out is never the answer. */
const RULED_OUT = /\b(?:(?:any|every)thing\s+)?\b(?:not|no|except(?: for)?|without|but not|but no|(?:other|apart|aside|rather) (?:than|from)|(?:any|every)(?:thing| brand| kind| one)? but|all but|besides|instead of|minus|never|nix|ditch|hates?|dislikes?|omit|omitting|avoid|avoiding|skip|exclude|excluding|leave out|leaving out|nothing (?:with|from|by|containing))\s+(?:any |the |from |by )?([\p{L}\p{N}&' ]+)/giu;
/** A "no" about the order or how a thing comes, not about anything on the list. */
const ORDER_NO = /\b(?:no|not|without)\s+(?:any\s+)?(?:sub(?:s|stitut\w*)|replacements?|back ?orders?|lids?|straws?|exceptions?|preference|packets?|sachets?|shells?|skin|bones?)\b/gi;

/** Turned down in words the kit's last check doesn't have yet. Only ever used to list nothing. */
const TURNED_DOWN = /\b(?:(?:stay|staying|keep|keeping) away from|steer(?:ing)? clear of|pass(?:ing)? on|(?:scratch|cut|drop|lose|cancel|forget|scrap|bin|ban|remove) (?:the|all|any|every)|forget|nobody (?:likes|wants|buys|eats)|no one (?:likes|wants|buys|eats)|enough .{2,40} already|off the (?:table|menu|list)|(?:didnt|doesnt|dont|wont) sell|had enough|over it|(?:tired|sick|bored) (?:of|with)|too (?:expensive|pricey|salty|sweet|strong|big|small)|zero (?!sugar|fat|calories?|sodium|carbs?)|(?:swap|swapping|replace|replacing|replacement for)|(?:already|still) (?:have|got|stock)|(?:have|got) (?:plenty|enough|lots|too much))\b/i;

/** The kit's last check takes "no Sunkist" or "no fries" for "no Sunday" or "no Friday", so words that only start like a day are kept apart from it. */
const refuses = (words: string, names: Iterable<string> = []) =>
  TURNED_DOWN.test(words) || saysNo(words.replace(/\b(no|not) (?=(?:mon|tue|wed|thu|fri|sat|sun))(?!(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:days?)?\b)/gi, "$1 to "), names);

/** What they ruled out, and whether they said a "no" we can't place. Then nothing is listed: showing the thing they don't want is the worst answer. */
function ruledOut(products: readonly Product[], plain: string): { out: Set<Product>; unread: boolean; rest: string } {
  const out = new Set<Product>();
  const said = plain.replace(/\bnot salted\b/gi, "unsalted").replace(/\b(?:keep|leave|take)\s+(.{2,40}?)\s+(?:out|off)\b/giu, "no $1").replace(/\bhold (?:off on )?(?=the |any |all )/gi, "no ");
  // "Doritos-free": the name comes before, so each run of words that could be it.
  const before = [...said.matchAll(/([\p{L}\p{N}&' ]+?)\s+free\b/giu)].flatMap(([whole, name = ""]) => [1, 2, 3, 4].map((n) => ({ whole, after: list(name).slice(-n).join(" ") })));
  // "Not Doritos or Cheetos" rules out both.
  const refused = [...said.matchAll(RULED_OUT)].flatMap(([whole, name = ""]) => name.split(/\s(?:or|nor|and)\s/i).map((after) => ({ whole, after })));
  let rest = said;
  const read = new Set<string>();
  const missed = new Set<string>();
  for (const { whole, after } of [...before, ...refused]) {
    const next = list(inEnglish(after));
    const had = out.size;
    for (const p of products) {
      const names = [p.brand, p.maker ?? "", p.name, ...(p.kinds?.length === 1 ? p.kinds : []), ...p.is.filter((name) => !AISLE.has(name))].filter(Boolean).map((name) => list(name));
      if (names.some((name) => name.length > 0 && name.every((w, i) => w === next[i]))) out.add(p);
      if (next[0] === "unsalted" && printedWords(p).includes("unsalted")) out.add(p);
    }
    if (out.size === had && refuses(whole)) {
      // "No dorritos": the closest thing on the list, or the first words that name one.
      const named = [3, 2, 1].filter((n) => n <= next.length).map((n) => findOne(products, next.slice(0, n).join(" ")).items);
      for (const p of named.find((items) => items.length > 0) ?? []) out.add(p);
    }
    const found = out.size > had || (next.length > 0 && [...out].some((p) => has(list(printed(p)), next.slice(0, 1))));
    (found ? read : missed).add(whole);
  }
  // Each "no" we placed is dealt with. Any left over is one we can't read.
  const placed = [...read].filter((whole) => !refused.some((one) => one.whole === whole) || !missed.has(whole));
  for (const whole of placed) rest = rest.replace(whole, ", ");
  return { out, unread: refuses(rest.replace(ORDER_NO, " ").replace(/\b(?:any|every) (?:brand|kind|one) but\b/gi, "without"), printedFoods(products).names), rest: rest === plain ? "" : rest };
}

/**
 * "Does the chocolate have peanuts" asks what's in ours. The kit reads "contain" that way, but not yet "have" or
 * "has", which can also mean stock ("do you have peanuts"). So when a thing on our list comes before the verb, it's
 * handed to the kit as "contain". Only for reading: nothing here is shown or sent.
 */
function aboutContents(products: readonly Product[], text: string): string {
  const [, before = "", after = ""] = text.match(/^(.*?)\b(?:has|have|got|made with|made of|comes? with|include[sd]?)\b(.*)$/is) ?? [];
  const subject = before.replace(/\b(?:do|does|did|which|what|if|of|your|our|the|these|those|this|that|any|all)\b/gi, " ").trim();
  if (after && subject && !/\b(?:you|u|we|i|they|mbi)\s*$/i.test(before.trim())) {
    const { items, like } = findOne(products, subject);
    if (items.length + like.length > 0) return `${before} contain ${after}`;
  }
  // "Peanuts in the Kit Kat?"
  const inside = text.match(/^(?:is |are |any )*([\p{L}' ]+?) in(?:side)? (?:the |your |these |those )(.+)$/iu);
  if (inside && findOne(products, inside[2] ?? "").items.length > 0) return `${inside[2]} contain ${inside[1]}`;
  return text;
}

/* ---------- a whole order, pasted ---------- */
/** Only an amount or a word about the order: nothing here to find. */
const onlyOrder = (part: string) =>
  list(part).every((w) => CUT.has(w) || HOLDER.has(w)) ||
  !/\p{L}{2}|[\p{Extended_Pictographic}\p{Script=Han}]/u.test(part.replace(CLOCK, " ").replace(MONEY, " ").replace(DATE, " ").replace(SIZE, " ").replace(AMOUNT, " ").replace(CHATTER, " ").replace(BETWEEN, " ").replace(ORDER, " ").replace(/\b(?:also|then|some|send|us|each|total|small|large|good (?:morning|afternoon|evening|day)|dear|sir|maam|team|run|own|manage|call|phone|email|text|reply|back)\b/gi, " "));

/** The things in an order, each in the buyer's own words. "By Friday" and "thanks" aren't things. */
export function orderParts(products: readonly Product[], text: string): string[] {
  // "Butter sheets, for our croissants" is one thing and what it's for.
  const joined = text.replace(/[,;]\s*(?=(?:for|by|to|from|with|without|in|on|per|every|each)\s|(?:frozen|fresh|chilled)\s*(?:$|[,;\n]|for\b))/gi, " ");
  // "Butter 5 lb cheese 10 lb": the kit cuts these when the weight comes first, not when it comes last.
  const cut = /^\d/.test(text) ? joined : joined.replace(/(?<=\p{L}\s+\d{1,5}\s?(?:lbs?|kgs?|kilos?))\s+(?=\p{L}{3,}(?:\s+\p{L}+)*\s+\d{1,5}\s?(?:lbs?|kgs?|kilos?)\b)/giu, ", ");
  return splitOrder(cut, printedFoods(products))
    .flatMap((part) => part.replace(JOINED, "$1_$2").split(/\sor\s/i))
    .map((part) => part.replace(/_/g, " and ").replace(/^\s*(?:[-–•*·]|\d{1,2}[.)])\s+/, "").trim())
    .filter((part) => part && !onlyOrder(part));
}
/** "2 cases of romaine" is named "romaine". */
const nameOf = (part: string) => part.replace(new RegExp(`^(?:(?:and|also|or|plus|then)\\s+)?(?:${AMOUNT.source}|\\d+\\s+)?\\s*`, "i"), "").replace(/[,\s]*\b(?:please|pls|thanks|thank you)\b[.!\s]*$/i, "").replace(/[.!?;,]+$/, "").trim() || part;

export function find(products: readonly Product[], query: string): Found {
  const text = query.trim();
  // None of our products prints a claim such as halal, vegan or nut free, so there is nothing to list. A guess could hurt someone.
  const { foods, names } = printedFoods(products);
  const reads = (words_: string) => dietRequest(words_, { names, isFood: (word) => foods.has(word) }) !== null;
  return look(products, text, reads(text) || reads(aboutContents(products, text)));
}

function look(products: readonly Product[], text: string, diet = false): Found {
  const plain = text.replace(/[-‐–]/g, " ").replace(/['’]/g, "");
  const service = SERVICE.find(([pattern]) => pattern.test(plain))?.[1];
  // "Chicken wings and drumsticks" are two cuts. "Drumstick" alone is the ice cream.
  const { out, unread, rest } = ruledOut(products, plain);
  if (diet || unread) return { items: [], like: [], text, whole: false, untold: true, respelled: false, started: false, refused: true, missing: [], ...(service && { service }) };
  // What they don't want is dealt with, so it isn't looked for.
  const here = withoutPlaces(rest || text);
  const asked = /\b(?:chicken|poultry|turkey|wings?|thighs?|manok|mannok)\b/i.test(text) ? here.replace(/\bdrum ?sticks?\b/gi, "chicken legs") : here;
  const result = (hits: Hits, whole: boolean): Found => {
    const kept = { items: hits.items.filter((p) => !out.has(p)), like: hits.like.filter((p) => !out.has(p)) };
    return { ...hits, ...kept, text, whole: whole && kept.items.length > 0 && !hits.respelled && out.size === 0 && !text.match(MONEY) && !text.match(REFUSED) && !UNANSWERED.test(text), untold: false, refused: out.size > 0, missing: [], ...(service && { service }) };
  };

  const nothing: Hits = { items: [], like: [], respelled: false, started: false };

  const all = findOne(products, asked);
  const facts = plain.match(PRINTED);
  if (facts) {
    // "Low fat milk" is printed on two of ours. "Sugar free" is on none.
    const says = (p: Product) => facts.every((fact) => has(list(printed(p)), list(fact)));
    const told = { ...all, items: all.items.filter(says), like: all.like.filter(says) };
    if (told.items.length === 0 && facts[0] === plain) told.like = products.filter(says);
    if (told.items.length + told.like.length > 0) return result(told, true);
    return { ...result(nothing, false), untold: true };
  }
  if (all.items.length > 0 && !all.respelled) {
    // "Milk and chocolate milk" is two things, though one product prints all those words.
    const several = asked.replace(JOINED, "$1_$2").split(/\s(?:and|or|&|\+)\s|[,/]\s*/i).map((part) => findOne(products, part.replace(/_/g, " and ")));
    const exact = products.some((p) => list(`${p.brand} ${p.name}`).join(" ").includes(list(text).join(" ")));
    if (exact || several.length < 2 || several.some((hits) => hits.items.length === 0 || hits.respelled || hits.started)) return result(all, true);
    return result({ ...nothing, items: [...new Set(several.flatMap((hits) => hits.items))] }, false);
  }

  // A kind exactly as we print it, by itself: "Truffle", "Ham & Cheddar". Close, since it doesn't say of what.
  const itself = list(text).join(" ");
  const kinds = OTHER.has(itself) || FLAVORS.has(itself) ? [] : products.filter((p) => p.kinds?.some((k) => list(k).join(" ") === itself));
  if (kinds.length > 0) return result({ ...nothing, like: [...new Set([...kinds, ...all.like])] }, false);

  // Several things: each is looked up by itself, so one part's words never decide another's.
  const order = [...new Set(orderParts(products, asked))];
  if (order.length > 1) {
    const each = order.map((part) => ({ part, got: look(products, part) }));
    const sure = each.filter(({ got }) => !got.respelled && !got.started).flatMap(({ got }) => got.items);
    const items = [...new Set(sure)];
    const like = [...new Set(each.flatMap(({ got }) => [...got.items, ...got.like]))].filter((p) => !items.includes(p));
    if (items.length + like.length > 0) {
      const made = result({ ...nothing, items, like }, each.every(({ got }) => got.whole));
      return { ...made, missing: each.filter(({ got }) => got.items.length + got.like.length === 0).map(({ part }) => nameOf(part)) };
    }
  }

  // Look at each part by itself. A part that is only about the order ("300 people", "by Friday") has nothing to find.
  const row = thingsInARow(products, asked);
  // "Cream for pasta sauce" is after the cream. The sauce is what it's for.
  const [, wanted = ""] = asked.match(/^(.+?)\sfor\s(?:(?!\sand\s|\sor\s)[^,;&+])+$/i) ?? [];
  const forSomething = wanted !== "" && (({ items, like, respelled }) => items.length + like.length > 0 && !respelled)(findOne(products, wanted));
  const parts = (row.length > 0 ? row.join(", ") : forSomething ? wanted : asked)
    .replace(CLOCK, ", ")
    .replace(MONEY, ", ")
    .replace(DATE, ", ")
    .replace(REFUSED, ", ")
    .replace(AMOUNT, ", $&")
    .replace(JOINED, "$1_$2")
    .split(BETWEEN)
    .map((part) => part.replace(/_/g, " and ").replace(ORDER, " ").trim())
    .filter((part) => /\p{L}{2}/u.test(part));
  const same = parts.length === 1 && parts[0] === asked;
  // "Frozen" or "fresh" by itself says how, not what.
  const things = parts.filter((part) => !list(part).every((w) => w === "baking" || CUT.has(w)));
  const each = same ? [] : (things.length > 0 ? things : parts).map((part) => findOne(products, part));
  const merge = (key: "items" | "like", from: Hits[]) => [...new Set(from.flatMap((hits) => hits[key]))];
  const sure = each.filter((hits) => hits.items.length > 0 && !hits.respelled && !hits.started);
  if (sure.length > 0) {
    // "Ground beef and ketchup": the ketchup is listed, the beef is only close.
    const items = merge("items", sure);
    return result({ items, like: merge("like", each).filter((p) => !items.includes(p)), respelled: false, started: false }, parts.length === 1 && !forSomething);
  }
  // A question about us shows a product only when it names one.
  if (service) return result(nothing, false);
  if (all.items.length + all.like.length > 0) return result(all, false);
  const spelled = each.filter((hits) => hits.items.length > 0);
  if (spelled.length > 0) return result({ items: merge("items", spelled), like: [], respelled: true, started: false }, false);
  const like = merge("like", each);
  // "Baby food pouches banana": what's in front of a word we can't place, if that's two words or more that name a thing.
  for (let words = list(text).slice(0, MOST_WORDS).slice(0, -1); like.length === 0 && words.length > 1; words = words.slice(0, -1)) {
    if (HARDWARE.has(list(text)[words.length] ?? "")) break;
    const front = findOne(products, words.join(" "));
    if (!front.respelled && !front.started) like.push(...front.items);
  }
  return result({ items: [], like, respelled: false, started: false }, false);
}
