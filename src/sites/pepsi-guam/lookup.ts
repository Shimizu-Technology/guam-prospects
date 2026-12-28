import { dietRequest, FOODS, saysNo, signature } from "../../kit/diet";
import { splitOrder } from "../../kit/order";
import { partsToShow, unsureWords } from "../../kit/plain";
import { LISTED, PRODUCTS, product, type Product } from "./data";
import type { AskRequest } from "./index";
import { inTheirWords, requestFor } from "./ask";
import { ready, type Ready } from "./ready";
import { rewords, type Reading, type Reworded } from "./reword";
import { ADDRESS, AROUND, DIET, DIET_CLOSE, FILLER, LEFT_OUT, FOR_WHAT, MAYBE_PEPSICO, NEEDS, NOT_A_SLIP, NOT_THESE, OTHERS, SERVICE, TALK, THINGS, TOO_PLAIN, TROUBLE, US, US_ASKED, WORDS } from "./names";

/*
 * Whatever a buyer types is the question, exactly. The words are read here only to find rows, never to write
 * anything. Our own question is offered beside theirs, for them to add or not.
 */

/** A row on the list, and the message its Ask button opens. */
export interface Hit {
  item: Product;
  ask: AskRequest;
}
export interface Found {
  /** False for an empty box, or only "do you have". The page shows its whole list then, with `ask` above it if they typed. */
  searched: boolean;
  /** True when every word was understood. */
  exact: boolean;
  hits: Hit[];
  /** Something else that may do, under its own heading. */
  beside: Hit[];
  /** They asked for more than one drink, so one Ask has to carry all of it. */
  several: boolean;
  /** They need something our list doesn't speak to, such as halal or no aspartame. No row is offered, except what says "sugar-free" on its own name when that is all they asked. */
  unsure: boolean;
  /** Why no row is offered: a change to an order, or a "no" we can't place, or a color to leave out. Without it, a need such as an allergy. */
  why?: "change" | "no" | "color";
  /** With rows: they are taking one of our drinks off an order for these. */
  change?: boolean;
  /** They asked what there is, so the page shows its whole list. */
  browse?: boolean;
  /** They said they want to order, and not what. */
  start?: boolean;
  /** Another company's drink, named beside ours: "Coke". */
  unseen?: string;
  /** Something they named isn't here as they named it, so the rows are only near it. */
  near?: boolean;
  /** Where naming what was left out says less than what is left: "7UP and Pepsi cans". */
  showing?: string;
  /** They used words that aren't about looking or ordering, so we may have misread it. The rows wait until they ask to see them. */
  doubt?: boolean;
  /** "No substitutes": only what they named, and nothing near it. */
  strict?: boolean;
  /** Something they asked that no record of ours says, such as which teas have no sugar. */
  untoldOf?: Ready["untold"];
  /** They named one drink, so there is no list to take one at a time. */
  single?: boolean;
  /** The parts of an order no row answers, as they typed them. */
  lost: string[];
  /** What they ruled out, by name: "Pepsi and Mug". */
  without?: string;
  /** They asked by whose brand it is, and no record says of these: "7UP and water". */
  untold?: string;
  /** What was read as turned down, in words. Only the search itself looks at it. */
  outs?: string[][];
  /** They only ruled things out, so the rows are the rest of the list. */
  rest?: boolean;
  /** All they typed is a drink another company sells. */
  elsewhere?: boolean;
  /** They asked for it in a pack no record of ours names. */
  noPack?: boolean;
  /** What they named isn't here, and what is nearest to it. */
  closest?: string;
  /** With no rows: where we are, or a call. */
  card?: "address" | "call";
  /** They corrected themselves and it reads two ways, so the page asks which before it shows a row. */
  question?: string;
  readings?: Reading[];
  /** What nothing here comes as: "No 2-liter Pepsi on this list." */
  differs?: string;
  /** Their own words, about nothing in particular. */
  ask?: AskRequest;
}

/* ---------- Reading ---------- */

/** A number with no word beside it to say what it counts is a "number": 12 of what? */
type Kind = "word" | "count" | "size" | "qty" | "number" | "sep";
interface Token {
  t: Kind;
  w: string;
  /** For a slip of the finger, the word they meant. */
  fix?: string;
  /** A size or a pack, as we'd print it: "2-liter", "6-pack". */
  as?: string;
  /** Still being typed, so it stands for any word that starts this way. */
  open?: boolean;
  /** Ruled out: "no orange". Each thing they rule out has a number of its own. */
  not?: number;
  /** One of the words that rule it out, such as "no" or "instead of", with the same number. */
  no?: number[];
}

const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const NUMBER = `\\d+|${NUMBERS.join("|")}`;
const numeral = (n: string) => (/^\d/.test(n) ? n : String(NUMBERS.indexOf(n) + 1));
const OZ = "(?:fl\\.? ?)?(?:oz|ozs|ounces?)";
const UNITS: [RegExp, string][] = [
  [new RegExp(`^${OZ}$`), "oz"],
  [/^g/, "gal"],
  [/^(?:l|lt|ltr|lit\w+)$/, "liter"],
  [/^ml$/, "ml"],
  [/^(?:lbs?|pounds?)$/, "lb"],
];
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

/** What an order form counts in. "0 cans" keeps its word, since the bottles may still be wanted. */
const COUNTS = "(?:cases?|cs|boxe?s?|bx|bags?|tanks?|cylinders?|pallets?|packs?|pks?|pcs?|units?|each|ea|orders?)";
const FORMS = "(?:cans?|bottles?|btls?|bibs?|bags?[ -]in[ -](?:a[ -])?box(?:es)?)";
/** Still the end of "Pepsi 0 cases" when only one of these follows. */
const DONE = "(?= *(?:$|[;,\\n)]|(?:for|to|at|this|next|please|pls|now|today|needed|thanks|thank)\\b))";

const plain = (typed: string) =>
  typed
    .replace(/[\t\u00a0]+/g, " ")
    .replace(/\u{1F44E}|\u{1F6AB}|\u274C|\u26D4/gu, " no ")
    .replace(/(\d?) ?([\u00bc-\u00be\u2153-\u215e])/g, "$1 $2")
    .normalize("NFKD")
    .replace(/\u2044/g, "/")
    .replace(/(\d) ?[–—] ?(?=\d)/g, "$1-")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/(^|[\s,(])-(?=[a-z][a-z&]|7[ -]?up|co2)/g, "$1no ")
    .replace(/['’‘`™®©]/g, "")
    .replace(/\b(dr|mt|mtn|mnt)\.(?= ?[a-z])/g, "$1 ")
    // A full stop ends a thought, and what a "no" is about ends with it. "20 oz." isn't one.
    .replace(/(?<!\b(?:fl|oz|ozs|lb|lbs|gal|gals|pk|pks|ct|cs|st|approx|btl|btls|bx|ea|\d))\.(?=\s|$)/g, ";")
    // On an order form, a 0 is a "no": "0 cases of Pepsi", "Pepsi 0 cs", "Pepsi, qty 0".
    .replace(new RegExp(`, ?(?=0+(?: ?${COUNTS})? *(?:$|[;\\n]))`, "g"), " ")
    .replace(/,? ?\b(?:qty|qnty|quantity)\b[.:]? ?(?=[([]?0\b)/g, " ")
    .replace(new RegExp(`\\b(${COUNTS}|${FORMS})\\)? ?[:=-]? ?0${DONE}`, "g"), "0 $1")
    .replace(new RegExp(`(^|[;,\\n]) *([a-z\\d][a-z\\d&/. -]{0,60}?) ?[:=(x[-]{0,3} ?(?:(?<![\\d.,])0+|(?<!\\b(?:gatorade|pepsi|coke|sprite|diet) )zero) ?(?:${COUNTS}|(${FORMS}))\\)?${DONE}`, "g"), (_, mark: string, name: string, form = "") => `${mark}no ${name} ${form};`)
    .replace(new RegExp(`(?<![\\w.$#/]|\\d,)[([]?(?:0+[)\\]]?(?: ?x\\b)?(?: ?${COUNTS}\\b)?|zero ${COUNTS}\\b)[)\\]]?(?: ?[:=-])?(?: of\\b)? (?=[a-z\\d])`, "g"), "no ")
    // "Dew? No", "dew: 0" and "dew - none" are "no dew".
    .replace(/(^|[;,\n]) *([a-z\d][a-z\d&/. -]{0,60}?) ?(?:[?:=(-]+|\bx) ?(?:no|none|nope|nah|nada|zero|0)\)?(?= *(?:$|[;,\n]))/g, "$1no $2;")
    .replace(/(^|[;,\n]) *([a-z]|\d(?=[^;,\n]*[a-z]))([a-z\d&/. -]{0,60}?) (?:none|nope|nah|0+)(?= *(?:$|[;,\n]))/g, "$1no $2$3;")
    .replace(/\ba ?(?:&|\+|and|n) ?w\b/g, "aw")
    .replace(/\bseven[ -]?up\b|\b7[ -]?up+\b/g, "7up")
    .replace(/\bco[ -]?2\b|\bc02\b/g, "co2")
    .replace(/\bcan (?=(?:i|we|you|u|ya|someone)\b)|^can (?!of\b|the \S+(?: \S+)?$)(?=.* )/g, "could ")
    .replace(/\bbags?[ -](?:in|n)[ -](?:a[ -])?box(?:es)?\b|\bbibs?\b/g, "bib")
    .replace(/\bsugarfree\b/g, "sugar free")
    // "Pepsi products" is a company's brands, and not only the one called Pepsi.
    .replace(/\bpepsi(?:s|es)? (?:brand(?:ed|s)? )?(?:products?|brands?|items|lineup|line[ -]up|portfolio|family(?: of (?:drinks|products|brands|sodas|beverages))?)\b|\bpepsico(?: (?:products?|brands?|items|drinks|sodas|beverages))?\b/g, "pepsico")
    // On a brand, "zero sugar" is what the label calls "Zero".
    .replace(/\b(pepsi|pepper|gatorade|dew|7up|crush|coke|cola|sprite|starry) (?:zero|0) sugar\b/g, "$1 zero")
    .replace(/\bsoft ?drinks?\b/g, "soft drink")
    .replace(/\bice[ -]cold\b/g, "cold")
    .replace(/\bs ?\/ ?f\b/g, "sf")
    .replace(/\b(cham+or+[ou]|iced?|lemon|sweet|black|raspberry|brisk|lipton|local) tee\b/g, "$1 tea")
    .replace(/\b7 ?-?(?:pu|uup|u)\b/g, "7up")
    .replace(/\bsf (?=(?:cola|lemon|orange)\b)/g, "sugar free ")
    .replace(/(\d) ?gls?\b/g, "$1gal")
    .replace(/\bdt\b/g, "diet")
    .replace(/\bpost[ -]mix\b/g, "postmix")
    .replace(/\blemon ?lime\b/g, "lemon lime")
    .replace(/\bw ?\/ ?o(?:ut)?\b/g, "without")
    .replace(/\bdecaf(?:f?einated)?\b|\b(?:(?:non|de|un)[ -]?|(?:no|zero|0|without|sans|minus|not|free of|n0) )caff?(?:ein|ien)(?:e|ated)?\b(?![ -]?free)/g, "caffeine free")
    .replace(/\bn0(?= )/g, "no")
    .replace(/\bnt(?= )/g, "not")
    .replace(/\bchamorro village\b/g, "village")
    .replace(/\b(?:except|excepting|excluding) for (?=\S)/g, "except ")
    .replace(/\bcost ?u ?less\b/g, "store")
    .replace(/\b(can|could|will) (you|u) (?:please |pls )?hold (?=[^,;\n]* for (?:me|us)\b)/g, "$1 $2 bring ")
    .replace(/\b(need|want|get|order|buy) enough\b/g, "$1")
    .replace(/\bpop[ -]up\b/g, "popup")
    .replace(/\bmini[ -](bars?|fridges?)\b/g, "mini$1")
    .replace(/\b(?:drop|stop|swing|pass)(?:ping)? by\b/g, "come by")
    .replace(/\bdrop(?:ping|ped)? (?:it |them |us )?off(?= (?:\d|the\b|some\b|an?\b|at\b|my\b|our\b)|$)/g, "deliver")
    .replace(/\b(drinks?|sodas?|syrups?|flavou?rs?) (?:list|menu|options)$/g, "$1")
    .replace(/\bdropped(?: off)? (?=(?:at|to|by|in|on)\b)/g, "delivered ")
    .replace(/\b(on|off|near) base\b/g, "$1 island")
    .replace(/\bmom(?: and | ?& ?| n )pop\b/g, "mom")
    .replace(/\b(figur(?:e|ing)|find(?:ing)?|check(?:ing)?|help(?:ing)?|try(?:ing)?|rent(?:ing)?) (?:me |us )?out\b/g, "$1")
    .replace(/\bw\/ ?/g, "with ")
    .replace(/ n (?=[a-z\d])/g, " and ")
    .replace(/\bhi[ -]?c\b/g, "hic")
    .replace(/\bbottled ?(?:or|\/) ?packaged\b/g, "bottled")
    .replace(/\bice tea\b/g, "iced tea")
    .replace(/(\d)[-–](?=[a-z])|([a-z])[-–](?=[a-z\d])/g, "$1$2 ")
    .replace(/[–—_"“”()[\]!?:*]/g, " ")
    .replace(/\.(?!\d)/g, " ")
    .replace(new RegExp(`(\\d)(?=(?:${COUNTS}|${FORMS})\\b(?<!\\dea))`, "g"), "$1 ")
    .replace(/\s+/g, " ")
    .trim();

/** "cans" and "can" are one word. */
const one = (w: string) => {
  if (/\d/.test(w) || w === "besides") return w;
  if (/^(?:canned|canz)$/.test(w)) return "can";
  if (/^(?:bottled|btls?|bottels?|botles?)$/.test(w)) return "bottle";
  if (/^s[iy]r[aou]{1,2}ps?$/.test(w)) return "syrup";
  if (/^(?:boxe?s?)$/.test(w)) return "box";
  if (w.length > 4 && w.endsWith("ies") && w !== "series") return `${w.slice(0, -3)}y`;
  if (w.length > 4 && /(?:ss|x|zz|ch|sh)es$/.test(w)) return w.slice(0, -2);
  return w.length > 3 && w.endsWith("s") && !/ss$|us$|is$/.test(w) ? w.slice(0, -1) : w;
};

/** Each rule reads from the front of what is left. The first that fits wins. */
const RULES: [RegExp, (m: RegExpMatchArray) => Partial<Token>[]][] = [
  [/^(?:,|;|&|\+|\/|\band\b|\bor\b|\bplus\b)/, () => [{ t: "sep" }]],
  // A date is never a count or a size.
  [new RegExp(`^(?:${MONTH} \\d{1,2}(?:st|nd|rd|th)?\\b(?! ?(?:oz|gal|cans?|bottles?|cases?|boxe?s?|pack))|\\d{1,2} ${MONTH}\\b|\\d+(?:st|nd|rd|th)\\b|\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?(?! ?(?:${OZ}|\\d|cans?|bottles?)))`), () => [{}]],
  [new RegExp(`^(?:2|two) ?(?:x ?)?(12) ?(?:packs?|pks?)\\b(?: per (?:box|case)\\b)?`), () => [{ t: "count", w: "2x12" }]],
  [new RegExp(`^(\\d+) ?(?:\\/|x) ?(?=\\d*\\.?\\d+ ?(?:${OZ}|l|lt|ltrs?|liters?|litres?)\\b)`), (m) => [{ t: "count", w: m[1]! }]],
  [new RegExp(`^(\\d*\\.?\\d+|${NUMBERS.join("|")}) ?(${OZ}|gallons?|gals?|liters?|litres?|ltrs?|lt|l|ml|lbs?|pounds?)(?![a-z0-9])`), (m) => {
    const unit = UNITS.find(([re]) => re.test(m[2]!))![1];
    const n = numeral(m[1]!);
    return [{ t: "size", w: `${n}${unit}`, as: unit === "gal" ? `${n}-gallon` : unit === "liter" ? `${n}-liter` : `${n} ${unit}` }];
  }],
  [/^(?:12|twelve) ?-?(?:packs?|pks?)\b/, () => [{ t: "count", w: "12pk", as: "single 12-pack" }]],
  [new RegExp(`^(${NUMBER}) ?(?:packs?|pks?|ct|count|pcs)\\b`), (m) => [{ t: "count", w: numeral(m[1]!), as: `${numeral(m[1]!)}-pack` }]],
  [new RegExp(`^(\\d+) ?(?:per|to a|in a|a|together|\\/)(?: ?(?:box|case|cs|pack)\\b|(?<=together))`), (m) => [{ t: "count", w: m[1]! }]],
  [/^(box|case) of (\d+)\b(?! ?(?:oz|gal|x|\/))/, (m) => [{ t: "qty", w: m[1]! }, { t: "count", w: m[2]! }]],
  [new RegExp(`^(${NUMBER}|a|an) (cases?|cs|boxe?s?|pallets?|bags?|tanks?|cylinders?)\\b(?! \\d)(?: of (\\d+)\\b(?! ?(?:oz|gal|x|\\/))| of\\b)?`), (m) => [{ t: "qty", w: m[2] === "cs" ? "case" : one(m[2]!) }, ...(m[3] ? [{ t: "count" as const, w: m[3] }] : [])]],
  [new RegExp(`^(${NUMBER}) bib\\b(?: of\\b)?`), () => [{ t: "qty", w: "box" }, { w: "bib" }]],
  [/^x ?(\d+)\b/, (m) => [{ t: "count", w: m[1]! }]],
  [/^(\d+) (?=cans?\b|bottles?\b)/, (m) => [{ t: "count", w: m[1]! }]],
  [/^(?!(?:19|20)\d\d\b)\d+(?:\.\d+)?(?![\d.%]|\p{L})/u, () => [{ t: "number" }]],
  [/^[\p{L}\d][\p{L}\d.%#]*/u, (m) => [{ w: one(m[0]) }]],
];

function read(text: string): Token[] {
  const out: Token[] = [];
  let rest = plain(text);
  while (rest) {
    let took = 0;
    for (const [re, make] of RULES) {
      const m = rest.match(re);
      if (!m) continue;
      took = m[0].length;
      out.push(...make(m).map((t) => ({ t: "word" as const, w: m[0].trim(), ...t })));
      break;
    }
    // A mark on its own says nothing.
    rest = rest.slice(took || String.fromCodePoint(rest.codePointAt(0)!).length).trimStart();
  }
  return out;
}

/* ---------- What each row answers to ---------- */

type Phrase = string[];
const phrase = (text: string): Phrase => read(text).filter((t) => t.t !== "sep" && !FILLER.has(t.w)).map((t) => t.w);
const phrases = (text = ""): Phrase[] => (text ? text.split(/, ?/).map(phrase).sort((a, b) => b.length - a.length) : []);

interface Entry {
  item: Product;
  name: Phrase;
  names: Phrase[];
  kinds: Phrase[];
  must: Phrase[];
  poured: boolean;
  loose: Phrase[];
  near: Phrase[];
  changes: Phrase;
  /** The words of its name, any of which can stand alone. */
  said: Set<string>;
  /** Everything else printed on it. */
  printed: Set<string>;
  /** The flavors one row names together. */
  flavors: Set<string>;
}

/** Hawaiian Sun is another company's drink, so "Hawaiian" alone isn't the punch. */
const DULL = new Set("ask which brand for the a to plus of each hawaiian".split(" "));
/** On a row's name, but no way to ask for it alone: an air force base isn't lemonade. */
const PLAIN = new Set(["base", "zero", "diet"]);
/** These mean something only beside the word they come with: "root beer", "sugar-free". */
const PAIRED = new Set("beer free sugar caffeine box case together".split(" "));
/** How something comes or where it's poured, not what it is. */
const PACK = new Set("can bottle bib syrup fountain system drink beverage".split(" "));
const DRINK = [["drink"], ["beverage"]];
/** Rows that name several flavors. */
const SHARED = new Set(["gatorade", "gatorade-2025"]);
const ENTRIES: Entry[] = PRODUCTS.map((item) => {
  const { names, kinds, must, poured, loose, near, changes } = WORDS[item.id] ?? {};
  const name = phrase(item.name);
  const printed = new Set((/^Ordered|on request|Product Seal/.test(item.detail) ? [] : phrase(item.detail)).filter((w) => !DULL.has(w) && !PAIRED.has(w) && !AROUND.has(w)));
  // Each flavor has a row of its own to find.
  const flavors = new Set(SHARED.has(item.id) ? [...printed].filter((w) => w !== "plus") : []);
  if (SHARED.has(item.id)) printed.clear();
  for (const w of name) if (PLAIN.has(w)) printed.add(w);
  if (item.pack?.form === "syrup") printed.add("bib");
  if (printed.has("2x12")) printed.add("12pk");
  const drink = item.art !== "ice" && item.art !== "tank";
  return { item, name, names: [name, ...phrases(names)], kinds: [...phrases(kinds), ...(drink ? DRINK : [])], must: phrases(must), poured: poured === true, loose: phrases(loose), near: phrases(near), changes: phrase((changes ?? "").replace(/,/g, "")), said: new Set(name.filter((w) => !DULL.has(w) && !PLAIN.has(w) && !PAIRED.has(w))), printed, flavors };
});
const entryOf = (item: Product) => ENTRIES.find((e) => e.item === item)!;
/** For one flavor, the row that names it with the others. */
const sharedRow = (item: Product) => (item.id.startsWith("gatorade-") && item.searchOnly && !item.last ? ENTRIES.find((e) => e.flavors.size > 0 && e.item.detail.includes(item.name.replace(/^Gatorade /, ""))) : undefined);

const diet = phrases(DIET);
const needs = phrases(NEEDS);
/** The sugar-free and caffeine-free things we list by that name, "sugar-free cola" as much as "Sugar-free cola base". */
const saysFree = [["caffeine", "free"], ...PRODUCTS.map((p) => phrase(p.name)).filter((name) => name.includes("free") && name.includes("sugar")).map((name) => name.filter((w) => w !== "base"))].sort((a, b) => b.length - a.length);
const notThese = phrases(NOT_THESE);
const others = phrases(OTHERS);
const service = phrases(SERVICE);
const trouble = phrases(TROUBLE);
const address = phrases(ADDRESS);
const aboutUs = phrases(US_ASKED);

/** Every word of ours, for spelling, and every word a buyer means as it stands. */
const NEED_WORDS = new Set(needs.flat().filter((w) => w.length > 4));
const OURS = new Set(ENTRIES.flatMap((e) => [...e.said, ...e.names.flat(), ...e.kinds.flat()]).filter((w) => w.length > 3 && !/\d/.test(w)));
const KNOWN = new Set([...ENTRIES.flatMap((e) => [...e.said, ...e.printed, ...[e.names, e.kinds, e.must, e.loose, e.near].flat(2)]), ...[diet, needs, notThese, service, address].flat(2), ...FILLER, ...AROUND, ...NOT_A_SLIP]);
const known = (w: string) => KNOWN.has(w) || FILLER.has(`${w}s`);

/** Letters added, dropped, changed or swapped with a neighbor to turn one word into the other. */
function slips(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      let best = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, d[i - 2]![j - 2]! + 1);
      d[i]![j] = best;
    }
  }
  return d[a.length]![b.length]!;
}
/** A letter held down: "mugg", "deww". Icee is a brand of its own. */
const HELD = new Set(ENTRIES.flatMap((e) => [...e.said, ...e.names.flat()]).filter((w) => w.length > 2 && !/^(?:ice|tea)$|\d/.test(w)));
/** Three letters are a name only for these, and four for a drink by name. */
const SHORT = ["mug", "dew"];
const NAMED = ["pepsi", "crush", "brisk", "blast", "hanom", "baja", "cola", "soda", "punch", "water", "lemon"];
/** The first letter as some people hear it: "bepsi", "krush". */
const HEARD: [RegExp, string][] = [[/^b/, "p"], [/^k/, "c"], [/^c/, "g"], [/^j/, "g"]];
const HEARD_NAMES = ["pepsi", "pepper", "crush", "gatorade", "cola"];
/** A short word the kit reads as plain English: "rush" is no slip for "crush". */
const everyday = (w: string) => w.length < 5 && unsureWords(`item ${w}`, (word) => word === "item").length === 0;
function meant(w: string): string | undefined {
  if (everyday(w)) return undefined;
  const once = w.replace(/([a-z])\1+/g, "$1");
  if (once !== w && HELD.has(once)) return once;
  // "Crsh", "peps" and "brsk" are a letter short, and no other word.
  // The first letter left off, or the first two the wrong way round: "epsi", "rcush", "dwe".
  const front = w.length > 2 ? [...SHORT, ...OURS].find((word) => (w.length > 3 && word.slice(1) === w) || (word.length === w.length && word !== w && slips(w, word) === 1 && word[0] === w[1] && word[1] === w[0])) : undefined;
  if (front) return front;
  if (w.length === 3) return SHORT.find((word) => w[0] === word[0] && w[1] === word[2] && w[2] === word[1]);
  if (w.length === 4) return NAMED.find((word) => word.length === 5 && word[0] === w[0] && slips(w, word) === 1) ?? NAMED.find((word) => word.length === 4 && word[0] === w[0] && w !== word && [...w].sort().join("") === [...word].sort().join(""));
  if (w.length < 5 || /\d/.test(w)) return undefined;
  const allowed = w.length > 6 ? 2 : 1;
  let best: string | undefined;
  let least = allowed + 1;
  for (const [said, letter] of HEARD) {
    const as = said.test(w) ? w.replace(said, letter) : w;
    const name = as !== w && HEARD_NAMES.find((n) => slips(as, n) < 2);
    if (name) return name;
  }
  for (const word of [...OURS, ...NEED_WORDS]) {
    if (word[0] !== w[0] || Math.abs(word.length - w.length) > allowed || TOO_PLAIN.has(word)) continue;
    const n = slips(w, word);
    if (n < least) [best, least] = [word, n];
  }
  return best;
}

/* ---------- Matching ---------- */

/** A word off the list: a drink, a flavor, a pack or a size. */
const OUR_WORDS = new Set(ENTRIES.flatMap((e) => [...e.said, ...e.printed, ...[e.names, e.kinds, e.near].flat(2)]));
const ours = (t: Token) => t.t === "size" || t.t === "count" || (t.t === "word" && OUR_WORDS.has(said(t)));

const same = (t: Token, w: string) => t.w === w || t.fix === w || (t.open === true && w.startsWith(t.w));

/** Where a run of words stands among the tokens. */
function places(tokens: Token[], run: Phrase): number[][] {
  const out: number[][] = [];
  for (let i = 0; i + run.length <= tokens.length; i += 1) {
    if (run.every((w, j) => same(tokens[i + j]!, w))) out.push(run.map((_, j) => i + j));
  }
  return out;
}
const anywhere = (tokens: Token[], list: Phrase[]) => new Set(list.flatMap((run) => places(tokens, run)).flat());

/** Box sizes only our older orders name. */
const OLD_SIZES = new Set(PRODUCTS.filter((p) => p.pack?.form === "syrup" && !PRODUCTS.some((q) => !q.searchOnly && q.pack?.form === "syrup" && q.pack.size === p.pack!.size)).map((p) => `${p.pack!.size}gal`));

const NEAR = 2.5;
interface Match {
  entry: Entry;
  /** 3 its name, 2.5 a name we'd answer with it, 2 its kind or flavor, 1 only its pack. */
  level: number;
  covered: Set<number>;
  /** Covered only by something that isn't it. */
  loose: Set<number>;
  /** Reached only by the name of something else, or sugar-free by another name. */
  other: boolean;
  /** A word on its name makes it a different drink, and they didn't type it. */
  apart: boolean;
}

function match(entry: Entry, tokens: Token[], blocked: Set<number>, out: Outs): Match | undefined {
  const free = (at: number[]) => at.every((i) => !blocked.has(i));
  const runs = (list: Phrase[]) => list.flatMap((run) => places(tokens, run)).filter(free);
  // Two letters are too few to bring up something off the list or somebody else's drink.
  const sure = (at: number[]) => at.every((i) => !tokens[i]!.open || tokens[i]!.w.length > 2);
  const size = `${entry.item.pack?.size}gal`;
  const poured = entry.poured && runs(entry.names).some(sure) && tokens.some((t) => /^(?:syrup|bib|fountain)$/.test(t.w) || t.w === size);
  // "3 gallon bib" with no drink named: every box of that size, when nothing on the page comes in it.
  const sized = OLD_SIZES.has(size) && tokens.some((t) => t.w === size) && tokens.every((t) => t.w === size || t.t === "qty" || t.w === "box" || PACK.has(t.w) || /^(?:what|which|come|available)$/.test(t.w));
  const row = sharedRow(entry.item);
  const alone = row !== undefined && ruledOut(row, out) && runs([...entry.names, ...entry.kinds]).some(sure);
  if (entry.item.searchOnly && !poured && !sized && !alone && !runs(entry.must).some(sure)) return undefined;
  const covered = new Set<number>();
  let named = false;
  let level = 0;
  const cover = (at: number[], as: number) => {
    level = Math.max(level, as);
    for (const i of at) covered.add(i);
  };
  for (const at of runs(entry.names)) {
    named = true;
    cover(at, 3);
  }
  tokens.forEach((t, i) => {
    if (blocked.has(i)) return;
    const word = [...entry.said].some((w) => same(t, w));
    if (word) {
      const plainly = t.t !== "word" || PACK.has(t.w);
      if (!plainly) named = true;
      cover([i], plainly ? 1 : 2);
    } else if (t.t === "qty" ? fits(entry.item, t.w) : [...entry.printed].some((w) => (t.open && t.t === "word" ? same(t, w) && t.w.length > 1 : t.w === w))) {
      cover([i], 1);
    }
  });
  for (const at of runs(entry.kinds)) cover(at, at.every((i) => PACK.has(tokens[i]!.w)) ? 1 : 2);
  // A quantity alone names nothing.
  if (level < 2 && [...covered].every((i) => tokens[i]!.t === "qty")) level = 0;
  const loose = new Set<number>();
  const loosely = (at: number[]) => {
    if (at.every((i) => covered.has(i))) return false;
    level = Math.max(level, NEAR);
    for (const i of at) if (!covered.has(i)) loose.add(i);
    return true;
  };
  // A box of two 12-packs is what we list, and one 12-pack isn't that.
  if (entry.printed.has("2x12")) {
    tokens.forEach((t, i) => {
      if (t.t !== "count" || t.w !== "12" || blocked.has(i)) return;
      loose.add(i);
      level = Math.max(level, 1);
    });
  }
  const own = level === 3;
  runs(entry.loose).filter(sure).forEach(loosely);
  const near = runs(entry.near).filter(sure).map(loosely).includes(true);
  if (level === 0) return undefined;
  const sugar = new Set([...anywhere(tokens, diet)].filter((i) => !tokens[i]!.not));
  const { sugarFree, searchOnly } = entry.item;
  const other = (near && !own) || (named && sugarFree === true && sugar.size > 0 && ![...sugar].some((i) => entry.name.some((w) => same(tokens[i]!, w))));
  const apart = named && !searchOnly && ((sugarFree === true && sugar.size === 0) || !entry.changes.every((w) => tokens.some((t) => !t.not && same(t, w))));
  return { entry, level, covered: new Set([...covered, ...loose]), loose, other, apart };
}

/** Whether something comes that way: nobody orders ice by the case or CO2 by the box. */
function fits({ group, art, pack }: Product, unit: string): boolean {
  if (unit === "bag") return art === "ice" || pack?.form === "syrup";
  if (unit === "tank" || unit === "cylinder") return false;
  if (art === "ice" || art === "tank") return false;
  return unit !== "case" || group !== "fountain";
}

/** What they ruled out, and the drinks they asked for by a longer name all the same: "no Dew, just Baja Blast". */
interface Outs extends Array<string[]> {
  spared?: Set<Entry>;
}
const REGULAR = /^(?:regular|normal)$/;
/** Every thing they ruled out, in words. */
const outs = (tokens: Token[]): string[][] => [...new Set(tokens.map((t) => t.not))].filter((n) => n !== undefined).map((n) => tokens.filter((t) => t.not === n).map((t) => t.fix ?? t.w));

/** "No blue drinks" and "no blue ones" say no more than "no blue". */
const ANY_DRINK = /^(?:other|another|drink|beverage|flavou?r|flavou?red|one|kind|type|stuff|item|product|option|variety|version|color|colored)$/;
const core = (thing: string[]) => {
  const said = thing.filter((w) => !ANY_DRINK.test(w));
  return said.length > 0 ? said : thing;
};
const LESS = new Set(phrases(DIET).filter((run) => run.length === 1).flat());
/** What "no diet Pepsi" names besides "diet". Undefined when it isn't about diet or sugar-free ones. */
function lessSugar(thing: string[]): string[] | undefined {
  const free = thing.includes("sugar") && thing.includes("free");
  if (!free && !thing.some((w) => LESS.has(w))) return undefined;
  return thing.filter((w) => !LESS.has(w) && !(free && /^(?:sugar|free)$/.test(w)) && !/^(?:soda|soft|pop|carbonated)$/.test(w));
}
/** Nothing on the list says what color a drink is. "Cool Blue" is a name, and "not blue" isn't. */
const COLORS = new Set("red green yellow purple pink brown black white clear dark".split(" "));
const unsaid = (thing: string[]) => {
  const said = core(thing);
  if (said.includes("blue") || (said.includes("orange") && thing.some((w) => /^color/.test(w)))) return !said.some((w) => /^(?:cool|fierce|cherry)$/.test(w));
  return said.some((w) => COLORS.has(w)) && said.join(" ") !== "black tea" && !ENTRIES.some((e) => e.names.some((run) => run.length > 1 && run.length === said.length && said.every((w) => run.includes(w))) || (said.length > 1 && said.every((w) => e.name.includes(w))));
};

const MADE_OF = [["lemonade", "lemon"], ["strawberry", "berry"], ["raspberry", "berry"], ["watermelon", "melon"]] as const;

/** "No orange" leaves out every row an orange goes by. "Not diet" leaves out the sugar-free ones. */
function ruledOut(entry: Entry, things: Outs): boolean {
  const { item, name, names, kinds, loose, printed, flavors } = entry;
  if (things.length === 0 || things.spared?.has(entry)) return false;
  const out = things.map(core);
  // "No lemon" covers lemonade, and "no berry" a strawberry.
  const covering = (own: Iterable<string>) => {
    const all = new Set(own);
    for (const [drink, flavor] of MADE_OF) if (all.has(drink)) all.add(flavor);
    return all;
  };
  // The Gatorade row names its flavors, so "no orange" takes the whole row out and the others stand alone.
  const each = covering(flavors);
  if (each.size > 0 && out.some((thing) => thing.some((w) => each.has(w)) && thing.every((w) => each.has(w) || name.includes(w)))) return true;
  // An order names this one and not how it comes, so "no fountain" and "no syrup" cover it.
  const words = covering([...name, ...names.flat(), ...kinds.flat(), ...printed, ...(item.id === "7up-loose" ? loose.flat() : []), ...(item.group === "fountain" && item.art !== "tank" ? ["syrup", "bib"] : [])]);
  return out.some((thing) => {
    if (thing.every((w) => words.has(w))) return true;
    // "No regular", beside a diet one.
    if (thing.some((w) => REGULAR.test(w))) return item.sugarFree !== true && words.has("soda") && thing.every((w) => REGULAR.test(w) || words.has(w));
    // "No diet" takes out all that say "diet", "zero" or "sugar-free", and the Gatorade row with Zero on it.
    const rest = lessSugar(thing);
    return rest !== undefined && (item.sugarFree === true || flavors.has("zero")) && rest.every((w) => words.has(w));
  });
}

const longer = (name: string[], thing: string[], asked: (words: string[]) => boolean) => thing.length > 0 && thing.length < name.length && thing.every((w) => name.includes(w)) && asked(name);
/** "No Dr Pepper" may leave Diet Dr Pepper, which is another drink. "No diet", "no zero" and "no orange" are about the word that tells them apart, so nothing with it stays. */
const byName = (thing: string[]) => ENTRIES.some((e) => [e.name, ...e.names].some((run) => run.length <= thing.length && run.every((w) => thing.includes(w))));
/** The drinks asked for by a name that is longer than what was ruled out. */
function spare(kept: Token[], out: string[][]): Set<Entry> {
  const tokens = kept.filter((t) => t.t !== "sep");
  // "Pepsi no cans, Dew cans": the Dew cans were asked for by name, after the "no". "Pepsi cans, actually no cans" is the other way round.
  const parts: Token[][] = [[]];
  for (const t of kept.slice(kept.map((t) => t.not !== undefined).lastIndexOf(true) + 1)) {
    if (t.t === "sep") parts.push([]);
    else if (!t.not && !t.no) parts.at(-1)!.push(t);
  }
  const packed = (e: Entry, thing: string[]) => thing.every((w) => PACK.has(w)) && parts.some((part) => e.names.some((run) => places(part, run).length > 0) && thing.every((w) => part.some((t) => same(t, w))));
  const wanted = tokens.filter((t) => !t.not && !t.no);
  const asked = (words: string[]) => words.length > 0 && words.every((w) => wanted.some((t) => same(t, w)));
  // "Strawberry Crush, no Crush" takes it back. "No Crush, just strawberry Crush" doesn't.
  const later = parts.flat();
  const after = (words: string[]) => asked(words) && words.every((w) => later.some((t) => same(t, w)));
  return new Set(ENTRIES.filter((e) => out.every((thing) => !ruledOut(e, [thing]) || packed(e, thing) || (e.changes.length > 0 && asked(e.changes) && !e.changes.some((w) => thing.includes(w))) || (byName(thing) && longer(e.name, thing.filter((w) => !PACK.has(w)), ownRow(thing) ? asked : after)))));
}

/** "Pepsi" and "Dr Pepper" are drinks by themselves. "Crush" and "Gatorade" are only their flavors. */
const ownRow = (thing: string[]) => ENTRIES.some((e) => e.flavors.size === 0 && e.name.filter((w) => !PACK.has(w)).every((w) => thing.includes(w)) && e.name.length > 0);

const within = (a: Set<number>, b: Set<number>) => a.size < b.size && [...a].every((i) => b.has(i));

interface Answer {
  matches: Match[];
  /** Something else that may do. */
  close: Product[];
  /** "Pepsi mug co2": more than one thing, with nothing between them. */
  list: boolean;
  tokens: Token[];
  /** Every word accounted for between the rows. */
  whole: boolean;
}

/** The rows for one thing asked for, closest first. `out` is everything they ruled out, wherever in the order they said it. */
function answer(tokens: Token[], out: Outs = outs(tokens)): Answer {
  const none = { matches: [], close: [], list: false, tokens, whole: false };
  if (tokens.length === 0) return { ...none, whole: true };
  const blocked = new Set([...anywhere(tokens, notThese), ...tokens.flatMap((t, i) => (t.not ? [i] : []))]);
  const dietWords = new Set([...anywhere(tokens, diet)].filter((i) => !tokens[i]!.not));
  const wantsDiet = dietWords.size > 0;
  let all = ENTRIES.filter((e) => !ruledOut(e, out)).map((e) => match(e, tokens, blocked, out)).filter((m): m is Match => m !== undefined);
  if (wantsDiet) {
    // "Is the lemonade sugar free?" names a drink no sugar-free row is, so a cola base is no answer to it.
    // Pepsi and the cola base are near enough to count.
    const drinks = (rows: Match[]) => rows.some((m) => m.level >= 2 && [...m.covered].some((i) => !dietWords.has(i)));
    const free = all.filter((m) => m.entry.item.sugarFree);
    if (drinks(all) && !drinks(free)) return none;
    all = free;
  }
  const top = Math.max(0, ...all.map((m) => m.level));
  const full = (m: Match) => m.covered.size === tokens.length;
  // A drink by name counts for more than "tea", and "tea" for more than "cans".
  const best = all.filter((m) => full(m) || m.level === top);
  const found = best.filter((m) => !best.some((other) => within(m.covered, other.covered)));
  // Someone else's drink, or ours with a word on it that they didn't type, is never the match.
  const own = found.filter((m) => !m.other && !m.apart);
  const nearly = found.filter((m) => !m.other && m.apart);
  const rows = own.length > 0 ? own : nearly;
  const close = found.filter((m) => !rows.includes(m)).map((m) => m.entry.item);
  if (rows.length === 0) return { ...none, close };
  const spoken = new Set(rows.flatMap((m) => [...m.covered].filter((i) => !m.loose.has(i))));
  // Two drinks by name account for two halves of it. A flavor from one row and a pack from another don't.
  const drinks = (m: Match) => new Set([...m.covered].filter((i) => tokens[i]!.t !== "qty"));
  const shared = (a: Set<number>, b: Set<number>) => [...a].filter((i) => b.has(i)).length;
  const apart = rows.every((a) => rows.every((b) => [0, drinks(a).size, drinks(b).size].includes(shared(drinks(a), drinks(b)))));
  const whole = own.length > 0 && spoken.size === tokens.length && (rows.some(full) || (top === 3 && apart));
  if (!whole && top < NEAR && strays(tokens, new Set(rows.flatMap((m) => [...m.covered])), top)) return none;
  const packs = (m: Match) => [...m.covered].filter((i) => tokens[i]!.t !== "word" || /^(?:can|bottle|bib|syrup)$/.test(tokens[i]!.w)).length;
  const typed = tokens.map((t) => t.w).join(" ");
  // Two drinks in one line come back in the order they were typed.
  const first = (m: Match) => (rows.some(full) || !whole ? 0 : -Math.min(...[...m.covered].filter((i) => tokens[i]!.t !== "qty")));
  const poured = tokens.some((t) => /^(?:syrup|bib)$/.test(t.w));
  const rank = (m: Match) => [first(m), Number(m.entry.name.join(" ") === typed), Number(m.loose.size === 0), m.covered.size, m.level, packs(m), Number(!m.entry.item.searchOnly), Number(poured && m.entry.item.group === "fountain")];
  const matches = rows
    .map((m) => ({ m, by: rank(m) }))
    .sort((a, b) => {
      const at = a.by.findIndex((n, i) => n !== b.by[i]);
      return at < 0 ? 0 : b.by[at]! - a.by[at]!;
    })
    .map(({ m }) => m);
  const list = rows.some((a) => rows.some((b) => drinks(a).size > 0 && drinks(b).size > 0 && shared(drinks(a), drinks(b)) === 0));
  return { matches, close, list, tokens, whole };
}

/**
 * "Tea" on its own finds teas, but "tea cups" and "cups for tea" are about cups, and "grape soda" isn't every soda.
 * True when a word we don't know changes what a kind or a pack is about.
 */
function strays(tokens: Token[], covered: Set<number>, level: number): boolean {
  if (covered.size === 0) return true;
  // "Ice" and "root beer" are whole names, so only another thing beside them makes it about something else.
  const plainName = [...covered].some((i) => /^(?:ice|root)$/.test(tokens[i]!.w));
  const odd = (i: number) => {
    const t = tokens[i];
    return t !== undefined && t.t === "word" && !t.not && !t.no && !covered.has(i) && !AROUND.has(t.w) && !PACK.has(t.w) && !TALK.has(t.w) && !(plainName && !FOODS.has(t.w) && !THINGS.has(t.w) && unsureWords(t.w, () => false).length === 0);
  };
  const first = Math.min(...covered);
  const asked = tokens.findIndex((t) => /^(?:for|in|at)$/.test(t.w));
  if (asked >= 0 && asked < first && tokens.slice(0, asked).some((_, i) => odd(i))) return true;
  return [...covered].some((i) => odd(i + 1) || ((level === 1 || /^(?:soda|drink|beverage|pop)$/.test(tokens[i]!.w)) && odd(i - 1)));
}
const PRICE = "Do you have this now, and what would it cost us?";
const PRICES = "Do you have these now, and what would they cost us?";
const FITS = "Do you have a drink that fits this, and what would it cost us?";
const HAVE = "What do you have now, and what would it cost us?";
const REPLY = "When can someone get back to us about this?";

/** What says "no" at token `i`, and where the things it rules out start. 0 when nothing there does. */
function saysOut(all: Token[], i: number, kinds: Set<number>): number {
  const word = (n: number) => (all[n]?.t === "word" ? all[n]!.w : "");
  let from = 0;
  if (/^(?:no|without|except|excluding|excl|minus|skip|hold|besides|omit|avoid|nix|ditch|sans)$/.test(word(i))) from = i + 1;
  else if (word(i) === "nothing" && /^(?:with|from)$/.test(word(i + 1))) from = i + 2;
  else if (word(i) === "leave" && word(i + 1) === "out") from = i + 2;
  else if (/^(?:not|dont|doesnt|never|wont)$/.test(word(i)) && /^(?:want|need|like|send|bring|give|buy|order)$/.test(word(i + 1))) from = i + 2;
  else if (word(i) === "not") {
    from = i + 1;
    while (/^(?:the|a|an|any|my|our)$/.test(word(from))) from += 1;
    if (FILLER.has(word(from)) || /^(?:only|just|sure|too)$/.test(word(from))) from = 0;
  }
  else if (word(i) === "but" && word(i + 1) !== "not" && all.slice(Math.max(0, i - 3), i).some((t) => /^(?:any|every|all|anything|everything)$/.test(t.w))) from = i + 1;
  else if (word(i) === "for" && word(i - 1) === "save") from = i + 1;
  else if (word(i) === "than" && all.slice(Math.max(0, i - 5), i).some((t) => /^(?:rather|prefer|sooner)$/.test(t.w))) from = i + 1;
  else if (/^(?:than|of|from)$/.test(word(i)) && /^(?:other|rather|instead|apart|aside)$/.test(word(i - 1))) from = i + 1;
  // "No sugar" is a kind of drink, so it isn't marked.
  return kinds.has(i) && kinds.has(from) && word(from + 1) !== "free" ? 0 : from;
}
/** These start on what they do want: "no Pepsi, just water", "no dew, send Mug". */
const WANTS = /^(?:fine|good|works|but|just|only|instead|send|give|bring|add|want|need|like|get|order|buy|regular|yes|yeah|yep|ok|okay|keep|more|do)$/;
/** A list after one of these is a list of what to leave out, commas and all. */
const LEAVES = /^(?:but|than|except|excluding|excl|besides|save|apart|aside|from)$/;
const amount = (t: Token) => t.t === "qty" || t.t === "number" || (t.t === "count" && /^\d+$/.test(t.w));

/** Whether a new thought in what's left asks for a drink by name: ", give me Pepsi". Not ", and send Mug", which may go either way. */
function wantsAfter(rest: Token[], next = false): boolean {
  for (let i = 0; i < rest.length; i += 1) {
    if (rest[i]!.t !== "sep") continue;
    let marks = "";
    while (rest[i]?.t === "sep") marks += rest[i++]!.w;
    const end = rest.findIndex((t, n) => n >= i && t.t === "sep");
    const thought = rest.slice(i, end < 0 ? undefined : end);
    const first = thought.find((t) => !(t.t === "word" && FILLER.has(t.w) && !WANTS.test(t.w)));
    if (first?.t === "word" && !/and|or/.test(marks) && /^(?:just|only|send|give|bring|want|need|get|order)$/.test(first.w) && thought.some((t) => t.t === "word" && NAME_WORDS.has(said(t)))) return true;
    if (next) return false;
    i -= 1;
  }
  return false;
}

/**
 * Marks everything a "no" or an "except" rules out, through the whole list after it: "no Pepsi, Dew or Mug".
 * False when we can't tell where the list ends. "No Pepsi, Mug" could be two things to leave out, or one to send.
 */
function markOut(all: Token[]): boolean {
  let thing = 0;
  let clear = true;
  const kinds = anywhere(all, diet);
  for (let i = 0; i < all.length; i += 1) {
    const from = saysOut(all, i, kinds);
    if (from === 0) continue;
    // One run of words between two marks, and the mark before it.
    const runs: { sep: string; at: number[] }[] = [];
    let j = from;
    let sep = "";
    for (;;) {
      const at: number[] = [];
      let ended = false;
      let wants = false;
      const start = j;
      for (; j < all.length && all[j]!.t !== "sep"; j += 1) {
        const t = all[j]!;
        if (ended) {
          wants ||= WANTS.test(t.w) || amount(t);
          continue;
        }
        if (amount(t) || (WANTS.test(t.w) && !(at.length === 0 && REGULAR.test(t.w))) || (j > start && saysOut(all, j, kinds) > 0) || (at.length > 0 && t.t === "word" && AROUND.has(t.w) && !FILLER.has(t.w))) {
          ended = true;
          wants = !AROUND.has(t.w) || WANTS.test(t.w);
          if (at.length === 0) break;
          continue;
        }
        if (t.t === "word" && (FILLER.has(t.w) || t.w === "to")) continue;
        at.push(j);
      }
      if (at.length === 0) break;
      runs.push({ sep, at });
      if (wants) break;
      // What stands between this run and the next. "Or" after a comma is still "or".
      let marks = "";
      while (all[j]?.t === "sep") marks += ` ${all[j++]!.w}`;
      if (j >= all.length || /;/.test(marks)) break;
      const next = all.slice(j, all.findIndex((t, n) => n >= j && t.t === "sep") < 0 ? undefined : all.findIndex((t, n) => n >= j && t.t === "sep"));
      const first = next.find((t) => !(t.t === "word" && FILLER.has(t.w) && !WANTS.test(t.w)));
      const or = /\b(?:or|nor)\b|\//.test(marks);
      // "No Dew or Mug, just Pepsi" says the same with no comma. "No Hanom, other water" wants water.
      const asksFor = (t: Token) => t.t === "word" && WANTS.test(t.w);
      if (!first || amount(first) || saysOut(all, all.indexOf(first), kinds) > 0 || asksFor(first) || (!or && (next.some(asksFor) || /^(?:other|another|different)$/.test(first.w)))) break;
      const rest = all.slice(j);
      const ends = rest.findIndex((t) => t.w === ";" || amount(t) || (t.t === "word" && WANTS.test(t.w)));
      const orLater = rest.slice(0, ends < 0 ? undefined : ends).some((t) => t.t === "sep" && /\b(?:or|nor)\b/.test(t.w));
      // "Skip ice and water, give me Pepsi": what they do want starts at "give", so all before it is left out.
      const asks = wantsAfter(rest);
      if (!or && !orLater && !next.some(ours)) break;
      // "No ice, Pepsi and Mug" and "no rush, Pepsi": the first isn't a drink, so the rest isn't more of the same. "No ice, Pepsi or Mug" is.
      if (!or && !orLater && !asks && !ENTRIES.some((e) => e.item.art !== "ice" && ruledOut(e, [runs[0]!.at.map((n) => said(all[n]!))]))) {
        if (ENTRIES.some((e) => ruledOut(e, [runs[0]!.at.map((n) => said(all[n]!))]))) clear = false;
        break;
      }
      sep = or ? "or" : /and|&|\+|plus/.test(marks) ? (marks.includes(",") ? ", and" : "and") : ",";
    }
    if (runs.length === 0) continue;
    const last = runs.at(-1)!.sep;
    const whole = last === "" || (runs.length > 1 && wantsAfter(all.slice(all.findIndex((t, n) => n > runs.at(-1)!.at.at(-1)! && t.t === "sep")), true)) || last === "or" || last === "and" || (last === ", and" && runs.length > 2) || LEAVES.test(all[from - 1]!.w);
    // "No Pepsi or Mug, Crush": the list closed, and then there was more.
    const closed = runs.slice(1, -1).some((run) => run.sep === "or" || run.sep === "and") && last === ",";
    if (!whole || closed) clear = false;
    const things = runs.map(({ at }) => {
      thing += 1;
      for (const n of at) all[n]!.not = thing;
      return thing;
    });
    // "Apart from" is two words, and the first says no more than the second.
    for (let n = /^(?:than|of|from|for)$/.test(all[i]!.w) ? i - 1 : i; n < from; n += 1) all[n]!.no = things;
  }
  return clear;
}

/** Words that look like a "no" and aren't: "you don't have Pepsi?", a CO2 tank swap, and a buyer leaving Coke. */
const ASKING = [
  /\b(?:is|are) (?:fine|ok|okay|good)$/g,
  /\b(?:you|u|ya|yall|guys) (?:dont|do not|no longer|cant|wont) (?:have|carry|sell|got|get|stock)\b/g,
  /\b(?:co2|tank|cylinder) (?:tank )?(?:swap|exchange)\b|\bswap (?:out )?(?:a |an |the |my |our |one )?(?:empty )?(?:co2|tank|cylinder)\b/g,
  /\bswitch(?:ing)? (?:over )?from (?:coke|coca cola)\b/g,
  /\b(?:gatorade )?zero gatorade\b/g,
];

/** Ways to turn a drink down that the kit reads only beside a food. Always "can't tell", so a wrong guess hides a row and never shows one. */
const DROPPED = /\b(?:were (?:good|ok|okay|fine|set|all set) (?:on|for|with)|(?:good|set) on (?=[a-z])|(?:had |got |have )?(?:enough(?! (?:for|staff|people|time)\b)|too much|too many|plenty of|excess|surplus|overstocked)|take .{1,40}? (?:out|off)|pull(?:ing)?|by mistake|by accident|covered|returning|kill|switch(?:ed|ing)? (?:over )?from (?!(?:coke|coca cola)\b)|wrong|wasnt supposed|didnt (?:order|ask for)|phas(?:e|ing) out|off (?:the )?(?:table|menu|list|limit)|sin (?=[a-z])|done with|tired of|sick of|had enough|pass on|stop(?:ped)? (?:selling|carrying|buying|ordering|sending|bringing|getting|with)|non|nobody|no one|swap (?:the |out )|replac(?:e|ing)|leave (?:the )?(?:\S+ ){1,3}(?:off|out)|no longer|cancel|scratch|remove|drop the|cut|lose the|less(?! than)|fewer|(?<!dont )forget (?:the|about))\b/;

/**
 * True when they said "no" to something and we can't tell which of ours it is, however it was worded. What we
 * can read, "no orange" or "anything but Pepsi", is set aside first. The rest is read by the kit.
 */
function unreadNo(all: Token[]): boolean {
  // "Pepsi is not for us" leaves only the "for".
  if (outs(all).some((thing) => unsaid(thing) || thing.join(" ") === "for")) return true;
  const read = new Set<number>();
  for (const n of new Set(all.map((t) => t.not))) {
    if (n === undefined) continue;
    const thing = all.filter((t) => t.not === n).map((t) => t.fix ?? t.w);
    const theirs = ENTRIES.some((e) => e.near.some((run) => run.length === thing.length && run.every((w, i) => w === thing[i])));
    // "Not cold" and "no delivery" are about the order, not a drink.
    const terms = thing.every((w) => /^(?:in|at|for|cold|warm|deliver|delivery|delivered|ship|shipping|pickup|stock|price|cost|cheap|bulk|wholesale|urgent)$/.test(w));
    // Nothing here comes in a size we don't list, so "no 2 liter" takes nothing off.
    const sizes = thing.every((w) => /^\d+(?:\.\d+)?(?:oz|gal|liter|ml|lb|pk)$/.test(w) || PACK.has(w));
    if (terms || theirs || sizes || ENTRIES.some((e) => ruledOut(e, [thing]))) read.add(n);
  }
  const named = new Set(all.map((t) => t.not));
  const done = (t: Token) => (t.not !== undefined && read.has(t.not)) || (t.no !== undefined && t.no.every((n) => read.has(n) || !named.has(n)));
  const rest = all.map((t, i) => (t.t === "sep" ? "," : done(t) || (t.w === "but" && all[i + 1] !== undefined && done(all[i + 1]!)) ? "" : (t.fix ?? t.w))).join(" ");
  if (DROPPED.test(rest)) return true;
  return saysNo(ASKING.reduce((left, asking) => left.replace(asking, " "), rest.replace(/ +/g, " ").replace(/\b7up\b/g, "sevenup")), KIT_NAMES);
}

/* ---------- The search ---------- */

const NAMES = PRODUCTS.map((p) => p.name);
/** The kit reads a name from its first letter, and 7UP hasn't got one. */
const KIT_NAMES = NAMES.map((name) => name.replace("7UP", "sevenup"));
/** An "and" or an "&" inside one of these isn't between two drinks. */
const WHOLE = ["A&W", "A & W", "A+W", "A + W", "A and W", "A n W", "bottled/packaged", "mom and pop", "mom & pop", "mom n pop"];

/** What follows a number that counts no item: "20 oz", "12 pack", "300 people". */
const NOT_ITEMS =
  "up|fl|oz|ozs|ounces?|g|gal|gals|gallons?|l|lt|ltr|liters?|litres?|ml|lbs?|pounds?|packs?|pks?|ct|count|pcs|per|to|or|a(?! ?& ?w)|in|together|people|persons?|pax|guests?|kids|students|employees|staff|am|pm|st|nd|rd|th|days?|weeks?|months?|years?|hours?|hrs?|mins?|minutes?|dollars?|bucks|percent|stores?|offices?|rooms?|locations?|flavors?|kinds?|types?|sizes?|items?|more|different|half|each|[\u00d7x] ?\\d";
const COUNTED = "cases?|cs|boxe?s?|bx|bags?|bibs?|tanks?|cylinders?|pallets?|cans?|bottles?|btls?";
const NUMBERED = new RegExp(`(?<![\\p{L}\\p{N}$#/.:,×-])(?:x ?)?(?:\\d{1,3}|${NUMBERS.join("|")})(?: ?x)?(?![\\p{L}\\p{N}%/:×-]|[.,]\\d|\\s*(?:${NOT_ITEMS})(?!\\p{L}))(?:\\s?(?:${COUNTED})(?!\\p{L}))?`, "giu");
/** "By March 12", "for 300", "a box of 24": the number is about the word before it. */
const ABOUT = new RegExp(`(?:^|[^\\p{L}])(?:for|by|at|on|until|till|net|route|room|suite|unit|building|no|of|or|to|under|over|before|after|than|within|in|the|this|that|${MONTH})\\s*$`, "iu");

/** Starts a new item at each number: "2 Pepsi 1 Mug 20 bags ice", or "Pepsi 2 Mug 1 ice 20" with the numbers last. */
function atNumbers(part: string): string[] {
  const named = (text: string) => read(text).some((t) => t.t === "word" && !PACK.has(t.w) && ours(t));
  const words = (text: string) => read(text).some((t) => t.t !== "sep" && !(t.t === "word" && (FILLER.has(t.w) || AROUND.has(t.w))));
  const found = [...part.matchAll(NUMBERED)]
    .filter((m) => m[0] !== "86" && !ABOUT.test(part.slice(0, m.index)))
    .map((m) => ({ from: m.index, to: m.index + m[0].length }))
    // "One" is often no number at all: "the Pepsi one".
    .filter(({ from, to }) => !/^\p{L}/u.test(part.slice(from).replace(/^x ?(?=\d)/i, "")) || named(part.slice(to).split(/\s+/).slice(0, 3).join(" ")));
  if (found.length === 0) return [part];
  const head = part.slice(0, found[0]!.from);
  const tail = part.slice(found.at(-1)!.to);
  let cuts: number[];
  if (words(head) && !words(tail)) cuts = found.slice(0, -1).map((n) => n.to);
  else if (words(head) && found.length === 1) cuts = !named(head) || !named(tail) || /^\s*(?:for|to|by|at|on|in)\b/i.test(tail) ? [] : [/^x/i.test(part.slice(found[0]!.from)) ? found[0]!.to : found[0]!.from];
  else cuts = found.slice(words(head) ? 0 : 1).map((n) => n.from);
  const out: string[] = [];
  let at = 0;
  for (const cut of [...cuts, part.length]) {
    const piece = part.slice(at, cut).replace(/\s+n\s*$/i, "").trim();
    if (out.length > 0 && !/\p{L}{2}|7[ -]?up|a ?& ?w/iu.test(piece)) out[out.length - 1] = part.slice(part.indexOf(out.at(-1)!), cut).trim();
    else if (piece) out.push(piece);
    at = cut;
  }
  return out;
}

const NOTHING = new RegExp(`^(?:qty|qnty|quantity)?\\W*0+ ?(?:${COUNTS})?$`, "i");

/** The parts of an order, each with the mark that stood before it. A new number starts a new item, so nothing before it runs on. */
function partsOf(typed: string): { parts: Part[]; all: Token[] } {
  const parts: Part[] = [];
  const all: Token[] = [];
  let at = 0;
  // "Pepsi, qty: 0" is one line of an order form.
  const texts: string[] = [];
  for (const text of splitOrder(typed, { names: WHOLE })) {
    if (texts.length > 0 && NOTHING.test(text)) texts[texts.length - 1] += `, ${text}`;
    else texts.push(text);
  }
  for (const text of texts) {
    const head = text.split(", ")[0]!;
    const start = typed.indexOf(head, at);
    const gap = start < 0 ? "," : typed.slice(at, start);
    if (start >= 0) at = start + head.length;
    atNumbers(text).forEach((piece, i) => {
      const part = { text: piece, all: read(piece) };
      if (parts.length > 0) all.push({ t: "sep", w: i > 0 || !gap.trim() || /[.!;\n\r；]/.test(gap) ? ";" : gap.toLowerCase().trim() || "," });
      parts.push(part);
      all.push(...part.all);
    });
  }
  return { parts, all };
}

/** One part of an order: what they typed, and what it says. */
interface Part {
  text: string;
  all: Token[];
}

/** The words that name what we list: brands, flavors, kinds, packs and the other companies' drinks we answer for. */
const LIST_WORDS = new Set([...ENTRIES.flatMap((e) => [...e.said, ...e.printed, ...[e.names, e.kinds, e.must, e.loose, e.near].flat(2), ...phrase(e.item.detail)]), ...diet.flat(), ...FOR_WHAT]);
/** The ones that name a drink or a kind of drink, and not a word like "for" or "ready". */
const NAME_WORDS = new Set([..."syrup drink beverage sevenup cotwo".split(" "), ...[...ENTRIES.flatMap((e) => [...e.said, ...[e.names, e.kinds, e.must, e.loose, e.near].flat(2)])].filter((w) => !FILLER.has(w) && !AROUND.has(w) && !PACK.has(w) && !COLORS.has(w))]);
/** The kit reads only letters, so "7up" and "co2" need names it can see. */
const spelled = (text: string) => text.toLowerCase().replace(/\bseven[ -]?up\b|\b7[ -]?up+\b/g, "sevenup").replace(/\bco[ -]?2\b/g, "cotwo").replace(/\ba ?(?:&|\+|and|n) ?w\b/g, "aw").replace(/\bmom(?: and | ?& ?| n )pop\b/g, "mom");
/** One of `these`, as they typed it: in the plural, or with a slip. */
const oneOf = (these: Set<string>) => (w: string) => [w, w.replace(/s$/, ""), w.replace(/es$/, "")].some((s) => these.has(s)) || (!known(w) && these.has(meant(w) ?? ""));
const isOurs = oneOf(new Set([...LIST_WORDS, ...NAME_WORDS]));
const named = oneOf(NAME_WORDS);

/** Asking, not turning down: "do you still have Crush", and the "but" that is left when what comes after it has been read. */
const STILL_ASKING = [...ASKING, /\boff island\b/g, /\b(?:do|does) (?:you|u|ya|yall) (?:guys )?still (?:have|carry|sell|make|stock)\b/g, /\bbut (?=not until\b)|\bsigned (?=(?:a|the|our) (?:new )?lease\b)|\b(?:wife|husband|mom|dad|boss|he|she|they) (?:says?|said) (?=(?:to )?(?:get|order|buy|bring)\b)/g, /\b\d+ (?:buck |dollar )?worth of\b/g, /\bis .{2,40} still (?=made\b|\d)/g, /\banything (?=else|with|like|in|for)\b|\bdiet anything\b/g, /\bdoing (?=an?\b|our\b|my\b)/g, /\b(?:best|cheapest|easiest|fastest|quickest) way (?=to\b)/g, /\bhook (?:me|us) up\b|\b(?:call|text|email|get) (?:me |us )?back(?= (?:to (?:me|us)|about|on|when|with)\b|$)/g, /\b(?:can|could|would|will) (?:you|u|ya|yall|someone) drop (?:it |them |us )?off\b|\bdrop off (?=\d)/g, /\bexcuse me\b|\bsorry (?:to (?:bother|bug)(?: you)?|for the (?:late|early|long) (?:text|message|email|call|night))\b/g, /\bsent (?:you |u )?(?:an?|the) (?:email|text|message|order)\b|\bon tap\b|\bis (?:that|this) (?:right|true|correct)$/g, /\bbut (?=(?:can|could|do|does|may) (?:i|we|you|u)\b|(?:i|we) (?:need|want)\b)/g, /\b(?:was |were )?(?:told|said|says) (?:me |us )?(?:that )?(?:you|u|yall)(?: guys)? (?:have|carry|sell|make|got|supply)\b|\bmiss(?=.{3,30} so (?:much|bad)$)/g,
  /\bwent through$|\b(?:we|i|usually) go through (?=(?:like |maybe |around |about |at least )?\d)|\blast minute request\b|\b(?:random|quick|silly|dumb) question but (?!who\b|why\b)|\bfollowing up on\b|\bhow (?:does|do|would) (?:that|this|it) work$/g,
  /\bswitch(?:ing)? (?:over )?to\b|\b(?:my|our) (?:store|shop|cafe|restaurant|bar|school|hotel|club|truck|market|stand) (?=sells?\b)|\bpls let me know\b|\blet (?:me|us) know (?:if|when|once|how|what|asap|please|pls|by|the)\b|\b(?:could|can) (?:really )?use (?=(?:some|an?|more|\d)\b)|\b(?:used up|finished|drank) (?=(?:all |up )?(?:the|our|my)\b)|\bstill a thing\b|\b(?:people|guys|ones|place) right$|\bput (?:me|us) down for\b|\benough (?=for\b)|\b(?:need|want|get|order|buy) enough\b|\b(?:my|our|the) (?:kids|son|daughter|grandson|granddaughter|husband|wife|mom|dad|family|team|crew) had\b|\bany way to (?=(?:get|order|buy)\b)|\bopened (?=(?:up )?(?:an?|our|my)\b)|\bsaying (?=(?:you|u|yall) (?:have|carry|sell|make)\b)|\balmost (?=(?:empty|out|gone|finished)\b)|\b(?:save|hold|set aside) (?:me|us) (?=\d|some\b|a\b)|\b(?:can|could|will) (?:you|u) (?:please )?hold (?=\d.* until\b)|\bput (?=(?:an?|your|some) \S+ (?:cooler|machine|fridge|fountain) in (?:our|my)\b)|\bstill (?=(?:make|sell|carry|get|around|available)\b)|\bused to (?:drink|buy|get|love|have) (?:it|this|these|them) (?:as a kid|growing up|when i was)\b/g,
  /\b(?:its|this is|im) (?!not\b|enough\b|done\b|over\b)\S+ (?=from (?:the|a|our)\b)|\b\S+ (?=here (?:from|at|with)\b)/g];

/** Plain words, and still a "no": "count me out for root beer", "the ice is for someone else". */
const AGAINST = /\bfor (?:someone|somebody|anyone|anybody) else\b|\bcount (?:me|us) out\b|\blast thing (?:we|i|they)\b|\bthumbs down\b|\bshort of\b|\bcan stay\b|\bwasted on\b|\bfrom a guy\b|\bmakes? a mess\b|\bcontract\b.* (?:up|over|ending)$|\bstays? with\b|\bwho asked\b|\bsorry (?!to\b|for\b|about\b|im\b|i\b|we\b|but\b|if\b|its\b|can\b|need\b|just\b|\d)[a-z]+(?: [a-z]+)?$|\bcompetitors?\b|\? ?(?:ha|haha|lol|nah)\b|\b(?:everything|anything|list|menu) bar\b/;

/** True when what's left, once everything they ruled out is set aside, isn't worded like a plain search or order. */
function doubtful(all: Token[], typed = ""): boolean {
  let text = typed;
  // Something was ruled out and read, so only what's left of it counts: "Dew, no Pepsi" is "dew".
  if (!typed || all.some((t) => t.not)) text = all.filter((t) => !t.not && !t.no && t.w !== "but").map((t) => (t.t === "sep" ? "," : t.t === "qty" ? `1 ${t.w}` : t.w === "can" ? "cans" : (t.fix ?? t.w))).join(" ").replace(/ ,/g, ",").replace(/\bi (?:said|say)\b/g, "").replace(/\bkeep (?=\S)|\binstead\b|\b(?:is|are|was) (?:fine|ok|okay|good|great)\b/g, "");
  else text = plain(typed);
  text = STILL_ASKING.reduce((left, asking) => left.replace(asking, " "), spelled(text).replace(/\bcould (?=(?:i|we|you|u)\b)/g, "can ").replace(/\b(cotwo|tanks?|cylinders?) (?:swaps?|exchange)\b/g, "$1 refill"));
  if (AGAINST.test(text)) return true;
  return unsureWords(text, isOurs, splitOrder(text), (part) => (part.match(/[a-z]+/g) ?? []).some(named)).length > 0;
}

/** Japanese or another script beside a match: the kit reads only Latin letters, so we can't tell what the rest says. */
const PLAIN_JAPANESE = /ペプシ|コーラ|ドクターペッパー|マウンテンデュー|ゲータレード|ルートビア|レモネード|シロップ|炭酸|お?水|氷|缶|瓶|ボトル|ケース|箱|袋|本|個|つ|を|が|は|の|と|も|で|ください|下さい|お願いします|お願い|ありますか|ある|ほしい|欲しい|です|ですか|いくら|値段|価格|注文|したい/g;
const otherScript = (text: string) => /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(text.normalize("NFKC").replace(/な(?:し|い)/g, "無").replace(PLAIN_JAPANESE, ""));

/**
 * The rows for what they typed. When it holds a "no" we can't read, no row is offered, since it may be the one they
 * ruled out. `as` is the reading they picked when we asked which they meant. Their own words are still what gets sent.
 */
export function lookUp(text: string, as?: string): Found {
  if (as !== undefined) return look(text, text, as);
  if (CREAM.test(text) && !AGAINST_IT.test(text)) return creamSoda(text);
  if (COLORED.test(text) && !AGAINST_IT.test(text)) return colored(text);
  return ordered(text, text);
}

/** "Cream soda" isn't on the list, and the root beer beside it is the nearest thing. Dr Pepper's cream soda is a Dr Pepper. */
const CREAM = /(?<!\bpepper(?: and| &| with)? )\b(?:(?:(mug)|a ?(?:&|and|n|\+)? ?w) )?cream sodas?\b/i;
/** No record says what color a drink is. "Orange" is a flavor, and "yellow lemonade" a name. */
export const COLORED = /\b(?:red|green|blue|purple|pink|yellow|brown|black|white|clear|dark)(?:[ -]colou?red)? (?:sodas?|pops?|soft drinks?|drinks?)\b/i;
const AGAINST_IT = /\b(?:no|not|non|without|except|but|skip|hold|minus|don['’]?t|never|leave|cancel|remove|dye)\b/i;
function creamSoda(text: string): Found {
  const mug = CREAM.exec(text)![1] !== undefined;
  const found = ordered(text, text.replace(CREAM, ` ${mug ? "mug" : "a&w"} root beer`));
  const near = new Set(found.hits.filter((h) => (mug ? /^mug-/ : /^aw-/).test(h.item.id)));
  return near.size === 0 ? found : { ...found, exact: false, near: true, differs: undefined, closest: `We don’t see cream soda here. ${mug ? "Mug" : "A&W"} Root Beer is the closest.`, hits: found.hits.map((h) => (near.has(h) ? { ...h, ask: requestFor(h.item, text, true) } : h)) };
}
function colored(text: string): Found {
  const said = COLORED.exec(text)![0];
  const rest = text.replace(COLORED, "").replace(/^[ ,;.]*(?:and )?|[ ,;.]*(?:\band\b)?[ ,;.]*$/gi, "");
  const found = spelling(rest).some(aDrink) ? ordered(text, rest) : undefined;
  if (found && found.hits.length > 0) return { ...found, exact: false, several: true, lost: [...found.lost, said], ask: inTheirWords(text.trim(), PRICES) };
  return { searched: true, exact: false, hits: [], beside: [], several: false, unsure: true, why: "color", lost: [], ask: inTheirWords(text.trim(), HAVE) };
}
function ordered(text: string, simpler: string): Found {
  const order = ready(simpler, { theirs: (some) => { const all = read(some).filter((t) => t.t === "word" && !FILLER.has(t.w)); return all.length > 0 && anywhere(all, others).size === all.length; }, names: (some) => spelling(some).some(aDrink), ours: (some) => spelling(some).some((t) => aDrink(t) || (t.t === "word" && PACK.has(t.w)) || t.t === "size"), goods: (some) => read(some).some((t) => FOODS.has(t.w) || THINGS.has(t.w)) || anywhere(read(some), others).size > 0 });
  if (order.bare && text.trim()) return started(text);
  const found = look(text, order.text);
  if (!found.searched) return found;
  return { ...asked(found, order), single: CALLS(order.text).filter((name) => !PACK.has(name)).length < 2 };
}

/** They want to order, and haven't said what. */
const started = (text: string): Found => ({ searched: false, exact: false, hits: [], beside: [], several: false, unsure: false, lost: [], browse: true, start: true, ask: inTheirWords(text.trim(), HAVE) });

/** What else they said about the whole order: exact packs only, what goes in a cooler, and what no record of ours says. */
function asked(found: Found, order: Ready): Found {
  let said = found;
  const keep = (hits: Hit[], stays: (item: Product) => boolean) => hits.filter((h) => stays(h.item));
  if (order.twelve && said.hits.some((h) => h.item.id === "dr-pepper-cans")) {
    // Ours is by 24, and the diet one is what comes in 12-packs, so neither is quite it.
    const diet = said.beside.filter((h) => h.item.id === "diet-dr-pepper-cans");
    said = { ...said, exact: false, near: true, hits: [...said.hits, ...diet], beside: said.beside.filter((h) => !diet.includes(h)) };
  }
  if (order.cooler && said.hits.length > 0) {
    const cold = (item: Product) => item.group !== "fountain" && item.art !== "ice";
    const [hits, beside] = [keep(said.hits, cold), keep(said.beside, cold)];
    // Mug comes only as syrup, so it is theirs to ask about.
    const goesBy = (rows: Hit[], name: string) => rows.some((h) => entryOf(h.item).names.some((run) => run.join(" ") === name));
    const gone = said.rest ? [] : CALLS(order.text).filter((name) => goesBy(said.hits, name) && !goesBy(hits, name)).map((name) => printedAs(name.split(" ")));
    const near = said.near && hits.length > 0 && look(order.text, `${order.text}; no syrup`).near;
    if (hits.length > 0) said = { ...said, hits, beside, near, lost: [...said.lost, ...gone.filter((name) => !said.lost.includes(name))] };
  }
  if (order.form && !said.rest && !said.card && !said.question) {
    // An older row comes up only by its pack: "7UP but no cans, just bottles".
    const fits = (item: Product) => item.pack?.form === order.form;
    const down = turnedDown(order.text).map(({ thing }) => thing.join(" "));
    const names = CALLS(order.text).filter((name) => !PACK.has(name) && !down.some((no) => no.includes(name)));
    // A drink they took back stays back.
    const takenBack = names.length > 1 && /\b(?:changed? my mind|actually|scratch|never ?mind|instead|cancel|wait|sorry)\b/i.test(order.text);
    if (names.length > 0 && !takenBack && !said.hits.some((h) => fits(h.item))) {
      const rows = names.map((name) => ({ name, hits: keep(look(`${name} ${order.form}s`, `${name} ${order.form}s`).hits, fits) }));
      const hits = rows.flatMap((r) => r.hits).filter((h, i, all) => all.findIndex((other) => other.item === h.item) === i);
      if (hits.length > 0) {
        const typed = said.hits[0]?.ask.question ?? said.ask?.question ?? found.ask?.question ?? "";
        said = { ...said, unsure: false, why: undefined, exact: false, near: undefined, differs: undefined, several: hits.length > 1, beside: [], hits: hits.map((h) => ({ ...h, ask: requestFor(h.item, typed) })), lost: [...said.lost, ...rows.filter((r) => r.hits.length === 0).map((r) => printedAs(r.name.split(" ")))] };
      }
    }
  }
  if (order.form && said.hits.length > 0) {
    // "Just 20 oz bottles" is a rule for every row, and what they named that doesn't come that way is theirs to ask about.
    const fits = (item: Product) => (item.pack ? item.pack.form === order.form : (order.form === "syrup" && item.art === "base") || (order.form === "bottle" && /\bbottled\b/i.test(item.name)) || ((item.art === "ice" || item.art === "tank") && CALLS(order.text).some((name) => name === item.art || entryOf(item).names.some((run) => run.join(" ") === name))));
    const hits = keep(said.hits, fits);
    if (hits.length > 0 && hits.length < said.hits.length) {
      const goesBy = (rows: Hit[], name: string) => rows.some((h) => entryOf(h.item).names.some((run) => run.join(" ") === name));
      const gone = said.rest ? [] : CALLS(order.text).filter((name) => goesBy(said.hits, name) && !goesBy(hits, name)).map((name) => printedAs(name.split(" ")));
      said = { ...said, hits, exact: said.exact && gone.length === 0, near: undefined, differs: undefined, lost: [...said.lost, ...gone.filter((name) => !said.lost.includes(name))] };
    }
    said = { ...said, beside: keep(said.beside, fits) };
  }
  // CO2 is what makes them fizz.
  if (/\bno carbonated drinks\b/i.test(order.text) && !/\b(?:co ?2|carbon dioxide)\b/i.test(order.text)) said = { ...said, hits: keep(said.hits, (item) => item.art !== "tank"), beside: keep(said.beside, (item) => item.art !== "tank") };
  if (order.exact) {
    said = { ...said, strict: true, beside: [] };
    if (said.hits.length > 0 && (said.near || said.differs)) {
      // Each part by itself, so a pack we don't have for one drink says nothing of the next one.
      const parts = partsOf(reword(mended(order.text)).text).parts.map((part) => look(part.text, part.text));
      const right = new Set(parts.length > 1 ? parts.filter((f) => !f.near && !f.differs && !f.doubt && !f.unsure).flatMap((f) => f.hits.map((h) => h.item)) : []);
      const hits = keep(said.hits, (item) => right.has(item));
      said = { ...said, hits, near: undefined, showing: undefined };
    }
  }
  return order.untold && (order.untold === "sweet" ? said.hits.length > 0 : said.hits.some((h) => h.item.id.startsWith("gatorade"))) ? { ...said, untoldOf: order.untold } : said;
}

function look(text: string, order: string, as?: string): Found {
  // "Supplies for our new restaurant" names nothing, and the list is what they're after.
  if (as === undefined && (SUPPLIES.test(text.trim()) || BUSINESS_OF.test(text.trim())) && !read(text).some((t) => t.t === "word" && t.w !== "for" && !FILLER.has(t.w) && (NAME_WORDS.has(t.w) || PACK.has(t.w)))) return { searched: false, exact: false, hits: [], beside: [], several: false, unsure: false, lost: [], browse: true, ask: inTheirWords(text.trim(), HAVE) };
  if (as === undefined && STARTS.test(text.trim())) return started(text);
  // "Pepsi and Dr Pepper, just the second one".
  const said = as === undefined ? asOrdered(order) : text;
  const nth = as === undefined ? oneOfThose(said) : undefined;
  if (nth === "") return { searched: true, exact: false, hits: [], beside: [], several: false, unsure: true, why: "no", lost: [], ask: inTheirWords(text.trim(), PRICE) };
  const found = readOf(text, as ?? nth ?? (said === text ? undefined : said), as === undefined && !nth);
  const kind = as === undefined && !nth ? oneKind(said, text) : undefined;
  if (kind && (kind.unsure || lastLook(found, text, order).hits.length === 0)) return kind;
  if (as !== undefined || nth || found.question || (!found.doubt && !found.why && !found.unsure)) return as === undefined ? lastLook(found, text, order) : found;
  // "Pepsi, no napkins": we never had any to leave out, so it's the Pepsi, and the rest is theirs to tell us.
  const [left, asides] = notOurs(said);
  if (asides.length > 0) {
    const theRest = readOf(text, left);
    if (!theRest.question && !theRest.unsure && !theRest.doubt && theRest.hits.length > 0) return lastLook({ ...theRest, exact: false, several: true, ask: inTheirWords(text.trim(), PRICES), lost: [...theRest.lost, ...asides] }, text, order);
  }
  const just = justThese(said);
  const settled = just && readOf(text, just);
  return lastLook(settled && !settled.question && !settled.unsure && !settled.doubt && settled.hits.length > 0 && settled.lost.length === 0 ? settled : found, text, order);
}

/**
 * "No tea, just Brisk": the second is one kind of the first, so it's the only one they want, and nothing is said to be
 * left out. "No Dew, just Mountain Dew" is one drink by two names, so a person reads it.
 */
function oneKind(text: string, typed: string): Found | undefined {
  const both = /^no (?:the |any |more )?([^,;.!?\n]{2,40}?)[,;.]? (?:but |and )?(?:just|only) (?:the |some )?([^,;.!?\n]{2,40}?)(?: (?:please|pls|thanks))?[.! ]*$/i;
  const said = text.trim().match(both) ?? typed.trim().match(both);
  if (!said || !spelling(said[2]!).some(aDrink) || CALLS(said[2]!).some((name) => LESS.has(name))) return undefined;
  const [kind, one] = [readOf(said[1]!), readOf(said[2]!)];
  if ([kind, one].some((f) => f.question || f.unsure || f.doubt || f.hits.length === 0) || one.lost.length > 0) return undefined;
  const wanted = new Set(one.hits.map((h) => h.item));
  const sort = /^(?:colas?|sodas?|teas?|waters?|punch|root beers?|drinks?)$/i;
  if (!sort.test(said[1]!) && !sort.test(said[2]!) && kind.hits.every((h) => wanted.has(h.item))) return { searched: true, exact: false, hits: [], beside: [], several: false, unsure: true, why: "no", lost: [], ask: inTheirWords(typed.trim(), FITS) };
  const thing = spelling(said[1]!).filter((t) => t.t === "word").map((t) => t.w);
  const rows = new Set([...kind.hits, ...kind.beside].map((h) => h.item));
  if (!/^(?:sodas?|drinks?)$/i.test(said[1]!) && !one.hits.every((h) => rows.has(h.item) || ruledOut(entryOf(h.item), [thing]))) return undefined;
  return { ...one, exact: false, beside: [], hits: one.hits.map((h) => ({ item: h.item, ask: requestFor(h.item, typed) })), ask: inTheirWords(typed.trim(), PRICES) };
}

/** Drinks and other things nobody here sells. Things to eat aren't among them, since those may be an allergy. */
const NEVER_OURS = /^(?:kombucha|horchata|seltzer|cider|slushies?|smoothies?|milkshakes?|energy drinks?|monster|celsius|starbucks|red ?bull|napkins?|utensils|cutlery|sleeves|coasters?|ice cream)$/;
const isAlien = (chunk: string) => {
  const words = chunk.trim().split(/ +/);
  if (NEVER_OURS.test(chunk.trim())) return true;
  if (chunk.trim() === "" || words.length > 3 || words.some((w) => FOODS.has(w)) || read(chunk).some((t) => t.t !== "word" || PACK.has(t.w) || ours(t))) return false;
  return words.every((w) => read(w).some((t) => THINGS.has(t.w))) || anywhere(read(chunk), others).size > 0;
};
/** Their order without who signed it, and with "Pepsi or kombucha" read as both. */
function asOrdered(text: string): string {
  const signed = signature(text);
  const order = signed && !read(signed).some((t) => ours(t) && !AROUND.has(t.w)) ? text.slice(0, text.lastIndexOf(signed)).trimEnd() : text;
  if (!order.trim() || order.toLowerCase().search(A_NO) >= 0) return order.trim() ? order : text;
  return order.replace(/ or (?:some |any |a |an )?([a-z][a-z ]*?)(?= *(?:$|[,;.!?\n]| (?:please|pls|thanks|for|or)\b))/gi, (whole, chunk: string) => (isAlien(chunk.toLowerCase()) ? `, ${chunk}` : whole));
}
/** "2 cs Pepsi, no chicken", "Pepsi, no milk this week": something else off their order. Said alone, "no milk" may be an allergy. */
const MEAL = /^(?:(?:french |the )?fries|chicken|beef|burgers?|hot ?dogs?|pizzas?|rice|bread|buns?|chips|candy|snacks?|food)$/;
const MAY_HARM = /^(?:milk|dairy|cheese|butter|eggs?|bread|fish|shrimp)$/;
const NOT_NOW = /^ (?:this (?:week|time|month|order)|today|for now|needed)\b/i;
/** The order without its "no napkins", and what was taken off. */
function notOurs(text: string): [left: string, asides: string[]] {
  const asides: string[] = [];
  // "No chicken or fries" is one piece of what they typed.
  const each = text.replace(/ *[,;.-]? *\b((?:no|skip|without) (?:the |any )?([a-z ]+?) (?:or|and) ([a-z ]+?))(?=(?: (?:please|pls|thanks))?[.! ]*$)/i, (whole, all: string, a: string, b: string) => {
    if (!MEAL.test(a.toLowerCase()) || !MEAL.test(b.toLowerCase())) return whole;
    asides.push(all);
    return "";
  });
  const left = each.replace(/ *(?:[,;.-]|\bbut|\band)? *\b((?:no|not|without|skip|minus|hold) (?:the |any |more )?([a-z][a-z ]*?))(?= *(?:$|[,;.!?\n]| (?:please|pls|thanks|this|today|needed|for|and|or)\b))/gi, (whole, all: string, chunk: string, at: number) => {
    const what = chunk.toLowerCase().trim();
    const next = each.slice(at + whole.length);
    // "Skip the chicken and Dew" may turn down both.
    const food = !/^ (?:and|or)\b/.test(next) && (MEAL.test(what) || (MAY_HARM.test(what) && NOT_NOW.test(next)));
    if (!isAlien(what) && !food) return whole;
    asides.push(all);
    return "";
  });
  return [left, asides];
}

/** "Just the second one", "only the first", "the latter", "skip the last one", said after the drinks. */
const NTH = /^([\s\S]+?)(?![a-z\d])([,;.!?\n-]*) *((?:(?:but|and|so|actually|just|only|i|we|ill|well|lets|let us|want|need|give|send|get|take|do|make|it|that|me|us|go with|skip|no|not|drop|minus|without|except|all|hold|remove|cancel|scratch|please|pls)[ ,]+)*)(?:the )?(first|1st|second|2nd|third|3rd|last|latter|former)(?: (?:one|ones|1|item|drink|only))*(?: (?:please|pls|thanks|only|for now|today|this time))*[.! ]*$/i;
/** The drink they picked by its place in their own list, "" when we can't say which that is, and undefined when they didn't. */
function oneOfThose(text: string): string | undefined {
  const m = text.trim().toLowerCase().replace(/['’]/g, "").match(NTH);
  if (!m || (!m[2] && !m[3]) || (m[2] === "-" && !m[3])) return undefined;
  const named = (part: string) => spelling(part).some(isName) || (spelling(part).some((t) => STANDS.test(said(t))));
  const items = splitOrder(mended(m[1]!).replace(/ (?:or|n|vs) /g, " and "), { names: WHOLE }).filter(named);
  if (items.length === 0) return undefined;
  const place = /^(?:first|1st|former)$/.test(m[4]!) ? 0 : /^(?:second|2nd)$/.test(m[4]!) ? 1 : /^(?:third|3rd)$/.test(m[4]!) ? 2 : items.length - 1;
  const one = items[place];
  if (one === undefined || items.length < 2 || saysNo(m[1]!, KIT_NAMES) || (/^(?:latter|former)$/.test(m[4]!) && items.length > 2)) return "";
  const rest = items.filter((_, i) => i !== place);
  if (/\b(?:skip|no|not|drop|minus|without|except|hold|remove|cancel|scratch)\b/.test(m[3]!)) return `${rest.join("; ")}; no ${one.replace(/^\d+ (?:cases? |cs |box(?:es)? )?(?:of )?/, "")}`;
  // "Pepsi cans or Pepsi bottles, the second one": naming the other as left out would take both.
  const words = new Set(spelling(one).filter((t) => t.t === "word").map(said));
  const apart = rest.every((other) => !spelling(other).some((t) => t.t === "word" && !FILLER.has(t.w) && words.has(said(t))));
  return apart ? `no ${rest.map((other) => other.replace(/^\d+ (?:cases? |cs |box(?:es)? )?(?:of )?/, "")).join(" or ")}; just ${one}` : `just ${one}`;
}

/** A "no" of any kind, read straight off what they typed and nothing else. */
const A_NO = /(?<!\b(?:you|u|ya|yall|guys|got|have|has|had|why|if|or|there|theres|is|are|do|does|can|cant|could) )\b(?:no(?:,? (?:thanks|thank you|need) (?:on|to|for|of))?|not(?: (?:on|in|for|of|a fan of|into|ordering|getting|buying|taking))?|without|except(?: for)?|minus|scratch|skip|ditch|nix|omit|drop|cancel|remove|hold(?: (?:off|back) on)?|lose|leave out|(?:dont|do not) (?:want|need|send|bring|like|include|add))(?: (?:the|any|more|my|our|of|on|a|an|that|this|those|these))* (?=\S)/g;
/** They ran out of it, or it's going somewhere: "no Pepsi left", "drop the Pepsi off". */
const NOT_A_NO = /^ (?:left\b(?! over)|remaining|on (?:the|our|my) (?:shelf|shelves|rack|floor)|in (?:the|our|my|stock)|on hand|here|off\b(?! (?:my|the|our) (?:order|list))|at|by|to|over|for (?:me|us|pick|him|her|them|when|if)|until|till|til|aside|before|after|yet|\?|or|and|than|only|unless|but|with|except|besides|other|just)|^\?/;
/** What they turned down by name, and the rest of what they typed on either side of it. */
function turnedDown(text: string): { thing: string[]; before: string; after: string }[] {
  const line = mended(text).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").replace(/\b(dr|mt|mtn|mnt)\. ?/g, "$1 ");
  return [...line.matchAll(A_NO)].flatMap((m) => {
    // "No Gatorade except Zero" asks for the Zero.
    if (/^(?:except|minus|without)/.test(m[0]) && /\b(?:no|not|none|nothing|dont|skip|hold|without|drop|cancel|scratch|remove)\b[^;.!?\n]*$/.test(line.slice(0, m.index))) return [];
    const rest = line.slice(m.index + m[0].length);
    const words = rest.split(/[,;.!?\n:()]| - /)[0]!.split(" ").slice(0, 5);
    for (let n = words.length; n > 0; n -= 1) {
      const run = words.slice(0, n).join(" ");
      const all = spelling(run);
      const own = all.map(said).filter((w) => !ANY_DRINK.test(w));
      if (all.some((t) => t.t !== "word" || t.open) || !(CALLED.includes(own.join(" ")) || KINDS_OUT.has(own.join(" ")))) continue;
      const next = rest.slice(run.length);
      if (own.at(-1) === "ice" && /^ (?:tea|cream|coffee|machine|cold)\b/.test(next)) return [];
      // "No more Mug, send 5 boxes": they ran out.
      if (NOT_A_NO.test(next) || (/^[ ,;.!]+(?:.*\W)?(?:send|need|bring|get|give|order|deliver|refill)\b/s.test(next) && !spelling(next).some(isName) && !/\b(?:only|just)\b/.test(next))) return [];
      // "No Pepsi cans", "no Pepsi Zero".
      const how = next.match(/^(?: (?:zero|diet|cans?|bottles?|syrups?|bibs?|\d+ ?oz))+/)?.[0] ?? "";
      return [{ thing: [...own, ...spelling(how).map(said)], before: line.slice(0, m.index), after: next }];
    }
    return [];
  });
}
const KINDS_OUT = new Set("diet|zero|orange|strawberry|raspberry|cool blue|fruit punch|cherry|watermelon|strawberry watermelon|root beer|lemonade|water|ice|tea|co2|sugar free|pepsico".split("|"));

/** "No cans", when cans come up nowhere else. */
function formsOut(text: string): Set<string> {
  const line = text.toLowerCase().replace(/['\u2019]/g, "");
  const out = new Set<string>();
  for (const m of line.matchAll(/(?<!\(|\b(?:you|u|got|have|has|had|why|if|there|theres|is|are) )\b(?:no|without|dont want|do not want)(?: any)? (can|bottle|syrup|bib)s?\b(?=(.*))/gs)) {
    const word = m[1]!;
    const rest = line.slice(0, m.index) + line.slice(m.index + m[0].length);
    const again = word === "can" ? /\bcans\b|\b12 ?-?oz/ : word === "bottle" ? /\bbottles?\b|\b20 ?-?oz/ : /\b(?:syrups?|bibs?|bag|fountain|gal\w*)\b/;
    if (NOT_A_NO.test(m[2]!) || /^[,;. ]*(?:(?:we|i|please|pls|so) )*(?:need|send|bring|get)\b/.test(m[2]!) || again.test(rest)) continue;
    out.add(word === "bib" ? "syrup" : word);
  }
  return out;
}

/**
 * The last thing before a row is drawn: whatever they turned down by name, anywhere in what they typed, has no row, no "close"
 * row and no count, however the sentence was read. "No Dr Pepper" still leaves the Diet Dr Pepper they asked for by name.
 */
function lastLook(found: Found, typed: string, text: string): Found {
  const rows = [...found.hits, ...found.beside];
  if (rows.length === 0) return found;
  const down = turnedDown(text);
  const has = (part: string, words: string[]) => ((all) => words.every((w) => all.some((t) => same(t, w))))(spelling(part));
  const gone = new Set(rows.map((h) => h.item).filter((p) => down.some(({ thing, before, after }) => {
    const e = entryOf(p);
    if (!ruledOut(e, [thing])) return false;
    const more = [...e.name.filter((w) => !PACK.has(w)), ...e.changes].filter((w) => !thing.includes(w));
    return !(more.length > 0 && byName(thing) && has(ownRow(thing) ? `${before} , ${after}` : after, more));
  })));
  const forms = formsOut(text);
  const keep = (hits: Hit[]) => hits.filter((h) => !gone.has(h.item) && !(h.item.pack && forms.has(h.item.pack.form)));
  const left = { ...found, hits: keep(found.hits), beside: keep(found.beside) };
  // "Cans only": what comes some way we don't know isn't close to that.
  if (found.outs?.some((thing) => thing.every((w) => PACK.has(w)))) left.beside = left.beside.filter((h) => h.item.pack);
  if (left.hits.length + left.beside.length === 0) return { searched: true, exact: false, hits: [], beside: [], several: false, unsure: true, why: "no", lost: [], ask: inTheirWords(typed.trim(), FITS) };
  return tidyLost(accounted(brandsOf(left, text), text, [...down.map(({ thing }) => thing), ...(found.outs ?? [])]));
}

/** "Pepsi products" and "no Pepsi products": what may or may not be PepsiCo's has no row either way, and the page says to ask. */
function brandsOf(found: Found, text: string): Found {
  if (!read(text).some((t) => t.w === "pepsico")) return found;
  const wanted = !found.outs?.some((thing) => thing.includes("pepsico"));
  const typed = spelling(text);
  const unclear = ({ item }: Hit) => {
    const e = entryOf(item);
    return MAYBE_PEPSICO.some(([id]) => id.test(item.id)) && ![e.name, ...e.names, ...e.kinds.filter((run) => !DRINK.includes(run) && !run.some((w) => /^(?:soda|soft|drink|pop|carbonated|fountain|syrup|bib|local|seal)$/.test(w)))].some((run) => places(typed, run).length > 0);
  };
  const dropped = [...found.hits, ...found.beside].filter(unclear);
  const asks = MAYBE_PEPSICO.filter(([id]) => (wanted && found.hits.length > 6) || dropped.some((h) => id.test(h.item.id))).map(([, name]) => name);
  const untold = asks.length > 1 ? `${asks.slice(0, -1).join(", ")} and ${asks.at(-1)}` : asks[0];
  return { ...found, hits: found.hits.filter((h) => !unclear(h)), beside: found.beside.filter((h) => !unclear(h)), untold };
}

/** Said when they change their mind or narrow it down, so not everything they named is still asked for. */
const NARROWED = /\b(?:actually|instead|make (?:that|it)|(?:i|we) mean|meant|chang\w*|swap\w*|switch\w*|wait|sorry|oops|correction|rather|never ?mind|nvm|second thoughts?|just|only|strictly|replac\w*|trade|if not|otherwise|or else)\b/i;

/** Every drink they named is on the page, left out by name, or under "Also in your question". None goes without a word. */
function accounted(found: Found, text: string, down: string[][]): Found {
  if (!found.searched || found.unsure || found.rest || found.card || found.hits.length === 0 || (found.doubt && NARROWED.test(text))) return found;
  // After "just" or "only" comes what they do want, and all of that is still asked for.
  const wanted = NARROWED.test(text) ? text.replace(/^[\s\S]*\b(?:just|only|strictly)\b/i, "") : text;
  if (NARROWED.test(wanted) || (wanted === text && NARROWED.test(text))) return found;
  const shown = new Set([...found.hits, ...found.beside].map((h) => h.item));
  const missing: string[] = [];
  const typed = spelling(text);
  // "Soda" is a kind and not a name, so it's only missing when nothing here is one.
  if (typed.some((t) => /^(?:soda|pop)$/.test(said(t))) && down.length === 0 && !/\bno (?:more |any )?(?:sodas?|pop)\b/i.test(text) && !/\b(?:sodas?|pop) (?:fountains?|machines?|guns?|lines?|dispensers?|shop|bar)\b/i.test(text) && !found.lost.some((part) => /\b(?:sodas?|pop)\b/i.test(part)) && ![...shown].some((p) => entryOf(p).kinds.some((run) => run.join(" ") === "soda"))) missing.push("soda");
  for (const { text: words } of partsOf(mended(wanted)).parts) {
    // "Good morning Pepsi Guam" is who they're writing to, and "ice beverage dispenser" is a machine.
    const part = { text: words.replace(/\bpepsi (?:guam|bottling|team|guys|people|folks)\b/gi, "") };
    const calls = CALLS(part.text).filter((name) => !PACK.has(name) && !/^(?:diet|zero|soda|blue)$/.test(name));
    if (calls.length === 0 || [...shown].some((p) => p.name.includes(",") && phrase(p.name).every((w) => typed.some((t) => same(t, w)))) || /\b(?:valves?|dispenser|machine|gun|tower)\b/i.test(part.text) || [...part.text.toLowerCase().matchAll(A_NO)].length > 0 || saysNo(part.text, KIT_NAMES)) continue;
    const { hits } = search({ text: part.text, change: false, who: false }, part.text, () => {});
    if (hits.length === 0 || hits.some((h) => shown.has(h.item)) || (found.lost.length > 0 && found.lost.some((l) => part.text.includes(l) || l.includes(part.text)))) continue;
    if (hits.every((h) => down.some((thing) => ruledOut(entryOf(h.item), [thing])))) continue;
    // The name as the list has it, since a piece of their sentence may read like the opposite.
    for (const name of calls) {
      if ([...shown].some((p) => entryOf(p).names.some((run) => run.join(" ") === name))) continue;
      const print = printedAs(name.split(" ")).replace(/ drinks$/, "");
      if (!missing.includes(print) && !hits.some((h) => shown.has(h.item)) && !found.without?.includes(print)) missing.push(print);
    }
  }
  return missing.length > 0 ? { ...found, exact: false, lost: [...found.lost, ...missing] } : found;
}

/** "Please send:" asks for nothing by itself, and a piece they typed is printed without the marks round it. */
const tidyLost = (found: Found): Found => {
  if (found.lost.length === 0) return found;
  // "Saturday need 10 cs" was cut off the front of the water, and "nothing fancy" isn't a thing.
  const cut = /\b(?:need|want|get|send|pick up|bring|order|have|like|take)\b.* \d+ ?(?:cs|cases?|bx|box|boxes|bags?|packs?)$|^nothing (?:fancy|special|crazy|big|major|else)$|^(?:please )?(?:change|update|switch|edit) (?:my|our|the) (?:last )?order$/i;
  const lost = found.lost.filter((part) => !cut.test(part.trim())).map((part) => part.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N})]+$/gu, "")).filter((part) => part && !/^\d+ ?(?:cs|cases?|bx|box|boxes|each|bags?)$/i.test(part) && !(found.without ?? "").toLowerCase().includes(part.toLowerCase()) && !read(part).every((t) => t.t === "sep" || (t.t === "word" && (ASKED.test(t.w) || CHAT.has(t.w) || FILLER.has(t.w)))));
  return { ...found, lost: [...new Set(lost)] };
};

/** "I want to order", "how do I place an order": they haven't said what yet. */
const STARTS = /^(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening))[ ,.!]*)?(?:(?:(?:can|could|may) (?:i|we) (?:please )?|(?:i|we)(?:['’]?d| would)? ?(?:['’]?re |['’]?m |are |am )?(?:like|want|need|wanna|ready|looking|trying|here)(?: to)? ?|how (?:do|can) (?:i|we) |id like to |wanna )?(?:(?:place|make|start|put in|submit|do) )?(?:an? |my |our |new |another |some |the |first |drinks? )*order(?:ing)?(?: (?:some )?(?:drinks?|stuff|something|online|here|from (?:you|u|yall)))?)(?: (?:please|pls|now|today|again|thanks))*[ .!?]*$/i;

/** "We own a restaurant in Tumon", "hotel bar": who is asking, and nothing yet about what. */
const PLACE = "(?:restaurants?|food trucks?|cafes?|caf\u00e9|coffee shops?|diners?|bars?|pubs?|hotels?|motels?|resorts?|stores?|mini ?marts?|marts?|markets?|shops?|gas stations?|schools?|cafeterias?|canteens?|snack bars?|bakery|bakeries|deli|delis|catering(?: (?:company|business))?|caterers?|clubs?|gyms?|churches|church|offices?|clinics?|hospitals?|theaters?|cinemas?|bowling alleys?|kitchens?|minibars?|mini bars?|concessions?(?: stands?)?|ghost kitchens?|pizzerias?|pizza (?:shops?|places?)|bbq (?:stands?|places?)|business)";
const BUSINESS_OF = new RegExp(
  `^(?:(?:hi|hello|hey|hafa adai)[ ,.!]*)?(?:what (?:can|do|would) (?:you|u) (?:do|have|suggest|recommend|sell|got)(?: for)? |(?:i|we)(?:['\u2019]?re|['\u2019]?m| are| am|['\u2019]?ve| have)? ?(?:just |now |also )?(?:own|run|have|manage|operate|opened|open|opening|starting|started|start|work at|work for|buy for|order for|got|in charge of)? ?|(?:just )?(?:opening|starting|running|own|run|for) )?(?:up )?(?:an? |my |our |the |this )?(?:(?:new|small|little|big|local|family|hotel|school|sports|beach|busy|pizza|sushi|chamorro|filipino|korean|japanese|chinese|thai|mexican|burger|bbq|ramen) )*${PLACE}(?: (?:in|on|at|near|by) (?:(?!(?:and|or|but|want|wants|need|needs|looking|with|for|no|not)\\b)[a-z\u00e5\u00f1']+ ?){1,4})?[.!?]*$`,
  "i",
);
const SUPPLIES = /^(?:(?:hi|hello|hey|hafa adai)[ ,.!]*)?(?:(?:i|we)(?:['’]?re|['’]?m| are| am)? )?(?:(?:need|want|get|looking for|look for|shopping for) )?(?:some |a few |new )?(?:supplies|supply|stuff|things|products?|items|inventory|stock|vendors?|suppliers?) (?:for|to (?:stock|open|run|sell)) (?!no\b|not\b)[a-z' ’]+[.!?]*$/i;

/** Names a drink goes by, or a sort of drink said the way a name is. */
const CALLS = (text: string) => {
  let left = ` ${spelling(text).filter((t) => t.t === "word").map(said).join(" ")} `;
  const found: string[] = [];
  for (const name of ["sugar free cola", ...CALLED, "root beer", "lemon lime", "fruit punch", "cool blue", "diet", "zero", "ice", "water", "tea", "lemonade", "punch", "soda", "orange", "strawberry", "raspberry", "cherry", "blue", "syrup", "can", "bottle"]) {
    if (!left.includes(` ${name} `)) continue;
    found.push(name);
    left = left.replaceAll(` ${name} `, " , ");
  }
  return found;
};
const JUST = /^(?:(?:and|so|but|we|i|now|ok|okay|please|pls|actually|then|this time) )*(?:just|only)(?: (?:need|want|send|get|give|bring|order|do|take|me|us|the|some))* (\S.*?)(?: (?:please|pls|plz|thanks|thank you|now|then|only|this time|for now|today))*$/;
/**
 * "Too much Pepsi left over, just need Dew" ends on what they want and nothing else. What was turned down before it has to
 * have a name, and one that isn't in what they want.
 */
function justThese(text: string): string | undefined {
  const parts = reword.keepsBrand(mended(text)).toLowerCase().replace(/['’]/g, "").replace(/\b(dr|mt|mtn|mnt)\. ?/g, "$1 ").split(/ *(?:[,;!?\n]+|\.(?!\d)| - |\b(?:but|so|and)\b(?= (?:(?:we |i )?(?:just|only))\b)) */).map((part) => part.trim()).filter((part) => /[a-z\d]/.test(part));
  while (parts.length > 1 && /^(?:please|pls|plz|thanks|thank (?:you|u)|thx|ty)$/.test(parts.at(-1)!)) parts.pop();
  const end = parts.pop()?.match(JUST)?.[1];
  if (!end || parts.length === 0) return undefined;
  const asked = spelling(end);
  const drink = (t: Token) => PACK.has(t.w) || (ours(t) && !AROUND.has(t.w));
  if (!asked.every((t) => t.t !== "word" || SMALL.test(t.w) || drink(t))) return undefined;
  const wanted = CALLS(end);
  if (wanted.length === 0 || wanted.every((name) => PACK.has(name))) return undefined;
  const refused = new Set<string>();
  const listed = new Set<string>();
  let foreign = false;
  for (const part of parts) {
    const names = CALLS(part);
    const plainly = !/\b(?:no|not|dont|without|too much|enough)\b/.test(part) && ((f: Found) => f.hits.length > 0 && !f.doubt && !f.unsure && !f.without)(readOf(part));
    if (plainly) {
      // "No Crush, Gatorade, just Cool Blue": the "no" may be about the Gatorade too.
      if (refused.size > 0) for (const name of names) listed.add(name);
      continue;
    }
    if (names.length === 0) {
      // "No Rockstar, just Pepsi": that one was never ours to leave out.
      if (/^(?:no|not|without|skip|dont (?:want|need)) /.test(part) && anywhere(spelling(part), others).size > 0) {
        foreign = true;
        continue;
      }
      if (unreadNo(read(part)) || doubtful(read(part), part)) return undefined;
      continue;
    }
    if (names.some((name) => PACK.has(name) || wanted.some((one) => ` ${one} `.includes(` ${name} `) || ` ${name} `.includes(` ${one} `)))) return undefined;
    for (const name of names) refused.add(name);
  }
  // "No Gatorade, just Cool Blue": that one is a Gatorade, so we can't tell.
  const settled = readOf(end).hits.map((h) => ` ${h.item.name.toLowerCase()} `);
  if ([...refused, ...listed].some((name) => settled.some((row) => row.includes(` ${name} `)))) return undefined;
  // No record says what color a drink is, so "no blue Gatorade, just Pepsi" is just the Pepsi, and nothing is said to be left out.
  if ([...refused].some((name) => name === "blue" || COLORS.has(name))) return `just ${end}`;
  return refused.size > 0 ? `no ${[...refused].join(" or ")}; just ${end}` : foreign ? `just ${end}` : undefined;
}

function readOf(text: string, as?: string, first = as === undefined): Found {
  let unread = false;
  let doubt = false;
  let color = false;
  const said = reword(mended(as ?? text));
  if (said.asks) {
    const ask = inTheirWords(text.trim(), PRICE);
    const asking: Found = { searched: true, exact: false, hits: [], beside: [], several: false, unsure: false, lost: [], ask };
    // "No blue Gatorade, Pepsi": there's no use asking which they meant when we'd have to hold either one back.
    // "Crush, no orange, strawberry": with both out there'd be no Crush left, so that one is still worth asking.
    const blind = first && !(said.asks.flavor && lookUp(text, said.asks.readings[0]!.text).hits.length > 0) ? said.asks.readings.map((reading) => lookUp(text, reading.text)).find((f) => f.hits.length === 0) : undefined;
    return blind ? { ...asking, unsure: true, why: blind.why ?? "no" } : { ...asking, ...said.asks };
  }
  const found = search(said, text, (all, clear) => {
    unread = !clear || unreadNo(all);
    color = outs(all).some((thing) => unsaid(thing) && !thing.includes("bull"));
    doubt = !unread && (otherScript(text) || doubtful(all, said.text));
  });
  const why = color ? "color" : said.change || CHANGE.test(text) ? "change" : "no";
  if (found.hits.length + found.beside.length === 0 ? unread && !found.card : unread) return { ...found, searched: true, exact: false, hits: [], beside: [], several: false, unsure: true, why, browse: undefined, showing: undefined, unseen: undefined, near: undefined, lost: [], without: undefined, rest: undefined, card: undefined, ask: inTheirWords(text.trim(), FITS) };
  if (!doubt || found.unsure || found.hits.length + found.beside.length === 0) return found;
  const ask = inTheirWords(text.trim(), PRICE);
  const plainly = inPlainParts(said.text, text, found);
  return plainly.hits.length + plainly.beside.length > 0 ? { ...plainly, doubt, ask } : { ...found, searched: true, exact: false, hits: [], beside: [], several: false, unsure: true, why, lost: [], without: undefined, showing: undefined, unseen: undefined, near: undefined, rest: undefined, card: undefined, ask };
}

/**
 * "Hanom gave us trouble", "our manager nixed Gatorade": words we don't know around a drink may be turning it down.
 * Who or what it's for says nothing of the kind ("Dew for the shindig"), and neither does a slip in a name.
 */
function tellsOf(part: string): boolean {
  const said = part.replace(/^(.*?\S) (?:for|at|in|on|to|from|by) .*$/, (whole, first: string) => (first.match(/[a-z]+/g) ?? []).some(named) ? first : whole);
  const slip = (w: string) => meant(w) !== undefined || (w.length === 4 && [...OURS].some((word) => word.length === 5 && word[0] === w[0] && slips(w, word) < 2));
  return unsureWords(part, isOurs, [part]).some((w) => new RegExp(`\\b${w}\\b`).test(said) && !slip(w));
}

/**
 * What a held search may still show: the parts of it that read plainly by themselves, less anything another part
 * names. "Mug, Pepsi can wait a bit" has only the Mug to show.
 */
function inPlainParts(text: string, typed: string, whole: Found): Found {
  const parts = splitOrder(text, { names: WHOLE });
  const names = (part: string) => (part.match(/[a-z]+/g) ?? []).some(named);
  // "To the pier" says where, so a word we don't know there is no reason to hold the ice back.
  const known = new Set(parts.map(spelled).filter((part) => !tellsOf(part)).flatMap((part) => unsureWords(part, isOurs, [part])));
  const kept = partsToShow(parts.map(spelled), names, (w) => isOurs(w) || known.has(w), spelled(text));
  // "No Pepsi just Mug" comes back as its second half alone, and its first half is still a no.
  const half = (part: string) => kept.find((piece) => piece.length < spelled(part).length && spelled(part).endsWith(piece));
  const shown = parts.flatMap((part) => (tellsOf(spelled(part)) ? [] : kept.includes(spelled(part)) ? [part] : (half(part) ?? [])));
  // "Sub A&W for the Mug" is said both ways round, so either one may be what they're done with.
  if (shown.length === 0 || /\b(?:sub|subs|swap|switch|trade|replace|exchange|substitut\w*)\b/.test(text.toLowerCase())) return { ...whole, hits: [], beside: [] };
  const rows = (these: string[]) => search({ text: these.join(", "), change: false, who: false }, typed, () => {});
  const held = parts.map((part) => (shown.includes(part) ? "" : spelled(part).slice(0, -(half(part)?.length ?? 0) || undefined))).filter(names);
  const maybe = new Set(held.flatMap((part) => rows([part])).flatMap((f) => [...f.hits, ...f.beside]).map((h) => h.item));
  const found = shown.length === parts.length ? whole : rows(shown);
  const keep = (hits: Hit[]) => hits.filter((h) => !maybe.has(h.item));
  return { ...found, exact: false, hits: keep(found.hits), beside: keep(found.beside), several: whole.several, lost: whole.lost, rest: undefined };
}

/** A few words of theirs, with slips read as the drink they meant. */
const spelling = (text: string) => {
  const all = read(text);
  for (const t of all) if (t.t === "word" && !known(t.w)) t.fix = meant(t.w);
  return all;
};
const SMALL = /^(?:the|a|an|my|our|your|any|some|all|of|in|from|order|delivery|one|stuff|product|flavor|drink|case|box|bag|each|guy|new|old|regular|rest)$/;
const isName = (t: Token) => t.t === "word" && ours(t) && t.w !== "for" && !PACK.has(t.w) && !COLORS.has(t.w) && !SMALL.test(t.w);
/** On a row or in a name, and still no drink said by itself: "on request", "made in Guam", "March 2026". */
const NO_DRINK = /^(?:on|made|guam|packaged|seal|listing|march|jan|january|launched|purified|original|sport|time|country|base|max|minute|simply|free|due|gold|leaf|peak|smart|pure|box|p|d|\d+)$/;
const aDrink = (t: Token) => isName(t) && !NO_DRINK.test(t.w);
/** Every name on the list, and the diet ones, longest first. */
const CALLED = [...new Set(ENTRIES.flatMap((e) => e.names).map((run) => run.join(" ")))].sort((a, b) => b.length - a.length);
/** A flavor by itself: "orange", "cool blue". */
const FLAVORS = new Set(["orange", "strawberry", "raspberry", "lemon", "lemon lime", "fruit punch", "cool blue", "blue", "cherry", "watermelon", "strawberry watermelon", "fierce blue cherry", "frost glacier freeze", "frost glacier cherry", "glacier freeze", "glacier cherry"]);
/** Two words and more, long enough that one wrong letter still leaves only this name: "sugar free cola", "wild cherry". */
const LONG_NAMES = [...CALLED, "root beer", "sugar free cola", "lemon lime", "fruit punch", "cool blue", "fierce blue cherry", "wild cherry", "chamorro tea", "gatorade zero", "code red", "diet dr pepper", "diet pepsi", "pepsi cola", "brisk raspberry"].map((name) => name.split(" ")).filter((name, i, all) => name.length > 1 && name.join(" ").length > 7 && all.findIndex((other) => other.join(" ") === name.join(" ")) === i).sort((a, b) => b.length - a.length);
/** "Diet pespi", "cool bleu", "sugr free cola": one letter off a whole name is that name. The rest of the sentence stays as it is. */
function mended(text: string): string {
  const words = text.split(/([^\p{L}\p{N}&]+)/u);
  const low = words.map((w) => w.toLowerCase());
  for (const name of LONG_NAMES) {
    for (let i = 0; i + name.length * 2 - 2 < words.length; i += 2) {
      const at = name.map((_, n) => i + n * 2);
      if (at.slice(1).some((n) => words[n - 1] !== " " && words[n - 1] !== "-")) continue;
      const off = at.filter((n, k) => low[n] !== name[k]);
      if (off.length !== 1) continue;
      const word = name[at.indexOf(off[0]!)]!;
      const typed = low[off[0]!]!;
      if (typed.length < 2 || FILLER.has(typed) || slips(typed, word) !== 1 || everyday(typed) || NOT_A_SLIP.has(typed) || KNOWN_NAMES.has(at.map((n) => low[n]).join(" "))) continue;
      words[off[0]!] = low[off[0]!] = word;
    }
  }
  return words.join("");
}
const KNOWN_NAMES = new Set(ENTRIES.flatMap((e) => [...e.names, ...e.kinds, ...e.near, ...e.must, ...e.loose].map((run) => run.join(" "))));
const reword = rewords({
  apart: (text) => {
    const words = read(text);
    if (words.some((t) => t.t !== "word" && t.t !== "size")) return undefined;
    let left = words.map((t) => t.fix ?? t.w).join(" ");
    const cut: string[] = [];
    while (left) {
      const less = left.match(/^(?:diet|zero) /)?.[0] ?? "";
      const name = CALLED.find((n) => `${left.slice(less.length)} `.startsWith(`${n} `));
      if (name === undefined) return undefined;
      const end = `${left.slice(less.length + name.length)} `.match(/^(?: (?:zero|can|bottle|bib|syrup|\d+oz|\d+gal)(?= ))*/)![0];
      cut.push(`${less}${name}${end}`);
      left = left.slice(less.length + name.length + end.length).trim();
    }
    return cut.length > 1 ? cut : undefined;
  },
  spell: (text) => printedAs(core(spelling(text).filter((t) => t.t !== "sep" && t.t !== "qty").map((t) => t.fix ?? t.w))),
  drinks: (text) => {
    const all = spelling(text);
    const drink = (t: Token) => PACK.has(t.w) || (ours(t) && !AROUND.has(t.w));
    return all.every((t) => t.t !== "word" || SMALL.test(t.w) || drink(t)) && all.some((t) => drink(t) && !SMALL.test(t.w));
  },
  names: (text) => spelling(text).some(isName),
  kind: (text) => {
    const all = spelling(text).filter((t) => (t.t === "word" ? !FILLER.has(t.w) && !SMALL.test(t.w) && (!AROUND.has(t.w) || PACK.has(t.w)) : t.t === "size" || t.t === "count"));
    if (all.length === 0) return undefined;
    const form = (t: Token) => t.t !== "word" || PACK.has(said(t)) || LESS.has(said(t)) || REGULAR.test(said(t)) || /^(?:sugar|free|soda|soft|pop|carbonated|plastic)$/.test(said(t));
    const sort = (t: Token) => form(t) || /^(?:tea|iced|water|ice|cola|root|beer|sport|juice|lemonade|punch|co2)$/.test(said(t));
    if (all.every(form)) return "form";
    if (all.every(sort)) return "sort";
    if (!all.some(isName)) return undefined;
    return FLAVORS.has(all.map(said).join(" ")) ? "flavor" : "drink";
  },
  comes: (drink, pack) => {
    const how = read(pack).filter((t) => t.t !== "sep");
    const all = [...spelling(drink).filter((t) => t.t !== "sep" && t.t !== "qty" && t.t !== "number" && !FILLER.has(t.w)), ...how];
    return answer(all, []).matches.some((m) => m.level === 3 && m.loose.size === 0 && !m.apart && how.every((_, i) => m.covered.has(all.length - 1 - i)));
  },
  theirs: (text) => {
    const all = spelling(text).filter((t) => t.t === "word" && !FILLER.has(t.w) && !SMALL.test(t.w) && !PACK.has(t.w));
    return all.length > 0 && anywhere(all, others).size === all.length;
  },
  goods: (text) => read(text).some((t) => FOODS.has(t.w) || THINGS.has(t.w)),
  joins: (first, second) => {
    const all = spelling(`${first} ${second}`).filter((t) => t.t !== "sep" && !FILLER.has(t.w) && !/^(?:of|in)$/.test(t.w));
    return !twoNames(all) && answer(all, []).matches.some((m) => m.level >= 2 && m.covered.size === all.length);
  },
});
/** Said when an order already placed is changing. */
const CHANGE = /\b(?:cancel|swap|switch|replac|chang|exchang|substitut|remov|instead|take .{1,40} off|stop (?:sending|bringing|delivering)|drop .{1,40} (?:from|and)|less .{1,40} more|add .{1,40} (?:to|instead))/i;

/** Words that say hello or ask, never the name of something to buy. */
const CHAT = new Set("omw otw now today available stock cost price how much what when which again too also still will be good morning afternoon evening pm am po yo sup sir maam bro lol thx ty hiya heyy hi hello mix swing by true right correct waiting first time order ordering that this is it get deal r u could would may i we you own a pickup possible hey boss yes sorry quick one hoping hope help you whats up hows it going im new".split(" "));
/** "Hi, can you send" is manners, and the eggs after it are still asked for. Where that ends, or 0 when they ask for nothing. */
const ASKED = /^(?:send|bring|give|grab|get|order|buy|add|deliver|need|want|like)$/;
function manners(words: string[]): number {
  let at = 0;
  while (at < words.length - 1 && !/^\d/.test(words[at]!) && (ASKED.test(words[at]!) || CHAT.has(words[at]!) || FILLER.has(words[at]!) || /^(?:can|please|kindly|guys|yall)$/.test(words[at]!))) at += 1;
  return words.slice(0, at).some((w) => ASKED.test(w)) ? at : 0;
}
/** A thing to buy that isn't on the list, such as "eggs" or "3 bags of rice". A name, a day or how the night went isn't one. */
const DAY = /^(?:today|tonight|tomorrow|tmrw|tmr|(?:mon|tues?|wed|wednes|thurs?|fri|satur|sat|sun)(?:day)?|week|weekend|month|morning|noon|afternoon|evening|night|am|pm)$/;
function goods({ all }: Part): boolean {
  if (tells(all)) return false;
  const left = all.filter((t) => t.t !== "sep" && !(t.t === "word" && (CHAT.has(t.w) || FILLER.has(t.w))));
  if (left.some((t) => t.t === "qty") || (left[0]?.t !== "word" && left.length > 1)) return true;
  const own = /^(?:our|my|we|i|he|she|they|it|its|his|her|their|the)$/.test(all[0]?.w ?? "") && all.some((t) => /^(?:take|takes|is|are|was|use|uses|start|starts|run|runs|work|works|hold|holds|love|loves|turn|turns)$/.test(t.w));
  if (own) return false;
  const things = left.filter((t) => t.t === "word" && t.w !== "pick" && !AROUND.has(t.w) && !TALK.has(t.w));
  if (things.some((t) => FOODS.has(t.w) || THINGS.has(t.w)) || anywhere(things, others).size + anywhere(things, notThese).size > 0) return true;
  return !left.some((t) => DAY.test(t.w) || t.t === "number") && (things.length > 0 && left.length < 4 && !things.some((t) => /(?:ed|ing|ly)$/.test(t.w)));
}
/** "We're getting ready to open a second store" tells us something. "5 bags of rice" asks for it. */
const tells = (part: Token[]) => {
  const words = part.filter((t) => t.t === "word").map((t) => t.w);
  return words.length - (anywhere(part, service).size > 0 ? 0 : manners(words)) > 3 && !part.some((t) => t.t !== "word" || PACK.has(t.w) || t.w === "case" || t.w === "need" || t.w === "want");
};

/** "Where is Pepsi Guam" is about us. "Where is the Pepsi" may not be. */
const WHERE = /\bwhere(?:['’]?s| is| are|s)? (?:the )?(?:pepsi(?:[ -]?cola)?(?: bottling)?(?: (?:company|co\.?))?(?: (?:of |in |on )?guam| (?:office|plant|warehouse|building|place|headquarters|hq))+|(?:pepsi(?:[ -]?cola)? )?(?:bottling|pepsi) (?:company|co|plant)|pepsi(?:[ -]?cola)?(?= (?:located|at)\b))/i;

/** "Where is my order" is about a delivery, not our address. */
const MY_ORDER = /\b(?:where(?:['’]?s| is| are|s)?|when(?:['’]?s| is| are| will| does)?|status (?:of|on)|track(?:ing)?|what happened (?:to|with)|update on|any (?:news|update) on) (?:the status of )?(?:my|our|the|this) (?:last |next )?(?:orders?|delivery|deliveries|shipment|drinks|sodas?|driver|truck)\b/i;

function search({ text, change, who }: Reworded, asTyped: string, marked: (all: Token[], clear: boolean) => void): Found {
  const typed = asTyped.trim();
  const spoken = text.trim();
  const nothing: Found = { searched: false, exact: false, hits: [], beside: [], several: false, unsure: false, lost: [] };
  if (!typed) return nothing;
  const unsure: Found = { ...nothing, searched: true, unsure: true, ask: inTheirWords(typed, FITS) };
  const named = sugarNamed(spoken);
  if (named) return { ...unsure, beside: named.map((item) => ({ item, ask: requestFor(item, typed, true) })) };
  // An allergy, a diet or a food to leave out: nothing on the list speaks to it, so no row is offered.
  if (dietRequest(spoken, { names: NAMES, isFood: (w) => LEFT_OUT.has(w) })) return unsure;

  const { parts, all } = partsOf(spoken);
  const last = all.at(-1);
  if (last?.t === "word" && /[\p{L}\d]$/u.test(typed) && (last.w.length === 1 || !known(last.w)) && last.w !== "pack" && [...KNOWN].some((w) => w.startsWith(last.w))) last.open = true;
  for (const t of all) if (t.t === "word" && !known(t.w)) t.fix = meant(t.w);
  // Only one order says "caffeine free", and only of a cola. What no record says, we don't either.
  if (places(all.filter((t) => t.t !== "sep"), ["caffeine", "free"]).length > 0) {
    // "No caffeine" is a wish about every drink here, and "caffeine-free cola" is the name of one.
    if ((!/\bcolas?\b/i.test(typed) && /\b(?:no|n0|zero|0|without|w\/ ?o(?:ut)?|minus|not) (?:any )?caff?(?:ein|ien)/i.test(typed)) || NO_CAFFEINE_OR.test(spoken) || all.some((t, i) => saysOut(all, i, new Set()) > 0 || (t.t === "word" && !CAFFEINE_FREE.has(said(t)) && !/^(?:want|wanted|ask|asking|wonder|wondering|if)$/.test(t.w) && !FILLER.has(t.w) && !AROUND.has(t.w) && !PACK.has(t.w)))) return unsure;
    marked(all, true);
    const item = product("caffeine-free-cola");
    // The order never says how it was packed, so "caffeine-free cans" isn't something we can say yes to.
    if (all.some((t) => t.t === "size" || t.t === "count" || t.t === "qty" || /^(?:can|bottle|bib|syrup|fountain)$/.test(said(t)))) return { ...nothing, searched: true, noPack: true, beside: [{ item, ask: requestFor(item, typed, true) }], ask: inTheirWords(typed, PRICE) };
    return { ...nothing, searched: true, exact: true, hits: [{ item, ask: requestFor(item, typed) }], ask: inTheirWords(typed, PRICE) };
  }
  if (parts.some((part) => needsAsking(part.all))) return unsure;
  marked(all, markOut(all));
  // "In cans" and "of Pepsi" say no more than "cans" and "Pepsi".
  const packWord = (t?: Token) => t !== undefined && (t.t === "count" || t.t === "size" || /^(?:can|bottle|bib)$/.test(t.w));
  const keep = (tokens: Token[]) => tokens.filter((t, i) => t.t !== "word" || !(FILLER.has(t.w) || t.w === "of" || t.w === "each" || (t.w === "in" && packWord(tokens[i + 1]))));
  const only = onlyThese(all);
  const kept = keep(all).filter((t) => !only || !(only.has(t) || (t.t === "word" && !t.not && !t.no && /^(?:just|only|solely|strictly|exclusively)$/.test(t.w))));
  const words = kept.filter((t) => t.t !== "sep");
  if (browses(words, all)) return { ...nothing, browse: true, ask: inTheirWords(typed, HAVE) };
  // "Hello", "the" or a face: the whole list, with their words ready to send.
  if (words.length === 0) return { ...nothing, ask: inTheirWords(typed, HAVE) };

  if (MY_ORDER.test(spoken) && !words.some((t) => !US.has(t.w) && isName(t))) return { ...nothing, searched: true, card: "call", ask: inTheirWords(typed, REPLY) };
  if (WHERE.test(spoken)) return { ...nothing, searched: true, card: "address", ask: inTheirWords(typed, REPLY) };
  if (anywhere(words, aboutUs).size > 0 && words.every((t) => US.has(t.w))) {
    return { ...nothing, searched: true, card: anywhere(all, address).size > 0 ? "address" : "call", ask: inTheirWords(typed, REPLY) };
  }
  if (anywhere(words, trouble).size > 0) return { ...nothing, searched: true, card: "call", ask: inTheirWords(typed, REPLY) };
  const out: Outs = outs(words);
  out.spared = spare(kept, out);
  // "Cancel the Pepsi", and nothing else: that's for a person.
  if (change && out.length > 0 && !words.some((t) => !t.not && !t.no && ours(t))) return { ...unsure, why: "change" };
  const theRest = (): Found => {
    const items = LISTED.filter((p) => !ruledOut(entryOf(p), out));
    const flavors = PRODUCTS.filter((p) => p.searchOnly && sharedRow(p) && ruledOut(sharedRow(p)!, out) && !ruledOut(entryOf(p), out));
    // Whatever they left out has a name, on the list or not: "no Code Red".
    const gone = PRODUCTS.filter((p) => ruledOut(entryOf(p), out));
    return { ...nothing, searched: true, exact: true, rest: true, without: leftOut(out, gone), hits: [...items, ...flavors].map((item) => ({ item, ask: requestFor(item, typed) })), ask: inTheirWords(typed, HAVE) };
  };
  // "Everything but Pepsi", or just "no Pepsi": the rest of the list.
  const theirs = (thing: string[]) => others.some((run) => run.join(" ") === thing.join(" ")) && !thing.some((w) => HELD.has(w));
  if (allOurs(out.filter((thing) => !theirs(thing))) && words.every((t) => t.not || t.no || (t.t === "word" && (AROUND.has(t.w) || /^(?:anything|everything|whole|list|menu|rest|stuff|thing|item|product|selection|send|bring|give|said|say|until|till|serve)$/.test(t.w)))) && anywhere(words, service).size === 0) {
    return theRest();
  }
  const { answers, exact: understood, several, hits, beside } = gather(lessPacks(kept, out), typed, out, only);
  const exact = understood && !who;
  // "Cans, no Pepsi" left the Pepsi cans out, and "Dew, no Pepsi" says so too. "Dew, no cans of Mug" never had one to leave.
  const before = out.length > 0 ? gather(kept.filter((t) => !t.not && !t.no), typed, [], only) : undefined;
  const gone = before ? [...before.hits, ...before.beside].map((h) => h.item).filter((p) => ![...hits, ...beside].some((h) => h.item === p)) : [];
  const drinksOut = out.filter((thing) => !thing.every((w) => PACK.has(w) || LESS.has(w) || REGULAR.test(w)));
  for (const thing of drinksOut) for (const p of PRODUCTS) if (!gone.includes(p) && ruledOut(entryOf(p), [thing]) && ![...hits, ...beside].some((h) => h.item === p)) gone.push(p);
  // "Pepsi, no sugar-free": the older diet one isn't on the list, and it's still left out.
  if (/\b(?:non?|not|without|minus|except|skip|hold)\b/i.test(typed) && out.some((thing) => thing.join() === "diet")) gone.push(...PRODUCTS.filter((p) => !gone.includes(p) && ruledOut(entryOf(p), [["diet"]]) && ![...hits, ...beside].some((h) => h.item === p)));

  // Any part of an order with no row of its own is named, so nothing they asked for goes quiet.
  const answered = new Set(answers.flatMap((a) => a.matches.flatMap((m) => [...m.covered].map((i) => a.tokens[i]!))));
  // "Pepsi, Mug, Dew - scratch the Dew": the first Dew is left out, not lost.
  const takenBack = (part: Part) => drinksOut.length > 0 && ((found) => found.length > 0 && found.every((m) => ruledOut(m.entry, drinksOut)))(answer(part.all.filter((t) => kept.includes(t) && !t.not && !t.no), []).matches);
  const lost = parts.length > 1 ? parts.filter((part) => !takenBack(part) && part.all.some((t) => t.t === "word" && !PACK.has(t.w) && ((!AROUND.has(t.w) && !TALK.has(t.w) && !CHAT.has(t.w) && !FILLER.has(t.w)) || FOODS.has(t.w) || THINGS.has(t.w))) && part.all.some((t, i) => t.t === "word" && !t.not && !t.no && kept.includes(t) && !CHAT.has(t.w) && !(t.w === "can" && /^(?:i|we|you|u)$/.test(part.all[i + 1]?.w ?? "")) && !(part.all.some((u) => u.not) && (AROUND.has(t.w) || /^(?:all|said|say|told)$/.test(t.w)))) && !ABOUT_IT.test(part.text) && !part.all.some((t) => answered.has(t)) && goods(part)).map((part) => inTheirSpelling(pastManners(part.text), typed)).filter((part) => part !== "") : [];
  const found: Found = { searched: true, exact, hits, beside, several, unsure: false, lost, without: leftOut(out, gone, [...hits, ...beside].map((h) => h.item), kept.filter((t) => !t.not && !t.no)), showing: showing(out, gone, hits), differs: exact ? undefined : differs(answers), outs: out, change: change && out.some((thing) => PRODUCTS.some((p) => ruledOut(entryOf(p), [thing]))) };
  if (hits.length > 0) {
    const theirs = elsewhere(kept);
    const names = [...new Set(theirs.map(brandOfTheirs))];
    if (names.length > 0) found.unseen = names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}` : names[0];
    if (names.length > 0) found.lost = lost.filter((part) => !anywhere(read(part), others).size);
    const off = exact ? [] : answers.filter((a) => differs([a]) !== undefined || isNear(a, theirs.flat(), new Set(answers.filter((b) => b !== a).flatMap((b) => b.matches.flatMap((m) => [...m.covered].map((i) => b.tokens[i]!))))));
    found.near = off.length > 0;
    // "For Tumon cafe, Friday 2pm" makes a row no less the one they asked for.
    const theirOwn = (a: Answer) => a.tokens.some((t) => theirs.flat().includes(t));
    found.hits = hits.map((h) => ({ ...h, ask: requestFor(h.item, typed, answers.some((a) => a.matches.some((m) => m.entry.item === h.item) && (off.includes(a) || theirOwn(a))) && !answers.some((a) => !off.includes(a) && !theirOwn(a) && a.matches.some((m) => m.entry.item === h.item))) }));
  }
  if (exact && !several) return found;
  if (hits.length === 0) {
    const theirs = anywhere(words, others);
    found.elsewhere = theirs.size > 0 && words.every((t, i) => theirs.has(i) || t.t !== "word" || PACK.has(t.w) || AROUND.has(t.w));
    const asksDelivery = words.some((t) => /^(?:deliver|ship)/.test(t.w));
    if (!asksDelivery && anywhere(all, address).size > 0) found.card = "address";
    else if (anywhere(words, service).size > 0) found.card = "call";
  }
  // They said what to leave out, and we can't tell what they'd have instead.
  if (out.length > 0 && !found.card && hits.length + beside.length === 0 && lost.length > 0 && !change && !only && allOurs(out) && parts.every((part) => !lost.some((l) => part.text.includes(l)) || part.all.some((t) => FOODS.has(t.w) || THINGS.has(t.w))) && parts.every((part) => lost.some((l) => part.text.includes(l) || l.includes(part.text)) || part.all.every((t) => t.t === "sep" || t.not || t.no || (t.t === "word" && (FILLER.has(t.w) || AROUND.has(t.w)))))) return { ...theRest(), lost, exact: false };
  if (out.length > 0 && !found.card && hits.length + beside.length === 0) return { ...unsure, why: change ? "change" : "no" };
  found.ask = inTheirWords(typed, found.card ? REPLY : several ? PRICES : PRICE);
  return found;
}

/** "Is it in bottles", "all three", "200 people": said of what they asked for, and nothing more to send. */
const ABOUT_IT = /^(?:the )?(?:usual|same|normal)(?: (?:amounts?|quantit(?:y|ies)|order|as (?:always|usual|before)))?$|^which(?:ever|soever)\b|^\d+ of (?:them|those|it|each)\b|^(?:(?:we|i)(?: are|m|re)? )?switching (?:over )?from (?:coke|coca[ -]?cola)$|^(?:im|i['’]m|i am|we are|we['’]re) (?:an? |the |from |with |at |on )\S|^(?:(?:hi|hello|hey) )?(?:its|it['’]s|my name is|this is) [a-z]+ (?:here|from|at|with)\b|^[a-z]+ (?:[a-z]+ )?here(?: (?:from|at|with) .+)?$|^my name(?:['’]?s| is) |^last minute (?:request|order)\W*$|^(?:i|we) (?:had|got|ordered|bought|took|did) .*\b(?:last|before|yesterday)\b|^(?:please |pls |plz )?(?:dont|don['’]t|do not|no) sub(?:s|stitut\w*)?(?: (?:please|anything|thanks))?$|^(?:(?:hi|hello|hey|hafa adai) )?this is (?!(?:an?|the|for|rice|bread|milk|eggs)\b)[a-z]+(?: (?:from|at|with|over at) .+)?$|^(?:is|are|does|do) (?:it|they|that|those)\b|^(?:(?:i |we )?(?:need|want) )?all (?:\d|two|three|four|five|of (?:it|them))$|^(?:about |around |for )?\d+ (?:people|guests|persons|pax|kids|students|employees)$|^(?:we|i) (?:do|serve|sell|feed|get|see) (?:about |around |like |maybe |over )?\d+ (?:\w+ )?(?:plates|meals|covers|people|guests|customers|kids|lunches|dinners|orders)\b|^(?:the |my |our )?(?:boss|manager|wife|husband|chef|owner) (?:says|said|told me|wants)(?: (?:to|us|me|we|need|get|order|send|you))*$|^the [a-z]+(?:[ -][a-z]+)? ones?$/i;
/** "Hi can you send eggs" asks for eggs. */
const pastManners = (part: string) => {
  const words = part.trim().split(/\s+/);
  return words.slice(manners(words.map((w) => w.toLowerCase().replace(/[^a-z\d]/g, "")))).join(" ");
};

/** An order cut up for reading, back in their own letters. */
function inTheirSpelling(part: string, typed: string): string {
  if (typed.includes(part)) return part;
  const words = part.split(" ");
  for (let n = 0; n < words.length; n += 1) {
    const at = typed.toLowerCase().indexOf(words.slice(n).join(" ").toLowerCase());
    if (at >= 0) return typed.slice(at, at + words.slice(n).join(" ").length);
  }
  return "";
}

/** "What do you sell", "menu", "list of drinks": the question is the whole list. */
const LIST = /^(?:menu|catalog|catalogue|everything|list|brand|product|selection|inventory|option|lineup|offering|assortment|flavor|flavour|carry|range|sell|offer|have|got)$/;
const LISTING = /^(?:drink|beverage|item|kind|type|thing|stuff|full|whole|entire|complete|current|different|sort|see|look|browse|check|view|your|yall|guy|guam|whats|thats)$/;
function browses(words: Token[], all: Token[]): boolean {
  if (words.some((t) => t.t !== "word" || !(LIST.test(t.w) || LISTING.test(t.w) || (AROUND.has(t.w) && !/^(?:no|not|without|except|but|save|deliver|delivery|ship|shipping|pickup|price|cost|wholesale|for)$/.test(t.w))))) return false;
  const what = all.some((t) => /^(?:what|whats|which)$/.test(t.w));
  // "What drinks do you have" finds them all by name already.
  return all.some((t) => LIST.test(t.w) && !/^(?:have|got|sell|carry|offer)$/.test(t.w)) || (what && !words.some((t) => /^(?:drink|beverage)$/.test(t.w)) && all.some((t) => LIST.test(t.w)));
}

const FORM: Record<string, string> = { can: "cans", bottle: "bottles", bib: "bag-in-box", syrup: "syrup", keg: "kegs", powder: "powder", jug: "jugs", pouch: "pouches", glass: "glass" };
/** A size or a pack none of the rows for it comes in: "No 2-liter Pepsi on this list." */
function differs(answers: Answer[]): string | undefined {
  const missing = answers.flatMap(({ matches, tokens }) => {
    if (matches.length === 0) return [];
    const poured = matches.some((m) => m.entry.item.group === "fountain");
    const pack = tokens.filter((t, i) => !(poured && /^(?:syrup|bib)$/.test(said(t))) && !t.not && !t.no && (t.as !== undefined || (t.t === "word" && Object.hasOwn(FORM, said(t)) && (said(t) !== "glass" || tokens[i + 1]?.w === "bottle"))) && !matches.some((m) => m.covered.has(i) && !m.loose.has(i)));
    // It comes that way, and they left it out.
    const whole = (t: Token) => answer(tokens.filter((u) => !u.not && !u.no && (u === t || !pack.includes(u))), []).matches.some((m) => m.loose.size === 0 && [...m.covered].some((i) => tokens.filter((u) => !u.not && !u.no && (u === t || !pack.includes(u)))[i] === t) && m.level >= matches[0]!.level);
    if (pack.length === 0 || pack.every(whole)) return [];
    const drink = tokens.filter((t, i) => t.t === "word" && !t.not && t.w !== "bag" && !PACK.has(said(t)) && matches[0]!.level > 1 && matches[0]!.covered.has(i)).map(said);
    const name = drink.length > 0 ? ` ${printedAs(drink).replace(/ drinks$/, "")}` : "";
    const size = pack.filter((t) => t.as !== undefined && t.t === "size").map((t) => t.as).join(" ");
    const count = pack.find((t) => t.t === "count")?.as;
    const form = pack.filter((t) => t.t === "word").map((t) => FORM[said(t)]).join(" or ");
    const of = `${size ? ` ${size}` : ""}${name}`;
    if (count) return [`No ${count}${of ? ` of${of}` : ""} on this list.`];
    return [name ? `No${of}${form ? ` in ${form}` : ""} on this list.` : `Nothing in ${[size, form].filter(Boolean).join(" ")} on this list.`];
  });
  return [...new Set(missing)].slice(0, 3).join(" ") || undefined;
}

/** "7UP and Pepsi cans", when a way of coming was left out and only a few rows are left. */
function showing(out: Outs, gone: Product[], hits: Hit[]): string | undefined {
  if (gone.length === 0 || hits.length === 0 || !out.some((thing) => gone.some((p) => ruledOut(entryOf(p), [thing])) && thing.every((w) => /^(?:fountain|syrup|bib|system)$/.test(w)))) return undefined;
  const items = hits.map((h) => h.item);
  const names = [...new Set(items.map((p) => p.name))];
  const form = items[0]!.pack?.form;
  if (names.length > 4 || items.some((p) => !p.pack || p.pack.form !== form)) return undefined;
  return `${names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]} ${form}s`;
}

/** "Pepsi cans and bottles, no bottles" is Pepsi cans: said once and then taken back, the bottles are no part of the ask. */
function lessPacks(kept: Token[], out: Outs): Token[] {
  const packs = new Set(out.filter((thing) => thing.every((w) => PACK.has(w) || /^\d+oz$/.test(w))).flat());
  const last = kept.map((t) => t.not !== undefined).lastIndexOf(true);
  const taken = (t: Token) => !t.not && !t.no && packs.has(said(t));
  if (packs.size === 0 || !kept.some((t, i) => i < last && taken(t))) return kept;
  const parts: Token[][] = [[]];
  for (const t of kept) {
    if (t.t === "sep") parts.push([t]);
    else parts.at(-1)!.push(t);
  }
  const words = (part?: Token[]) => (part ?? []).filter((t) => t.t !== "sep");
  const alone = (part?: Token[]) => words(part).length > 0 && words(part).every((t) => !t.not && !t.no && (PACK.has(said(t)) || t.t === "size"));
  for (let i = 0; i < parts.length; i += 1) {
    const at = parts[i]!.findIndex(taken);
    if (at < 0 || kept.indexOf(parts[i]![at]!) > last) continue;
    if (alone(parts[i]) && words(parts[i]).every(taken)) {
      if (i > 0) parts[i] = [];
      else if (alone(parts[1]) || words(parts[1]).some((t) => PACK.has(said(t)))) [parts[0], parts[1]] = [[], words(parts[1])];
      continue;
    }
    const drop = () => parts[i]!.filter((_, n) => n !== at);
    if (alone(parts[i + 1]) && !words(parts[i + 1]).every(taken)) [parts[i], parts[i + 1]] = [drop(), words(parts[i + 1])];
    else if (i > 0 && alone(parts[i - 1])) parts[i] = words(drop());
  }
  return parts.flat();
}

/** The rows for everything they asked for, and what may do beside them. */
function gather(kept: Token[], typed: string, out: Outs, only?: Set<Token>) {
  const words = kept.filter((t) => t.t !== "sep");
  const together = answer(words, out);
  const twice = twoNames(words);
  // "Mountain Dew 2 cases Baja 1 case": numbers say these are two, though one row has every word.
  const names = (some: Token[]) => some.some((t) => t.t === "word" && !t.not && ours(t) && !PACK.has(t.w));
  const counted = kept.some((t, i) => t.t === "sep" && t.w === ";" && names(kept.slice(0, i)) && names(kept.slice(i)));
  const asked = !twice && !counted && together.matches.some((m) => m.covered.size === words.length) ? [together] : separate(kept, together, out);
  const answers = asked.flatMap((a) => [a, ...besides(a, out)]);

  const exact = answers.every((a) => a.whole && a.matches.length > 0);
  // More than one thing asked for, so one Ask has to be about none of them in particular.
  const several = answers.length > 1 || twice || answers.some((a) => a.list);
  const hits: Hit[] = [];
  const close: string[] = [];
  for (const a of answers) {
    const clean = a.matches.some((m) => m.loose.size === 0);
    const near = !a.whole && leaves(a);
    for (const m of a.matches) {
      if (exact && clean && m.loose.size > 0) {
        close.push(m.entry.item.id);
        continue;
      }
      if (hits.some((h) => h.item === m.entry.item)) continue;
      hits.push({ item: m.entry.item, ask: requestFor(m.entry.item, typed, near) });
    }
    close.push(...a.close.map((p) => p.id));
  }

  const wantsDiet = [...anywhere(words, diet)].some((i) => !words[i]!.not);
  // "Cans" or "3 gallon" is a whole shelf already.
  if (answers.some((a) => a.matches.some((m) => m.level >= 2))) close.push(...hits.flatMap((h) => WORDS[h.item.id]?.beside ?? []));
  // "Diet soda" or "diet Fanta": the other sugar-free ones may do.
  const drink = hits.length > 0 || words.some((t) => OURS.has(t.fix ?? t.w));
  if (wantsDiet && drink && !answers.some((a) => a.matches.some((m) => m.level === 3 && m.loose.size === 0))) close.push(...DIET_CLOSE);
  const beside = [...new Set(close)].map(product).filter((p) => !only && !hits.some((h) => h.item === p) && !ruledOut(entryOf(p), out)).map((item) => ({ item, ask: requestFor(item, typed, true) }));
  return { answers, exact, several, hits, beside };
}

/** "No caffeine or cola" rules out both, and the one caffeine-free drink we've had is a cola. */
const NO_CAFFEINE_OR = /(?:\b(?:no|n0|zero|0|without|w\/ ?o(?:ut)?|sans|minus|not|sin|free of)|-) ?caff?(?:ein|ien)\w* *(?:[,;/&+\n]|\b(?:or|nor|and)\b)(?! *(?:but|just|only|instead|send|give|bring|add|want|need|please|pls|thanks|\d)\b)[^a-z]*[a-z]/i;

/** What the one caffeine-free order is called. Pepsi and root beer aren't. */
const CAFFEINE_FREE = new Set("caffeine free sugar diet cola soda soft pop carbonated drink beverage".split(" "));

/**
 * A need no row speaks to, such as "sugar-free" or "low sodium", whatever drink is named with it.
 * "Sugar-free cola" is what we call one of ours, so that is a name.
 */
function needsAsking(all: Token[]): boolean {
  const words = all.filter((t) => t.t !== "sep");
  const names = new Set<number>();
  for (const name of saysFree) for (const at of places(words, name)) if (at.every((i) => !names.has(i))) for (const i of at) names.add(i);
  return needs.some((need) => places(words, need).some((at) => at.every((i) => !names.has(i) && !words[i]!.open)));
}

/** On the list by a name that says so. */
const SAYS_SUGAR_FREE = PRODUCTS.filter((p) => /sugar-free|\bzero\b/i.test(p.name) && !p.last);

/**
 * "Sugar-free syrup" or "diet syrup": the rows with "sugar-free" or "Zero" in their own name, which is as much as
 * we can say. Nothing when they ask for more than that, and undefined when it isn't about sugar.
 */
function sugarNamed(typed: string): Product[] | undefined {
  const text = plain(typed);
  const poured = /(?<!\b(?:no|not|without|except|minus|skip|hold|omit|avoid|but|out|off|want|need) (?:the |any )?)\bdiet\b/.test(text) && read(text).every((t) => t.t !== "word" || /^(?:diet|base|box|drink|soda)$/.test(t.w) || PACK.has(t.w) || FILLER.has(t.w) || AROUND.has(t.w)) && /\b(?:syrups?|bib|fountain|postmix)\b/.test(text);
  const all = read(text.replace(/\bzero (?=(?:added )?sugar\b)/g, "no "));
  if (places(all.filter((t) => t.t !== "sep"), ["caffeine", "free"]).length > 0) return undefined;
  // "Sugar-free cola" is a name on the list, and the search finds it.
  if (!poured && !needsAsking(read(text))) return undefined;
  const clear = markOut(all);
  // "No sugar or cola" says two things: less sugar, and nothing that is a cola. "No sugar cola" is a cola they want.
  const sugary = (w: string) => /^(?:sugar|added)$/.test(w);
  const things = outs(all);
  const less = things.filter((thing) => thing.includes("sugar") && !thing.includes("free"));
  const out = things.filter((thing) => !less.includes(thing));
  const free = new Set([...anywhere(all, [["sugar", "free"], ["sugarless"], ["sf"]]), ...(poured ? anywhere(all, [["diet"]]) : [])]);
  if (less.length + free.size === 0) return undefined;
  const lessNo = new Set(all.filter((t) => t.not && less.includes(things[t.not - 1]!)).map((t) => t.not));
  const rest = all.filter((t, i) => !free.has(i) && !t.no && (t.not === undefined || (lessNo.has(t.not) && !sugary(t.w)))).map((t) => ({ ...t, not: undefined }));
  const spoken = [rest.map((t) => (t.t === "sep" ? "," : t.w)).join(" "), ...out.map((thing) => `no ${thing.join(" ")}`)].join(", ");
  // "No sugar added" is a claim about a recipe.
  const added = less.some((thing) => thing.indexOf("added") > thing.indexOf("sugar"));
  if (!clear || added || (out.length > 0 && !allOurs(out)) || out.some(unsaid) || needsAsking([...rest, ...all.filter((t) => t.not && !lessNo.has(t.not))]) || dietRequest(spoken, { names: NAMES, isFood: (w) => LEFT_OUT.has(w) }) || unreadNo(rest) || doubtful(rest)) return [];
  const words = rest.filter((t) => t.t === "word" && !FILLER.has(t.w) && !AROUND.has(t.w) && !/^(?:soda|soft|drink|beverage|pop|carbonated|base|system)$/.test(t.w));
  return SAYS_SUGAR_FREE.filter((p) => {
    const e = entryOf(p);
    if (ruledOut(e, out)) return false;
    const own = new Set([...e.said, ...e.printed, ...[...e.names, ...e.kinds].flat()]);
    return words.every((t) => own.has(t.w) || (p.group === "fountain" && PACK.has(t.w) && !/^(?:can|bottle)$/.test(t.w))) && rest.every((t) => t.t !== "size" && t.t !== "count");
  });
}

/** Whether these things, left out, take this drink with them. */
export const takenBy = (item: Product, things: string[][]) => ruledOut(entryOf(item), things);

/** Names a drink on the list: "2 cases of Mug", not "2 cases for Friday". */
export const saysDrink = (text: string) => read(text).some((t) => !t.not && !t.no && isName(t));
/** The brands and drinks named in it, as our rows print them. */
export function brandsIn(text: string): string[] {
  const all = spelling(text).filter((t) => t.t === "word");
  const said = LISTED.flatMap((p) => entryOf(p).names.filter((run) => anywhere(all, [run]).size > 0).map((run) => ({ size: run.length, name: p.name.replace(/-Cola\b| syrup$| for .*$/g, "") })));
  const top = Math.max(0, ...said.map((s) => s.size));
  return [...new Set(said.filter((s) => s.size === top || all.length > 4).map((s) => s.name))];
}
/** Says a size, or a way it comes. */
export const saysPack = (text: string) => read(text).some((t) => !t.not && !t.no && t.t === "size") || /\b(?:cans|bottles|syrups?|bibs?)\b/i.test(text);

/** "Just 7UP" means the rest is out: nothing "close" is offered, and "soda" said before it is no longer every soda. */
function onlyThese(all: Token[]): Set<Token> | undefined {
  const at = all.findIndex((t, i) => t.t === "word" && !t.not && ((/^(?:just|only|solely|strictly|exclusively)$/.test(t.w) && !/^(?:not|if)$/.test(all[i - 1]?.w ?? "") && all[i + 1]?.w !== "if") || (t.w === "but" && /^(?:nothing|none)$/.test(all[i - 1]?.w ?? ""))));
  if (at < 0) return undefined;
  const drop = new Set<Token>();
  let run: Token[] = [];
  for (const t of all.slice(0, at)) {
    if (t.t === "sep") {
      if (run.every((u) => u.t === "word" && (/^(?:soda|soft|drink|pop|beverage|carbonated)$/.test(u.w) || FILLER.has(u.w) || AROUND.has(u.w)))) for (const u of run) drop.add(u);
      run = [];
    } else run.push(t);
  }
  return drop;
}

/** "Pepsi lemonade ice" with nothing between them: the brand comes first, and these are still asked for. */
const STANDS = /^(?:ice|water|tea|lemonade|co2)$/;
function besides(a: Answer, out: Outs): Answer[] {
  if (!a.matches.some((m) => m.level === 3)) return [];
  const covered = new Set([...a.matches.flatMap((m) => [...m.covered]), ...anywhere(a.tokens, notThese)]);
  return a.tokens.flatMap((t, i) => (STANDS.test(said(t)) && !covered.has(i) && !t.not && !t.no && !/^(?:for|with|in|at|on|from|to)$/.test(a.tokens[i - 1]?.w ?? "") ? [answer([t], out)] : [])).filter((b) => b.matches.length > 0);
}

/** Whether every bit of what they ruled out is something of ours. */
const allOurs = (out: string[][]) => out.length > 0 && out.every((thing) => ENTRIES.some((e) => ruledOut(e, [thing])));

/** The buyer's word for a brand or a drink, spelled the way the list spells it. */
const PRINTED = new Map(PRODUCTS.flatMap((p) => p.name.replace(/[,.]/g, "").split(/[ -]/)).concat(["Cool", "Blue", "Fruit", "Punch"]).filter((w) => /[A-Z]/.test(w)).map((w) => [w.toLowerCase(), w]));
for (const plainly of "locally bottled packaged drinking root beer sugar free lemon lime base soft iced fruit red blue tea punch water ice soda syrup yellow orange strawberry cherry raspberry original diet zero free cola berry".split(" ")) PRINTED.delete(plainly);
/** Brands as the list prints them, longest first. */
const BRANDS: [string, string][] = [
  ["mountain dew", "Mountain Dew"], ["dr pepper", "Dr Pepper"], ["aw", "A&W"], ["7up", "7UP"], ["co2", "CO2"], ["gatorade", "Gatorade"], ["pepsi", "Pepsi"],
];
const ALIAS = new Map(BRANDS.flatMap(([, name]) => {
  const e = ENTRIES.find((x) => x.item.name.startsWith(name))!;
  return e.names.map((run) => [run.join(" "), name] as const);
}));
/** A flavor or a kind that needs "drinks" after it. */
const NEEDS_DRINKS = /^(?:lemon lime|orange|strawberry|cherry|raspberry|watermelon|strawberry watermelon|lemon|berry|melon|blue|fruit|sport|soft|local|regular|normal|fountain|frost|glacier|freeze|cool|diet|zero|max|lite|light|carbonated|electrolyte|sugar free|locally bottled|bottled|packaged)$/;

/** "Peppr" and "gatoraid" are ways we've seen a name typed, and none of them goes back on the page. */
function respelled(thing: string[]): string[] {
  // "Mtn due" is one name, and never a slip for two others.
  const typed = ` ${thing.join(" ")} `;
  const [run, name] = [...ALIAS].sort((a, b) => b[0].length - a[0].length).find(([run]) => run.includes(" ") && typed.includes(` ${run} `)) ?? [];
  if (run && name) {
    const [before, after] = typed.split(` ${run} `).map((side) => side.split(" ").filter(Boolean));
    return [...(before!.length > 0 ? respelled(before!) : []), ...phrase(name), ...(after!.length > 0 ? respelled(after!) : [])];
  }
  const words = thing.map((w) => (PRINTS.has(w) || !HELD.has(w) ? w : ([...PRINTS].filter((own) => own[0] === w[0] && slips(w, own) < 3).sort((a, b) => slips(w, a) - slips(w, b))[0] ?? w)));
  return words.flatMap((w, i) => (w === "pepper" && !/^(?:dr|doctor)$/.test(words[i - 1] ?? "") ? ["dr", w] : [w]));
}
const PRINTS = new Set(PRODUCTS.flatMap((p) => phrase(p.name)).concat("rootbeer hawaiian chamoru hanum lipton brisk tropicana doctor punch cocacola".split(" ")));

/** Their words for something of ours, in words a buyer would print. */
function printedAs(thing: string[]): string {
  const said = respelled(core(thing));
  if (said.join(" ") === "diet") return "diet and sugar-free drinks";
  if (said.includes("pepsico")) return "Pepsi, Mountain Dew, Mug, Gatorade, Lipton Brisk and Tropicana";
  const whole = ENTRIES.find((e) => !e.item.searchOnly && e.name.length === said.length && e.name.every((w, i) => w === (/^cham+or+[ou]$/.test(said[i]!) ? "chamorro" : said[i])));
  if (whole) return whole.item.name;
  const past = ENTRIES.find((e) => e.item.searchOnly && !e.item.id.startsWith("sealed-") && e.name.join(" ") === said.join(" "));
  if (past) return past.item.name;
  const form = said.length > 1 && /^(?:can|bottle|bib|syrup)$/.test(said[0]!) ? [...said.slice(1), said[0]!] : said;
  let text = ` ${form.join(" ")} `;
  const alias = [...ALIAS].sort((a, b) => b[0].length - a[0].length).find(([run]) => text.includes(` ${run} `));
  if (alias) text = text.replace(` ${alias[0]} `, ` ${alias[1]} `);
  text = text.replace(/ (?:cham+or+[ou]) /, " Chamorro ").replace(/ hanum /, " Hanom ").replace(/ (?:rootbeer|root bear|root ber|rut beer) /, " root beer ").replace(/ hwn punch /, " Hawaiian Punch ");
  const drinks = NEEDS_DRINKS.test(text.trim()) ? " drinks" : "";
  return text
    .trim()
    .replace(/\bsport\b/, "sports")
    .replace(/\b(lemon) (lime)\b/g, "$1-$2")
    .replace(/\bsugar free\b/, "sugar-free")
    .replace(/\bcan$/, "cans")
    .replace(/\bbottle$/, "bottles")
    .replace(/\bbottle (?=water|drink|tea|soft)/, "bottled ")
    .replace(/\b(soft)$/, "$1 drinks")
    .replace(/\bbib$/, "bag-in-box")
    .replace(/\b2x12$/, "boxes of two 12-packs")
    .replace(/\b(\d+)pk$/, "$1-packs")
    .replace(/^(\d+)$/, "$1-packs")
    .replace(/^(\d+)oz$/, (size, n) => (n === "12" ? "12 oz cans" : n === "20" ? "20 oz bottles" : size))
    .replace(/^(\d+)gal$/, "$1-gallon boxes")
    .replace(/\b(\d+)(oz|gal|lb)\b/, (_, n, unit) => `${n} ${unit === "gal" ? "gallon" : unit}`)
    .split(" ")
    .map((w) => PRINTED.get(w) ?? w)
    .join(" ")
    // A name off the list is still a name: "Wild Cherry Pepsi", "Diet Pepsi", "Pepsi Zero".
    .replace(/\bcode red\b/i, "Code Red")
    .replace(/\bwild cherry\b/i, "Wild Cherry")
    .replace(/\b(Hawaiian|Chamorro) punch\b/, "$1 Punch")
    .replace(/\bcool blue\b/i, "Cool Blue")
    .replace(/\bfierce blue cherry\b/i, "Fierce Blue Cherry")
    .replace(/\bbaja\b/i, "Baja")
    .replace(/\bdiet (?=[A-Z\d])/, "Diet ")
    .replace(/(?<=[A-Za-z&]+ )zero\b/, "Zero") + drinks;
}

/** Each thing they ruled out that took one of the rows in `gone` off, in words a buyer would print: "Pepsi and cans". */
function leftOut(out: string[][], gone: Product[], shown: Product[] = [], asked: Token[] = []): string | undefined {
  const said = out.filter((thing) => gone.some((p) => ruledOut(entryOf(p), [thing])));
  const names = [
    ...new Set(
      said.flatMap((thing) => {
        const these = gone.filter((p) => ruledOut(entryOf(p), [thing]));
        // "Dr Pepper and Diet Dr Pepper, no diet": the one they named is the one that's gone.
        const meant = !shown.some((p) => ruledOut(entryOf(p), [thing])) && thing.length === 1 && !PACK.has(thing[0]!) && asked.some((t) => same(t, thing[0]!)) ? these.filter((p) => !p.last && phrase(p.name).filter((w) => !PACK.has(w)).every((w) => asked.some((t) => same(t, w))) && phrase(p.name).some((w) => thing.includes(w))) : [];
        if (meant.length > 0) return meant.map((p) => p.name);
        if (!shown.some((p) => ruledOut(entryOf(p), [thing]))) return [printedAs(thing)];
        // "No Crush, just strawberry Crush": the others by name, since no Crush is a plain one.
        if (!ownRow(thing) && !thing.every((w) => PACK.has(w))) return these.some((p) => p.id.startsWith("gatorade")) ? ["the other Gatorade flavors"] : these.filter((p) => !p.last).map((p) => p.name);
        // One of these was asked for by name, so only the others are out: "Pepsi cans", and not "cans".
        return thing.every((w) => PACK.has(w)) ? gone.filter((p) => ruledOut(entryOf(p), [thing])).map((p) => printedAs([...phrase(p.name.replace(/ for .*| syrup$/, "")), ...thing])) : [`regular ${printedAs(thing)}`];
      }),
    ),
  ];
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
}

/** Another company's drink that was asked for by itself: the Coke in "Do you have Coke? If not, Pepsi is fine." */
function elsewhere(kept: Token[]): Token[][] {
  const parts: Token[][] = [[]];
  for (const t of kept) {
    if (t.t === "sep") parts.push([]);
    else parts.at(-1)!.push(t);
  }
  return parts.map((part) => {
    if (part.some((t) => t.not || t.no || /^(?:from|than|like|our|by)$/.test(t.w))) return [];
    const theirs = anywhere(part, others);
    return part.every((t, i) => theirs.has(i) || t.t !== "word" || PACK.has(t.w) || AROUND.has(t.w) || TALK.has(t.w)) ? part.filter((_, i) => theirs.has(i)) : [];
  }).filter((part) => part.length > 0);
}
/** "Coke", "Coca-Cola", "RC". */
const brandOfTheirs = (words: Token[]) => words.map((t) => (t.w.length < 3 ? t.w.toUpperCase() : t.w[0]!.toUpperCase() + t.w.slice(1))).join(" ").replace("Coca Cola", "Coca-Cola").replace("Hic", "Hi-C");

/** Said of a drink, and it makes it one we don't have. */
const DESCRIBES = /^(?:mango|guava|kiwi|banana|coconut|pineapple|peach|grape|apple|blueberry|cherry|vanilla|berry|passion|papaya|melon|watermelon|calamansi|ginger|cream|lime|fridge|minifridge|cooler|machine|frozen|mini|spicy|warm|hot|flat|tall|jumbo|giant|plain|sparkling|fizzy|sour|bitter|homemade|imported|vintage|limited|edition|special)$/;
/** Whether the rows are only near what was asked for: a flavor, a size or a word on it that no row has. "You guys" and "for Friday" aren't. */
function isNear({ matches, tokens }: Answer, theirs: Token[], answered: Set<Token>): boolean {
  if (matches.length === 0) return false;
  // "CO2 tank" is what we have, said another way. "Grape Crush" isn't.
  const ownWay = matches.map((m) => [...m.loose].every((i) => theirs.includes(tokens[i]!) || m.entry.loose.some((run) => run.includes(tokens[i]!.w)) || (tokens[i]!.t !== "word" && m.covered.size > m.loose.size)));
  if (matches.every((m, i) => m.other || m.apart || !ownWay[i]) && !tokens.every((t) => t.t !== "word" || theirs.includes(t))) return true;
  const covered = new Set(matches.flatMap((m, n) => [...m.covered].filter((i) => !m.loose.has(i) || ownWay[n])));
  const poured = matches.some((m) => m.entry.item.group === "fountain" && m.entry.item.art !== "tank");
  const known = (t: Token) => !DESCRIBES.test(t.w) && (/^(?:fine|ok|okay|good|great|works?|cool|perfect|also|dont|ran|run)$/.test(t.w) || AROUND.has(t.w) || FILLER.has(t.w) || TALK.has(t.w) || CHAT.has(t.w) || service.some((run) => run.includes(t.w)) || (!FOODS.has(t.w) && !THINGS.has(t.w) && !COLORS.has(t.w) && unsureWords(`item ${t.w}`, (word) => word === "item").length === 0));
  // A count of cans is how many, and "6-pack" is a pack.
  const amount = (t: Token) => t.t === "qty" || (t.t === "number" && !t.w.includes(".")) || (t.t === "count" && t.as === undefined);
  return tokens.some((t, i) => !covered.has(i) && !answered.has(t) && !t.not && !t.no && !amount(t) && !theirs.includes(t) && !(poured && /^(?:syrup|bib)$/.test((t.fix ?? t.w))) && (t.t !== "word" || (ours(t) && !AROUND.has(t.w)) || !known(t)));
}

/** Whether what a row leaves over is about the drink itself: a size, a count, a brand. A day, a place or a price isn't. */
function leaves({ matches, tokens }: Answer): boolean {
  const covered = new Set(matches.flatMap((m) => [...m.covered].filter((i) => !m.loose.has(i))));
  return tokens.some((t, i) => !covered.has(i) && !t.not && t.t !== "qty" && !(t.t === "word" && (AROUND.has(t.w) || service.some((run) => run.includes(t.w)))));
}

/**
 * "Dr Pepper and Diet Dr Pepper": a name said twice is two drinks, even when one row has all the words. Without
 * this the longer name would swallow the shorter one, and take its cases too.
 */
const said = (t: Token) => t.fix ?? t.w;
const twoNames = (words: Token[]) => words.some((t, i) => t.t === "word" && !t.not && !/^(?:can|bottle|bib|syrup|base|drink)$/.test(said(t)) && words.slice(0, i).some((u) => u.t === "word" && said(u) === said(t)));

/** The same with nothing between them: "dr pepper diet dr pepper". */
function apart(part: Token[]): Token[][] {
  if (!twoNames(part)) return [part];
  for (let i = 1; i < part.length; i++) {
    const halves = [part.slice(0, i), part.slice(i)];
    if (halves.every((half) => !twoNames(half) && answer(half).matches.some((m) => m.loose.size === 0 && m.covered.size === half.length))) return halves;
  }
  return [part];
}

/** The brand in one part: "Gatorade" in "Gatorade lemon lime". */
function brandOf(part: Token[]): Token[] {
  const runs = answer(part).matches.flatMap((m) => (m.level === 3 ? m.entry.names.slice(1).flatMap((run) => places(part, run)) : []));
  const shortest = runs.sort((a, b) => a.length - b.length)[0];
  return shortest ? shortest.map((i) => part[i]!) : [];
}

/**
 * "Pepsi cans and Mug syrup" is two things. "Pepsi cans and bottles" is one, twice, so the bottles are Pepsi too,
 * and the orange in "Gatorade lemon lime and orange" is Gatorade.
 */
function separate(kept: Token[], together: Answer, out: Outs): Answer[] {
  const parts: Token[][] = [[]];
  for (const t of kept) {
    if (t.t === "sep") parts.push([]);
    else parts.at(-1)!.push(t);
  }
  // "Not bottles" is no request of its own.
  const some = parts.filter((p) => p.some((t) => t.not === undefined && t.no === undefined)).flatMap(apart);
  if (some.length < 2) return [together];
  // "2 cases of Pepsi and 2 of Dr Pepper": cases of both, so no syrup of either.
  const counted = some.findIndex((p) => p.some((t) => t.t === "qty" && t.w === "case" && !t.not));
  for (const [i, p] of some.entries()) {
    if (counted < 0 || i <= counted || p.some((t) => t.t === "qty" || t.t === "size" || t.t === "count" || PACK.has(said(t)))) continue;
    const rows = answer(p, out).matches.map((m) => m.entry.item);
    if (rows.some((item) => fits(item, "case")) && rows.some((item) => !fits(item, "case"))) some[i] = [{ ...some[counted]!.find((t) => t.t === "qty" && t.w === "case")! }, ...p];
  }
  const covers = (a: Answer, p: Token[]) => a.matches.some((m) => [...m.covered].some((i) => p.includes(a.tokens[i]!) && a.tokens[i]!.t !== "qty"));
  const packOnly = (p: Token[]) => p.every((t) => t.not !== undefined || t.no !== undefined || t.t !== "word" || /^(?:can|bottle|bib|syrup)$/.test(t.w));
  const named = (p?: Token[]): Token[] => (p && !packOnly(p) ? p.filter((t) => t.t === "word" && !t.not && !t.no && !/^(?:can|bottle|bib|syrup)$/.test(t.w)) : []);
  const shares = (brand: Token[], p: Token[]) => {
    // "Half orange", of a brand said before, is that brand's orange.
    const flavor = p.filter((t) => t.not === undefined && t.no === undefined).filter((t) => t.t !== "word" || !/^(?:half|split|mostly|some|rest|other|of|each|part|mix|mixed|with)$/.test(t.w));
    if (brand.length === 0 || flavor.length === 0) return undefined;
    const both = answer([...brand, ...flavor], out);
    return both.whole && both.matches.some((m) => m.level === 3 && m.loose.size === 0 && m.covered.size === brand.length + flavor.length) ? both : undefined;
  };
  // "Gatorade, orange and cool blue": it may be the brand's own flavor, so that one stands first.
  const first = (own: Answer | undefined, any: Answer): Answer => (own && any.matches.length > 0 && !own.matches.every((m) => any.matches[0]?.entry === m.entry) ? { ...any, matches: [...any.matches.filter((m) => own.matches.some((o) => o.entry === m.entry)), ...any.matches.filter((m) => !own.matches.some((o) => o.entry === m.entry))] } : any);
  let carried: Token[] = [];
  let brand: Token[] = [];
  const overlap = (p: Token[], q: Token[] = []) => p.some((t) => t.t === "word" && q.some((u) => u.w === t.w));
  // "Pepsi, bottles" is one thing: the bottles say which Pepsi.
  const told = (p: Token[], i: number) => some[i + 1] !== undefined && packOnly(some[i + 1]!) && !packOnly(p) && !some[i + 1]!.every((t) => t.t === "qty") && p.every((t) => t.t === "word" && !PACK.has(t.w)) && answer([...named(p), ...some[i + 1]!], out).matches.some((m) => m.level === 3 && m.loose.size === 0);
  return some.flatMap((p, i) => {
    if (told(p, i)) return [];
    if (packOnly(p)) {
      // "A&W cans, 2 each" is still cans.
      if (i > 0 && p.every((t) => t.t === "qty" || t.t === "number") && some[i - 1]!.some((t) => t.t === "size" || (t.t === "word" && PACK.has(said(t))))) return [];
      const from = some.slice(0, i).map(named).filter((n) => n.length > 0).at(-1);
      if (from) return answer([...from, ...p], out);
      // "10 cases cans, 1 CO2": no CO2 comes in cans, so the cans are any cans.
      const both = answer([...named(some[i + 1]), ...p], out);
      return covers(both, p) ? both : answer(p, out);
    }
    const own = brandOf(p);
    if (own.length > 0) {
      // Only a brand with a flavor on it goes on to the next: "Gatorade and fruit punch" is two drinks.
      carried = p.filter((t) => t.t === "word").length > own.length ? own : [];
      brand = own;
      return answer(p, out);
    }
    const next = some[i + 1] ?? [];
    const after = brandOf(next);
    // "Lemon lime and orange Gatorade" is two flavors. "Fruit punch and Hawaiian Punch" is two drinks.
    return (overlap(p, some[i - 1]) ? undefined : shares(carried, p)) ?? (next.length > after.length && !overlap(p, next) ? shares(after, p) : undefined) ?? first(shares(brand, p), answer(p, out));
  });
}
