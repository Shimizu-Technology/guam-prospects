import { PRODUCTS, SHARED_CODE, type Product } from "./data.ts";

/*
 * The search. Each row lists the words that mean it, by hand. First a row has to account for every
 * word typed, so nothing is found through a warning, a description or half of a name ("bucket" isn't
 * "mop bucket"). Only when that finds nothing are the words the site doesn't know let go, and then
 * one of the words left has to be a real clue ("sunscreen"), not one that fits anything ("cleaner").
 */

/** What a row is or is for, then words that fit it second-best, then words that only go along with those. */
type Words = { is: string[]; also?: string[]; with?: string };

const WORDS: Record<string, Words> = {
  "ultra-san": {
    is: ["ultra san", "chlorine", "chlorine sanitizer", "bleach", "sanitizer", "liquid sanitizer", "destainer", "low temp sanitizer", "dish machine sanitizer", "dishwasher sanitizer", "low temp dish machine sanitizer", "final rinse sanitizer", "rinse sanitizer"],
    also: ["dish machine", "machine", "low temp", "low temp machine", "low temp dish machine", "dispensing system"],
    with: "liquid commercial solution",
  },
  smartpower: {
    is: ["smartpower", "dish machine detergent", "dish machine soap", "dish machine chemicals", "solid sanitizer", "liquid detergent", "solid detergent", "rinse additive", "rinse aid", "rinse agent", "warewashing"],
    also: ["soap", "detergent", "presoak", "sanitizer", "solid", "dish machine", "chemicals", "powder"],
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
      "tsc", "lease", "leasing", "rent", "rental", "training", "staff training", "dishwashing training", "warewashing training",
    ],
    also: ["warewashing", "energy saving", "staff", "commercial"],
    with: "small big large new used door type energy bar",
  },
  "oasis-146": {
    is: [
      "oasis 146 multi quat sanitizer", "oasis", "oasis 146", "146", "multi quat", "quat", "quaternary", "quaternary ammonium", "sanitizer", "no rinse", "no rinse sanitizer", "sanitizer concentrate", "third sink", "3 compartment sink", "3 compartment", "3 sink",
      "sink sanitizer", "bar sink sanitizer", "mop bucket sanitizer", "bucket sanitizer", "sanitizer bucket", "bar sink", "spray and wipe", "food contact sanitizer", "surface sanitizer", "sanitizer spray", "manual sanitizer",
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
      "dish machine scale", "dish machine lime", "dish machine delimer", "dish machine descaler",
    ],
    also: ["detergent", "soap", "warewashing", "sink soap", "3 compartment sink", "manual"],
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
    with: "spray sink appliance equipment refrigerator fridge freezer",
  },
  "dry-wipe": {
    is: ["disposable dry wipe cleaning system", "dry wipe", "wipe", "disposable wipe", "wipe roll", "canister", "empty canister", "wipe canister", "wipe dispenser", "roll", "wipe refill"],
    also: ["cleaner", "disposable", "cleaning system"],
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
    also: ["detergent", "low foam"],
    with: "soap detergent liquid",
  },
  "bar-mat": {
    is: ["interlocking bar mat and strips", "bar mat", "mat", "interlocking mat", "bar mat strip", "mat strip", "bar strip", "matting", "speed rail mat", "speed rail strip", "speed rail", "bar top mat", "beer tap", "beverage station", "wait station", "trough", "bar trough", "bar top trough", "bar top", "bar"],
    also: ["strip"],
    with: "rubber black drain beer tap",
  },
  filtration: {
    is: ["water filtration", "water filter", "filter", "filtration", "water", "water treatment", "water quality", "soda", "soda water", "mixed drink", "better ice"],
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
      "pest", "pest control", "pest elimination", "pest management", "pest program", "exterminator", "cockroach", "roach", "ipis", "daga", "langaw", "langgam", "anay", "surot", "rat", "mouse", "mice", "rodent", "fly", "fruit fly", "small fly", "large fly", "drainfly", "ant", "termite", "bed bug", "insect", "bug",
      "foodprotect", "hotelprotect", "pest intelligence", "ecolab pest intelligence", "hotel", "hotel pest control",
    ],
    also: ["control", "problem", "infestation", "resort"],
    with: "german american treatment spray trap poison killer removal bait service inspection hotel company",
  },
};

const STRIPS: Words = {
  is: [
    "test strip", "strip", "testing strip", "test paper", "test kit", "testing kit", "chlorine strip", "quat strip", "sanitizer strip", "dish machine strip", "chlorine test", "quat test", "sanitizer test", "litmus", "litmus paper", "litmus strip", "ppm", "ppm test",
    "qt 40", "qt 10", "ppm strip", "hydrion", "hydrion paper", "sink strip",
  ],
  also: ["chlorine", "bleach", "quat", "sanitizer", "dish machine", "sink", "third sink", "3 compartment sink", "3 sink", "test", "kit", "paper", "oasis 146", "oasis", "ultra san", "low temp", "high range", "for"],
};

/** Typed in full they're other things. They only start like something here. */
const NOT_A_START = new Set("bath bed bee blue bucket can car chemical deli dip drain dry egg fab food fruit gas hot ice kit kitchen low mac metal mini multi pant pep ramen rest rin san sheet sing small spa spot sun tow wash wet".split(" "));
/** Real words one slip away from something here. */
const NOT_A_SLIP = new Set(
  ("delivery waiter sweets insert counters flavor bather battery beach breach breath bench flour flood flood soup soak silk sick silt sing sings pink past paste post pets rest nest text tent time tine line like link lamp tower trowel vowel " +
    "class grass gloss gross wire wine wide wife band hard hardy card stair strain reach coach poach basis basic quart quit quick house moose mousse leash leave least rant rust rents form foal steal steep steam sold salad stuff stiff scare stale stage mine mild mile nice rice race rate rats " +
    "role poll rose rule filler fitter fatter stand pasta pastry plate place plan pant panel pants party peas pear bear beef beet best belt bell ball bald barn bark barb base mask mast meat menu match math march trash tray trap trip wait wash watch paint point pipe pint print oats oils solar slide spoon sport spot store story storm stock stick stack sauce sushi shell shelf shirt sheet short tomato").split(" "),
);
/** Said around the thing, never the thing itself. */
const FILLER = new Set(
  ("a about actually again ago all also always am an and any anybody anyone anything are around as ask at away back bad badly be been before being best better between big both brand bring but buy by call came can cant case cheap cheaper check come coming commercial connect container cost could couple current currently customer " +
    "daily day deal did different do does doesnt done dont drum each ecolab effective either else even ever every everything few find first for found from full gal gallon get getting give go goes going good got great guam guy had handle happen harmon has have havent having heavy hello help here hey hi how hows i id if ill im in industrial inside instead into is isnt it its ive " +
    "jug just keep kind know large last left let lets like list little long look looking lot lots low made make making many maybe me mess might month more morning most much must my near need needed needs new next night not now of off office often ok okay old on one only onto open or order ordering other our out over " +
    "pack pail per place please pls possible price pricing product professional put quick quote ran really recommend recommended refill regular replace replacement restaurant right run running safe safely said same say see sell selling send set several shop should show some somebody someone something soon sort start still stock stocked stop store stuff such supplies supply supplier sure " +
    "take tell than thank thanks that thats the their them then there these they thing things think this those though through till to today together tomorrow tonight too try trying two type under until up urgent us use used using usually very via want wanted wants was way we week well went were weve what whats when where which while who why will with within without wont work working works would yes yesterday yet you your " +
    "asap bottle box carton carry cafe cafeteria clean dirty duty heres house kitchen kitchens lately offer place available availability guest guests hafa adai staffs stuffs tote table tables room storeroom storage lobby vent vents taste tastes tasting smell smells smelly stink stinks").split(" ").filter((w) => !["low", "large", "clean", "new"].includes(w))
    .flatMap((w) => [w, single(w)]),
);
/** Around a broken machine, or a price. They set the question, and never what is found. */
const WANTS: [Want, RegExp][] = [
  ["repair", /\b(?:broken?|repair\w*|fix(?:ed|es|ing)?|servic(?:e|es|ed|ing)|servicem[ae]n|leak(?:s|y|ing|ed)?|maintenance|technicians?|not working|isn.?t working|won.?t (?:start|turn on|drain|work)|stopped working|doesn.?t work|out of order|error code)\b/gi],
  ["jobs", /\b(?:jobs?|hiring|careers?|employment|vacanc(?:y|ies))\b/gi],
  ["parts", /\b(?:spare |replacement )?parts?\b|\bspares?\b/gi],
  ["delivery", /\b(?:deliver(?:y|ies|s|ed|ing)?|ship(?:s|ping|ped)?|pick ?ups?)\b/gi],
  ["mix", /\bhow much\b(?=.*\b(?:per|use|mix|add|put|pour)\b)|\b(?:mix(?:ing)? ratio|mix(?:ing)?\b(?! drink)(?!ed)|dilut(?:e|ion|ing)|ratio|dos(?:e|age|ing)|directions|instructions)\b/gi],
  ["price", /\b(?:how much (?:is|are|does|do|for)|prices?|pricing|costs?|quotes?|quotation)\b/gi],
];
/** Things that can break and that this page covers. */
const EQUIPMENT = ["dishmachines", "hand-care", "aquanomic", "filtration"];

/** Words that fit too many things to go on when something beside them isn't known here. */
const TOO_WIDE = new Set(
  ("automatic bar blue bowl bucket chemical cleaner cloth commercial concentrate control counter detergent disposable dispenser dish equipment filter floor foam food glass hand hotel hygiene ice kit laundry linen liquid machine manual mat metal mop pan paper polish pot powder problem rack rag resort rinse roll sink soap soda solid solution spray staff steel strip surface system test toilet towel wash water wipe yellow").split(" "),
);
/** What's wrong with it, which says nothing about what it is. */
const SIGNS = new Set("white cloudy spot spotty streak streaky film lipstick residue buildup ring mark haze hazy greasy sticky slimy".split(" "));
/** Not on this page, whatever is typed with them. "Coffee stains" and "hood grease" are found before this is asked. */
const NOT_HERE =
  /\b(?:oven|grill|fryer|hood|pool|jacuzzi|window|windshield|carpet|rug|wax|stripper|coffee|espresso|freshener|tablet|tab|pod|trash|garbage|napkin|glove|apron|hairnet|shampoo|lotion|conditioner|cooker|thermometer|mask|car|truck|boat|salt|rust|mold|drain|brush|broom|sponge|scrubber|uniform|disinfect\w*|juice|necklace|jewelry|mosquito|gecko|spider)\b|\bgrease trap\b|\b(?:paper|bath|hand|beach) towel\b|\btoilet paper\b|\bsanitizer wipe\b|\bwater softener\b|\b(?:laundry|clothe) (?:\w+ )*(?:bleach|chlorine)\b|\b(?:bleach|chlorine) (?:\w+ )*(?:laundry|clothe|linen)\b/;
/** A number after one of these is a model. A model that isn't listed isn't a slip for one that is. */
const NUMBERED = new Set("oasis omega es elt eht uht ult eclw u ec aquanomic code reg item sku".split(" ").map(single));
const NAMES_US = new Set(["ecolab", "product", "guam", "harmon"]);

/** One spelling for each thing. Runs on the row's words and on what's typed, so both agree. */
const SPELLINGS: [RegExp, string][] = [
  [/\b3rd\b/g, "third"],
  [/\bdrain ?fl(?:y|ies)\b/g, "drainfly"],
  [/\btest(?:ing|er)? ?(strip|paper|kit)(?:es|s)?\b/g, "test $1"],
  [/\bbar ?mats?\b/g, "bar mat"],
  [/\becolab(?=[a-z])/g, "ecolab "],
  [/\bfoaming\b/g, "foam"],
  [/([a-z])(?=\d)|(\d)(?=[a-z])/g, "$1$2 "],
  [/\bthree\b/g, "3"],
  [/\b3 (?:comp|compartments|bay|basin)\b/g, "3 compartment"],
  [/\b3 compartment (?:sink )?sanitizer sink\b/g, "3 compartment sink"],
  [/\b(?:dirty|used|wash(?:ing)?|clean(?:ing)?) dishes\b/g, "dishwashing"],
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
  [/\bgreasy\b/g, "grease"],
  [/\bwater (?:spot|mark)s?\b/g, "streak"],
  [/\bwater stains?\b/g, "stain"],
  [/\bpots? ?(?:wash(?:ing|er)?|scrubbing)\b/g, "pot"],
  [/\blime ?scales?\b/g, "lime scale"],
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
const EVERY = [...ROWS, STRIP_ROW];
/** The words as they're spelled when they're typed right. */
const WRITTEN = [
  ...new Set([
    ...[...Object.values(WORDS), STRIPS].flatMap(({ is, also = [] }) => [...is, ...also]),
    ...PRODUCTS.flatMap((p) => [p.name, ...(p.names ?? []), ...(p.models ?? [])]),
    "dishwasher dishwashers dishmachine dishwashing undercounter bathroom restroom cockroaches degreaser descaler delimer exterminator",
  ].flatMap((t) => plain(t).split(" ")).filter((w) => /^[a-z]{4,}$/.test(w))),
];
/** Names in two words that get typed as one, or slipped on in the shorter half. */
const PAIRS: Record<string, string> = { ultrasan: "ultra san", smartpower: "smartpower", solidpower: "solid power", stainblaster: "stainblaster", limeaway: "lime a way", orangeforce: "orange force", biocare: "biocare" };

/** The row's terms inside what was typed, longest first and no word used twice. */
function terms(row: Row, typed: string[]) {
  const left = [...typed];
  const found: { term: string[]; worth: number }[] = [];
  const all = [...row.is.map((term) => ({ term, worth: 10 })), ...row.also.map((term) => ({ term, worth: 3 }))];
  for (const t of all.sort((a, b) => b.term.length - a.term.length || b.worth - a.worth)) {
    const rest = [...left];
    if (!t.term.every((w) => rest.includes(w) && rest.splice(rest.indexOf(w), 1))) continue;
    left.splice(0, left.length, ...rest);
    found.push(t);
  }
  return { found, left, worth: found.reduce((sum, { term, worth }) => sum + worth * term.length + (term.length - 1) * 2, 0) };
}
const anyOrder = (row: Row, typed: string[]) => {
  const { left, worth } = terms(row, typed);
  return left.length > 0 ? 0 : worth - 1;
};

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
  // The same words the other way round: "soap for the dish machine".
  const total = best[typed.length]! > 0 ? best[typed.length]! : typed.length > 1 ? anyOrder(row, typed) : 0;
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

/** "clorine" is chlorine. Real words and very short ones are left alone. */
function respell(word: string): string {
  const one = single(word);
  if (!/^[a-z]{4,}$/.test(word) || [word, one].some((w) => FILLER.has(w) || WRITTEN.includes(w) || NOT_A_SLIP.has(w) || NOT_HERE.test(w))) return word;
  const allowed = word.length >= 9 ? 2 : 1;
  const near = [...WRITTEN, ...Object.keys(PAIRS)]
    .filter((k) => k[0] === word[0])
    .map((k) => ({ k, off: Math.min(slips(word, k), slips(one, k)) }))
    .filter(({ off }) => off <= allowed)
    .sort((a, b) => a.off - b.off);
  return near[0]?.k ?? word;
}

/** What was typed with its slips put right, or the same text when there are none. */
function corrected(asked: string): string {
  const words = asked.split(" ");
  const bare = words.map(plain);
  // "ultra sn", "ulta san", "smart powr": two halves that only make sense together.
  for (let i = 0; i + 1 < words.length; i += 1) {
    const both = `${bare[i]}${bare[i + 1]}`;
    if (both.length < 7 || PAIRS[both]) continue;
    const name = Object.keys(PAIRS).find((k) => slips(both, k) === 1 && k[0] === both[0]);
    if (name) {
      words.splice(i, 2, PAIRS[name]!);
      bare.splice(i, 2, name);
    }
  }
  return words.map((w, i) => (respell(bare[i]!) === bare[i] ? w : respell(bare[i]!))).join(" ");
}

/** Any dish machine model, however it's spaced: "es 2000 ht". */
const MODELS = new RegExp(
  `\\b(?:${PRODUCTS.flatMap((p) => p.models ?? []).sort((a, b) => b.length - a.length).map((m) => plain(m).replace(/([a-z])(?=\d)|(\d)(?=[a-z])/g, "$1$2 ").split(" ").join(" ?")).join("|")})\\b`,
  "g",
);

const digits = (text: string) => text.replace(/\D/g, "");

/* ---------- Pack sizes ---------- */

const UNITS: [RegExp, string][] = [
  [/^gal/, "gal"],
  [/^(?:fl ?)?o(?:z|unce)/, "oz"],
  [/^(?:l$|lit)/, "L"],
  [/^ml|^milli/, "mL"],
  [/^q/, "qt"],
  [/^pint/, "pt"],
  [/^(?:lb|pound)/, "lb"],
  [/^k/, "kg"],
  [/^(?:in|")/, "in."],
];
const unitOf = (text: string) => UNITS.find(([words]) => words.test(text.toLowerCase()))![1];
const N = String.raw`(\d+(?:\.\d+)?|\.\d+)`;
const UNIT = String.raw`(gallons?|gals?|(?:fl\.? ?)?(?:ounces?|oz)|millilit(?:er|re)s?|ml|lit(?:er|re)s?|l|quarts?|qts?(?!\s*-?\s*\d)|pints?|lbs?|pounds?|kgs?|kilos?)(?![a-z])`;
const TIMES = String.raw`\s*(?:x|×|\*|/|by|-)\s*`;
const THING = String.raw`(rolls?|wipes?|canisters?|towels?|per (?:pack|case|box)|(?:in|to) a pack|-?\s*packs?|pk|ct|count)`;

/** A size as it's typed or printed. Count, amount and unit all have to agree with a pack. */
interface Size {
  /** Put the way the page writes one. */
  says: string;
  count?: number;
  each?: number;
  unit?: string;
  /** "12 rolls of 56 wipes" */
  things?: [n: number, thing: string][];
}

/** The size in some text, and the text without it. */
function sized(text: string): { size?: Size; rest: string } {
  const take = (pattern: string, make: (m: string[]) => Size) => {
    const m = new RegExp(pattern, "i").exec(text);
    return m && { size: make(m), rest: `${text.slice(0, m.index)} ${text.slice(m.index + m[0].length)}` };
  };
  const pack = (count: string, each: string, unit?: string): Size => ({
    says: `${+count} × ${+each}${unit ? ` ${unitOf(unit)}` : ""}`,
    count: +count,
    each: +each,
    unit: unit && unitOf(unit),
  });
  const inches = String.raw`\s*(?:"|”|in\b\.?|inch(?:es)?\b)`;
  const thing = (name: string) => (/pack|pk|case|box|ct|count/i.test(name) ? "pack" : name.toLowerCase().replace(/s$/, ""));
  return (
    take(`${N}(?:${inches})?${TIMES}${N}${inches}`, (m) => pack(m[1]!, m[2]!, "in")) ??
    take(`${N}${TIMES}${N}\\s*-?\\s*${UNIT}`, (m) => pack(m[1]!, m[2]!, m[3])) ??
    take(`${N}\\s*-?\\s*(?:packs?|pk|ct)\\s*(?:of\\s*|,\\s*)?${N}\\s*-?\\s*${UNIT}`, (m) => pack(m[1]!, m[2]!, m[3])) ??
    take(`${N}\\s*rolls?\\s*(?:of|x|,|and)?\\s*${N}\\s*(?:dry |disposable )?(?:wipes?|sheets?)?`, (m) => ({ says: `${m[1]} rolls of ${m[2]} wipes`, things: [[+m[1]!, "roll"], [+m[2]!, "wipe"]] })) ??
    take(`${N}\\s*-?\\s*${UNIT}`, (m) => ({ says: `${+m[1]!} ${unitOf(m[2]!)}`, each: +m[1]!, unit: unitOf(m[2]!) })) ??
    take(`(?<![\\d.-])${N}\\s*(?:x|×|\\*|by)\\s*${N}(?![\\d-])`, (m) => pack(m[1]!, m[2]!)) ??
    take(`(?<![\\d.-])(\\d+)\\s*(?:(?:empty|dry|blue|wet|reusable|disposable) )*${THING}\\b`, (m) => ({ says: m[0]!.trim(), things: [[+m[1]!, thing(m[2]!)]] })) ??
    // "oasis 2.5". Nothing here is numbered with a fraction but a size.
    take(`(?<![\\d.-])(\\d*\\.[1-9]\\d*)(?![\\d.-])`, (m) => ({ says: m[1]!, each: +m[1]! })) ?? { rest: text }
  );
}

/** Does a pack on the page agree with the size typed? */
function fits(printed: string, want: Size): boolean {
  if (want.things) {
    const has = sized(printed).size;
    return want.things.every(([n, thing]) =>
      thing === "pack" || (thing === "towel" && /per pack/.test(printed)) ? n === (has?.count ?? has?.things?.[0]?.[0]) : !!has?.things?.some(([m, t]) => m === n && t === thing),
    );
  }
  const has = sized(printed).size;
  if (!has?.each) return false;
  const count = has.count ?? 1;
  if (want.unit && want.unit !== has.unit) return false;
  if (want.count === undefined) return has.unit !== "in." && (want.each === has.each || want.each === count * has.each);
  return want.count === count && want.each === has.each;
}

/* ---------- Finding ---------- */

export type Want = "repair" | "jobs" | "parts" | "delivery" | "price" | "mix";

export interface Found {
  rows: Product[];
  /** The test strips answer, which isn't a product. */
  strips: boolean;
  /** Silver was asked about, and one product here must not touch it. */
  silver?: boolean;
  /** Sanitizer for a machine that sanitizes with heat. */
  heat?: boolean;
  /** What they want done, over and above the product. */
  wants?: Want;
  /** The code typed is printed for two things. */
  shared?: boolean;
  /** A whole order code, digits only. */
  code?: string;
  /** The size typed, whether or not it's a listed one. */
  size?: Size;
  /** What was typed, once it's clear it is finished. Spelling is put right. */
  asked?: string;
}

const NONE: Found = { rows: [], strips: false };
const byId = (id: string) => PRODUCTS.find((p) => p.id === id)!;
const some = (found: Found | undefined): found is Found => !!found && (found.rows.length > 0 || found.strips);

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

/** Rows that account for everything typed. */
function whole(typed: string[]): Found | undefined {
  if (typed.length === 0) return undefined;
  // "chlorine strips" is about strips. A bar mat strip only answers a plain "strips".
  const strips = score(STRIP_ROW, typed) > 0 && STRIP_ROW.is.some((term) => typed.some((_, i) => term.every((w, j) => w === typed[i + j])));
  const found = { rows: ranked(typed), strips };
  return some(found) ? found : undefined;
}

/** A sentence: go by the words the site knows, when at least one of them is a real clue. */
function partly(typed: string[]): Found | undefined {
  const text = typed.join(" ");
  if (NOT_HERE.test(text) && !/\bdegreaser\b|\bgrease\b(?! trap)/.test(text)) return undefined;
  if (typed.some((w, i) => /^\d+$/.test(w) && (w.length >= 4 || NUMBERED.has(typed[i - 1] ?? "")) && !EVERY.some((row) => row.is.some((term) => term.includes(w))))) return undefined;
  const near = EVERY.map((row) => {
    const { found, left, worth } = terms(row, typed);
    const names = found.filter((f) => f.worth === 10);
    return { row, clue: names.some(({ term }) => term.length > 1 || !TOO_WIDE.has(term[0]!)), worth: names.length > 0 ? worth + left.filter((w) => row.with.includes(w)).length : 0 };
  });
  const best = Math.max(...near.map((n) => n.worth));
  if (!near.some((n) => n.clue && n.worth >= best * 0.7)) return undefined;
  const close = near.filter((n) => n.worth >= best * 0.7).sort((a, b) => b.worth - a.worth);
  return { rows: close.filter((n) => n.row !== STRIP_ROW).map((n) => byId(n.row.id)), strips: close.some((n) => n.row === STRIP_ROW) };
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
  const exact = PRODUCTS.filter((p) => p.packs?.some((k) => k.code && digits(k.code) === code));
  if (exact.length > 0) return { rows: exact, strips: false, code };
  // Still typing one: 4 digits and up, and nothing else in the box.
  if (code.length < 4 || digits(query) !== query.replace(/[\s-]/g, "")) return undefined;
  const started = PRODUCTS.filter((p) => p.packs?.some((k) => k.code && digits(k.code).startsWith(code)));
  return started.length > 0 ? { rows: started, strips: false, asked: query } : undefined;
}

/** The product or the job in some text, without its size. */
function lookUp(text: string, asked: string, deep = true): Found | undefined {
  const typed = kept(tokens(text));
  if (typed.length === 0) return undefined;
  // "Delimer for the ES-2000" is about the delimer.
  const plainly = plain(text).replace(MODELS, " dish machine ");
  const besides = plainly !== plain(text) && whole(kept(tokens(plainly)));
  if (besides && besides.rows[0]?.id !== "dishmachines") return { ...besides, asked };
  const exact = whole(typed);
  if (exact) {
    // "Bleach and test strips" is two things.
    const more = exact.strips && /,|\s(?:and|&)\s/.test(text) ? text.split(/,|\s(?:and|&)\s/).flatMap((part) => whole(kept(tokens(part)))?.rows ?? []) : [];
    return { ...exact, rows: [...new Set([...exact.rows, ...more])], asked };
  }

  // Run together: "solidpowerxl", "uht".
  const joined = typed.join("");
  const run = joined.length >= 3 ? EVERY.filter((row) => row.is.some((term) => term.join("") === joined)) : [];

  // The last word may not be finished: "oas", "pest eli".
  const start = plain(text);
  if (start.length >= 3 && !NOT_A_START.has(start)) {
    const near = [...new Set([...run, ...EVERY.filter((row) => row.starts.some((s) => s.startsWith(start)))])];
    // Whole words typed are kept for the question. Half of one isn't.
    const finished = EVERY.some((row) => row.starts.some((s) => s.startsWith(`${start} `)));
    if (near.length > 0) {
      return { rows: near.filter((row) => row !== STRIP_ROW).map((row) => byId(row.id)), strips: near.includes(STRIP_ROW), asked: finished || run.length > 0 ? asked : undefined };
    }
  }

  const right = corrected(text);
  const fixed = kept(tokens(right));
  const said = right === text ? asked : corrected(asked);
  const spelled = right !== text ? whole(fixed) : undefined;
  if (spelled) return { ...spelled, asked: said };
  if (!deep) return undefined;

  // Two things at once: "bleach, bar mats", "gloves and roach spray".
  const parts = text.split(/[,;+/]|\s(?:and|or|&)\s/i).map((part) => part.trim()).filter(Boolean);
  const each = parts.length > 1 ? parts.map((part) => lookUp(part, asked, false)).filter(some) : [];
  if (each.length > 0) return { rows: [...new Set(each.flatMap((f) => f.rows))], strips: each.some((f) => f.strips), asked: said };

  const known = whole(fixed.filter((w) => !SIGNS.has(w))) ?? partly(fixed);
  return known && { ...known, asked: said };
}

/** Null when nothing was asked, which shows everything. */
export function find(query: string): Found | null {
  const asked = query.trim().replace(/\s+/g, " ");
  if (!asked) return null;

  const silver = /\bsilver|\btarnish/i.test(asked);
  const code = findCode(asked);
  if (code && !silver) return code;

  const wants = WANTS.find(([, words]) => asked.search(words) >= 0)?.[0];
  const asking = wants ? asked.replace(WANTS.find(([want]) => want === wants)![1], " ") : asked;
  // "2 cases of", "3 drums". How many to buy isn't the size of one.
  const { size, rest } = sized(asking.replace(/\b\d+\s*(?:cases?|boxes|box|bottles?|jugs?|pails?|drums?|cartons?)\b(?:\s+of\b)?/gi, " ").replace(/\b\d+\s*(?:-|to)?\s*\d*\s*(?=ppm\b)/gi, ""));
  const text = (size ? rest.replace(/\b(?:buckets?|size|refills?)\b/gi, " ") : rest).trim().replace(/\s+/g, " ");

  if (silver) {
    // A name typed with it is shown too, under the warning. "Polish" for silver isn't steel polish.
    const typed = PRODUCTS.filter((p) => [p.name, ...(p.names ?? [])].some((name) => includes(corrected(asked), name)) || code?.rows.includes(p));
    return { rows: [...new Set([byId("hand-dishwashing"), ...typed])], strips: /\bstrips?\b/i.test(asked) && /\btest/i.test(asked), silver: true, asked, code: code?.code };
  }

  if (kept(tokens(text)).length === 0) {
    const all = tokens(asked);
    if (!size && !wants) return all.length > 0 && all.every((w) => NAMES_US.has(w)) ? null : NONE;
    const rows = size ? PRODUCTS.filter((p) => p.packs?.some((k) => fits(k.size, size))) : [];
    return { rows, strips: false, size, wants, asked };
  }

  if (/\bhigh temp\b/.test(spell(asked)) && /\bsaniti|\bchlor|\bbleach/i.test(asked)) return { rows: [byId("dishmachines")], strips: false, heat: true, asked };

  // The size can say which thing it is: "12 rolls", "56 wipes".
  const found = lookUp(text, asked) ?? (size?.things ? { rows: PRODUCTS.filter((p) => p.packs?.some((k) => fits(k.size, size))), strips: false, asked } : NONE);
  if (!some(found)) return wants ? { ...NONE, wants, asked } : NONE;
  if (wants === "repair") {
    // Pest service is a service, not a repair.
    if (found.rows[0]?.program) return found;
    return { rows: found.rows.filter((p) => EQUIPMENT.includes(p.id)).slice(0, 1), strips: false, wants, asked: found.asked };
  }
  const right = size ? found.rows.filter((p) => p.packs?.some((k) => fits(k.size, size))) : [];
  return { ...found, rows: right.length > 0 ? right : found.rows, size, wants };
}

/** Typed in full, whichever way it's spelled: "es2000ht" is ES-2000HT. */
export const same = (a: string, b: string) => tokens(a).join("") === tokens(b).join("");
/** Does what was typed include this name? */
export function includes(typed: string, name: string) {
  return ` ${tokens(typed).join(" ")} `.includes(` ${tokens(name).join(" ")} `);
}
/** The one pack that agrees with what was typed. Never the nearest. */
export const packOf = (p: Product, found: Found) => {
  if (found.code === SHARED_CODE.code) return p.packs?.find((k) => k.size === SHARED_CODE.items.find((i) => i.id === p.id)?.pack);
  if (found.code) return p.packs?.find((k) => k.code && digits(k.code) === found.code);
  const { size } = found;
  if (size) {
    const right = p.packs?.filter((k) => fits(k.size, size)) ?? [];
    return right.length === 1 ? right[0] : undefined;
  }
  // The bar mat and its strips are two packs in one row.
  if (p.id !== "bar-mat" || !found.asked) return undefined;
  const strip = /strip|rail|\btap|trough/i.test(found.asked);
  const mat = /\bmats?\b(?! strip)|station/i.test(found.asked);
  return strip === mat ? undefined : p.packs?.find((k) => k.size.startsWith(strip ? "Strip" : "Mat"));
};
/** A size was typed that this product isn't listed in. */
export const notListed = (p: Product, found: Found | null) => (found?.size && p.packs && !p.packs.some((k) => fits(k.size, found.size!)) ? found.size.says : undefined);
