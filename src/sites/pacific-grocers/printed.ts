/**
 * The sizes printed on each package we show, and every size a line asks for, whatever the unit and however it's spelled.
 * Only for deciding whether a photo may stand over the words. What Search says about a size is in `amounts`.
 */
export type Unit = "floz" | "ml" | "cl" | "dl" | "l" | "pt" | "qt" | "gal" | "g" | "kg" | "lb" | "mg";
export interface Size {
  /** Null when they name a unit and no number we can read: "a litre", "liter bottle". That's never what's printed. */
  n: number | null;
  /** "oz" alone is written for both kinds of ounce. */
  unit: Unit | "oz";
}

/** As it stands on the label in the photo. The canned meats aren't here: we list no size for them. */
export const PRINTED: Record<string, readonly { n: number; unit: Unit }[]> = {
  "arizona-fruit-punch": [{ n: 20, unit: "floz" }, { n: 591, unit: "ml" }],
  "arizona-watermelon": [{ n: 20, unit: "floz" }, { n: 591, unit: "ml" }],
  "arizona-mucho-mango": [{ n: 20, unit: "floz" }, { n: 591, unit: "ml" }],
  "arizona-golden-bear": [{ n: 22, unit: "floz" }],
  "clorox-toilet-bowl-bleach": [{ n: 24, unit: "floz" }, { n: 1.5, unit: "pt" }, { n: 709, unit: "ml" }],
};

/** British, American and short, with the slips people make. */
export const SPELLED: Record<Size["unit"], readonly string[]> = {
  floz: ["fl oz", "fl. oz.", "fl.oz.", "fl.oz", "floz", "fl-oz", "fl ozs", "fluid oz", "fluid ounce", "fluid ounces", "fl ounce", "fl ounces"],
  oz: ["oz", "oz.", "ozs", "ounce", "ounces"],
  ml: ["ml", "mls", "ml.", "milliliter", "milliliters", "millilitre", "millilitres", "mililiter", "mililiters", "mililitre", "mililitres"],
  cl: ["cl", "cls", "centiliter", "centiliters", "centilitre", "centilitres"],
  dl: ["dl", "deciliter", "deciliters", "decilitre", "decilitres"],
  l: ["l", "l.", "lt", "lts", "ltr", "ltrs", "lit", "liter", "liters", "litre", "litres", "litter", "litters", "litro", "litros"],
  pt: ["pt", "pts", "pint", "pints"],
  qt: ["qt", "qts", "quart", "quarts"],
  gal: ["gal", "gals", "gallon", "gallons", "galon", "galons"],
  g: ["g", "gm", "gms", "gr", "grm", "gram", "grams", "gramme", "grammes"],
  kg: ["kg", "kgs", "kilo", "kilos", "kilogram", "kilograms", "kilogramme", "kilogrammes"],
  lb: ["lb", "lbs", "lb.", "pound", "pounds"],
  mg: ["mg", "mgs", "milligram", "milligrams", "milligramme", "milligrammes"],
};

const literal = (text: string) => text.replace(/[.]/g, "\\.?").replace(/[ -]/g, "[\\s-]*");
const SPELLINGS = Object.entries(SPELLED)
  .flatMap(([unit, ways]) => ways.map((way) => [way, unit as Size["unit"]] as const))
  .sort(([a], [b]) => b.length - a.length);
const unitOf = (text: string) => SPELLINGS.find(([way]) => new RegExp(`^${literal(way)}$`).test(text))?.[1];
const UNIT = SPELLINGS.map(([way]) => literal(way)).join("|");

const UNDER_20 = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const PART: Record<string, number> = { half: 0.5, quarter: 0.25, third: 1 / 3 };
const WORD = `(?:(?:${TENS.join("|")})(?:[\\s-]+(?:${UNDER_20.slice(1, 10).join("|")}))?|${[...UNDER_20].reverse().join("|")})`;
const FIGURE = String.raw`(?:\d+[\s-]+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?|[.,]\d+)`;
const PARTS = String.raw`(?:(?:an?|one)[\s-]+)?(?:half|quarter|third)(?:[\s-]+(?:of[\s-]+)?an?)?`;
/** The unit right behind a number, in figures or words. */
const SIZED = new RegExp(String.raw`(?:(?<![\p{L}\d.,/])|(?<=\d\s*x))(?:(${FIGURE})|(${WORD})|(${PARTS}))[\s-]*(${UNIT})(?![\p{L}\d])`, "giu");
/** Spelled out and with no number: "a litre of fruit punch". Short ones ("l", "pt") and ounces are too often something else. */
const UNNUMBERED = /(?<!\p{L})(?:lit(?:er|re)s?|pints?|quarts?|gall?ons?|kilos?|kilogram(?:me)?s?|millilit(?:er|re)s?)(?!\p{L})/giu;

function worth(figure?: string, word?: string, part?: string): number {
  if (figure) {
    const [, whole = "0", top, bottom] = /^(?:(\d+)[\s-]+)?(\d+)\/(\d+)$/.exec(figure) ?? [];
    // "24/20 oz" and "12/20 oz" are cases of 24 and 12, 20 oz each.
    if (top && !(Number(top) < Number(bottom) && ["2", "3", "4", "5", "8", "16"].includes(bottom ?? ""))) return Number(bottom);
    return top ? Number(whole) + Number(top) / Number(bottom) : Number(figure.replace(",", "."));
  }
  if (word) return word.toLowerCase().split(/[\s-]+/).reduce((sum, each) => sum + (TENS.includes(each) ? (TENS.indexOf(each) + 2) * 10 : UNDER_20.indexOf(each)), 0);
  return PART[/half|quarter|third/i.exec(part ?? "")?.[0].toLowerCase() ?? ""] ?? Number.NaN;
}

/** Every size in a line, in the order they wrote them. */
export function sizesIn(typed: string): Size[] {
  // "1½ ℓ", "500㎖" and "1‑litre" with their plain letters, and "½" read as "1/2".
  const line = typed.replace(/(\d)(?=[½¼¾⅓⅔])/g, "$1 ").normalize("NFKC").replace(/\u2044/g, "/").replace(/[\u2010-\u2015\u2212]/g, "-").toLowerCase();
  const found: Size[] = [];
  const rest = line.replace(SIZED, (whole: string, figure: string | undefined, word: string | undefined, part: string | undefined, unit: string) => {
    const known = unitOf(unit);
    if (known) found.push({ n: worth(figure, word, part), unit: known });
    return " ".repeat(whole.length);
  });
  for (const [word] of rest.matchAll(UNNUMBERED)) {
    const unit = unitOf(word);
    if (unit) found.push({ n: null, unit });
  }
  return found;
}

/** Whether that size is on the package in this photo: the same number and the same unit, never one worked out from the other. */
export const isPrinted = (id: string, { n, unit }: Size): boolean => (PRINTED[id] ?? []).some((own) => own.n === n && (own.unit === unit || (unit === "oz" && own.unit === "floz")));
