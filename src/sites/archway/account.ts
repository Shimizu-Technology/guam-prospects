import { fold } from "../../kit/search";
import { EVERYDAY } from "./everyday";
import { SAME, single, slips, visible } from "./words";

const list = (text: string) => fold(visible(text)).split(" ").filter(Boolean).map(single);
const PROPER = new Set(Object.values(SAME));

/** A misspelling of this very word, and of nothing people say every day: "lavaza", "toranni", "machta". */
function misspells(typed: string, word: string): boolean {
  if (typed in SAME) return SAME[typed] === word && slips(typed, word) < 3;
  // "Cappuccino" is a drink, not a slip of Cappuccine.
  if (typed.length < 5 || word.length < 4 || typed[0] !== word[0] || /\d/.test(typed) || EVERYDAY.has(typed) || PROPER.has(typed) || Math.abs(typed.length - word.length) > 1) return false;
  return [...typed].sort().join("") === [...word].sort().join("") || slips(typed, word) <= (typed.length > 6 ? 2 : 1);
}

/** Did they type a name and nothing else? One more word, an amount, a question mark or an emoji, and what they typed is the message. */
export function onlyNames(typed: string, names: string[]): boolean {
  const all = names.join(" ");
  if ((visible(typed).match(/[^\p{L}\p{M}\p{N}\s'’‘"“”().&-]/gu) ?? []).some((sign) => !all.includes(sign))) return false;
  const left = names.flatMap(list);
  return list(typed).every((word) => {
    // "teazone" is Tea Zone.
    if (names.some((name) => list(name).join("") === word)) return true;
    const at = left.includes(word) ? left.indexOf(word) : left.findIndex((w) => misspells(word, w));
    if (at >= 0) left.splice(at, 1);
    return at >= 0;
  });
}
