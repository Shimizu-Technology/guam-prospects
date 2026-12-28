import { dietRequest, FOODS, saysNo, signature, withoutHarmless } from "../../kit/diet.ts";
import { splitOrder, withoutHeading } from "../../kit/order.ts";
import { partsToShow, unsureWords } from "../../kit/plain.ts";
import { searchItems } from "../../kit/search.ts";
import { bothOf, cantEat, eightySix, eithers, JUST_ONE, mayBeInside, NEVER_FROZEN, notThis, NO_FLAVOR, NO_SCENT, NO_SUBSTITUTES, NO_SWAPPING, NOTE, otherThan, PACKING, plainWords, runningOut, SWAP, swapped, whyNo, WITHOUT, withoutPaper } from "./either.ts";
import type { Product } from "./hours";
import { KINDS } from "./kinds.ts";
import { PLACE_WORDS, withoutPlaces } from "./places.ts";
import { familyOf, refusals, withoutManners, type Left } from "./refuse.ts";
import { respell, synonym } from "./spell.ts";
import { digits, everyday, has, list, OTHER, SIZE, sizesIn, slips, UNIT } from "./words.ts";
import type { Unsettled } from "./settle.ts";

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
  /** Nothing here, and every word is one we know, so the page can say it isn't on this list. */
  known: boolean;
  /** What they turned down that we do list, for the line that says it was left out. Never something still on screen. */
  left: string[];
  /** One of them is a food, so what's in the rest is worth asking. */
  food: boolean;
  /** Everything that matched is what they turned down, so the page can say nothing else fits. */
  none: boolean;
  /** They asked for a mop or a broom, and this is what we list to go with it. */
  tool: boolean;
  /** They asked what there is, so this is the whole list. */
  browse: boolean;
  /** Some of the words aren't plain searching or ordering, so the rows may be the wrong way round. The page asks before it shows them. */
  unsure: boolean;
  /** They ruled something out, so an hour of the day narrows this search and doesn't replace it. */
  refused: boolean;
  /** Parts of a list that found nothing, in the buyer's words. The page names them, so nothing is dropped quietly. */
  missing: string[];
  /** Asks about us, not about a product. */
  service?: Service;
  /** The part no row says, in their words: "no scent". The rows are what's close. */
  part?: string;
  /** Things that could be wanted or turned down: "pizza, no spaghetti, ketchup, soap". The page asks, and lists none of them until they say. */
  asks?: Unsettled;
}
export type Service = "delivery" | "address" | "hours" | "contact";
type Hits = Pick<Found, "items" | "like" | "respelled" | "started">;

const AMOUNT = /(?<!#\s*)\b(?:\d+|half(?:\s+an?)?|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|a dozen|a couple(?: of)?|a few)\s*(?:cases?|cs|cartons?|ctns?|boxes|box|bx|bottles?|btls?|cans?|bags?|jars?|tubs?|pkts?|packets?|pallets?|dozens?|pcs|ea)\b(?:\s+of\b)?/gi;
const PER_CASE = /\b(?:cases?|packs?|boxe?s?)\s+of\s+\d+\b/gi;
/* ---------- words that say nothing about the thing ---------- */
const CHATTER =
  /\b(?:(?:any )?others?|lang|only|just|strictly|do (?:you|u|y'?all)(?: guys)? (?:have|sell|carry|stock|got)|have you got|looking for|i(?: would|'d)? (?:need|want|like)|we (?:need|want)|can i (?:get|buy|order)|where can i (?:get|buy)|is there|price (?:of|for|on)|cost of|how much (?:is|are|for)|in stock|on hand|please|wholesale|bulk|by the case|cases? of|(?:for|to) (?:my|our|a|the) (?:restaurant|hotel|store|shop|cafe|kitchen|bakery|office|party)|for (?:restaurants?|hotels?|stores?|baking))\b/gi;
const SMALL = new Set(["a", "other", "lang", "an", "and", "of", "the", "for", "with", "some", "any", "your", "my", "n", "brand", "brands", "product", "products", "case", "cases", "guam", "saipan"]);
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
/** Grades and how it comes. They sit beside a cut in any number and any order: "USDA choice boneless striploin". */
const GRADE = new Set("usda choice prime select angus certified grade aa aaa us usa american frozen fresh chilled raw boneless skinless bone in cube cubed sliced diced whole half thick thin center cut portion portioned trimmed untrimmed marinated grilling black ny new york".split(" "));
const BEEF_CUT = new Set("ribeye rib eye brisket sirloin top bottom short striploin strip loin steak chuck flank skirt hanger flat iron t prime porterhouse tomahawk tri tip round shank oxtail filet mignon fillet ground patty roast stew".split(" "));
/** One of these has to be there: "loin" and "short" alone could be anything. */
const SURE_BEEF = /\b(?:ribeye|rib eye|brisket|sirloin|striploin|strip loin|strip steak|new york strip|ny strip|steak|chuck|flank|porterhouse|tomahawk|tri tip|short rib|oxtail|filet mignon|t bone)\b/;
const POULTRY_CUT = new Set("thigh wing breast drumstick drumette leg quarter gizzard tender tenderloin fillet liver feet foot back neck whole party".split(" "));
/** Fish, poultry or beef, from the animal, the cut and the grade, whichever of them they typed. */
function byCut(said: string[]): string | undefined {
  const rest = said.filter((w) => !GRADE.has(w));
  const animals = KINDS_OF.filter(([names]) => rest.some((w) => names.has(w)));
  const cuts = rest.filter((w) => !KINDS_OF.some(([names]) => names.has(w)));
  if (animals.length > 1 || said.length < 2) return undefined;
  const [animal] = animals.map(([, id]) => id);
  if (animal === "poultry") return cuts.every((w) => POULTRY_CUT.has(w)) ? animal : undefined;
  if (animal === "us-beef") return cuts.every((w) => BEEF_CUT.has(w)) ? animal : undefined;
  if (animal) return undefined;
  if (SURE_BEEF.test(said.join(" ")) && cuts.every((w) => BEEF_CUT.has(w))) return "us-beef";
  return cuts.length > 0 && cuts.every((w) => /^(?:thigh|wing|gizzard|drumette)$/.test(w)) ? "poultry" : undefined;
}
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
  oat: NOTHING, cereal: NOTHING, ketchup: NOTHING, "body wash": NOTHING, "hand wash": NOTHING, mouthwash: NOTHING, macadamia: /oil/, shake: /milk/, "baby food": NOTHING, "infant formula": NOTHING, "baby formula": NOTHING, kiss: NOTHING,
  sauce: /soy|soya|fish|oyster|hot|chil[il]i?|sriracha|tartar|cranberry|steak|teriyaki|worcestershire|alfredo|cheese|cocktail|apple|duck|plum|hoisin|cream|buffalo|marinara|tomato|pizza|taco|enchilada|sweet/, "bbq sauce": NOTHING, "barbecue sauce": NOTHING, "pasta sauce": NOTHING, "spaghetti sauce": NOTHING, "whipping cream": NOTHING, "corned beef": NOTHING, beef: /corned|roast deli/, chicken: /butter|fried/, fish: /gold|sword|aquarium|jelly|cray/,
}));
/** After the thing itself, these only say which one: "ketchup packets", "coffee decaf". */
const WHICH = new Set("pack package packet sachet single serve individual travel large small big mini jumbo bulk decaf organic plain original light diet low fat free sugar unsweetened sweetened salted unsalted regular size refill loaf block slice brick jug tray pail bucket wheel pouch drum stage filipino pinoy gallon gal quart pint liter bulk".split(" "));
/** A flavor by itself is close to the things flavored with it. */
const FLAVORS = new Set("strawberry vanilla mango apple orange peach lychee lemon lime raspberry watermelon coconut cherry tangerine grape taro matcha caramel mocha oolong pomegranate".split(" "));
const SCENTED = new Set(["Dishes and surfaces", "Laundry", "Hands and body"]);
const FLAVORED = new Set(["Juice", "Cold tea and water", "Milk", "Shakes", "Coffee and creamer", "Ice cream and frozen treats", "Chocolate and candy"]);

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
  chix: "chicken", chx: "chicken", chkn: "chicken", chiken: "chicken", ny: "new york",
  mannok: "chicken", manok: "chicken", guihan: "fish", isda: "fish", katne: "meat", karne: "meat", baka: "beef", guaka: "beef", gatas: "milk", leche: "milk", evaporada: "evaporated milk", keso: "cheese", kesu: "cheese", sabon: "soap",
  mantikilya: "butter", mantekiya: "butter", tubig: "water", kape: "coffee", kafe: "coffee", tsaa: "tea", tsokolate: "chocolate", sorbetes: "ice cream", baboy: "pork", babui: "pork", "karne norte": "corned beef",
  // Short words a finger slips on, and what people call orange juice.
  piza: "pizza", pizzza: "pizza", sause: "sauce", sauses: "sauce", oj: "orange juice", spag: "spaghetti", choc: "chocolate", whipcream: "whipping cream", "whip cream": "whipping cream", "whipped cream": "whipping cream",
}));
/** Tools for the last mop of the day. We list what goes in the bucket or on the sponge, not the mop. */
const FLOOR = new Set(["mop", "mopping", "broom", "bucket", "mop bucket"]);
const CLEANUP = new Set([...FLOOR, "greasy", "grease", "pan", "sponge", "scrub", "scrubber", "degreaser"]);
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
const inEnglish = (text: string) => text.replace(/\bnot salted\b/gi, "unsalted").replace(/dulce de leche|k[aå]rne norte|whip(?:ped)? cream|[\p{L}’']+/giu, (word) => LOCAL.get(word.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")) ?? word);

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
  if (word.length < 5 || /\d/.test(word) || known.has(word) || OTHER.has(word) || WHICH.has(word) || CUT.has(word) || SMALL.has(word) || NOT_A_SLIP.has(word) || CLEANUP.has(word) || everyday(word)) return undefined;
  if (list(word.replace(ORDER, " ")).length === 0) return undefined;
  let best: string | undefined;
  const most = word.length >= 7 ? 3 : 2;
  let least = most;
  for (const target of known) {
    if (target[0] !== word[0] || Math.abs(target.length - word.length) >= most) continue;
    // Two as near as each other: the one that ends the same.
    // "Chetoos": the right letters, with the wrong one doubled.
    const many = (once(word) === once(target) ? 1 : slips(word, target)) - (word.at(-1) === target.at(-1) ? 0.5 : 0);
    if (Math.ceil(many) < most && many < least) [best, least] = [target, many];
  }
  return best;
}
const once = (word: string) => word.replace(/(.)\1/g, "$1");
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
  /** The size asked for is one this product is listed in. No size listed is no match: ask. */
  const fits = (p: Product) => {
    if (perCase) return false;
    const packs = sizesIn([p.pack ?? "", ...(p.kinds ?? [])].join(" "));
    const counts: string[] = digits(p.pack ?? "").match(/\d+(?:\.\d+)?/g) ?? [];
    return sizes.every((s) => packs.includes(s)) && numbers.every((n) => counts.includes(n));
  };
  const answer = (items: Product[], like: Product[] = []): Hits => ({ items, like, respelled: false, started: false });
  const asSaid = said.join(" ");
  // "Small carton" is a pack, whatever comes in it.
  if (said.length > 1 && HOLDER.has(said.at(-1) ?? "") && said.slice(0, -1).every((w) => WHICH.has(w))) {
    const packed = products.filter((p) => has(printedWords(p), said) && fits(p));
    if (packed.length > 0) return answer(packed);
  }
  if (said.length > 1 && HOLDER.has(said.at(-1) ?? "") && !AISLE.has(said.at(-2) ?? "")) said = said.slice(0, -1);
  const phrase = said.join(" ");

  if (said.length === 0) {
    // Only a size: the packs listed in exactly that size.
    return answer(sizes.length > 0 ? products.filter(fits) : []);
  }

  // No product has this many words, so a sentence this long is only worth reading in parts.
  if (said.length > MOST_WORDS) return answer([]);

  /** Every word is somewhere on the product, and at least one phrase says it is this thing. */
  const about = (p: Product, said_: string[]) => {
    // "Nestlé" also finds Nestlé Toll House.
    const family = products.filter((other) => other.brand && p.brand.startsWith(`${other.brand} `)).map((other) => other.brand);
    const phrases = (all: string[]) => all.filter(Boolean).flatMap((b) => {
      const name = list(b.replace("T.Grand", "tgrand"));
      return name.length > 1 ? [name, [name.join("")]] : [name];
    });
    const brand = phrases([p.brand, ...family]);
    const company = phrases([p.maker ?? "", ...(p.maker === "Abbott Nutrition" ? ["Abbott"] : [])]);
    const makers = [...company, ...phrases(familyOf(p.brand).filter((name) => name !== "Fonterra"))];
    const names = [...brand, ...company];
    const is = p.is.map(list);
    const label = new Set([...brand.flat(), ...list([p.name, ...(p.kinds ?? [])].join(" "))]);
    // "Nestlé Drumstick": the maker's name beside its brand. Only whole: Lay's isn't short for Frito-Lay.
    const all = new Set([...label, ...is.flat()]);
    const maker = makers.some((name) => name.join(" ") === said_.join(" ")) ? undefined : makers.find((name) => name.length < said_.length && has(said_, name) && !name.every((w) => label.has(w)));
    const words = maker ? minus(said_, maker) : said_;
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

  if (said.every((w) => CLEANUP.has(w))) return answer([], products.filter((p) => p.group === "Dishes and surfaces" && (!said.every((w) => FLOOR.has(w)) || !p.is.includes("dish liquid"))));

  const cut = BY_CUT.find(([pattern]) => pattern.test(phrase))?.[1] ?? KINDS_OF.find(([names]) => said.some((w) => names.has(w)) && said.length > 1 && said.every((w) => names.has(w) || CUT.has(w)))?.[1] ?? byCut(said);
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
  // "Magnolia" is Magnolia Gold Label: the first word of a brand is its name.
  const first = (p: Product) => list(p.brand)[0] === phrase;
  const called = products.every((p) => first(p) || !printedWords(p).includes(phrase)) ? saying.filter((p) => first(p) && fits(p)) : [];
  if (called.length > 0) return answer(called, saying.filter((p) => !called.includes(p)));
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
  /\b(?:others?|lang|reorder(?:ing)?|same|last|may(?= .*\bba\b)|ba|kayo|(?:what|where|who|how|when|that|it|there)['’]?s|how (?:much|many|soon|long|often)|(?:what|which) sizes?|sizes|price[sd]?|pricing|cost|costs|quote|cheap(?:er|est)?|order|orders|ordering|buy|sells?|sold|have|has|got|get|use|returns?|returned|need|needed|people|persons?|guests?|pax|kids|week|weeks|weekly|weekends?|day|days|daily|month|months|monthly|today|tomorrow|tonight|starting|starts?|beginning|asap|soon|now|next|this|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|january|february|march|april|june|july|august|september|october|november|december|christmas|xmas|halloween|easter|valentines?|new years?|birthday|thanksgiving|wedding|party|event|catering|restaurants?|hotels?|stores?|schools?|guam|saipan|tinian|rota|cnmi|marianas|available|availability|lasts?|keeps?|expired?|deliver(?:y|ed|ies)?|ship(?:ped|ping)?|pick ?up|samples?|discount|what|when|you|your|we|our|i|my|me|it|they|the|a|an|of|please|thanks?|hi|hello)\b/gi;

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
  [/(?<!\d ?|\b(?:happy|few|several|couple|rush|24|48|72) )\bhours\b|\bwhat time (?:(?:do|does|are|is|r|will|can) (?:you|u|yall|mbi|the|it|they|your|i|we)|(?:you|u) )|\b(?:opening|closing) (?:time|schedule)|^\W*(?:opening|closing|open|closed)\W*$|\b(?:are|is|do|does|will|when|r) (?:you|u|yall|you guys|mbi|they|it|the (?:office|warehouse|store|shop|counter))(?: guys)? (?:\w+ ){0,2}(?:open|closed?|closing|opening)\b|(?:^|[.?!,] ?)(?:still |you |u |mbi )?(?:open|closed) (?:on|today|now|late|sundays?|saturdays?|weekends?|holidays?)\b/i, "hours"],
  [/\b(?:accounts?|credit|payment|invoices?|minimums?|min\.? orders?|moq|will call|pick ?up|jobs?|hiring|careers?|phone|telephone|fax|email|contact|sales ?(?:rep|person|man)|returns?|refunds?|my order|price list|catalog(?:ue)?|samples?)\b/i, "contact"],
];

/** What a buyer reads on a product's row. */
export const printed = (p: Product) => [p.brand, p.name, ...(p.kinds ?? []), p.pack ?? ""].join(" ");

/** A "no" about the order or how a thing comes, not about anything on the list. */
const ORDER_NO = /\b(?:no|not|without)\s+(?:any\s+)?(?:sub(?:s|stitut\w*)|replacements?|back ?orders?|lids?|straws?|exceptions?|preference|packets?|sachets?|shells?|skin|bones?)\b/gi;
/** Turned down in words the kit's last check doesn't have yet. Only ever used to list nothing. */
const TURNED_DOWN = /\b(?:(?:stay|staying|keep|keeping) away from|steer(?:ing)? clear of|pass(?:ing)? on|(?:scratch|cut|drop|lose|cancel|scrap|bin|ban|remove) (?:the|all|any|every)|(?<!don['’]?t )(?<!do not )(?<!never )\bforget|nobody (?:likes|wants|buys|eats)|no one (?:likes|wants|buys|eats)|enough .{2,40} already|off the (?:table|menu|list)|(?:didn['’]?t|doesn['’]?t|don['’]?t|won['’]?t) sell|had enough|over it|(?:tired|sick|bored) (?:of|with)|too (?:expensive|pricey|salty|sweet|strong|big|small)|zero (?!sugar|fat|calories?|sodium|carbs?)|(?:swap|swapping|replace|replacing|replacement for)|(?<!\b(?:you|u|ya|y['’]?all|guys|they) )(?:already|still) (?:have|got|stock)|(?:have|got) (?:plenty|enough|lots|too much))\b/i;
/** Lines of a list that open with a dash aren't a row of "no". */
const BULLETS = /^\s*[-–—−•*]\s*(?=\S)/gmu;
const refuses = (text: string, names: Iterable<string>) => {
  const said = ((text.match(BULLETS) ?? []).length > 1 ? text.replace(BULLETS, "") : text).replace(/\bnot salted\b/gi, "unsalted").replace(ORDER_NO, " ").replace(/\b(?:i['’]?m|we['’]?re|live|located|based|(?:store|shop|cafe|hotel|restaurant) is) out (?:in|on|at|here|there)\b/gi, " ");
  // "Everything on the list bar the Doritos". "All bar soap" is soap.
  return TURNED_DOWN.test(said) || /\b(?:everything|anything|list|menu|lot) bar (?!soaps?$)/i.test(said) || saysNo(said, names);
};
/** An allergy, a diet or a religious rule, not a choice of flavor. */
const MEDICAL = /allerg|allerj|alerg|intoleran|sensitiv|c(?:o)?eliac|\b(?:sick|ill|hives|rash|itch\w*|reacts?|reactions?|epipen|anaphyla\w*|halal|halaal|kosher|vegan|vegetarian|free)\b/i;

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
  (list(part).every((w) => CUT.has(w) || HOLDER.has(w)) && !BY_CUT.some(([cut]) => cut.test(list(part).join(" ")))) ||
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
/** What's left of an order that could be something to sell. Greetings, days, thanks and small talk stay in the message and are never named. */
const isGoods = (part: string) => {
  const words = list(part.replace(ORDER, " ").replace(CLOCK, " ").replace(DATE, " "));
  if (words.some((w) => (OTHER.has(w) && !CONTAINER.test(w)) || dietRequest(`no ${w}`) !== null)) return true;
  return words.length > 0 && words.length <= 3 && /\p{L}{3}/u.test(part) && unsureWords(`${part} item`, () => false).length > 0 && !/\b(?:i|we|you|u|it|its|whatever|easy|think|hope|just|my|our)\b/i.test(part);
};
/** Said before the thing: "hi, can I get", "we want", "some". */
const LEAD = /^(?:(?:hi|hello|hey|hafa adai|please|pls|can (?:i|we) (?:get|have|order)|(?:do|does) (?:you|u) (?:have|sell|carry)|(?:i|we)(?:['’]?d| would)? (?:need|want|like)|looking for|price (?:of|on|for)|how much (?:is|are|for)|need|want|get|send|some|more|any|good)[\s,:]+)+/i;
/** "2 cases of romaine" is named "romaine". */
const nameOf = (part: string) => part.replace(LEAD, "").replace(new RegExp(`^(?:(?:and|also|or|plus|then)\\s+)?(?:${AMOUNT.source}|\\d+\\s+)?\\s*`, "i"), "").replace(/[,\s]*\b(?:please|pls|plz|thanks|thank you|thx|ty|tnx|salamat)\b[.!\s]*$/i, "").replace(/^[^\p{L}\p{N}#]+/u, "").replace(/[.!?;,\s]+$/, "").trim() || part;

/** Our own words, for the kit's check. The last one may still be half typed. */
function knowsFor(products: readonly Product[], text: string, started: boolean): (word: string) => boolean {
  const known = ownWords(products);
  const last = started ? latin(text).at(-1) : undefined;
  // "Trash bags" is a thing. "Butter in the trash" isn't an order.
  return (word) => (known.has(word) && word !== "trash") || (word === last && [...known].some((w) => w.startsWith(word)));
}

/** Other makers, kinds and everyday words people type beside ours. None can turn a sentence around. */
const SEARCHED = "lipton wagyu angus condensed cool ranch dawn quick alkaline mint boba gum stage coffeemate kitkat sachet icecream fritolay something daughter son japan frosting gift checkout".split(" ");
/** Words on our own packs that can also turn a sentence around: "Total" and "Gain" can't, "free" and "less" can. */
const TURNS = new Set("go back less hold stay over was were off free lose pass drop cut out away left last enough stop skip without no not never keep covered stable scrubber".split(" "));
/** The way people text. Each is safe only whole, so its words stay unknown anywhere else. */
const TEXTING =
  /\b(?:l(?:ol|mao)|ha(?:ha)+|yo|sup|he+y{2,}|hi{2,}|locker room|best[ -]?sellers?|how fast|call (?:me|us) back|(?:picture|photo|pic) of|surprise (?:my|our)|how does (?:it|this|ordering) work|fishing derby|(?:just )?checking (?:if|on|prices?)|came in (?=on|yet|today|this)|inquiring|can finally (?=stock|buy|order|get|carry)|(?:i|we) can put in|any way to get|(?:he|she) (?:wants|needs|loves|likes)|swing by|(?:any|a|by) chance (?:you|u|ya|of getting|to get)|(?:just|finally) opened (?:a|an|my|our|up)|(?:we.?re|i.?m|we are|i am) doing (?:a|an|our)|(?:un)?till? (?:i|we) get off work|(?:to )?put (?:by|near|next to|on) the (?:register|counter|shelf|shelves)|para sa|(?:candy|dessert|snack|gift|drinks?|kids|buffet) table|expir(?:y|ation) dates?|when (?:do|does|will) (?:[\\w'’]+ ){1,5}expire|(?:senior|community|youth|day ?care|child ?care) center|(?:breakfast|lunch|meal|school|feeding) program)\b/gi;
/** A clause that asks for something. */
const ASKS =
  /\b(?:need|want|wanna|looking (?:for|4)|(?:can|could|may) (?:i|we|u|you) (?:please |pls )?(?:get|have|order|bring|send|add)|got any|(?:do|does) (?:you|u|ya|y['’]?all)(?: guys)? (?:have|got|sell|carry|stock)|(?:you|u) (?:have|got)|how much|price|quote|order(?:ing)?|like to (?:get|order|buy)|\d+ ?(?:x|cs|cases?|box(?:es)?|bottles?|bags?|packs?|trays?|tubs?|cartons?))\b/i;
const REMARK = /\b(?:not|no|never|it|its|they|them|that|this|those|these|he|she|was|were|is|are|bar|but)\b/i;
/** Small talk with one of these may be about what's asked for next: "they were stale", "that brand". */
const BACK = /\b(?:it|its|it['’]s|they|them|these|this|that|those|ones?|same|either|neither|above|below|following|if|unless|until|when|but)\b/i;
const latin = (text: string) => text.normalize("NFKD").toLowerCase().replace(/(?<=[a-z])[\u0300-\u036f]+/g, "").replace(/['’‘`´]/g, "").match(/[a-z]+/g) ?? [];
const ours = new WeakMap<readonly Product[], Set<string>>();
function ownWords(products: readonly Product[]): Set<string> {
  const known = ours.get(products);
  if (known) return known;
  const made = new Set([...products.flatMap((p) => latin([printed(p), p.maker ?? "", ...p.is].join(" "))), ...[...LOCAL.keys(), ...OTHER, ...CLEANUP, ...PLACE_WORDS, ...FLAVORS, ...CUT, ...WHICH, ...SEARCHED].flatMap(latin)]);
  for (const word of TURNS) made.delete(word);
  ours.set(products, made);
  return made;
}
const longNames = new WeakMap<readonly Product[], RegExp>();
/** Our names of two words or more, cut to the last one. */
function shorten(products: readonly Product[], text: string): string {
  let long = longNames.get(products);
  if (!long) {
    const names = products.flatMap((p) => [p.name, `${p.brand} ${p.name}`, ...p.is, ...p.is.map((name) => `${p.brand} ${name}`)]).filter((name) => /^[\w'’&-]+(?: [\w'’&-]+)+$/.test(name));
    long = new RegExp(`\\b(?:${[...new Set(names)].sort((a, b) => b.length - a.length).join("|")})\\b`, "gi");
    longNames.set(products, long);
  }
  return text.replace(long, (name) => name.split(" ").at(-1) ?? name);
}
const thingNames = new WeakMap<readonly Product[], Set<string>>();
/** One of our things, by its own name, anywhere in these words. */
function namesOurs(products: readonly Product[], part: string): boolean {
  let things = thingNames.get(products);
  if (!things) {
    things = new Set(products.flatMap((p) => p.is.map((name) => list(name).join(" "))).filter((name) => !AISLE.has(name)));
    thingNames.set(products, things);
  }
  const words = list(part);
  return words.some((_, from) => [1, 2, 3, 4].some((size) => from + size <= words.length && things.has(words.slice(from, from + size).join(" "))));
}
/** Every word is one people use to look for things or to order them, or is on our list. Anything else might mean the opposite. */
let checking = false;
function plainly(products: readonly Product[], text: string, started: boolean): boolean {
  // It looks up the parts of a sentence, and a look can ask it about them. Inside one check the answer is no, so the two never go round.
  if (checking) return false;
  checking = true;
  try {
    return readsPlainly(products, text, started);
  } finally {
    checking = false;
  }
}
function readsPlainly(products: readonly Product[], text: string, started: boolean): boolean {
  const said = text.replace(/\bnot salted\b/gi, "unsalted").replace(/\b(?:ic cream|ice cre(?:me?|am))\b/gi, "ice cream").replace(ORDER_NO, " ").replace(TEXTING, " ").replace(/\bshelf[ -]stable\b/gi, " ").replace(/\bchocolate[ -]covered\b/gi, "chocolate");
  // The kit reads Latin letters. Other writing beside something we list could say anything about it.
  if (/(?!\p{Script=Latin})\p{L}/u.test(text)) return false;
  // One word is a name, however it's spelled. It takes two to say no.
  if (/^\p{L}+$/u.test(said.trim())) return true;
  const knows = knowsFor(products, text, started);
  // "Ketchup ruined the party" finds nothing as a search, and still names our ketchup.
  const listed = (part: string) => (({ items, like }) => items.length + like.length > 0)(look(products, part)) || namesOurs(products, part);
  // "Can the ube ice cream" isn't "can the ube ice cream ship to Rota?"
  const canned = said.match(/^\s*(?:please |pls )?can the ([^?]+)$/i)?.[1];
  if (canned && look(products, canned).whole) return false;
  // "3 dragonfruit" in an order is something we don't list. "Not mine" and "they reek" are about what's beside them.
  const plainIn = (part: string) => {
    const lines = splitOrder(part, printedFoods(products));
    const remark = lines.some((line) => REMARK.test(line) && !listed(line));
    const reads = (parts: string[]) => unsureWords(part, knows, parts, listed).length === 0;
    return reads(lines) && (!remark || reads([part]));
  };
  // "Who asked for Dial bar soap" is "who asked for soap": the kit's phrases expect a short name.
  const short = shorten(products, said);
  if (short !== said && !plainIn(short)) return false;
  if (plainIn(said)) return true;
  // "Our dishwasher broke so we need more dish liquid": small talk that names nothing of ours, then a plain request.
  // Only in that order: what follows a request could still take it back.
  const clauses = said.split(/[.,;!?\n]+|\s(?:so|because|cuz|coz)\s/i).filter((clause) => /\p{L}/u.test(clause));
  let asked = false;
  for (const clause of clauses) {
    if (listed(clause)) {
      if (!ASKS.test(clause) || !plainIn(clause)) return false;
      asked = true;
    } else if (latin(clause).some((word) => printedFoods(products).foods.has(word)) || BACK.test(clause) ? unsureWords(clause, knows).length > 0 : asked && !plainIn(clause)) return false;
  }
  return asked;
}

/** "The butter I never ordered": a complaint about it, not a thing to leave out. */
/** "We don't have any ketchup left, send 2 cases": they've run out and want more, so the "no" is about their shelf. Not "no ketchup, send 2 cases of mustard". */
const RUN_OUT = /\b(?:(?:we|i)(?:['’]?(?:ve|re|m)| have| are| am)? ?)?(?:(?:do ?n[o’']?t|do not) have (?:any|no|enough)(?: more)?|(?:have|got) no(?: more)?|(?:(?:have|got|there['’]?s) )?no(?= [^,.;!?]{2,40}\b(?:left|(?:in|at|on|behind) (?:the|our|my) (?:walk[- ]?in |back |front )?(?:cooler|fridge|freezer|stockroom|storeroom|back|pantry|kitchen|store|shop|shelf|shelves|counter|case|chiller|restaurant))\b)|(?<=^\W*|\b(?:we|have|got|there['’]?s)\W*)no more(?! (?:[\p{L}&'’-]+ ){1,5}on (?:the|our|my|this) (?:next )?(?:order|list|invoice))|(?:just |all |completely |totally )*(?:ran|run|running|almost|nearly)? ?(?:low on|out of)) ((?:[\p{L}&'’-]+ ){0,4}?[\p{L}&'’-]+?)(?: (?:left|anymore|any ?more|at all|now|again|already|in stock|remaining|(?:in|at|on|behind) (?:the|our|my) (?:walk[- ]?in |back |front )?(?:cooler|fridge|freezer|stockroom|storeroom|back|pantry|kitchen|store|shop|shelf|shelves|counter|case|chiller|restaurant)))*\s*[,.;!–—-]?\s*(?=(?:(?:so|and|please|pls|can|could|you|u|we|i|just|yall) )*(?:need|send|get|want|order|bring|deliver) (?:me |us )?(?:(?:another|about|like|maybe) )?(?:\d+|one|two|three|four|five|six|eight|ten|twelve|some|more|a few|a couple)(?: more)?(?: (?:cases?|cs|box(?:es)?|bags?|packs?|bottles?|trays?|dozen|cartons?|ctns?|pallets?))?(?: more)?\s*(?:$|[,.;!?]|(?:asap|please|pls|by|today|tomorrow|tonight|this|thanks?|soon|now|for|on)\b))/giu;
const ranOut = (text: string) => text.replace(RUN_OUT, "$1, ");
const MILKS = /\b(?:milk|uht|gatas|leche)\b/i;
const LOW_FAT = /\b(?:low|reduced)[ -]?fat\b/gi;
const DIETING = /\b(?:diet\w*|diabet\w*|doctor|calori\w*|healthy)\b/i;
/** "Macadamias, no salt" asks for the unsalted ones. */
const NO_SALT = /\b(?:no|without|w\/o|minus|not) (?:added |any )?salt(?:ed)?\b/gi;
const NEVER_MINE = /\b(?:never|did ?n[o’']?t|have ?n[o’']?t|had ?n[o’']?t) (?:even |ever |actually )?(?:order|ask|request|buy|bought|receiv|get|got|want)/i;

/** Reads a tidied copy: manners off, the usual misspellings put right. What the buyer typed is what's kept, shown and sent. */
/** "Do not substitute Doritos with Lay's": the Doritos are wanted, and Lay's aren't. */
const INSTEAD = /\b(?:(?:please|pls) )?(?:do not|don['’]?t|never) (?:ever )?(?:substitute|sub(?: out)?|swap(?: out)?|switch(?: out)?|replace) (?:the |our |my )?([^,.;!?\n]+?) (?:with|for|by) ([^,.;!?\n]+)/gi;
const NO_SWAP = /\bno (?:subs?|substitut\w*|alternativ\w*|replacements?|swaps?|swapping|subbing) (?:such as|like|with|for|using|including|from|eg|to) (?=\p{L})/giu;
/** "Rice, ketchup (skip), Doritos": in brackets, the no is about what it follows. */
const BRACKETED = /\s*\((?:skip|no|none|cancel|out|no need|0|not (?:needed|now|this time))(?: (?:it|this|that|one))?\)/gi;
const SEND = /(^|[,.;!?\n]\s*)send (?:(?:me|us|over|some) )*(?=\p{L})(?!(?:back|it|them|him|her|this|that|these|those|someone|somebody|a (?:quote|price|list|driver|truck|catalog|sample|rep)|the (?:quote|price|list|driver|truck|catalog|invoice|bill))(?!\p{L}))/giu;
/** "Still have ketchup?" asks us. "We still have ketchup" doesn't want more. */
const STILL = /(^|[,.;:!?\n]\s*)(?:(?:do )?(?:you|u|y['’]?all) )?still (?:have|got|carry|sell)\b(?=[^.;!\n]*\?)/gi;

/** "U got ketchup", "can u send ketchup", "u deliver ketchup to Saipan?": each asks what we have. */
const YOU_GOT = /(^|[,.;:!?\n]\s*|\b(?:hi|hey|hello) )(?:(?:do|does|did) )?you(?: guys| all)? (?:got|have|carry|sell|stock)(?: any| some)? (?=\p{L})/giu;
const YOU_SEND = /\b(?:can|could|will|would) you(?: guys)?(?: please| pls)? (?:send|bring|get|sell|give) (?:(?:me|us|over|some) )*(?=[\p{L}\d])(?!(?:back|it|them|him|her|this|that|these|those|someone|somebody|an? (?:quote|price|list|driver|truck|catalog|sample|rep)|the (?:quote|price|list|driver|truck|catalog|invoice|bill))(?!\p{L}))/giu;
const YOU_DELIVER = /^(?:(?:do|can|could|will|would) )?you (?:deliver|ship) ((?!(?:to|on|in|at|for|by|here|there|every|this|next|also|free)\b)[^,.;!?\n]{2,60}?) (to [^?]+)/i;
/** "Any chips but Doritos": some of a sort, less one. */
const ANY_BUT = /\b(?:any|all|every)(?: the)? ((?!(?:thing|one|body|brand|kind|type|of)\b)\p{L}[\p{L}'’-]*(?: (?!but\b)\p{L}[\p{L}'’-]*)?) but (?!(?:please|pls|i|we|you|not|no|need|only|just|if|when)\b)/giu;
/** "Doritos and corned beef, scratch the corned beef": an item they named, taken off again. Both mentions go, and only the no is left. */
const TAKE_BACK = /(^|[,.;!?\n]\s*|\s+(?:and|but|then|so)\s+)(?:(?:and|but|then|actually|sorry|wait|oh|pls|please)[\s,]+)*(?:cancel|scratch|drop|skip|remove|forget|never ?mind|take off|leave off|take out|leave out|(no|not|minus))\s+(?:(?:the|that|my|on)\s+)*([\p{L}'’&-]+(?: [\p{L}'’&-]+){0,3})(?=\s*(?:$|[,.;!?\n]|please\b|pls\b|thanks?\b))/giu;
const COUNT = String.raw`(?:\d+ ?(?:x ?)?(?:(?:cases?|cs|box(?:es)?|bags?|packs?|bottles?|btls?|trays?|cartons?|ctns?|bx|pcs|dozen)\b)?(?: of)?)`;
function tookBack(text: string): string {
  let out = text;
  for (const [all, lead = "", bare = "", name = ""] of text.matchAll(TAKE_BACK)) {
    // "Milk and coffee, no milk" may be about what's in the coffee. "Cancel the milk" can't.
    if (bare && !name.includes(" ")) continue;
    const at = out.indexOf(all);
    if (at <= 0) continue;
    const before = new RegExp(String.raw`(^|[,.;:!?\n]\s*|(?<!\p{L})(?:and|or|&|\+|need|want|get|send|order)\s+)(?:${COUNT}\s+)?${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:\s+${COUNT})?(?=\s*(?:$|[,.;!?\n&+]|(?:and|or|but)(?!\p{L})))`, "giu");
    const head = out.slice(0, at);
    const less = head.replace(before, "$1");
    if (less === head) continue;
    out = `${less.replace(/(?:[\s,;&+]|(?<!\p{L})(?:and|or))+$/iu, "").replace(/^(?:[\s,;&+]|(?:and|or)(?!\p{L}))+/iu, "")}${/\n/.test(lead) ? "\n" : ", "}${name} is excluded${out.slice(at + all.length)}`.replace(/^[\s,]+/, "");
  }
  return out;
}
/** "Cancel the Doritos keep the ketchup", "hold the butter, double the milk": what's kept is what they want. "Keep the dairy out" isn't. */
const KEPT = /(^|\s*[,.;]\s*|\s+)(?:(?:and|but|just)\s+)?(?:keep|double(?: up on)?)\s+(?:the\s+|my\s+|our\s+)?(?=\p{L}{3})(?!(?:me|us|it|them|this|that|in|an?|your?|out|away|up|up with)(?!\p{L}))(?![^,.;!?\n]*\b(?:out|off|away|behind|cold|frozen|chilled|separate|coming|posted|warm|dry)\b)/giu;
const CALLED_OFF = /\b(?:cancel|ditch|nix|drop|scratch|skip|hold|remove|bin|toss|no|not|minus|lose|cut)\b/i;
const keptOnly = (text: string) => (CALLED_OFF.test(text) ? text.replace(KEPT, (_, lead: string) => (lead ? ", need " : "need ")) : text);
/** "Lasagna next month, Doritos now": one is for another order. */
const PUT_OFF = /^\s*(?:the\s+)?([^,.;!?\n]{3,50}?)\s+(?:next (?:month|week|time|order)|later(?: on)?)\s*[,;]\s*(?:and |but )?([^,.;!?\n]{3,50}?)\s+(?:now|today|this (?:week|time|order)|asap|first)[\s.!]*$/i;
/** "Macadamias, not the ones with chocolate". */
const NOT_ONES = /[\s,]*(?:\bbut )?\bnot (?:the |any )?(?:ones?|kinds?|types?|sort) (?:with|in|that (?:has|have|come in|comes in|are|is)|made with|of)\s+(?:the |any )?(?=\p{L})/giu;
/** "No thanks on the Fabuloso, Doritos please": one of each. After a longer list, the last one is as likely part of it. */
const oneOfEach = (text: string) => text.replace(/^(\s*(?:hi|hello|hey)?[\s,!]*(?:no (?:thanks|thank you|thx) (?:on|to|for)|not on|not a fan of) [^,.;!?\n]+),(?= [^,.;!?\n]+ (?:please|pls|plz)\W*$)(?! (?:and|or|nor)\b)(?![^\n]*\b(?:or|nor)\b)/i, "$1.");
/** "2 ketchup", "ketchup x2 Doritos x3", "ketchup 5": a bare number beside a thing is how many cases. Not "for 40", "size 9" or "6 pack". */
const NOT_COUNTED = String.raw`(?:cases?|cs|c\/s|ct|count|packs?|pks?|pkts?|pcs?|pieces?|percent|inch(?:es)?|lbs?|pounds?|oz|ounces?|kgs?|kilos?|grams?|ml|lit(?:er|re)s?|gal(?:lons?)?|box(?:es)?|bx|bags?|bottles?|btls?|cans?|jars?|tubs?|trays?|cartons?|ctns?|pallets?|dozens?|sacks?|tins?|pouch(?:es)?|sleeves?|sticks?|servings?|people|persons?|guests|kids|pax|students|staff|adults|rooms?|stores?|locations?|days?|weeks?|months?|years?|hours?|hrs?|min(?:ute)?s?|times?|more|and|each|total|per|ply|way|different|kinds?|types?|flavou?rs?|sizes?|brands?|items?|things?|orders?|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)(?!\p{L})`;
const COUNT_FIRST = new RegExp(String.raw`(^\s*|[,;\n&+]\s*|(?<!\p{L})(?:need|want|get|order|and)\s+)(\d{1,3})\s+(?!${NOT_COUNTED})(?=\p{L}{3})`, "giu");
const COUNT_LAST = new RegExp(String.raw`(?<=(?<!\p{L})(?!(?:for|until|till|from|about|around|table|room|size|apt|unit|suite|route|number|than|over|under|only|last|next|part|item|the|and|with|call|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec|heinz)\s)\p{L}[\p{L}'’]{2,})\s+(?:x\s?)?(\d{1,3})(?=(\s+(?!${NOT_COUNTED})(?=\p{L}{3}[^\d]*\s(?:x\s?)?\d{1,3}(?:\s+\p{L}{3}[^\d]*\s(?:x\s?)?\d{1,3})*\W*$))|\s*(?:$|[,;\n]))`, "giu");
const COUNT_NEXT = new RegExp(String.raw`(?<=\p{L}[\p{L}'’]{2})\s+(\d{1,3})\s+(?!${NOT_COUNTED})(?=\p{L}{3})`, "giu");
/** "No 2 Doritos, 3 ketchup": the no is about the thing, whatever number stands between. */
const NO_COUNT = new RegExp(String.raw`(?<!\p{L}|you |please )(no|not|without|minus|skip|cancel|drop|scratch|remove)\s+\d{1,3}\s+(?!${NOT_COUNTED})(?=\p{L}{3})`, "giu");
const counted = (text_: string) => countedYes(text_.replace(NO_COUNT, "$1 "));
const countedYes = (text: string) => (/^\s*\d{1,3}\s+\p{L}{3}[^,;\n]*\p{L}\W*$/u.test(text) && !/^\s*\d+\s+(?:cs|cases?)\b/i.test(text) ? text.replace(COUNT_NEXT, ", $1 cs ") : text).replace(COUNT_FIRST, "$1$2 cs ").replace(COUNT_LAST, (_, many: string, next?: string) => ` ${many} cs${next ? "," : ""}`);

/** What they typed with the short forms spelled out and each "no" where we can read it. Only for looking: the message keeps their words. */
/** The cones on Home are the Drumsticks. A waffle cone or a paper cone isn't, and after a "no" it's whatever they mean by it. */
const BY_ITSELF = [
  String.raw`(?:^|[,;:&+.\n]|(?<!\p{L})(?:and|need|want|get|send|some|the|my|our|tamuning|tumon|dededo|yigo|hagatna|hagåtña|agana|harmon|barrigada|mangilao|maite|agat|yona)|\d\s*(?:cs|cases?|boxes|bx)?(?: of)?)\s*`,
  String.raw`(?=\s*(?:$|[,;.!?&+\n]|x?\s?\d|and(?!\p{L})(?!\s+cr)|please|before|by|deliver|(?:for |this |next |on )?(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:for )?(?:today|tomorrow|tonight|this|next|the weekend)(?!\p{L})))`,
] as const;
const CONES = new RegExp(String.raw`(${BY_ITSELF[0]})cones?${BY_ITSELF[1]}`, "giu");
/** The one cookie on the list is a frozen sandwich, so for plain "cookies" it's only close. */
const COOKIES = new RegExp(String.raw`${BY_ITSELF[0]}cookies?${BY_ITSELF[1]}`, "iu");
const withCones = (text: string) => {
  const no = text.search(/\b(?:no|not|none|without|except|minus|but|skip|cancel|drop|hold|scratch|remove|avoid)\b/i);
  return no < 0 ? text.replace(CONES, "$1ice cream cones") : text.slice(0, no).replace(CONES, "$1ice cream cones") + text.slice(no);
};
const asSaid = (text: string) =>
  counted(
  tookBack(keptOnly(withCones(text)))
    .replace(PUT_OFF, "$2, $1 is excluded")
    // "Coffee creamer, liquid not powder": how it comes, said after the thing.
    .replace(/(^|[,;\n]\s*)([^,;\n]*\p{L}),\s*(liquid|powder(?:ed)?|bar|iced|canned|bottled|frozen)\s+(?:and )?not\s+(?=\p{L})/giu, "$1$3 $2, no ")
    // "Kape at gatas po": only being polite.
    .replace(/(?<=\p{L})\s+po(?=\s*(?:$|[,.!?]))/giu, "")
    .replace(/(?<!\p{L})wan+a(?!\p{L})/giu, "want to")
    .replace(/(?<=(?<!\p{L})(?:get|need|want|send) )sum(?= \p{L})/giu, "some")
    .replace(NOT_ONES, " except ")
    .replace(/(?<![\p{L}\p{N}'’.-])(?:u|ya)(?![\p{L}\p{N}'’.-])/gu, "you")
    .replace(/(?<![\p{L}\p{N}'’.-])ur(?![\p{L}\p{N}'’.-])/gu, "your")
    .replace(/(?<![\p{L}\p{N}'’.&-])r(?![\p{L}\p{N}'’.&-])/gu, "are")
    .replace(/(?<!\p{L})y['’]?all(?!\p{L})/giu, "you")
    .replace(YOU_DELIVER, "need $1, do you deliver $2")
    .replace(/\bwould you mind (?:sending|bringing|dropping off|delivering)(?: (?:me|us|over))*(?= [\p{L}\d])/giu, "need")
    .replace(YOU_SEND, "need ")
    .replace(/(?<!\p{L})['’]?(?:x?cept|exept|excpt)(?!\p{L})/giu, "except")
    // "Lasagna qty: 12", "pizza ea 5": how many, after the thing.
    .replace(/(?<=\p{L}[\p{L}'’]*)[\s,:-]+(?:qty|qnty|quantity|ea|each)\.?[\s:]*(\d+)(?![\d.]*\s?(?:oz|g|kg|lb|lbs|ml|l)\b)/giu, " $1")
    .replace(YOU_GOT, "$1do you have ")
    .replace(/(^|[,.;!?\n]\s*)your (?=\p{L})/giu, "$1")
    .replace(ANY_BUT, "$1 except ")
    .replace(/\bpeanut but$/i, "$&ter")
    .replace(STILL, "$1do you have")
    .replace(INSTEAD, "$1, no $2")
    .replace(NO_SWAP, "no ")
    .replace(BRACKETED, " is excluded")
    .replace(SEND, "$1need ")
    .replace(/\bmini[- ]?bars?(?!\p{L})/giu, "rooms")
    .replace(/\s+na lang(?: po)?(?=\s*(?:$|[,.!]))/gi, " please"),
  );
/** "Thanks! - Ben" at the end is who's writing. A name of ours there is still about the thing. */
const SIGNED = /(?<=(?:^|[^\p{L}])(?:thanks?|thank you|thx|tnx|ty|salamat|regards|cheers)[\s.!,]*)[-–—~]?\s*(\p{Lu}[\p{L}'’.]+(?: \p{Lu}[\p{L}'’.]*)?)[\s.!]*$/u;
const GREETING = /^\s*(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening|day))(?: (?:there|team|all|everyone))?[\s,.!]+)+(?=(?:this is|it['’]?s|i['’]?m)\s)/i;
const REORDER = /^\s*(?:(?:new |our |my |same |weekly )?(?:re-?order|order|request))\s*[:–-]\s*(?=[\p{L}\d])/iu;
const withoutName = (products: readonly Product[], typed: string): string => {
  // "Good morning! This is Tess at Harbor Grill, can we get...": who's asking, read by the kit once the greeting is off.
  const opened = typed.replace(GREETING, "");
  const text = (opened !== typed && withoutHeading(opened) !== opened ? withoutHeading(opened) : typed).replace(REORDER, "");
  const signed = signature(text);
  if (signed && !namesOurs(products, signed)) return withoutName(products, text.slice(0, text.length - signed.length).trimEnd());
  const low = text.replace(/\b(?:Thanks?|THANKS|Thank you|Thank You|Thx|Tnx|Ty|Salamat|Regards|Cheers)\b/g, (word) => word.toLowerCase());
  const [tail, name] = SIGNED.exec(low) ?? [];
  if (!tail || !name || /^(?:No|Not|None|Nothing|Never|Skip|Cancel|Hold|Stop|Minus|Without|Less|Except|But|Only|Just|Need|Also|And|Please|Send)\b/.test(name) || namesOurs(products, name) || latin(name).some((word) => ownWords(products).has(word))) return text;
  return text.slice(0, text.length - tail.length).trimEnd();
};

/** "Ketchup or lightbulbs", with no "no" anywhere: two things to ask about, one of them ours. */
const eitherOne = (products: readonly Product[], text: string) =>
  saysNo(text) ? text : text.replace(/\s+or\s+(?!(?:no|not|none|nothing|never|else|without)\b)(?=((?:\p{L}[\p{L}'’-]*\s?){1,3})\W*$)/giu, (or, last: string) => (list(last).some((word) => ownWords(products).has(word)) || list(last).length === 0 || unsureWords(`${last} item`, () => false).length === 0 ? or : " and "));

/** "Doritos, no batteries", "ketchup, no Tide": something we don't list and that nobody bakes into food, so it rules out nothing here. "Milk, no straw" may be on its way to strawberry, so that one isn't. */
const NO_ELSE = /(^|[\s,.;]+)(?:but )?(?:no|not|skip|without|w\/o|minus|hold|cancel)\s+(?:the |any )?((?:\p{L}[\p{L}'’-]*\s?){1,3}?)(?=\s*(?:$|[,.;!?\n]))/giu;
const NEVER_INSIDE = new Set(list("sriracha tabasco wasabi hoisin lumpia pancit shumai siomai tamale hummus detergent softener battery shovel toothpick skewer apron hairnet mask thermometer foil parchment litter bulb lightbulb flashlight umbrella candle ink toner stapler filter flower paper office light glove napkin towel tissue plate fork spoon knife knive straw bleach mop broom bucket sponge diaper razor"));
/** Nut spreads: someone who says no to one may mean the nuts. */
const SPREADS = new Set(["nutella", "jif", "skippy", "planter", "planters"]);
/** Things nobody orders by themselves: they ask what's in it, and no row says. */
const IN_IT = /\b(?:no|not|without|w\/o|minus|zero|free of|avoid(?:ing)?|can['’]?t (?:have|eat)|do ?n[o’']?t (?:want|eat)) (?:any |added |the )?(?:gelatine?|lard|tallow|yeast|additives?|nitrates?|nitrites?|aspartame|splenda|sucralose|carmine|cochineal|wine|rum|brandy|liquor)\b/i;
const withoutElse = (products: readonly Product[], text: string) =>
  text.replace(NO_ELSE, (all: string, lead: string, name: string) => (list(name).length > 0 && list(name).every((w) => ((BRANDS_ELSEWHERE.has(w) && !SPREADS.has(w)) || NEVER_INSIDE.has(w)) && !products.some((p) => printedWords(p).some((one) => one.startsWith(w)) || p.is.some((one) => list(one).includes(w))) && dietRequest(`no ${w}`) === null) ? (/[,.;]/.test(lead) ? ", " : " ") : all)).replace(/[\s,;]+$/, "") || text;
/** "Butter but not fancy": how it looks or feels isn't on the list, so the butter comes as the closest. */
const LOOKS = /[\s,]*(?:\bbut )?\bnot (?:(?:the|too|so|very|that|any|a|really) )*(?:shiny|fancy|flimsy|cheap|expensive|pricey|bulky|heavy|huge|tiny|thick|thin|crunchy|messy|boring|ugly|colou?rful|bright|stale|damaged|dented|broken|crushed|melted|generic|noisy|slippery)(?: ones?| kinds?| stuff| types?)?(?=\s*(?:$|[,.;!?\n]))/gi;
/** "Palmolive only: dish soap, hand soap": the word in front is about every line. */
const ONLY_THESE = /^\s*(?:(?:only|just)\s+([\p{L}'’& -]{3,30}?)|([\p{L}'’& -]{3,30}?)\s+only)\s*[:–—-]\s*(\S[\s\S]*)$/iu;

/** The chip in a chocolate chip cookie isn't the chips they left out. */
const reallyPrints = (p: Product, words: string[], name: string) => (words.join(" ") === "chip" && /chips$/i.test(name.trim()) ? list([p.brand, p.name, ...(p.kinds ?? [])].join(" ").replace(/chocolate chip/gi, " ")) : printedWords(p));
/** Each thing they have enough of, put off or swapped out, read as an item off the order. Undefined when one of them can't be read. */
type Off = Pick<ReturnType<typeof refusals>, "left" | "allow">;
/** Just the rows that thing finds: the brand's own, when it's a brand. */
function theseRows(products: readonly Product[], name: string): Off {
  const own = products.filter((p) => list(p.brand).join(" ") === list(name).join(" "));
  const rows = new Set((own.length > 0 ? own : find(products, name).items).map(({ id }) => id));
  return { left: [{ name, words: list(name), food: false, listed: rows.size > 0, kindsOf: () => [] }], allow: (p) => (rows.has(p.id) ? "gone" : p) };
}
function offOrder(products: readonly Product[], said: string, only = false): Off[] | undefined {
  const reads: Off[] = [];
  const parts = orderParts(products, said.replace(/\s+(?:from|off|on|in|out of) (?:my|our|the|this|that) (?:(?:next|last|usual|weekly) )?(?:order|list|invoice|cart)\b.*$/i, ""));
  // "Drumstick" by itself is also a cut of chicken, so the order reader drops it.
  for (const part of parts.length > 0 ? parts : [said]) {
    const name = part.replace(AMOUNT, " ").replace(/^\s*\d{1,3}\s+/, "").replace(/^(?:the|any|some|our|my)\s+/i, "").trim();
    if (only) {
      reads.push(theseRows(products, name));
      continue;
    }
    const read = refusals(products, respell(products, `${name} is excluded`));
    if (read.left.some(({ listed }) => listed) && read.unread.length === 0) reads.push(read);
    // Something we don't list can't be on the page, so there's nothing to leave out.
    else if (find(products, name).whole) reads.push(theseRows(products, name));
    else if ((({ items, like }) => items.length + like.length > 0)(find(products, name))) return undefined;
  }
  return reads;
}
/** The rows without anything `reads` turned down. */
const lessThese = (reads: Off[], rows: Product[]) =>
  rows.flatMap((p) => {
    let row: Product | undefined = p;
    for (const { allow } of reads) {
      const kept: ReturnType<typeof allow> | undefined = row && allow(row);
      row = typeof kept === "string" ? undefined : kept;
    }
    return row ? [row] : [];
  });
function oneNotOther(products: readonly Product[], text: string): Found | undefined {
  if (MEDICAL.test(text)) return undefined;
  const named_ = withoutName(products, text);
  const sides = [...eithers(named_), ...eithers(withoutManners(named_).trim())];
  const exact = (side: string) => ["cookie", "cone", ...products.flatMap((p) => [p.brand, ...p.is])].some((name) => list(name).join(" ") === list(side).join(" "));
  for (const { yes, no, unsure, guess } of [...sides.filter(({ yes, no, guess }) => !guess || (exact(yes) && exact(no))), ...sides]) {
    // With no comma to say where, each side has to be one thing exactly.
    if (guess && !(exact(yes) && exact(no)) && !(find(products, no).whole && find(products, yes).whole && orderParts(products, no).length === 1 && (namesOurs(products, no) || products.some((p) => list(p.brand).join(" ") === list(no).join(" "))))) continue;
    const got = find(products, yes);
    if (got.items.length + got.like.length === 0 && (!got.known || guess || !(namesOurs(products, no) || find(products, no).known))) continue;
    // "Chips next month, rice now": rice isn't on the list, and the page says so.
    if (got.known) return { ...got, text };
    if (mayBeInside(text, no) && [...got.items, ...got.like].some(({ group }) => !SCENTED.has(group))) return { ...EMPTY, text, untold: true, refused: true };
    const reads = offOrder(products, no);
    if (!reads || (reads.length === 0 && !/\p{L}{3}/u.test(no))) continue;
    // "Set for Friday, just ketchup": a day isn't an item.
    if (reads.length === 0 && !understood(no) && !/^(?:(?:the|my|our|and|send|will|you can|i can|we can|we['’]?ll|i['’]?ll|a|pay|more|some) )*(?:invoice|bill|payment|pay|paperwork|receipt|quote|rest|balance|more)$/i.test(no.trim())) continue;
    let [items, like] = [lessThese(reads, got.items), lessThese(reads, got.like)];
    // "Swap Hershey's for Reese's", "good on beef, just the lasagna": one is made by the other, or with it, and it's still the one they want.
    if (items.length + like.length === 0) {
      const own = offOrder(products, no, true) ?? [];
      [items, like] = [lessThese(own, got.items), lessThese(own, got.like)];
    }
    const shown = [...items, ...like];
    // "From 2 cs ketchup to 5 cs ketchup": the amount changes, not the thing.
    const thing = (side: string) => list(side.replace(AMOUNT, " ").replace(/\b(?:x\s?)?\d+\b/g, " ")).join(" ");
    if (shown.length === 0 && thing(yes) === thing(no)) return { ...got, text };
    const theirs = (({ items, like }) => [...items, ...like])(find(products, no));
    const names = reads.flatMap(({ left }) => left).filter(({ words, listed, name }) => listed && !shown.some((p) => has(reallyPrints(p, words, name), words))).filter(({ name }) => !orderParts(products, no).some((part) => list(part).length > 1 && list(part).at(-1) === list(name).join(" ") && find(products, part).known)).map((one) => asPrinted(one, theirs));
    return { ...got, text, items, like, whole: false, known: false, refused: true, left: shown.length > 0 ? [...new Set([...names, ...got.left])] : [], none: shown.length === 0, unsure: got.unsure || unsure === true };
  }
  return undefined;
}
/** Rows that print no flavor, where the same thing also comes flavored. */
const PRINTED_PLAIN = new Set("t-grand-assam-pure-water lays-potato-chips tasters-choice-instant-coffee anchor-full-cream-milk-powder carnation-evaporated-milk anchor-uht-milk anchor-milk-small-carton coffee-mate-powder-creamer anchor-food-professionals-cream-cheese-traditional-style t-grand-assam-black-tea quaker-old-fashioned-oats".split(" "));
const SCENTS = /lavender|\blime|orange|lemon|citrus|blossom|spring|fresh|breeze|cherry|ginger|coconut|floral|scent/i;
/** "Water no flavor", "laundry detergent no scent": the one line is looked up by itself, and the rest of the order as it stands. */
function withoutFlavorOrScent(products: readonly Product[], text: string): Found | undefined {
  const about = NO_SCENT.test(text) ? NO_SCENT : NO_FLAVOR.test(text) ? NO_FLAVOR : undefined;
  if (!about || /allerg|allerj|alerg|sensitiv|eczema|asthma|rash|itch|react|halal|kosher|vegan|diabet/i.test(text)) return undefined;
  // "No gum or plain chips", "everything except original coffee": it's on the list of what they don't want.
  const before = text.slice(0, text.search(about));
  if (/(?<!\p{L})(?:everything|anything|all|except|besides)(?!\p{L})/iu.test(before) || saysNo(before.split(/[,;.\n]|(?<!\p{L})(?:just|only|but|need|want|send|get)(?!\p{L})/iu).at(-1) ?? "")) return undefined;
  const phrase = new RegExp(about.source, "giu");
  const lines = orderParts(products, text.replace(new RegExp(String.raw`\s*[,(]\s*(?=(?:${about.source}))`, "giu"), " ").replace(/\)/g, " "));
  const [said, rest] = [lines.filter((line) => about.test(line)), lines.filter((line) => !about.test(line))];
  if (said.length === 0) return undefined;
  const others = rest.length > 0 ? find(products, rest.join(", ")) : undefined;
  const items: Product[] = [];
  const like: Product[] = [];
  let part: string | undefined;
  for (const line of said) {
    const thing = line.replace(phrase, " ").replace(/\s+/g, " ").replace(/^[\s,]+|[\s,]+$/g, "");
    if (!/\p{L}{3}/u.test(thing)) return undefined;
    // "Original BBQ sauce" is how that one is printed.
    const printed = about === NO_FLAVOR && !saysNo(line) ? findPlain(products, line) : undefined;
    if (printed?.whole && printed.items.length > 0) {
      items.push(...printed.items);
      continue;
    }
    const got = find(products, thing);
    if (got.untold || got.unsure) return undefined;
    const rows = [...got.items, ...got.like];
    if (rows.length === 0) return lines.length === 1 ? { ...got, text } : undefined;
    const plain = about === NO_FLAVOR ? rows.filter(({ id }) => PRINTED_PLAIN.has(id)) : [];
    if (plain.length > 0) items.push(...plain);
    else {
      like.push(...(about === NO_SCENT ? rows.filter((p) => !SCENTS.test([p.name, ...(p.kinds ?? [])].join(" "))) : rows));
      part ??= about.exec(line)?.[0];
    }
  }
  const reads = saysNo(rest.join(", ")) ? [refusals(products, respell(products, asSaid(rest.join(", "))))] : [];
  const mine = lessThese(reads, items);
  const all = [...new Map([...mine, ...(others?.items ?? [])].map((p) => [p.id, p])).values()];
  const close = [...new Map([...lessThese(reads, like), ...(others?.like ?? [])].map((p) => [p.id, p])).values()].filter((p) => !all.some(({ id }) => id === p.id));
  if (others?.untold || (all.length + close.length === 0 && !part)) return undefined;
  return { ...(others ?? EMPTY), text, items: all, like: close, whole: part === undefined && close.length === 0 && (others?.whole ?? true) && (others?.missing.length ?? 0) === 0, untold: false, known: false, ...(part && { part }) };
}

const BROAD = /^(?:(?:hot |dry |frozen |cleaning |personal )?(?:cereals?|snacks?|drinks?|beverages?|condiments?|sauces?|meats?|foods?|meals?|desserts?|toiletries|supplies|care|pasta))$/i;
/** Two names for the same thing: "no crisps, just chips" can't be answered with either. */
const SAME = ["chips/crisps/potato crisps", "candy/candies/sweets", "sauces/condiments", "drinks/beverages", "creamer/coffee creamer/coffee whitener/whitener", "hand soap/handsoap/hand wash/handwash", "baby formula/infant formula/formula/formula milk/baby milk", "baby food/infant food", "baby snacks/infant snacks", "detergent/laundry detergent/laundry soap/washing detergent", "milk/gatas/leche", "macadamias/mac nuts/macadamia nuts/nuts", "popsicles/ice pops/fruit bars/frozen fruit bars", "dish soap/dish liquid/dishwashing liquid/dish detergent/dishwashing soap", "body wash/bodywash/shower gel", "butter sheets/lamination butter/laminating butter", "gum/chewing gum/bubble gum", "ketchup/catsup/ketsup/tomato ketchup", "oats/oatmeal", "water/bottled water/drinking water", "juice/fruit juice", "coffee/kape", "noodles/pasta", "ice cream/frozen dairy dessert", "cheese/keso"].map((names) => names.split("/").map((name) => list(name).join(" ")));
const oneThing = (a: string, b: string) => {
  const [one, other] = [a, b].map((name) => list(name.replace(AMOUNT, " ").replace(/^\s*\d+\s+|\s+(?:please|pls|instead|only)\s*$/gi, "")).join(" "));
  return one === other || SAME.some((names) => names.includes(one ?? "") && names.includes(other ?? ""));
};
/** "No condiments, just ketchup" is one kind of the other, so it's the one they want. "No oats, just oatmeal" is one thing by two names, so it shows nothing. */
function justOne(products: readonly Product[], text: string): Found | undefined {
  const { yes, no } = JUST_ONE.exec(text)?.groups ?? {};
  if (!yes || !no || saysNo(yes) || saysNo(no) || mayBeInside(text, no)) return undefined;
  const rowsFor = (name: string) => {
    const own = products.filter((p) => list(p.brand).join(" ") === list(name).join(" "));
    const got = find(products, name);
    return got.unsure || got.untold ? undefined : { ...got, ...(own.length > 0 && { items: own, like: [] }) };
  };
  if (oneThing(yes, no)) return { ...EMPTY, text, refused: true };
  const theirs = rowsFor(no);
  const rest = theirs ? [...theirs.items, ...theirs.like].map(({ id }) => id) : [];
  const parts = orderParts(products, yes);
  // "Drumstick" by itself is also a cut of chicken, so the order reader drops it.
  const each = (parts.length > 1 ? parts : [yes]).map(rowsFor);
  if (rest.length === 0 || each.length === 0) return undefined;
  let [within, close] = [false, false];
  for (const one of each) {
    if (!one) return undefined;
    const mine = [...one.items, ...one.like];
    const shared = mine.filter(({ id }) => rest.includes(id)).length;
    if (mine.length === 0 || (shared > 0 && shared < mine.length)) return undefined;
    // Oats are the one cereal here, and still only one kind of it.
    if (shared === rest.length && !(BROAD.test(no.trim()) && !BROAD.test(yes.trim()))) return { ...EMPTY, text, refused: true };
    // Nothing in common is two different things, and that "no" is read as any other.
    within ||= shared > 0;
    close ||= one.items.length === 0;
  }
  // "No snacks only cookies": the nearest we have, when nothing else reads it.
  if (!within) {
    const plain = close ? (oneNotOther(products, text) ?? findPlain(products, text)) : undefined;
    if (!plain || plain.items.length + plain.like.length > 0) return undefined;
  }
  const all = (key: "items" | "like") => [...new Map(each.flatMap((one) => one?.[key] ?? []).map((p) => [p.id, p])).values()];
  return { ...EMPTY, text, items: all("items"), like: all("like"), refused: true, whole: all("like").length === 0 };
}
/** "Hot sauce, no chips": what's closest to the one, without the other. */
function withClosest(products: readonly Product[], text: string, got: Found): Found {
  if (!got.refused || got.untold || got.unsure || got.items.length + got.like.length + got.missing.length > 0) return got;
  const { yes, no } = WITHOUT.exec(text)?.groups ?? JUST_ONE.exec(text)?.groups ?? {};
  // "What do you have, no ketchup no gum" turns down more than one thing, and wants nothing by name.
  if (!yes || !no || saysNo(yes) || saysNo(no) || orderParts(products, no).length !== 1 || cantEat(no) || !namesOurs(products, no)) return got;
  const near = find(products, yes);
  if (near.browse) return got;
  if (near.known) return { ...near, text };
  const reads = offOrder(products, no);
  if (!reads || near.untold || near.unsure || near.refused) return got;
  const [items, like] = [lessThese(reads, near.items), lessThese(reads, near.like)];
  return items.length + like.length > 0 ? { ...near, text, items, like, whole: false, known: false, refused: true } : got;
}
/** "Juice, no 1 L": a size they turn down goes, wherever the row prints it. */
function withoutSizes(text: string, got: Found): Found {
  const same = (size: string) => size.toLowerCase().replace(/\s+/g, "").replace(/(?:liters?|litres?|ltrs?)$/, "l").replace(/(?:ounces?)$/, "oz");
  const sizes = [...text.matchAll(/(?<!\p{L})(?:no|not|without|minus|except)\s+(?:the\s+|any\s+)?(\d+(?:\.\d+)?\s*(?:ml|l|liters?|litres?|ltrs?|oz|ounces?|g|kg|lbs?))(?!\p{L})/giu)].map(([, size = ""]) => same(size));
  if (sizes.length === 0 || got.items.length + got.like.length === 0) return got;
  const keeps = (p: Product) => ![...(p.pack ?? "").matchAll(/\d+(?:\.\d+)?\s*(?:ml|l|oz|g|kg|lb)\b/gi)].some(([size]) => sizes.includes(same(size)));
  const [items, like] = [got.items.filter(keeps), got.like.filter(keeps)];
  return items.length + like.length > 0 ? { ...got, items, like } : { ...EMPTY, text, untold: true, refused: true };
}
export function find(products: readonly Product[], query: string): Found {
  const text = query.trim();
  const off = eightySix(text);
  if (off) {
    const got = off.yes ? find(products, off.yes) : EMPTY;
    const reads = offOrder(products, off.no);
    if (!off.yes || !reads || got.untold || got.unsure) return { ...EMPTY, text, refused: true };
    return { ...got, text, items: lessThese(reads, got.items), like: lessThese(reads, got.like), whole: false, refused: true };
  }
  const swap = swapped(text);
  const found_ = SWAP.exec(swap)?.[0] ?? "";
  const clause = /(?<!\p{L})(?:no|not|without|except|minus|skip)(?!\p{L})/iu.test(found_) ? "" : found_;
  // "2 cs gum, swap oats in for the ketchup": the swap by itself, and the rest of the order as it stands.
  const others = clause ? swap.replace(clause, ", ").replace(/^(?:\s|[,;.]|(?:and|please|pls)(?!\p{L}))+|(?:\s|[,;.!]|(?<!\p{L})(?:and|please|pls))+$/giu, "") : "";
  if (/\p{L}{3}/u.test(others) && !saysNo(others) && !/^(?:this|next|today|tomorrow|thanks?)(?!\p{L})/iu.test(others)) {
    const [one, two] = [find(products, clause), find(products, others)];
    const reads = offOrder(products, /\s(.+?)\s+for\s/i.exec(clause)?.[1] ?? "");
    if (reads && one.refused && !one.unsure && !one.untold && !two.unsure && !two.untold && !two.refused && one.items.length + one.like.length > 0) {
      const both = (key: "items" | "like") => [...new Map([...lessThese(reads, two[key]), ...one[key]].map((p) => [p.id, p])).values()];
      const items = both("items");
      return { ...one, text, items, like: both("like").filter(({ id }) => !items.some((p) => p.id === id)), missing: two.missing, whole: false };
    }
  }
  if (swap !== text) return { ...find(products, swap), text };
  const fresh = text.replace(NEVER_FROZEN, "");
  if (fresh !== text && /\p{L}{3}/u.test(fresh) && !saysNo(fresh)) {
    const got = find(products, fresh);
    if (got.items.length + got.like.length > 0) return { ...got, text, whole: false, part: (NEVER_FROZEN.exec(text)?.[0] ?? "").replace(/^[\s,]+|[\s.!]+$/g, "") };
  }
  // "4 cs ketchup no subs for Tumon Cafe Friday": who it's for comes after the thing.
  const [named_ = ""] = text.split(NO_SUBSTITUTES);
  const exactly = /\p{L}{3}/u.test(named_) ? named_ : text.replace(NO_SUBSTITUTES, "");
  if (exactly !== text && /\p{L}{3}/u.test(exactly)) {
    const got = find(products, exactly);
    if (got.unsure || got.untold || got.refused || got.service) return { ...got, text };
    return got.items.length > 0 ? { ...got, text, like: [], whole: got.missing.length === 0 } : { ...EMPTY, text, known: true };
  }
  if (NO_SWAPPING.test(text)) return { ...EMPTY, text, untold: true, refused: true };
  for (const bare of [withoutPaper(text), runningOut(text), whyNo(text), plainWords(text), otherThan(text), saysNo(text) || bothOf(text) ? text : text.replace(/(?<=\p{L}{3})\s+too(?=[\s.!?]*$)/iu, ""), saysNo(NOTE.exec(text)?.[0] ?? "") ? text : text.replace(NOTE, ""), text.search(PACKING) < 0 ? text : text.replace(PACKING, " ").replace(/^[\s,;.]*(?:just |only )?|[\s,;]+$/g, "")]) {
    if (bare === text || !/\p{L}{3}/u.test(bare)) continue;
    const got = find(products, bare);
    if (got.items.length + got.like.length > 0 || (got.refused && !got.untold) || got.known) return { ...got, text };
  }
  const both = MEDICAL.test(text) ? undefined : bothOf(text);
  if (both && !saysNo(both.a) && !saysNo(both.b)) {
    const [one, other] = [find(products, both.a), find(products, both.b)];
    if ([one, other].every((got) => got.items.length + got.like.length > 0 && !got.unsure && !got.untold && !got.refused)) return { ...find(products, `${both.a}, ${both.b}`), text };
  }
  const { yes: ours, no: theirs } = eithers(text)[0] ?? notThis(text) ?? {};
  if (ours && theirs && list(ours).join(" ") !== list(theirs).join(" ") && oneThing(ours, theirs) && !/\d/.test(text)) return { ...EMPTY, text, refused: true };
  const one = justOne(products, text);
  if (one) return one;
  const split = oneNotOther(products, text) ?? withoutFlavorOrScent(products, text);
  if (split) return split;
  const [, first, second, rest] = ONLY_THESE.exec(text) ?? [];
  const only = (first ?? second)?.trim();
  if (only && rest && !saysNo(rest)) {
    const names = list(only).join(" ");
    const brands = new Set(products.map((p) => p.brand).filter((brand) => [brand, ...familyOf(brand)].some((name) => list(name).join(" ") === names)));
    const thing = brands.size === 0 && products.some((p) => p.is.some((name) => list(name).join(" ") === names));
    const lines = orderParts(products, rest);
    // A brand's line has to be that thing as well: "Lay's only: chips, ketchup" has no ketchup.
    const each = lines.map((part) => find(products, brands.size > 0 ? part : thing ? `${part} ${only}` : `${only} ${part.replace(AMOUNT, " ").trim()}`));
    const fits = (p: Product) => brands.size === 0 || brands.has(p.brand);
    const items = [...new Map(each.flatMap((got) => got.items.filter(fits)).map((p) => [p.id, p])).values()];
    const like = [...new Map(each.flatMap((got) => (got.items.some(fits) ? [] : got.like.filter(fits))).map((p) => [p.id, p])).values()].filter((p) => !items.some(({ id }) => id === p.id));
    const none = lines.filter((_, at) => ![...(each[at]?.items ?? []), ...(each[at]?.like ?? [])].some(fits));
    if (items.length + like.length > 0) return { ...EMPTY, text, items, like, missing: none, whole: none.length === 0 && like.length === 0 };
  }
  // "No 1 L whipping cream, just small carton": the same thing, the other way it comes.
  const [, not = "", instead = ""] = /^\s*no (?:the )?([^,;.!?\n]+?)\s*,\s*(?:just|only)\s+(?:the )?([^,;.!?\n]+?)[\s.!]*$/i.exec(text) ?? [];
  if (not && instead) {
    const words = not.split(/\s+/);
    const isThing = (some: string) => products.some((p) => p.is.some((name) => list(name).join(" ") === list(some).join(" ")));
    const at = words.findIndex((_, k) => isThing(words.slice(k).join(" ")));
    if (at > 0 && !list(instead).some((_, k, all) => all.slice(k).some((__, m) => isThing(all.slice(k, k + m + 1).join(" "))))) {
      const got = findPlain(products, `${instead} ${words.slice(at).join(" ")}`);
      const gone = list(words.slice(0, at).join(" "));
      const rows = [...got.items, ...got.like].map((p) => { const kinds = p.kinds?.filter((kind) => list(instead).every((w) => list(kind).includes(w))); return kinds && kinds.length > 0 ? { ...p, kinds } : p; }).filter((p) => !p.kinds || p.kinds.some((kind) => !has(list(kind), gone))).filter((p) => has(printedWords(p), list(instead)) && !has(list(p.name), gone));
      if (rows.length > 0) return { ...EMPTY, text, items: rows, refused: true };
    }
  }
  if (IN_IT.test(text)) return { ...EMPTY, text, untold: true, refused: true };
  const plainer = withoutElse(products, text).replace(LOOKS, "");
  if (plainer !== text && /\p{L}{3}/u.test(plainer)) {
    const got = find(products, plainer);
    const looks = withoutElse(products, text) !== plainer;
    if (!got.untold) return looks ? { ...got, text, items: [], like: [...got.items, ...got.like], whole: false, part: (text.match(LOOKS)?.[0] ?? "").replace(/^[\s,]*(?:but )?/i, "") } : { ...got, text };
  }
  const got = withoutSizes(text, withClosest(products, text, findPlain(products, text)));
  // "Cookies, no gum": only a piece without a "no", or what stands before it, is an order.
  const wanted = text.split(/(?<=[,;.\n])/).some((piece) => {
    const no = saysNo(piece) ? piece.search(/(?<!\p{L})(?:no|not|don['’]?t|without|minus|except|exclude|but|skip|hold|cancel|drop|remove|leave)(?!\p{L})/iu) : piece.length;
    return COOKIES.test(piece.slice(0, Math.max(0, no)));
  });
  if (!wanted || got.untold || got.unsure || [...got.items, ...got.like].some((p) => /cookie sandwich/i.test(p.name))) return got;
  return { ...got, whole: false, known: false, like: [...got.like, ...lessThese(saysNo(text) ? [refusals(products, respell(products, asSaid(text)))] : [], products.filter((p) => /cookie sandwich/i.test(p.name)))], missing: got.missing.filter((name) => list(name.replace(AMOUNT, " ")).join(" ") !== "cookie") };
}
function findPlain(products: readonly Product[], query: string): Found {
  const text = query.trim();
  // "Peanut but" is halfway to peanut butter, not the start of a "but".
  const typed = eitherOne(products, asSaid(withoutManners(oneOfEach(withoutName(products, text)))));
  const said = respell(products, typed);
  const salted = said.replace(NO_SALT, "unsalted");
  const plainer = salted === said || MEDICAL.test(said) ? undefined : reading(products, salted);
  const read = tidy(plainer?.whole ? { ...plainer, refused: true } : reading(products, said));
  // "Open today" is a question about today.
  const service = read.service ?? (typed.startsWith(text) || read.items.length + read.like.length > 0 ? undefined : serviceIn(text));
  const found = service ? { ...read, service } : { ...read };
  // "Honey x2": named in their words, not with the "cs" we put there to look.
  found.missing = found.missing.map((name) => (text.includes(name) ? name : name.replace(/(?:^|\s+)\d{1,3} cs(?=\s|$)/g, "").trim() || name)).sort((a, b) => text.indexOf(a) - text.indexOf(b));
  if (said === synonym(typed)) return { ...found, text };
  // A diet or an allergy is read in their own spelling too.
  if (!found.untold && found.items.length + found.like.length > 0 && dietRequest(typed, printedFoods(products)) && !dietRequest(said, printedFoods(products))) return { ...EMPTY, text, untold: true, refused: true };
  return { ...found, text, whole: false, respelled: found.items.length + found.like.length > 0 };
}

function reading(products: readonly Product[], typed: string): Found {
  const { foods, names } = printedFoods(products);
  const text = ranOut(typed);
  const plain = text.replace(/\bnon ?dairy\b/gi, "non-dairy");
  // Beside a milk of ours, low fat is the kind, as full cream is. By itself, or beside anything else, it may be a diet.
  const milky = MILKS.test(plain) && !MEDICAL.test(plain) && !DIETING.test(plain);
  const ownKind = (words_: string) => (milky ? words_.replace(LOW_FAT, "full cream") : words_);
  const reads = (words_: string) => dietRequest(ownKind(words_), { names, isFood: (word) => foods.has(word) });
  const read = refusals(products, plain);
  // The kit knows the "no" that rules nothing out: "chocolate that won't melt", "the brand doesn't matter", "we have no ketchup left".
  const softened = withoutHarmless(ownKind(plain));
  const times = (typed: string, name: string) => typed.toLowerCase().split(name.toLowerCase()).length;
  const harmless =
    read.said.length > 0 && !read.maybe &&
    !refuses(plain, names) &&
    // The kit's phrase took the thing with it ("we have no ketchup left"), or what follows the "no" isn't a thing at all ("won't melt").
    read.left.every(({ name }) => times(softened, ownKind(name)) < times(ownKind(plain), ownKind(name)) || (/^\p{Ll}+$/u.test(name) && !ownWords(products).has(name) && read.said.every((word) => /^(?:dont|doesnt|wont)$/.test(word))));
  const { rest, left: refused, unread, health, allow, all, maybe } = harmless ? refusals(products, "") : read;
  const ruled = refused.length > 0 || maybe;
  const service = serviceIn(text);
  const nothing: Found = { ...EMPTY, text, untold: true, refused: true, ...(service && { service }) };
  const diet = reads(harmless ? softened : plain);
  // None of our products prints a claim such as halal, vegan or nut free, so there is nothing to list. A guess could hurt someone.
  if (health || (diet && (diet.kind !== "avoid" || !ruled || MEDICAL.test(plain))) || (!ruled && reads(aboutContents(products, harmless ? softened : plain)))) return nothing;
  // A "no" we can't place could be about any row, so none is shown.
  if (unread.length > 0 || refuses(ruled ? rest : text, names) || (ruled && reads(rest))) return nothing;
  // "Doritos, not mine": what they said no to is an everyday word, not a thing, so it may be about the Doritos.
  const odd = NEVER_MINE.test(text) || refused.some(({ name: said, listed }) => !listed && /^\p{Ll}+$/u.test(said) && !ownWords(products).has(said) && !OTHER.has(said) && dietRequest(`no ${said}`) === null && unsureWords(said, () => false).length === 0);
  const asked = ruled ? rest.replace(/\b(?:yes|yeah|yep|ok|okay|s[ií]|fine|more(?! bars))(?!\p{L})/giu, " ").replace(/^[\s,.;:&]+|(?:[\s,.;:&]|\b(?:but|and|or|just|ones?)\b)+$/gi, "") : text;
  const only = /\b(?:only|just|strictly)\b/i.test(asked);
  /** The last gate: every row, whatever brought it here. */
  const gate = (found: Found, whole = false): Found | undefined => {
    const inside = new Set<string>();
    const kept = (some: Product[]) =>
      some.flatMap((p) => {
        const row = allow(p);
        if (row === "inside") inside.add(p.group);
        if (typeof row === "string") return [];
        return only ? justThat(row, asked) : row;
      });
    const items = kept(found.items);
    const like = only && items.length > 0 ? [] : kept(found.like);
    const shown = [...items, ...like];
    // "Pizza, no cheese": the cheese could be in all of them, and a row can't say.
    // In an order for several things, one of them dropped for that would look like it was forgotten.
    // Breakfast without the coffee is still breakfast.
    if (inside.size > 0 && (shown.length === 0 || (!whole && orderParts(products, asked).length > 1 && [...inside].some((group) => !shown.some((p) => p.group === group))))) return undefined;
    // Named only when it's something we list and nothing on screen is it.
    const left = refused.filter(({ words, listed, name }) => listed && !NEVER_MINE.test(text) && !shown.some((p) => has(reallyPrints(p, words, name), words)));
    return { ...found, text, items, like, left: shown.length > 0 ? [...new Set(left.map((one) => asPrinted(one, [...found.items, ...found.like])))] : [], food: left.some(({ food }) => food) && shown.some((p) => p.hour !== "after-closing"), none: shown.length === 0 && found.items.length + found.like.length > 0 };
  };
  const sure = (found: Found): Found => {
    if (found.items.length + found.like.length === 0 || (!odd && plainly(products, asked, found.started))) return found;
    // Copied off one of our own rows, comma and all.
    if (!odd && [...found.items, ...found.like].some((p) => list(asked).every((word) => printedWords(p).includes(word)))) return found;
    // Tapping "Show what we matched" lists only the parts that read plainly by themselves.
    const names_ = (part: string) => (({ items, like }) => items.length + like.length > 0)(look(products, part));
    const lines = orderParts(products, text);
    const shown = odd ? [] : partsToShow(lines, names_, knowsFor(products, text, found.started), text);
    const clear = shown.flatMap((part) => (({ items, like }) => [...items, ...like])(look(products, part)));
    const may = (some: Product[]) => some.filter((p) => clear.some(({ id }) => id === p.id));
    const [items, like] = [may(found.items), may(found.like)];
    // "Can I return expired chips" is for them to answer, and nothing on the list does.
    // Every line that isn't shown is named, unless it's one they turned down.
    const dropped = items.length + like.length === 0 ? [] : lines.filter((part) => !shown.includes(part) && refusals(products, part).said.length === 0);
    return { ...found, items, like, missing: [...found.missing, ...dropped.map((part) => (part.split(/\s+/).length > 5 ? part : nameOf(part)))], unsure: !found.service || items.length + like.length > 0, whole: false };
  };
  const wants = /[\p{L}\p{N}]/u.test(asked.replace(CHATTER, " ").replace(/\b(?:any|every|all)(?:thing|one)?\b/gi, " "));
  const whole = (all && !wants) || /^\W*(?:all(?: of (?:it|them|the list))?|everything(?: on the list| you have)?|the (?:whole|full|entire) (?:list|lot|range))\W*$/i.test(asked);
  const listing = browsing(products, whole && ruled ? "everything" : asked);
  // "Breakfast items, skip the coffee" is the rest of breakfast. Everything we list, less one thing, has to be asked for in those words.
  const browsed = !ruled || all || whole || !listing?.browse ? listing : undefined;
  const seen = browsed ?? look(products, ruled && !wants ? "" : asked);
  if (!ruled) return browsed ?? sure(only ? (gate(drumsticks(products, seen)) ?? nothing) : drumsticks(products, seen));
  const found = gate({ ...drumsticks(products, seen), whole: false, known: false, refused: true }, Boolean(browsed));
  return found ? (browsed ? found : sure(found)) : nothing;
}

/** "Unsalted macadamias": the jar comes in two kinds, and only one is that. */
function unsaltedOnly(p: Product): Product {
  const kinds = p.kinds?.filter((kind) => !/(?<!un)salt/i.test(kind));
  return kinds && kinds.length > 0 && kinds.length < (p.kinds ?? []).length ? { ...p, kinds } : p;
}
/** Who it's for and when, after a thing: "trays of eggs for our hotel by Friday". */
const FOR_WHOM = new RegExp(String.raw`(?:^|\s+)(?:for|by|to|at|on|before|until|from|in)\s+(?:(?:our|my|the|a|an|this|next|your)\s+)*(?:[\p{L}’']+\s+)?(?:hotels?|restaurants?|stores?|shops?|caf[eé]s?|kitchens?|bakery|office|school|party|event|wedding|fiesta|weekend|week|month|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|today|tomorrow|tonight|guam|saipan|tinian|rota)(?!\p{L})`, "giu");
/** The parts that found nothing, each once, by its own name. */
function tidy(found: Found): Found {
  const unsalted = /\bunsalted\b/i.test(found.text) ? { items: found.items.map(unsaltedOnly), like: found.like.map(unsaltedOnly) } : {};
  const named = new Map<string, string>();
  for (const part of found.missing) {
    const name = part.replace(FOR_WHOM, " ").replace(/\s+/g, " ").replace(/^[\s\p{P}]+|[\s,.;:!?–—-]+$/gu, "");
    const key = list(name.replace(AMOUNT, " ").replace(SIZE, " ")).filter((w) => !SMALL.has(w) && !/^(?:\d+|x\d+|tray|dozen|bag|box|pack|sack|bottle|jar|carton)$/.test(w)).join(" ");
    // "Hotel" and "delivery" are about the order.
    if (/^(?:tho|though|lol|ok|anymore|any more)$/i.test(name)) continue;
    // "Stores are all out" is talk: a whole sentence, and nothing in it to buy.
    if (/\b(?:is|are|was|were)\b/i.test(name) && !key.split(" ").some((w) => FOODS.has(w) || OTHER.has(w))) continue;
    if (!key || onlyOrder(name) || !/\p{L}/u.test(name.replace(ORDER, " ").replace(CHATTER, " "))) continue;
    if (!named.has(key)) named.set(key, name);
  }
  // "Sugar and cups": cups to buy, not the cups something comes in.
  if (found.items.length + found.like.length > 0 && /(?:,|&|\n|\band)\s*cups\s*(?:$|[,.\n&]|and\b)/i.test(found.text) && !named.has("cup")) named.set("cup", "cups");
  return { ...found, ...unsalted, missing: [...named.values()] };
}

/** "Rocky" is Rocky Road on the row it came off, so that is what it's called. Something no one kind is called stays in their words. */
function asPrinted({ name, words, kindsOf }: Left, before: Product[]): string {
  const kinds = [...new Set(before.flatMap(kindsOf))];
  // "Coffee" is more than the Iced Coffee it came off, so only the start of a name is made whole.
  const starts = kinds.length === 1 && list(kinds[0] ?? "").slice(0, words.length).join(" ") === words.join(" ") ? kinds[0] : undefined;
  return kinds.find((kind) => list(kind).join(" ") === words.join(" ")) ?? starts ?? name;
}

const EMPTY: Found = { text: "", items: [], like: [], respelled: false, started: false, whole: false, untold: false, unsure: false, known: false, refused: false, left: [], food: false, none: false, browse: false, tool: false, missing: [] };

/** "Mauna Loa, unsalted only": of the kinds a row comes in, just the ones they named. */
function justThat(p: Product, text: string): Product {
  const said = list(text);
  const kinds = (p.kinds ?? []).filter((kind) => has(said, list(kind)));
  return kinds.length > 0 && kinds.length < (p.kinds ?? []).length ? { ...p, kinds } : p;
}

/** "What do you carry", "the full list": all of it. "Breakfast items": that hour of the day. */
const LIST = "(?:menu|catalog(?:ue)?|everything|lists?|line ?up|selection|inventory|range|products?|items?|things|stuff|brands?|goods|assortment|offerings?)";
const WHOLE_LIST = [
  new RegExp(`^(?:(?:can|could|may) (?:i|we|you) |(?:do|did) (?:you|u) have |i (?:want|need) to |(?:i|we)(?: would|d)? (?:like|want|need)(?: to)? |let me |please |pls |just )*(?:(?:see|get|have|show|send|give|browse|view|look at|check(?: out)?) )?(?:(?:me|us) )?(?:(?:your|ur|the|a|an|all|of|mbi|mbis|full|whole|entire|complete|current|product|item|food|wholesale) )*${LIST}(?: (?:menu|catalog(?:ue)?|list|line ?up))?(?: (?:you|u|yall|you guys)(?: (?:have|carry|sell|stock|got|offer))?)?(?: please| pls)?$`),
  new RegExp(`^(?:so |and |hi |hello )*(?:what|which)(?: all| else| other| kinds? of| types? of| sorts? of)*(?: ${LIST}| foods?| flavou?rs?)?(?: (?:do|does|can|are|is|r))? (?:you|u|yall|mbi|they|you guys|i|we)(?: guys| all)?(?: (?:have|carry|sell|stock|got|offer|distribute|supply|selling|get|buy|order))?(?: (?:here|there|from you|in stock|available))*$`),
  /^(?:whats|what is|what) (?:available|in stock|on (?:the|your) (?:list|menu)|for sale|all there|there)$/,
];
const HOUR_OF = new Map(Object.entries({ "before dawn": "before-dawn", baker: "before-dawn", bakery: "before-dawn", breakfast: "breakfast", morning: "breakfast", brunch: "breakfast", lunch: "lunch", lunchtime: "lunch", noon: "lunch", afternoon: "afternoon", dinner: "dinner", supper: "dinner", "after closing": "after-closing", closing: "after-closing" }));
const HOUR_LIST = new RegExp(`^(?:(?:do|did|can|could) (?:you|u|i|we) (?:have|get|see) |(?:i|we) (?:want|need) |show me |whats? (?:do (?:you|u|yall|you guys|mbi) (?:have|carry|sell|stock|got|offer|recommend) |can (?:i|we|you) (?:get|order|buy|have|do|send) |should (?:i|we) (?:get|order|buy) |have you got |is (?:there )?|good )?|good |for )*(?:(?:any|your|the|some|all|good) )*(?:(?:${LIST}|foods?|ideas?|anything|something|supplies) (?:for|in) )?(?:(?:the|a|our) )*(${[...HOUR_OF.keys()].join("|")})(?: (?:${LIST}|foods?|ideas?|supplies|goods))*(?: please| pls)?$`);
function browsing(products: readonly Product[], text: string): Found | undefined {
  const said = text.toLowerCase().replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const id = HOUR_OF.get(said.match(HOUR_LIST)?.[1] ?? "");
  if (id) return { ...EMPTY, text, items: products.filter((p) => p.hour === id), whole: true };
  return WHOLE_LIST.some((asks) => asks.test(said)) ? { ...EMPTY, text, items: [...products], browse: true } : undefined;
}

/** "Drumsticks" are chicken legs as often as ice cream cones. Unless they say which, both are listed, the chicken first. */
function drumsticks(products: readonly Product[], found: Found): Found {
  if (!/\bdrum ?sticks?\b/i.test(found.text) || /nestl|ice ?cream|cones?\b|freezer|sundae|vanilla|caramel|chocolate|variety|cookies|dulce|\blil\b|\bdrums\b|\bbars?\b|flavou?r/i.test(found.text) || !found.items.some((p) => p.brand === "Drumstick")) return found;
  const poultry = products.filter((p) => p.id === "poultry" && !found.items.includes(p));
  return { ...found, items: [...poultry, ...found.items], like: found.like.filter((p) => !poultry.includes(p)) };
}

const serviceIn = (text: string) => {
  const plain = text.replace(/[-‐–]/g, " ").replace(/['’]/g, "");
  return SERVICE.find(([pattern]) => pattern.test(plain))?.[1];
};

/** More of what a Guam kitchen orders that we don't list. Only for saying so. */
const SORTS = new Set("rubber printer latex vinyl light school office copy scented plastic".split(" "));
const STAPLES = new Set(
  ("sriracha tabasco wasabi miso tempura panko mirin teriyaki hoisin adobo achote achiote finadene kelaguen patis bagoong longanisa tocino chorizo tamale taro cassava breadfruit banana lemon lime orange grape melon watermelon pineapple " +
    "mango coconut mushroom noodle saimin somen soba macaroni oatmeal cornstarch starch vinegar cumin paprika turmeric oregano thyme cayenne chili cinnamon nutmeg vanilla molasses stevia sweetener creamer sprinkle marshmallow " +
    "hummus tahini quinoa lentil couscous tater wonton shumai siomai lumpia pancit bihon canton spareribs rib steak veal goat duck turkey pastrami prosciutto bratwurst jerky eel octopus oyster mussel scallop uni " +
    "detergent softener battery shovel toothpick skewer apron hairnet mask thermometer foil parchment dog cat pet litter vitamin bulb lightbulb flashlight umbrella candle ink toner stapler filter flower supply").split(" "),
);
/** Makers people ask a wholesaler for that aren't on our list. Only for saying so. */
const BRANDS_ELSEWHERE = new Set(list(
  ("clorox tide pringles lysol windex pinesol bounty charmin scott kleenex downy gain bounce cascade dawn joy swiffer febreze glade raid ziploc glad hefty reynolds pampers huggies luvs dove olay nivea pantene suave herbal tresemme listerine crest sensodyne gillette dixie " +
    "coke cocacola pepsi sprite fanta drpepper mountaindew gatorade powerade redbull monster aquafina dasani evian fiji perrier nescafe folgers maxwell starbucks milo ovaltine tang koolaid lipton snapple arizona calpis pocari yakult " +
    "kelloggs cheerios kellogg pillsbury betty crocker hunts delmonte dole libbys campbells progresso knorr maggi kikkoman tabasco sriracha hellmanns kraft velveeta philadelphia sargento tillamook challenge landolakes darigold eden " +
    "spam hormel tyson foster perdue jimmydean oscar mayer hillshire ballpark johnsonville libby starkist bumblebee chickenofthesea " +
    "tostitos fritos ruffles funyuns takis ritz triscuit nabisco keebler goldfish planters bluediamond snickers twix mars skittles starburst haribo lindt ghirardelli toblerone nutella jif skippy smuckers welchs haagen breyers dreyers talenti barilla prego ragu nissin cupnoodles samyang shin indomie sapporo " +
    "tampax kotex oxiclean mrclean pod").replaceAll(/\b(?:always|joy|method|dial|bounce|gain|blue)\b/g, " "),
));
/** Kinds of rice and where a lobster is from. */
const SORTED = new Set("aa aaa jasmine basmati calrose sushi maine alaskan norwegian atlantic pacific sockeye vegetable canola sesame peanut soy live wild long grain sticky glutinous kikkoman cooking frying deep all purpose powder powdered ground sauce mix paste".split(" "));

const BRAND_OF_TWO = /\b(?:blue diamond|pine[ -]?sol|coca[ -]?cola|dr\.? pepper|mountain dew|red bull|kool[ -]?aid|del monte|land o['’]?lakes|jimmy dean|bumble ?bee|chicken of the sea|cup noodles|mr\.? clean)\b/gi;
/** "Eggs" and "2 cases of rice" are plain enough to say they aren't listed. "Harmon" isn't. */
function understood(text: string): boolean {
  const words = list(inEnglish(text.replace(BRAND_OF_TWO, (name) => name.replace(/\P{L}+/gu, "")).replace(DATE, " ").replace(CLOCK, " ").replace(SIZE, " ").replace(AMOUNT, " ").replace(CHATTER, " ").replace(ORDER, " ")));
  const says = words.filter((w) => !SMALL.has(w) && !CUT.has(w));
  const goods = (w: string) => BRANDS_ELSEWHERE.has(w) || OTHER.has(w) || STAPLES.has(w) || FOODS.has(w) || dietRequest(`no ${w}`) !== null;
  // "Jasmine rice", "cooking oil" and "live Maine lobster": one thing we don't list, and plain words about it.
  // "Rubber gloves", "printer paper": a goods word with what kind it is.
  if (says.length === 2 && goods(says[1] ?? "") && /^\p{L}{3,}$/u.test(says[0] ?? "") && SORTS.has(says[0] ?? "")) return true;
  return says.some(goods) && says.every((w) => goods(w) || /^\d+$/.test(w) || SORTED.has(w) || unsureWords(`${w} item`, () => false).length === 0);
}

/** "We ran out of ketchup again, can someone bring a box": in a long message, the things on our list that it names. */
function named(products: readonly Product[], text: string): Product[] {
  const words = list(text);
  // "What do you have, -1 L": a size turned down, which only the list of names can't see.
  if (words.length < 4 || words.length > MOST_WORDS || /(?:^|[\s,])non?[ -]?\d|(?:^|[\s,])-\s?\d/i.test(text)) return [];
  const got: Product[] = [];
  for (let from = 0; from < words.length; from++) {
    for (let size = Math.min(4, words.length - from); size > 0; size--) {
      const part = words.slice(from, from + size);
      // The milk in "dulce de leche" isn't one.
      if (words[from - 1] === "de" || part.some((w) => SMALL.has(w)) || HARDWARE.has(words[from + size] ?? "")) continue;
      const hits = findOne(products, part.join(" "));
      if (hits.respelled || hits.started || hits.items.length === 0) continue;
      got.push(...hits.items);
      from += size - 1;
      break;
    }
  }
  return [...new Set(got)];
}

/** A fiesta is a party before it's a brand of pasta, and "a party of 60" isn't a party-size lasagna. */
const withoutOccasions = (text: string) =>
  text
    .replace(/\b(?:(?:for|at|to|before|after|by|during|our|my|the|a|this|next|village|town|church|school|family|big|annual) )+fiestas?\b(?! (?:brand|pasta|spag|mac|elbow|sauce|sweet|noodle))/gi, " ")
    .replace(/\bfiestas?(?= (?:this|next|on|in|at|for|weekend|food|party|season|table|tomorrow|today|tonight|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b)/gi, " ")
    .replace(/\bpart(?:y|ies) (?=(?:of|for|this|next|on|at|tomorrow|today|tonight)\b)|\b(?:for|at|having|hosting|throwing|our|my|the|a|big|birthday|class|office|beach) party\b(?! (?:size|pack))/gi, " ");

/** The last word may still be on its way: "ice cr", "orange j", "ke". What it could become, never a guess at a whole word. */
function complete(products: readonly Product[], text: string): Product[] {
  const typed = text.toLowerCase().replace(/['’]/g, "").replace(CHATTER, " ").replace(ORDER, " ").trim();
  const words = typed.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const last = words.at(-1) ?? "";
  if (!/\p{L}$/u.test(text) || words.length > 5 || !/^\p{L}+$/u.test(last)) return [];
  const before = list(words.slice(0, -1).join(" "));
  // "Rice" and "eggs" are whole words for things we don't list. "Ice" by itself is hardly ever the end.
  if (before.length === 0 && last !== "ice" && (OTHER.has(last) || SMALL.has(last) || NOT_A_SLIP.has(last) || CUT.has(last) || (last.length > 1 && unsureWords(`${last} item`, () => false).length === 0))) return [];
  // "Baking powder" ends in a whole word, so nothing more is coming.
  if (before.length > 0 && (OTHER.has(last) || FOODS.has(last) || CUT.has(last) || WHICH.has(last) || products.some((p) => [...printedWords(p), ...p.is.flatMap((name) => list(name))].includes(last)))) return [];
  // A flavor only opens the list while the word is still unfinished: "ora" may be orange, but "ice" isn't "iced coffee".
  const unfinished = !products.some((p) => p.is.some((name) => list(name).includes(last)));
  const phrases = (p: Product) =>
    [p.brand, p.name, `${p.brand} ${p.name}`, ...p.is, ...(unfinished ? (p.kinds ?? []) : [])].map((name) => ` ${name.toLowerCase().normalize("NFD").replace(/\p{M}|['’]/gu, "")}`);
  const start = ` ${typed}`;
  const opens = products.filter((p) => phrases(p).some((name) => (before.length > 0 ? name.includes(start) : name.startsWith(start))));
  if (opens.length > 0 || before.length === 0) return opens;
  return products.filter((p) => {
    const all = [...printedWords(p), ...p.is.flatMap((name) => list(name))];
    return before.every((w) => all.includes(w)) && all.some((w) => w.startsWith(last));
  });
}

/** "BBQ short ribs and chicken": everything they named is on screen, or named under "Also in your question". Nothing is dropped without a word. */
function overlooked(products: readonly Product[], found: Found, text: string): Found {
  if (found.browse || found.untold) return found;
  const nothing = found.items.length + found.like.length === 0;
  const segments = withoutPlaces(withoutOccasions(text)).replace(JOINED, "$1_$2").split(/[,;:?!\n&+]+|\s\/\s|\b(?:and|or|plus|with|n)\b/iu).map((part) => part.replace(/_/g, " and ").trim().replace(LEAD, "").replace(/\s(?:for|to|by|from|at|on)\s.*$/is, "").trim()).filter((part) => /\p{L}{3}/u.test(part));
  if (list(text).length < 2 || segments.length > 60 || (nothing && segments.length < 2)) return found;
  const things = new Set(products.flatMap((p) => p.is.map((name) => list(name).join(" "))).filter((name) => !AISLE.has(name)));
  const shown = new Set([...found.items, ...found.like]);
  const more: Product[] = [];
  const missing = [...found.missing];
  for (const segment of segments) {
    const words = list(segment);
    let named = false;
    // "Hot sauce" beside our ketchup: the word is ours, the thing isn't.
    let notOurs = false;
    for (let from = 0; from < words.length; from += 1) {
      for (let size = Math.min(4, words.length - from); size > 0; size -= 1) {
        const span = words.slice(from, from + size);
        const phrase = span.join(" ");
        // A flavor on the row counts when they named the row too: "Hot Pockets ham cheddar", not "Hot Pockets and cheddar".
        const covers = (p: Product) => has(printedWords(p), span) && (has(list(`${p.brand} ${p.name}`), span) || p.is.some((name) => list(name).join(" ") === phrase) || words.some((w) => !span.includes(w) && list(`${p.brand} ${p.name}`).includes(w)));
        if ((size > 1 || things.has(phrase)) && [...shown, ...more].some(covers)) {
          named = true;
          // "Palmolive dish soap" is one thing: "Palmolive dish" is on the row, and "dish soap" is what it is.
          let end = from + size;
          while (end < words.length && things.has(words.slice(end - 1, end + 1).join(" "))) end += 1;
          from = end - 1;
          break;
        }
        if (!things.has(phrase) && !BY_CUT.some(([cut]) => cut.test(phrase)) && !SPECIES.some(([species]) => species.test(phrase)) && !KINDS_OF.some(([kind]) => kind.has(phrase))) continue;
        // "Butter popcorn", "peanut butter" and the milk in "dulce de leche" are something else.
        notOurs ||= from > 0 && SORT.get(phrase)?.test(words[from - 1] ?? "") === true;
        if (HARDWARE.has(words[from + size] ?? "") || words[from - 1] === "de" || (phrase === "oat" && words[from + 1] === "milk") || SORT.get(phrase)?.test(words[from - 1] ?? " ")) break;
        const hits = findOne(products, phrase);
        const all = [...hits.items, ...hits.like];
        if (!all.some((p) => shown.has(p))) more.push(...all);
        named ||= all.length > 0;
        from += size - 1;
        break;
      }
    }
    // "Soy sauce" beside our BBQ sauce, or "napkins": a real thing nothing here is.
    const other = words.some((w) => OTHER.has(w) && !(w === "potato" && words.some((next) => next === "chip" || next === "crisp")) && !CONTAINER.test(w) && ![...shown, ...more].some((p) => [...printedWords(p), ...p.is.flatMap((name) => list(name))].includes(w) && !/^potato$/.test(w)));
    const goods = nameOf(segment);
    if (segments.length > 1 && (other || (notOurs && !named) || (words.some((w) => w === "potato") && !words.some((w) => w === "chip" || w === "crisp"))) && !missing.some((part) => part.toLowerCase().includes(goods.toLowerCase()) || goods.toLowerCase().includes(part.toLowerCase()))) missing.push(goods);
    else if (!named && segments.length > 1 && isGoods(goods) && words.some((w) => FOODS.has(w)) && !words.some((w) => [...shown, ...more].some((p) => [...printedWords(p), ...p.is.flatMap((name) => list(name))].includes(w))) && !missing.includes(goods)) missing.push(goods);
  }
  if (more.length === 0 && (nothing || missing.length === found.missing.length)) return found;
  // Nothing was read the first time, so these rows haven't been asked about yet: "great, ketchup ruined the party".
  if (nothing && !plainly(products, text, found.started)) return { ...found, missing, known: false, whole: false, unsure: true };
  return { ...found, like: [...new Set([...found.like, ...more])], missing, known: false, whole: false };
}
/** Words that say how a thing is packed or sold, not what it is. */
const CONTAINER = /^(?:party|hot|fresh|spring|ice|pan|can|box|bag|white|dark|jar|tub|pouch|carton|bottle|cup|bar|cone|tray|fruit|original|pure|premium|royal)$/;

/** Every heading on the list, and each half of one: "Canned", "Dishes and surfaces", "treats". */
const HEADINGS = new Map<string, string[]>();
for (const { name, groups } of KINDS) for (const [heading, under] of [[name, groups], ...groups.map((group) => [group, [group]])] as [string, string[]][]) HEADINGS.set(list(heading).join(" "), under);
for (const cold of ["cold drinks", "cold beverages"]) HEADINGS.set(list(cold).join(" "), ["Juice", "Cold tea and water"]);
const AND = new Set([...KINDS.flatMap(({ name, groups }) => [name, ...groups])].filter((name) => / and /.test(name)).map((name) => list(name).join(" ")));
const HALVES = new Map<string, string[]>();
for (const group of KINDS.flatMap(({ groups }) => groups)) for (const half of [...group.split(" and "), ...(group.endsWith("frozen treats") ? ["treats"] : [])]) HALVES.set(list(half).join(" "), [...(HALVES.get(list(half).join(" ")) ?? []), group]);

function look(products: readonly Product[], text: string, ending = true): Found {
  const got = lookFor(products, text, ending);
  const said = list(text.replace(CHATTER, " ").replace(ORDER, " ")).filter((w) => !SMALL.has(w) && !/^(?:item|section|stuff|goods|range)$/.test(w)).join(" ");
  const under = (groups: string[] | undefined) => (groups ? products.filter((p) => groups.includes(p.group)) : []);
  // What stands under a heading is found by that heading.
  // "Coffee creamer" is one thing, "coffee and creamer" is the heading.
  const heading = got.untold || (!/\band\b|[&,]/i.test(text) && AND.has(said)) ? [] : under(HEADINGS.get(said));
  if (heading.length > 0) return { ...got, items: [...new Set([...got.items, ...heading])], like: got.like.filter((p) => !heading.includes(p)), whole: true, known: false, started: false };
  if (got.untold || got.items.length + got.like.length > 0) return got;
  const like = under(HALVES.get(said));
  // The window calls them butter sheets for croissants.
  if (/^(?:frozen )?croissant(?: dough| pastry)?$/.test(said)) like.push(...products.filter((p) => p.is.includes("croissant butter")));
  // Ours come in a canister, and it's still oatmeal.
  if (/^(?:oat|oatmeal|cereal|porridge) cup$/.test(said)) like.push(...products.filter((p) => p.is.includes("oatmeal")));
  return like.length > 0 ? { ...got, like, known: false } : got;
}
function lookFor(products: readonly Product[], text: string, ending: boolean): Found {
  const got = overlooked(products, lookAll(products, text, ending), text);
  // "Ora" is the start of oral care, and of orange.
  if (ending && got.started && got.items.length > 0 && list(text).length === 1) return { ...got, items: [...new Set([...got.items, ...complete(products, text)])] };
  // "Peanut butte" is nearly there, not misspelled.
  if (!ending || got.untold || (!got.respelled && got.items.length + got.like.length > 0)) return got;
  const like = complete(products, text);
  return like.length > 0 ? { ...got, items: [], like, started: true, respelled: false, known: false, whole: false } : got;
}

function lookAll(products: readonly Product[], text: string, ending: boolean): Found {
  const plain = text.replace(/[-‐–]/g, " ").replace(/['’]/g, "");
  const service = serviceIn(text);
  // "Chicken wings and drumsticks" are two cuts. "Drumstick" alone is the ice cream.
  const here = withoutPlaces(withoutOccasions(text)).replace(JOINED, "$1_$2").replace(/ n (?=\p{L}{3})/giu, " and ").replace(/_/g, " n ");
  const asked = /\b(?:chicken|poultry|turkey|wings?|thighs?|manok|mannok)\b/i.test(text) ? here.replace(/\bdrum ?sticks?\b/gi, "chicken legs") : here;
  const result = (hits: Hits, whole: boolean): Found => {
    const { items, like } = hits;
    return { ...hits, text, whole: whole && items.length > 0 && !hits.respelled && !text.match(MONEY) && !text.match(REFUSED) && !UNANSWERED.test(text), untold: false, unsure: false, known: items.length + like.length === 0 && understood(text), refused: false, left: [], food: false, none: false, browse: false, tool: items.length === 0 && like.length > 0 && list(text).some((w) => FLOOR.has(w)), missing: [], ...(service && { service }) };
  };

  const nothing: Hits = { items: [], like: [], respelled: false, started: false };

  const all = findOne(products, asked);
  const facts = plain.match(PRINTED);
  if (facts) {
    // "Low fat diet, any milk" is about them, not about the milk.
    if (DIETING.test(plain)) return { ...result(nothing, false), untold: true };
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
    const each = order.map((part, i) => ({ part, got: look(products, part, ending && i === order.length - 1) }));
    const sure = each.filter(({ got }) => !got.respelled && !got.started).flatMap(({ got }) => got.items);
    const items = [...new Set(sure)];
    const like = [...new Set(each.flatMap(({ got }) => [...got.items, ...got.like]))].filter((p) => !items.includes(p));
    if (items.length + like.length > 0) {
      const made = result({ ...nothing, items, like }, each.every(({ got }) => got.whole));
      return { ...made, missing: each.filter(({ got }) => got.items.length + got.like.length === 0).map(({ part }) => nameOf(part)).filter((part) => isGoods(part) && !/^(?:no|not|non|without|w\/o)\b/i.test(part)) };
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
    .map((part) => part.replace(/_/g, " and ").replace(ORDER, " ").trim().replace(/^(?:some|more|any|good|local)\s+(?!bars?\b)/i, ""))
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
  if (like.length === 0) like.push(...named(products, withoutOccasions(text)));
  return result({ items: [], like, respelled: false, started: false }, false);
}

/** They picked a row, then wrote "no Doritos" or "make that 2 cases of ketchup only". True when their words leave the row out. */
export function turnsDown(products: readonly Product[], id: string, text: string): boolean {
  const row = products.find((p) => p.id === id);
  if (!row || !text.trim()) return false;
  for (const { no, unsure } of eithers(withoutManners(text))) if (!unsure && offOrder(products, no)?.some(({ allow }) => allow(row) === "gone")) return true;
  const { said, allow } = refusals(products, respell(products, asSaid(withoutManners(text))));
  if (said.length > 0 && allow(row) === "gone") return true;
  const ONLY = /\b(?:only|just|instead|make (?:that|it))\b/gi;
  if (text.search(ONLY) < 0) return false;
  const { items, like, unsure } = find(products, text.replace(ONLY, " "));
  return !unsure && items.length + like.length > 0 && ![...items, ...like].some((p) => p.id === id);
}
