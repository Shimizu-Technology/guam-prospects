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
const UNIT = Object.keys(UNITS).sort((a, b) => b.length - a.length).map((unit) => (unit === "%" ? unit : `${unit}s?`)).join("|");
const NUMBER = "\\d+(?:\\.\\d+)?";
const SIZE = new RegExp(`(?<![\\p{L}\\d.])(${NUMBER})(?:\\s*([/x-])\\s*(${NUMBER}))?(?:\\s*-?\\s*(${UNIT}))?(?![\\p{L}\\d%])`, "giu");

export interface Size {
  typed: string;
  /** "16/20", "12x16", "5x5": both numbers have to be there, as a pair. */
  pair?: [string, string];
  n: number;
  unit?: string;
}

const plain = (text: string) => text.toLowerCase().replace(/×/g, "x").replace(/[–—]/g, "-").replace(/"/g, " in ");
const unitOf = (typed?: string) => typed && (typed in UNITS ? typed : typed.replace(/s$/, ""));

export function readSizes(text: string): { sizes: Size[]; rest: string } {
  const sizes: Size[] = [];
  const ready = plain(text)
    .replace(/\b(1\/2|half)( a)?[ -]gal(lon)?s?\b/g, "64 oz")
    .replace(/(?<!\d\s*)\bgallons?\b/g, "1 gallon")
    // Lean to fat, as it's said of ground beef: 80/20 is printed as 80%.
    .replace(/\b(\d\d)\/(\d\d)\b/g, (all, lean: string, fat: string) => (+lean + +fat === 100 ? `${lean}%` : all));
  const rest = ready.replace(SIZE, (all: string, a: string, sign?: string, b?: string, unit?: string) => {
    sizes.push({ typed: all.trim(), pair: sign && b ? [a, b] : undefined, n: +(b ?? a), unit: unitOf(unit) });
    return " ";
  });
  return { sizes, rest: rest.replace(/\s+/g, " ").trim() };
}

/** Does this item's printed name and pack really have that size? */
export function hasSize(printed: string, { pair, n, unit }: Size): boolean {
  const text = plain(printed).replace(/\s*([/x-])\s*(?=\d)/g, "$1");
  if (pair && !(unit && UNITS[unit]?.[0] === "count")) {
    const [a, b] = pair.map((part) => part.replace(".", "\\."));
    return new RegExp(`(?<![\\d.])${a}[/x-]${b}(?![\\d.])`).test(text);
  }
  const wanted = unit ? UNITS[unit] : undefined;
  // Runs like "8x5 lb", "50-60 ct" and "30 lb"
  const runs = [...text.matchAll(new RegExp(`(?<![\\p{L}\\d.])(${NUMBER}(?:[/x-]${NUMBER})*)\\s*(${UNIT})?(?![\\p{L}\\d])`, "giu"))].map(([, run = "", u]) => ({
    numbers: run.split(/[/x-]/).map(Number),
    range: /^[\d.]+-[\d.]+$/.test(run),
    times: run.includes("x"),
    unit: unitOf(u),
  }));
  if (!wanted || wanted[0] === "count" || wanted[0] === "share") {
    return runs.some(({ numbers, range }) => numbers.includes(n) || (range && n >= (numbers[0] ?? 0) && n <= (numbers[1] ?? 0)));
  }
  const near = (a: number, b: number) => Math.abs(a - b) < b * 0.012;
  return runs.some(({ numbers, range, times, unit: u }) => {
    const has = u ? UNITS[u] : undefined;
    if (!has || has[0] !== wanted[0]) return false;
    const want = n * wanted[1];
    if (range) return want >= (numbers[0] ?? 0) * has[1] && want <= (numbers[1] ?? 0) * has[1];
    // One pack, or the whole case: 8 packs of 5 lb is a 40 lb case.
    const each = numbers[numbers.length - 1] ?? 0;
    return near(each * has[1], want) || (times && near(numbers.reduce((all, one) => all * one, 1) * has[1], want));
  });
}
