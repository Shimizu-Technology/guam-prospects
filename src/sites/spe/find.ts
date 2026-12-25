import { LINES, type Line } from "./goods";

/** One product line a search landed on, and the buyer's word for it where that says more than the line's name. */
export interface Found {
  line: Line;
  word?: string;
}

const isKana = (text: string) => /^[\u3041-\u309fー]+$/.test(text);
const isJapanese = (text: string) => /[\u3041-\u30ff\u3400-\u9fff々]/.test(text);

/** Hiragana and katakana, full and half width, capitals and accents all read the same. */
function fold(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[éèê]/g, "e")
    .replace(/[ōóô]/g, "o")
    .replace(/[ūúû]/g, "u")
    .replace(/['’.]/g, "");
}
const BREAK = /[\s\-‐–—_/,、。・&+()（）]+/;
const tight = (text: string) => fold(text).split(BREAK).join("");

const FILLER = new Set(["a", "an", "and", "of", "the", "for", "some", "japanese", "japan", "wholesale", "bulk", "case", "cases"]);

/** Whole foods of their own that happen to start one of our words: an egg isn't an eggplant. */
const NOT_A_START = new Set(["egg", "gin", "ham", "ram", "rum", "cat", "car", "corn", "bread", "butter", "whisky", "milk", "sake", "beer", "wine"]);

function single(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(?:[sxz]|ch|sh|oe)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}
const split = (text: string) =>
  fold(text)
    .split(BREAK)
    .filter((word) => word && !FILLER.has(word))
    .map(single);

/** True when one letter added, dropped, changed or swapped with its neighbor turns one word into the other. */
function oneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const restA = a.slice(i);
  const restB = b.slice(i);
  return (
    restA.slice(1) === restB ||
    restA === restB.slice(1) ||
    restA.slice(1) === restB.slice(1) ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

interface Term {
  shown: string;
  whole: string;
  /** The words that name the thing: any word of a line's own name, but only the last of "rice vinegar". */
  heads: string[];
}
const INDEX = LINES.map((line) => {
  const names = [line.name.en, line.name.ja, line.short.en, line.short.ja];
  const terms: Term[] = [...names, ...line.words.split(",")].map((entry, i) => {
    const shown = entry.trim();
    const words = split(shown);
    return { shown, whole: single(tight(shown)), heads: i < names.length ? words : words.slice(-1) };
  });
  return { line, terms, named: names.map(tight).join(" ") };
});

type Test = (term: Term) => boolean;

/**
 * The closest kind of match wins, so "tea" never drags in every word that starts with it:
 * the word itself, then the start of one, then every word somewhere in the line, then the last
 * word ("santoku knife", 讃岐うどん) or any word that is a food by itself ("matcha powder"), then one wrong letter in a word of five or more.
 */
export function find(query: string): Found[] {
  const typed = query.trim();
  const words = split(typed);
  if (!typed) return LINES.map((line) => ({ line }));
  const whole = single(tight(typed));
  if (!whole) return [];
  const last = words.at(-1) ?? whole;

  /** `mine` keeps the buyer's own words. Otherwise the word they were heading for is used. */
  const pick = (test: Test, mine: boolean): Found[] =>
    INDEX.flatMap(({ line, terms, named }) => {
      const hit = terms.find(test);
      if (!hit) return [];
      const word = mine ? typed : hit.shown;
      return [{ line, word: named.includes(single(tight(word))) ? undefined : word }];
    });
  const has = (term: Term, word: string) => term.whole === word || term.heads.includes(word);

  const itself = pick((term) => term.whole === whole || (words.length === 1 && term.heads.includes(whole)), true);
  if (itself.length) return itself;

  const enough = isJapanese(whole) ? 1 : 2;
  if (whole.length >= enough && !NOT_A_START.has(whole)) {
    const start = pick((term) => term.whole.startsWith(whole) || term.heads.some((word) => word.startsWith(whole)), false);
    if (start.length) return start;
    if (isJapanese(whole) && !isKana(whole)) {
      const inside = pick((term) => term.whole.includes(whole), true);
      if (inside.length) return inside;
    }
  }

  if (words.length > 1) {
    const every = INDEX.filter(({ terms }) => words.every((word) => terms.some((term) => has(term, word))));
    if (every.length) return every.map(({ line }) => ({ line, word: typed }));
    const head = pick((term) => term.whole === last || term.heads.includes(last), true);
    if (head.length) return head;
    const any = pick((term) => words.includes(term.whole), true);
    if (any.length) return any;
  }
  if (isJapanese(whole)) {
    const head = pick((term) => term.whole.length >= (isKana(term.whole) ? 3 : 2) && isJapanese(term.whole) && whole.endsWith(term.whole), true);
    if (head.length) return head;
  }

  const slipped = (word: string, target: string) => word.length >= 5 && target.length >= 4 && word[0] === target[0] && !NOT_A_START.has(word) && oneSlip(word, target);
  const near = pick((term) => slipped(whole, term.whole) || (words.length === 1 && term.heads.some((word) => slipped(whole, word))), false);
  if (near.length || words.length < 2) return near;
  return INDEX.filter(({ terms }) => words.every((word) => terms.some((term) => has(term, word) || term.heads.some((target) => slipped(word, target))))).map(({ line }) => ({ line, word: typed }));
}
