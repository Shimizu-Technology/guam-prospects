/* Pack sizes, as they're typed and as they're printed. */

const UNITS: [RegExp, string][] = [
  [/^gal/, "gal"],
  [/^(?:fl ?)?o(?:z|unce)/, "oz"],
  [/^(?:l$|lit)/, "L"],
  [/^ml|^milli/, "mL"],
  [/^q/, "qt"],
  [/^pint/, "pt"],
  [/^(?:lb|pound)/, "lb"],
  [/^k/, "kg"],
  [/^(?:in|")/, "in."],
];
const unitOf = (text: string) => UNITS.find(([words]) => words.test(text.toLowerCase()))![1];
const N = String.raw`(\d+(?:\.\d+)?|\.\d+)`;
const UNIT = String.raw`(gallons?|gals?|(?:fl\.? ?)?(?:ounces?|oz)|millilit(?:er|re)s?|ml|lit(?:er|re)s?|l|quarts?|qts?(?!\s*-?\s*\d)|pints?|lbs?|pounds?|kgs?|kilos?)(?![a-z])`;
const TIMES = String.raw`\s*(?:x|×|\*|/|by|-)\s*`;
const THING = String.raw`(rolls?|wipes?|canisters?|towels?|per (?:pack|case|box)|(?:in|to) a pack|-?\s*packs?|pk|ct|count)`;

/** A size as it's typed or printed. Count, amount and unit all have to agree with a pack. */
export interface Size {
  /** Put the way the page writes one. */
  says: string;
  count?: number;
  each?: number;
  unit?: string;
  /** "12 rolls of 56 wipes" */
  things?: [n: number, thing: string][];
}

/** The size in some text, and the text without it. */
export function sized(text: string): { size?: Size; rest: string } {
  const take = (pattern: string, make: (m: string[]) => Size) => {
    const m = new RegExp(pattern, "i").exec(text);
    return m && { size: make(m), rest: `${text.slice(0, m.index)} ${text.slice(m.index + m[0].length)}` };
  };
  const pack = (count: string, each: string, unit?: string): Size => ({
    says: `${+count} × ${+each}${unit ? ` ${unitOf(unit)}` : ""}`,
    count: +count,
    each: +each,
    unit: unit && unitOf(unit),
  });
  const inches = String.raw`\s*(?:"|”|in\b\.?|inch(?:es)?\b)`;
  const thing = (name: string) => (/pack|pk|case|box|ct|count/i.test(name) ? "pack" : name.toLowerCase().replace(/s$/, ""));
  return (
    take(`${N}(?:${inches})?${TIMES}${N}${inches}`, (m) => pack(m[1]!, m[2]!, "in")) ??
    take(`${N}${TIMES}${N}\\s*-?\\s*${UNIT}`, (m) => pack(m[1]!, m[2]!, m[3])) ??
    take(`${N}\\s*-?\\s*(?:packs?|pk|ct)\\s*(?:of\\s*|,\\s*)?${N}\\s*-?\\s*${UNIT}`, (m) => pack(m[1]!, m[2]!, m[3])) ??
    take(`${N}\\s*rolls?\\s*(?:of|x|,|and)?\\s*${N}\\s*(?:dry |disposable )?(?:wipes?|sheets?)?`, (m) => ({ says: `${m[1]} rolls of ${m[2]} wipes`, things: [[+m[1]!, "roll"], [+m[2]!, "wipe"]] })) ??
    take(`${N}\\s*-?\\s*${UNIT}`, (m) => ({ says: `${+m[1]!} ${unitOf(m[2]!)}`, each: +m[1]!, unit: unitOf(m[2]!) })) ??
    take(`(?<![\\d.-])${N}\\s*(?:x|×|\\*|by)\\s*${N}(?![\\d-])`, (m) => pack(m[1]!, m[2]!)) ??
    take(`(?<![\\d.-])(\\d+)\\s*(?:(?:empty|dry|blue|wet|reusable|disposable) )*${THING}\\b`, (m) => ({ says: m[0]!.trim(), things: [[+m[1]!, thing(m[2]!)]] })) ??
    // "oasis 2.5". Nothing here is numbered with a fraction but a size.
    take(`(?<![\\d.-])(\\d*\\.[1-9]\\d*)(?![\\d.-])`, (m) => ({ says: m[1]!, each: +m[1]! })) ?? { rest: text }
  );
}

/** Does a pack on the page agree with the size typed? */
export function fits(printed: string, want: Size): boolean {
  if (want.things) {
    const has = sized(printed).size;
    return want.things.every(([n, thing]) =>
      thing === "pack" || (thing === "towel" && /per pack/.test(printed)) ? n === (has?.count ?? has?.things?.[0]?.[0]) : !!has?.things?.some(([m, t]) => m === n && t === thing),
    );
  }
  const has = sized(printed).size;
  if (!has?.each) return false;
  const count = has.count ?? 1;
  if (want.unit && want.unit !== has.unit) return false;
  if (want.count === undefined) return has.unit !== "in." && (want.each === has.each || want.each === count * has.each);
  return want.count === count && want.each === has.each;
}
