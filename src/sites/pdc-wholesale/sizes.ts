/**
 * Sizes, read the way a buyer means them. "50 lb" isn't "500 lb", "16/20" isn't 16 of something,
 * and a 1 lb pack is the same as 16 oz.
 */
const UNITS: Record<string, [kind: "weight" | "volume" | "count" | "length" | "share", each: number]> = {
  oz: ["weight", 28.35], ounce: ["weight", 28.35], lb: ["weight", 453.6], pound: ["weight", 453.6], g: ["weight", 1], gram: ["weight", 1], kg: ["weight", 1000], kilo: ["weight", 1000],
  ml: ["volume", 1], l: ["volume", 1000], liter: ["volume", 1000], litre: ["volume", 1000], gal: ["volume", 3785], gallon: ["volume", 3785], quart: ["volume", 946], pint: ["volume", 473],
  ct: ["count", 1], count: ["count", 1], pk: ["count", 1], pack: ["count", 1], pc: ["count", 1], piece: ["count", 1], dozen: ["count", 1], case: ["count", 1],
  in: ["length", 1], inch: ["length", 1], "%": ["share", 1],
};
/** Longest first, so "10 lb" isn't 10 litres. */
const UNIT = Object.keys(UNITS).sort((a, b) => b.length - a.length).map((unit) => (unit === "%" ? unit : `${unit}s?`)).join("|");
const NUMBER = "\\d+(?:\\.\\d+)?";
const SIZE = new RegExp(`(?<![\\p{L}\\d.])(${NUMBER})(?:\\s*([/x-])\\s*(${NUMBER}))?(?:\\s*-?\\s*(${UNIT}))?(?![\\p{L}\\d%])`, "giu");

export interface Size {
  typed: string;
  /** "16/20", "12x16", "5x5": both numbers have to be there, as a pair. */
  pair?: [string, string];
  n: number;
  unit?: string;
  /** A bare number in front, which may only be how many they want. */
  maybe?: boolean;
  /** "40 lb case": the case is what weighs that. */
  whole?: boolean;
  /** "50 lb bag": a pack, never how much they want. */
  packed?: boolean;
  /** A weight said before the item, "40 lbs of ribeye", which may be how much they want. */
  order?: "of" | "first";
  /** 80/20 typed for ground beef that's printed as 80%. */
  ratio?: boolean;
  /** Never on a listing: "#10 can". */
  odd?: boolean;
}

export const hasUnit = ({ unit }: Size) => Boolean(unit && /weight|volume/.test(UNITS[unit]?.[0] ?? ""));

const plain = (text: string) => text.toLowerCase().replace(/(\d ?)(dz|doz)\b\.?/g, "$1dozen").replace(/(\d ?)(pcs)\b/g, "$1pc").replace(/(\d ?)(ltr|litres?|liters?)s?\b/g, "$1l").replace(/×/g, "x").replace(/[–—]/g, "-").replace(/"/g, " in ");
const unitOf = (typed?: string) => typed && (typed in UNITS ? typed : typed.replace(/s$/, ""));

export function readSizes(text: string): { sizes: Size[]; rest: string } {
  const sizes: Size[] = [];
  const ready = plain(text)
    .replace(/#\s?(\d+) cans?\b/g, (all) => {
      sizes.push({ typed: all, n: 0, odd: true });
      return " ";
    })
    .replace(/(\d)\s?#/g, "$1 lb")
    .replace(/\b(1\/2|half)( a)?[ -]gal(lon)?s?\b/g, "64 oz")
    .replace(/(?<!\d\s*)\bgallons?\b/g, "1 gallon")
    // Lean to fat, as it's said of ground beef: 80/20 is printed as 80%.
    .replace(/\b(\d\d)\/(\d\d)\b/g, (all, lean: string, fat: string) => (+lean + +fat === 100 ? `${lean}/${fat}%` : all));
  const rest = ready.replace(SIZE, (all: string, a: string, sign?: string, b?: string, unit?: string) => {
    if (unit === "%" && sign === "/") sizes.push({ typed: `${a}/${b}`, n: +a, unit, ratio: true });
    else sizes.push({ typed: all.trim(), pair: sign && b ? [a, b] : undefined, n: +(b ?? a), unit: unitOf(unit) });
    return " ";
  });
  return { sizes, rest: rest.replace(/\s+/g, " ").trim() };
}

type Run = { numbers: number[]; range: boolean; times: boolean; unit?: string };
/** "8x5 lb", "50-60 ct", "16/20", "30 lb" */
const runsOf = (text: string): Run[] =>
  [...text.matchAll(new RegExp(`(?<![\\p{L}\\d.])(${NUMBER}(?:[/x-]${NUMBER})*)\\s*(${UNIT})?(?![\\p{L}\\d])`, "giu"))].map(([, run = "", unit]) => ({
    numbers: run.split(/[/x-]/).map(Number),
    range: /^[\d.]+-[\d.]+$/.test(run),
    times: run.includes("x"),
    unit: unitOf(unit),
  }));

/**
 * Does this item's printed name and pack really have that size? "each" is one pack (or a count), and
 * "total" is only what the whole case adds up to: 8 packs of 5 lb is a 40 lb case.
 */
export function hasSize(printed: string, { pair, n, unit, odd }: Size): "each" | "total" | undefined {
  if (odd) return undefined;
  const text = plain(printed).replace(/(?<=\d)-(?=[a-z])/g, " ").replace(/(?<=\d)\s*([/x-])\s*(?=\d)/g, "$1");
  const runs = runsOf(text);
  const wanted = unit ? UNITS[unit] : undefined;
  const measured = wanted && /weight|volume/.test(wanted[0]);
  const near = (a: number, b: number) => Math.abs(a - b) <= b * 0.012;
  const same = (value: number, printedUnit?: string) => {
    const has = printedUnit ? UNITS[printedUnit] : undefined;
    return Boolean(has && wanted && has[0] === wanted[0] && near(value * has[1], n * wanted[1]));
  };
  if (pair) {
    const [a, b] = pair.map(Number);
    return runs.some(({ numbers, unit: u }) => numbers.length > 1 && numbers.some((one, i) => one === a && (measured ? same(numbers[i + 1] ?? 0, u) : numbers[i + 1] === b))) ? "each" : undefined;
  }
  if (!wanted) {
    // A bare number is a count, or part of a name. It's never a weight.
    return runs.some(({ numbers, range, times, unit: u }) => {
      if (range) return !measuredUnit(u) && n >= (numbers[0] ?? 0) && n <= (numbers[1] ?? 0);
      return measuredUnit(u) ? times && numbers.slice(0, -1).includes(n) : numbers.includes(n);
    })
      ? "each"
      : undefined;
  }
  if (!measured) {
    if (wanted[0] === "share") return runs.some(({ numbers, unit: u }) => u === "%" && numbers.includes(n)) ? "each" : undefined;
    if (wanted[0] === "length") return undefined;
    return runs.some(({ numbers, range, times, unit: u }) => {
      if (unit === "dozen" || u === "dozen") return unit === u && numbers.includes(n);
      if (range) return !measuredUnit(u) && n >= (numbers[0] ?? 0) && n <= (numbers[1] ?? 0);
      return measuredUnit(u) ? times && numbers.slice(0, -1).includes(n) : u !== "%" && numbers.includes(n);
    })
      ? "each"
      : undefined;
  }
  const each = runs.some(({ numbers, range, unit: u }) => {
    const has = u ? UNITS[u] : undefined;
    if (range && has?.[0] === wanted[0]) return n * wanted[1] >= (numbers[0] ?? 0) * has[1] && n * wanted[1] <= (numbers[1] ?? 0) * has[1];
    return same(numbers[numbers.length - 1] ?? 0, u);
  });
  if (each) return "each";
  return runs.some(({ numbers, times, unit: u }) => times && same(numbers.reduce((all, one) => all * one, 1), u)) ? "total" : undefined;
}

const measuredUnit = (unit?: string) => Boolean(unit && /weight|volume/.test(UNITS[unit]?.[0] ?? ""));
