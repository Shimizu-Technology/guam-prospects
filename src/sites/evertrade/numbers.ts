/**
 * Numbers ruled out: "no 3 compartment", "not 12-14 oz", "without the 9x9", "no 6 inch deep".
 * Each is carried beside the words that are ruled out, spelled in letters, so nothing can read it as a number asked for.
 */
export type Unit = "oz" | "in" | "mm" | "gal" | "compartment" | "count" | "mic" | "mil" | "ply" | "lb" | "ft" | "#" | "x" | "" | "/";
export interface Refused {
  unit: Unit;
  lo: number;
  hi: number;
  /** "9x9" or "1/2", when it isn't one number. */
  as?: string;
}

const UNITS: Unit[] = ["oz", "in", "mm", "gal", "compartment", "count", "mic", "mil", "ply", "lb", "ft", "#", "x", "", "/"];
const LETTERS = "0123456789.x/~";
const MARK = "zqz";
const letter = (at: number) => String.fromCharCode(97 + at);
const spell = ({ unit, lo, hi, as }: Refused) => MARK + letter(UNITS.indexOf(unit)) + [...(as ?? `${lo}~${hi}`)].map((c) => letter(LETTERS.indexOf(c))).join("");
/** The number a word stands for, or null when it's only a word. */
export function refusedIn(word: string): Refused | null {
  if (!word.startsWith(MARK)) return null;
  const unit = UNITS[word.charCodeAt(3) - 97]!;
  const said = [...word.slice(4)].map((c) => LETTERS[c.charCodeAt(0) - 97]).join("");
  if (unit === "x" || unit === "/") return { unit, lo: 0, hi: 0, as: said };
  const [lo, hi] = said.split("~").map(Number) as [number, number];
  return { unit, lo, hi };
}
/** How it reads in a heading: "3 compartments", "12–14 oz", "9 × 9". */
export function sayRefused({ unit, lo, hi, as }: Refused): string {
  if (as) return unit === "/" ? `${{ "1/2": "½", "1/3": "⅓", "2/3": "⅔", "1/4": "¼", "1/6": "⅙", "1/9": "⅑" }[as] ?? as} size` : as.replace(/x/g, " × ");
  if (unit === "compartment" && lo === 2 && hi === 9) return "dividers";
  const one = (value: number) => {
    const cut = Object.keys(FRACTION).find((key) => Math.abs(FRACTION[key]! - (value % 1)) < 0.002);
    return cut ? `${Math.floor(value) || ""}${cut}` : value.toLocaleString("en-US");
  };
  const n = lo === hi ? one(lo) : `${one(lo)}–${one(hi)}`;
  return unit === "#" ? `#${n}` : unit === "in" ? `${n}″` : unit === "compartment" ? `${n} compartment${n === "1" ? "" : "s"}` : `${n} ${unit}`.trim();
}

const PARTS: Record<string, string | undefined> = { half: "1/2", third: "1/3", quarter: "1/4", sixth: "1/6", ninth: "1/9" };
const FRACTION: Record<string, number> = { "½": 1 / 2, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 1 / 4, "¾": 3 / 4, "⅙": 1 / 6, "⅑": 1 / 9, "⅜": 3 / 8, "⅞": 7 / 8, "⅛": 1 / 8 };
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const PLAIN = "\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?(?:[ -][1-8]\\/[2-9]\\d?(?!\\d))?(?:\\s?[½⅓⅔¼¾⅙⅑⅜⅞⅛])?|\\.\\d+|[½⅓⅔¼¾⅙⅑⅜⅞⅛]";
const VALUE = `(?:[1-8]\\/[2-9](?!\\d)|${PLAIN}|(?:one|two|three|four|five|six|single|double|triple)(?=[\\s-]+(?:comp|compartment|section|division|divider)s?\\b)|(?:half|third|quarter|sixth|ninth)\\b)`;
const UNIT = "(?:fl\\.? ?)?(?:oz|ounces?|gal(?:lon)?s?|mm|millimet(?:er|re)s?|inch(?:es)?|in(?![a-z]|\\s+(?:stock|a|the|white|black|red|green|blue)\\b)|[\"″”“]|''|lbs?|pounds?|ft|feet|foot|mic(?:ron)?s?|mils?|ply|compartments?|compts?|comps?|c(?!s|\\w)|sections?|divisions?|dividers?|count|(?:ea|each|ct|pcs?)(?: (?:packs?|cases?|cs|box(?:es)?))|ct|pcs?|pieces?|packs?|pk|sheets?|rolls?(?=\\s*(?:$|[,;.!)\\n]|(?:per|a|please)\\b))|(?:per|\\/|a) ?(?:case|cs|box|bx|pack)|deep)(?![a-z])";
const ONE = new RegExp(`^\\s*(#\\s?)?(${VALUE})(?:\\s*(?:x|×|by)\\s*(${VALUE})(?:\\s*["″”]?\\s*(?:x|×|by)\\s*(${VALUE}))?|\\s*(?:${UNIT})?\\s*(?:-|–|—|to|thru|through)\\s*(${VALUE}))?(?!\\d)(?:\\s*-?\\s*(${UNIT}))?`, "i");
/** "No 2 cases" and "not 5 pm" are about how many and when. */
const NOT_A_SIZE = /^\s*-?\s*(?:cases?|cs|cartons?|ctns?|dozens?|doz|dz|boxes|bags?|rolls?|sleeves?|bundles?|tubes?|people|guests?|pax|persons?|days?|weeks?|hours?|minutes?|[ap]\.?m\b|%|\$|-?[a-z]*\d|:\d|\w*-\d)/i;

const amount = (text: string): number => {
  const word = text.trim().toLowerCase();
  const said = { single: 1, double: 2, triple: 3 }[word] ?? WORDS.indexOf(word);
  if (said > 0) return said;
  const [, whole = "", part = ""] = /^([\d.,]*)\s*[ -]?\s*(\S*)$/.exec(word.replace(/^([1-8]\/[2-9]\d?)$/, " $1").trim()) ?? [];
  const cut = /^([1-8])\/(\d+)$/.exec(word) ?? /^([1-8])\/(\d+)$/.exec(part);
  if (/^[1-8]\/\d+$/.test(word)) return Number(cut![1]) / Number(cut![2]);
  return Number(whole.replace(/,/g, "") || 0) + (cut ? Number(cut[1]) / Number(cut[2]) : (FRACTION[part] ?? 0));
};
const unitOf = (typed: string | undefined): Unit | undefined => {
  if (!typed) return undefined;
  const word = typed.toLowerCase().replace(/^fl\.? ?/, "");
  return /^o/.test(word) ? "oz" : /^gal/.test(word) ? "gal" : /^(?:mm|millimet)/.test(word) ? "mm" : /^mic/.test(word) ? "mic" : /^mil/.test(word) ? "mil" : /^(?:in|["″”“']|deep)/.test(word) ? "in" : /^(?:lb|pound)/.test(word) ? "lb" : /^f/.test(word) ? "ft" : /^ply/.test(word) ? "ply" : /^(?:comp|sec|div|c$)/.test(word) ? "compartment" : "count";
};

interface Spec {
  length: number;
  all: Refused[];
}
interface Bit {
  number: boolean;
  from: string;
  sides?: string;
  to?: string;
  unit?: Unit;
}
/** The numbers at the start of what follows a "no": one, a range, or several that share a unit. Null when it's no size. */
export function numbersAt(text: string, pans: boolean): Spec | null {
  let at = 0;
  const bits: Bit[] = [];
  const take = (from: number): number | null => {
    const hit = ONE.exec(text.slice(from));
    if (!hit) return null;
    const [all, mark, first, second, third, to, unit] = hit;
    if (!unit && /^[a-z]/i.test(text.slice(from + all.length))) return null;
    if (!unit && NOT_A_SIZE.test(text.slice(from + all.length))) return null;
    if (!unit && !second && !to && /^[a-z]/i.test(first!) && !(pans && PARTS[first!.toLowerCase()])) return null;
    bits.push({ number: Boolean(mark), from: first!, sides: second && [first, second, third].filter(Boolean).map((n) => amount(n!)).join("x"), to, unit: unitOf(unit) });
    return from + all.length;
  };
  const end = take(0);
  if (end === null) return null;
  at = end;
  for (;;) {
    const rest = text.slice(at);
    const joint = /^\s*(?:,\s*)?(?:or|nor)\s+(?:(?:no|not|the|any)\s+)*|^\s*\/\s*(?=\d)|^\s*,\s*(?=(?:[\d./½⅓⅔¼¾⅙⅑⅜⅞⅛\s"″,x×-]|oz|ounces?|in|inch|mm|gal|gallons?|comp|compartment)*\b(?:or|nor|and)\s+(?:no\s+|not\s+)?[\d½⅓⅔¼¾])/i.exec(rest) ?? /^\s*(?:and|&)\s*(?:(?:no|not|the|any)\s+)*(?=\S)/i.exec(rest);
    if (!joint) break;
    const both = /^\s*(?:and|&)/i.test(joint[0]) && !/\b(?:no|not)\b/i.test(joint[0]);
    const had = bits.length;
    const next = take(at + joint[0].length);
    if (next === null) break;
    // "No 12 and 16 oz" is both. "No 12 oz and 16 oz lids" goes on to the next thing.
    if (both && bits[had - 1]!.unit && !/^\s*(?:$|[,;.!)\n]|(?:please|ones?|either|for)\b)/i.test(text.slice(next))) {
      bits.length = had;
      break;
    }
    at = next;
  }
  // A list says its unit once, at the end or the start.
  for (let i = bits.length - 2; i >= 0; i -= 1) bits[i]!.unit ??= bits[i + 1]!.unit;
  for (let i = 1; i < bits.length; i += 1) bits[i]!.unit ??= bits[i - 1]!.unit;
  const all = bits.map((bit): Refused => {
    if (bit.sides) return { unit: "x", lo: 0, hi: 0, as: bit.sides };
    const part = PARTS[bit.from.toLowerCase()];
    if (part && pans) return { unit: "/", lo: 0, hi: 0, as: part };
    if (!bit.unit && !bit.to && pans && /^(?:[1-8]\/[2-9]|[½⅓⅔¼⅙⅑])$/.test(bit.from)) return { unit: "/", lo: 0, hi: 0, as: bit.from.replace(/[½⅓⅔¼⅙⅑]/, (c) => ({ "½": "1/2", "⅓": "1/3", "⅔": "2/3", "¼": "1/4", "⅙": "1/6", "⅑": "1/9" })[c]!) };
    const round = (n: number) => Math.round(n * 1000) / 1000;
    const [lo, hi] = [round(amount(bit.from)), round(amount(bit.to ?? bit.from))];
    return { unit: bit.number ? "#" : (bit.unit ?? ""), lo: Math.min(lo, hi), hi: Math.max(lo, hi) };
  });
  return { length: at, all };
}
export const spelled = (all: Refused[]) => all.map(spell);
/** Any box with a wall in it. */
export const DIVIDED = spell({ unit: "compartment", lo: 2, hi: 9 });

/** Every way to say "no" before a number. */
export const NO_NUMBER = /(?:\b(?:but|with|and|that|which|that's|that are|which are|that is) )?\b(?:no|not|non|without|with out|w\/o|except(?: for)?|excluding|exclude|minus|omit(?:ting)?|skip(?:ping)?|avoid(?:ing)?|leave out|leaving out|keep out|other than|instead of|rather than|apart from|aside from|besides|anything but|everything but|all but|nothing(?: with| in| that has| that's)?|(?:do not|don'?t) (?:want|need|send|include|like|use)(?: any)?|aren'?t|isn'?t|zero|sans|(?:do not|don'?t|doesn'?t) have(?: any)?)(?:\s+|-)(?:(?:the|a|an|any|your|my|of|in|with|for|size|sized|is|are)\s+)*(?=[#\d.½⅓⅔¼¾⅙⅑⅜⅞⅛]|(?:half|third|quarter|sixth|ninth)\b|(?:one|two|three|four|five|six|single|double|triple)[\s-]+(?:comp|compartment|section|division|divider)s?\b)/gi;
/** And after one: "3 compartment not needed". */
export const AFTER_NUMBER = new RegExp(`(?<![\\w.#/×-])((?:${VALUE})(?:\\s*(?:x|×|-|–|to)\\s*(?:${VALUE}))?\\s*-?\\s*(?:${UNIT})?)(?: ones?| boxes| cups| size)?(?: is| are)? (?:not (?:needed|necessary|required|wanted|ok|okay|allowed|accepted|welcome)|a no[- ]go|no good|won'?t work|(?:does|do)(?: not|n'?t) work)\\b`, "gi");
export const NO_WALLS = /\b(?:no|without|w\/o|not|non)[\s-]+(?:any\s+)?(?:compartments?|dividers?|divisions?|sections?|divided|compartmented|walls?)\b|\bundivided\b/gi;
