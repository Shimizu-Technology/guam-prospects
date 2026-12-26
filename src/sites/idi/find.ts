import { searchItems } from "../../kit/search";
import { BREADS, type Bread, type SheetId } from "./data";

/**
 * The bread search. A match is the thing that was asked for, so every item knows what it is:
 * "cookie" doesn't count a cheesecake with cookie in its name, and "muffin" doesn't count batter.
 * Near misses go under their own heading.
 */
export interface Found {
  /** What was typed, without "do you have" and the like. */
  wanted: string;
  /** The same without "2 cases of", for the page to say. The message keeps all of it. */
  thing: string;
  items: Bread[];
  /** Only a filling or a flavor was typed: the items have the word in their names but aren't that thing. */
  flavor: boolean;
  near: Bread[];
  where?: "bakery" | SheetId;
  /** The typed words say more than the item does (a size, a count), so the message should repeat them. */
  detail: boolean;
}

/** What each item is, by the last words of its name, plus other true names for the same thing. */
const KINDS: [RegExp, string][] = [
  [/bagel$/, "bagel"],
  [/ciabatta/, "ciabatta bread square"],
  [/loaf$/, "loaf bread"],
  [/buns$/, "bun"],
  [/croissant dough/, "dough"],
  [/croissant$/, "croissant crescent pastry"],
  [/cheesecake$/, "cheesecake cake dessert"],
  [/cake$/, "cake dessert"],
  [/tiramisu/, "tiramisu"],
  [/brownie$/, "brownie dessert"],
  [/cookie$/, "cookie dessert"],
  [/muffin$/, "muffin"],
  [/batter$/, "batter"],
  [/roll$/, "roll pastry"],
  [/^puff pastry/, "puff dough sheet"],
  [/dough sheet$/, "sheet"],
  [/scone$/, "scone pastry"],
  [/danish$/, "danish pastry"],
  [/claw danish$/, "claw"],
  [/napoleon$/, "napoleon pastry"],
  [/breakfast claw/, "claw pastry"],
  [/horns/, "horn pastry"],
  [/snails$/, "snail pastry"],
  [/donuts$/, "donut"],
  [/snowball$/, "snowball"],
];
/** The same word, spelled another way. */
const SAME: Record<string, string> = { doughnut: "donut", hotdog: "hot dog", burger: "hamburger", choc: "chocolate", choco: "chocolate", pastrie: "pastry", ny: "new york", natures: "nature’s", tiramasu: "tiramisu", snoball: "snowball", crossaint: "croissant", crossant: "croissant", crossiant: "croissant", croisant: "croissant", croissont: "croissant", croisont: "croissant", crosant: "croissant", crescent: "croissant" };

const low = (s: string) => s.toLowerCase().replace(/[’'‘`]/g, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** "tomatoes" as "tomato", "berries" as "berry". */
const single = (w: string) => (w.length < 4 ? w : w.replace(/(cook|brown|smooth)ies$/, "$1ie").replace(/([^k])ies$/, (all, c: string) => (/(?:cookie|brownie|smoothie)$/.test(all) ? all : `${c}y`)).replace(/(o|ss|x|z|ch|sh)es$/, "$1").replace(/([^su])s$/, "$1"));

const kindsOf = (b: Bread) => new Set(KINDS.filter(([re]) => re.test(low(b.name))).flatMap(([, k]) => k.split(" ")));
const kinds = new Map(BREADS.map((b) => [b.id, kindsOf(b)]));
const EVERY_KIND = new Set([...kinds.values()].flatMap((k) => [...k]));
const nameWords = new Set(BREADS.flatMap((b) => low(`${b.name} ${b.brand}`).split(/[^a-z0-9]+/).map(single)));

/** One slip, or two letters swapped. */
function slip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const x = a.slice(i);
  const y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

/** Breads and pastries a Guam kitchen may ask for that aren't in the list. */
const OTHER_BREADS = new Set(
  "pandesal ensaymada ensaimada sourdough brioche naan pita focaccia baguette batard boule rye pumpernickel challah flatbread lavash roti chapati paratha panettone stollen babka biscuit pretzel crumpet hopia monay malasada empanada eclair profiterole macaron macaroon tart strudel cannoli churro turnover cobbler pie tortilla croutons crouton breadstick kaiser hoagie bolillo toast bread bun roll loaf pastry waffle pancake cupcake".split(" "),
);
/** Words that can come before a plain "bread", "bun" or "roll" and still mean bread. */
const BREAD_KINDS = new Set(
  "garlic white wheat whole sour dinner hawaiian sweet french italian soft potato raisin banana cinnamon milk ube coconut cheese texas sliced sandwich slider pullman butter multigrain grain sesame gluten free corn cornbread apple cherry pumpkin pecan egg portuguese spanish steamed cream fresh frozen sticky honey burger pan de sal english keto vegan artisan mini large small long plain toasted onion oat bread".split(" "),
);

const PRODUCE =
  "produce fruit vegetable veggie salad greens romaine lettuce iceberg tomato onion scallion shallot leek potato carrot celery cabbage broccoli cauliflower cucumber zucchini squash pumpkin eggplant pepper capsicum jalapeno ginger garlic mushroom spinach kale chard arugula herb cilantro parsley basil mint thyme rosemary corn bean asparagus radish daikon beet bokchoy choy choi apple orange lemon lime grape melon watermelon cantaloupe honeydew pineapple mango papaya banana avocado strawberry blueberry raspberry blackberry berry cherry peach plum pear nectarine apricot kiwi pomegranate grapefruit tangerine mandarin coconut";
/**
 * Food words that belong to another price sheet. They only choose which sheet to point at;
 * the page never says an item is on it.
 */
const FOODS: { sheet: SheetId; words: Set<string> }[] = [
  { sheet: "snack", words: new Set("snack chip candy cracker popcorn".split(" ")) },
  { sheet: "cheese", words: new Set("cheese cheddar mozzarella parmesan provolone swiss gouda feta brie ricotta jack gruyere havarti".split(" ")) },
  { sheet: "produce", words: new Set(PRODUCE.split(" ")) },
];
const FOOD_WORDS = new Set(FOODS.flatMap((f) => [...f.words]));
/** Words that describe one of those foods without turning it into something else. "Juice" and "sauce" aren't here. */
const DESCRIBE = new Set("fresh whole red green yellow white purple baby sweet organic local ripe seedless large small medium jumbo kettle corn bell russet roma vine cherry gala fuji navel yukon gold napa butter leaf sliced diced shredded grated crumbled block blue goat cream american pepper string snap hot asian bok choy choi salad tortilla potato bag box case".split(" "));

const FILLERS = /^(?:hi|hello|please|can i get|can you (?:get|send)(?: me)?|do you (?:guys )?(?:have|carry|sell|stock)|have you got|you have|i need|we need|i want|i am looking for|im looking for|looking for|need|any|some|got|the|a|an|price(?:s)? (?:of|for|on)|how much (?:is|are|for)|cost of|where (?:is|are))\s+/i;
const TAIL = /[?!.,]+$|\s+(?:please|price|prices|pls|today|in stock)$/i;
/** "do you have naan?" is a search for naan. */
export function wantedOf(typed: string): string {
  let q = typed.trim().replace(/\s+/g, " ").replace(/[’‘]/g, "'");
  for (let before = ""; before !== q; ) {
    before = q;
    q = q.replace(FILLERS, "").replace(TAIL, "").trim();
  }
  return (q || typed.trim()).replace(/'/g, "’");
}

const UNIT: Record<string, string> = { oz: "oz", ounce: "oz", ounces: "oz", lb: "lb", lbs: "lb", pound: "lb", pounds: "lb", ea: "ct", each: "ct", ct: "ct", count: "ct", pc: "ct", pcs: "ct", piece: "ct", pieces: "ct", cut: "ct", slice: "ct", slices: "ct", mm: "mm", inch: "in", inches: "in", in: "in", '"': "in", pkg: "pkg", package: "pkg", packages: "pkg", pack: "any", pk: "any", packs: "any" };
const MEASURE = /(\d+(?:\.\d+)?)\s*-?\s*(ounces?|oz|lbs?|pounds?|each|ea|count|ct|pcs?|pieces?|cut|slices?|mm|inch(?:es)?|in\b|"|pkg|packages?|packs?|pk)?(?![a-z0-9])/g;
/** "2 cases of" is how many they want, not which one. */
const AMOUNT = /\b(?:\d+|a|one|two|three|four|five|six|ten)\s*(?:cases?|boxes|box|dozens?|dz|trays?|bags?)\b(?:\s+of)?|\b(?:half )?dozen\b|\bcase of\b|\b(?:cases?|boxes) of\b/g;

type Measure = [value: string, unit: string];
const measures = (text: string): Measure[] => [...text.matchAll(MEASURE)].map((m) => [m[1] ?? "", UNIT[m[2] ?? ""] ?? ""]);
const sizes = new Map(BREADS.map((b) => [b.id, measures(low(`${b.size ?? ""} , ${b.pack}`))]));
/** Whole numbers, in the right unit: "4 oz" isn't 4 mm, and 2 isn't 20. */
const fits = (b: Bread, [value, unit]: Measure) =>
  (sizes.get(b.id) ?? []).some(([v, u]) => Number(v) === Number(value) && (unit === "" || unit === u || (unit === "any" && (u === "ct" || u === "pkg" || u === "")) || (unit === "ct" && u === "" && b.pack.startsWith(v))));

/** Close to what was typed, but not it. */
const CLOSE: [RegExp, RegExp][] = [
  [/\b(?:whole wheat|brown|multi ?grain|whole grain|wheat)\b(?: bread| loaf)?$/, /wheat loaf/i],
  [/\b(?:sliced|sandwich|toast|pullman|texas)\b.*\b(?:bread|loaf|toast)\b|^toast$/, /loaf$/i],
  [/\b(?:slider|brioche|kaiser|potato|sesame)\b.*\b(?:bun|roll)$/, /hamburger buns/i],
  [/\b(?:panini|hoagie|sub|focaccia|ciabatta|french|italian|dinner|bread)\b.*\b(?:roll|bun|bread)$|^(?:panini|focaccia|hoagie)$/, /ciabatta/i],
  [/\b(?:cinnamon|sticky|honey) bun$/, /cinnamon roll/i],
  [/\b(?:apple pie|apple turnover|apple strudel|strudel|turnover)$/, /apple danish/i],
  [/\b(?:pain au chocolat)$/, /^chocolate bar croissant|chocolate fudge croissant/i],
  [/\bcupcake$/, /muffin$/i],
  [/\b(?:phyllo|filo)\b/, /puff pastry/i],
  [/\b(?:oatmeal|oatmeal raisin) cookie$/, /oat raisin/i],
  [/\bbear claw$/, /breakfast claw/i],
  [/^croissant dough$|^dough$/, /muffin dough/i],
];
/** A bread with one of these in its name is its own thing, not a kind of white loaf. */
const OWN_THING = new Set([...OTHER_BREADS].filter((w) => !["toast", "bread", "bun", "roll", "loaf", "pastry"].includes(w)));
/** Fillings, flavors and other foods that only turn up inside a name here. */
const FLAVORS = new Set("cheese cream butter peanut chocolate fudge nut almond blueberry banana apple oat chip cinnamon raisin custard cappuccino honey wheat oreo hot dog hamburger bear".split(" "));
/** With one of these in front, a cake or a roll isn't baked goods at all. */
const NOT_BAKED = new Set("fish crab rice shrimp egg spring sushi toilet paper lumpia ice tootsie beef pork chicken potstickers towel urinal soap layer foil film".split(" "));

/** Same last word, different food: an English muffin isn't a muffin, a dinner roll isn't a cinnamon roll, a cream puff isn't puff pastry. */
const OTHER_THING = /\benglish muffin$|\bcream puff$|\b(?:hawaiian|dinner|kaiser|sourdough|french|italian|potato|soft|sub|hoagie|bread|sweet|ciabatta) roll$/;

const uniq = (list: Bread[]) => [...new Set(list)];

function where(asked: string[], raw: string): Found["where"] {
  // "Cheese slices" and "snack packs" are cheese and snacks.
  const words = asked.length > 1 && /^(?:slice|block|wheel|pack|shred)$/.test(asked[asked.length - 1] ?? "") ? asked.slice(0, -1) : asked;
  const last = words[words.length - 1] ?? "";
  const known = (w: string, list: Set<string>, long = 6) => list.has(w) || (w.length >= long && ![...FOOD_WORDS, ...OTHER_BREADS, ...EVERY_KIND, ...nameWords].includes(w) && [...list].some((x) => x.length >= long - 1 && x[0] === w[0] && slip(w, x)));
  if (/\bpan de sal\b|\bpan de leche\b|\bspanish bread\b/.test(raw)) return "bakery";
  const plain = /^(?:bread|bun|roll|loaf|toast|pastry|pie)$/;
  if (known(last, OTHER_BREADS) || EVERY_KIND.has(last)) {
    const rest = words.slice(0, -1);
    if (rest.some((w) => NOT_BAKED.has(w) && w !== "egg") || (rest.includes("oreo") && last === "cookie")) return undefined;
    if (rest.includes("egg") && last === "roll") return undefined;
    if (last === "batter" && !rest.some((w) => nameWords.has(w))) return undefined;
    if (!plain.test(last) && !EVERY_KIND.has(last)) return "bakery";
    if (rest.every((w) => BREAD_KINDS.has(w) || nameWords.has(w) || known(w, OTHER_BREADS) || known(w, FOOD_WORDS))) return "bakery";
    return undefined;
  }
  if (words.some((w) => w === "frozen" || w === "freezer" || w === "freeze")) return "freeze";
  const hit = FOODS.find((f) => known(last, f.words));
  if (!hit) return undefined;
  if (last === "salad" && words.length > 1 && !words.slice(0, -1).every((w) => /^(?:green|garden|fresh|spring|bag|organic|romaine|kale|spinach)$/.test(w))) return undefined;
  return words.slice(0, -1).every((w) => DESCRIBE.has(w) || known(w, FOOD_WORDS)) ? hit.sheet : undefined;
}

export function find(typed: string): Found {
  const wanted = wantedOf(typed);
  const thing = wanted.replace(new RegExp(AMOUNT, "gi"), " ").replace(/\s+/g, " ").trim() || wanted;
  const text = low(wanted).replace(AMOUNT, " ").trim();
  const sized = measures(text);
  const raw = text
    .replace(MEASURE, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\bbread sticks?$/, "breadstick")
    .replace(/\b(hot ?dog|hamburger|burger) rolls?$/, "$1 bun")
    .replace(/\b(do(?:ugh)?nut|bagel|brownie|cookie|cheesecake) (?:holes?|bites?)$/, "$1")
    .trim();
  /** Donut holes aren't donuts, so donuts are only close. */
  const bites = /\b(?:holes?|bites?)$/.test(text) && !/(?:hole|bite)s?$/.test(raw);
  const words = raw
    .split(" ")
    .filter((w) => w && !/^(?:and|of|with|the|a|an|for|or)$/.test(w))
    .map(single)
    .map((w) => SAME[w] ?? w)
    .flatMap((w) => w.split(" "))
    .map((w) => {
      if (w.length < 5 || nameWords.has(w) || EVERY_KIND.has(w) || FOOD_WORDS.has(w) || OTHER_BREADS.has(w)) return w;
      return [...EVERY_KIND].find((k) => k.length > 4 && k[0] === w[0] && slip(w, k)) ?? w;
    });
  const phrase = words.join(" ");
  const kindsAsked = words.filter((w) => EVERY_KIND.has(w));
  const others = words.filter((w) => !EVERY_KIND.has(w));
  const is = (b: Bread, k: string) => kinds.get(b.id)?.has(k) ?? false;
  const isAll = (b: Bread) => kindsAsked.every((k) => is(b, k) || (low(b.name).includes(k) && kindsAsked.some((x) => x !== k && is(b, x))));

  if (words.length === 0) {
    const items = sized.length > 0 ? BREADS.filter((b) => sized.every((m) => fits(b, m))) : [];
    return { wanted, thing, items, near: [], flavor: false, where: undefined, detail: sized.length > 0 };
  }

  const pool = BREADS.filter(isAll);
  const worded = others.length > 0 ? searchItems(pool, others.join(" "), (b) => low(`${b.name} ${b.brand}`)) : pool;
  const nameOf = (b: Bread) => low(b.name).split(/[^a-z0-9]+/).map(single);
  // "Cheese" means the word itself, not the start of "cheesecake", when some names have it whole.
  const whole = kindsAsked.length === 0 ? worded.filter((b) => others.every((w) => nameOf(b).includes(w))) : [];
  const items = ((words.length === 1 && words[0] === "bag") || bites ? [] : whole.length > 0 ? whole : worded).filter((b) => sized.every((m) => fits(b, m)));
  const brandOnly = kindsAsked.length === 0 && items.length > 0 && items.every((b) => others.every((w) => low(b.brand).includes(w)));
  const flavor = kindsAsked.length === 0 && items.length > 0 && !brandOnly && others.some((w) => FLAVORS.has(w)) && !/^(?:honey )?wheat$/.test(phrase);

  // What's close: the right thing in another size, the same thing made another way, or the nearest cousin.
  const near: Bread[] = [];
  if (!flavor && !brandOnly) {
    if (items.length === 0 && sized.length > 0) near.push(...worded);
    const last = words[words.length - 1] ?? "";
    const made = kindsAsked.filter((k) => k !== "dough" && k !== "batter" && k !== "sheet");
    // Dough and batter for the thing asked for.
    if (made.length > 0 && !words.includes("dough") && !words.includes("batter")) {
      const raws = BREADS.filter((b) => /dough|batter/.test(low(b.name)) && made.every((k) => low(b.name).split(/[^a-z]+/).includes(k)));
      near.push(...(others.length > 0 ? searchItems(raws, others.join(" "), (b) => low(`${b.name} ${b.brand}`)) : raws));
    }
    // "Choco chip muffins": the chocolate muffin is close too.
    if (items.length === 0 && near.length > 0 && kindsAsked.length === 1 && others.length > 1) near.push(...pool.filter((b) => others.some((w) => nameOf(b).includes(w))));
    near.push(...CLOSE.filter(([ask]) => ask.test(phrase)).flatMap(([, re]) => BREADS.filter((b) => re.test(b.name))));
    const odd = others.some((w) => NOT_BAKED.has(w));
    const head = last === "dough" || last === "batter" ? made[made.length - 1] : last;
    if (items.length === 0 && near.length === 0 && !odd && !OTHER_THING.test(phrase) && !others.some((w) => OWN_THING.has(w)) && !(/^(?:bread|loaf)$/.test(last) && others.some((w) => /^(?:garlic|corn|banana|pumpkin|soda|zucchini)$/.test(w))) && head && made.includes(head) && head !== "pastry") near.push(...BREADS.filter((b) => is(b, head)));
  }
  // Something baked that isn't in the list still points at the bakery, whatever its flavor.
  const baked = near.length > 0 && kindsAsked.includes(words[words.length - 1] ?? "") && !others.some((w) => NOT_BAKED.has(w)) && phrase !== "oreo cookie";
  const spot = items.length === 0 || flavor ? (where(words, raw) ?? (baked ? "bakery" : undefined)) : undefined;
  return { wanted, thing, items, near: uniq(near).filter((b) => !items.includes(b)), flavor, where: spot, detail: sized.length > 0 || low(wanted).search(AMOUNT) >= 0 };
}
