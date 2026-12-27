/**
 * Pasted orders: "5 cases 9x9 clamshells, 2 cases gloves and 36 x 8455". Cuts the text where one thing ends and the
 * next begins, and tells how many from what size. The buyer's own words are never changed, only cut.
 */
export interface Known {
  /** A pair like 9x6 that something on the list measures. */
  pair: (pair: string) => boolean;
  code: (word: string) => boolean;
  /** A whole code as printed, however short: "132". */
  printed: (word: string) => boolean;
}

const UNIT = "(?:cases?|cs|cartons?|ctns?|dozens?|doz|dz|packs?|pks?|packages?|boxes|box|bxs?|bags?|rolls?|sleeves?|pcs?|pieces?|ct|counts?|bundles?|tubes?|each|ea|units?)";
const COUNT = "(?:\\d+(?:\\.\\d+)?|(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|twelve)(?=\\s)|half a)";
/** "2 cases of", but not "20 sleeves of 50" or "1,000 ct per case", which are packs. */
const BY_UNIT = new RegExp(`(?<![\\w.#/×-])(?<!\\d\\s*(?:x|×)\\s*)${COUNT}\\s*-?\\s*${UNIT}\\b(?!\\s*(?:/|per\\b|a case))(?:\\s+of\\b)?`, "gi");
const PACKED = /^\s*(?:of|x|×)?\s*(\d+)\s*(?:$|[,;)]|ct\b|pcs?\b|count|sheets(?!\s+[a-z])|per\b|\/(?![2-9]\b)|(?!\d|\s*(?:sheets|ft\b|feet|oz|ounce|in\b|inch|"|″|mm|gal|lb|x|×|\/|#))[a-z])/i;
const MEASURE = `(?:oz|ounces?|gal|gallons?|mm|lbs?|inch(?:es)?|in\\b|"|″)`;
/** "8, 12 and 16 oz": the sizes share the unit at the end. */
const LISTED = `\\d{1,2}(?:\\.\\d+)?(?:\\s*(?:,|\\band\\b|&|\\bor\\b)\\s*(?:and\\s+|or\\s+)?\\d{1,2}(?:\\.\\d+)?)+\\s*-?\\s*${MEASURE}(?![a-z])`;
export const LIST = new RegExp(`(?<![\\w.#/×-])${LISTED}`, "i");
const LIST_NEXT = new RegExp(`^\\s*(?:of\\s+)?${LISTED}`, "i");
const SIZE = `\\d+(?:\\.\\d+)?\\s*-?\\s*(?:oz|ounces?|gal|gallons?|mm|lbs?|#)\\b`;
/** "12 x 24oz", "6 x 1/6", "36 x 8455", "3x C-KC16", "4 x gloves". */
const TIMES = new RegExp(`(?<![\\w.#/×-])(?<!\\d\\s*(?:x|×)\\s*)(\\d+)\\s*(?:x|×)\\s*(?=(${LISTED}|${SIZE}|#\\d|\\d/\\d\\b|(?:[a-z]+-?)+\\d[\\w-]*|\\d{4,}\\b|[a-z]{3,}|\\d+(?:\\.\\d+)?\\s*-?\\s*(?:inch|in\\b|"|″)|\\d+\\s*(?:x|×)\\s*\\d+(?![\\d/])))`, "gi");
/** "KE-BHC99-3C x 4", "gloves x 10". */
const AFTER = /(?<=(?:^|\s)(?!(?:sleeves?|packs?|bags?|rolls?|boxes|box|cases?|ct|pcs?)\s)[\w().-]*[a-z][\w().-]*)\s+x\s*\d+(?=\s*(?:$|[,;\n]))/gi;
/** "10 C-KC16", "6 1/6 pans", "10 16oz cups". */
const BARE = new RegExp(`(?<![\\w.#/×-])\\d{1,3}\\s+(?=(${SIZE}|\\d+(?:x|×)\\d+|\\d{1,2}(?:\\.\\d+)?\\s*-?\\s*(?:inch|in\\b|"|″)|\\d/\\d\\s+(?!oz|ounce|in\\b|inch|"|″|x|×)|[a-z]+(?:-?[a-z\\d]+)*\\d[\\w-]*|\\d{4,}\\b))`, "gi");

interface Span {
  from: number;
  to: number;
}
/** Where the text says how many. */
export function amountsIn(text: string, known: Known): Span[] {
  const out: Span[] = [];
  const add = (from: number, length: number) => {
    if (!out.some((one) => from < one.to && one.from < from + length)) out.push({ from, to: from + length });
  };
  for (const hit of text.matchAll(BY_UNIT)) {
    const of = /\s+of$/i.exec(hit[0])?.[0] ?? "";
    const rest = `${of}${text.slice(hit.index + hit[0].length)}`;
    const pack = /^\s*(?:of|x|×)/i.test(rest) && !LIST_NEXT.test(rest) ? PACKED.exec(rest) : null;
    const word = /^\s*(?:of|x|×)\s*([\w-]+)/i.exec(rest)?.[1] ?? "";
    // "5 cases of 132" is five cases of code 132.
    const short = /cases?|cs|cartons?|ctns?/i.test(hit[0]) && /^\s*of\s+\d{3}\s*$/i.test(rest) && known.printed(word);
    if (!pack || short || (word.length > 3 && known.code(word))) add(hit.index, hit[0].length);
  }
  for (const hit of text.matchAll(TIMES)) {
    const [, n, next] = hit as unknown as [string, string, string];
    const inches = /^([\d.]+)\s*-?\s*(?:inch|in\b|"|″)/i.exec(next);
    // "9 x 6 inch" is a box. "6 x 10 inch tongs" is six of them.
    if (inches && (inches[1] === n || known.pair(`${n}x${inches[1]}`))) continue;
    // "9 x 9x3" is a box too. "10 x 9x9" is ten, and "4 x 12 x 18" is four when something measures 12 x 18.
    if (/^\d+\s*(?:x|×)\s*\d+$/i.test(next)) {
      const [a, b] = next.split(/x|×/i).map((one) => one.trim()) as [string, string];
      if (a === n || known.pair(`${n}x${a}`) || (a !== b && !known.pair(`${a}x${b}`))) continue;
    }
    if (/^\d{4,}$/.test(next) && !known.code(next)) continue;
    add(hit.index, hit[0].length);
  }
  for (const hit of text.matchAll(AFTER)) add(hit.index, hit[0].length);
  for (const hit of text.matchAll(BARE)) {
    const next = hit[1]!;
    const coded = /[a-z]\S*\d|^\d{4,}$/i.test(next) && !/^\d+(?:\.\d+)?\s*-?\s*(?:oz|ounce|gal|mm|lb|in|x)/i.test(next);
    if (coded && !known.code(next)) continue;
    // Mid-sentence, "12 16 oz" may be two sizes. At the start of a line it's how many.
    if (!coded && !/^[\s\-•*]*$/.test(text.slice(0, hit.index).split(/[,;\n]|\band\b|&|\+/i).at(-1)!.replace(/\b(?:hi|hello|i|we|need|want|please|get|me|send|order|can|have|like|would|to|also|quote|for|price|on|a)\b/gi, ""))) continue;
    if (!coded && /^\d+\s+\d+\s+\d/.test(text.slice(hit.index))) continue;
    add(hit.index, hit[0].length);
  }
  // "2x50 napkins 3x40 forks": before a name, and nothing measures that.
  const packs = [...text.matchAll(/(?<![\w.#/×-])(\d{1,2})\s*[x×]\s*(\d{2,4})(?=\s+(?!oz\b|ounce|mm\b|inch|in\b|gal|lbs?\b|x\b)[a-z]{3,})/gi)].filter(([, n, of]) => !known.pair(`${n}x${of}`) && Number(of) >= Math.max(20, Number(n) * 5) && (Number(of) % 5 === 0 || Number(of) % 12 === 0));
  for (const hit of packs) add(hit.index, hit[0].length);
  return out.sort((a, b) => a.from - b.from);
}
export const stripAmounts = (text: string, known: Known) => amountsIn(text, known).reduceRight((all, { from, to }) => `${all.slice(0, from)} ${all.slice(to)}`, text).replace(/[^\S\n]+/g, " ").trim();

export interface Cut extends Span {
  text: string;
  /** It says how many of its own. */
  counted: boolean;
}
/** A sentence ends, but not at "16 oz. Clear cups". */
const SENTENCE = /(?<!\b(?:oz|in|ct|no|lbs?|pk|cs|doz|gal|qt|pcs?|approx|st|mr|mrs|ms|dr))[.!?]+(?=\s+[A-Z])/g;
const JOIN = /\n|;|,(?!\d{3}(?!\d))|&|\+|\band\b(?! (?:up|over|above|more|bigger|larger|greater|under|below|less|smaller|down)\b)|\bplus\b|\balso\b|\bthen\b/gi;
/** Each thing asked for, as it was typed. */
export function cutsOf(raw: string, known: Known): Cut[] {
  const pieces: Span[] = [];
  let from = 0;
  const lists = [...raw.matchAll(new RegExp(LIST.source, "gi"))].map((hit) => ({ from: hit.index, to: hit.index + hit[0].length }));
  const joins = [...raw.matchAll(JOIN), ...(amountsIn(raw, known).length ? raw.matchAll(SENTENCE) : [])].sort((a, b) => a.index - b.index);
  for (const hit of joins) {
    if (lists.some((one) => one.from < hit.index && hit.index < one.to)) continue;
    pieces.push({ from, to: hit.index });
    from = hit.index + hit[0].length;
  }
  pieces.push({ from, to: raw.length });
  const out: Cut[] = [];
  for (const piece of pieces) {
    const text = raw.slice(piece.from, piece.to);
    const amounts = amountsIn(text, known);
    const first = amounts[0] ? text.slice(0, amounts[0].from).replace(/[^a-z0-9]/gi, "") : "";
    // "C-KC16 2 cases C-KC24 3 cases" says how many after each thing.
    const behind = first.length > 0 && amounts.length > 1 && !/[a-z0-9]/i.test(text.slice(amounts.at(-1)!.to));
    const at = amounts.length > 1 ? (behind ? amounts.slice(0, -1).map((one) => one.to) : amounts.map((one) => one.from)) : amounts[0] && first && /[a-z]{3}/i.test(text.slice(amounts[0].to)) ? [amounts[0].from] : [];
    let start = 0;
    for (const end of [...at.filter((n) => n > 0), text.length]) {
      const bit = text.slice(start, end);
      const lead = /^[\s\-•*]*(?:\d{1,2}[.)]\s+)?/.exec(bit)![0].length;
      const trimmed = bit.slice(lead).trimEnd();
      if (trimmed) out.push({ from: piece.from + start + lead, to: piece.from + start + lead + trimmed.length, text: trimmed, counted: amountsIn(trimmed, known).length > 0 });
      start = end;
    }
  }
  return out;
}
