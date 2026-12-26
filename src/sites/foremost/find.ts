import { fold, searchItems } from "../../kit/search";
import { isCoke, PRODUCTS, type GroupId, type Product } from "./data";

/**
 * Finds what a buyer means. The kit's search matches words; this knows what the words are for:
 * "case of water" is water, "skim milk" is milk we don't list, and "gatorade" is a sports drink.
 */
export interface Found {
  items: Product[];
  /** Not what they typed, but the closest on the list. */
  near: boolean;
  /** A sentence for another company's brand, or a kind of product that isn't listed. */
  say?: string;
  rival?: boolean;
  /** They typed a food, and here it's only a flavor of something else. */
  flavor?: boolean;
}

/** A description isn't a name: "swirls of premium chocolate" doesn't make Banana Susana a chocolate ice cream. */
const DESCRIBED = ["indulgence-banana", "super-protein"];
const searchText = (p: Product) => [p.name, p.full, p.kind, DESCRIBED.includes(p.id) ? "" : p.pack, p.also].filter(Boolean).join(" ");
const single = (word: string) => (word.length > 3 ? word.replace(/(?<!s)s$/, "") : word);
const wordsOf = (text: string) => fold(text).split(" ").filter(Boolean).map(single);

const SMALL = new Set(["of", "and", "n", "the", "a", "for", "with", "in"]);

/** Every size and count in a text: "2.5 gal" is 2.5 gal, and never part of 12.5 or 25. */
const UNIT: Record<string, string> = { fl: "oz", ou: "oz", oz: "oz", ga: "gal", ml: "ml", li: "l", l: "l", pk: "pack", pa: "pack", ct: "pack", co: "pack", g: "g" };
const numbersIn = (text: string) =>
  [...text.replace(/\s/g, " ").matchAll(/(\d+(?:\.\d+)?) ?-?([a-z]+)?/gi)].map(([, n, unit = ""]) => ({ n: Number(n), unit: UNIT[unit.toLowerCase()] ?? UNIT[unit.toLowerCase().slice(0, 2)] ?? "" }));

/** The kit's search, but when something matches in whole words, pieces of longer names don't count. */
function find(items: Product[], query: string): Product[] {
  const asked = /co2/i.test(query) ? [] : numbersIn(query);
  const found = searchItems(items, query, searchText).filter((p) => {
    const has = numbersIn(searchText(p));
    return asked.every(({ n, unit }) => has.some((size) => size.n === n && (!unit || size.unit === unit)));
  });
  const typed = wordsOf(query).filter((w) => !SMALL.has(w));
  const whole = found.filter((p) => {
    const has = new Set(wordsOf(searchText(p)));
    return typed.every((w) => has.has(w));
  });
  return whole.length > 0 ? whole : found;
}

/** What buyers type for things the list spells another way. */
const SAID: [RegExp, string][] = [
  [/\b(coke|coca[- ]?cola|sprite|powerade|vitaminwater|bodyarmor) 0\b/gi, "$1 zero"],
  [/\b(?:coke|coca[- ]?cola) light\b|\blight coke\b/gi, "diet coke"],
  [/\bdiet sprite\b/gi, "sprite zero"],
  [/\b(\d+(?:\.\d+)?) ?per ?cent\b/gi, "$1%"],
  [/\bone (gal|liter|litre|quart)/gi, "1 $1"],
  [/\bmilk shake/gi, "milkshake"],
];
const EXTRA = /\b(?:cases?|cs|flats?|pallets?|orders?|ordering|buy|need|prices?|pricing|cost|wholesale|bulk|cheap|suppliers?|distributors?|delivery|delivered|box(?:es)? of|packs? of|refills?|for (?:my |our |the |a )?(?!fountain)[a-z]+(?: (?:shop|room|house|truck|stand|hall)s?)?$)\b/gi;
const HOLDS = /\b(?:bottled?s?|cans?|canned|cartons?|jugs?|cups?|single|serve|small|large|mini|big|individual|fresh|cold|chilled|regular|plain|original|classic|drinks?|liters?|litres?|tubs?|pints?|half)\b/gi;
const SIZE = /\d+(?:\.\d+)? ?-?(?:%|(?:fl\.? ?)?(?:oz|ounces?|gal|gallons?|ml|l|liters?|litres?|pk|packs?|ct|count)\b)|\b\d+(?:\.\d+)?\b|\b(?:gallons?|ounces?|packs?)\b/gi;
const tidy = (text: string) => text.replace(/\s+/g, " ").trim().replace(/^(?:of|a|the|some) | (?:of|for)$/gi, "").trim();

const group = (id: GroupId) => PRODUCTS.filter((p) => p.group === id);
const named = (...ids: string[]) => ids.flatMap((id) => PRODUCTS.filter((p) => p.id === id || p.id.startsWith(`${id}-`)));
const MILKS = group("milk");
const WATERS = named("quench", "dasani", "smartwater", "topo-chico");
/** Bottles before the jug, for someone who typed bottles. */
const BOTTLES = [...WATERS.filter((p) => p.id !== "quench-6l"), ...named("quench-6l")];
const COFFEES = group("coffee");
const TEAS = named("gold-peak", "fuze");
const JUICES = named("minute-maid-oj", "paradise-sun", "mm");
const SPORTS = [...named("powerade").sort((a, b) => Number(b.group === "packaged") - Number(a.group === "packaged")), ...named("bodyarmor")];
const TUBS = group("ice-cream");
const DAIRY_BRANDS = named("crystal-creamery", "mccolls");
const FIZZ = named("topo-chico", "seagrams");
const MIXERS = named("seagrams", "topo-chico");
const SODAS = PRODUCTS.filter((p) => isCoke(p) && /\bsoda\b/.test(p.also ?? "") && !["dispensers", "seagrams"].includes(p.id));
/** Cans first, since the other company's name is what's on a can. */
const cansFirst = (...ids: string[]) => {
  const top = named(...ids).sort((a, b) => Number(b.group === "packaged") - Number(a.group === "packaged"));
  return [...top, ...SODAS.filter((p) => !top.includes(p) && p.group === "packaged")];
};

const COFFEE_SAY = "Our iced coffees are Foremost Blend and Super Coffee.";
const SODA_SAY = "Our soft drinks are Coca-Cola, Diet Coke, Sprite, Fanta, Barq’s and Mello Yello.";
/** Other companies' brands. Searching one gets what we do supply, never a "maybe". */
const RIVALS: { names: string[]; say: string; items: Product[] }[] = [
  { names: ["gatorade", "gatorlyte", "propel", "prime hydration", "pedialyte", "liquid iv", "electrolit", "pocari sweat"], say: "Our sports drinks are Powerade and Bodyarmor.", items: SPORTS },
  { names: ["lipton", "brisk", "arizona", "pure leaf", "snapple", "nestea", "itoen", "tejava"], say: "Our teas are Gold Peak and Fuze.", items: TEAS },
  {
    names: ["aquafina", "lifewtr", "lifewater", "evian", "fiji", "voss", "crystal geyser", "arrowhead", "kirkland water", "bubly", "la croix", "perrier", "san pellegrino", "pellegrino", "poland spring", "deer park", "nestle water"],
    say: "Our waters are Quench, Dasani, Smartwater and Topo Chico Sabores.",
    items: WATERS,
  },
  { names: ["starbucks", "frappuccino", "dunkin", "nescafe", "ucc coffee", "boss coffee", "folgers", "maxwell house"], say: COFFEE_SAY, items: COFFEES },
  { names: ["red bull", "rockstar", "monster", "celsius", "bang energy", "5 hour energy", "energy drink", "energy"], say: `No energy drinks here. ${COFFEE_SAY}`, items: [...named("super"), ...named("blend")] },
  { names: ["tropicana", "ocean spray", "welchs", "dole", "simply orange", "floridas natural", "capri sun", "juicy juice", "motts", "hi c", "sunny d", "sunny delight", "hawaiian punch", "hawaiian sun", "aloha maid", "v8"], say: "Our juices are Minute Maid and Paradise Sun.", items: JUICES },
  { names: ["mountain dew", "mtn dew", "mt dew"], say: SODA_SAY, items: [...named("mello-yello"), ...cansFirst("sprite-cans")] },
  { names: ["sierra mist", "starry", "7up", "7 up", "seven up"], say: SODA_SAY, items: cansFirst("sprite") },
  { names: ["mug root beer", "a w root beer", "aw root beer", "a w", "mug"], say: "Our root beer is Barq’s.", items: named("barqs") },
  { names: ["mirinda", "crush", "sunkist"], say: SODA_SAY, items: cansFirst("fanta-orange", "fanta-strawberry") },
  { names: ["canada dry", "schweppes"], say: "Seagram’s is our mixer brand.", items: MIXERS },
  { names: ["pepsi", "pepsi cola", "pepsico", "dr pepper", "rc cola", "squirt", "big red"], say: SODA_SAY, items: cansFirst("coke-cans", "coke-fountain") },
  { names: ["haagen dazs", "ben and jerrys", "ben jerrys", "dreyers", "breyers", "blue bell", "magnolia", "tillamook ice cream", "blue bunny"], say: "Our ice cream is Indulgence.", items: TUBS },
  { names: ["darigold", "meadow gold", "horizon", "organic valley", "fairlife", "silk", "oatly", "lactaid"], say: "Our milk is Foremost, whole and 1% low-fat.", items: MILKS },
];

/** Letters added, dropped, changed or swapped to turn one word into the other. */
function slips(a: string, b: string): number {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const up = rows[i - 1] ?? [];
      let best = Math.min((up[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, (up[j - 1] ?? 0) + Number(a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, (rows[i - 2]?.[j - 2] ?? 0) + 1);
      row.push(best);
    }
    rows.push(row);
  }
  return rows[a.length]?.[b.length] ?? 0;
}

const OURS = new Set(PRODUCTS.flatMap((p) => wordsOf(searchText(p))));
/** "gaterade", "pespi" and "redbull" are still those brands. Returns the brand's place and the words left over. */
function rivalIn(query: string): { rival: (typeof RIVALS)[number]; rest: string } | null {
  const words = fold(query).split(" ").filter(Boolean);
  for (const slack of [false, true]) {
    for (const rival of RIVALS) {
      for (const name of rival.names) {
        const target = name.replaceAll(" ", "");
        const allowed = !slack ? 0 : target.length >= 8 ? 2 : target.length >= 5 ? 1 : 0;
        for (let size = 1; size <= Math.min(words.length, 4); size += 1) {
          for (let i = 0; i + size <= words.length; i += 1) {
            const run = words.slice(i, i + size);
            const typed = run.join("");
            if (slack && (typed[0] !== target[0] || run.some((w) => OURS.has(single(w))))) continue;
            const hit = typed === target || (allowed > 0 && typed.length > 4 && slips(typed, target) <= allowed);
            if (hit) return { rival, rest: [...words.slice(0, i), ...words.slice(i + size)].join(" ") };
          }
        }
      }
    }
  }
  return null;
}

/** Dairy we don't list by item. The two dairy brands are who to ask about. */
const DAIRY = /\b(coffee creamers?|creamers?|half (?:and|n|&) half|half ?& ?half|coffee ?-?mate|buttermilk|(?<!peanut )butter|margarine|(?:cream |cottage |string |shredded |sliced )?chee?se|cheddar|mozzarella|parmesan|yogh?urts?|chobani|yoplait|dannon|sour cream|(?:heavy |light )?(?:whipp(?:ing|ed)|heavy|table) cream|whipped topping|kefir|custard|ghee)\b/i;
/** Words that only look like something on the list. */
const NOT_HERE = /^(?:.*\b)?(?:milk chocolate|ice|blenders?|(?<!root ?)beers?|wine|liquor|vodka|soju|sake|whiske?y|tequila|budweiser|bud light|heineken|corona|san miguel|asahi|sapporo|eggs?|ice cubes?|bagged ice|napkins?|straws?|lids?|(?:paper|plastic|foam|hot|cold|solo|to go|coffee) cups?|cups|(?:potato |tortilla |corn |chocolate )?chips|candy|snacks?|(?:hot|baking) (?:chocolate|cocoa)|(?:pancake|maple|chocolate|simple) syrup|k ?-?cups?|frozen (?:food|pizza|fries|vegetables?)|ice bags?|bags? of ice)$/i;
/** A thing that goes with a drink isn't the drink: coffee filters, tea towels, ice cream scoops. */
const GOES_WITH = /\b(?:filters?|mugs?|cups?|glass(?:es)?|towels?|scoops?|cones?|crackers?|bread|straws?|lids?|napkins?|heaters?|hoses?|pitchers?|bars?|candy|cereal|extract|sauce|pods?|makers?|spoons?|detergent|softener|trays?|holders?|signs?|shirts?|chicken|cakes?|cookies|gum|sticks?|stirrers?|tables?|tanks?|bowls?|flavou?ring|dressing|soup|crates?|frothers?|pitchers?|coffee machines?|coffee tables?|ice)$/i;
const FLAVOR = /^(?:(?:peanut ?butter|pb)(?: cups?)?|(?:birthday |chocolate )?cakes?|cookies?|bananas?|mango(?:e?s)?|strawberr(?:y|ies)|snickers|oreos?|oranges?|lemons?|cherr(?:y|ies)|raspberr(?:y|ies)|acai|berr(?:y|ies)|chocolates?|vanilla|mint)$/i;
/** Sugar on its own is an ingredient, not Coke Zero Sugar. */
const INGREDIENT = /^(?:(?:white|brown|cane|raw|powdered) )?sugars?$|^(?:salt|fruit|vitamins?|gas(?:oline)?|propane|water ?melons?)$/i;
const OTHER_MILK = /\b(?:skim(?:med)?|non ?-?fat|fat ?-?free|reduced ?-?fat|2 ?%|half ?-?gal(?:lon)?s?|chocolate|choco|strawberry|vanilla|banana|almond|oat|soy|rice|coconut|cashew|plant|non ?-?dairy|vegan|lactose ?-?free|organic|raw|goat|powder(?:ed)?|dry|evaporated|condensed|canned|eggnog)\b/i;
const FIZZY = /\b(?:soda water|club soda|seltzer|tonic|sparkling|carbonated water|mineral water|mixers?|ginger ?ale|ginger ?beer)\b/i;

/** The kind of thing it is, when the exact one isn't here. */
const KINDS: [RegExp, Product[]][] = [
  [/\bf'?real\b/i, PRODUCTS.filter((p) => p.id.startsWith("freal"))],
  [/\bprotein\b/i, named("super-protein")],
  [/\b(?:soda|drinks?|beverage|fountain|juice|coke) (?:guns?|machines?|dispensers?)\b/i, named("dispensers")],
  [/\bsoda fountains?\b/i, named("dispensers")],
  [/\b(?:milkshakes?|shakes?|smoothies?|freal)\b/i, PRODUCTS.filter((p) => p.id.startsWith("freal"))],
  [/\b(?:ice ?-?creams?|gelato|sherbet|sorbet|popsicles?|novelties|frozen dessert)\b/i, TUBS],
  [/\b(?:coffees?|lattes?|cold brew|americano|macchiato)\b/i, COFFEES],
  [/\bteas?\b/i, TEAS],
  [/\b(?:juices?|nectar)\b/i, JUICES],
  [/\b(?:sports?|electrolytes?|hydration|isotonic)\b/i, SPORTS],
  [/\bdiet\b|\bsugar ?-?free\b|\bzero\b/i, named("diet-coke-cans", "diet-coke-fountain", "coke-zero", "sprite-zero")],
  [/\bfanta\b/i, named("fanta")],
  [/\bsprite\b/i, named("sprite")],
  [/\b(?:coke|coca ?-?cola|cola)\b/i, named("coke-cans", "coke-fountain", "diet-coke", "coke-zero", "cherry-coke")],
  [/\bpowerade\b/i, named("powerade")],
  [/\bminute ?maid\b/i, named("minute-maid-oj", "mm")],
  [/\btopo ?chico\b/i, named("topo-chico")],
  [/\bseagram/i, named("seagrams")],
  [/\bco2\b|\bcarbon dioxide\b/i, named("co2")],
  [/\bvitamin ?water\b/i, named("vitaminwater")],
  [/\b(?:root ?beer|barq)/i, named("barqs")],
  [/\b(?:grape|pineapple|peach|mango|lime|lemon|cherry|fruit|cream|flavou?red) sodas?\b/i, named("fanta")],
  [/\b(?:sodas?|soft drinks?|pop)\b/i, SODAS],
];

const LITER: Record<string, number> = { ml: 0.001, l: 1, li: 1, oz: 0.02957, ou: 0.02957, ga: 3.785, pi: 0.473, qu: 0.946, qt: 0.946 };
/** The size in a text, in liters. */
function liters(label: string): number | null {
  const text = label.replace(/\s/g, " ");
  if (/half ?-?gal/i.test(text)) return 1.89;
  if (/half ?-?pint/i.test(text)) return 0.237;
  const hit = /(?<![a-z\d.])(\d+(?:\.\d+)?)? ?-?(ml|l|liter|litre|(?:fl )?oz|ounce|gal|gallon|pint|quart|qt)s?\b/i.exec(text);
  if (!hit?.[2]) return /\b(?:small|single|school|kids?|individual|mini)\b/i.test(text) ? 0.25 : null;
  const unit = hit[2].toLowerCase().replace("fl ", "");
  return Number(hit[1] ?? 1) * (LITER[unit] ?? LITER[unit.slice(0, 2)] ?? 1);
}
const sizeOf = (p: Product) => (p.id.endsWith("-gallon") ? 3.785 : (liters(p.name) ?? liters(p.pack)));
/** Closest size first. Items with no published size go last. */
function bySize(items: Product[], query: string): Product[] {
  const wanted = liters(query);
  if (!wanted) return items;
  const off = (p: Product) => Math.abs(Math.log((sizeOf(p) ?? 1000) / wanted));
  return items.map((p, i) => ({ p, i })).sort((a, b) => off(a.p) - off(b.p) || a.i - b.i).map(({ p }) => p);
}

export function searchProducts(typed: string, only: GroupId | null): Found {
  const inside = (items: Product[]) => (only ? items.filter((p) => p.group === only) : items);
  const pool = inside(PRODUCTS);
  if (!typed) return { items: pool, near: false };
  const said = SAID.reduce((text, [from, to]) => text.replace(from, to), typed.replace(/[’‘]/g, "'"));
  const query = tidy(said.replace(EXTRA, " ")) || tidy(said);
  const close = (items: Product[], say?: string): Found => ({ items: inside(items), near: true, say });

  const dairy = DAIRY.test(query.replace(/peanut ?butter/gi, "").replace(/\bpb\b/gi, ""));
  if (dairy) return close(/mc ?coll/i.test(query) ? DAIRY_BRANDS.slice(1) : /crystal/i.test(query) ? DAIRY_BRANDS.slice(0, 1) : DAIRY_BRANDS, "We carry two dairy brands, Crystal Creamery and McColl’s. Tap a name to ask if we bring that in.");

  const goesWith = GOES_WITH.test(query) && !FLAVOR.test(query) && !/co2|topo|dispens/i.test(query) && find(PRODUCTS, query).length === 0;
  if ((NOT_HERE.test(query) && !FLAVOR.test(query)) || INGREDIENT.test(query) || goesWith) return { items: [], near: false };

  const other = rivalIn(query);
  if (other) {
    // "diet pepsi" is closest to Diet Coke, and "pepsi syrup" to Coca-Cola syrup.
    const rest = other.rest.replace(EXTRA, " ").trim();
    const picked = rest ? find([...other.rival.items, ...SODAS.filter((p) => other.rival.say === SODA_SAY && !other.rival.items.includes(p))], rest) : [];
    return { ...close([...picked, ...other.rival.items.filter((p) => !picked.includes(p))], other.rival.say), rival: true };
  }

  if (FIZZY.test(query) && !/topo|seagram/i.test(query)) return close(/ginger|tonic|mixer/i.test(query) ? MIXERS : FIZZ);

  // Their milk isn't listed by item either.
  if (/\b(?:crystal(?: creamery)?|mc ?colls?)\b.*\bmilks?\b/i.test(query)) return close(find(DAIRY_BRANDS, /crystal/i.test(query) ? "crystal" : "mccoll"));

  const milk = /\bmilks?\b/i.test(query);
  // "1%" is a kind of milk, not the start of "12 oz".
  const fat = /(\d+(?:\.\d+)?) ?%/.exec(query);
  if (milk || fat || /^(?:skim|non ?-?fat|reduced ?-?fat|low ?-?fat|half ?-?pints?)$/i.test(query)) {
    if (OTHER_MILK.test(query) || (fat && fat[1] !== "1")) {
      // The low-fat milk is nearer to skim than the whole milk is.
      const lean = /skim|non ?-?fat|free|reduced|2 ?%/i.test(query) && !/lactose/i.test(query);
      const low = (p: Product) => Number(!p.id.startsWith("milk-lowfat"));
      return close(bySize(lean ? [...MILKS].sort((a, b) => low(a) - low(b)) : MILKS, query));
    }
    const kind = MILKS.filter((p) => (fat || /\blow ?-?fat\b/i.test(query) ? p.id.startsWith("milk-lowfat") : true));
    const rest = tidy(query.replace(/\d+ ?%/g, " ").replace(/\blow ?-?fat\b|\b(?:jugs?|bottles?)\b/gi, " "));
    const exact = rest ? find(kind, rest) : kind;
    if (exact.length > 0) return { items: inside(/school|kids|small|single/i.test(typed) ? bySize(exact, typed) : exact), near: false };
    return close(bySize(kind, query));
  }

  // A gallon of water is one gallon, not the 1.6 gal jug.
  if (/\bwaters?\b/i.test(query) && /(?<![\d.] ?-?)\bgallons?\b/i.test(query)) return close(bySize(WATERS, query));
  if (/\bwaters?\b/i.test(query) && !/vitamin|smart|topo|coconut|flavou?red/i.test(query)) {
    const waters = /\bbottle|pack|case/i.test(typed) ? BOTTLES : WATERS;
    const rest = tidy(query.replace(/\bwaters?\b/gi, " ").replace(/\b(?:purified|drinking|bottled?s?|plain|pure)\b/gi, " "));
    if (!rest) return { items: inside(/school|kids|small|single/i.test(typed) ? bySize(WATERS, typed) : waters), near: false };
    const exact = find(waters, rest);
    if (exact.length > 0) return { items: inside(exact), near: false };
    return close(bySize(waters, query));
  }

  if (FLAVOR.test(query)) {
    const flavored = find(PRODUCTS, query);
    if (flavored.length > 0) return { ...close(flavored), flavor: true };
  }
  if (/^(?:fruit )?juices?$/i.test(query)) return { items: inside(JUICES), near: false };
  if (/\bjuice ?box(?:es)?\b/i.test(query)) return close(JUICES);

  const items = find(pool, query);
  if (items.length > 0) return { items, near: false };

  // Drop the size and the container: "2 liter coke", "coke bottle".
  const plain = tidy(query.replace(SIZE, " ").replace(HOLDS, " "));
  if (plain && plain !== query) {
    const near = find(pool, plain);
    // Someone after a bottle or a 12-pack wants cans before syrup.
    const last = (p: Product) => Number(p.group === "fountain" && !/gal/i.test(query));
    if (near.length > 0) return { items: bySize(near, query).sort((a, b) => last(a) - last(b)), near: true };
  }
  const kind = KINDS.find(([word]) => word.test(query));
  if (kind) return close(kind[1]);
  // Still typing: "gato" is on its way to Gatorade.
  const start = fold(query).replaceAll(" ", "");
  const coming = start.length > 3 ? RIVALS.find(({ names }) => names.some((name) => name.replaceAll(" ", "").startsWith(start))) : undefined;
  return coming ? { ...close(coming.items, coming.say), rival: true } : { items: [], near: false };
}
