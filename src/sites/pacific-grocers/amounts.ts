import { type PublishedItem } from "./data.ts";

/** Reads how much, and in what size, out of a line as a buyer types it: "2 cases", "48/5.5 oz", "a #10 can". */

export interface Amount {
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
export const tidy = (text: string) => text.replace(/\s+/g, " ").trim();
export const withArticle = (text: string) => `${/^(?:8|11(?!\d)|18(?!\d)|eight|[aeiou])/i.test(text) ? "an" : "a"} ${text}`;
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

/** An amount where they wrote it. "in a can" is only what it comes in, so it has no amounts of its own. */
export interface AmountAt {
  amounts: Amount[];
  start: number;
  end: number;
}

/** Stands in for the letters an amount took, so every other word keeps its place in the line. */
export const TAKEN = "\u0001";

/**
 * A day or a time is never how much: "Jan 15", "by the 5th", "12/31", "2:30 pm". A bare "6/10" could be either,
 * so it's left as they wrote it rather than read as a pack.
 */
const MONTH = String.raw`(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)`;
const DATES = [
  rule(String.raw`\b${MONTH}\.?\s+(?:the\s+)?\d{1,2}(?:st|nd|rd|th)?\b(?:,?\s+20\d\d\b)?(?!\s*(?:-\s*)?(?:${UNIT}|${HOLDER}|${CASE}|packs?|pks?)\b)`),
  rule(String.raw`\b\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?${MONTH}\b`),
  rule(String.raw`\b\d{1,2}(?:st|nd|rd|th)\b`),
  rule(String.raw`(?<![\d.#/])(?:0?[1-9]|1[0-2])[/-](?:0?[1-9]|[12]\d|3[01])(?:[/-](?:20)?\d\d)?(?![\d./])(?!\s*-?\s*(?:${UNIT}|${HOLDER}|${CASE}|packs?|pks?|ct|count|l|g)\b)`),
  rule(String.raw`\b\d{1,2}(?::\d\d)?\s*(?:am|pm|a\.m\.|p\.m\.|o['’]?clock)(?![a-z])`),
  rule(String.raw`\b\d{1,2}:\d\d\b`),
  rule(String.raw`\b20[23]\d\b(?!\s*(?:${UNIT}|${HOLDER}|${CASE})\b)`),
];
/** Digits of a date, out of the readers' sight and back again. */
const hide = (text: string) => text.replace(/\d/g, (d) => String.fromCharCode(0xe000 + Number(d)));
const show = (text: string) => text.replace(/[\ue000-\ue009]/g, (d) => String(d.charCodeAt(0) - 0xe000));

export function takeAmounts(typed: string): { found: AmountAt[]; rest: string } {
  const found: AmountAt[] = [];
  // "1,000 cups": read without the comma, and put back where it was typed.
  const at: number[] = [];
  let text = "";
  for (let i = 0; i < typed.length; i++) {
    if (typed[i] === "," && /\d/.test(typed[i - 1] ?? "") && /^\d{3}(?!\d)/.test(typed.slice(i + 1))) continue;
    at.push(i);
    text += typed[i];
  }
  for (const date of DATES) text = text.replace(date, hide);
  const place = (i: number) => at[i] ?? typed.length;
  for (const [pattern, read] of AMOUNTS) {
    text = text.replace(pattern, (words: string, ...args: unknown[]) => {
      const start = args.find((arg) => typeof arg === "number") as number;
      const groups = args.slice(0, args.indexOf(start));
      const kept = words.trimEnd();
      found.push({ amounts: read(words, ...groups.map((g) => (typeof g === "string" ? g : undefined))), start: place(start), end: place(start + kept.length - 1) + 1 });
      return TAKEN.repeat(kept.length) + " ".repeat(words.length - kept.length);
    });
  }
  let rest = "";
  for (let i = 0; i < text.length; i++) rest += text[i] + (text[i] === TAKEN ? TAKEN : " ").repeat(place(i + 1) - place(i) - 1);
  return { found: found.sort((x, y) => x.start - y.start), rest: show(rest) };
}

/** What each package is, for checking an amount against it. The labels give milliliters as well. */
export const PACKAGE: Record<string, { holder: string; size?: number; ml?: number; pack?: number }> = {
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

/** Whether this could be the package they wrote. So many cases or cans of it is a quantity, not another size. */
export function agrees(item: PublishedItem, amount: Amount): boolean {
  const own = PACKAGE[item.id];
  if (!own) return false;
  const inThis = !amount.holder || amount.holder === "any" || amount.holder === own.holder;
  if (amount.kind === "case") return true;
  if (amount.kind === "pack") return own.pack === amount.n;
  if (amount.kind === "count") return inThis;
  if (amount.kind === "number") return amount.n === 1;
  if (amount.kind !== "size" || amount.n === undefined) return false;
  const size = amount.unit === "oz" ? own.size : amount.unit === "ml" ? own.ml : undefined;
  return size === amount.n && inThis;
}
