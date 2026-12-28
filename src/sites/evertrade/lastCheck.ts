import { refusals, ruledOut } from "../../kit/guard";
import { item, type Item } from "./lib";
import type { Answer } from "./search";

/**
 * The last look at every row before it's shown. The search decides what fits. This only takes away what prints something
 * the buyer turned down, however the sentence was put.
 */

/**
 * Both sides said one way, so a size, a wrapper or a fraction is one word and never half of another: "X-Large" isn't large,
 * "paper wrapped" isn't paper, and 1/2 isn't a 1 and a 2.
 */
const ONE_WAY: [RegExp, string][] = [
  // "Gloves if no napkins", "tongs if you have it, if not cups": both are wanted.
  [/\bif (?:(?:you|u|there|they)(?:['’]?(?:s|re))? (?:have|has|got|is|are|carry|do) )?(?:no|not)\b,?/gi, " "],
  // ", 1 oz only" is where a wish starts.
  [/,\s*(?!no\b|not\b)([^,;.\n]{2,40}?) only\b/gi, " ; only $1"],
  [/\b(?:item|code|part|model|stock|cat(?:alog)?|sku|ref|style|product)s? no\.? (?=[a-z]*\d)/gi, " "],
  [/\b(?:x|extra)[- ]?large\b|\bxl\b/gi, "sizexl"],
  [/\bsmall\b/gi, "sizesmall"],
  [/\bmedium\b(?! density)/gi, "sizemedium"],
  [/\blarge\b/gi, "sizelarge"],
  [/\b(paper|poly|cello|plastic|individually)[- ]?wrap(?:p?ed|p?ers?|pings?|s)?\b/gi, "$1wrap"],
  [/(?<![\d/.])(?:1\/2|½|half)(?: ?-?size)?(?![\d/″"])/gi, "sizehalf"],
  [/(?<![\d/.])(?:1\/3|⅓|third)(?: ?-?size)?(?![\d/″"])/gi, "sizethird"],
  [/(?<![\d/.])(?:1\/4|¼|quarter)(?: ?-?size)?(?![\d/″"])/gi, "sizequarter"],
  [/(?<![\d/.])(?:1\/6|⅙|sixth)(?: ?-?size)?(?![\d/″"])/gi, "sizesixth"],
  [/(?<![\d/.])(?:1\/9|⅑|ninth)(?: ?-?size)?(?![\d/″"])/gi, "sizeninth"],
  [/(?<![\d/.])(?:2\/3|⅔)(?: ?-?size)?(?![\d/″"])/gi, "sizetwothirds"],
  [/\bfull(?: ?-?size)?\b/gi, "sizefull"],
  [/(\d*)([½⅓⅔¼¾⅛⅜⅝⅞])/g, "$1."],
];
const PARTS_OF_ONE: Record<string, string> = { "½": "5", "⅓": "33", "⅔": "67", "¼": "25", "¾": "75", "⅛": "125", "⅜": "375", "⅝": "625", "⅞": "875" };
const oneWay = (said: string) => ONE_WAY.reduce((all, [way, put]) => (put === "$1." ? all.replace(way, (_, n: string, part: string) => `${n || 0}.${PARTS_OF_ONE[part]}`) : all.replace(way, put)), said);
/** A glove's "S, M, L" in words. */
const lettered = (said: string) => said.replace(/^(?:XXL|XL|[SML])$/, (hit) => ({ S: "small", M: "medium", L: "large", XL: "xl" })[hit] ?? hit);

const UNITS: [RegExp, string][] = [[/^(?:oz|ounces?)$/i, "oz"], [/^(?:gal|gallons?)$/i, "gal"], [/^(?:″|"|in|inch|inches)$/i, "in"], [/^mm$/i, "mm"], [/^(?:mic|mil|ply|ft|qt)$/i, "$"], [/^comp/i, "comp"]];
const unitOf = (said = "") => {
  const unit = UNITS.find(([is]) => is.test(said))?.[1];
  return unit === "$" ? said.toLowerCase() : unit;
};
const MEASURED = /((?:#?\d+(?:\.\d+)?(?:\s*[,×–-]\s*(?=\d))?)+)[\s-]?(oz|ounces?|gal(?:lons?)?|mm|″|"|inch(?:es)?|in|mic|mil|ply|ft|qt|comp(?:artments?)?)?(?![a-z])/gi;
/** "33 gal" isn't the 33 in "24 × 33". Only the numbers measured the same way stay in a row's text. */
const measuredIn = (text: string, unit: string) => text.replace(MEASURED, (all, _numbers, said: string | undefined) => (unitOf(said) === unit ? all : " "));

/** What else a listing's own words say it is. */
const MADE: [RegExp, string][] = [
  [/styrofoam/i, "foam"],
  [/bagasse/i, "compostable"],
  [/\bfilm wrap\b/i, "plastic"],
  [/toilet tissue/i, "toilet paper"],
  [/\btrash bag/i, "garbage bag"],
  [/hinged container/i, "hinged box clamshell"],
  [/steam table pan/i, "hotel pan"],
  [/^goblet|^wine|^tall wine|^hi-ball|^mug|^pint|^cooler|^collins|^rocks|^old fashioned|^flute|^champagne|^brandy/i, "glass"],
];

/**
 * Everything a row prints about the thing itself, one line for each code in it. Left out: how it's packed ("50 to a sleeve"
 * isn't its size), what it goes with ("for 12 oz cups", "lids sold separately"), and a list of handle colors to pick from.
 */
export function printed(one: Item, wraps = false): { code?: string; text: string }[] {
  const title = (wraps ? one.title : one.title.replace(/\b(?:paper|poly|cello) wrapped\b/gi, "wrapped")).replace(/\((China|Japan|Taiwan)\)/gi, " made in $1 ");
  const about = (one.detail ?? "")
    .replace(/\b(?:For|Listed (?:for|as|two)|Does not fit|Its listing|Rolls, and|Lids sold|Handle color|The [\d.]+ oz has)\b[^.]*\.?/g, " ")
    .replace(/(?:[a-z]+, )+[a-z]+ or [a-z]+ handles?/gi, " ")
    .replace(/Poly wrapped:/g, wraps ? "poly wrapped:" : "wrapped:");
  const made = MADE.filter(([test]) => test.test(title)).map(([, word]) => word);
  const tags = (one.tags ?? []).filter((tag) => tag !== "bio" && !(tag === "paper" && /paper wrapped/i.test(one.title)));
  const all = [title, about, ...made, ...tags].join(" ; ");
  const codes = one.codes ?? [];
  const sizes = (one.size ?? "").split(", ");
  const unit = / ?(?:oz|″)$/.exec(one.size ?? "")?.[0] ?? "";
  // "12, 18, 24″" under one code: one way to look for each.
  if (codes.length < 2) return sizes.map((size, i) => ({ ...(codes[0] && { code: codes[0][1] }), text: oneWay(`${all} ; ${lettered(size)}${i + 1 < sizes.length ? unit : ""} ; ${codes[0]?.[1] ?? ""}`) }));
  // A label that gives the size stands for it. A color doesn't.
  const sized = sizes.length > 1 || / to /.test(one.size ?? "");
  return codes.map(([label, code]) => ({ code, text: oneWay(`${all} ; ${label}${sized && /^[\d.½¼¾⅓⅔]+$/.test(label) ? unit : ""} ; ${sized && /\d|^(?:x-)?(?:small|medium|large)|^xx?l/i.test(label) ? "" : (one.size ?? "")} ; ${code}`) }));
}

const LINES = new Map<string, ReturnType<typeof printed>>();
const linesOf = (one: Item, typed: string) => {
  const key = `${one.id}${/wrap/i.test(typed) ? "w" : ""}`;
  if (!LINES.has(key)) LINES.set(key, printed(one, /wrap/i.test(typed)));
  return LINES.get(key)!;
};
interface No {
  /** On its own, so a long order is read once and not once for every row. */
  text: string;
  words: string[];
  /** What its number measures: "33 gal". */
  unit?: string;
}
const nosIn = (said: string): { nos: No[]; wanted: Set<string> } => {
  const text = oneWay(said);
  const { refused, wanted } = refusals(text);
  return {
    wanted,
    nos: refused.map((words) => {
      const n = words.find((word) => /^\d+(?:\.\d+)?$/.test(word));
      const unit = n && unitOf(new RegExp(`(?<![\\d.])${n.replace(".", "\\.")}(?:(?:\\s*,\\s*|\\s+(?:or|and|nor)\\s+|\\s+)\\d+(?:\\.\\d+)?)*[\\s-]?(oz|ounces?|gal(?:lons?)?|mm|″|"|inch(?:es)?|in|mic|mil|ply|ft|qt|comp[a-z]*)(?![a-z])`, "i").exec(text)?.[1]);
      return { text: `no ${words.join(" ")}`, words, ...(unit && { unit }) };
    }),
  };
};

const NO = /\b(?:no|not|without|except|skip) [^,;.\n]+/gi;
/** The nos that name a thing of their own: "no foam cups". They hold for every line of an order, unless it's all they asked for. */
export const namedNos = (typed: string, text: string, names: (word: string) => boolean): No[] => {
  const { wanted } = nosIn(typed);
  return [typed, text].flatMap((said) => (oneWay(said).match(NO) ?? []).flatMap((no) => nosIn(no).nos.filter(({ words }) => words.some(names) && !words.every((word) => wanted.has(word)))));
};

/** The rows and codes that can't be shown. `typed` is all they said, or what was said on one line of an order. */
export function lastCheck(answer: Answer, typed: string, named: No[]): { gone: Set<Item>; codes: string[] } {
  const gone = new Set<Item>();
  const codes: string[] = [];
  const nos = [...new Map([...nosIn(typed).nos, ...named].map((no) => [no.text + (no.unit ?? ""), no])).values()];
  if (!nos.length) return { gone, codes };
  const { found, near, more, chart } = answer;
  const cups = chart?.cups.flatMap((cup) => [...cup.ids, ...cup.lids.flat(), ...(cup.ask ?? []).flat()].map(item)) ?? [];
  for (const one of new Set([...found, ...near, ...more.flatMap(({ items }) => items), ...(chart ? [...chart.sold, ...chart.lids] : []), ...cups])) {
    const lines = linesOf(one, typed);
    const out = lines.filter(({ text }) => nos.some((no) => ruledOut(no.text, no.unit ? measuredIn(text, no.unit) : text)));
    if (out.length === lines.length) gone.add(one);
    // Some of its codes: the row stays, without them.
    else if ((one.codes ?? []).length > 1) codes.push(...out.map(({ code }) => code!));
  }
  return { gone, codes };
}
