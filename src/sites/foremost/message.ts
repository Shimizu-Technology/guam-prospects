import type { Product } from "./data";
import type { Island } from "./places";
import { single } from "./words";

/**
 * Accounts for every word a buyer typed. A word is covered when the item's own rows on the inquiry
 * print it, when it's part of an amount, or when it's on the short list below. If anything is left
 * over, even "do you have" or "please", the inquiry carries their text exactly as typed.
 */
const FILLER = new Set("a an the in of".split(" "));
/** Part of a name, and the opposite of it alone: "sugar" isn't "Zero Sugar". Joining words say nothing by themselves. */
const NOT_ALONE = new Set("sugar free low fat caffeine and n with to in of a the single".split(" "));
const NUMBERS: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", twelve: "12" };
const UNITS: Record<string, string> = { ounce: "oz", gallon: "gal", liter: "l", litre: "l", milliliter: "ml", percent: "%" };
/** One name written two ways. Both sides are read the same, so these can't change what was asked for. */
const SAME: [string[], string][] = [
  [["coca", "cola"], "coke"], [["cocacola"], "coke"],
  [["bag", "in", "box"], "bib"],
  [["cookie", "and", "cream"], "cookiesncream"], [["cookie", "n", "cream"], "cookiesncream"],
  [["orange", "juice"], "oj"], [["peanut", "butter"], "pb"],
  [["fl", "oz"], "oz"],
];

interface Token {
  word: string;
  from: number;
  to: number;
}
function tokens(text: string): Token[] {
  const all = [...text.matchAll(/\p{N}+(?:[.,]\p{N}+)*|[\p{L}\p{M}]+(?:['’‘`´][\p{L}\p{M}]+)*|%|[^\s\p{P}\p{L}\p{M}\p{N}®™+]+/gu)].map(({ 0: found, index }) => {
    const word = found.normalize("NFKD").replace(/[\u0300-\u036f'’‘`´]/g, "").toLowerCase();
    const one = single(word);
    return { word: NUMBERS[word] ?? UNITS[one] ?? one, from: index, to: index + found.length };
  });
  const out: Token[] = [];
  for (let i = 0; i < all.length; ) {
    const same = SAME.find(([run]) => run.every((word, k) => all[i + k]?.word === word));
    const size = same?.[0].length ?? 1;
    const [first, last] = [all[i], all[i + size - 1]];
    if (first && last) out.push({ word: same?.[1] ?? first.word, from: first.from, to: last.to });
    i += size;
  }
  return out;
}

/** Every run of words the rows print, joined, so "smart water" and "Smartwater" are the same run. */
function printedRuns(rows: string[]): Set<string> {
  const runs = new Set<string>();
  // "5 gal and 2.5 gal" doesn't say which one they typed, so neither size counts as said.
  for (const part of rows.flatMap((row) => row.replace(/[\d.]+ gal and [\d.]+ gal/g, ",").split(/[,()]/))) {
    const words = tokens(part).map((t) => t.word);
    for (let i = 0; i < words.length; i += 1) {
      for (let j = i + 1; j <= Math.min(words.length, i + 6); j += 1) {
        const run = words.slice(i, j).join("");
        // "Caffeine free coke" isn't all of "Caffeine Free Diet Coke", so only the whole name says it.
        const partly = words.slice(i, j).includes("free") && j - i < words.length;
        // A "gallon jug" isn't said by "1.6 gal": a unit counts with its number.
        const bare = j === i + 1 && /^(?:gal|oz|ml|l)$/.test(run) && /^[\d.]+$/.test(words[i - 1] ?? "");
        if (/[^\d.,]/.test(run) && !bare && !partly && !(j === i + 1 && NOT_ALONE.has(run))) runs.add(run);
      }
    }
  }
  return runs;
}

export interface Account {
  /** Something they typed isn't in the rows, so their text is the message. */
  left: boolean;
  /** "3 cases", as typed. */
  amount?: string;
}
export function account(typed: string, rows: string[]): Account {
  const words = tokens(typed);
  const runs = printedRuns(rows);
  const dead = new Set<string>();
  const amountAt = (i: number) => {
    const unit = words[i + 1]?.word ?? "";
    return /^\d+$/.test(words[i]?.word ?? "") && (/^(?:case|box|pallet|flat)$/.test(unit) || (/^(?:can|bottle|carton|jug|bib)$/.test(unit) && runs.has(unit)));
  };
  const walk = (i: number, amount?: string): Account | null => {
    const here = words[i];
    if (!here) return { left: false, amount };
    const key = `${i}|${amount ?? ""}`;
    if (dead.has(key)) return null;
    for (let size = Math.min(6, words.length - i); size > 0; size -= 1) {
      const run = words.slice(i, i + size).map((t) => t.word);
      // The same word twice may be two things: "milk and chocolate milk".
      const again = run.some((word) => /[a-z]{3}/.test(word) && words.slice(0, i).some((t) => t.word === word));
      const rest = !again && runs.has(run.join("")) && walk(i + size, amount);
      if (rest) return rest;
    }
    const count = !amount && amountAt(i) && walk(i + 2, typed.slice(here.from, words[i + 1]?.to));
    if (count) return count;
    const rest = FILLER.has(here.word) && walk(i + 1, amount);
    if (rest) return rest;
    dead.add(key);
    return null;
  };
  return walk(0) ?? { left: true };
}

/** Asks for what the page doesn't already say. */
export function plainQuestion(p: Product, amount?: string): string {
  if (p.id === "dispensers") return "";
  if (p.older) return "Is this available now? How do we order it, and what does it cost?";
  if (p.id === "co2") return "How do we order it, and what does it cost?";
  if (p.group === "fountain" && p.unsized) return "How is it packed, and what does it cost?";
  if (p.group === "dairy" && !p.cut) return "Which items do you bring in, and in what sizes?";
  if (p.group === "packaged" && p.unsized) return "What containers and sizes can we get, and what do they cost?";
  if (p.unsized) return "What sizes can we get, and what do they cost?";
  if (amount) return "What does this cost, and is it in stock?";
  if (p.group === "fountain") return "How do we order it, and what does it cost?";
  if (/24 to a box|two 12-packs/.test(p.pack)) return "What does a box cost, and when can you deliver?";
  return "What does a case cost, and how many come in it?";
}
/** Just a place's name leaves the question to them. Anything more is the question. */
export const placeQuestion = (typed: string, island: Island) => (typed && account(typed, [island.name]).left ? typed : "");
