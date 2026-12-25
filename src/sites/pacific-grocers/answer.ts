import { fold, searchItems } from "../../kit/search";
import { formatList, PUBLISHED_ITEMS, searchFeaturedItems, searchText, type PublishedItem } from "./data";

/** What the shelf can honestly say to the words on the tag. */
export type Answer =
  /** Not enough to go on: a half-written word, or one that needs the next word ("toilet"). */
  | { kind: "writing" }
  | { kind: "found"; items: PublishedItem[] }
  /** Two or more, so no single item is the answer. */
  | { kind: "many"; items: PublishedItem[] }
  /** We've featured it, but not in the size they wrote. */
  | { kind: "size"; items: PublishedItem[]; what: string; featured: string; sizes: string; asked: string }
  /** `near` is the closest thing we've featured, worth saying when it's easily mistaken for what they want. */
  | { kind: "question"; near?: PublishedItem };

const WRITING: Answer = { kind: "writing" };
const QUESTION: Answer = { kind: "question" };

/** Words that can stand for a featured item by themselves. Beef, chicken, lemon and bleach can't: they're only what's in it. */
const NAMES = ["armour", "arizona", "clorox", "treet", "vienna", "sausage", "stew", "punch", "watermelon", "mucho", "mango", "lemonade", "potted", "luncheon", "cleaner", "juice", "drink", "beverage", "meat", "nicklaus"];
const PHRASES = /\b(?:toilet bowl|toilet bleach|bowl bleach|golden bear|rain clean|tall boys?)\b/;
/** How many letters it takes before nothing else in a store starts the same way. */
const SURE: Record<string, number> = { armour: 4, arizona: 4, clorox: 4, vienna: 4, watermelon: 6, mucho: 4, lemonade: 6, sausage: 5, punch: 4, potted: 4, luncheon: 6, nicklaus: 4, beverage: 5 };
/** Nobody stops here. These wait for the next word instead of asking "Do you carry toilet?" */
const HANGING = new Set(["toilet", "fruit", "golden", "canned", "premium", "original", "tall", "jack", "rain", "household", "cold", "lite", "clean", "bowl", "boy"]);
const MEATS = /\b(?:beef|chicken|pork|ham|turkey|fish|crab|lamb)\b/;
/** Bleach is a jug for laundry. The featured bottle is for toilets, so bleach only finds it when they say so. */
const TOILET = /\b(?:toilet|bowls?|clean(?:er|ers|ing)?)\b/;
const BLEACH = /\bble(?:a|e)?ch\b/;
const BOTTLE = PUBLISHED_ITEMS.find((item) => item.brand === "Clorox");
const PACKAGES = ["pack", "packs", "cans", "bottle", "bottles", "case", "cases"];

const SIZE = /\b(?:(case|pack|box)\s+of\s+(\d+)|(\d+(?:\.\d+)?)\s*-?\s*(packs?|pks?|ct|count|cans?|bottles?|pcs?|pieces?|(?:fl\.?\s*)?oz|(?:fluid\s+)?ounces?|gal|gallons?|liters?|ml|kg|lbs?|pounds?))\b\.?/i;
const HALF_SIZE = /\s\d[\d.]*\s*-?\s*[a-z]{0,6}$/i;

interface Size {
  count: number;
  unit: string;
  say: string;
}
function sizeIn(text: string): Size | null {
  const [, box, inBox, count, unit = ""] = SIZE.exec(text) ?? [];
  if (box) return { count: Number(inBox), unit: "pack", say: `a ${box.toLowerCase()} of ${inBox}` };
  if (!count) return null;
  const n = Number(count);
  const a = /^(?:8|11$|18$)/.test(count) ? "an" : "a";
  if (/^(?:p|ct|count|can|bottle)/i.test(unit) && !/^pound/i.test(unit)) return { count: n, unit: "pack", say: `${a} ${n}-pack` };
  const plain = /oz|ounce/i.test(unit) ? "oz" : unit.toLowerCase().replace(/^(?:lb|pound)s?$/, "lb").replace(/^gal$|s$/, (end) => (end === "gal" ? "gallon" : ""));
  return { count: n, unit: plain, say: `${a} ${n} ${plain} size` };
}

const single = (word: string) => (word.length > 3 ? word.replace(/s$/, "") : word);
const KNOWN = new Set(PUBLISHED_ITEMS.flatMap((item) => fold(searchText(item)).split(" ")).flatMap((word) => [word, single(word)]));

/** Whether a word names something, is still being written, or neither. */
function read(word: string, last: boolean): "name" | "half" | "other" {
  if (NAMES.includes(single(word))) return "name";
  if (single(word) === "lemon" || KNOWN.has(word) || KNOWN.has(single(word))) return "other"; // a lemon isn't the start of a lemonade
  const longer = [...KNOWN].filter((known) => known.startsWith(word));
  if (longer.length > 0) return longer.some((known) => word.length >= (SURE[known] ?? Infinity)) ? "name" : last ? "half" : "other";
  return searchItems(NAMES, word, (name) => name).length > 0 ? "name" : "other"; // "treat", "arisona"
}

/** `rested`: they've stopped for a good while, so what's there is all of it. */
export function answerTo(typed: string, rested = false): Answer {
  const unsure = rested ? QUESTION : WRITING;
  if (typed.trim().length < 3) return unsure;
  const folded = fold(typed);
  if (BLEACH.test(folded) && !TOILET.test(folded)) return { kind: "question", near: BOTTLE };
  const wanted = sizeIn(typed);
  const size = wanted && !(wanted.unit === "pack" && wanted.count === 1) ? wanted : null;
  const what = (wanted ? typed.replace(SIZE, " ") : typed).replace(/\s+/g, " ").replace(/\b(?:in|of)\s*$/i, "").trim();
  if (!wanted && HALF_SIZE.test(typed) && named(typed.replace(HALF_SIZE, "")).kind === "items") return unsure;

  const found = named(what);
  if (found.kind === "half") return unsure;
  if (found.kind !== "items") return /\bclorox\b/.test(folded) ? { kind: "question", near: BOTTLE } : QUESTION;
  let items = found.items;
  if (size) {
    // Ten pounds of mango is fruit, not juice.
    if (/^(?:lb|kg)$/.test(size.unit) && items.every((item) => item.category === "Beverages")) return QUESTION;
    const same = items.filter((item) => {
      const own = sizeIn(item.unitShown);
      return own?.unit === size.unit && own.count === size.count;
    });
    if (same.length === 0) {
      return { kind: "size", items, what, featured: nameWithSize(items), sizes: sizesOf(items), asked: size.say };
    }
    items = same;
  }
  return { kind: items.length > 1 ? "many" : "found", items };
}

/** The sizes shown for these items. Empty when the ads gave none. */
const sizesOf = (items: PublishedItem[]) => formatList([...new Set(items.map((item) => item.unitShown.replace(/ (?:can|bottle)$/, "")).filter(Boolean))]);

/** "Clorox Toilet Bowl Cleaner, 24 fl oz". Past three items it's how many there are, and in what sizes. */
function nameWithSize(items: PublishedItem[]): string {
  const [first] = items;
  if (!first) return "";
  const sizes = sizesOf(items) && `, ${sizesOf(items)}`;
  if (items.length <= 3) return `${first.brand} ${formatList(items.map((item) => item.short))}${sizes}`;
  return `${items.length} ${first.brand} ${first.category === "Beverages" ? "drinks" : "items"}${sizes}`;
}

function named(text: string): { kind: "items"; items: PublishedItem[] } | { kind: "half" } | { kind: "other" } {
  const folded = fold(text);
  const words = folded.split(" ").filter(Boolean);
  const last = words[words.length - 1] ?? "";
  const items = searchFeaturedItems(text);
  if (items.length === 0) {
    const before = words.slice(0, -1).join(" ");
    return before && PACKAGES.some((p) => p !== last && p.startsWith(last)) && named(before).kind === "items" ? { kind: "half" } : { kind: "other" };
  }
  if (words.length > 1 && last.length < 3) return { kind: "half" };
  if (PACKAGES.includes(last) || last === "can") return named(words.slice(0, -1).join(" "));
  const kinds = words.map((word, i) => read(word, i === words.length - 1));
  if (kinds.includes("half")) return { kind: "half" };
  // "Chicken meat" isn't canned vienna sausage.
  const onlyMeat = MEATS.test(folded) && !words.some((word, i) => kinds[i] === "name" && single(word) !== "meat");
  if (PHRASES.test(folded) || (kinds.includes("name") && !onlyMeat)) return { kind: "items", items };
  return HANGING.has(last) ? { kind: "half" } : { kind: "other" };
}

/** True while more typing hasn't changed the answer, so the shelf can hold still. */
export function sameAnswer(a: Answer, b: Answer): boolean {
  if (a.kind !== b.kind) return false;
  const ids = (x: Answer) => ("items" in x ? x.items.map((item) => item.id).join() : "") + ("asked" in x ? x.asked : "") + ("near" in x ? "near" : "");
  return ids(a) === ids(b);
}

/** Everything featured that matches, whatever size was asked for. For the list page, where a half word narrows the list. */
export function listFor(query: string): PublishedItem[] {
  const folded = fold(query);
  if (folded.split(" ").some((word) => BLEACH.test(word) || (word.length > 1 && "bleach".startsWith(word))) && !TOILET.test(folded)) return [];
  const exact = searchFeaturedItems(query);
  return exact.length > 0 ? exact : searchFeaturedItems(query.replace(SIZE.test(query) ? SIZE : HALF_SIZE, " "));
}

/**
 * How long a pause means they've stopped. A match is answered quickly. A question waits longer, and longest while
 * the word is short or could still grow into one of ours, so "cal" waits for "calrose" and "water" for "watermelon".
 */
export function pauseFor(typed: string): number {
  if (typed.length < 3) return 900;
  if (answerTo(typed).kind !== "question" && listFor(typed).length > 0) return 320;
  const last = fold(typed).split(" ").pop() ?? "";
  return last.length < 5 || [...KNOWN].some((known) => known !== last && known.startsWith(last)) ? 900 : 500;
}

/** Groups drawn standing together, smallest first. */
const TOGETHER: [picture: string, ids: string[]][] = [
  ["mix-vienna", ["armour-vienna-original", "armour-vienna-chicken"]],
  ["mix-luncheon", ["armour-treet", "armour-premium-luncheon"]],
  ["mix-tallboy", ["arizona-fruit-punch", "arizona-watermelon", "arizona-mucho-mango"]],
  ["mix-arizona", PUBLISHED_ITEMS.filter((item) => item.brand === "AriZona").map((item) => item.id)],
  ["mix-armour", PUBLISHED_ITEMS.filter((item) => item.brand === "Armour").map((item) => item.id)],
];

/** The drawing to stand in the gap: one item, or the group the words mean. */
export function pictureFor(items: PublishedItem[]): string | null {
  const [first] = items;
  if (!first) return null;
  if (items.length === 1) return first.id;
  return TOGETHER.find(([, ids]) => items.every((item) => ids.includes(item.id)))?.[0] ?? first.id;
}
