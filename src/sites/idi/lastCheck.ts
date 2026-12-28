import { ruledOut } from "../../kit/guard";
import { ONLY_THESE, unpacked, yesAndNo } from "./reword";

const KIND = "bagel|bun|loaf|croissant|cheesecake|brownie|cookie|muffin|scone|danish|cinnamon roll|donut|napoleon|claw|horn";
const NO = "(?:no|not|without|w\\/ ?o|minus|except)";
/** "Bagels no blueberry", "bagels (no blueberry)", "no blueberry bagels": a no about one kind. */
const OWN_NO = new RegExp(`^[^a-z]*(?:[a-z\\d' ]*?\\b(${KIND})(?:s|es)?\\s*\\(?\\s*${NO} (?!(?:${KIND}))[a-z ]+?|(?:but |and )?${NO} (?:[a-z]+ ){1,2}(${KIND})(?:s|es)?)\\s*\\)?\\s*$`, "i");

/** "Bagels = yes, muffins = no", "croissants - no / muffins - yes", "bagels(yes) scones(no)" */
const ticked = (text: string) =>
  /\byes\b/i.test(text) ? text.replace(/([a-z][a-z' ]*?)\s*[=:(–—-]*\s*\b(yes|no)\b\s*\)?\s*(?=$|[.,;/\n]|[a-z ]+[(:=])/gi, (_, what: string, mark: string) => (/^no$/i.test(mark) ? ` no ${what}; ` : ` ${what}; `)) : text;

/** The kit's check knows "no X". These are orders it takes for a no on something they want, put the way it reads them. */
const spoken = (typed: string) =>
  // "Bagels yes, muffins no, scones yes", and "no bags on the muffins"
  ticked(yesAndNo(unpacked(typed)))
    // "Croissants no. 2 cs muffins", and not "croissants no. 73"
    .replace(/([a-z]{3,}) no\s*[.;]\s+(?=[a-z]|\d+ ?(?:cs|cases?)\b)/gi, "no $1; ")
    // "Croissants, no chocolate + 1 case chocolate muffins": the next line of the order
    .replace(/\s*[+&/]\s*(?=\d+ ?(?:cs|cases?)\b)/gi, "; ")
    // A no. 10 can
    .replace(/\bno\.? (?=\d+ cans?\b)/gi, "number ")
    // "Cancel everything but the bagels"
    .replace(ONLY_THESE, "")
    // "Muffins if you have them, if not scones", "scones if no bagels"
    .replace(/,? (?:or |and )?if (?:not|no|none)\b,?(?= [a-z])/gi, " or")
    // "No more croissants, need 2 cases": they've run out
    .replace(/\bno more (?=[a-z ]+[,;.]\s*(?:we |i )?(?:need|send|can (?:you|u|we|i) (?:send|get|have)) (?:me |us )?\d+ ?(?:cs|cases?|boxes)?\s*(?:please|pls|thanks|asap)?[\s.!?]*$)/gi, "")
    // "Plain bagels are the one I don't want. Blueberry bagels please"
    .replace(/\b(?:do not|don['’]?t) want\s*[.;]\s*/gi, "; ")
    // "No bags or lids, bagels": the comma ends the no, unless another "or" carries it on
    .replace(/(\bor [^,;.\n]+), (?!(?:or|nor|and)\b)(?![^.;\n]*\b(?:or|nor)\b)/gi, "$1; ");

/** Whether they said no to something this row prints. A no about bagels doesn't touch the muffins beside them. */
export function refusedRow(typed: string, printed: string): boolean {
  const text = spoken(typed);
  const pieces = text.split(/(\s*(?:[,;.+&\n]|\band\b|\bbut\b(?= no )|\b(?=\d+ ?(?:cs|cases?)\b))\s*)/i);
  const row = printed.toLowerCase();
  const heard = pieces.filter((piece) => {
    const own = OWN_NO.exec(piece);
    const kind = (own?.[1] ?? own?.[2])?.toLowerCase();
    return !kind || row.includes(kind);
  });
  return ruledOut(heard.join(""), printed);
}
