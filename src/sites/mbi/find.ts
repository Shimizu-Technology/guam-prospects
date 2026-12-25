import { fold, searchItems } from "../../kit/search.ts";
import type { Product } from "./hours";

/**
 * Search that only counts a thing as found when it is the thing asked for.
 * What a product is (`is`), its brand and its maker can find it. Its flavors, sizes and the rest of its name
 * only narrow that down: "lemon tea" finds the lemon tea, "bleach" doesn't find a bleach alternative.
 */
export interface Found {
  items: Product[];
  /** Nothing matched, but these are the same sort of thing. Shown under their own heading, never counted. */
  like: Product[];
  /** The words were misspelled and `items` is the nearest spelling. */
  respelled: boolean;
  /** What the buyer typed, for the message. Left out while a word is half typed or misspelled. */
  words?: string;
  /** The words in it that name something, to compare with a product's own name. */
  said: string[];
  /** They named a size or an amount. */
  sized: boolean;
}

const one = (word: string): string => {
  if (word.length > 4 && word.endsWith("ies") && word !== "cookies" && word !== "toiletries") return `${word.slice(0, -3)}y`;
  if (word === "cookies") return "cookie";
  if (/(?:tomat|potat|mang)oes$/.test(word)) return word.slice(0, -2);
  if (word.length > 4 && /(?:[sxz]|ch|sh)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
};
/** "Ox and Palm" and "Ox & Palm", "Mother's" and "mothers", "berries" and "berry" read the same. */
export const list = (text: string): string[] => fold(text.replace(/\b(?:and|n)\b/gi, " ")).split(" ").filter(Boolean).map(one);
const has = (text: string[], phrase: string[]) => phrase.length > 0 && ` ${text.join(" ")} `.includes(` ${phrase.join(" ")} `);

/* ---------- sizes: a number belongs to its unit, and matches whole ---------- */
const UNIT: Record<string, string> = {
  oz: "oz", ounce: "oz", ounces: "oz", lb: "lb", lbs: "lb", pound: "lb", pounds: "lb", g: "g", gram: "g", grams: "g", kg: "kg", kilo: "kg", kilos: "kg",
  ml: "ml", l: "l", liter: "l", liters: "l", litre: "l", gal: "gal", gallon: "gal", gallons: "gal", ct: "ct", count: "ct", pk: "pk", pack: "pk", packs: "pk",
  piece: "piece", pieces: "piece", stick: "stick", sticks: "stick", serving: "serving", servings: "serving", inch: "inch", inches: "inch",
};
const SIZE = new RegExp(String.raw`(\d+(?:\.\d+)?)[\s-]*(?:fl\.?\s*)?(${Object.keys(UNIT).sort((a, b) => b.length - a.length).join("|")})\b\.?`, "gi");
const AMOUNT = /\b\d+\s*(?:cases?|cartons?|boxes|box|bottles?|cans?|bags?|jars?|tubs?|pallets?|dozens?)\b(?:\s+of\b)?/gi;
const PER_CASE = /\b(?:cases?|packs?|boxe?s?)\s+of\s+\d+\b/gi;
const digits = (text: string) => text.replace(/\b100\s*%/g, " ").replace(/(\d)\s*%/g, "$1percent ").replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/(^|\s)\.(\d)/g, "$10.$2");
const sizesIn = (text: string) => [...digits(text).matchAll(SIZE)].map((m) => `${Number(m[1])}${UNIT[(m[2] ?? "").toLowerCase()]}`);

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
  "ice cream": NOTHING, coffee: /table/, tea: /tree/, chip: /chocolate|wood|poker|paint/, chocolate: /hot/, gum: /xanthan|guar/, pizza: NOTHING, water: /coconut|rose|toilet|micellar/,
  toothpaste: NOTHING, shampoo: /carpet|dog|pet/, soap: NOTHING, detergent: /dishwasher/, cleaner: /pipe|vacuum|air/, creamer: NOTHING, spaghetti: NOTHING, macaroni: /salad/, pasta: /salad/, lasagna: NOTHING,
  oat: NOTHING, cereal: NOTHING, ketchup: NOTHING, "body wash": NOTHING, "hand wash": NOTHING, mouthwash: NOTHING, macadamia: /oil/, shake: /milk/, "baby food": NOTHING, "infant formula": NOTHING, "baby formula": NOTHING,
  "bbq sauce": NOTHING, "barbecue sauce": NOTHING, "pasta sauce": NOTHING, "spaghetti sauce": NOTHING, "whipping cream": NOTHING, "corned beef": NOTHING, beef: /corned|roast deli/, chicken: /butter|fried/, fish: /gold|sword|aquarium|jelly|cray/,
};
/** After the thing itself, these only say which one: "ketchup packets", "coffee decaf". */
const WHICH = new Set("packet sachet single serve individual large small big mini jumbo bulk decaf organic plain original light diet low fat free sugar unsweetened sweetened salted unsalted regular size gluten vegan halal kosher refill".split(" "));
/** A flavor by itself is close to the things flavored with it. */
const FLAVORS = new Set("strawberry vanilla mango apple orange peach lychee lemon lime raspberry watermelon coconut cherry tangerine grape taro matcha caramel mocha oolong pomegranate".split(" "));
const FLAVORED = new Set(["Juice", "Cold tea and water", "Milk", "Shakes", "Coffee and creamer", "Ice cream and frozen treats", "Chocolate and candy"]);

/** Real things we don't list, so never a slip of the finger or the start of another word. */
const OTHER = new Set(
  ("fruit nacho anchovy cheesecake chickpea splenda bleach soda toilet dishwasher tissue paper towel napkin cup lid fork straw plate foil wrap glove bag trash onion garlic salt sugar honey oil olive ham bacon pork lamb egg rice bread bun tortilla flour yeast corn bean " +
    "pea peanut mustard mayo mayonnaise vinegar soy shoyu syrup jam jelly cracker popcorn pretzel tuna sardine spam shrimp crab lobster squid clam lettuce tomato potato carrot cabbage pepper ice bar cone fresh " +
    "spring party hot white dark royal pure original premium cookie cake donut bagel wine beer rum vodka soju sake coke pepsi sprite tofu ramen cocoa can pan candle conditioner lotion razor deodorant sanitizer " +
    "wipe diaper battery mop broom bucket sponge meatball pepperoni parmesan mozzarella bar jar tub pouch carton bottle box ginger cinnamon curry salsa pickle relish broth soup stew steamer grill knife spoon " +
    "chopstick tray cream-of-tartar gelatin sour yogurt margarine lard shortening water-filter cracker granola waffle pancake sausage hotdog nugget fries fry dumpling lumpia gyoza kimchi seaweed nori spice " +
    "straws cooler charcoal lighter glass gel air freshener").split(" "),
);
const own = (p: Product) => [p.brand, p.maker ?? "", ...p.is].join(" ");

const minus = (all: string[], some: string[]) => all.filter((w) => !some.includes(w));

export function find(products: readonly Product[], query: string): Found {
    const pick = (id: string) => products.filter((p) => p.id === id);
  const text = digits(query);
  const sizes = sizesIn(text);
  const amount = /\d/.test(text) && (text.match(AMOUNT) !== null || text.match(PER_CASE) !== null);
  const sized = sizes.length > 0 || amount;
  const perCase = text.match(PER_CASE) !== null;
  const bare = text.replace(PER_CASE, " ").replace(SIZE, " ").replace(AMOUNT, " ").replace(CHATTER, " ").replace(HOLDS, " ").replace(/\bt[\s.-]*grand\b/gi, "tgrand");
  let said = list(bare).filter((w) => !SMALL.has(w));
  const numbers = said.filter((w) => /^\d+$/.test(w));
  said = minus(said, numbers);
  if (said.length > 1 && HOLDER.has(said.at(-1) ?? "") && !AISLE.has(said.at(-2) ?? "")) said = said.slice(0, -1);
  const phrase = said.join(" ");
  const typed = query.trim();
  /** The size asked for is one this product is listed in. No size listed is no match: ask. */
  const fits = (p: Product) => {
    if (perCase) return false;
    const packs = sizesIn([p.pack ?? "", ...(p.kinds ?? [])].join(" "));
    return sizes.every((s) => packs.includes(s)) && numbers.every((n) => packs.some((s) => Number.parseFloat(s) === Number(n)));
  };
  const answer = (items: Product[], like: Product[] = []): Found => ({ items, like, respelled: false, sized: sized || numbers.length > 0, said, words: typed });

  if (said.length === 0) {
    // Only a size: the packs listed in exactly that size.
    return answer(sizes.length > 0 ? products.filter(fits) : []);
  }

  const cut = BY_CUT.find(([pattern]) => pattern.test(phrase))?.[1] ?? KINDS_OF.find(([names]) => said.some((w) => names.has(w)) && said.length > 1 && said.every((w) => names.has(w) || CUT.has(w)))?.[1];
  if (cut) return answer(pick(cut));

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
    const named = (p: Product) => (has(list(`${p.brand} ${p.name}`), words) ? 1 : 0);
    return [...hits].sort((a, b) => named(b) - named(a));
  };

  const hits = search(said);
  const items = hits.filter(fits);
  if (items.length > 0) return answer(items);
  if (hits.length > 0) return answer([], hits);

  if (said.length === 1 && FLAVORS.has(phrase)) {
    const like = products.filter((p) => FLAVORED.has(p.group) && list([p.name, ...(p.kinds ?? [])].join(" ")).includes(phrase));
    return answer([], like);
  }

  // Still typing ("ketch"), or a slip of the finger ("spagetti"). Real words for other things are neither.
  if (!said.some((w) => OTHER.has(w)) || said.some((w) => w === "hot" || w === "white" || w === "royal")) {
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
    if (fit.length > 0) return { ...answer(fit), respelled, ...(!sized && !fit.some(joined) && { words: undefined }) };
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
