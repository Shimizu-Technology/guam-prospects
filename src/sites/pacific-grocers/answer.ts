import { fold } from "../../kit/search.ts";
import { formatList, PUBLISHED_ITEMS, type PublishedItem } from "./data.ts";

/**
 * Reads a request the way a clerk would: what they need, then how much of it and in what size.
 * Both pages and both offices go by this one reading, so a size typed on the tag is still there in
 * the message. `requests.test.mjs` holds the requests it has to get right.
 */

/** What the shelf can honestly say to the words on the tag. */
export type Answer =
  /** Not enough to go on yet: a half-written word, or one that needs the next word ("toilet"). `likely` is what it could become. */
  | { kind: "writing"; likely: PublishedItem[] }
  | { kind: "found"; items: PublishedItem[] }
  /** Two or more, so no single item is the answer. */
  | { kind: "many"; items: PublishedItem[]; /** They named each of these, so there's nothing to pick. */ list: boolean }
  /** We've featured it, but not in the size or count they wrote, or not everything they wrote. */
  | { kind: "related"; items: PublishedItem[]; featured: string; asked: string }
  /** `near` is the featured bottle, worth naming when they ask for Clorox or bleach. */
  | { kind: "question"; near?: PublishedItem };

// ---------- how much, and in what size ----------

interface Amount {
  kind: "size" | "pack" | "count" | "case" | "case-of" | "number" | "large";
  /** As they wrote it, tidied into a phrase: "a 5 oz size", "24 bottles", "a #10 can". */
  say: string;
  n?: number;
  unit?: string;
  holder?: string;
}

const WORD_NUMBERS: Record<string, number> = { a: 1, an: 1, one: 1, single: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, dozen: 12, "a dozen": 12, "half a dozen": 6, "twenty four": 24, "twenty-four": 24 };
const N = String.raw`(?:\d+(?:\.\d+)?|half a dozen|a dozen|dozen|one|single|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty[- ]four)`;
const UNIT = String.raw`(?:fl\.?\s*oz|fluid\s+ounces?|ozs?|ounces?|gallons?|gals?|quarts?|qts?|pints?|lit(?:er|re)s?|ltrs?|ml|lbs?|pounds?|kgs?|kilos?|grams?)`;
const HOLDER = String.raw`(?:cans?|tins?|bottles?|btls?|jars?|jugs?|bags?|sacks?)`;
const CASE = String.raw`(?:cases?|cs|cartons?|boxes|box|pallets?|crates?|trays?|flats?)`;

const valueOf = (text = "") => WORD_NUMBERS[text.toLowerCase()] ?? Number(text);
const tidy = (text: string) => text.replace(/\s+/g, " ").trim();
const withArticle = (text: string) => `${/^(?:8|11(?!\d)|18(?!\d)|eight|[aeiou])/i.test(text) ? "an" : "a"} ${text}`;
const holderOf = (text = "") => (/^(?:can|tin)/i.test(text) ? "can" : /^(?:bottle|btl)/i.test(text) ? "bottle" : /^(?:pc|piece|unit|each|ea$|ct|count)/i.test(text) ? "any" : text.toLowerCase().replace(/s$/, ""));
function unitOf(text = ""): string {
  const u = text.toLowerCase();
  if (/oz|ounce/.test(u)) return "oz";
  if (/^gal/.test(u)) return "gal";
  if (/^(?:lb|pound|#)/.test(u)) return "lb";
  if (/^(?:kg|kilo)/.test(u)) return "kg";
  return /^ml/.test(u) ? "ml" : u.replace(/s$/, "");
}

const rule = (source: string) => new RegExp(source, "gi");
type Reader = [pattern: RegExp, read: (found: string, ...groups: (string | undefined)[]) => Amount[]];
/** Read in this order, each taking its words out of the request, so a #10 can is never ten of anything. */
const AMOUNTS: Reader[] = [
  // "in a can" is what it comes in, not how many
  [rule(String.raw`\bin\s+(?:an?\s+|the\s+)?${HOLDER}\b`), () => []],
  // 48/5.5 oz, 24 x 20 oz, 6/#10 cans: how a case is written on an invoice
  [
    rule(String.raw`(?<![\d.#])(\d+)\s*(?:\/|x|×)\s*(#\s?\d+|\d*\.?\d+)\s*(${UNIT})?(?:\s*${HOLDER}\b)?`),
    (found, count, size, unit) =>
      !unit && !size?.startsWith("#") && Number(size) > 0 && Number(count) < Number(size) ? [{ kind: "size", say: withArticle(tidy(found)) }] : /^(?:1\/[2348]|3\/4)/.test(found.trim()) ? [{ kind: "size", say: `a ${tidy(found)} size`, unit: unitOf(unit) }] : [{ kind: "case-of", say: tidy(found) }],
  ],
  [rule(String.raw`(?<![\d.])\d+(?:\.\d+)?\s*${UNIT}\s*(?:\/|x|×)\s*\d+(?:\s*(?:ct|count|pks?|packs?|cans?|bottles?)\b)?`), (found) => [{ kind: "case-of", say: tidy(found) }]],
  // a #10 can: the large foodservice size. The number names the can.
  [
    rule(String.raw`(?:#\s?|\b(?:no\.?|number)\s?)\d{1,3}(?:\.5)?(?![\d.])(?:\s*-?\s*(?:size\s+)?(?:cans?|tins?)\b)?`),
    (found) => [{ kind: "size", say: /s$/i.test(found.trim()) ? tidy(found) : withArticle(`${tidy(found)}${/can|tin/i.test(found) ? "" : " size"}`) }],
  ],
  [rule(String.raw`(?<![\d.])\d+(?:\.\d+)?\s?#`), (found) => [{ kind: "size", say: withArticle(`${tidy(found)} size`), n: parseFloat(found), unit: "lb" }]],
  [rule(String.raw`\b(?:${N}\s+)?${CASE}\s+of\s+(${N})(?!\s*-?\s*(?:${UNIT}|packs?|pks?)\b)(?:\s*(?:ct|count|${HOLDER})\b)?`), (found) => [{ kind: "case-of", say: /^(?:\d|one|two|three)/i.test(found) ? tidy(found) : withArticle(tidy(found)) }]],
  [rule(String.raw`(?<![\d.])\d+\s*(?:ct|count|${HOLDER})?\s*(?:\/|per|to a|in a|a)\s*case\b`), (found) => [{ kind: "case-of", say: tidy(found) }]],
  [
    rule(String.raw`\b(?:by the\s+|(?:a\s+)?(?:full|whole|half)\s+|${N}\s+|a\s+|the\s+)?(${CASE})\b(?:\s+of\b)?`),
    (_, word = "case") => [{ kind: "case", say: /^c(?:s|ases?)$/i.test(word) ? "cases" : word.toLowerCase() === "box" ? "boxes" : `${word.toLowerCase().replace(/s$/, "")}s` }],
  ],
  // two dozen, a dozen cans
  [rule(String.raw`\b(?:(?:\d+|half(?:\s+an?)?|an?|one|two|three|four)\s+)?dozens?\b(?:\s*${HOLDER}\b)?(?:\s+of\b)?`), (found) => [{ kind: "count", say: tidy(found.replace(/\s+of$/i, "")), n: 12 }]],
  // 2 6-packs of
  [rule(String.raw`(?<![\d.])\b${N}\s+${N}\s*-?\s*(?:packs?|pks?)\b(?:\s+of\b)?`), (found) => [{ kind: "count", say: tidy(found.replace(/\s+of$/i, "")), n: 2, holder: "pack" }]],
  [rule(String.raw`\bpacks?\s+of\s+(${N})\b`), (found, n) => [{ kind: "pack", say: /^packs/i.test(found) ? tidy(found) : `a ${tidy(found)}`, n: valueOf(n) }]],
  [
    rule(String.raw`(?<![\d.])\b(${N})\s*-?\s*(packs?|pks?|packets?)\b(?:\s+of\b)?`),
    (found, n = "", word = "") =>
      (/s$/i.test(word) && !/\d-\w/.test(found)) || valueOf(n) === 1 ? [{ kind: "count", say: tidy(found.replace(/\s+of$/i, "")), n: valueOf(n), holder: "pack" }] : [{ kind: "pack", say: withArticle(`${n}-pack`), n: valueOf(n) }],
  ],
  // 1 gallon, a half gallon jug, 50 lb bags
  [
    rule(String.raw`(?<![\d.])((?:\d+(?:\.\d+)?|\.\d+|half(?:\s+an?)?|one|two|three|five|ten)\s*-?\s*)(${UNIT})\b\.?(?:\s*(${HOLDER})\b)?(?:\s+of\b)?`),
    (found, n = "", unit, holder) => {
      const text = tidy(found.replace(/\s+of$/i, ""));
      return [{ kind: "size", say: holder ? (/s$/i.test(holder) ? text : withArticle(text)) : withArticle(`${text.replace(/\.$/, "")} size`), n: valueOf(n.replace(/[\s-]+$/, "")), unit: unitOf(unit), holder: holder && holderOf(holder) }];
    },
  ],
  [rule(String.raw`(?<![\d.])(\d+(?:\.\d+)?)\s?(l|g)\b`), (found) => [{ kind: "size", say: withArticle(`${tidy(found)} size`) }]],
  [rule(String.raw`\b(?:a\s+)?(gallons?|quarts?|pints?)\b(?:\s*${HOLDER}\b)?(?:\s+of\b)?`), (_, unit = "") => [{ kind: "size", say: /s$/i.test(unit) ? unit.toLowerCase() : `a ${unit.toLowerCase()} size` }]],
  // 24 bottles, 6 cans of, 1 can
  [
    rule(String.raw`(?<![\d.])\b(${N}|a)\s*-?\s*(cans?|tins?|bottles?|btls?|jars?|jugs?|pcs?|pieces?|units?|each|ea|ct|count)\b(?:\s+of\b)?`),
    (found, n, holder) => [{ kind: "count", say: tidy(found.replace(/\s+of$/i, "")), n: valueOf(n), holder: holderOf(holder) }],
  ],
  [rule(String.raw`\b(?:extra\s+)?(large|larger|big|bigger|small|smaller|mini|jumbo|family|bulk)\b(?:[- ](?:size|sized|ones?)\b)?`), (_, word = "") => [{ kind: "large", say: word.toLowerCase() === "bulk" ? "bulk" : `a ${word.toLowerCase()} size` }]],
  [rule(String.raw`(?:\bx\s*)?(?<![\d.])\d+(?:\.\d+)?(?:\s*x\b)?`), (found) => [{ kind: "number", say: tidy(found.replace(/x/gi, "")), n: parseFloat(found.replace(/x/i, "")) }]],
];

function takeAmounts(text: string): { amounts: Amount[]; rest: string } {
  const amounts: Amount[] = [];
  let rest = text.replace(/(\d),(?=\d{3}\b)/g, "$1");
  for (const [pattern, read] of AMOUNTS) {
    rest = rest.replace(pattern, (found: string, ...groups: unknown[]) => {
      amounts.push(...read(found, ...groups.map((g) => (typeof g === "string" ? g : undefined))));
      return " ";
    });
  }
  return { amounts, rest };
}

/** What each package is, for checking an amount against it. The labels give milliliters as well. */
const PACKAGE: Record<string, { holder: string; size?: number; ml?: number; pack?: number }> = {
  "armour-treet": { holder: "can" },
  "armour-premium-luncheon": { holder: "can" },
  "armour-beef-stew": { holder: "can" },
  "armour-potted-meat": { holder: "can", size: 3 },
  "armour-vienna-original": { holder: "pack", pack: 6 },
  "armour-vienna-chicken": { holder: "pack", pack: 6 },
  "arizona-fruit-punch": { holder: "bottle", size: 20, ml: 591 },
  "arizona-watermelon": { holder: "bottle", size: 20, ml: 591 },
  "arizona-mucho-mango": { holder: "bottle", size: 20, ml: 591 },
  "arizona-golden-bear": { holder: "can", size: 22 },
  "clorox-toilet-bowl-bleach": { holder: "bottle", size: 24, ml: 709 },
};

/** Whether this is the very package they wrote. Any count but one is something to ask about. */
function agrees(item: PublishedItem, amount: Amount): boolean {
  const own = PACKAGE[item.id];
  if (!own) return false;
  const inThis = !amount.holder || amount.holder === "any" || amount.holder === own.holder;
  if (amount.kind === "pack") return own.pack === amount.n;
  if (amount.kind === "count" || amount.kind === "number") return amount.n === 1 && inThis;
  if (amount.kind !== "size" || amount.n === undefined) return false;
  const size = amount.unit === "oz" ? own.size : amount.unit === "ml" ? own.ml : undefined;
  return size === amount.n && inThis;
}

// ---------- what they need ----------

const BRANDS = ["armour", "arizona", "clorox"];
const VOCABULARY = (
  "armour arizona clorox treet luncheon lunch meat canned potted vienna sausage chicken original regular premium beef stew fruit punch watermelon mucho mango " +
  "tall boy juice cocktail drink beverage cold jack nicklaus golden bear lite light lemonade strawberry toilet bowl cleaner cleaning clean bleach gel rain household"
).split(" ");
const KNOWN = new Set(VOCABULARY);
/** Said about anything, so they decide nothing. */
const FILLER = new Set("a an the of for with in some any more and size sizes flavor flavored flavour brand product item kind type can bottle pack package each per case come comes from by anything something everything".split(" "));
/** Words worth forgiving a slip in. */
const NAMES = "armour arizona clorox treet luncheon potted vienna sausage chicken premium beef stew fruit punch watermelon mucho mango lemonade strawberry nicklaus golden toilet bowl cleaner cleaning bleach meat".split(" ");
/** One letter from a name, and something else entirely. */
const REAL_WORDS = new Set("beer beet bean beans been bear beard stem step slew stow steam steak tree trees street treats bunch munch pouch peach poach lunch ranch pinch bench fruity mangy macho pitted plotted bowel bowels boil bold gold brew cleaned clearer leaner chick chickpea sauce package golf goldfish mint vanilla premier meal melt broth bleachers".split(" "));
/** How many letters it takes before nothing else in a store starts the same way. */
const SURE: Record<string, number> = { armour: 4, arizona: 4, clorox: 4, vienna: 4, watermelon: 6, mucho: 4, lemonade: 6, sausage: 5, punch: 4, potted: 4, luncheon: 6, nicklaus: 4, beverage: 5 };
const PACKAGE_WORDS = ["pack", "packs", "cans", "can", "bottle", "bottles", "case", "cases", "gallon", "ounce", "count", "pound"];
/** Nobody stops here, so these wait for the next word. */
const HANGING = new Set(["toilet", "fruit", "golden", "canned", "premium", "original", "regular", "tall", "jack", "rain", "household", "cold", "lite", "light", "clean", "cleaning", "bowl", "boy", "lunch"]);

function single(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(?:o|ch|sh|x)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && /[^s]s$/.test(word) ? word.slice(0, -1) : word;
}
const knownAs = (word: string) => [word, single(word)].find((w) => KNOWN.has(w) || FILLER.has(w));

/** Letters added, dropped, changed, or swapped with a neighbor. */
function slips(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  const at = (i: number, j: number) => rows[i]?.[j] ?? 99;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      let best = Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, at(i - 2, j - 2) + 1);
      (rows[i] ?? [])[j] = best;
    }
  return at(a.length, b.length);
}
function misspelled(word: string): string | undefined {
  if (word.length < 4 || REAL_WORDS.has(word) || /\d/.test(word)) return undefined;
  const allowed = word.length >= 8 ? 2 : 1;
  const close = NAMES.filter((name) => name[0] === word[0] && !word.startsWith(name) && !(name.startsWith(word) && name.length - word.length > 1))
    .map((name) => [name, Math.min(slips(word, name), slips(single(word), name))] as const)
    .filter(([, n]) => n <= allowed)
    .sort((x, y) => x[1] - y[1]);
  return close[0]?.[0];
}
/** "beefstew" and "tallboys": names run together. */
function pulledApart(word: string): string[] | undefined {
  for (let i = word.length - 3; i >= 3; i--) {
    const head = word.slice(0, i);
    const tail = knownAs(word.slice(i));
    if (!KNOWN.has(head) || !tail || !KNOWN.has(tail)) {
      const more = KNOWN.has(head) ? pulledApart(word.slice(i)) : undefined;
      if (more) return [head, ...more];
      continue;
    }
    return [head, tail];
  }
  return undefined;
}

interface Reading {
  words: Set<string>;
  /** The last word isn't finished. */
  half: boolean;
  unknown: boolean;
  last: string;
}
function read(text: string): Reading {
  const raw = fold(text.replace(/[-/]/g, " ")).split(" ").filter(Boolean);
  const typed: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    // "water melon"
    const joined = `${raw[i] ?? ""}${raw[i + 1] ?? ""}`;
    if (raw[i + 1] && KNOWN.has(single(joined)) && !(KNOWN.has(raw[i] ?? "") && KNOWN.has(raw[i + 1] ?? ""))) {
      typed.push(single(joined));
      i++;
    } else typed.push(raw[i] ?? "");
  }
  const words = new Set<string>();
  let half = false;
  const doubtful: string[] = [];
  let unknown = false;
  typed.forEach((word, i) => {
    const last = i === typed.length - 1;
    const plain = knownAs(word);
    if (plain) return void (FILLER.has(plain) || words.add(plain));
    const apart = pulledApart(word);
    if (apart) return apart.forEach((w) => words.add(w));
    const longer = VOCABULARY.filter((name) => name.startsWith(word));
    const sure = longer.find((name) => word.length >= (SURE[name] ?? 99));
    if (last && sure) return void words.add(sure);
    if (last && (longer.length > 0 || word.length < 3 || PACKAGE_WORDS.some((p) => p.startsWith(word)))) return void (half = true);
    const meant = misspelled(word);
    if (!meant) unknown = true;
    else if (word.length === 4) doubtful.push(meant);
    else words.add(meant);
  });
  // Four letters are too few to guess from alone.
  if (doubtful.length > 0 && words.size + doubtful.length > 1) doubtful.forEach((w) => words.add(w));
  else if (doubtful.length > 0) unknown = true;
  return { words, half, unknown, last: single(typed[typed.length - 1] ?? "") };
}

/** For each item, the words that may describe it, and what has to be among them. Any other word makes it a different thing. */
const LINES: Record<string, { may: string; is: (has: (word: string) => boolean) => boolean }> = {
  "armour-treet": { may: "armour treet luncheon lunch meat canned", is: (has) => has("treet") || has("luncheon") || (has("lunch") && has("meat")) },
  "armour-premium-luncheon": { may: "armour premium luncheon lunch meat canned", is: (has) => has("luncheon") || (has("lunch") && has("meat")) || (has("premium") && has("armour")) },
  "armour-potted-meat": { may: "armour potted meat canned", is: (has) => has("potted") },
  "armour-vienna-original": { may: "armour vienna sausage original regular canned", is: (has) => has("vienna") || (has("sausage") && !has("original") && !has("regular")) },
  "armour-vienna-chicken": { may: "armour vienna sausage chicken canned", is: (has) => has("vienna") || (has("sausage") && !has("chicken")) },
  "armour-beef-stew": { may: "armour beef stew canned", is: (has) => has("stew") },
  "arizona-fruit-punch": { may: "arizona fruit punch juice cocktail drink beverage tall boy", is: (has) => has("punch") },
  "arizona-watermelon": { may: "arizona watermelon fruit juice cocktail drink beverage tall boy", is: (has) => has("watermelon") },
  "arizona-mucho-mango": { may: "arizona mucho mango fruit juice cocktail drink beverage tall boy", is: (has) => has("mango") || has("mucho") },
  "arizona-golden-bear": {
    may: "arizona jack nicklaus golden bear lite light lemonade strawberry drink juice beverage",
    is: (has) => has("nicklaus") || (has("golden") && has("bear")) || has("lemonade") || (has("arizona") && (has("strawberry") || has("lite") || has("light"))),
  },
  "clorox-toilet-bowl-bleach": {
    may: "clorox toilet bowl cleaner cleaning clean bleach gel rain household",
    is: (has) =>
      (has("toilet") && ["bowl", "cleaner", "cleaning", "clean", "bleach", "gel", "clorox"].some(has)) ||
      (has("bowl") && ["cleaner", "cleaning", "bleach", "gel", "clorox"].some(has)) ||
      (has("rain") && has("clean")) ||
      (has("clorox") && ["cleaner", "cleaning", "gel"].some(has)),
  },
};
const DRINKS = new Set("drink beverage juice fruit cocktail cold tall boy".split(" "));

function itemsFor({ words, unknown }: Reading): PublishedItem[] {
  if (unknown || words.size === 0) return [];
  const has = (word: string) => words.has(word);
  const named = PUBLISHED_ITEMS.filter((item) => {
    const line = LINES[item.id];
    return line && [...words].every((w) => line.may.split(" ").includes(w)) && line.is(has);
  });
  if (named.length > 0) return named;
  // A whole brand, or the kind of thing it makes: "Armour", "canned meats", "cold drinks".
  const brand = BRANDS.find(has);
  const others = [...words].filter((w) => w !== brand);
  const all = (name: string) => PUBLISHED_ITEMS.filter((item) => item.brand.toLowerCase() === name);
  if (others.length === 0) return brand ? all(brand) : [];
  if ((!brand || brand === "armour") && has("meat") && (has("canned") || brand) && others.every((w) => w === "meat" || w === "canned")) return all("armour");
  if ((!brand || brand === "arizona") && others.every((w) => DRINKS.has(w))) {
    if ((has("tall") && has("boy")) || has("juice") || (has("fruit") && has("drink")) || (brand && has("cocktail"))) return all("arizona").filter((item) => item.id !== "arizona-golden-bear");
    if (has("drink") || has("beverage")) return all("arizona");
  }
  return [];
}

/** What a half-written word could still turn into, for the list page. */
function likelyFor(text: string): PublishedItem[] {
  const words = fold(text).split(" ").filter((w) => w && !FILLER.has(w) && !/\d/.test(w));
  if (words.length === 0) return [];
  return PUBLISHED_ITEMS.filter((item) => {
    const own = (LINES[item.id]?.may ?? "").split(" ");
    return words.every((word, i) => own.some((w) => (i === words.length - 1 ? w.startsWith(word) : w === word || w === single(word))));
  });
}

// ---------- the request ----------

const LEAD_INS: RegExp[] = [
  /^(?:hi|hello|hey|yo|good (?:morning|afternoon)|h[aå]fa adai)\b[\s,!.]*/i,
  /^(?:do|does|did|can|could|would|will)\s+(?:you|u|i|we|y['’]?all)\b(?:\s+(?:guys|all|folks|still|also|ever|currently|please))*\s+(?:have|carry|sell|stock|get|order|buy|supply|deliver|send|got|bring in|need|want|find)\b/i,
  /^(?:have|you|you guys|u)\s+(?:you\s+)?(?:guys\s+)?(?:got|have|carry|sell|stock)\b/i,
  /^(?:is|are)\s+(?:there\b|you out of\b|the\b|your\b)/i,
  /^(?:how much|what(?:['’]?s| is) the price|price|cost)\b(?:\s+(?:is|are|for|of|does|do)\b)*/i,
  /^(?:what|which)\s+(?:sizes?|flavors?|kinds?)\s+(?:is|are|does|do|of)\b/i,
  /^how many\b(?:\s+(?:are|come)\s+in\b)?(?=.*\bcase\b)/i,
  /^(?:do|does)\b(?=.*\bcomes?\b)/i,
  /^(?:gimme|give (?:me|us)|let me (?:have|get)|send (?:me|us)|put (?:me|us) down for)\b/i,
  /^(?:is|are)\b(?=.*\b(?:in stock|available|on hand)\b)/i,
  /^(?:(?:i|we)(?:['’]?(?:m|re|d|ll))?|im|were)\s+(?:(?:am|are|is|just|almost|all|also|really|still|would|will)\s+)*(?:need|want|ran out|run out|out|running low|running out|low|looking|like|order|missing|short|take|have no)\b/i,
  /^(?:need(?:s|ed)?|want(?:s|ed)?|order(?:ing)?|reorder|restock|refill|send|buy|get|find|got|looking|ran out|run out|running out|running low|out|low|short|no more|more|any|some|please|to (?:order|buy|get))\b(?=\s|$)/i,
  /^(?:us|me|of|on|for|some|any|more|the|an?|your|to (?:order|buy|get))\b(?=\s)/i,
];
const ASKING = /^(?:do|does|did|could|would|will|is|are|have|how|what|when|where|which|who|why|got)\b|^can\s+(?:i|we|you|u)\b/i;

export interface Request {
  typed: string;
  /** What they need, without "do you have" in front or a question mark behind. */
  wanted: string;
  /** They wrote the whole question themselves, so it goes through as it is. */
  whole: boolean;
  /** They wrote "need" or "out of" in front of it. */
  led: boolean;
}
export function requestIn(raw: string): Request {
  const typed = tidy(raw);
  const plain = typed.replace(/[\s?!.,;:]+$/, "").replace(/[\s,]+(?:please|thanks|thank you|asap)$/i, "");
  let wanted = plain;
  for (let before = ""; before !== wanted; ) {
    before = wanted;
    for (const lead of LEAD_INS) wanted = wanted.replace(lead, "").trimStart();
  }
  // "a case of treet" keeps its article: it's how they'd say it.
  const cut = plain.length - wanted.length;
  const article = /\b(?:an?|some|any|more)\s+$/i.exec(plain.slice(0, cut));
  const led = wanted !== plain && !(article && article[0].trim().length === plain.slice(0, cut).trim().length);
  return { typed, wanted: led ? wanted : plain, whole: ASKING.test(typed) && typed.split(" ").length > 1, led };
}

/** Words that come after the thing itself. */
const AFTER = /[\s,]+(?:please|thanks|thank you|asap|in stock|on hand|available|left|today|tomorrow|this week|come in|comes in|do you (?:have|carry|sell)|you (?:have|carry|sell)|for (?:my|our) (?:store|shop|restaurant|hotel|cafe|market))$/i;
const BETWEEN = /\s*(?:;|\n|\+|&|(?<![\dw]\s*)\/(?!\s*[\d#])|(?<!\d),|,(?!\d)|\b(?:and|or|plus)\b)\s*/i;

interface Part {
  text: string;
  items: PublishedItem[];
  amounts: Amount[];
  half: boolean;
}
function readPart(text: string): Part {
  const { amounts, rest } = takeAmounts(text);
  const reading = read(rest);
  let items = itemsFor(reading);
  // Ten pounds of mango is fruit, not juice.
  if (amounts.some((a) => a.unit === "lb" || a.unit === "kg") && items.every((item) => item.category === "Beverages")) items = [];
  const half = reading.half || (items.length === 0 && amounts.length === 0 && !reading.unknown && (reading.words.size === 0 || HANGING.has(reading.last)));
  return { text, items, amounts, half };
}

const BOTTLE = PUBLISHED_ITEMS.find((item) => item.brand === "Clorox");
const unique = <T,>(list: T[]) => [...new Set(list)];

/** `rested`: they've stopped for a good while, or pressed the button, so what's there is all of it. */
export function answerTo(typed: string, rested = false): Answer {
  const request = requestIn(typed);
  let core = request.wanted;
  for (let before = ""; before !== core; ) {
    before = core;
    core = core.replace(AFTER, "");
  }
  const unfinished = (): Answer => ({ kind: "writing", likely: likelyFor(takeAmounts(core).rest) });
  const words = fold(core);
  if (!words || /\bof$/.test(words)) return unfinished();
  if (words.length < 3) return rested ? { kind: "question" } : unfinished();

  const whole = readPart(core);
  const parts: Part[] = [];
  for (const text of core.split(BETWEEN).filter((t) => fold(t))) {
    const part = readPart(text);
    const before = parts[parts.length - 1];
    if (before && part.items.length === 0 && part.amounts.length > 0 && !fold(takeAmounts(text).rest)) before.amounts.push(...part.amounts);
    else if (part.items.length === 0 && parts[0]) {
      // "vienna sausage original and chicken", "arizona mango and strawberry": the line is said once.
      const line = [...read(takeAmounts(parts[0].text).rest).words].filter((w) => w === "vienna" || BRANDS.includes(w)).join(" ");
      const again = line ? readPart(`${line} ${text}`) : part;
      parts.push(again.items.length > 0 && !read(takeAmounts(text).rest).unknown ? { ...again, text } : part);
    } else parts.push(part);
  }
  const several = parts.length > 1;
  const met = parts.filter((part) => part.items.length > 0);
  const all = several && met.length < parts.length && whole.items.length > 0 ? [whole] : several ? parts : [parts.length === 1 && parts[0] ? { ...whole, amounts: parts[0].amounts } : whole];
  const found = all.filter((part) => part.items.length > 0);
  const lastPart = all[all.length - 1];
  if (!rested && lastPart?.half && lastPart.items.length === 0) return unfinished();
  if (found.length === 0) {
    const reading = read(takeAmounts(core).rest);
    const near = /\b(?:clorox|bleach)\b/.test([...reading.words].join(" ")) || (!reading.unknown && ["cleaner", "cleaning"].some((w) => reading.words.has(w)));
    return { kind: "question", near: near ? BOTTLE : undefined };
  }
  // Still writing the size: "vienna sausages 24", then "24 pa".
  if (!rested && (/(?:^|[\s#/x])\d[\d./]*$/i.test(core) || lastPart?.half)) return unfinished();

  // An item answers in full only when every size and count written about it is its own.
  const settled = found.map((part) => {
    const same = part.items.filter((item) => part.amounts.every((amount) => agrees(item, amount)));
    return same.length > 0 ? { items: same, asked: [] } : { items: part.items, asked: part.amounts.filter((a) => !part.items.every((item) => agrees(item, a))) };
  });
  const items = PUBLISHED_ITEMS.filter((item) => settled.some((s) => s.items.includes(item)));
  const asked = settled.flatMap((s) => s.asked);
  const others = all.filter((part) => part.items.length === 0).map((part) => part.text);
  const rest = others.length > 0 ? [`${formatList(others)} too`] : [];
  if (asked.length + rest.length === 0) return items.length > 1 ? { kind: "many", items, list: found.length > 1 } : { kind: "found", items };
  // Only like against like: a pack count says nothing about the size of a bottle.
  const sized = asked.some((a) => a.kind === "size" || a.kind === "large" || (a.kind === "pack" && items.every((item) => PACKAGE[item.id]?.pack)));
  return { kind: "related", items, featured: featuredAs(items, sized), asked: formatList(unique([...asked.map((a) => a.say), ...rest])) };
}

const named = (item: PublishedItem) => `${item.brand} ${item.short}`;
const sizeOf = (item: PublishedItem) => item.unitShown.replace(/ (?:can|bottle)$/, "");

/** "Clorox Toilet Bowl Cleaner, 24 fl oz", or "in a 24 fl oz bottle" when the size isn't the question. */
function featuredAs(items: PublishedItem[], sized: boolean): string {
  const [first] = items;
  if (!first) return "";
  const oneBrand = items.every((item) => item.brand === first.brand);
  const names = items.length > 3 && oneBrand ? `${["four", "five", "six"][items.length - 4] ?? items.length} ${first.brand} ${first.category === "Beverages" ? "drinks" : "items"}` : oneBrand ? `${first.brand} ${formatList(items.map((item) => item.short))}` : formatList(items.map(named));
  const units = unique(items.map((item) => (sized ? sizeOf(item) : item.unitShown)).filter(Boolean));
  if (units.length === 0 || (items.length > 1 && (!oneBrand || items.some((item) => !item.unitShown)))) return names;
  if (sized) return `${names}, ${formatList(units)}`;
  return units.length === 1 ? `${names} in ${withArticle(units[0] ?? "")}` : names;
}

/** What the button under an answer says. Their own whole question might be about hours, so it isn't "if we carry it". */
export function askLabel(answer: Answer, typed: string): string {
  if (answer.kind === "found") return "Ask about this";
  if (answer.kind === "many" && answer.list) return answer.items.length === 2 ? "Ask about both" : `Ask about all ${answer.items.length}`;
  if (answer.kind === "related") return / size$|^an? \d+-pack$| can$/.test(answer.asked) ? "Ask about that size" : "Ask about that";
  return answer.kind === "question" && !requestIn(typed).whole ? "Ask if we carry it" : "Ask us";
}

/** The answer as a screen reader hears it. A different size is never called a match. */
export function spokenFor(answer: Answer, heard: string): string {
  const said = wordsFor(answer);
  if (answer.kind === "found" && answer.items[0]) return `1 of our featured items matches: ${named(answer.items[0])}${answer.items[0].unitShown && `, ${answer.items[0].unitShown}`}.`;
  if (answer.kind === "many") return `${answer.items.length} of our featured items match. ${said.lead} ${said.more}`;
  if (answer.kind === "related") return `${said.lead} ${said.more}`;
  if (answer.kind === "question") return `We couldn’t match ${heard}. ${answer.near ? said.more : "We supply far more than we show, so ask us."}`;
  return "";
}

/** Everything the tag says under the line, the same on both pages. */
export function wordsFor(answer: Answer): { lead: string; more: string } {
  if (answer.kind === "found" && answer.items[0]) return { lead: named(answer.items[0]), more: answer.items[0].rest };
  if (answer.kind === "many")
    return {
      lead: answer.list ? "We’ve featured these." : "Which one?",
      more:
        answer.items.length > 4
          ? "See the ones we’ve featured side by side, or ask for something else."
          : `${answer.list ? "" : "We’ve featured "}${formatList(answer.items.map((item) => (answer.items.every((other) => other.brand === item.brand) ? item.short : named(item))))}.${answer.list ? " Ask about them together." : ""}`,
    };
  if (answer.kind === "related") return { lead: `We’ve featured ${answer.featured}.`, more: `Ask about ${answer.asked}.` };
  if (answer.kind === "question" && answer.near) return { lead: "", more: `The one we’ve featured is ${named(answer.near)}. We supply far more than we show, so ask us.` };
  if (answer.kind === "question") return { lead: "", more: "We couldn’t match that wording. We supply far more than we show, so ask us." };
  return { lead: "", more: "" };
}

/** The question to put to an office. It keeps what they typed, word for word. */
export function questionFor(typed: string): string {
  const { wanted, whole, typed: all } = requestIn(typed);
  if (!wanted) return "";
  if (whole) return `${all.charAt(0).toUpperCase()}${all.slice(1).replace(/[\s?!.,;]+$/, "")}?`;
  const { amounts, rest } = takeAmounts(wanted);
  const answer = answerTo(typed, true);
  const [item] = "items" in answer ? answer.items : [];
  const has = (kind: Amount["kind"]) => amounts.some((a) => a.kind === kind);
  // "spam, 12 oz" is one thing and its size; "spam, rice" is two.
  const several = wanted.split(BETWEEN).filter((part) => fold(takeAmounts(part).rest)).length > 1;
  const thing = /^(?:case|can|bottle|pack|box|gallon|pallet|tray|jug|jar)\s+of\b/i.test(wanted) ? `a ${wanted}` : wanted;
  if (several && /,(?!\d)/.test(wanted)) return `Do you carry ${thing}? How are they packed?`;
  if (amounts.some((a) => a.kind === "case-of" && /case|carton/i.test(a.say))) return `Do you have ${thing}?`;
  if (/\b(?:cases?|cs|pallets?)\b/i.test(wanted)) return `Do you have ${thing}, and how many come ${/\bpallets?\b/i.test(wanted) ? "on a pallet" : /\bcase$/i.test(wanted) ? "in one" : "in a case"}?`;
  // "eggs" and "24 bottles" are they; "rice", "molasses" and "50 lb bags of rice" are it.
  const last = fold(rest).split(" ").pop() ?? "";
  const plural = several || /[^su]s$/.test(last) || amounts.some((a) => a.kind === "count" && a.n !== 1);
  const packed = `, and how ${plural ? "are they" : "is it"} packed?`;
  if (answer.kind === "related" && item && answer.items.length === 1 && !several) {
    const own = PACKAGE[item.id];
    const clash = amounts.some((a) => !agrees(item, a) && ((a.kind === "size" && own?.size) || (a.kind === "pack" && own?.pack) || (a.kind === "count" && a.n === 1)));
    if (clash && item.unitShown) return `Do you carry ${thing}? I saw the ${item.unitShown} on your site.`;
    if (has("size") && !item.unitShown) return `Do you carry ${thing}? What size is the one on your site?`;
  }
  return has("count") ? `Do you have ${thing}${packed}` : `Do you carry ${thing}${packed}`;
}

/** True while more typing hasn't changed the answer, so the shelf can hold still. */
export function sameAnswer(a: Answer, b: Answer): boolean {
  if (a.kind !== b.kind) return false;
  const ids = (x: Answer) => ("items" in x ? x.items.map((item) => item.id).join() : "") + ("asked" in x ? x.asked : "") + ("near" in x && x.near ? "near" : "");
  return ids(a) === ids(b);
}

/**
 * How long a pause means they've stopped. A match is answered quickly. A question waits longer, and longest while
 * the word is short or could still grow into one of ours, so "cal" waits for "calrose" and "water" for "watermelon".
 */
export function pauseFor(typed: string): number {
  if (typed.length < 3) return 900;
  const answer = answerTo(typed);
  if ("items" in answer || (answer.kind === "writing" && answer.likely.length > 0)) return 320;
  const last = fold(typed).split(" ").pop() ?? "";
  return last.length < 5 || VOCABULARY.some((known) => known !== last && known.startsWith(last)) ? 900 : 500;
}

/** Groups drawn standing together, smallest first. */
const TOGETHER: [picture: string, ids: string[]][] = [
  ["mix-vienna", ["armour-vienna-original", "armour-vienna-chicken"]],
  ["mix-luncheon", ["armour-treet", "armour-premium-luncheon"]],
  ["mix-tallboy", ["arizona-fruit-punch", "arizona-watermelon", "arizona-mucho-mango"]],
  ["mix-arizona", PUBLISHED_ITEMS.filter((item) => item.brand === "AriZona").map((item) => item.id)],
  ["mix-armour", PUBLISHED_ITEMS.filter((item) => item.brand === "Armour").map((item) => item.id)],
];

/** What to stand in the gap: one item, a group drawn together, or any other few side by side ("armour-treet+armour-beef-stew"). */
export function pictureFor(items: PublishedItem[]): string | null {
  const [first] = items;
  if (!first) return null;
  if (items.length === 1) return first.id;
  const ids = items.map((item) => item.id);
  return TOGETHER.find(([, group]) => group.length === ids.length && ids.every((id) => group.includes(id)))?.[0] ?? ids.join("+");
}
