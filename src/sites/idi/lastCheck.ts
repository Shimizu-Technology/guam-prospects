import { ruledOut } from "../../kit/guard";
import { MANNERS, ONLY_THESE, refusedCounts, unpacked } from "./reword";

const KIND = "bagel|bun|loaf|croissant|cheesecake|brownie|cookie|muffin|scone|danish|cinnamon roll|donut|napoleon|claw|horn";
const NO = "(?:no|not|without|w\\/ ?o|minus|except)";
/** "Bagels no blueberry", "bagels (no blueberry)", "no blueberry bagels": a no about one kind. */
const OWN_NO = new RegExp(`^[^a-z]*(?:[a-z\\d' ]*?\\b(${KIND})(?:s|es)?\\s*\\(?\\s*${NO} (?!(?:${KIND}))[a-z ]+?|(?:but |and )?${NO} (?:[a-z]+ ){1,2}(${KIND})(?:s|es)?)\\s*\\)?\\s*$`, "i");

const HELLO = new RegExp(`^\\s*(?:(?:hi|hello|hey|${MANNERS})\\b[\\s,!.:]*)+(?=\\S)`, "i");
/** Six shapes the kit's check takes for a no on something they want, put the way it reads them. */
const spoken = (typed: string) =>
  // "No bags on the muffins", and "no more 8 to a pack", which is a count
  refusedCounts(unpacked(typed.replace(HELLO, "").replace(/\s\/\s/g, "; ")))
    // "Croissants, no chocolate + 1 case chocolate muffins": the next line of the order
    .replace(/\s*[+&]\s*(?=\d+ ?(?:cs|cases?)\b)/gi, "; ")
    // An item number: "croissants no. 73", "tiramisu cake no 10", a no. 10 can
    .replace(/\bno\. ?(?=\d)|\bno (?=10(?: cans?\b|\s*(?:$|-)))/gi, "number ")
    // "Cancel everything but the bagels"
    .replace(ONLY_THESE, "")
    // "Cancel the buns keep the claws & horns pack": the claws are wanted
    .replace(/(?<!\b(?:to|not|and|can|could|please|pls|us|we|i|you|don['’]?t)|[,;.\n]) +(?=keep (?:the |my |our |all )?[a-z])/gi, "; ")
    // "No bags or lids, bagels": the comma ends the no, unless another "or" carries it on
    .replace(/(\bor [^,;.\n]+), (?!(?:or|nor|and)\b)(?![^.;\n]*\b(?:or|nor)\b)/gi, "$1; ");

/** Whether they said no to something this row prints. A no about bagels doesn't touch the muffins beside them. */
export function refusedRow(typed: string, printed: string, typing = false): boolean {
  const text = spoken(typed);
  const pieces = text.split(/(\s*(?:[,;.+&\n]|\band\b|\bbut\b(?= no )|\b(?=\d+ ?(?:cs|cases?)\b))\s*)/i);
  const row = printed.toLowerCase();
  const heard = pieces.filter((piece) => {
    const own = OWN_NO.exec(piece);
    const kind = (own?.[1] ?? own?.[2])?.toLowerCase();
    return !kind || row.includes(kind);
  });
  return ruledOut(heard.join(""), printed, typing);
}
