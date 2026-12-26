import { dietRequest } from "../../kit/diet.ts";
import { searchItems } from "../../kit/search.ts";
import type { Product } from "./hours";
import { digits, has, list, SIZE, sizesIn, UNIT } from "./words.ts";

/**
 * Two jobs, kept apart. This file finds products: it may tidy what was typed, because nothing it tidies is ever
 * shown or sent. message.ts writes the message, and there every typed word is accounted for or sent as typed.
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
  /** Asks about us, not about a product. */
  service?: Service;
}
export type Service = "delivery" | "address" | "hours" | "contact";
type Hits = Pick<Found, "items" | "like" | "respelled" | "started">;

const AMOUNT = /(?<!#\s*)\b\d+\s*(?:cases?|cartons?|boxes|box|bottles?|cans?|bags?|jars?|tubs?|pallets?|dozens?)\b(?:\s+of\b)?/gi;
const PER_CASE = /\b(?:cases?|packs?|boxe?s?)\s+of\s+\d+\b/gi;
/* ---------- words that say nothing about the thing ---------- */
const CHATTER =
  /\b(?:do you (?:have|sell|carry|stock)|have you got|looking for|i(?: would|'d)? (?:need|want|like)|we (?:need|want)|can i (?:get|buy|order)|where can i (?:get|buy)|is there|price (?:of|for|on)|cost of|how much (?:is|are|for)|in stock|on hand|please|wholesale|bulk|by the case|cases? of|(?:for|to) (?:my|our|a|the) (?:restaurant|hotel|store|shop|cafe|kitchen|bakery|office|party)|for (?:restaurants?|hotels?|stores?|baking))\b/gi;
const SMALL = new Set(["a", "an", "and", "of", "the", "for", "with", "some", "any", "your", "my", "n", "brand", "brands", "product", "products", "case", "cases", "guam", "saipan"]);
const HOLDS = /\b(?:bottles?|cans?|jars?|tubs?|cartons?|bags?|box(?:es)?|pouch(?:es)?|packs?|packets?) of\b/gi;
const HOLDER = new Set(["bottle", "can", "jar", "tub", "carton"]);

/* ---------- fish, poultry and US beef are listed without cuts or species ---------- */
const CUT = new Set(
  ("thigh wing breast drumstick leg quarter feet foot gizzard liver tender tenderloin fillet filet loin sirloin ribeye rib eye short brisket chuck shank flank skirt striploin " +
    "new york round ground patty steak roast stew strip cut whole half boneless skinless bone in skin on frozen fresh chilled raw cube cubed sliced diced minced lean us usa american").split(" "),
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
const SORT: Record<string, RegExp> = {
  butter: /popcorn|garlic|peanut|almond|apple|cookie|body|shea|cocoa|nut|seed/, milk: /coconut|breast|magnesia/, cheddar: NOTHING, cheese: /mac|macaroni|chip|cracker|steak|cake/, juice: /clam|pickle/,
  "ice cream": NOTHING, coffee: /table/, tea: /tree/, chip: /chocolate|wood|poker|paint|fish/, chocolate: /hot/, gum: /xanthan|guar/, pizza: NOTHING, water: /coconut|rose|toilet|micellar/,
  toothpaste: NOTHING, shampoo: /carpet|dog|pet/, soap: NOTHING, detergent: /dishwasher/, cleaner: /pipe|vacuum|air/, creamer: NOTHING, spaghetti: NOTHING, macaroni: /salad/, pasta: /salad/, lasagna: NOTHING,
  oat: NOTHING, cereal: NOTHING, ketchup: NOTHING, "body wash": NOTHING, "hand wash": NOTHING, mouthwash: NOTHING, macadamia: /oil/, shake: /milk/, "baby food": NOTHING, "infant formula": NOTHING, "baby formula": NOTHING,
  "bbq sauce": NOTHING, "barbecue sauce": NOTHING, "pasta sauce": NOTHING, "spaghetti sauce": NOTHING, "whipping cream": NOTHING, "corned beef": NOTHING, beef: /corned|roast deli/, chicken: /butter|fried/, fish: /gold|sword|aquarium|jelly|cray/,
};
/** After the thing itself, these only say which one: "ketchup packets", "coffee decaf". */
const WHICH = new Set("packet sachet single serve individual travel large small big mini jumbo bulk decaf organic plain original light diet low fat free sugar unsweetened sweetened salted unsalted regular size refill loaf block slice brick jug tray pail bucket wheel pouch drum size".split(" "));
/** A flavor by itself is close to the things flavored with it. */
const FLAVORS = new Set("strawberry vanilla mango apple orange peach lychee lemon lime raspberry watermelon coconut cherry tangerine grape taro matcha caramel mocha oolong pomegranate".split(" "));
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
const own = (p: Product) => [p.brand, p.maker ?? "", ...p.is].join(" ");

const minus = (all: string[], some: string[]) => all.filter((w) => !some.includes(w));

/** "Jan 15", "12/31" and "the 5th" are days, never sizes or counts. */
const MONTH = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const DATE = new RegExp(
  String.raw`\b(?:by|on|before|after|until)?\s*(?:the\s+)?(?:\b(?:${MONTH})\.?\s+\d{1,2}(?:st|nd|rd|th)?\b|\b\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:${MONTH})\b|\b\d{1,2}(?:st|nd|rd|th)\b|\b(?:0?[1-9]|1[0-2])/(?:0?[1-9]|[12]\d|3[01])(?:/\d{2,4})?\b(?!\s*(?:${Object.keys(UNIT).join("|")})\b))`,
  "gi",
);

/** One phrase, one thing: "ribeye", "2 lb butter", "Anchor UHT skim". */
function findOne(products: readonly Product[], query: string): Hits {
  const pick = (id: string) => products.filter((p) => p.id === id);
  const text = digits(query.replace(DATE, " "));
  const sizes = sizesIn(text);
  const perCase = text.match(PER_CASE) !== null;
  const bare = text.replace(PER_CASE, " ").replace(SIZE, " ").replace(AMOUNT, " ").replace(CHATTER, " ").replace(HOLDS, " ").replace(/\bt[\s.-]*grand\b/gi, "tgrand");
  let said = list(bare).filter((w) => !SMALL.has(w));
  const numbers = said.filter((w) => /^\d+$/.test(w));
  said = minus(said, numbers);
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
      if (AISLE.has(name.join(" ")) && !rest.every((w) => names.flat().includes(w) || AISLE.has(w))) return false;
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
  const named = products.filter((p) => [p.name, `${p.brand} ${p.name}`].some((name) => list(name).join(" ") === list(text).join(" ")));
  if (named.length > 0) return answer([...new Set([...named, ...search(said).filter(fits)])]);

  const cut = BY_CUT.find(([pattern]) => pattern.test(phrase))?.[1] ?? KINDS_OF.find(([names]) => said.some((w) => names.has(w)) && said.length > 1 && said.every((w) => names.has(w) || CUT.has(w)))?.[1];
  if (cut) return phrase === "chicken" || phrase === "beef" ? answer(pick(cut)) : answer([], pick(cut));

  const hits = search(said);
  const items = hits.filter(fits);
  if (items.length > 0) return answer(items);
  if (hits.length > 0) return answer([], hits);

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
    const starts = (p: Product) => joined(p) || said.every((w) => list(own(p)).some((o) => o.startsWith(w)));
    const started = near.filter(starts);
    const respelled = started.length === 0;
    const kept = respelled ? near : started;
    const fit = kept.filter(fits);
    if (fit.length > 0) return { ...answer(fit), respelled, started: !respelled && !fit.some(joined) };
    if (kept.length > 0) return answer([], kept);
  }

  const species = SPECIES.find(([pattern]) => pattern.test(phrase) || pattern.test(said.filter((w) => !CUT.has(w)).join(" ")));
  if (species) return answer([], pick(species[1]));
  // "Cool Ranch Doritos": the brand is here, that one isn't.
  const branded = products.filter((p) => p.brand && has(said, list(p.brand)));
  if (branded.length > 0 && branded.length <= 5) return answer([], branded);
  const core = [...said];
  while (core.length > 1 && WHICH.has(core.at(-1) ?? "")) core.pop();
  for (const start of core.keys()) {
    const sort = core.slice(start).join(" ");
    const not = SORT[sort] ?? (core.length - start > 1 && products.some((p) => p.is.some((name) => list(name).join(" ") === sort)) ? NOTHING : undefined);
    if (!not) continue;
    const like = not.test(core.slice(0, start).join(" ")) ? [] : search(core.slice(start));
    return answer([], like);
  }
  return answer([]);
}

/* ---------- a whole sentence, or several things at once ---------- */
/** Joined names that a split at "and" would break. */
const JOINED = /\b(mac|macaroni|meat|ox|kisses|grow|fish|salt|oil|sweet|half|surf|peanut butter|ham|cookies?|hot|pork|rice|bread) (?:and|&|n) (cheese|sauce|palm|hugs|gain|thick|cheddar|chips?|vinegar|pepper|sour|half|turf|jelly|eggs?|cream|creme|spicy|beans?|butter)\b/gi;
/** Between two parts of a sentence. */
const BETWEEN = /[,;:.?!+()\n]+(?=\s|$)|(?<!\d\s*)\/(?!\s*\d)|&|\b(?:for|without|with|no|not|by|every|each|per|before|after|from|to|in|on|at|or|and|plus|that|which|if|but|until|instead|than|because|about|via|as|contains?|containing|come|comes|does|do|can (?:you|i|we|they)|will|is|are)\b/gi;
/** Said about an order, not about a product. Only skipped while looking: message.ts still counts each one. */
const ORDER =
  /\b(?:how (?:much|many|soon|long|often)|price[sd]?|pricing|cost|costs|quote|cheap(?:er|est)?|order|orders|ordering|buy|sells?|sold|have|has|got|get|use|returns?|returned|need|needed|people|persons?|guests?|pax|kids|week|weeks|weekly|weekends?|day|days|daily|month|months|monthly|today|tomorrow|tonight|asap|soon|now|next|this|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|january|february|march|april|june|july|august|september|october|november|december|christmas|thanksgiving|wedding|party|event|catering|restaurants?|hotels?|stores?|schools?|guam|saipan|tinian|rota|cnmi|marianas|available|availability|lasts?|keeps?|expired?|deliver(?:y|ed|ies)?|ship(?:ped|ping)?|pick ?up|samples?|discount|what|when|you|your|we|our|i|my|me|it|they|the|a|an|of|please|thanks?|hi|hello)\b/gi;

/** After one of these it isn't food or soap any more: "ice cream scoop". */
const HARDWARE = new Set("scoop dispenser machine maker glass cup lid holder dish spoon bowl box warmer cutter rack stand mold cake cracker popcorn salad powder".split(" "));

/** "Detergent, not crystals": what follows isn't wanted, so it isn't looked for. */
const REFUSED = /\b(?:without|no|not|minus)\s+(?:any\s+|the\s+)?[\p{L}'’-]+(?:\s+[\p{L}'’-]+)?/giu;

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
const EXTRA_FOODS = "pepperoni ube taro matcha caramel vanilla strawberry mango honey sugarcane rice bread tomato pepper mushroom bean pearl".split(" ");
const foodsOf = new WeakMap<readonly Product[], { foods: Set<string>; names: string[] }>();
function printedFoods(products: readonly Product[]) {
  const known = foodsOf.get(products);
  if (known) return known;
  const foods = new Set([...EXTRA_FOODS, ...products.flatMap((p) => p.is.map((name) => list(name))).flatMap((name) => (name.length === 1 && !NOT_FOODS.has(name[0] ?? "") ? name : []))]);
  const made = { foods, names: products.flatMap((p) => [p.brand, p.name, ...(p.kinds ?? [])]).filter(Boolean) };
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
    if (SORT[thing]?.test(words[at - 1] ?? " ")) things.pop();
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

export function find(products: readonly Product[], query: string): Found {
  const text = query.trim();
  const plain = text.replace(/[-‐–]/g, " ").replace(/['’]/g, "");
  const service = SERVICE.find(([pattern]) => pattern.test(plain))?.[1];
  const result = (hits: Hits, whole: boolean): Found => ({ ...hits, text, whole: whole && hits.items.length > 0 && !hits.respelled, untold: false, ...(service && { service }) });

  const nothing: Hits = { items: [], like: [], respelled: false, started: false };
  // None of our products prints a claim such as halal, vegan or nut free, so there is nothing to list. A guess could hurt someone.
  const { foods, names } = printedFoods(products);
  if (dietRequest(text, { names, isFood: (word) => foods.has(word) })) return { ...result(nothing, false), untold: true };

  const all = findOne(products, text);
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
    const several = text.replace(JOINED, "$1_$2").split(/\s(?:and|or|&|\+)\s|[,/]\s*/i).map((part) => findOne(products, part.replace(/_/g, " and ")));
    const exact = products.some((p) => list(`${p.brand} ${p.name}`).join(" ").includes(list(text).join(" ")));
    if (exact || several.length < 2 || several.some((hits) => hits.items.length === 0 || hits.respelled || hits.started)) return result(all, true);
    return result({ ...nothing, items: [...new Set(several.flatMap((hits) => hits.items))] }, false);
  }

  // A kind exactly as we print it, by itself: "Truffle", "Ham & Cheddar". Close, since it doesn't say of what.
  const itself = list(text).join(" ");
  const kinds = OTHER.has(itself) || FLAVORS.has(itself) ? [] : products.filter((p) => p.kinds?.some((k) => list(k).join(" ") === itself));
  if (kinds.length > 0) return result({ ...nothing, like: kinds }, false);

  // Look at each part by itself. A part that is only about the order ("300 people", "by Friday") has nothing to find.
  const row = thingsInARow(products, text);
  const parts = (row.length > 0 ? row.join(", ") : text)
    .replace(DATE, ", ")
    .replace(REFUSED, ", ")
    .replace(AMOUNT, ", $&")
    .replace(JOINED, "$1_$2")
    .split(BETWEEN)
    .map((part) => part.replace(/_/g, " and ").replace(ORDER, " ").trim())
    .filter((part) => /\p{L}{2}/u.test(part));
  const same = parts.length === 1 && parts[0] === text;
  // "Frozen" or "fresh" by itself says how, not what.
  const things = parts.filter((part) => !list(part).every((w) => w === "baking" || CUT.has(w)));
  const each = same ? [] : (things.length > 0 ? things : parts).map((part) => findOne(products, part));
  const merge = (key: "items" | "like", from: Hits[]) => [...new Set(from.flatMap((hits) => hits[key]))];
  const sure = each.filter((hits) => hits.items.length > 0 && !hits.respelled && !hits.started);
  if (sure.length > 0) {
    // "Ground beef and ketchup": the ketchup is listed, the beef is only close.
    const items = merge("items", sure);
    return result({ items, like: merge("like", each).filter((p) => !items.includes(p)), respelled: false, started: false }, parts.length === 1);
  }
  // A question about us shows a product only when it names one.
  if (service) return result(nothing, false);
  if (all.items.length + all.like.length > 0) return result(all, false);
  const spelled = each.filter((hits) => hits.items.length > 0);
  if (spelled.length > 0) return result({ items: merge("items", spelled), like: [], respelled: true, started: false }, false);
  const like = merge("like", each);
  // "Baby food pouches banana": what's in front of a word we can't place, if that's two words or more that name a thing.
  for (let words = list(text).slice(0, -1); like.length === 0 && words.length > 1; words = words.slice(0, -1)) {
    if (HARDWARE.has(list(text)[words.length] ?? "")) break;
    const front = findOne(products, words.join(" "));
    if (!front.respelled && !front.started) like.push(...front.items);
  }
  return result({ items: [], like, respelled: false, started: false }, false);
}
