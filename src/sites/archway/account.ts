import { fold } from "../../kit/search";
import { EVERYDAY } from "./everyday";
import { SAME, single, slips, SPOKEN, unit, visible } from "./words";

/**
 * Every word a buyer types is one of three things: part of what's on its own row in the message, how many
 * they want, or on this list. Anything else means their text is the message, exactly as they typed it.
 * Keep the list short. "Do you have" is a question, and "not", "for", "price" and "by Friday" all change what's being asked.
 */
const FILLER = new Set("a an the of some any i im we need want please thank thanks hi hello hey".split(" "));

/** One plain whole number and what it counts. "A couple of", "5-6", "2 1/2" and "3 @ $20" aren't that. */
const COUNTS = "[1-9]\\d*|one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|fifty";
const IN = "case|box|bag|bottle|jug|jar|carton|pouch|tub|can|sack|sleeve|pack|unit";
const AMOUNT = new RegExp(`(?:^|\\s)(?:${COUNTS})\\s+(?:${IN})(?:e?s)?(?![\\p{L}\\p{N}])`, "giu");
const AMOUNT_READ = new RegExp(` (?:${COUNTS}) (?:${IN}) `, "g");

const VESSEL = new RegExp(`^(${IN})(?:e?s)?$`);
const one = (word: string) => VESSEL.exec(word)?.[1] ?? single(word);

/** Plain words, singular, with a size kept in one piece: "3 lb bags" is "3lb bag". */
function spell(text: string): string {
  const words = fold(
    visible(text)
      .replace(/(\d)\.(\d)/g, "$1p$2")
      .replace(/%/g, " percent "),
  )
    .replace(/(\d) ?([a-z]+)\b/g, (all, n: string, word: string) => (unit(word) ? `${n}${unit(word)}` : all))
    .split(" ")
    .filter(Boolean);
  return ` ${words.map(one).join(" ")} `;
}
const list = (text: string) => spell(text).trim().split(" ").filter(Boolean);

const SPELT = new Set(Object.values(SAME));
/** A misspelling of this very word, and of nothing people say every day: "lavaza", "toranni", "machta". */
function misspells(typed: string, word: string): boolean {
  if (typed in SAME) return SAME[typed] === word && !SPOKEN.has(typed);
  // "Cappuccino" is a drink, not a slip of Cappuccine.
  if (SPELT.has(typed)) return false;
  if (typed.length < 5 || word.length < 4 || typed[0] !== word[0] || /\d/.test(typed) || EVERYDAY.has(typed) || Math.abs(typed.length - word.length) > 1) return false;
  return [...typed].sort().join("") === [...word].sort().join("") || slips(typed, word) <= (typed.length > 6 ? 2 : 1);
}

export interface Account {
  /** Words nothing on the message's rows accounts for. */
  left: string[];
  /** "3 cases", as they typed it. */
  amount?: string;
}

/** Checks what they typed against the rows that will sit beside it. */
export function account(typed: string, rows: string[], pack = ""): Account {
  let rest = spell(typed);
  // "1 lb or 5 lb bag" and "whole bean or ground" are choices. Naming one says something the row doesn't.
  const settled = pack.split(/, |[()]/).filter((part) => !/ or /.test(part));
  for (const part of settled.map(spell).filter((p) => p.trim().includes(" "))) rest = rest.replace(part, " ");
  // Two amounts, or one we can't show as they wrote it, stay in their sentence.
  const counted = rest.match(AMOUNT_READ) ?? [];
  const shown = visible(typed).match(AMOUNT) ?? [];
  const plain = counted.length === 1 && shown.length === 1;
  if (plain) rest = rest.replace(AMOUNT_READ, " ");

  // Each word on a row answers for one they typed: "caramel and caramel latte" is two things.
  const named = [...rows.flatMap(list), ...settled.flatMap(list).filter((w) => !/^\d+$|^(?:per|each|size)$/.test(w) && !VESSEL.test(w))];
  const left: string[] = [];
  for (const word of rest.split(" ")) {
    if (!word || FILLER.has(word)) continue;
    let at = named.indexOf(word);
    // "teazone" is Tea Zone.
    if (at < 0 && rows.some((row) => list(row).join("") === word)) continue;
    if (at < 0) at = named.findIndex((w) => misspells(word, w));
    if (at < 0) left.push(word);
    else named.splice(at, 1);
  }
  // A question, a price, a list or a picture says something the words alone don't.
  const signs = `${typed.replace(/[\d#*™®©]/g, "").match(/\p{Extended_Pictographic}/gu)?.join("") ?? ""}${typed.match(/[?？$€@,;/+&:\n]/g)?.join("") ?? ""}`;
  for (const sign of signs) if (!`${rows.join(" ")} ${pack}`.includes(sign)) left.push(sign);
  return { left, amount: plain ? shown[0].trim() : undefined };
}

/** Nothing left over, and no amount to pass on. */
export function covers(rows: string[], typed: string): boolean {
  const { left, amount } = account(typed, rows);
  return left.length === 0 && !amount;
}
