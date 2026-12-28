import { PRODUCTS } from "./data.ts";
import { REAL_WORDS } from "./real-words.ts";
import { STRIPS, WORDS } from "./words.ts";

/*
 * Reading what was typed. Spelling is only ever put right to find things: nothing in this file
 * changes what the buyer sends.
 */

/** Another maker's dish machine, unless they mean its mixer or slicer. We don't sell it: it only says what the soap is for. */
export const OTHER_MACHINES = /\b(?:hobart|insinger|meiko|winterhalter|moyer diebel)\b(?! (?:mixers?|slicers?|ovens?|fryers?|grinders?|scales?|peelers?|saws?|steamers?|proofers?))(?: (?=dish|ware|glass))?(?: ?(?:dish|ware|glass) ?wash(?:er|ers|ing machines?)?(?! (?:soap|detergent))| (?:dish )?machines?)?/g;
/** What a kitchen burns onto its pans, and what it burns it on. */
export const BURNED_ON = String.raw`(?:(?:old|black|baked|hard|hardened|thick|stubborn|caked|heavy|bacon|cooking|frying|fry)(?: on)? )*(?:grease|food|oil|carbon|sugar|syrup|fat|crud|gunk|grime|residue|crust|crumbs|buildup|build up|stuff|spots?|marks?|stains?|sauce|cheese|eggs?|rice|meat|milk|butter|batter|flour|pans?|pots?|trays?|wok|woks|skillets?|sheet pans?|grills?|griddles?|fryers?|ovens?|stoves?|broilers?|hoods?|flat ?tops?|bottoms?)`;
/** One spelling for each thing. Runs on the row's words and on what's typed, so both agree. */
const SPELLINGS: [RegExp, string][] = [
  [/\b3rd\b/g, "third"],
  [/\bdrain ?fl(?:y|ies)\b/g, "drainfly"],
  [/\btest(?:ing|er)? ?(strip|paper|kit)(?:es|s)?\b/g, "test $1"],
  [/\bmatts?\b/g, "mat"],
  [/\bbar ?mats?\b/g, "bar mat"],
  [/\becolab(?=[a-z])/g, "ecolab "],
  [/\bfoaming\b/g, "foam"],
  [/\b[ck]h?l[oae]r[oae]x\b/g, "bleach"],
  // Other makers' names for the same kind of thing. The closest item listed is shown, and their name isn't.
  [OTHER_MACHINES, "dish machine"],
  [/\b(?:milk ?)?shake machines?\b/g, "soft serve machine"],
  [/\bpurell\b(?: hand sanitizers?)?/g, "hand sanitizer"],
  [/\bgojo\b(?: hand (?:soaps?|cleaners?))?/g, "hand soap"],
  [/\bhand ?soaps? for (?:the |our |my )?(?:dish ?washers?|cooks|staff|crew)\b/g, "hand soap"],
  [/\b(?:soaps? (?:for|to) )?wash(?:ing)? (?:your |my |our |their )?hands\b/g, "hand soap"],
  [/\b(soap|sanitizer)s? for (?:the |our |my |your )?hands?\b/g, "hand $1"],
  // "Sabon" and "habon" are Filipino and CHamoru for soap.
  [/\b[sh]abon\b/g, "soap"],
  [/\brinse ?a[iy]?des?\b/g, "rinse aid"],
  [/\bdish ?wash(?:er|ing machine)? safe\b/g, "safe"],
  [/\bstrips? (?=to (?:check|test)\b)/g, "test strip "],
  [/([a-z])(?=\d)|(\d)(?=[a-z])/g, "$1$2 "],
  [/\bthree\b/g, "3"],
  [/\b3 (?:comp|compartments|bay|basin)\b/g, "3 compartment"],
  [/\b3 compartment (?:sink )?sanitizer sink\b/g, "3 compartment sink"],
  [/\b(?:dirty|used|wash(?:ing)?|clean(?:ing)?) dishes\b/g, "dishwashing"],
  [/\bdish ?wash(?:er|ers|ing machines?)\b|\bdish ?machines?\b|\bware ?wash(?:er|ers|ing machines?)\b/g, "dish machine"],
  [/\b(?:dish(?:es)?|pots?|pans?|plates?|glasses) by hand\b/g, "3 compartment sink"],
  [/\bdish ?wash(?:ing)?\b|\bdish ?washing\b|\bwash(?:ing)? (?:the )?dishes\b/g, "dishwashing"],
  [/\bware ?washing\b/g, "warewashing"],
  [/\bglass ?wash(?:er|ers|ing machines?)\b/g, "glasswasher"],
  [/\bsaniti[sz](?:er|ers|e|ing)\b|\bsani\b/g, "sanitizer"],
  [/\bclean(?:er|ers|ing|s)?\b/g, "cleaner"],
  [/\bhand ?soaps?\b/g, "hand soap"],
  [/\bhand ?wash(?:ing)?\b/g, "hand wash"],
  [/\b(?:bath|rest|wash) ?rooms?\b/g, "restroom"],
  [/\bconveyers?\b/g, "conveyor"],
  [/\beverything for (?:the |our |washing )?dishes\b/g, "dishwashing"],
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
  [/\bburn(?:ed|t) (?:on )?(?=(?:food|milk|rice|cheese|sugar|eggs?|sauce|syrup|batter)\b)(?!.*\b(?:presoak|soak)\b)/g, "presoak "],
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
  // "Machine detergent" is for the dish machine, and a washing machine's is laundry.
  [/\b(detergent|soap|chemical)s? for (?:the |our |my |a )?(?:laundry |clothes )?washing machines?\b/g, "laundry $1"],
  [/\b(detergent|soap|chemical|presoak)s? for (?:the |our |my |a )?(?:dish )?machines?\b/g, "dish machine $1"],
  [/\bwashing machine (?=(?:detergent|soap|chemical)s?\b)/g, "laundry "],
  [/(?<!\b(?:dish|laundry|serve|cream|ice|glass|coffee|espresso|floor|scrubber) )\bmachine (?=(?:detergent|soap|chemical|presoak|sanitizer|delimer|descaler|rinse (?:aid|additive|agent))s?\b)/g, "dish machine "],
  // What goes in the machine, not the machine.
  [/\b(low|high) temp dish machine (?=(?:detergent|soap|sanitizer)s?\b)/g, "$1 temp "],
  [/\b(?:(?:low|high) temp|conveyor|undercounter|rack) dish machine (?=(?:detergent|soap|chemical|rinse|presoak|sanitizer)s?\b)/g, "dish machine "],
  [/\bkill(?:s|ing)? (?:the |my |our |all |all the |some )?(?=(?:cock)?roach|ants?\b|flies\b|fly\b|rats?\b|mice\b|bugs?\b|bed ?bugs?\b|termites?\b|insects?\b|pests?\b)/g, ""],
  [/\bmult(?:i|y)? ?(surface|purpose|quat)\b/g, "multi $1"],
  [/\blangaws?\b/g, "langaw"],
  [/\bquat(?:s|ernary)? ammonia\b/g, "quaternary ammonium"],
];

/** Lowercase letters and numbers. "2.5" keeps its point and everything else is a space. */
export function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f™®©'’‘]/g, "")
    .toLowerCase()
    .replace(/(\d)\.(\d)/g, "$1 $2")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function single(word: string): string {
  if (word === "ipis" || word.length < 4 || word.endsWith("ss")) return word;
  if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(?:[sxz]|ch|sh)es$/.test(word)) return word.slice(0, -2);
  return word.endsWith("s") ? word.slice(0, -1) : word;
}

export const spell = (text: string) => SPELLINGS.reduce((t, [from, to]) => t.replace(from, to), plain(text)).replace(/\s+/g, " ").trim();
export const tokens = (text: string) => spell(text).split(" ").filter(Boolean).map(single);

/** The words as they're spelled when they're typed right. */
const WRITTEN = new Set(
  [
    ...[...Object.values(WORDS), STRIPS].flatMap(({ is, also = [] }) => [...is, ...also]),
    ...PRODUCTS.flatMap((p) => [p.name, ...(p.names ?? []), ...(p.models ?? [])]),
    // What a question can be about, over and above a product.
    "silver silverware tarnished ammonia vinegar bleach broken repair leaking clogged draining dispensing delivery deliver delivered hiring address temperature technician maintenance gasket safety machine hours",
    // What can happen with a chemical.
    "splash splashed spill spilled swallow swallowed burned burning drank skin eyes accident accidentally",
    "dishwasher dishwashers dishmachine dishwashing undercounter bathroom restroom cockroaches degreaser descaler delimer exterminator",
  ].flatMap((t) => plain(t).split(" ")).filter((w) => /^[a-z]{4,}$/.test(w) && w !== "smell"), // "Sell" is no slip for it.
);
/** Names in two words that get typed as one, or slipped on in the shorter half. */
const PAIRS = new Map([["ultrasan", "ultra san"], ["smartpower", "smartpower"], ["solidpower", "solid power"], ["stainblaster", "stainblaster"], ["limeaway", "lime a way"], ["orangeforce", "orange force"], ["biocare", "biocare"]]);
/** A real word that is nearly always a slip here. */
const SLIPS = new Map([["sliver", "silver"], ["sliverware", "silverware"], ["blu", "blue"], ["oases", "oasis"], ["wala", "wala"]]);

/** Letters added, dropped, changed or swapped to turn one word into the other. */
export function slips(a: string, b: string): number {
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

/** "clorine" is chlorine. A real word is never a slip for another one: "live" isn't "lime". */
const RESPELLED = new Map<string, string>();
export function respell(word: string): string {
  let right = RESPELLED.get(word);
  if (right === undefined) {
    if (RESPELLED.size > 2000) RESPELLED.clear();
    RESPELLED.set(word, (right = nearest(word)));
  }
  return right;
}
function nearest(word: string): string {
  if (SLIPS.has(word)) return SLIPS.get(word)!;
  const one = single(word);
  if (!/^[a-z]{4,}$/.test(word) || [word, one].some((w) => WRITTEN.has(w) || REAL_WORDS.has(w))) return word;
  // Nothing here is that long, whatever was pasted.
  if (word.length > 24) return word;
  // "Oassiss": the right letters, some of them twice.
  const once = (w: string) => w.replace(/(.)\1+/g, "$1");
  const twice = [...WRITTEN].find((k) => once(k) === once(word));
  if (twice) return twice;
  const allowed = word.length >= 9 ? 2 : 1;
  const near = [...WRITTEN, ...PAIRS.keys()]
    .filter((k) => k[0] === word[0] && Math.abs(k.length - word.length) <= allowed + 1)
    .map((k) => ({ k, off: Math.min(slips(word, k), slips(one, k)) }))
    .filter(({ off }) => off <= allowed)
    .sort((a, b) => a.off - b.off);
  return near[0]?.k ?? word;
}

/** What was typed with its slips put right, for finding things only. */
export function corrected(asked: string): string {
  const words = asked.split(/[^\S\n]/);
  const bare = words.map(plain);
  // "ultra sn", "ulta san", "smart powr": two halves that only make sense together.
  for (let i = 0; i + 1 < words.length; i += 1) {
    const both = `${bare[i]}${bare[i + 1]}`;
    if (both.length < 7 || PAIRS.has(both)) continue;
    const name = [...PAIRS.keys()].find((k) => k[0] === both[0] && Math.abs(k.length - both.length) < 2 && slips(both, k) === 1);
    if (name) {
      words.splice(i, 2, PAIRS.get(name)!);
      bare.splice(i, 2, name);
    }
  }
  return words.map((w, i) => (respell(bare[i]!) === bare[i] ? w : respell(bare[i]!))).join(" ");
}

/** Everything here that takes more than one word to say, longest first. */
export const LONG_NAMES = new RegExp(
  `\\b(?:${[...new Set(Object.values(WORDS).flatMap(({ is }) => is).flatMap((says) => [says, spell(says)]))]
    .filter((says) => says.includes(" "))
    .sort((a, b) => b.length - a.length)
    .join("|")})s?\\b`,
  "gi",
);
