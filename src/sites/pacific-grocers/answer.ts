import { fold, searchItems } from "../../kit/search";
import { formatList, PUBLISHED_ITEMS, searchFeaturedItems, searchText, type PublishedItem } from "./data";

/** What the shelf can honestly say to the words on the tag. */
export type Answer =
  /** Not enough to go on: a half-written word, or one that needs the next word ("toilet"). */
  | { kind: "writing" }
  | { kind: "found"; items: PublishedItem[] }
  /** Three or more: a brand or a whole kind of thing, so no single item is the answer. */
  | { kind: "many"; items: PublishedItem[] }
  /** We've featured it, but not in the size they wrote. */
  | { kind: "size"; items: PublishedItem[]; what: string; featured: string; asked: string }
  | { kind: "question" };

const WRITING: Answer = { kind: "writing" };
const QUESTION: Answer = { kind: "question" };

/** Words that can stand for a featured item by themselves. Beef, chicken, lemon and bleach can't: they're only what's in it. */
const NAMES = ["armour", "arizona", "clorox", "treet", "vienna", "sausage", "stew", "punch", "watermelon", "mucho", "mango", "lemonade", "cleaner", "juice", "drink", "beverage", "meat", "nicklaus"];
const PHRASES = /\b(?:toilet bowl|toilet bleach|bowl bleach|golden bear|rain clean|tall boys?)\b/;
/** How many letters it takes before nothing else in a store starts the same way. */
const SURE: Record<string, number> = { armour: 4, arizona: 4, clorox: 4, vienna: 4, watermelon: 6, mucho: 4, lemonade: 6, sausage: 5, punch: 4, nicklaus: 4, beverage: 5 };
/** Nobody stops here. These wait for the next word instead of asking "Do you carry toilet?" */
const HANGING = new Set(["toilet", "fruit", "golden", "luncheon", "potted", "canned", "premium", "original", "tall", "jack", "rain", "household", "cold", "lite", "clean", "bowl", "boy"]);
const MEATS = /\b(?:beef|chicken|pork|ham|turkey|fish|crab|lamb)\b/;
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
  const wanted = sizeIn(typed);
  const size = wanted && !(wanted.unit === "pack" && wanted.count === 1) ? wanted : null;
  const what = (wanted ? typed.replace(SIZE, " ") : typed).replace(/\s+/g, " ").replace(/\b(?:in|of)\s*$/i, "").trim();
  if (!wanted && HALF_SIZE.test(typed) && named(typed.replace(HALF_SIZE, "")).kind === "items") return unsure;

  const found = named(what);
  if (found.kind === "half") return unsure;
  if (found.kind !== "items") return QUESTION;
  let items = found.items;
  if (size) {
    const same = items.filter((item) => {
      const own = sizeIn(item.unitShown);
      return own?.unit === size.unit && own.count === size.count;
    });
    if (same.length === 0) {
      const units = [...new Set(items.map((item) => `the ${item.unitShown === "Can" ? "single can" : item.unitShown}`))];
      return { kind: "size", items, what, featured: formatList(units), asked: size.say };
    }
    items = same;
  }
  return { kind: items.length > 2 ? "many" : "found", items };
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
  const ids = (x: Answer) => ("items" in x ? x.items.map((item) => item.id).join() : "") + ("asked" in x ? x.asked : "");
  return ids(a) === ids(b);
}

/** Everything featured that matches, whatever size was asked for. For the list page, where a half word narrows the list. */
export function listFor(query: string): PublishedItem[] {
  const exact = searchFeaturedItems(query);
  return exact.length > 0 || !SIZE.test(query) ? exact : searchFeaturedItems(query.replace(SIZE, " "));
}

/** The drawing to stand in the gap: one item, or a whole brand's when the words mean all of it. */
export function pictureFor(items: PublishedItem[]): string | null {
  const first = items[0];
  if (!first) return null;
  const all = PUBLISHED_ITEMS.filter((item) => item.brand === first.brand);
  return all.length > 2 && items.length === all.length && items.every((item) => item.brand === first.brand) ? `mix-${first.brand.toLowerCase()}` : first.id;
}
