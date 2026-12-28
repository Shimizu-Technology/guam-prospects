import { ruledOut, turnsAway } from "../../kit/guard.ts";
import { type PublishedItem } from "./data.ts";

/** Everything a row says, in words or in its drawing: all of Armour's come in a can. */
const printed = (item: PublishedItem) => [item.brand, item.name, item.short, item.rest, item.unitShown, item.category === "Canned Meats" ? "can canned meat goods" : item.category === "Beverages" ? "drink beverage" : ""].join(" ");
/** What it shares with others on the shelf: "no Armour, just Treet", "no luncheon, just Treet" and "no Vienna, just the Original". */
const SHARED = /\b(?:armour|arizona|clorox|canned|can|meat|goods|vienna|sausage|luncheon|tall|boy|juice|cocktail|fruit|drink|beverage)\b/gi;
/** "No luncheon, just Treet" picks one of its kind. "Treet, no luncheon" and "mango, no juice" turn down what it is. */
const PICKS = /^\W*(?:(?:hi|hey|hello|please|pls|ok|so)\b[\s,!.]*)*(?:no|not|skip|cancel|hold|drop|cut|don['’]?t|do not|without|minus|except|instead|rather|never|nix|scratch)\b|\b(?:just|only|but|original|regular)\b/i;

/** "Scratch the lemonade can and the watermelon": a can on the shelf, where "can I have" and "can go" aren't. */
const A_CAN = /(?<=\p{L}\s+)can(?=\s*(?:$|[,.;:!?)\n]|(?:and|or|&|for|from|with|please|pls)(?!\p{L})))/giu;

/** "No Treet? Then Premium" is "if no Treet, Premium": they'd take either. */
const NO_THEN = /^(\W*)no\s+(?=[^?,;.!\n]{3,40}\?\s*\p{L})/iu;
/** "No AriZona: Treet, stew": the no is the heading's, and the list after it is what they want. */
const NO_HEADING = /^(\W*(?:no|not|skip|minus|without|except)\s+(?!(?:more|longer|of)\b)[^:,;.!?\n]{3,30}):/iu;

/** "Potted Meat please - Treet is not what I want": the no is about what follows the dash. */
const DASH_NOT = /\s[-–—]\s+(?=[^,;.!?\n–—]{3,40}?\s(?:(?:is|are|was)(?:n['’]?t|\s+not)|(?:is|are)\s+(?:a no|out|off|cancel|canceled|cancelled)|not (?:needed|wanted|required|necessary))\b)/giu;
/** "Please Lemonade not needed. Watermelon": a polite word up front says nothing of what's turned down. */
const POLITE_FIRST = /^\W*(?:(?:please|pls|plz|hi|hey|hello)\b[\s,!.]*)+(?=\p{L})/iu;
/** "Treet is out, need 3 cases for the weekend": they've run out, and it's more Treet they need. When and where isn't another item. */
const RUN_OUT = /(\b(?:is|are) out\b[^;.!?\n]{0,30}?\d\s*(?:cs|cases?|ctns?|cartons?|boxes|packs?))\s+(?=(?:for|by|before|this|next|on|to|at|in)\b)/gi;
const cleaned = (typed: string) => typed.replace(POLITE_FIRST, "").replace(DASH_NOT, "; ").replace(/\s=\s*0\b/g, " 0").replace(A_CAN, "cans").replace(NO_THEN, "$1if no ").replace(NO_HEADING, "$1;").replace(RUN_OUT, "$1, ");
/**
 * The last word before an item is shown, tapped or put in a message. The search decides what matches, and this only takes away.
 * With `byName`, they asked for this very item, so only what's its own can turn it down. `among`: with others on the same order.
 */
export const turnedDown = (typed: string, item: PublishedItem, { byName = false, among = false, typing = false } = {}): boolean =>
  ruledOut(cleaned(typed), byName && (among || PICKS.test(typed)) ? printed(item).replace(SHARED, " ") : printed(item), typing);

/** In the question box, before Preview: they've turned it down, or moved on without naming it. Never for hiding a row. */
export const turnsFrom = (typed: string, item: PublishedItem): boolean => turnsAway(cleaned(typed), `${item.brand} ${item.name}`, printed(item));
