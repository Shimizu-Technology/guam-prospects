import { PRODUCTS, SHARED_CODE, type Product } from "./data.ts";

/*
 * The search. Each row lists the words that mean it, by hand. A row matches only when every word
 * typed is accounted for by its own list, so nothing is found through a warning, a description or
 * half of a name ("bucket" isn't "mop bucket", "ice machine" isn't its water filter).
 */

/** What a row is or is for, then words that fit it second-best, then words that only go along with those. */
type Words = { is: string[]; also?: string[]; with?: string };

const WORDS: Record<string, Words> = {
  "ultra-san": {
    is: ["ultra san", "chlorine", "chlorine sanitizer", "bleach", "sanitizer", "liquid sanitizer", "destainer", "low temp sanitizer", "dish machine sanitizer", "dishwasher sanitizer", "low temp dish machine sanitizer", "final rinse sanitizer", "rinse sanitizer"],
    also: ["dish machine", "low temp", "dispensing system"],
    with: "liquid commercial solution",
  },
  smartpower: {
    is: ["smartpower", "dish machine detergent", "dish machine soap", "dish machine chemicals", "solid sanitizer", "liquid detergent", "solid detergent", "rinse additive", "rinse aid", "rinse agent", "warewashing"],
    also: ["detergent", "presoak", "sanitizer", "solid", "dish machine", "chemicals", "powder"],
    with: "high low temp liquid",
  },
  "solid-power-xl": {
    is: ["solid power xl and solid brilliance", "solid power", "solid power xl", "solid brilliance", "brilliance", "solid detergent", "dish machine detergent", "dish machine soap", "rinse additive", "rinse aid", "rinse agent"],
    also: ["detergent", "solid", "dish machine", "chemicals"],
    with: "high low temp",
  },
  dishmachines: {
    is: [
      "dish machine", "dishwashing machine", "machine", "high temp", "low temp", "high temp machine", "low temp machine", "single rack", "double rack", "conveyor", "undercounter", "glasswasher",
      "lease", "leasing", "rent", "rental", "training", "staff training", "dishwashing training", "warewashing training",
    ],
    also: ["warewashing", "energy saving", "staff", "commercial"],
    with: "small big large new used door type energy bar",
  },
  "oasis-146": {
    is: [
      "oasis 146 multi quat sanitizer", "oasis", "oasis 146", "146", "multi quat", "quat", "quaternary", "quaternary ammonium", "sanitizer", "no rinse", "no rinse sanitizer", "sanitizer concentrate", "third sink", "3 compartment sink", "3 compartment", "3 sink",
      "sink sanitizer", "bar sink sanitizer", "mop bucket sanitizer", "bucket sanitizer", "spray and wipe", "food contact sanitizer", "surface sanitizer", "sanitizer spray", "manual sanitizer",
    ],
    also: ["floor", "mop", "mop bucket", "sink", "spray", "concentrate", "food contact", "surface"],
    with: "liquid spray bottle concentrate solution",
  },
  "sink-surface": {
    is: ["sink and surface cleaner sanitizer", "sink and surface", "cleaner sanitizer", "sanitizer cleaner", "surface cleaner", "sink cleaner", "counter", "countertop", "counter cleaner", "countertop cleaner", "cutting board", "sanitizer cutting board", "cutting board sanitizer", "surface sanitizer", "sink sanitizer", "food contact", "sanitizer", "surface"],
    also: ["sink", "cleaner"],
    with: "spray bottle table prep solution",
  },
  "hand-dishwashing": {
    is: [
      "hand dishwashing", "dishwashing", "dish soap", "dish detergent", "dishwashing soap", "dishwashing liquid", "dishwashing detergent", "hand dish soap", "hand dish detergent", "manual dishwashing", "dish liquid", "pot", "pan", "pots and pans", "delimer", "descaler", "lime", "lime remover", "lime scale", "scale remover", "lime scale remover", "calcium", "calcium remover", "hard water", "hard water stain", "hard water scale",
      "pantastic", "lime a way", "solid lime a way", "dip it", "dip it xp", "solid silver power", "silver power", "scout", "presoak", "dish",
    ],
    also: ["scale dish machine", "lime dish machine", "dish machine scale", "dish machine delimer", "delimer dish machine", "dish machine descaler", "descaler dish machine", "detergent", "soap", "warewashing", "sink soap", "3 compartment sink", "manual"],
    with: "sink liquid manual concentrate pit",
  },
  "orange-force": {
    is: ["orange force", "orange force oasis 137", "oasis 137", "137", "degreaser", "grease", "grease remover", "grease cleaner", "multi surface", "multi surface cleaner", "multi purpose cleaner", "all purpose cleaner", "greasy soil", "orange cleaner"],
    also: ["cleaner", "oasis", "smoke", "surface"],
    with: "spray bottle concentrate",
  },
  stainless: {
    is: ["stainless steel cleaner and polish", "stainless", "stainless steel", "stainless cleaner", "stainless polish", "polish", "steel polish", "steel cleaner", "metal polish", "metal cleaner"],
    also: ["cleaner", "steel"],
    with: "spray sink appliance equipment refrigerator",
  },
  "dry-wipe": {
    is: ["disposable dry wipe cleaning system", "dry wipe", "wipe", "disposable wipe", "wipe roll", "canister", "empty canister", "wipe canister", "wipe dispenser"],
    also: ["cleaner", "disposable", "roll", "cleaning system"],
    with: "large reusable",
  },
  "blue-towel": {
    is: ["wet wipe blue towel", "blue towel", "towel", "wet wipe", "wiping cloth", "cloth", "rag", "cleaning cloth", "cleaning towel", "kitchen towel", "bar towel", "foodservice towel"],
    also: ["wipe", "blue"],
    with: "bar foodservice reusable wet",
  },
  "floor-care": {
    is: ["floor care", "floor", "floor cleaner", "floor tool", "floor cleaning tool", "hard floor cleaner", "hard floor", "floor soap", "mop", "mop head", "mop bucket"],
    also: ["cleaner"],
    with: "tile restroom hard daily",
  },
  restrooms: {
    is: ["restroom", "restroom cleaner", "restroom supplies", "bathroom", "bathroom cleaner", "toilet", "toilet cleaner", "toilet bowl", "toilet bowl cleaner", "comfort room", "cr", "washroom", "urinal"],
    also: ["cleaner", "bowl cleaner"],
    with: "floor spray tile",
  },
  "bar-glass": {
    is: ["liquid bar glass detergent", "bar glass detergent", "bar glass", "bar glass cleaner", "bar glass soap", "glass detergent", "glassware", "glassware detergent", "glass soap", "glass", "beer glass", "beer glass cleaner", "bar"],
    also: ["bar soap", "detergent", "low foam"],
    with: "soap detergent liquid",
  },
  "bar-mat": {
    is: ["interlocking bar mat and strips", "bar mat", "mat", "interlocking mat", "bar mat strip", "mat strip", "bar strip", "matting", "speed rail mat", "speed rail strip", "bar top mat", "bar"],
    also: ["strip"],
    with: "rubber black drain beer tap",
  },
  filtration: {
    is: ["water filtration", "water filter", "filter", "filtration", "water", "water treatment", "water quality"],
    also: ["ice", "ice machine filter", "water filter ice machine", "filter ice machine", "ice machine water filter", "ice filter", "soda filter", "bar"],
    with: "soda cartridge system drinking ice",
  },
  aquanomic: {
    is: ["aquanomic 2 0 low temp and biocare", "aquanomic", "aquanomic 2 0", "aquanomic low temp", "aquanomic 2 0 low temp", "aquanomic 2 0 low temp laundry", "aquanomic biocare", "aquanomic biocare solid laundry", "biocare", "laundry", "laundry detergent", "laundry soap", "laundry chemicals", "low temp laundry", "hotel laundry", "hotel", "linen", "linen detergent", "on premise laundry", "opl", "fabric softener", "softener"],
    also: ["detergent", "low temp", "resort", "laundry dispenser", "laundry equipment", "chemicals"],
    with: "liquid solid commercial powder",
  },
  stainblaster: {
    is: ["stainblaster", "stain", "stain remover", "laundry stain remover", "spot remover", "sunscreen", "sunscreen stain", "sunscreen stain remover"],
    also: ["laundry", "linen", "hotel laundry"],
    with: "blood coffee wine food oil makeup towel spray",
  },
  "hand-care": {
    is: [
      "hand care", "hand", "hand soap", "bar soap", "hand wash", "hand washing", "hand hygiene", "hand sanitizer", "foam hand sanitizer", "foam hand soap", "foam soap", "restroom soap", "bathroom soap", "foam sanitizer", "hand gel", "antibacterial soap", "antibacterial hand soap", "antibacterial",
      "dispenser", "soap dispenser", "hand soap dispenser", "sanitizer dispenser", "hand sanitizer dispenser", "touchfree", "touchfree dispenser", "touchfree soap dispenser", "touchfree sanitizer dispenser", "touchfree hand sanitizer dispenser", "automatic dispenser", "automatic soap dispenser",
    ],
    also: ["soap", "sanitizer", "foam", "gel", "hygiene", "automatic"],
    with: "bulk liquid alcohol wall mount mounted restroom",
  },
  "pest-elimination": {
    is: [
      "pest", "pest control", "pest elimination", "pest management", "pest program", "exterminator", "cockroach", "roach", "ipis", "daga", "langaw", "langgam", "anay", "surot", "rat", "mouse", "mice", "rodent", "fly", "fruit fly", "small fly", "large fly", "drain fly", "ant", "termite", "bed bug", "insect", "bug",
      "foodprotect", "hotelprotect", "pest intelligence", "ecolab pest intelligence", "hotel", "hotel pest control",
    ],
    also: ["control", "problem", "infestation", "resort"],
    with: "german american treatment spray trap poison killer removal bait service inspection hotel company",
  },
};

const STRIPS: Words = {
  is: [
    "test strip", "strip", "testing strip", "test paper", "test kit", "testing kit", "chlorine strip", "quat strip", "sanitizer strip", "dish machine strip", "chlorine test", "quat test", "sanitizer test", "litmus", "litmus paper", "litmus strip", "ppm", "ppm test",
    "qt 40", "qt 10", "hydrion", "hydrion paper", "sink strip",
  ],
  also: ["chlorine", "bleach", "quat", "sanitizer", "dish machine", "sink", "third sink", "3 compartment sink", "3 sink", "test", "kit", "paper", "oasis 146", "oasis", "ultra san", "low temp", "high range", "for"],
};

/** Typed in full they're other things. They only start like something here. */
const NOT_A_START = new Set("bath bed bee blue bucket can car chemical deli dip dry egg fab food fruit gas hot ice kit kitchen low mac metal mini multi pant pep ramen rest rin san sheet sing small spa spot sun tow wash wet".split(" "));
/** Real words one slip away from something here. */
const NOT_A_SLIP = new Set("delivery waiter sweets insert counters flavor bather battery".split(" "));
/** Said around the thing, never the thing itself. */
const FILLER = new Set(
  ("a an and any are at best brand buy case cheap commercial cost do does ecolab find for from get got guam gallon good harmon have heavy duty how i in industrial is it kitchen me much my near need of on or order our pack please price pricing product professional " +
    "quote refill replacement restaurant sell some stock supplies supply that the there to type us use used want we what where which with you your").split(" "),
);
const NAMES_US = new Set(["ecolab", "product", "guam", "harmon"]);

/** One spelling for each thing. Runs on the row's words and on what's typed, so both agree. */
const SPELLINGS: [RegExp, string][] = [
  [/\b3rd\b/g, "third"],
  [/\becolab(?=[a-z])/g, "ecolab "],
  [/\bfoaming\b/g, "foam"],
  [/([a-z])(?=\d)|(\d)(?=[a-z])/g, "$1$2 "],
  [/\bthree\b/g, "3"],
  [/\b3 (?:comp|compartments|bay|basin)\b/g, "3 compartment"],
  [/\bdish ?wash(?:er|ers|ing machines?)\b|\bdish ?machines?\b|\bware ?wash(?:er|ers|ing machines?)\b/g, "dish machine"],
  [/\bdish ?wash(?:ing)?\b|\bdish ?washing\b|\bwash(?:ing)? (?:the )?dishes\b/g, "dishwashing"],
  [/\bware ?washing\b/g, "warewashing"],
  [/\bglass ?wash(?:er|ers|ing machines?)\b/g, "glasswasher"],
  [/\bsaniti[sz](?:er|ers|e|ing)\b/g, "sanitizer"],
  [/\bclean(?:er|ers|ing|s)?\b/g, "cleaner"],
  [/\bhand ?soaps?\b/g, "hand soap"],
  [/\bhand ?wash(?:ing)?\b/g, "hand wash"],
  [/\b(?:bath|rest|wash) ?rooms?\b/g, "restroom"],
  [/\bcomfort rooms?\b/g, "restroom"],
  [/\b(?:touch ?less|no ?touch|touch ?free|hands ?free)\b/g, "touchfree"],
  [/\bcock ?roach(?:es)?\b/g, "cockroach"],
  [/\bbed ?bugs?\b/g, "bed bug"],
  [/\blime ?a ?way\b/g, "limeaway"],
  [/\bdip ?it\b/g, "dipit"],
  [/\bde ?lim(?:e|er|ers|ing)\b/g, "delimer"],
  [/\bde ?scal(?:e|er|ers|ing)\b/g, "descaler"],
  [/\bde ?greas(?:e|er|ers|ing)\b/g, "degreaser"],
  [/\bpre ?soaks?\b/g, "presoak"],
  [/\bsmart ?power\b/g, "smartpower"],
  [/\bultra ?san\b/g, "ultrasan"],
  [/\bstain ?blasters?\b/g, "stainblaster"],
  [/\bbio ?care\b/g, "biocare"],
  [/\bfood ?protect\b/g, "foodprotect"],
  [/\bhotel ?protect\b/g, "hotelprotect"],
  [/\bunder ?counters?\b/g, "undercounter"],
  [/\bsilver ?wares?\b/g, "silverware"],
  [/\bsilver ?plate[ds]?\b/g, "silver plate"],
  [/\b(low|high|hi)(?: ?temp(?:erature)?)\b/g, "$1 temp"],
  [/\bhi temp\b/g, "high temp"],
  [/\bmulti ?(surface|purpose|quat)\b/g, "multi $1"],
  [/\blangaws?\b/g, "langaw"],
];

/** Lowercase letters and numbers. "2.5" keeps its point and everything else is a space. */
function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f™®©'’‘]/g, "")
    .toLowerCase()
    .replace(/(\d)\.(\d)/g, "$1 $2")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function single(word: string): string {
  if (word === "ipis" || word.length < 4 || word.endsWith("ss")) return word;
  if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(?:[sxz]|ch|sh)es$/.test(word)) return word.slice(0, -2);
  return word.endsWith("s") ? word.slice(0, -1) : word;
}

const spell = (text: string) => SPELLINGS.reduce((t, [from, to]) => t.replace(from, to), plain(text)).replace(/\s+/g, " ").trim();
const tokens = (text: string) => spell(text).split(" ").filter(Boolean).map(single);
const kept = (words: string[]) => words.filter((w) => !FILLER.has(w));

interface Row {
  id: string;
  is: string[][];
  also: string[][];
  with: string[];
  /** The same words as someone types them, for a word that isn't finished yet. */
  starts: string[];
}

const compile = (id: string, { is, also = [], with: along = "" }: Words, more: string[] = []): Row => ({
  id,
  is: [...is, ...more].map((t) => kept(tokens(t))).filter((t) => t.length > 0),
  also: also.map((t) => kept(tokens(t))).filter((t) => t.length > 0),
  with: along.split(" ").map(single),
  starts: [...is, ...more].map(plain),
});

const ROWS = PRODUCTS.map((p) => compile(p.id, WORDS[p.id]!, [p.name, ...(p.names ?? []), ...(p.models ?? [])]));
const STRIP_ROW = compile("strips", STRIPS);
const KNOWN = [...new Set(["dishwasher", ...[...ROWS, STRIP_ROW].flatMap((row) => [...row.is, ...row.also].flat())])];

/** How well a row's own words account for everything typed. 0 when any word is left over. */
function score(row: Row, typed: string[]): number {
  if (typed.length === 0) return 0;
  const best: number[] = [0];
  for (let end = 1; end <= typed.length; end += 1) {
    best[end] = -1;
    for (const [terms, worth] of [[row.is, 10], [row.also, 3]] as const) {
      for (const term of terms) {
        const start = end - term.length;
        if (start < 0 || best[start]! < 0 || !term.every((w, i) => w === typed[start + i])) continue;
        const total = best[start]! + worth * term.length + (term.length - 1) * 2;
        if (total > best[end]!) best[end] = total;
      }
    }
  }
  const total = best[typed.length]!;
  const exact = row.is.some((term) => term.join() === typed.join());
  return total <= 0 ? 0 : total + (exact ? 50 : 0);
}

/** Letters added, dropped, changed or swapped to turn one word into the other. */
function slips(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) rows[0]![j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      let least = Math.min(rows[i - 1]![j]! + 1, rows[i]![j - 1]! + 1, rows[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) least = Math.min(least, rows[i - 2]![j - 2]! + 1);
      rows[i]![j] = least;
    }
  }
  return rows[a.length]![b.length]!;
}

/** "clorine" is chlorine. Short words and real words are left alone. */
function respell(word: string): string {
  if (word.length < 6 || KNOWN.includes(word) || NOT_A_SLIP.has(word)) return word;
  const allowed = word.length >= 9 ? 2 : 1;
  const near = KNOWN.filter((k) => k.length >= 5 && k[0] === word[0] && slips(word, k) <= allowed).sort((a, b) => slips(word, a) - slips(word, b));
  return near[0] ?? word;
}

const digits = (text: string) => text.replace(/\D/g, "");
const UNIT: Record<string, string> = { gallon: "gal", gallons: "gal", gal: "gal", oz: "oz", ounce: "oz", ounces: "oz", l: "l", liter: "l", liters: "l", litre: "l", litres: "l" };
const SIZE = /(\d+(?:\.\d+)?)\s*-?\s*(gallons?|gal|ounces?|oz|lit(?:er|re)s?|l)\b/i;
/** "4 × 1 gal" holds 1 gal, "15 gal" holds 15. */
const holds = (size: string) => {
  const m = SIZE.exec(size.replace(/.*×/, ""));
  return m ? `${m[1]} ${UNIT[m[2]!.toLowerCase()]}` : "";
};

/** Silver, and what people say with it. */
const SILVER_WORDS = new Set("silver plate dip silverware flatware cutlery utensil fork spoon tray sanitizer chlorine bleach cleaner polish detergent presoak soap safe dish machine dishwashing remover tarnish ok not".split(" "));

export interface Found {
  rows: Product[];
  /** The test strips answer, which isn't a product. */
  strips: boolean;
  /** Silver was asked about, and one product here must not touch it. */
  silver?: boolean;
  /** The code typed is printed for two things. */
  shared?: boolean;
  /** A whole order code, digits only. */
  code?: string;
  /** The container size typed: "1 gal". */
  size?: string;
  /** What was typed, once it's clear it is finished. Spelling is put right. */
  asked?: string;
}

const NONE: Found = { rows: [], strips: false };
const byId = (id: string) => PRODUCTS.find((p) => p.id === id)!;

function ranked(typed: string[]): Product[] {
  const by = (worth: (row: Row) => number) =>
    ROWS.map((row, order) => ({ row, order, score: worth(row) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score || a.order - b.order)
      .map((r) => byId(r.row.id));
  const whole = by((row) => score(row, typed));
  // "rat traps" is about rats, though nothing here is a trap. "traps" alone is about nothing here.
  return whole.length > 0 ? whole : by((row) => score(row, typed.filter((w) => !row.with.includes(w))));
}

function findCode(query: string): Found | undefined {
  // An EPA number typed whole is as good as a name. Part of one finds nothing.
  const reg = /(?:^|\D)(1677)[\s-]?(\d+)(?!\d)/.exec(query);
  const registered = reg && PRODUCTS.filter((p) => p.reg?.endsWith(` ${reg[1]}-${reg[2]}`));
  if (registered?.length) return { rows: registered, strips: false, asked: query };
  const written = /\d[\d-]{2,}\d/.exec(query.replace(/(\d) (?=\d)/g, "$1-"))?.[0];
  if (!written) return undefined;
  const code = digits(written);
  if (code === SHARED_CODE.code) {
    const both = SHARED_CODE.items.map((i) => byId(i.id));
    // "6102047 canisters" already says which.
    const meant = ranked(kept(tokens(query.replace(/\d[\d\s-]*\d/, " ")))).filter((p) => both.includes(p));
    return meant.length === 1 ? { rows: meant, strips: false, code } : { rows: both, strips: false, shared: true, code };
  }
  const whole = PRODUCTS.filter((p) => p.packs?.some((k) => k.code && digits(k.code) === code));
  if (whole.length > 0) return { rows: whole, strips: false, code };
  // Still typing one: 4 digits and up, and nothing else in the box.
  if (code.length < 4 || digits(query) !== query.replace(/[\s-]/g, "")) return undefined;
  const started = PRODUCTS.filter((p) => p.packs?.some((k) => k.code && digits(k.code).startsWith(code)));
  return started.length > 0 ? { rows: started, strips: false, asked: query } : undefined;
}

/** Null when nothing was asked, which shows everything. */
export function find(query: string): Found | null {
  const asked = query.trim().replace(/\s+/g, " ");
  if (!asked) return null;
  const code = findCode(asked);
  if (code) return code;

  const sized = SIZE.exec(asked);
  const size = sized ? `${sized[1]} ${UNIT[sized[2]!.toLowerCase()]}` : undefined;
  const all = tokens(sized ? asked.replace(/(?:\d+\s*[x×]\s*)?/i, "").replace(SIZE, " ") : asked.replace(/\b\d+\s*(?=ppm\b)/gi, ""));
  const typed = kept(all);
  if (typed.length === 0 && !size) return all.length > 0 && all.every((w) => NAMES_US.has(w)) ? null : NONE;

  if (typed.some((w) => w === "silver" || w === "silverware") && !/\bsilver power\b/.test(spell(asked))) {
    const known = typed.every((w) => SILVER_WORDS.has(w));
    return known ? { rows: [byId("hand-dishwashing")], strips: false, silver: true, asked } : NONE;
  }

  const answer = (words: string[], said: string): Found | undefined => {
    const strips = score(STRIP_ROW, words) > 0 && STRIP_ROW.is.some((term) => words.some((_, i) => term.every((w, j) => w === words[i + j])));
    let rows = ranked(words);
    // "chlorine strips" is about strips. A bar mat strip only answers a plain "strips".
    if (rows.length === 0 && !strips) return undefined;
    const fits = size ? rows.filter((p) => p.packs?.some((k) => holds(k.size) === size)) : [];
    if (fits.length > 0) rows = fits;
    return { rows, strips, size: fits.length > 0 ? size : undefined, asked: said };
  };

  if (typed.length === 0) {
    const rows = PRODUCTS.filter((p) => p.packs?.some((k) => holds(k.size) === size));
    return rows.length > 0 ? { rows, strips: false, size, asked } : NONE;
  }
  const exact = answer(typed, asked);
  if (exact) return exact;

  // Run together: "solidpowerxl", "uht".
  const joined = typed.join("");
  const run = joined.length >= 3 ? ROWS.filter((row) => row.is.some((term) => term.join("") === joined)) : [];

  // The last word may not be finished: "oas", "pest eli".
  const start = plain(asked);
  if (start.length >= 3 && !NOT_A_START.has(start)) {
    const rows = [...new Set([...run, ...ROWS.filter((row) => row.starts.some((s) => s.startsWith(start)))])].map((row) => byId(row.id));
    const strips = STRIP_ROW.starts.some((s) => s.startsWith(start));
    // Whole words typed are kept for the question. Half of one isn't.
    const whole = [...ROWS, STRIP_ROW].some((row) => row.starts.some((s) => s.startsWith(`${start} `)));
    if (rows.length > 0 || strips) return { rows, strips, asked: whole || run.length > 0 ? asked : undefined };
  }

  const fixed = typed.map(respell);
  if (fixed.join() === typed.join()) return NONE;
  let said = asked;
  typed.forEach((word, i) => {
    if (word !== fixed[i]) said = said.replace(new RegExp(`${word}(?:e?s)?\\b`, "i"), fixed[i]!);
  });
  return answer(kept(tokens(fixed.join(" "))), said) ?? NONE;
}

/** Typed in full, whichever way it's spelled: "es2000ht" is ES-2000HT. */
export const same = (a: string, b: string) => tokens(a).join("") === tokens(b).join("");
/** Does what was typed include this name? */
export const includes = (typed: string, name: string) => ` ${tokens(typed).join(" ")} `.includes(` ${tokens(name).join(" ")} `);
export const packOf = (p: Product, found: Found) => {
  if (found.code === SHARED_CODE.code) return p.packs?.find((k) => k.size === SHARED_CODE.items.find((i) => i.id === p.id)?.pack);
  if (found.code) return p.packs?.find((k) => k.code && digits(k.code) === found.code);
  const fits = found.size ? p.packs?.filter((k) => holds(k.size) === found.size) : undefined;
  return fits?.length === 1 ? fits[0] : undefined;
};
