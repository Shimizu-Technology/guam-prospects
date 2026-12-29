import { alsoCalled, nearTo } from "./names";
import { spellOut } from "./plain";
import type { CatalogItem, PlaceId } from "./sort";
import { asTyped, tradeMarks } from "./trade";

export interface Line extends CatalogItem {
  places: PlaceId[];
}

/** An amount as a buyer says it: 40 lb, 128 oz, 9 inch. */
export interface Size {
  n: number;
  unit: string;
}

/**
 * One printed line, taken apart. Every part of a search is only ever compared with the part of the
 * line it belongs to, so a count can't match an item number and a price can't match a pack.
 */
export interface Read {
  /** What the thing is: "cracker" on a rice cracker, but not "rice". */
  heads: Set<string>;
  /** Every word in its name, and in its other names. */
  words: Set<string>;
  /** Words only in one of its other names, and what that name is a name for: "stock" is only there in "stock bones". */
  only: Map<string, Set<string>>;
  brand: Set<string>;
  /** Words that only come after "with": the bun on a slider. */
  side: Set<string>;
  /** The printed words one at a time, with nothing joined. */
  raw: Set<string>;
  /** The name as one run of words, to look for a phrase in. */
  flat: string;
  /** How it's prepared, as the marks printed on it: head on, skinless, breaded. */
  marks: Set<string>;
  /** Pairs printed in the name, in order: 16/20 to the pound, 80/20 beef. */
  counts: Set<string>;
  /** Sizes printed in the name. */
  sizes: Size[];
  /** From and to, where a size is a range: 55-60 gal. */
  ranges: [Size, Size][];
  /** Shapes: 9x9, 18x1000. */
  shapes: Set<string>;
  /** How many packs in the case, and what's in each. */
  packs: number;
  each: Size | null;
  /** The pack as it might be typed: 4/10lb, 4/10. */
  packed: Set<string>;
  /** Something you pour, so its ounces could be a gallon. */
  fluid: boolean;
  /** Whole numbers printed in the name that aren't sizes. */
  numbers: Set<string>;
  /** The maker's own numbers, printed in the name. */
  codes: Set<string>;
  /** The printed name as a run of words with nothing joined, the brand first. `named` is where the name starts. */
  run: string[];
  named: number;
  near: { tokens: string[]; rank: number }[];
}

/** Two or three words that are one thing. Read the same way in the list and in the search box. */
const ONE_THING: [RegExp, string][] = [
  [/\bhot ?dogs?\b/g, "hotdog"],
  [/\bcorn ?dogs?\b/g, "corndog"],
  [/\bice[- ]?creams?\b/g, "icecream"],
  [/\brib[- ]?eyes?\b/g, "ribeye"],
  [/\bt[- ]?bones?\b/g, "tbone"],
  [/\bporter ?house\b/g, "porterhouse"],
  [/\bstrip ?loins?\b/g, "striploin"],
  [/\bshort ?loins?\b/g, "shortloin"],
  [/\bshort ?ribs?\b/g, "shortrib rib"],
  [/\bspare ?ribs?\b/g, "sparerib rib"],
  [/\bpop ?corn\b/g, "popcorn"],
  [/\bhash ?browns?\b/g, "hashbrown"],
  [/\btater[- ]?(?:tots?|puffs?)\b/g, "tatertot"],
  [/\bpot ?stickers?\b/g, "potsticker"],
  [/\bwon ?tons?\b/g, "wonton"],
  [/\begg ?rolls?\b/g, "eggroll"],
  [/\bspring ?rolls?\b/g, "springroll"],
  [/\bpeanut ?butters?\b/g, "peanutbutter"],
  [/\bcorn(?:ed)? beef\b/g, "cornedbeef"],
  [/\b(?:cha|char|chair|chaa?) (?:siu|siew|shu|sui)\b/g, "charsiu"],
  [/\bcorn ?starch\b/g, "cornstarch"],
  [/\bbread ?crumbs?\b/g, "breadcrumb"],
  [/\btooth ?picks?\b/g, "toothpick"],
  [/\bchop ?sticks?\b/g, "chopstick"],
  [/\bfish ?balls?\b/g, "fishball"],
  [/\bmilk ?fish\b/g, "milkfish"],
  [/\bcuttle ?fish\b/g, "cuttlefish"],
  [/\bjelly ?fish\b/g, "jellyfish"],
  [/\bdim ?sum\b/g, "dimsum"],
  [/\bshao ?(?:xing|hsing)\b/g, "shaoxing"],
  // Chicken tenders. A "tender" by itself is a cut of beef chuck.
  [/\btenders\b/g, "1tender"],
  [/\bwater ?chestnuts?\b/g, "waterchestnut"],
  [/\btea ?bags?\b/g, "tea teabag"],
  [/\bsoy ?sauces?\b/g, "soy sauce"],
  [/\bpork ?bell(?:y|ies)\b/g, "pork belly"],
  [/\btrash ?bags?\b/g, "trash bag"],
  [/\bice[- ]?teas?\b|\biced[- ]teas?\b/g, "icedtea tea"],
  [/\bsiu ?mai\b|\bsui ?mai\b/g, "siumai"],
  [/\bfive ?spice\b/g, "fivespice"],
  [/\bmac (?:and|n|&) cheese\b/g, "macaroni cheese"],
  [/\b(?:thighmeat)\b/g, "thigh meat"],
  [/\bshankmeat\b/g, "shank meat"],
  [/\bcreamstyle\b/g, "cream style"],
  [/\b(?:t[- ]?shirt)\b/g, "tshirt"],
  [/\bto[- ]?go\b/g, "togo"],
  [/\btake[- ]?(?:out|away)\b/g, "takeout"],
  [/\bcarry[- ]?out\b/g, "carryout"],
  [/\bclam ?shells?\b/g, "clamshell"],
  [/\bzip[- ]?lo(?:c|ck|k)\b/g, "ziploc"],
  [/\bzipper\b/g, "zipper"],
  [/\bvermi?celli\b/g, "vermicelli"],
  [/\bdrum ?sticks?\b/g, "drumstick"],
  [/\bsea ?weeds?\b/g, "seaweed"],
  // Claims a line makes. claims.ts reads those, so here they're not words at all.
  [/\b(?:milder\/)?(?:less sodium|reduced fat|no msg|no salt(?: added)?)\b|\b(?:gluten|sugar)[- ]?free\b/g, " "],
  [/\bheavy[- ]duty\b/g, "heavyduty"],
  [/\bextra[- ]virgin\b/g, "extravirgin"],
  [/\ball[- ]purpose\b|\ba\.p\./g, "allpurpose"],
  [/\bcom'l\b/g, "commercial"],
  [/\bjalapenos?\b/g, "jalapeno"],
  [/\bsmoked? sauce\b|\bliquid smoke\b/g, "liquidsmoke"],
  [/\bsweet ?n ?low\b|\bsweet & low\b/g, "sweetnlow"],
  [/\bbaby ?back\b/g, "babyback"],
  [/\bsaint louis\b|\bst\.? louis\b/g, "stlouis"],
  [/\bporterhouse\b/g, "porterhouse"],
  [/\bcook ?ware\b/g, "cookware"],
  // Things with a name of their own. Reading them a word at a time finds something else.
  [/\bdragon ?fruits?\b/g, "dragonfruit"],
  [/\bstar ?fruits?\b/g, "starfruit"],
  [/\bpassion ?fruits?\b/g, "passionfruit"],
  [/\bjack ?fruits?\b/g, "jackfruit"],
  [/\bbread ?fruits?\b/g, "breadfruit"],
  [/\bred rice\b/g, "redrice"],
  // Bean thread, not rice.
  [/\blong rice\b/g, "longrice"],
  [/\b(?:mac|macaroni) salads?\b/g, "macaronisalad"],
  [/\b(?:potato|egg|fruit|tuna|chicken|green|garden|cucumber) salads?\b/g, "madesalad"],
  [/\bhair ?nets?\b/g, "hairnet"],
  [/\bdeep ?fryers?\b/g, "deepfryer"],
  [/\btray ?packs?\b/g, "traypack"],
  [/\bluncheon meats?\b/g, "luncheonmeat"],
  [/\bfoie ?gras\b/g, "foiegras"],
  [/\bbell peppers?\b/g, "bellpepper"],
  [/\bsnow peas?\b/g, "snowpea"],
  [/\bsun ?flower oil\b/g, "sunfloweroil"],
  [/\bbok ?choys?\b/g, "bokchoy"],
  [/\b(?:diet|coca)[- ]?(?:coke|cola|pepsi)\b/g, "coke"],
  [/\bcream cheese\b/g, "creamcheese"],
  [/\bsour cream\b/g, "sourcream"],
  [/\bbaking soda\b/g, "bakingsoda"],
  [/\bal purpose\b/g, "allpurpose"],
  // "Chili with beans" isn't CHILI W/O BEANS.
  [/\b(?:w\/o(?:ut)?|without) ([a-z]{3,}?)s?\b/g, "without$1"],
  [/\bhoney-dipt\b/g, "honeydipt"],
];
const ANY_ONE_THING = new RegExp(ONE_THING.map(([many]) => many.source).join("|"));
/** Tables looked up by a typed word have nothing inherited in them, so "constructor" isn't a word they know. */
const table = <T,>(words: Record<string, T>): Record<string, T | undefined> => Object.assign(Object.create(null), words);
const JOINED = table({
  shortrib: "short rib",
  sparerib: "spare rib",
  hotdog: "hot dog",
  corndog: "corn dog",
  icecream: "ice cream",
  tbone: "T-bone",
  hashbrown: "hash brown",
  tatertot: "tater tot",
  eggroll: "egg roll",
  springroll: "spring roll",
  peanutbutter: "peanut butter",
  cornedbeef: "corned beef",
  charsiu: "char siu",
  breadcrumb: "bread crumb",
  tshirt: "T-shirt",
  togo: "to go",
  takeout: "take out",
  carryout: "carry out",
  heavyduty: "heavy duty",
  extravirgin: "extra virgin",
  allpurpose: "all purpose",
  babyback: "baby back",
  waterchestnut: "water chestnut",
  fivespice: "five spice",
  siumai: "siu mai",
  dimsum: "dim sum",
  dragonfruit: "dragon fruit",
  redrice: "red rice",
  longrice: "long rice",
  macaronisalad: "macaroni salad",
  hairnet: "hair net",
  luncheonmeat: "luncheon meat",
  foiegras: "foie gras",
  bellpepper: "bell pepper",
  snowpea: "snow pea",
  bokchoy: "bok choy",
  creamcheese: "cream cheese",
  sourcream: "sour cream",
  bakingsoda: "baking soda",
  liquidsmoke: "liquid smoke",
  stlouis: "St. Louis",
  icedtea: "iced tea",
  deepfryer: "deep fryer",
  traypack: "tray pack",
  "1tiger": "black tiger",
  "1headon": "head-on",
  "1headoff": "head-off",
  "1shellon": "shell-on",
  "1shelloff": "shell-off",
  "1tailon": "tail-on",
  "1tailoff": "tail-off",
  "1peeled": "peeled and deveined",
  "1skinon": "skin-on",
  "1skinoff": "skinless",
  "1bonein": "bone-in",
  "1boneless": "boneless",
  "1hl": "H/L",
  "1ho": "H/O",
  "1so": "S/O",
  "1son": "S-ON",
  "1tender": "tenders",
});
/** A word of ours, back in a buyer's words. */
export const spoken = (w: string) => JOINED[w] ?? w.replace(/^without(?=[a-z])/, "without ");

const SAME_WORD = table({
  shredded: "shred",
  sliced: "slice",
  grated: "grate",
  diced: "dice",
  chopped: "chop",
  crushed: "crush",
  cubed: "cube",
  smoked: "smoke",
  smoky: "smoke",
  minced: "mince",
  granulated: "granulate",
  toasted: "roast",
  roasted: "roast",
  filet: "fillet",
  prawn: "shrimp",
  ckd: "cooked",
  precooked: "cooked",
  catsup: "ketchup",
  lite: "light",
  lrg: "large",
  med: "medium",
  veg: "vegetable",
  veggie: "vegetable",
  choc: "chocolate",
  hlvs: "halve",
  half: "halve",
  feet: "foot",
  leaves: "leaf",
  knives: "knife",
  loaves: "loaf",
  mozzerella: "mozzarella",
  shitake: "shiitake",
  marshmellow: "marshmallow",
  immitation: "imitation",
  imit: "imitation",
  imm: "imitation",
  glutious: "glutinous",
  chilli: "chili",
  chile: "chili",
  chillie: "chili",
  yogult: "yogurt",
  yoghurt: "yogurt",
  sweetend: "sweetened",
  seaseaned: "seasoned",
  blanded: "blanched",
  bisquit: "biscuit",
  senebi: "senbei",
  mackeral: "mackerel",
  bbq: "barbecue",
  barbeque: "barbecue",
  flv: "flavor",
  flav: "flavor",
  flavored: "flavor",
  flavour: "flavor",
  battered: "batter",
  breading: "breaded",
  frie: "fry",
  frying: "fry",
  unsweet: "unsweetened",
  decaffeinated: "decaf",
  sauc: "sauce",
  comp: "compartment",
  compt: "compartment",
  tshirts: "tshirt",
  blk: "black",
  clr: "clear",
  regular: "regular",
  reg: "regular",
  oz: "oz",
});

/** One of a thing: "berries" and "berry", "boxes" and "box", "fillets" and "filet". */
export function single(w: string): string {
  let s = w;
  if (/^(cook|brown|smooth|vegg)ies$/.test(w)) s = w.slice(0, -1);
  else if (/^(leaves|knives|loaves|feet|hlvs)$/.test(w)) s = w;
  else if (w === "halves") s = "halve";
  else if (w.length > 4 && w.endsWith("ies")) s = w === "fries" ? "fries" : `${w.slice(0, -3)}y`;
  else if (w.length > 4 && /(?:ss|x|z|ch|sh|to)es$/.test(w)) s = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !/(?:ss|us|is|ous)$/.test(w)) s = w.slice(0, -1);
  if (s === "fries" || s === "fry") return s;
  return SAME_WORD[s] ?? s;
}

export const plainText = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’‘`]/g, "'");

/** Trade marks and one-thing names made into single words. */
export function joinUp(s: string): string {
  let t = plainText(s);
  // Most names have none of these in them, and one look is quicker than seventy.
  if (!ANY_ONE_THING.test(t)) return t;
  for (const [many, one] of ONE_THING) t = t.replace(many, one);
  return t;
}

/** The words in a piece of text, each in its plain form. Numbers are left out: they have fields of their own. */
export const wordsIn = (s: string): string[] =>
  s
    .replace(/(?<=[a-z])['.](?=[a-z])/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => /[a-z]/.test(w) && w.length > 1 && !/^\d+[a-z]{1,2}$/.test(w))
    .map(single);

const known = new Map<string, string[]>();
/** The words in a printed name, with the names that are one thing joined. Each is only worked out once. */
export function nameWords(name: string): string[] {
  let words = known.get(name);
  if (!words) known.set(name, (words = wordsIn(joinUp(name))));
  return words;
}

const UNITS = table({
  litres: "l",
  ltrs: "l",
  gr: "g",
  lb: "lb",
  lbs: "lb",
  pound: "lb",
  pounds: "lb",
  "#": "lb",
  oz: "oz",
  ounce: "oz",
  ounces: "oz",
  kg: "kg",
  kgs: "kg",
  kilo: "kg",
  kilos: "kg",
  gm: "g",
  gms: "g",
  g: "g",
  gram: "g",
  grams: "g",
  ml: "ml",
  l: "l",
  ltr: "l",
  liter: "l",
  liters: "l",
  litre: "l",
  gal: "gal",
  gals: "gal",
  gallon: "gal",
  gallons: "gal",
  qt: "qt",
  quart: "qt",
  quarts: "qt",
  pt: "pt",
  pint: "pt",
  ct: "ct",
  cnt: "ct",
  count: "ct",
  pc: "ct",
  pcs: "ct",
  piece: "ct",
  pieces: "ct",
  "'s": "ct",
  ft: "ft",
  feet: "ft",
  foot: "ft",
  in: "in",
  inch: "in",
  inches: "in",
  '"': "in",
  mm: "mm",
  cm: "cm",
  ply: "ply",
  comp: "comp",
  compt: "comp",
  compartment: "comp",
  compartments: "comp",
  pk: "pk",
  pks: "pk",
  pkg: "pk",
  pkgs: "pk",
  pkge: "pk",
  pack: "pk",
  dzn: "doz",
  dozen: "doz",
  doz: "doz",
  roll: "roll",
  rolls: "roll",
});
const UNIT = Object.keys(UNITS)
  .sort((a, b) => b.length - a.length)
  .join("|");
export const unitOf = (typed: string) => UNITS[typed] ?? typed;
/** "50 lb", "16oz", '9"', "3-comp", "1/2 inch". */
export const SIZE = new RegExp(`(?<![\\d./a-z])(\\d+(?:\\.\\d+)?|\\.\\d+)[ -]?(${UNIT})(?![a-z])`, "g");
export const PAIR = /(?<![\d./a-z])(\d+) ?\/ ?(\d+)(?![\d/])/g;
/** Numbers with a slash or an x between them, and the unit after: "10/2", "4x10 lb", "12 × 1 lb", "6/#10", "12/4/3.25 oz". */
export const RUN = new RegExp(
  `(?<![\\d./a-z#])(#?\\d[\\d.]*#?"?(?: ?(?:x|×|\\*|\\/|by) ?\\(?#?(?:\\d[\\d.]*|\\.\\d+)(?:-\\.?\\d[\\d.]*)?#?\\)?)+)(?: ?-? ?(${UNIT})(?![a-z]))?`,
  "g"
);
export const SHAPE = /(\d+(?:\.\d+)?)"? ?x ?(\d+(?:\.\d+)?)"?(?: ?x ?(\d+(?:\.\d+)?))?/g;

const PER = table<[kind: string, much: number]>({
  lb: ["weight", 16],
  kg: ["weight", 35.274],
  g: ["weight", 0.035274],
  gal: ["liquid", 128],
  qt: ["liquid", 32],
  pt: ["liquid", 16],
  l: ["liquid", 33.814],
  ml: ["liquid", 0.033814],
  oz: ["either", 1],
  doz: ["ct", 12],
  ct: ["ct", 1],
  pk: ["ct", 1],
  roll: ["ct", 1],
});
/** Whether two amounts are the same: 16 oz is a pound, and 128 oz is a gallon if it's something you pour. */
export function sameSize(a: Size, b: Size, fluid = true): boolean {
  const [kindA, muchA] = PER[a.unit] ?? [a.unit, 1];
  const [kindB, muchB] = PER[b.unit] ?? [b.unit, 1];
  const either = (one: string, other: string) => one === "either" && (other === "weight" || (fluid && other === "liquid"));
  if (kindA !== kindB && !either(kindA, kindB) && !either(kindB, kindA)) return false;
  // Eight pounds of something printed as 128 oz is far more likely a gallon jug.
  if (a.unit !== b.unit && (a.unit === "lb" || b.unit === "lb") && Math.max(a.n * muchA, b.n * muchB) >= 128 && (a.unit === "oz" || b.unit === "oz"))
    return false;
  return Math.abs(a.n * muchA - b.n * muchB) <= 0.006 * Math.max(a.n * muchA, b.n * muchB);
}

const POURED =
  /\b(?:SAUCE|VINEGAR|OIL|JUICE|DRINK|WATER|MILK|SYRUP|DRESSING|MAYONNAISE|KETCHUP|CATSUP|MUSTARD|EXTRACT|CLEANER|BLEACH|LIQUID|SANITIZER|HONEY|SALSA|MIRIN|CREAMER|CREAM|SRIRACHA|FLUID|TEA|COLOR|MITSUKAN|SUSHI SU|MARINADE|POLISH|PINE-SOL)\b/;

export const num = (s: string) => Number(s.replace(/,/g, ""));

const RANGE = new RegExp(`(\\d+(?:\\.\\d+)?)-(\\d+(?:\\.\\d+)?) ?(${UNIT})(?![a-z])`, "g");

/** "4x10 lb", "4 × 10 lbs", "4/10#" and "4/10 LB" written one way. */
export function packKey(s: string): string {
  return plainText(s)
    .replace(/,(?=\d{3})/g, "")
    .replace(/ ?\((?!\d+x)[^)]*\)?/g, "")
    .replace(/(?<=\/\d+)p(?=\/\d)/g, "")
    .replace(/[()]/g, "")
    .replace(/(?<=\d#?) ?(?:x|×|\*|\/|by) ?(?=#?[\d.])/g, "/")
    .replace(/(?<=\/)(10)#/g, "#$1")
    .replace(/(\d) ?-? ?([a-z'"#]+)\.?(?=[\s/]|$)/g, (whole, n: string, u: string) => (UNITS[u] ? `${n}${UNITS[u]}` : whole))
    .replace(/(^|[/\s])0*\.(?=\d)/g, "$10.")
    .replace(/\s+/g, "");
}
/** Every way a printed pack might be typed: with its unit or without, and without a leading "1/". */
function packKeys(pack: string): Set<string> {
  const key = packKey(pack);
  // "6/10 PK - 220 GM" is packed 6/10.
  const keys = new Set([key, key.replace(/^1\//, ""), key.match(/^\d+(?:\/#?[\d.]+)+[a-z]*/)?.[0] ?? key, packKey(pack.split(" ")[0] ?? "")]);
  for (const k of [...keys]) keys.add(k.replace(/(?<=\d)[a-z]+$/, ""));
  return keys;
}
function packOf(pack: string): { packs: number; each: Size | null } {
  const key = packKey(pack);
  // "6/1/2 GAL" is six half gallons, not six packs of one two-gallon jug.
  const half = key.match(/^(\d+)\/1\/2(gal)$/);
  if (half?.[1]) return { packs: num(half[1]), each: { n: 0.5, unit: "gal" } };
  const m = key.match(/^((?:\d+\/)*)(\d+(?:\.\d+)?)([a-z]+)/);
  if (!m?.[2] || !m[3]) return { packs: 1, each: null };
  const packs = (m[1] ?? "")
    .split("/")
    .filter(Boolean)
    .reduce((all, n) => all * num(n), 1);
  return { packs, each: { n: num(m[2]), unit: m[3] } };
}

/** Words that name a kind of thing by themselves. Where one is printed, that's what the line is. */
export const FORMS = new Set(
  (
    "sauce soup powder paste noodle cracker biscuit cookie oil vinegar juice chip candy gummy mix drink tea bowl dumpling gyoza shumai " +
    "potsticker bao bun wrapper bag cup lid box tray container cleaner towel napkin tissue cake pie bread bagel muffin danish churro tortilla " +
    "flour starch cornstarch sugar milk cheese butter margarine dressing syrup jam jelly filling extract base pudding honey ketchup mustard salsa " +
    "relish pickle popcorn ramen udon soba somen soomen yakisoba spaghetti ravioli lasagna kit hash chowder bisque salad ball fishball stick " +
    "pancake cocoa creamer foil wrap film glove skewer chopstick toothpick straw fork spoon knife plate platter pan liner brick lighter fuel stove " +
    "rack timer holder pad water ring topping snack wafer furikake lard stuffing shortening spray polish sanitizer charcoal candle salt seasoning " +
    "chocolate pudding marinade dough shell sleeve curry kimchi seaweed nori peanutbutter springroll eggroll corndog hotdog hashbrown fries " +
    "stirrer scrubber bleach detergent towelette bib filter breadcrumb crumb brownie roll loaf footed wipe refill cutlery burger dip gravy " +
    "broth coffee quinoa sauerkraut yeast custard gelatin senbei arare pretz pocky kitkat pepero"
  ).split(" ")
);
/** Printed first, as Luen Fung prints most of its list: "SAUCE OYSTER", "CHEESE SWISS". The first word is what it is. */
const FIRST = new Set(
  (
    "sauce vinegar noodle juice oil extract drink paste starch sugar flour cheese butter margarine pudding dressing ketchup cookie cracker muffin " +
    "bagel chip honey wrapper milk creamer filling pickle syrup salsa ramen tortilla candy soup mix foil tray cup lid napkin towel pan plate skewer " +
    "fork spoon knife straw bag container cleaner candle charcoal dumpling shumai bao gyoza potsticker churro danish biscuit kimchi furikake bun " +
    "springroll sausage bacon fries pretz chocolate raisin tofu bread glove honey seaweed margarine olive corndog hotdog foil"
  ).split(" ")
);
/** Words that only lead up to the thing: "FROZEN BREAD", "PLASTIC FORK", "KOREAN CRACKER". */
const LEADS = new Set(
  (
    "frozen plastic paper foam bamboo korean asian oriental japanese style prep petit mini big dinner kitchen dispenser soft exp veggie don " +
    "jollibee classic plain steamed clear hand dried canned instant 6 green disposable individually"
  ).split(" ")
);
/** Sorts that go by their own name: "hoisin" is the sauce, though "oyster" isn't. */
const BY_ITSELF: [string, string[]][] = [
  ["sauce", "hoisin teriyaki marinara worcestershire sriracha chipotle tonkatsu tabasco ponzu".split(" ")],
  ["cheese", "cheddar swiss provolone parmesan monterey mozzarella gouda".split(" ")],
  ["noodle", "penne linguine rigatoni rotini farfalle fettuccine lasagna macaroni vermicelli pancit bihon palabok".split(" ")],
  ["dressing", "ranch caesar vinaigrette".split(" ")],
  ["vinegar", ["balsamic"]],
  ["extract", ["vanilla"]],
  ["bread", "baguette focaccia ciabatta brioche".split(" ")],
  ["sausage", "kielbasa portuguese polish".split(" ")],
  ["drink", "pocari calpico calpis yogovera orangina".split(" ")],
  ["oil", "canola".split(" ")],
  ["breadcrumb", ["panko"]],
  ["pretz", ["pocky"]],
];
/** Lines whose print doesn't say plainly what they are. */
const HEADS: [RegExp, string][] = [
  [/^CUP NOODLE|^BIG CUP NOODLE/, "noodle"],
  [/^CHEESE RAVIOLI|^BEEF RAVIOLI|^RAVIOLI|^MINI RAVIOLI/, "ravioli"],
  [/^CHEESE MOZZARELLA STICK/, "stick cheesestick"],
  [/^BUTTER COCONUT BISCUITS/, "biscuit cookie"],
  [/^TEA BAG|TEA BAG/, "tea teabag"],
  [/^HONEY MUSTARD/, "mustard honeymustard dressing"],
  [/^COFFEE GROUND|^MAXIM/, "coffee"],
  [/^OTIS.*OVEN/, "rack"],
  [/^CHICKEN BREADED POPCORN/, "chicken popcorn"],
  [/^SHRIMP SALAD/, "shrimp"],
  [/^DUMPLINGS? /, "dumpling"],
  [/^BACON BITS|^SEASONING BACON BITS/, "bit"],
  [/^SPICE PUMPKIN PIE/, "spice"],
  [/CREAM OF TARTAR/, "tartar"],
  [/^FRIED RICE BOWL/, "bowl friedrice"],
  [/^RICE BALL/, "ball"],
  [/^ICE BAR|^CUP VANILLA/, "icecream bar"],
  [/^GREEN ONION PANCAKE/, "pancake"],
  [/^FRUIT COCKTAIL|^FIESTA FRUIT/, "cocktail fruit"],
  [/^COCONUT CREAM/, "cream"],
  [/^COCONUT WATER/, "water drink"],
  [/^COCONUT POWDER/, "powder"],
  [/^COCONUT GEL/, "gel"],
  [/^COCONUT (FLAKES|SWEET)/, "coconut flake"],
  [/^COCONUT MEAT/, "coconut"],
  [/^(NAVY|SHIP) BISCUIT/, "biscuit cracker"],
  [/^SWEET & SOUR/, "sauce"],
  [/^GELS JUICY/, "gel jelly"],
  [/^TABEKKO|^ASPARAGUS (MINI|SES)|^MINI ASP|^BISCUITS/, "biscuit cookie snack"],
  [/^(MB )?(MINI )?(ROANNE|MADELEINE|ALFORT|STAWBERRY R)|^GATEAU/, "cookie biscuit"],
  [/^AJI GONOMI|^PETIT VAR|^HIME MARU|^HAPPY|^POTA POTA|^SOFT SALAD|^MAZE|^EBI USU/, "senbei cracker snack"],
  [/^POTATO (SAPP|CHIPS)|^DONTACOS|^SCORN|^CHIP|^EDAMAMEMAN/, "chip snack"],
  [/^CARAMEL CORN/, "caramelcorn snack"],
  [/^(ROASTED BEANS|GREEN PEAS R|USU PEA)/, "snack pea bean"],
  [/^SOUR PICKLED|^SNOW PICKLED|^SHINSHU/, "pickle"],
  [/^CALPI/, "drink juice water"],
  [/^SEAFOOD MIX/, "seafood"],
  [/^SEASONING (THAI SPICY S|SALAD T)/, "seasoning"],
  [/^MUSHROOM/, "mushroom"],
  [/^JALAPENO (CREAM|CHEDDAR)/, "popper"],
  [/^STEAMED SILK/, "silkworm"],
  [/^CREAM OF COCONUT/, "cream"],
  [/^(ALMOND|OAT) MILK/, "milk drink"],
  [/^OLIVE OIL|^OIL OLIVE|^OIL (EXTRA|PURE)/, "oil"],
  [/^OLIVES/, "olive"],
  [/^STAMINA NINNIKU|^NINNIKU/, "garlic pickle"],
  [/^RICE STICK|^FROZEN RICE STICK/, "noodle"],
  [/^RICE PAPER|RICE PAPER/, "ricepaper"],
  [/^BEEFARONI/, "beefaroni pasta"],
  [/^MACARONI & CHEESE/, "macaroni cheese"],
  [/^CHILI MAC/, "macaroni"],
  [/^CHILI (CON|W)/, "chili bean"],
  [/^SPAGHETTI (&|W|ABC|RING|PASTA)|^VARIETY PACK SPA/, "spaghetti"],
  [/^VARIETY PACK/, "pack"],
  [/^PORK & BEANS|^BAKED BEAN/, "bean"],
  [/^BEANEE/, "beanee weenee bean"],
  [/^CORNED BEEF HASH/, "hash cornedbeef"],
  [/^VIENNA/, "sausage vienna"],
  [/^MEAL KIT|^TUNA SNACK/, "kit meal"],
  [/^(VEGGIE )?.*CURRY (READY|WITH JAS)/, "curry"],
  [/^SOUP|SOUP( |$)(AK|AW|8PK|TOFU|GREEN|WAK|ABU)|^TOM YUM SOUP|^EXP MISO/, "soup"],
  [/^MISO DASHIIRI|SHIRO MISO/, "miso paste"],
  [/^NOODLE KING BOWL/, "noodle"],
  [/^(SQUID|SHRIMP) BALLS \(/, "snack"],
  [/^THAI (TEA|MILK)/, "tea"],
  [/^SHORTENING/, "shortening"],
  [/^LIQUID FRYING/, "oil shortening"],
  [/^STAR SPICE/, "anise"],
  [/^PIZZA BOX/, "box"],
  [/^6" SQUARE|^FOOD (SANDWICH )?CONTAINER|^FOAM \d+OZ|^SN225/, "container"],
  [/^MEAT\/POULTRY/, "pad"],
  [/^BUTANE STOVE/, "stove"],
  [/^OIL LAMP/, "lampoil"],
  [/^FLUID CHARCOAL/, "fluid lighter"],
  [/^LID/, "lid"],
  [/^PLASTIC LID/, "lid"],
  [/^GEL CHAFING/, "fuel"],
  [/^BABY POWDER/, "babypowder powder"],
  [/^COOLING POWDER/, "coolingpowder powder"],
  [/^AMMONIA|^KAPURK|^ORANGE RED|^POWDER LEMON/, "powder"],
  [/^COOKING SAUCE/, "sauce"],
  [/^BBQ PORK BUN/, "bun bao"],
  [/^PLAIN FOLDED/, "bun"],
  [/^SAKE SALMON/, "flake salmon"],
  [/^SALT WATER/, "softener"],
  [/^BANANA ROLL/, "turon roll"],
  [/^FROZEN BREAD ROLL/, "roll bread"],
  [/^CHURRO SLEEVES/, "sleeve"],
  [/^SIMPLY GROUND SPREAD/, "spread peanutbutter"],
  [/^CAKE FUNNEL/, "funnelcake cake"],
  [/^BUTTER WHIPPED/, "butter"],
  [/^KIMCHI (SAUCE|BASE)|^KIM CHEE BASE/, "sauce base"],
  [/^BIBIMBAP/, "bowl bibimbap"],
  [/^DON |^GYUDON/, "bowl topping don gyudon donburi"],
  [/^YAKISOBA BOWL/, "bowl yakisoba"],
  [/^HARD CANDY/, "candy"],
  [/^BATH TOWELS/, "bathtowel towel"],
  [/^SOFT FACIAL/, "tissue"],
  [/^GRILL BRICK/, "brick"],
  [/^TASTER/, "spoon"],
  [/^RICE CRACKER|RICE CRACKER/, "cracker senbei"],
];

/** Meat and fish are printed animal first, then the cut. All of it is what the thing is. */
const ANIMAL = new Set(
  (
    "beef pork chicken turkey lamb goat duck duckling veal fish milkfish shrimp squid octopus oyster mussel clam scallop crab lobster crayfish " +
    "cuttlefish snow king rock dungeness ground roast ham"
  ).split(" ")
);
/** Unless it's something made out of the animal. */
const MADE_OF = new Set(
  (
    "ball fishball paste dumpling gyoza shumai base powder bun ravioli stick burger pastry broth drink cocoa salt sugar seasoning mix sauce " +
    "karaage biscuit cookie cracker candy sake noodle soup"
  ).split(" ")
);

const CUT = /\bWITH\b|\bW\/|\bFOR\b|\bIN\b|&|\bFLAVOR|\bFLV\b|,|\(/;
const CANNED =
  /^(TUNA (CHUNK|SOLID)|SARDINE|MACKEREL (IN|BOI)|SABA MACK|SALMON (PINK|RED)|CORNED BEEF (SUPER|W|HASH)|VIENNA|MUSHROOM (?!DRIED)|CORN (WHOLE|CREAM|YOUNG)|PEACH|PEAR|PINEAPPLE (CH|SL|TI)|FRUIT COCKTAIL|FIESTA|LYCHEE|LONGAN|MANDARIN|TOMATO|BEANS|GARBANZO|KIDNEY|WHITE KIDNEY|BAKED|PORK &|CHILI (CON|W)|ABALONE|CLAM BABY|CLAM OCEAN|WATER CHEST|BAMBOO SHOOT|OLIVES|BEETS|PEAS YOUNG|SPINACH LEAF|PUMPKIN|CUT GREEN|GREEN BEAN CUT|LIMA|ASPARAGUS ALL|MILK (COC|EVAP|COND)|COCONUT CREAM|CANNED|SAUERKRAUT|QUAIL|SPAGHETTI (&|W|RING|ABC)|RAVIOLI|BEEFARONI|CRANBERRY SAUCE)/;

const nears = new Map<string, string[]>();
function nearWords(name: string): string[] {
  let words = nears.get(name);
  if (!words) nears.set(name, (words = wordsIn(joinUp(asTyped(name)))));
  return words;
}

const reads = new Map<string, Read>();
/** Takes a line apart, the first time it's wanted. */
export function readLine(line: Line): Read {
  const known = reads.get(line.id);
  if (known) return known;
  const d = line.description;
  // "M7414" and "#A42" are the maker's codes, not words.
  const bare = d.replace(/\b[A-Z]{1,4}\d[\w-]*\b/g, " ");
  const all = nameWords(bare);
  const cutAt = bare.search(CUT);
  const main = nameWords(cutAt > 3 ? bare.slice(0, cutAt) : bare).filter(
    (w) => !/^(lb|oz|kg|gm|ct|pc|ltr|ml|ply)$/.test(w)
  );

  const heads = new Set<string>();
  const told = HEADS.find(([is]) => is.test(d));
  const isSpice = /^(SPICE|SEASONING)\b/.test(d);
  if (told) for (const h of told[1].split(" ")) heads.add(h);
  else {
    let i = 0;
    while (i < main.length - 1 && LEADS.has(main[i] ?? "")) i += 1;
    const name = isSpice ? main.slice(1) : main.slice(i);
    const first = name[0] ?? "";
    if (ANIMAL.has(first) && !main.some((w) => MADE_OF.has(w))) for (const w of name) heads.add(w);
    else if (!isSpice && FIRST.has(first)) heads.add(first);
    else {
      let at = name.findIndex((w) => FORMS.has(w));
      while (at >= 0 && FORMS.has(name[at + 1] ?? "")) at += 1;
      if (at >= 0 && name[at] !== "salad") heads.add(name[at] ?? "");
      else for (const w of name) heads.add(w);
    }
    if (isSpice) heads.add(d.startsWith("SPICE") ? "spice" : "seasoning");
  }

  const named = new Set(all);
  const names = [...alsoCalled(d)].map(nameWords);
  for (const n of names) {
    const last = n.at(-1);
    if (last) heads.add(last);
    // "sushi rice" is a name; "sushi" by itself isn't one.
    for (const w of n) named.add(w);
  }
  for (const w of nameWords(spellOut(d))) named.add(w);
  const printed = new Set([...all, ...nameWords(spellOut(d))]);
  const only = new Map<string, Set<string>>();
  for (const n of names) for (const w of n) if (!printed.has(w)) only.set(w, (only.get(w) ?? new Set()).add(n.at(-1) ?? w));
  if ([...heads].some((h) => /^(ramen|udon|soba|somen|soomen|yakisoba|spaghetti)$/.test(h))) heads.add("noodle");

  for (const [kind, own] of BY_ITSELF) if (heads.has(kind)) for (const w of own) if (named.has(w)) heads.add(w);

  const marks = new Set(tradeMarks(d).split(" ").filter(Boolean));
  if (line.category === "Frozen") marks.add("frozen");
  if (CANNED.test(d)) for (const w of ["canned", "can"]) marks.add(w);
  if (/\bBOILED\b|\bCOOKED\b|\bCKD\b/.test(d)) marks.add("cooked");
  if (/\bHOT\b(?! (?:CAKE|COCOA|CHOC|DOG|CUP|DRINK))|SPICY|JALAPENO/.test(d) && !/MILD\/HOT/.test(d)) marks.add("spicy");

  // Counts, shapes and sizes come out of the name one after another, so no number is read twice.
  let rest = ` ${plainText(d)} `.replace(/(?<=\s|\()[a-z#]*[-#]?\d{4,}[\w-]*/g, " ");
  const packed = packKeys(line.packSize);
  const shapes = new Set<string>();
  rest = rest.replace(SHAPE, (whole, a: string, b: string, c?: string) => {
    shapes.add([a, b, c].filter(Boolean).join("x"));
    return whole.includes('"') ? ` ${a}" ` : " ";
  });
  for (const m of plainText(d).matchAll(/(\d+)" ?x ?(\d+) ?ft/g)) shapes.add(`${m[1]}x${m[2]}`);
  const ranges: [Size, Size][] = [];
  rest = rest.replace(RANGE, (_, a: string, b: string, u: string) => {
    // "8-1300 GM" is 800 to 1300.
    ranges.push([{ n: num(b) > num(a) * 50 ? num(a) * 100 : num(a), unit: unitOf(u) }, { n: num(b), unit: unitOf(u) }]);
    return " ";
  });
  const counts = new Set<string>();
  for (const m of rest.matchAll(/\bu\/(\d+)\b/g)) counts.add(`u/${m[1]}`);
  rest = rest.replace(PAIR, (_, a: string, b: string) => {
    counts.add(`${Number(a)}/${Number(b)}`);
    return " ";
  });
  // "SCALLOP 10-20" is the same count as 10/20.
  for (const m of rest.matchAll(/(?<![\w#./-])(\d{1,3})-(\d{1,3})p?(?![\w./-])/g)) counts.add(`${Number(m[1])}/${Number(m[2])}`);
  const sizes: Size[] = [];
  for (const m of plainText(d).matchAll(SIZE)) if (m[1] && m[2]) sizes.push({ n: num(m[1]), unit: unitOf(m[2]) });
  // "2/12PK (157GM)" says what each one weighs after the pack.
  for (const m of plainText(line.packSize).matchAll(SIZE)) if (m[1] && m[2]) sizes.push({ n: num(m[1]), unit: unitOf(m[2]) });
  for (const m of counts) if (new RegExp(`${m}"`).test(d)) sizes.push({ n: part(m), unit: "in" });
  const { packs, each } = packOf(line.packSize);
  if (each?.unit === "ft") shapes.add(`${packs}x${each.n}`);

  const withIt = d.search(/\bWITH\b|\bW\//);
  const side = new Set(withIt > 3 ? nameWords(d.slice(withIt)) : []);
  if (withIt > 3) for (const w of nameWords(d.slice(0, withIt))) side.delete(w);

  const brandRun = wordsIn(plainText(line.brand));
  const read: Read = {
    run: [...brandRun, ...wordsIn(plainText(d))],
    named: brandRun.length,
    side,
    only,
    heads,
    words: named,
    brand: new Set(nameWords(line.brand.replace("PHEONIX", "PHOENIX"))),
    raw: new Set(wordsIn(plainText(d))),
    flat: ` ${all.join(" ")} `,
    marks,
    counts,
    sizes,
    ranges,
    shapes,
    packs,
    each,
    packed,
    fluid: POURED.test(d) && !/COOKIE|MUFFIN|DOUGH|BISCUIT|CRACKER|CHIP|TUNA|MACKEREL|SARDINE/.test(d),
    numbers: new Set((plainText(d).match(LOOSE_NUMBER) ?? []).map((n) => String(Number(n)))),
    codes: new Set([...(d.match(/\d{4,}/g) ?? []), ...d.toLowerCase().split(/[\s()/]+/).map((t) => t.replace(/^[#-]+|[,.-]+$/g, "")).filter((t) => /\d/.test(t) && t.length > 3)]),
    near: nearTo(d).map(({ name, rank }) => ({ tokens: nearWords(name), rank })),
  };
  reads.set(line.id, read);
  return read;
}

const LOOSE_NUMBER = new RegExp(`(?<![\\d./a-z-])\\d{1,3}(?![\\d/.]| ?(?:${UNIT})(?![a-z]))`, "g");

/** "3/8" as a number. */
function part(pair: string): number {
  const [a = 0, b = 1] = pair.split("/").map(Number);
  return a / b;
}
