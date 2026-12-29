import { isJapanese, lastCheck, refuses, search, type Found, type Result } from "./find";
import type { Subject } from "./lang";
import { LISTED, type Listed } from "./listed";
import { readings, romaji } from "./readings";

/** One spelling for capitals, hyphens and the two kinds of kana. */
function plain(text: string): string {
  return text.normalize("NFKC").toLowerCase().replaceAll("|", "").replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\s\-_/]+/g, " ").replace(/['’.]/g, "");
}
const JAPANESE = /[\u3041-\u309f\u3400-\u9fff々]/;

/** Every name on every card and in every word list, in kana and in our letters too. */
let names: { line: Listed; keys: string[]; sure: string[] }[] | undefined;
function listedNames() {
  if (names) return names;
  const read = new Map<string, string[]>();
  for (const [written, kana] of readings) {
    const [a, b] = [plain(written), plain(kana)];
    read.set(a, [...(read.get(a) ?? []), b]);
    read.set(b, [...(read.get(b) ?? []), a]);
  }
  names = LISTED.map((line) => {
    const own = [line.name, line.short, line.detail].flatMap((pair) => (pair ? [pair.en, pair.ja] : [])).flatMap((text) => [text, ...text.split(/[,、・()（）]|と(?=[^うろ])/)]);
    const spelled = (words: string[]) => {
      const keys = new Set(words.map((text) => plain(text).trim()).filter(Boolean));
      for (const key of [...keys]) for (const other of read.get(key) ?? []) keys.add(other);
      for (const key of [...keys]) if (/^[\u3041-\u309fー]+$/.test(key)) for (const latin of romaji(key)) keys.add(latin);
      return [...keys];
    };
    const words = [...own, ...(line.words ?? "").split(",")];
    return { line, keys: spelled([...words, ...(line.maybe ?? "").split(",")]), sure: spelled(words) };
  });
  return names;
}
/** The lines with a name, or a word of a name, that starts this way. */
export function startsWith(typed: string): Listed[] {
  // うd, おch: the phone hasn't made the next kana yet.
  const text = plain(typed).trimStart().replace(/(?<=[\u3041-\u309f\u3400-\u9fff々ー])[a-z]{1,3}$/, "").trimEnd();
  if (!text) return [];
  // Japanese is never shown a line that is only close.
  return listedNames().filter(({ keys, sure }) => (isJapanese(typed) ? sure : keys).some((key) => key.startsWith(text) || key.includes(` ${text}`))).map(({ line }) => line);
}

const AMOUNTS = /\d+(?:[.,/]\d+)?\s*(?:cs|cases?|bx|box(?:es)?|bgs?|bags?|packs?|pcs?|pieces?|ea|dz|dozen|kgs?|kilos?|lbs?|pounds?|oz|gal(?:lons?)?|btls?|bottles?|cans?|ケース|けーす|箱|袋|個|本|枚|パック|キロ|つ)?(?![a-z])/gi;
const ASKING = /\b(?:hi|hello|hey|please|pls|plz|can|could|you|u|we|i|id|me|us|need|want|like|to|order|get|send|some|more|of|and|also|plus|a|an|the|my|our|for|looking)\b|[\s,;:&+、。・!！.\n]|(?<=.)と$/gi;
/** What stands before the last word is only an amount, "please send", or an order that reads plainly. */
function before(head: string): Found[] | null {
  if (!isJapanese(head) && refuses(head)) return null;
  if (!head.normalize("NFKC").replace(AMOUNTS, " ").replace(ASKING, "")) return [];
  const read = search(head.replace(/[\s,;&+、。]+$|と$/g, ""));
  return read.exact && read.found.length && !read.no && !read.held && !read.also ? read.found : null;
}

/**
 * The search while they are still typing. The beginning of a listed name is a match, and nothing says that a word isn't known yet.
 * A no to something is a no at once: what it leaves is what `search` leaves.
 */
export function soFar(query: string): Result {
  const typed = query.trim();
  const read = search(query);
  const together = (rows: Found[], lines: Listed[], text?: string): Result => {
    const more = lines.filter((line) => !rows.some((one) => one.line.id === line.id)).map((line) => ({ line, subject: { line: line.id, ...(text ? { text } : {}) } as Subject }));
    const result: Result = { found: [...rows, ...more], other: read.other, exact: true };
    return isJapanese(typed) ? result : lastCheck(typed, result, true);
  };
  // お好み and パス look like a preference and a no until お好み焼き and パスタ are whole.
  if (isJapanese(typed) && (read.no || read.about || /\s[-–−]/.test(typed)) && !startsWith(typed).length) return read;
  // "-udon" is a no.
  const whole = /(?:^|\s)[-–−]/.test(typed) ? [] : startsWith(typed);
  // "No", "nor", "non": nori and noodles start this way. Nobody has turned anything down yet.
  if (whole.length) return together(read.exact && !read.no && !read.held ? read.found : [], whole);
  if (read.no || read.left || read.diet || read.alcohol || (!isJapanese(typed) && refuses(typed)) || typed.length > 300 || /\s[-–−](?=\S)/.test(typed)) return read;
  if (read.exact && read.found.length && !read.also) return read;
  // "2 cs udon, ri": the last word, or the last few.
  for (const cut of typed.matchAll(/[\s,;&+、。\n]+|(?<=[\u3041-\u9fffー])と|(?<=\d(?:ケース|箱|袋|個|本|枚|パック|キロ))/g)) {
    const [head, tail] = [typed.slice(0, cut.index), typed.slice(cut.index + cut[0].length)];
    if (tail.length < (JAPANESE.test(tail) ? 1 : 2)) continue;
    const lines = startsWith(tail);
    if (!lines.length) continue;
    const rows = before(head);
    if (rows) return together(rows.map((one) => ({ ...one, subject: { ...one.subject, text: typed } as Subject })), lines, typed);
  }
  return read;
}
