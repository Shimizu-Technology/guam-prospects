import { refusals, ruledOut } from "../../kit/guard";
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
const UNITS: [RegExp, unit: string, weight: number, volume: number][] = [
  [/^(?:lb|pound|#)/, "lb", LB, LB],
  [/^k/, "kg", 1000, 1000],
  [/^(?:fl|oz|ounce)/, "oz", 28.35, 29.57],
  [/^(?:ml|milli)/, "ml", 1, 1],
  [/^l/, "liter", 1000, 1000],
  [/^gal/, "gallon", 3785, 3785],
  [/^g/, "gram", 1, 1],
];
const SIZE = new RegExp(`(?<![\\w.])(half|quarter|an?|${NUMBERS.join("|")}|\\d*\\.?\\d+)(?:\\s+an?|\\s+of\\s+an?)?[\\s-]*(lbs?|pounds?|pounders?|#|kgs?|kilos?|kilograms?|fl\\.?\\s*oz|oz|ounces?|mls?|millilit(?:er|re)s?|l|lit(?:er|re)s?|gal|gallons?|g|grams?)(?![a-z])`, "gi");

/** Every size in the text, the same way each time: "a pound" and "1-lb" are "1 lb". */
function sized(text: string, liquid: boolean): { text: string; sizes: { said: string; is: number }[] } {
  const sizes: { said: string; is: number }[] = [];
  const plain = text.toLowerCase().replace(SIZE, (_, many: string, unit: string) => {
    const word = NUMBERS.indexOf(many);
    const count = many === "half" ? 0.5 : many === "quarter" ? 0.25 : /^an?$/.test(many) ? 1 : word >= 0 ? word : Number(many);
    const [, name, weight, volume] = UNITS.find(([is]) => is.test(unit))!;
    const said = `${count} ${name}`;
    sizes.push({ said, is: count * (liquid ? volume : weight) });
    return said;
  });
  return { text: plain, sizes };
}

/** The few ways of saying it that the shared check for a no doesn't read. */
const inPlainWords = (q: string) =>
  q
    .replace(/[’]/g, "'")
    .replace(/\bpre-?ground\b/gi, "ground")
    .replace(/\bunground\b|\bwhole-?beans?\b/gi, "whole bean")
    .replace(/\b(?:sugar|zero)[\s-]+(?:free|sugar)\b/gi, "sugarfree")
    .replace(/\b(?:is|are|was)(?:n'?t| not)\b/gi, "not")
    .replace(/\bbesides\b|\baside from\b|\bapart from\b/gi, "except")
    .replace(/\s+(?:is |are )?(?:excluded|ruled out|not wanted|out)\b(?!\s+of)/gi, " no");

const close = (a: number, b: number) => Math.abs(a - b) <= b * 0.03;
const KINDS = { frappe: "frappe powder mix", coffee: "coffee", tea: "tea", smoothie: "smoothie", syrup: "" };

/**
 * Whether the photo can stand beside the item for this search. Someone after 5 lb, or whole beans, isn't shown the 1 lb bag of ground,
 * and neither is someone who said no to 1 lb, to ground, or to anything else the pack in the photo is.
 */
export function pictured(p: Pick<Product, "id" | "name" | "brand" | "group" | "layer" | "pack">, q: string): boolean {
  if (q.trim() === "") return true;
  const is = printedOn(p);
  const liquid = p.brand === "Torani";
  const { text, sizes } = sized(inPlainWords(q), liquid);
  const { refused } = refusals(text);
  const saidNo = (thing: string) => {
    const [only = []] = refusals(`no ${thing}`).refused;
    return only.length > 0 && refused.some((one) => only.every((w) => one.includes(w)));
  };

  const listing = is ? (liquid ? (p.id.endsWith("sauce") ? "jug" : "bottle") : "1 lb bag") : p.pack;
  const own = is?.size ?? sized(listing, liquid).sizes[0]?.is;
  const same = own === undefined ? [] : sizes.filter((one) => close(one.is, own)).map((one) => one.said);
  // "Never frozen" and "no beans" aren't about a brand called Frozen Bean.
  const brand = p.brand === "Frozen Bean" && !/frozen[\s-]*bean/i.test(q) ? "" : p.brand;
  const grind = is?.ground === undefined ? "" : is.ground ? "ground" : "whole beans";
  const pack = [inPlainWords(p.name), brand, p.group === p.brand ? "" : p.group, KINDS[p.layer], sized(listing, liquid).text, ...same, grind].filter(Boolean).join(", ");
  if (ruledOut(text, pack)) return false;
  if (!is) return true;

  if (sizes.some((one) => !close(one.is, is.size) && !saidNo(one.said))) return false;
  if (is.ground === undefined) return true;
  return is.ground ? !/\b(?:whole|beans?)\b/.test(text) || saidNo("whole beans") || saidNo("beans") || saidNo("whole") : !/\b(?:ground|grounds|grind)\b/.test(text) || saidNo("ground");
}
