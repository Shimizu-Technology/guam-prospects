import { hasPack, readPacks } from "./packs";
import { fitOf, lidSearch, readLids } from "./lids";
import { CONTACT, flat, GROUPS, item, ITEMS, kindOf, nameOf, noteOf, STEAM, subjectOf, variantOf, type Item, type Subject } from "./lib";

/**
 * Finds items the way a kitchen asks for them. Words, measurements and codes are matched separately:
 * a size only matches a size in the same unit, and a code only matches itself. What doesn't match everything
 * asked for is never counted as a match. It waits under its own heading.
 */

export interface Answer {
  /** What was asked for, in the buyer's words, without "do you have". */
  core: string;
  found: Item[];
  /** Close, but not what was asked for. */
  near: Item[];
  nearTitle: string;
  /** What to say when nothing is an exact match. */
  head?: string;
  say?: string;
  /** Two things asked for at once, each with its own matches. */
  parts?: { title: string; items: Item[] }[];
  /** A place on the site that answers it. */
  go?: { to: string; say: string };
  /** The question when none of these is right. */
  about: string;
  /** What was typed is a sentence already, so it's never put inside another. */
  sentence?: boolean;
  /** Written questions for some of the items. */
  questions?: Map<number, string>;
  /** Said for nothing here: "60 gallon". */
  missing: string;
}

/* ---------- Reading text ---------- */

const FRACTION: Record<string, number> = { "½": 1 / 2, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 1 / 4, "¾": 3 / 4, "⅙": 1 / 6, "⅑": 1 / 9, "⅜": 3 / 8, "⅞": 7 / 8, "⅛": 1 / 8 };
const round = (n: number) => String(Math.round(n * 1000) / 1000);

/** Lowercase, no accents, and every number and unit written one way: 5½ and 5 1/2 are 5.5, 9″ is 9in. */
function canon(text: string): string {
  return text
    .replace(/(\d+)?\s?([½⅓⅔¼¾⅙⅑⅜⅞⅛])/g, (_, n: string | undefined, f: string) => (n ? round(Number(n) + FRACTION[f]!) : ` 1/${{ "½": 2, "⅓": 3, "¼": 4, "⅙": 6, "⅑": 9 }[f] ?? f} `))
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/(\d+)[ -](\d)\/(\d+)(?!\d)/g, (_, n: string, a: string, b: string) => round(Number(n) + Number(a) / Number(b)))
    .replace(/(?<![\d./])(\d)\/(\d+)(?=\s*-?\s*(?:″|"|inch|in\b|oz\b|ounce))/g, (_, a: string, b: string) => round(Number(a) / Number(b)))
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/[’'`]s\b/g, "s")
    .replace(/[“”″]|''/g, '"')
    .replace(/(\d)\s*(?:"|-?\s?inch(?:es)?\b|\s?in\b(?!\s+(?:stock|a|the|white|black|red|green|blue)\b)|-in\b)/g, "$1in ")
    .replace(/(\d)\s*-?\s*(?:ounces?|oz)\b\.?/g, "$1oz ")
    .replace(/(\d)\s*-?\s*(?:gallons?|gals?)\b\.?/g, "$1gal ")
    .replace(/(\d)\s*-?\s*(?:mm|millimet(?:er|re)s?)\b/g, "$1mm ")
    .replace(/(\d)\s*-?\s*(?:pounds?|lbs?|#(?=\s|$))\.?/g, "$1lb ")
    .replace(/(\d)\s*-?\s*(?:feet|foot|ft)\b/g, "$1ft ")
    .replace(/(\d)\s*-?\s*(?:mic(?:rons?)?)\b/g, "$1mic ")
    .replace(/(\d)\s*-?\s*mil\b/g, "$1mil ")
    .replace(/(\d)\s*-?\s*ply\b/g, "$1ply ")
    .replace(/(\d)\s*-?\s*(?:qts?|quarts?)\b/g, "$1qt ")
    .replace(/(\d)\s*-?\s*(?:ml|milliliters?)\b/g, "$1ml ")
    .replace(/(\d)\s*-?\s*(?:cm)\b/g, "$1cm ")
    .replace(/(?:\bnumber|\bno\.?|#)\s*(\d+)/g, " #$1 ")
    .replace(/(\d)in\s*(?=[x×])/g, "$1")
    .replace(/(\d)\s*(?:x|×|by)\s*(?=\d)/g, "$1x")
    .replace(/\b(?:extra|x)[- ]?large\b/g, "xl")
    .replace(/\b(?:extra|x)[- ]?small\b/g, "xs")
    .replace(/\b(powder|latex|bpa|gluten|sugar|dairy|nut)[- ]free\b/g, "$1free")
    .replace(/\bnon[- ]?stick\b/g, "nonstick")
    .replace(/\bmicro-?wav(?:e|able|eable)(?:[- ]safe)?\b/g, "microwavable")
    .replace(/\b(dishwasher|oven|freezer|food)[- ](safe|grade|proof)\b/g, "$1$2")
    .replace(/\bcompartments?\b|\bcompts?\b|\bcomps?\b/g, "compartment")
    .replace(/\bheavy[- ]duty\b/g, "heavyduty")
    .replace(/\bc[- ]?fold\b/g, "cfold")
    .replace(/\bhigh ?balls?\b/g, "hi ball")
    .replace(/(?<!iced? )\btea spoons?\b/g, "teaspoon")
    .replace(/\b(\d)[- ](?=compartment)/g, "$1 ");
}

const KEEP_S = /(?:ss|us|is)$|^(?:gas|glass)$/;
function single(word: string): string {
  if (/^k?ni[fv]e?s?$/.test(word)) return "knife";
  if (word.length < 4 || /\d/.test(word) || KEEP_S.test(word)) return word;
  if (/ies$/.test(word) && word.length > 4) return `${word.slice(0, -3)}y`;
  if (/(?:ss|x|ch|sh)es$/.test(word)) return word.slice(0, -2);
  return word.replace(/s$/, "");
}

/** Measurements, each with its unit: "12oz", "33in", "9x9", "#8". Ranges and lists carry their unit back. */
function measures(text: string): string[] {
  const out: string[] = [];
  const spread = text
    .replace(/(\d+)–(\d+) ?(oz|gal)/g, (_, a: string, b: string, unit: string) => Array.from({ length: Number(b) - Number(a) + 1 }, (_x, i) => `${Number(a) + i} ${unit}`).join(" "))
    .replace(/((?:[\d.½⅓⅔¼¾⅜⅞]+(?:, | and |, and ))+)([\d.½⅓⅔¼¾⅜⅞]+) ?(oz|mm|″|in\b)/g, (_, first: string, last: string, unit: string) => [...first.split(/, | and |, and /).filter(Boolean), last].map((n) => `${n} ${unit}`).join(" "));
  for (const [token] of canon(spread).matchAll(/#\d+|\d+(?:\.\d+)?(?:x\d+(?:\.\d+)?)+|(?<![\w.])\d+(?:\.\d+)?(?:oz|gal|mm|in|ft|mic|mil|ply)\b/g)) {
    out.push(token);
    if (token.includes("x")) {
      const sides = token.split("x");
      // Two sides in either order, and the first side alone in inches.
      out.push(`${sides[0]}x${sides[1]}`, `${sides[1]}x${sides[0]}`, `${sides[0]}in`);
    }
  }
  return out;
}
const PART = /(?<![\d/.])1\/([2-9])(?!\d)/;

/* ---------- What each item answers to ---------- */

/** Other names a kitchen uses for the same thing. */
const ALSO: [RegExp, string][] = [
  [/^Paper cup.*(80|90) mm rim/, "coffee cup hot cup to go cup"],
  [/^Paper cup, white 4/, "espresso"],
  [/^Clear plastic cup/, "cold cup party cup iced"],
  [/^Squat plastic cup/, "party cup"],
  [/^Portion cup/, "sauce cup ramekin souffle cup condiment cup dipping cup finadene cup jello shot"],
  [/^Toilet tissue|^Jumbo toilet tissue/, "toilet paper bathroom tissue bath tissue tp"],
  [/paper towel/i, "hand towel papertowel"],
  [/^Hair net/, "hairnet"],
  [/^Bouffant cap/, "hair cover"],
  [/^Trash bag.* 12–16 gal/, "kitchen bag"],
  [/^Trash bag/, "trashbag garbage bag rubbish bag can liner bin liner drum liner"],
  [/^PVC film wrap/, "plastic wrap cling wrap cling film food wrap"],
  [/^Meat film wrap/, "plastic wrap cling wrap"],
  [/^Pallet stretch wrap/, "shrink wrap stretch film"],
  [/^Aluminum foil/, "tin foil tinfoil roll interfold"],
  [/^Aluminum (pan|oval|rectangle)/, "foil pan catering pan disposable pan"],
  [/^Aluminum pan, full/, "full size"],
  [/^Aluminum pan, half/, "half size"],
  [/^Aluminum pan cover/, "foil pan lid"],
  [/^Parchment/, "baking paper baking sheet liner"],
  [/^Steam table pan/, "hotel pan steam pan chafing pan insert pan"],
  [/^Disher/, "ice cream scoop scooper food scoop handle"],
  [/^Food portioner/, "spoodle portion spoon"],
  [/^(Super Mug|Mug|Maxim mug)/, "beer mug beer glass"],
  [/^(Pint|Flare pilsner)/, "beer glass"],
  [/^Cocktail glass/, "martini glass"],
  [/^(Wine|Tall wine)/, "wine glass"],
  [/^Champagne|^Flute/, "champagne glass"],
  [/^Tequila shooter|^Tall whiskey/, "shot glass"],
  [/^Frying pan/, "skillet fry pan"],
  [/^Cutting board/, "chopping board"],
  [/^Hinged container/, "clamshell to go box togo box takeout box take out box takeaway food container"],
  [/^Hinged container.*3 compartments/, "lunch box"],
  [/^Hinged container.*1 compartment/, "burger box sandwich box"],
  [/^Gourmet food container/, "deli container deli cup deli tub"],
  [/^Microwavable/, "food container deli container to go container togo container takeout container meal prep"],
  [/^Colossal straw/, "boba straw smoothie straw bubble tea straw wide straw"],
  [/^Beverage napkin/, "cocktail napkin bar napkin"],
  [/tambo broom/, "walis tambo soft broom"],
  [/^Coconut stick broom/, "walis tingting"],
  [/^Stainless steel (sponge|scrubber)/, "steel wool"],
  [/^Fold-To-Go/, "takeout box take out box togo box food container"],
  [/food (container|bowl)/, "soup container soup bowl to go noodle saimin ramen container"],
  [/^Cutlery kit/, "utensil set cutlery set"],
  [/^Plastic (fork|spoon|knife|spork)|^Wooden (fork|spoon)/, "disposable cutlery utensil"],
  [/^Housekeeping gloves/, "rubber gloves cleaning gloves"],
  [/[Ss]crub|[Ss]couring|sponge/, "scrubber sponge scrub pad scouring"],
  [/^T-shirt bag/, "tshirt bag plastic bag shopping bag grocery bag"],
  [/paper bag/, "lunch bag grocery bag"],
  [/[Ss]tirrer|stir straw/, "coffee stirrer"],
  [/^Pleated chef hat|^Cook's hat/, "chef hat"],
  [/^Foam plate/, "styrofoam plate"],
  [/^Microwavable round/, "microwavable bowl"],
  [/^Poly food/, "plastic gloves food service gloves food prep gloves disposable gloves"],
  [/^(Vinyl|Blue vinyl|Latex exam|Nitrile) gloves/, "disposable gloves food service gloves"],
  [/^Moist towelette/, "wet wipes hand wipe wet nap wetnap"],
  [/^Griddle|^Grill brick/, "griddle cleaner grill cleaner"],
  [/^Cocktail shaker/, "bar shaker martini shaker"],
  [/^Pitcher/, "water pitcher water jug"],
  [/^(Beverage glass|Hi-Ball|Collins)/, "water glass drinking glass"],
  [/^Tumbler/, "plastic cup water cup"],
  [/^Cocktail parasols/, "umbrella pick drink umbrella"],
  [/^Pocket test|^Digital thermometer/, "food thermometer meat thermometer probe thermometer"],
  [/fry thermometer/, "fryer thermometer"],
  [/^Cook's knife/, "chef knife"],
  [/^Square end|^Turner|^Stiff turner|^Hamburger turner|^Perforated turner/, "spatula flipper"],
];
/** Other tools for the same job. They're offered as close, never as a match. */
const SIMILAR: [RegExp, RegExp][] = [
  [/\bplate lunch/, /^Hinged container.*3 compartments/],
  [/\bbento\b/, /^Hinged container.*3 compartments/],
  [/\bknife sharpen|\bsharpen(er|ing)|\bhoning/, /^Butcher sharpening steel/],
  [/\bsalad (box|bowl|container)|\bsandwich container/, /^Hinged container/],
  [/\bsheet pans?$/, /^Parchment pan liner/],
  [/\btowel (holder|rack)/, /^Dispenser for .*towel/],
  [/\bbroom$/, /broom/],
  [/\bnapkin (holder|rack)/, /^Dispenser for .*napkin/],
  // Another maker's name for the same kind of thing.
  [/\bsolo\b/, /^(Clear|Squat) plastic cup/],
  [/\bdixie\b/, /^Paper cup/],
  [/\bsaran\b/, /^(PVC|Meat) film wrap/],
];
const BY_GROUP: Record<string, string> = { glass: "glass glassware libbey", flatware: "silverware flatware cutlery" };
const SPOKEN: Record<string, string> = { S: "small", M: "medium", L: "large", XL: "xl", XXL: "xxl" };

/** One code of an item, with everything that's true of that code. */
interface Face {
  label: string;
  code: string;
  words: Set<string>;
  sizes: Set<string>;
  /** Numbers that stand alone or in a size. */
  numbers: Set<string>;
}
interface Entry {
  one: Item;
  faces: Face[];
  own: Set<string>;
  codes: string[];
}

const wordsIn = (text: string) =>
  canon(text)
    .replace(/#\d+|\d+(?:\.\d+)?(?:x\d+(?:\.\d+)?)+/g, " ")
    .replace(/(?<![\w.])\d+(?:\.\d+)?(?:oz|gal|mm|in|ft|mic|mil|ply)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map(single);
const numbersIn = (text: string) => canon(text).match(/(?<![a-z\d.])\d+(?:\.\d+)?/g) ?? [];

const ENTRIES: Entry[] = ITEMS.map((one) => {
  const codes = one.codes?.length ? one.codes : [["", ""] as [string, string]];
  const many = codes.length > 1;
  const said = `${noteOf(one)}${/ompostable/.test(one.detail ?? "") ? ". Compostable" : ""}`.split(". ").filter((bit) => !/^(Does not|Its listing|Listed for)/.test(bit)).join(" ");
  const also = ALSO.filter(([test]) => test.test(`${one.title} ${one.size ?? ""} ${one.detail ?? ""}`)).map(([, words]) => words);
  const names = wordsIn([one.title, said, ...also, codes.some(([, code]) => code.startsWith("3M")) ? "3m" : "", one.tags?.includes("foam") ? "foam styrofoam" : "", BY_GROUP[one.group] ?? ""].join(" "));
  // An item with several sizes says each beside its code, so only colors share the item's own size.
  const shared = many && kindOf(one) === "sizes" ? "" : (one.size ?? "");
  const square = /^Hinged/.test(one.title) && !shared.includes("×") ? ` ${parseInt(shared)} × ${parseInt(shared)}` : "";
  const pounds = /paper bag/.test(one.title) ? ` ${shared.replace(/#(\d+)/, "$1 lb")}` : "";
  return {
    one,
    own: new Set(wordsIn(`${one.title} ${many ? codes.map(([label]) => label).join(" ") : ""}`)),
    // "BHC99-1C" is how KE-BHC99-1C gets written down.
    codes: codes.flatMap(([, code]) => [code, ...code.split(/, | or |[()]/), ...(/^[A-Z]{1,2}-(?=[A-Z0-9-]*\d)[A-Z0-9-]{4,}$/.test(code) ? [code.replace(/^[A-Z]+-/, "")] : [])]).map(flat).filter(Boolean),
    faces: codes.map(([label, code]) => {
      const text = `${one.title} ${one.group === "bags" || one.group === "bags2" || /mm rim|Its listing/.test(one.detail ?? "") ? (one.detail ?? "") : ""} ${shared}${square}${pounds} ; ${label}`;
      const part = PART.exec(canon(`${shared === "Half" ? "½" : shared} ${label}`))?.[0];
      const letters = shared.split(", ").flatMap((size) => SPOKEN[size] ?? []);
      const sizes = measures(text);
      if (pounds) sizes.push(...(canon(pounds).match(/\d+lb/g) ?? []));
      if (part) sizes.push(part);
      return { label, code, words: new Set([...names, ...wordsIn(label), ...letters, ...(shared === "Full" ? ["full"] : [])]), sizes: new Set(sizes), numbers: new Set([...numbersIn(text), ...sizes.flatMap((size) => size.match(/[\d.]+/g) ?? [])]) };
    }),
  };
});
const ENTRY = new Map(ENTRIES.map((entry) => [entry.one.id, entry]));

/* ---------- Reading a search ---------- */

/** Words that say nothing about which item. */
const QUIET = new Set(
  ("a an and of the for with x in on at to by or my our your some any please size sized type kind kinds item product supply supplie supplies stuff brand restaurant commercial i we you me is are do have that this " +
    "those these want per each pcs pc cheap best quality good new wholesale bulk buy order get rim style great big from it as also set piece pair ones one more " +
    "guam tumon tamuning dededo harmon hagatna agana yigo mangilao barrigada saipan rota tinian today tomorrow tonight asap now friday monday tuesday wednesday thursday saturday sunday week stock available sale").split(" "),
);
/** Words that describe a thing. They can go unmatched and still leave something close, but they never name the thing. */
const DESCRIBING = new Set(
  ("black white red blue green yellow tan beige brown clear gray grey pink purple orange amber gold silver colored color natural kraft small medium large xl xs xxl jumbo mini giant tall short long wide deep shallow " +
    "heavy heavyduty duty light weight standard thick thin plain round square rectangular oval regular disposable reusable paper plastic wooden wood foam styrofoam steel stainless metal aluminum glass bamboo rubber latex vinyl nitrile poly nylon cotton silicone " +
    "bagasse compostable biodegradable eco recyclable recycled bio latexfree bpafree powderfree dishwashersafe ovensafe freezersafe foodsafe foodgrade nonstick microwavable wrapped unwrapped perforated flat full half folded cfold bathroom compartment can").split(" "),
);
const COLOR = /^(black|white|red|blue|green|yellow|tan|beige|brown|clear|gr[ae]y|pink|purple|orange|amber|gold|silver|natural|kraft|colored?)$/;
const ECO = /^(compostable|biodegradable|eco|recyclable|recycled|bio)$/;
/** Real things a kitchen asks for that aren't on the list. They're never read as a misspelling of something that is. */
const REAL = new Set(
  ("ladle whisk wool fuel scale platter saucer candle kettle mixer blender grater greater basket scissor shear sterno pizza cake carrier sleeve holder coat shoe mat rag soap bleach sanitizer degreaser bucket cart table chair wok burner stove oven toaster " +
    "teapot thermos cooler ice machine rice cooker juicer sieve colander funnel tray plate rack shelf timer torch lighter label tape marker pen towel cloth linen menu sign syrup sugar salt pepper sauce soup salad sandwich burger bread butter beef pork " +
    "fish chicken noodle pasta coffee tea water wine beer soda milk cream dixie rubbermaid hobart vitamix parking saran solo ziploc glad charger bowl dish mug pot stock mask goggle vest boot trap filter battery bulb wax butcher waffle crepe donut cookie cone cork opener corkscrew " +
    "peeler zester masher tenderizer tablecloth doily skewer potato sushi hood vent sink faucet drain grease freezer refrigerator fridge wire cable paint hammer drill screw nail wrench ladder hose spray bottle jar tin box crate pallet bin").split(" ").flatMap((word) => [word, single(word)]),
);
const VOCABULARY = new Map<string, number>(GROUPS.flatMap((g) => wordsIn(g.name)).map((word) => [word, 1]));
for (const entry of ENTRIES) for (const word of new Set(entry.faces.flatMap((face) => [...face.words]))) VOCABULARY.set(word, (VOCABULARY.get(word) ?? 0) + 1);

/** How far one word is from another. A letter left out, doubled or swapped with its neighbor costs less than a wrong one. */
function slips(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      let best = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1.2));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, before[j - 2]! + 1);
      row.push(best);
    }
    before = last;
    last = row;
  }
  return last[b.length]!;
}
/** The word on the list a misspelling was meant to be. */
function respell(word: string): string | undefined {
  if (word.length < 4 || /\d/.test(word) || REAL.has(word) || QUIET.has(word)) return undefined;
  const allowed = word.length > 6 ? 2.4 : 1.2;
  let best: [string, number] | undefined;
  for (const [known, count] of VOCABULARY) {
    if (known.length < 3 || /\d/.test(known) || Math.abs(known.length - word.length) > 2) continue;
    // Four letters are too few to change one: "wool" isn't "wood".
    const cost = slips(word, known) + (known[0] === word[0] ? 0 : 0.6);
    const limit = word.length === 4 ? 1 : known[0] === word[0] ? allowed : 1.7;
    if (cost > limit) continue;
    const at = cost - Math.min(count, 50) / 1000;
    if (!best || at < best[1]) best = [known, at];
  }
  return best?.[0];
}

interface Ask {
  core: string;
  /** A question, not a thing: "can you fix my fryer". */
  sentence: boolean;
  withLid: boolean;
  words: string[];
  sizes: string[];
  numbers: string[];
  codes: string[];
  /** Words nothing on the list has. */
  unknown: string[];
}

const LEAD = /^(?:hi|hello|hafa adai|good (?:morning|afternoon))?[\s,!.]*(?:(?:do|does|can|could|would|will) (?:you|u|they|i|we|evertrade)(?: guys)? (?:have|carry|sell|stock|supply|get|order|buy)|have you got|got|how much (?:is|are|for|does|do)|what(?:'s| is| are) the (?:price|cost)s? (?:of|for|on)|(?:price|cost|quote)s? (?:of|for|on)|i(?:'m| am) looking for|looking for|i(?:'d| would) like|(?:i |we )?(?:need|want)(?: to (?:buy|order|get))?|show me|where can i (?:get|buy|find)|find)\s+(?:(?:any|some|a|an|the|your)\s+)?/i;
const TAIL = /[\s,]*(?:please|thanks|thank you|pls|in stock|available|for sale|cost|prices?|pricing|do you have (?:it|them)|how much)?[\s?.!]*$/i;
/** How many to buy. It stays in the message and never decides what matches. */
const HOW_MANY = /(?<![\w.#/-])(?:\d+(?:\.\d+)?|a|an|one|two|three|four|five|six|ten|half a)?\s*-?\s*(?:cases?|cs|cartons?|dozens?|doz|dz|packs? of|packages? of|boxes of|box of|bags of|rolls of|sleeves? of|pieces?|pcs?|counts?|ct|pk|packs?|each|ea)\b(?: of)?(?=\s|$)/gi;

function read(query: string): Ask {
  let core = query.trim().replace(/\s+/g, " ");
  const bare = core.replace(LEAD, "").replace(TAIL, "").trim();
  if (bare) core = bare;
  const sentence = /^(?:can|could|do|does|is|are|what|when|where|how|who|will|which|why|would|should|did)\b/i.test(core) || core.split(" ").length > 9;
  const withLid = /\b(?:with|and|w\/|&|\+)\s*(?:matching |the )?(?:lids?|covers?|tops?)\b/i.test(core);
  let text = core.replace(/^(?:is|are) there (?:(?:a|an|any) )?/i, "").replace(/\s*(?:\b(?:with|and)|w\/|&|\+)\s*(?:matching |the )?(?:lids?|covers?|tops?)\b/gi, " ");
  text = text.replace(HOW_MANY, (all, at: number) => (/^\s*(each|ea|packs?|pcs?|pieces?)\s*$/i.test(all) && at === 0 ? all : " "));
  const pan = /\bpans?\b/i.test(text) && !/sheet|liner|parch|fry|dust/i.test(text);
  if (pan) for (const [word, part] of [["half", "1/2"], ["third", "1/3"], ["quarter", "1/4"], ["sixth", "1/6"], ["ninth", "1/9"]] as const) text = text.replace(new RegExp(`\\b${word}\\b`, "gi"), ` ${part} `);
  text = canon(text);
  const out: Ask = { core, sentence, withLid, words: [], sizes: [], numbers: [], codes: [], unknown: [] };
  text = text.replace(PART, (all) => {
    out.sizes.push(all);
    return " ";
  });
  text = text.replace(/#\d+|(?<![\w.])\d+(?:\.\d+)?(?:x\d+(?:\.\d+)?)+(?:in\b)?|(?<![\w.])\d+(?:\.\d+)?(?:oz|gal|mm|in|ft|mic|mil|ply|lb|qt|ml|cm)\b/g, (all) => {
    out.sizes.push(all.replace(/(x.*)in$/, "$1"));
    return " ";
  });
  const typed = text.split(/[^a-z0-9.\-()/]+/).map((w) => w.replace(/^[-./()]+|[-./()]+$/g, "")).filter(Boolean);
  for (const word of typed) {
    const code = flat(word);
    const alone = typed.length === 1 && !out.sizes.length;
    if ((/\d/.test(code) && /[a-z]/.test(code) && code.length > 2) || /^\d{4,}$/.test(code) || (alone && /^\d{2,3}$/.test(code))) {
      if (CODES.has(code) || CODES.has(`c${code}`)) {
        out.codes.push(CODES.has(code) ? code : `c${code}`);
        continue;
      }
    }
    if (/^\d+(\.\d+)?$/.test(word)) out.numbers.push(round(Number(word)));
    else out.words.push(...word.replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean).map(single));
  }
  // "Gloves L" is a size. Anywhere else a letter alone says nothing.
  if (out.words.length > 1) out.words = out.words.map((word) => ({ s: "small", m: "medium", l: "large" })[word] ?? word);
  out.words = out.words.filter((word) => !QUIET.has(word) && word.length > (/\d/.test(word) ? 0 : 1));
  return out;
}
const CODES = new Set(ENTRIES.flatMap((entry) => entry.codes));

/** Joins and splits words the way the list writes them ("tea spoon", "papertowel"), then mends spelling. */
function mend(ask: Ask): { words: Set<string>[]; plain: string[]; fixed: string } {
  const words = [...ask.words];
  for (let i = 0; i + 1 < words.length; i += 1) {
    const joined = words[i]! + words[i + 1]!;
    if (VOCABULARY.has(joined) && !(VOCABULARY.has(words[i]!) && VOCABULARY.has(words[i + 1]!) && ENTRIES.some((e) => e.faces[0]!.words.has(words[i]!) && e.faces[0]!.words.has(words[i + 1]!)))) words.splice(i, 2, joined);
  }
  let fixed = ask.core;
  const plain: string[] = [];
  const sets = words.flatMap((word, i): Set<string>[] => {
    if (VOCABULARY.has(word)) {
      plain.push(word);
      return [new Set([word])];
    }
    for (let at = 3; at <= word.length - 3; at += 1) {
      const [a, b] = [single(word.slice(0, at)), single(word.slice(at))];
      if (VOCABULARY.has(a) && VOCABULARY.has(b)) {
        plain.push(a, b);
        return [new Set([a]), new Set([b])];
      }
    }
    // Still typing: the start of a word finds the words that start with it.
    const starts = (i === words.length - 1 ? word.length > 1 : word.length > 4) && !REAL.has(word) && !DESCRIBING.has(word) ? [...VOCABULARY.keys()].filter((known) => known.startsWith(word)) : [];
    if (starts.length) {
      plain.push(word);
      return [new Set(starts)];
    }
    const meant = DESCRIBING.has(word) ? undefined : respell(word);
    if (meant) {
      plain.push(meant);
      fixed = fixed.replace(new RegExp(`\\b${word}(?:e?s)?\\b`, "i"), (was) => (/s$/i.test(was) && !/s$/.test(meant) ? `${meant}s` : meant));
      return [new Set([meant])];
    }
    ask.unknown.push(word);
    plain.push(word);
    return [new Set([word])];
  });
  return { words: sets, plain, fixed };
}

/* ---------- Matching ---------- */

const hasWord = (face: Face, any: Set<string>) => [...any].some((word) => face.words.has(word));
const hasSize = (face: Face, size: string) => face.sizes.has(size);
const hasNumber = (face: Face, n: string) => face.numbers.has(n);

interface Wants {
  words: Set<string>[];
  sizes: string[];
  numbers: string[];
}
const matching = (entry: Entry, want: Wants) => entry.faces.filter((face) => want.words.every((any) => hasWord(face, any)) && want.sizes.every((size) => hasSize(face, size)) && want.numbers.every((n) => hasNumber(face, n)));

const isLid = (one: Item) => one.group === "lids" || one.title.startsWith("Aluminum pan cover");
/** A dispenser or a spare part goes with something else, so it follows that thing unless it was asked for. */
const partOf = (one: Item) => (one.title.startsWith("Dispenser for") ? "dispenser" : (/^Cutting board (rack)|^Can opener (blade)|^Knife (holder) part/.exec(one.title)?.slice(1).find(Boolean) ?? ""));

function rank(entries: Entry[], plain: string[], pan: boolean): Item[] {
  const noun = plain.filter((word) => !DESCRIBING.has(word)).at(-1) ?? plain.at(-1) ?? "";
  const place = ({ one, own }: Entry) => {
    const part = partOf(one);
    if (part === "dispenser" && plain.includes("dispenser") && /napkin|towel/.test(plain.join(" "))) return -1;
    const starts = (word: string) => own.has(word) || [...own].some((mine) => mine.startsWith(word));
    const title = wordsIn(one.title.split(/,| for | with /)[0]!);
    return (part && !plain.includes(part) ? 5 : 0) + (isLid(one) && !plain.includes("lid") ? 4 : 0) + (plain.every(starts) ? 0 : starts(noun) ? 1.5 : 3) + (title.at(-1) === noun || title[0] === noun ? 0 : 0.5) + (pan && one.id !== STEAM ? 0.7 : 0);
  };
  return entries.map((entry) => ({ entry, at: place(entry) })).sort((a, b) => a.at - b.at).map(({ entry }) => entry.one);
}

/** How far a size asked for is from what an item comes in, in the same unit. */
function away(entry: Entry, sizes: string[]): number {
  let far = 0;
  for (const size of sizes) {
    const [, n, unit] = /^#?([\d.]+)(\D*)/.exec(size) ?? [];
    // A bare "scoop size 16" is a number like #16 when the item goes by number.
    const kin = size.startsWith("#") || (!unit && entry.faces.some((face) => [...face.sizes].some((have) => have.startsWith("#")))) ? "#" : size.includes("x") ? "x" : unit;
    const mine = entry.faces.flatMap((face) => [...face.sizes]).filter((have) => (kin === "#" ? have.startsWith("#") : kin === "x" ? have.includes("x") : have.endsWith(kin!) && !have.includes("x") && !have.startsWith("#") && !have.includes("/")));
    far += mine.length ? Math.min(...mine.map((have) => Math.abs(parseFloat(have.replace("#", "")) - Number(n)))) : 1000;
  }
  return far;
}

const say = (words: string[]) => words.join(" ");
/** A size or word as the buyer typed it, for a sentence. */
function asTyped(core: string, token: string): string {
  const [, n, unit] = /^([\d.]+)(oz|gal|mm|in|ft|mic|mil|ply|lb|qt|ml|cm)$/.exec(token) ?? [];
  if (n) return `${n} ${{ in: "inch", gal: "gallon" }[unit!] ?? unit}`;
  const share = { "1/2": "half", "1/3": "third", "1/4": "quarter", "1/6": "sixth", "1/9": "ninth" }[token];
  if (share && new RegExp(`\\b${share}\\b`, "i").test(core)) return share;
  if (/^#|\dx\d|\//.test(token)) return token.replace(/x/g, " × ");
  return new RegExp(`\\b${token}\\w*`, "i").exec(core)?.[0] ?? { latexfree: "latex free", bpafree: "BPA free", powderfree: "powder free", heavyduty: "heavy duty" }[token] ?? token;
}

/** The heading never repeats what was typed. The question below it does, once. */
const UNMATCHED = "Couldn't match that wording";
const quote = (text: string) => `“${text}”`;
const carry = (ask: Ask) => (ask.sentence ? `${ask.core.replace(/^./, (c) => c.toUpperCase()).replace(/[?.!]*$/, "")}?` : `Do you carry ${quote(ask.core)}? What does it cost?`);
const none = (ask: Ask, more: Partial<Answer> = {}): Answer => ({ core: ask.core, found: [], near: [], nearTitle: "Not the same, but close", about: carry(ask), missing: "", head: UNMATCHED, ...more });

/* ---------- Questions about the business, not an item ---------- */

const SERVICE: [RegExp, string, string][] = [
  [/\bdeliver(?:y|ies|s)?\b|\bshipping\b|\bship\b/i, "Order before noon for same-day delivery", "Orders after 12 PM are delivered the next day. After noon on Saturday, ask which day."],
  [/\b(?:hours?|open(?:ing)? (?:today|now|late|sunday|saturday|on)|closed?|closing|what time)\b/i, "Open Monday to Saturday", "Monday to Thursday 8:30 AM to 4:00 PM, Friday to 5:00 PM, Saturday to 12:30 PM."],
  [/\b(?:address|location|located|directions|where are you|pick ?up|parking)\b/i, "In Harmon", `${CONTACT.street}, ${CONTACT.city}`],
  [/\b(?:phone|email|fax|contact)\b/i, `Call ${CONTACT.phone}`, `Fax and email are on the contact page.`],
  [/\b(?:jobs?|hiring|career|repair|fix|broken|install(?:ation)?|parts|rental?|rent|lease|credit|account|invoice|payment|pay|returns?|refund|price list|catalog(?:ue)?|discounts?|terms|minimum order|samples?|warranty)\b/i, "Ask Evertrade about that", "This list only covers items. Send the question as you typed it, or call."],
];

function service(ask: Ask): Answer | null {
  const hit = SERVICE.find(([test]) => test.test(ask.core));
  if (!hit) return null;
  const about = ask.sentence ? carry(ask) : `I have a question: ${ask.core}.`;
  return none(ask, { head: hit[1], say: hit[2], go: { to: "/contact", say: "Hours, delivery and how to reach them" }, about });
}

/* ---------- Search ---------- */

const FOR_IT = /^(?:(?:deep|gas|electric|flat) )?(?:fryer|refrigerator|freezer|fridge|oven|grill|griddle|broiler|ketchup|mustard|salt|pepper|salt pepper|cheese|candy|jelly|ice cream|noodle|spaghetti|salad)$/;

const NAMED: Record<string, string> = { "1/2": "Half size", "1/3": "Third size", "1/4": "Quarter size", "1/6": "Sixth size", "1/9": "Ninth size", full: "Full size" };
/** Steam pans come in each size, but not every depth. Says what is listed. */
function panDepths(size: string, depth: string): string {
  const depths = [...new Set(item(STEAM).codes!.filter(([label]) => (size === "full" ? label.startsWith("Full") : canon(label).includes(size))).map(([label]) => /, (\S+)″ deep/.exec(label)![1]!))];
  const last = depths.pop();
  return `${NAMED[size]} steam table pans are listed ${depths.length ? `${depths.join(", ")} and ${last}` : last} inches deep. ${depth.replace("in", "").replace(".5", "½")} inch isn't listed.`;
}

function general(ask: Ask, group: string): Answer {
  const pool = group ? ENTRIES.filter((entry) => entry.one.group === group) : ENTRIES;

  // A code finds itself. Codes that only start the same are close, not the same.
  const whole = flat(ask.core);
  const begins = !ask.codes.length && whole.length > 3 && /\d/.test(whole) && /[a-z]/.test(whole) && !ask.sizes.length && ENTRIES.some((entry) => entry.codes.some((code) => code.startsWith(whole) || code.startsWith(`c${whole}`)));
  const spelled = CODES.has(whole) && whole.length > 2;
  if (ask.codes.length || begins || spelled || (ask.words.length + ask.numbers.length === 1 && !ask.sizes.length)) {
    const typed = ask.codes.length && !spelled ? ask.codes : [whole];
    const exact = pool.filter((entry) => typed.some((code) => entry.codes.includes(code)));
    const starts = (code: string) => typed.some((one) => one.length > 3 && /\d/.test(one) && code !== one && (code.startsWith(one) || code.startsWith(`c${one}`)));
    const alike = pool.filter((entry) => !exact.includes(entry) && entry.codes.some(starts));
    // "TB-M" is one bag's whole code and only the start of "TB-M (BIO)".
    const entire = (entry: Entry) => Number(!entry.faces.some((face) => typed.includes(flat(face.code)) || typed.includes(flat(face.code).replace(/^c(?=k|h)/, ""))));
    exact.sort((a, b) => entire(a) - entire(b));
    if (exact.length) return { core: ask.core, found: exact.map((entry) => entry.one), near: alike.map((entry) => entry.one), nearTitle: "Codes that start the same", about: carry(ask), missing: "" };
    if (alike.length) return { core: ask.core, found: alike.sort((a, b) => a.codes[0]!.length - b.codes[0]!.length).map((entry) => entry.one), near: [], nearTitle: "", about: carry(ask), missing: "" };
  }

  const { words, plain, fixed } = mend(ask);
  const pan = plain.includes("pan") && !plain.some((word) => /^(aluminum|foil|fry|frying|parchment|liner|dust|sheet|disposable|catering|oval|roaster)$/.test(word));
  const want: Wants = { words, sizes: ask.sizes, numbers: ask.numbers };
  const base = { core: fixed, near: [] as Item[], nearTitle: "Not the same, but close", about: carry(ask), missing: "" };
  if (!words.length && !want.sizes.length && !want.numbers.length) return none(ask);

  const text = plain.join(" ");
  const similar = SIMILAR.filter(([test]) => test.test(text)).flatMap(([, title]) => pool.filter((entry) => title.test(entry.one.title)));
  const refused = /\bice scoop\b/.test(text) || (/\bsheet pan$/.test(text) && !/liner|parchment/.test(text)) || (/\bcan$/.test(text) && !/opener/.test(text));
  let hits = refused ? [] : pool.filter((entry) => matching(entry, want).length);
  const rimmed = want.sizes.some((size) => size.endsWith("mm"));
  if (!plain.includes("lid") && !rimmed && hits.some((entry) => !isLid(entry.one))) hits = hits.filter((entry) => !isLid(entry.one));
  // The name of a whole kind ("kitchen", "cleaning supplies") brings that kind, unless an item carries the word itself.
  if (!refused && plain.length && !want.sizes.length && !want.numbers.length && !hits.some((entry) => plain.every((word) => entry.own.has(word)))) {
    const kinds = GROUPS.filter((g) => plain.every((word) => wordsIn(g.name).some((mine) => mine === word || (word.length > 4 && mine.startsWith(word)))));
    if (kinds.length && kinds.length < 3) hits = [...hits, ...pool.filter((entry) => kinds.some((g) => g.id === entry.one.group) && !hits.includes(entry))];
  }
  // "Deep fryer" and "ketchup" are named by things made for them. Those aren't the fryer or the ketchup.
  if (hits.length && FOR_IT.test(text)) return none(ask, { ...base, core: ask.core, near: rank(hits, plain, pan), nearTitle: "Not the same, but made for it" });
  if (hits.length) {
    const found = rank(hits, plain, pan);
    return { ...base, found, near: similar.map((entry) => entry.one).filter((one) => !found.includes(one)) };
  }
  if (similar.length) {
    const sheet = /\bsheet pan$/.test(text);
    return none(ask, { ...base, core: ask.core, near: similar.map((entry) => entry.one), say: sheet ? "Sheet pans aren't listed. These are the liners." : undefined, head: UNMATCHED });
  }
  if (refused) return none(ask);

  // Two things at once: "tongs, gloves".
  const bits = ask.core.split(/\s*(?:,(?!\d{3}\b)|;|&|\+|\band\b|\bor\b)\s*/i).filter(Boolean);
  if (bits.length > 1) {
    const last = plain.at(-1)!;
    const parts = bits.map((bit) => {
      const [whole, shared] = [bit, `${bit} ${last}`].map((one) => search(one, group));
      return { title: "", items: whole!.found.length ? whole!.found : shared!.found };
    });
    // Each part is headed by the kind it's in.
    for (const part of parts) part.title = GROUPS.find((g) => g.id === part.items[0]?.group)?.name ?? part.title;
    if (parts.every((part) => part.items.length)) return { ...base, found: [...new Set(parts.flatMap((part) => part.items))], parts };
    const some = parts.filter((part) => part.items.length);
    if (some.length) return { ...base, found: some.flatMap((part) => part.items), parts: some, say: "Only part of that matched. Your whole question goes in the message." };
  }

  // Leave out as little as possible, descriptions before sizes, and never the thing itself.
  if (ask.unknown.some((word) => !DESCRIBING.has(word))) return none(ask);
  const droppable: { cost: number; token: string; from: Partial<Wants> }[] = [
    ...plain.flatMap((word, i) => (DESCRIBING.has(word) ? [{ cost: COLOR.test(word) || ECO.test(word) || /free$|safe$|grade$/.test(word) ? 1 : /^(foam|styrofoam|paper|bagasse|steel|stainless|bamboo|wooden|wood)$/.test(word) ? 2.4 : /^(small|medium|large|xl|xs|xxl)$/.test(word) ? 1.2 : 1.6, token: word, from: { words: [words[i]!] } }] : [])),
    ...want.sizes.map((size) => ({ cost: PART.test(size) ? 3 : 2, token: size, from: { sizes: [size] } })),
    ...want.numbers.map((n) => ({ cost: 1.8, token: n, from: { numbers: [n] } })),
  ].slice(0, 6);
  const noun = plain.filter((word) => !DESCRIBING.has(word)).length || plain.at(-1) !== "can";
  let best: { cost: number; entries: Entry[]; tokens: string[] } | undefined;
  for (let mask = 1; noun && mask < 1 << droppable.length; mask += 1) {
    const gone = droppable.filter((_, i) => mask & (1 << i));
    const cost = gone.reduce((sum, one) => sum + one.cost, 0);
    if (best && cost >= best.cost) continue;
    const left: Wants = {
      words: words.filter((one) => !gone.some((g) => g.from.words?.includes(one))),
      sizes: want.sizes.filter((one) => !gone.some((g) => g.from.sizes?.includes(one))),
      numbers: want.numbers.filter((one) => !gone.some((g) => g.from.numbers?.includes(one))),
    };
    const names = plain.filter((word) => !gone.some((g) => g.token === word));
    // Something has to be left that names a thing.
    if (!names.some((word, i) => !DESCRIBING.has(word) || (i === names.length - 1 && /^(glass|foil|foam)$/.test(word)))) continue;
    const free = gone.find((g) => /free$/.test(g.token))?.token.replace(/free$/, "");
    const entries = pool.filter((entry) => matching(entry, left).length && !(free && entry.own.has(free)) && (!isLid(entry.one) || plain.includes("lid")));
    if (entries.length) best = { cost, entries, tokens: gone.map((g) => g.token) };
  }
  if (!best) return none(ask);
  // "500 cups" is how many. The message keeps it.
  const many = best.tokens.every((token) => want.numbers.includes(token) && Number(token) >= 20 && Number.isInteger(Number(token)) && !want.sizes.length);
  if (many) return { ...base, core: ask.core, found: rank(best.entries, plain, pan), near: [] };
  const eco = best.tokens.some((token) => ECO.test(token));
  const sizes = best.tokens.filter((token) => /\d/.test(token) && !PART.test(token));
  const sorted = rank(best.entries, plain, pan).map((one) => ENTRY.get(one.id)!);
  sorted.sort((a, b) => (eco ? Number(!b.one.tags?.includes("bio")) * -1 + Number(!a.one.tags?.includes("bio")) : 0) || (sizes.length && !pan ? away(a, sizes) - away(b, sizes) : 0));
  const missing = say(best.tokens.map((token) => asTyped(ask.core, token)));
  const share = want.sizes.find((size) => PART.test(size)) ?? (pan && plain.includes("full") ? "full" : undefined);
  const depth = share && [...want.sizes, ...want.numbers.map((n) => `${n}in`)].find((size) => /^[\d.]+in$/.test(size));
  return none(ask, {
    ...base,
    core: ask.core,
    near: sorted.slice(0, 12).map((entry) => entry.one),
    missing,
    head: UNMATCHED,
    say: pan && share && depth ? panDepths(share, depth) : `The list doesn't say ${quote(missing)} for these.`,
  });
}

/** Everything a search brings back. `found` holds only what matches all of it. */
export function search(query: string, group = ""): Answer {
  const typed = read(query);
  const pool = group ? ITEMS.filter((one) => one.group === group) : ITEMS;
  // A printed code is matched whole, before anything in it is read as a size or a pack.
  const { rest, packs } = CODES.has(flat(typed.core)) ? { rest: typed.core, packs: [] } : readPacks(typed.core, (pair) => ENTRIES.some((entry) => entry.faces.some((face) => face.sizes.has(pair))), ITEMS);
  if (!packs.length) return { ...find(query, group), sentence: typed.sentence };
  const fits = (one: Item) => packs.every((pack) => hasPack(one, pack));
  const bare = !read(rest).words.length && !read(rest).sizes.length && !read(rest).codes.length;
  const answer = bare ? none(typed, { near: [] }) : find(rest, group);
  const all = bare ? pool.filter(fits) : answer.found;
  const found = all.filter(fits);
  const others = all.filter((one) => !fits(one));
  const base = { ...answer, core: typed.core, about: carry(typed), sentence: typed.sentence, parts: undefined };
  if (found.length) return { ...base, found, near: others.length ? others : answer.near, nearTitle: others.length ? "The same kind, in other packs" : answer.nearTitle, head: undefined, say: undefined };
  if (!others.length) return { ...base, found: [], head: answer.head ?? UNMATCHED };
  return { ...base, found: [], near: others, nearTitle: "The same kind, in other packs", head: UNMATCHED, say: "The list doesn't give that pack for these.", questions: undefined };
}

function find(query: string, group: string): Answer {
  const ask = read(query);
  const lids = !group || group === "lids" ? readLids(ask.withLid ? ask.core.replace(/\b(?:with|and|w\/|&|\+)\s*(?:matching |the )?(?:lids?|covers?|tops?)\b/gi, " ") : ask.core) : null;
  if (lids) {
    // A lid's own code, or a word no cup answers to, is an ordinary search.
    const other = lids.odd.filter((word) => !DESCRIBING.has(single(word)) && !QUIET.has(word));
    // The list names Karat on its cups and napkins and on no lid, so the lids come back as close.
    const known = other.some((word) => word !== "karat" && (CODES.has(flat(word)) || CODES.has(`c${flat(word)}`) || VOCABULARY.has(single(word)) || REAL.has(single(word))));
    if (!known) {
      const answer = lidSearch(lids);
      if (answer) {
        const odd = [...other, ...lids.odd.filter((word) => !other.includes(word))];
        const about = answer.about ?? carry(ask);
        const base = { core: ask.core, nearTitle: answer.nearTitle ?? "Not the same, but close", questions: answer.questions, about, missing: "" };
        if (odd.length && answer.found.length) {
          const missing = say(odd);
          return { ...base, found: [], near: [...answer.found, ...answer.near], nearTitle: "Not the same, but close", head: UNMATCHED, say: `The list doesn't say ${quote(missing)} for these.`, questions: undefined, missing, about: carry(ask) };
        }
        return { ...base, found: answer.found, near: answer.near, head: answer.found.length ? undefined : (answer.head ?? UNMATCHED), say: answer.say };
      }
    }
  }
  const answer = general({ ...ask, words: [...ask.words], unknown: [] }, group);
  if (!answer.found.length && !answer.parts) {
    const about = service(ask);
    if (about) {
      const rest = ask.core.replace(SERVICE.find(([test]) => test.test(ask.core))![0], " ").replace(/\b(?:do|does|you|can|free|same|day|is|are|the|what|your|on|to|for|of|time|late|how|much|when|where|time|open|opening|close|closed|closing|hours?)\b/gi, " ").trim();
      const items = rest && read(rest).words.length ? search(rest, group) : undefined;
      return items?.found.length ? { ...items, core: ask.core, say: about.say, go: about.go, about: about.about } : about;
    }
  }
  return answer;
}

/** The codes of an item that a search asked for: "1/3 pan" is the two third-size pans. None when it asked for all of them. */
export function codesAsked(one: Item, query: string): [string, string][] {
  const codes = one.codes ?? [];
  if (codes.length < 2 || !query.trim()) return [];
  const ask = read(query);
  const typed = ask.codes.length && !CODES.has(flat(ask.core)) ? ask.codes : [flat(ask.core)];
  // "C9091" is one color's whole code and the start of the other's.
  const whole = codes.filter(([, code]) => typed.includes(flat(code)));
  if (whole.length) return whole.length < codes.length ? whole : [];
  const byCode = codes.filter(([, code]) => [code, ...code.split(/, | or |[()]/)].map(flat).some((mine) => typed.some((t) => mine === t || (t.length > 3 && /\d/.test(t) && mine.startsWith(t)))));
  if (byCode.length) return byCode.length < codes.length ? byCode : [];
  const { words } = mend(ask);
  const entry = ENTRY.get(one.id)!;
  let left = entry.faces;
  // Each word and size narrows the codes, unless none of them has it.
  const tests: ((face: Face) => boolean)[] = [...ask.sizes.map((size) => (face: Face) => hasSize(face, size)), ...words.map((any) => (face: Face) => hasWord(face, any)), ...ask.numbers.map((n) => (face: Face) => hasNumber(face, n))];
  for (const test of tests) {
    const having = left.filter(test);
    if (having.length) left = having;
  }
  return left.length < codes.length ? left.map((face) => [face.label, face.code]) : [];
}

const LOOSE = /^(a|an|of|for|the|with|and|my|size|to|in|lid|oz)$/;
/** The message about one result: the item, what the buyer asked for if the item doesn't already say it, and a question that fits both. */
export function askFor(one: Item, answer: Answer | null): Subject {
  const about = subjectOf(one);
  if (!answer?.core) return about;
  const wanted = codesAsked(one, answer.core);
  const subject = wanted.length === 1 ? variantOf(one, ...wanted[0]!) : about;
  // The codes a search asked for come first, and each choice keeps the search too.
  if (subject.pick && wanted.length) subject.pick.of.sort((a, b) => Number(wanted.some(([, c]) => c === b.code)) - Number(wanted.some(([, c]) => c === a.code)));
  const written = answer.questions?.get(one.id);
  const found = answer.found.includes(one);
  const code = subject.rows.find(([label]) => label === "Code")?.[1];
  const lids = readLids(answer.core) === null && /\b(?:with|and|w\/|&|\+)\s*(?:matching |the )?(?:lids?|covers?|tops?)\b/i.test(answer.core) && fitOf(one.id);
  // "Can you fix my can opener?" is the question, whichever opener it's about.
  // "Compostable cups": the cups are listed, so the question is about that version of them.
  const quality = found ? undefined : /^(compostable|biodegradable|recyclable|recycled|heavy duty)$/i.exec(answer.missing)?.[0].toLowerCase();
  const which = code ?? nameOf(one);
  const version = quality && (quality !== "heavy duty" && /bagasse|paper|wooden|bamboo/i.test(one.title) ? `Is ${which} ${quality}? What does it cost?` : `Is there a ${quality} version of ${which}? What does it cost?`);
  const question = version && !answer.sentence ? version : answer.go && found ? answer.about : written ?? (found ? (lids ? `Do you have ${code ?? "this"} and a lid that fits it? What do they cost?` : undefined) : answer.sentence ? `${answer.about} The closest I found is ${code ?? nameOf(one)}.` : `Do you carry ${quote(answer.core)}? The closest I found is ${code ?? nameOf(one)}. What does it cost?`);
  const dress = (to: Subject): Subject => {
    const next: Subject = { ...to, rows: [...to.rows], question: question ?? to.question };
    const said = canon([to.name, ...to.rows.map(([, value]) => value), next.question ?? "", one.size ?? ""].join(" "));
    const told = new Set(said.match(/[a-z0-9.#/]+/g)?.map(single) ?? []);
    const flatSaid = flat(said);
    const all = (canon(answer.core).match(/[a-z0-9.#/]+/g) ?? []).every((word) => LOOSE.test(word) || told.has(single(word)) || (flat(word).length > 3 && flatSaid.includes(flat(word))));
    if (!all) next.rows.push(["Looking for", answer.core]);
    return next;
  };
  const dressed = dress(subject);
  if (subject.pick) dressed.pick = { ...subject.pick, of: subject.pick.of.map((choice) => ({ ...choice, subject: dress(choice.subject) })) };
  return dressed;
}

/** The message when nothing listed is right: the buyer's own words, whole. */
export const askAnyway = (answer: Answer): Subject => ({ name: answer.go ? "something else" : answer.sentence || answer.core.length > 32 ? "another item" : quote(answer.core), rows: [], question: answer.about });
