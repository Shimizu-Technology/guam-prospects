import { type PublishedItem } from "./data.ts";

/**
 * Reads a size, a pack or a count out of a line, only to find the right item: "20-fl-oz", "6 pack", "3 cases".
 * Every other number (a price, a range, a fraction, a date) is left alone. Nothing read here goes into a message.
 */
export interface Amount {
  kind: "size" | "pack" | "count";
  n: number;
  unit?: string;
  holder?: string;
}

const WORDS = "one two three four five six seven eight nine ten eleven twelve".split(" ");
const N = String.raw`(?<![\w.#$@/–-])(\d+(?:\.\d+)?|${WORDS.join("|")})\s*-?\s*`;
const UNITS: [pattern: string, unit: string][] = [
  [String.raw`(?:fl\.?[\s-]*|fluid[\s-]+)?(?:ozs?|ounces?)`, "oz"],
  ["ml|milliliters?", "ml"],
  ["gallons?|gals?", "gal"],
  ["lbs?|pounds?|kgs?|kilos?", "lb"],
];
const HOLDER = "cans?|tins?|bottles?|btls?";
/** Whatever they count it by. None of these is a size. */
const COUNTED = "cases?|c/s|cs|cse|ctns?|cartons?|dozens?|doz|dzn?|bxs?|box(?:es)?|plts?|pallets?|skids?|crates?|flats?|trays?|sks?|sacks?|bundles?|bdls?|units?|ea|each|layers?|rows?|drums?";
const PATTERN = new RegExp(`${N}(?:(?:${UNITS.map(([unit]) => `(${unit})`).join("|")})\\b\\.?(?:[\\s-]*(${HOLDER})\\b)?|(packs?|pks?|packets?)\\b|(${HOLDER}|${COUNTED})\\b)(?:\\s+of\\b)?`, "gi");
const holderOf = (text?: string) => (text ? (/^b(?:ot|tl)/i.test(text) ? "bottle" : /^(?:can|tin)/i.test(text) ? "can" : undefined) : undefined);

/** An amount where they wrote it. */
export interface AmountAt {
  amount: Amount;
  start: number;
  end: number;
}
/** Stands in for the letters an amount took, so every other word keeps its place in the line. */
export const TAKEN = "\u0001";

export function takeAmounts(typed: string): { found: AmountAt[]; rest: string } {
  const found: AmountAt[] = [];
  const rest = typed.replace(PATTERN, (words: string, number: string, ...groups: unknown[]) => {
    const [oz, ml, gal, lb, sizeHolder, pack, holder, start] = groups as [string?, string?, string?, string?, string?, string?, string?, number?];
    const n = WORDS.indexOf(number.toLowerCase()) + 1 || Number(number);
    const unit = [oz, ml, gal, lb].findIndex(Boolean);
    const amount: Amount = unit >= 0 ? { kind: "size", n, unit: UNITS[unit]?.[1], holder: holderOf(sizeHolder) } : pack ? { kind: "pack", n } : { kind: "count", n, holder: holderOf(holder) };
    found.push({ amount, start: start ?? 0, end: (start ?? 0) + words.length });
    return TAKEN.repeat(words.length);
  });
  return { found, rest };
}

/** What each package is, for checking a size against it. The labels give milliliters as well. */
const PACKAGE: Record<string, { holder: string; oz?: number; ml?: number; pack?: number }> = {
  "armour-treet": { holder: "can" },
  "armour-premium-luncheon": { holder: "can" },
  "armour-beef-stew": { holder: "can" },
  "armour-potted-meat": { holder: "can" },
  "armour-vienna-original": { holder: "can", pack: 6 },
  "armour-vienna-chicken": { holder: "can", pack: 6 },
  "arizona-fruit-punch": { holder: "bottle", oz: 20, ml: 591 },
  "arizona-watermelon": { holder: "bottle", oz: 20, ml: 591 },
  "arizona-mucho-mango": { holder: "bottle", oz: 20, ml: 591 },
  "arizona-golden-bear": { holder: "can", oz: 22 },
  "clorox-toilet-bowl-bleach": { holder: "bottle", oz: 24, ml: 709 },
};

/** Whether this could be the package they wrote. So many cases or cans of it isn't another size. */
export function agrees(item: PublishedItem, { kind, n, unit, holder }: Amount): boolean {
  const own = PACKAGE[item.id];
  if (!own || (holder && holder !== own.holder)) return false;
  return kind === "count" || n === (kind === "pack" ? own.pack : unit === "oz" ? own.oz : unit === "ml" ? own.ml : undefined);
}

const HELD_IN: [words: string[], own: (own: { holder: string; pack?: number }) => boolean][] = [
  [["can", "cans", "canned", "tin", "tins"], (own) => own.holder === "can"],
  [["bottle", "bottles", "bottled", "btl", "btls"], (own) => own.holder === "bottle"],
  [["pack", "packs"], (own) => own.pack !== undefined],
];
/** "No cans", "no bottles": which items come that way. Undefined for any other word. */
export function comesIn(word: string | undefined): ((item: PublishedItem) => boolean) | undefined {
  const [, test] = HELD_IN.find(([words]) => word !== undefined && words.includes(word)) ?? [];
  return test && ((item) => { const own = PACKAGE[item.id]; return own !== undefined && test(own); });
}
