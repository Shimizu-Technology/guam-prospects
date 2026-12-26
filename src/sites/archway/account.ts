import { fold } from "../../kit/search";
import { single, unit, visible } from "./words";

/**
 * Every word a buyer types is one of three things: part of what's on its own row in the message, how many
 * they want, or on this list. Anything else means their text is the message, exactly as they typed it.
 * Keep the list short. "Not", "for", "price" and "by Friday" all change what's being asked.
 */
const FILLER = new Set("a an the of do you have got carry sell any some need want i im we please thank thanks hi hello hey".split(" "));

const COUNTS = "\\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|fifty";
const IN = "case|box|bag|bottle|jug|jar|carton|pouch|tub|can|sack|sleeve|pack|unit";
const AMOUNT = new RegExp(`(?:^|[^\\p{L}\\p{N}.])(?:${COUNTS})\\s+(?:${IN})(?:e?s)?(?![\\p{L}\\p{N}])`, "giu");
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

const ASKING = /^(?:(?:hi|hello|hey|so|ok|and)\b[\s,!.]*)*(?:what|which|where|when|who|why|how|is|are|am|can|could|do|does|did|will|would|should|may|have|has|any(?:one|body)|show|send|give|tell|call|get)\b|\b(?:need|want|looking|please|pls|plz|would like|i|we|can (?:you|u|i|we))\b|\?/i;
/** Their text as it stands. A few words that don't ask anything get one line under them, always the same one. */
export const asTyped = (typed: string) => (typed.split(/\s+/).length > 6 || ASKING.test(typed) ? typed : `${typed}\nCan you help with this?`);

export interface Account {
  /** Words nothing on the message's rows accounts for. */
  left: string[];
  /** "3 cases", as they typed it. */
  amount?: string;
}

/** Checks what they typed against the rows that will sit beside it. A size or count has to match a whole one. */
export function account(typed: string, rows: string[], pack = ""): Account {
  let rest = spell(typed);
  for (const part of pack.split(/, | or |[()]/).map(spell).filter((p) => p.trim().includes(" "))) rest = rest.replace(part, " ");
  // Two amounts, or one we can't show as they wrote it, stay in their sentence.
  const counted = rest.match(AMOUNT_READ) ?? [];
  const shown = visible(typed).match(AMOUNT) ?? [];
  const plain = counted.length === 1 && shown.length === 1;
  if (plain) rest = rest.replace(AMOUNT_READ, " ");
  // "teazone" is Tea Zone.
  const named = new Set(rows.flatMap((row) => [...spell(row).trim().split(" "), spell(row).replace(/ /g, "")]));
  const sizes = new Set(spell(pack).trim().split(" ").filter((w) => !/^\d+$/.test(w)));
  const left = rest.split(" ").filter((w) => w && !FILLER.has(w) && !named.has(w) && !sizes.has(w));
  if (/\p{Extended_Pictographic}/u.test(typed.replace(/[\d#*™®©]/g, ""))) left.push("picture");
  return { left, amount: plain ? shown[0].replace(/^[^\p{L}\p{N}]/u, "") : undefined };
}
