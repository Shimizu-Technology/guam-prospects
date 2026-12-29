import type { Product } from "./data";

interface Printed {
  /** Grams, or millilitres for a syrup or sauce. */
  size: number;
  ground?: boolean;
}

const LB = 453.6;
/** Coffees sold more than one way, and what's printed on the bag in the photo. pictures.test.mjs checks it against pack-labels.json. */
const COFFEES: Record<string, Printed> = {
  "black-label": { size: LB, ground: true },
  "kona-fancy": { size: LB, ground: false },
  "jamaican-blue-mountain": { size: LB, ground: false },
};

/** What the photo shows that the listing leaves open, or nothing when the listing already says it. */
export const printedOn = (p: Pick<Product, "id" | "brand">): Printed | undefined => COFFEES[p.id] ?? (p.brand === "Torani" ? { size: p.id.endsWith("sauce") ? 1893 : 750 } : undefined);

const NUMBERS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const UNITS: [RegExp, number, number][] = [
  // The unit, then what one of it is by weight and by volume.
  [/^(?:lb|pound|#)/, LB, LB],
  [/^k/, 1000, 1000],
  [/^(?:fl|oz|ounce)/, 28.35, 29.57],
  [/^(?:ml|milli)/, 1, 1],
  [/^l/, 1000, 1000],
  [/^gal/, 3785, 3785],
  [/^g/, 1, 1],
];
const SIZE = new RegExp(`(?<![\\w.])(half|quarter|an?|${NUMBERS.join("|")}|\\d*\\.?\\d+)(?:\\s+an?|\\s+of\\s+an?)?[\\s-]*(lbs?|pounds?|pounders?|#|kgs?|kilos?|kilograms?|fl\\.?\\s*oz|oz|ounces?|mls?|millilit(?:er|re)s?|l|lit(?:er|re)s?|gal|gallons?|g|grams?)(?![a-z])`, "gi");

function sizesIn(q: string, liquid: boolean): number[] {
  return [...q.toLowerCase().matchAll(SIZE)].map(([, many = "", unit = ""]) => {
    const word = NUMBERS.indexOf(many);
    const count = many === "half" ? 0.5 : many === "quarter" ? 0.25 : /^an?$/.test(many) ? 1 : word >= 0 ? word : Number(many);
    const one = UNITS.find(([is]) => is.test(unit))!;
    return count * one[liquid ? 2 : 1];
  });
}

/** Whether the photo can stand beside the item for this search. Someone after 5 lb, or whole beans, isn't shown the 1 lb bag of ground. */
export function pictured(p: Pick<Product, "id" | "brand">, q: string): boolean {
  const is = printedOn(p);
  if (!is || q === "") return true;
  if (sizesIn(q, p.brand === "Torani").some((size) => Math.abs(size - is.size) > is.size * 0.03)) return false;
  if (is.ground === undefined) return true;
  return !(is.ground ? /\b(?:whole|beans?|unground)\b/i : /\b(?:pre)?-?(?:ground|grounds|grind)\b/i).test(q);
}
