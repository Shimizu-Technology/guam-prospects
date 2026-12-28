import { refusals } from "../../kit/guard";

/** How people say no, put the way the search and the last check both read it, and where a no ends in a longer order. */

const END = "(?=\\s*(?:$|[,.;!?\\n]|(?:and|plus|also|please|pls|thanks?|thank you)\\b))";
/** The kit's word for a thing, as a pattern for however they typed it: "knife" for knives, "fry" for fries. */
export const asTypedWord = (w: string) => { const s = w.replace(/[^a-z0-9]/g, ""); return s.length > 3 && /fe?$/.test(s) ? `${s.replace(/fe?$/, "")}(?:fe?|ve)[a-z]*` : s.length > 2 && s.endsWith("y") ? `${s.slice(0, -1)}(?:y|ie)[a-z]*` : `${s}[a-z]*`; };
/** "Leave Kikkoman out". Never "leave it out", or "leave the rice out front". */
const LEAVE_OUT = new RegExp(`(?<=[a-z\\d)]|[,.;\\n])[ \\t]*,?[ \\t]*\\b(?:but +)?(?:(?:please|pls) +)?leave +(?:the +|any +|all +)?(?!(?:it|that|this|them|those|these|me|us)\\b)([a-z][^,.;!?\\n\\d]{1,38}?) +(?:out|off)\\b${END}`, "gi");
const HOT = new RegExp(`\\b(?:hold|lose|skip|minus) +(?:the +)?((?:hot|spicy)(?: +(?:ones?|kind|stuff))?)${END}`, "gi");
/** "Soy sauce, Kikkoman out, and rice". Whether that's a brand is for the list to say. */
const IS_OUT = /, *([a-z][a-z' ]{2,30}?) +out(?=\s*(?:,|$|(?:and|plus|also)\b))/gi;

/** The list prints "IN TOMATO" for the sauce they come in. */
const TOMATO = /\b(sardines?|mackerel)( [^,;\n]*?)?(,?) (?:no|without|not in|minus)(?: the| any)? tomato sauce\b/gi;

/** "Need the following:", "Order for Friday:". Only what comes after it is the order. */
const OPENING = /^\W*(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening)|please|pls|i|we|can|could|may|you|u|guys|would|like|to|need|want|send|order|orders|get|have|us|me|the|following|items?|things?|below|our|my|a|an|new|for|this|next|today|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day(?:['’]?s)?|week(?:end)?|morning|delivery|pick ?up|here|here['’]s|is|are|list|as follows|and)\b[\s,.!]*)+(?::\s*[-*•]?\s*|\n\s*)(?=\S)/i;
const FOLLOWING = /\b(?:the )?following(?: items?)?(?= \d)/i;
const COUNTS = "cases?|cs|ctns?|cartons?|box(?:es)?|bx|bags?|sacks?|packs?|pails?|cans?|bottles?|tubs?|rolls?";
const ABOUT = "(?:at least|at most|a minimum(?: of)?|minimum(?: of)?|min\\.?|no (?:less|fewer|more) than|up to|about|around|approx(?:\\.|imately)?|roughly|maybe|~)";
/** "At least 5 cases" is how many of the item beside it. */
const AT_LEAST = new RegExp(`(?:\\s*,\\s*|\\b| )${ABOUT} *(\\d{1,4} ?(?:${COUNTS}))\\b`, "gi");
/** "About 60 lbs" is how much in all. The list sells by the case, so there's nothing to match it with. */
const POUNDS = new RegExp(`(?:\\s*,\\s*|\\s+|^)${ABOUT} *\\d{1,4} ?(?:lbs?|pounds?|kgs?|kilos?)\\b(?: (?:total|in all|or so|worth))?(?: (?:of|worth of) )?`, "gi");
/** "Jasmine rice, if none then calrose": they'd take either. */
const IF_NONE = /\s*,?\s*\b(?:(?:and|or) )?if (?:none|there(?:['’]?s| is| are) (?:none|no more)|not(?: available| in stock)?|no more|out(?: of stock)?|unavailable|you(?:['’]re| are) out(?: of (?:it|them|that|stock))?(?! of)|you (?:don['’]?t|do not) have (?:it|any|that|them)|it['’]?s out)\s*,?\s*(?:(?:then|just|please|send|get|give|do|i['’]?ll take|we['’]?ll take|make it|me|us)\s+)*(?=[a-z\d])/gi;

interface Known {
  brand: (name: string) => boolean;
  /** The word a misspelled one stands for, or nothing when it's a word already. */
  spelled: (word: string) => string | undefined;
  /** The item numbers of everything on the list by that name, or nothing when it names no listed thing. */
  named: (name: string) => Set<string> | null;
}
let known: Known | null = null;
/** The list says which words it knows. Until it has, nothing is taken for a misspelling. */
export const learn = (from: Known) => void (known = from);
export const named = (name: string) => known?.named(name) ?? null;

/** `back` puts their own words in again. */
export interface Plainly {
  text: string;
  back: (said: string) => string;
}
let last: { typed: string; is: Plainly } | null = null;
export function plainly(typed: string): Plainly {
  if (last?.typed === typed) return last.is;
  const put: [string, string][] = [];
  const no = (as: (name: string) => string) => (all: string, name: string) => {
    const to = as(name);
    // In a part's own heading it's all of what they typed, comma and all.
    if (to.startsWith(" ")) put.push([to, all]);
    put.push([to.trim(), all.replace(/^[\s,]+(?:but +)?/i, "")]);
    return to;
  };
  const amount = (all: string, count: string) => { const lead = /^\s/.test(all) || all.startsWith(",") ? " " : ""; put.push([`${lead}${count}`, all]); return `${lead}${count}`; };
  let text = typed.replace(OPENING, "").replace(FOLLOWING, "").replace(/\baji[ -]no[ -]moto\b/gi, (all: string) => { put.push(["ajinomoto", all]); return "ajinomoto"; }).replace(AT_LEAST, amount).replace(POUNDS, (all: string, at: number, whole: string) => {
    if (at === 0) return "";
    if (/ (?:of|worth of) $/i.test(all)) return `${all.trimStart().startsWith(",") ? "," : ""} `;
    const item = whole.slice(0, at).split(/[,;\n]|\band\b/).at(-1)?.trim() ?? "";
    if (item.length > 2) put.push([item, `${item}${all}`]);
    return "";
  }).replace(IF_NONE, ", ").replace(TOMATO, (all: string, fish: string, more = "", comma = "") => { put.push([`${fish}${more}${comma} not tomato`, all], ["not tomato", all.slice(fish.length + String(more).length + String(comma).length + 1)]); return `${fish}${more}${comma} not tomato`; }).replace(LEAVE_OUT, no((name) => ` no ${name}`)).replace(HOT, no((name) => `not ${name}`)).replace(IS_OUT, (all: string, name: string) => (known?.brand(name) ? no((n) => ` no ${n}`)(all, name) : all));
  // "No porck" is a no to pork, and everything that goes with one.
  for (const word of new Set(refusals(text).refused.flat())) {
    const theirs = /^[a-z]{4,}$/.test(word) ? text.match(new RegExp(`\\b${word}[a-z]{0,2}\\b`, "i"))?.[0] : undefined;
    const meant = theirs && known?.spelled(theirs.toLowerCase());
    if (!theirs || !meant) continue;
    text = text.replace(new RegExp(`\\b${theirs}\\b`, "g"), meant);
    put.unshift([meant, theirs]);
  }
  const is = { text, back: (said: string) => put.reduce((s, [to, was]) => s.replace(new RegExp(`${to.startsWith(" ") ? "" : "\\b"}${to.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"), () => was), said) };
  last = { typed, is };
  return is;
}

const COUNTED = "(?:\\d{1,3}|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|a couple(?: of)?|a dozen)";
const MEASURE = "(?:oz|ounces?|lbs?|pounds?|#|g|kg|ml|l|gal|gallons?|in|inch|inches|ct|count|pk|pcs?|pieces?|per|x\\s*\\d)";
/** "2 cs", "a case of", "3 rice". Never "50 lb". */
export const AMOUNT_FIRST = new RegExp(`^(?:(?:about|maybe|another) )?(?:${COUNTED} ?(?:x|cs|cases?|bx|box(?:es)?|ctns?|cartons?|bags?|sacks?|packs?|cans?|bottles?|tubs?|pails?|bundles?|rolls?)\\b|(?!(?:an?) )${COUNTED} (?!${MEASURE}\\b)(?=[a-z]{3}))`, "i");
export const NO_FIRST = /^(?:but |and |just |please |pls )*(?:no|not|non|none|without|w\/o|minus|except|excluding|omit|avoid|hold|skip|lose|leave|sans|never|(?:any|every)(?:thing)? but|other than|apart from|aside from|instead of|rather than|do not|don['’]?t)\b/i;
const SAYS_NO = /\b(?:no|not|non|without|w\/o|minus|except|excluding|omit|avoid|hold the|skip|lose the|leave out|sans|never|(?:any|every)(?:thing)? but|other than|apart from|aside from|do not|don['’]?t)\b/i;
const POLITE = /\b(?:please|pls|thanks?|thank|you|asap|today|tomorrow|call|deliver\w*|soon|fast|quick\w*|cheap|fresh|good|only|that|this|these|those|them|it|everything|all|more|other|others)\b/i;
const NOT_NOW = /\b(?:no|not|never) (?:this|next|today|tonight|tomorrow|now|yet|right|until|till|for now|more|longer|needed|a |the (?:one|time))|\bis a no\b/i;
const BETWEEN = /\s*[,;\n]\s*(?:(?:and|also|plus|then|&|\+)\s+)*|\s+(?:and|also|plus|then|&|\+)(?:\s+(?:and|also|plus|then))*\s+/gi;

export interface Piece {
  /** The item and what they said no to in it, as typed. */
  typed: string;
  /** The item by itself. */
  item: string;
  no: boolean;
}
/**
 * An order, item by item, each with its own no: "wings without breading and a case of fries". A no ends where the next
 * amount starts, at "plus" or "also", and at a comma before something else we list. `listed` says whether a piece names
 * something on the list, `same` whether the second is a kind of the first, and `alike` whether they're close enough that a list of them
 * could all be under the same no ("beef, no tongue, tripe and tails"). Null where that can't be told.
 */
export function piecesOf(typed: string, { listed, same, alike }: { listed: (piece: string) => boolean; same: (a: string, b: string) => boolean; alike: (a: string, b: string) => boolean }): Piece[] | null {
  const pieces: Piece[] = [];
  let from = 0;
  const say = (to: number) => typed.slice(from, to).trim();
  const itemOf = (text: string) => { const at = text.search(SAYS_NO); return (at < 0 ? text : text.slice(0, at)).replace(/[\s,;:(–—-]+(?:but\s*)?$/i, "").trim(); };
  const push = (to: number) => { const text = say(to); if (text) pieces.push({ typed: text, item: itemOf(text), no: SAYS_NO.test(text) }); };
  for (const m of typed.matchAll(BETWEEN)) {
    const next = typed.slice(m.index + m[0].length);
    const so = say(m.index);
    if (!so || !next.trim()) continue;
    const one = next.split(BETWEEN)[0] ?? "";
    if (NO_FIRST.test(next)) continue;
    const counted = AMOUNT_FIRST.test(next);
    const no = so.search(SAYS_NO);
    // "Ice cream, except vanilla, and cones": they asked for cones, whether or not we list them.
    const another = no >= 0 && /,.*\band\b/i.test(m[0]) && /^[a-z]{3,}(?: [a-z]{3,}){0,2}[\s.!]*$/i.test(one) && !POLITE.test(one);
    if (!counted && !another && !listed(itemOf(one))) continue;
    const ends = counted || /[;\n]|\b(?:plus|also|then)\b|\+/i.test(m[0]);
    if (no >= 0 && !ends) {
      if (/,/.test(m[0]) && /\b(?:or|nor)\b/i.test(next.split(/[;\n]/)[0] ?? "")) return null;
      const refused = so.slice(no).replace(SAYS_NO, "").replace(/^\s*(?:the|any)\b|\b(?:ones?|kinds?|types?|stuff)\s*$/gi, "").trim();
      // "No calrose and napkins" may be a no to both. "Without cream style and canned peas" isn't: cream style is no item.
      if (!/,/.test(m[0]) && listed(refused) && !alike(itemOf(so), refused)) continue;
      if (same(itemOf(so), one) || (!/\band\b/i.test(m[0]) && alike(refused, one))) return null;
    }
    push(m.index);
    from = m.index + m[0].length;
  }
  push(typed.length);
  // "Napkins no, forks", "I don't want cups, what about rice", "shrimp not today, 2 cs squid": the no is to the whole item.
  if (pieces.some((p) => p.no && (/\bno\W*$/i.test(p.typed) || /^(?:\W*(?:i|we|you|it|they|its|is|are|just|so|really)\b)*\W*$/i.test(p.item) || NOT_NOW.test(p.typed)))) return null;
  return pieces.length > 1 && pieces.slice(0, -1).some((p) => p.no) && pieces.every((p) => p.item) ? pieces : null;
}

const NUMBER = /(?<![\w./-])\d{5,7}(?![\w./-])/g;
const NO_NUMBER = /[\s,;]*\b(?:but |and |just |please )*(?:not|no|without|except(?: for)?|minus|skip|leave out|hold|(?:do not|don['’]?t) (?:send|want|need|include|add))(?: (?:the|item|number|any))* #?(\d{5,7}(?:(?:\s*,\s*|\s+(?:and|or|nor)\s+)#?\d{5,7})*)(?![\w./-])/gi;
/** They've thought again, and said so. That's a no like any other. */
const THOUGHT_AGAIN = /\b(?:actually|cancel|scratch|never ?mind|nvm|changed|instead|forget|wait|sorry|oops|have|got|had|left)\b/i;
/** Item numbers they both asked for and left out, and the order without them. */
export function tornNumbers(typed: string): { torn: string[]; rest: string } | null {
  if (THOUGHT_AGAIN.test(typed)) return null;
  const refused = new Set<string>([...typed.matchAll(NO_NUMBER)].flatMap((m) => m[1]?.match(/\d{5,7}/g) ?? []));
  if (refused.size === 0) return null;
  const wanted = typed.replace(NO_NUMBER, " ");
  const asked = new Set<string>(wanted.match(NUMBER));
  const torn = [...refused].filter((n) => asked.has(n));
  if (torn.length === 0) return null;
  const rest = typed
    .replace(NO_NUMBER, (_: string, numbers: string) => { const left = (numbers.match(/\d{5,7}/g) ?? []).filter((n) => !torn.includes(n)); return left.length > 0 ? `, not ${left.join(" or ")}` : " "; })
    .split(/\s*[,;\n]\s*|\s+(?:and|plus|also|&|\+)\s+/i)
    .filter((piece) => !torn.some((n) => piece.includes(n)) && /[a-z\d]/i.test(piece))
    .join(", ");
  return { torn, rest };
}
/** The same for a thing by name: "rice and napkins but not rice". */
export function tornNames(typed: string): string[] {
  if (THOUGHT_AGAIN.test(typed)) return [];
  const { refused } = refusals(typed);
  if (refused.length === 0) return [];
  const at = typed.search(SAYS_NO);
  const asked = typed.slice(0, Math.max(at, 0)).split(BETWEEN).map((piece) => piece.trim().replace(AMOUNT_FIRST, "").replace(/^(?:of |the |some |need |want |send )+/i, "").trim()).filter(Boolean);
  if (asked.length < 2) return [];
  const twice = (name: string) => typed.toLowerCase().split(name.toLowerCase()).length > 2;
  return asked.filter((name) => twice(name) && refused.some((stems) => new RegExp(`^${stems.map(asTypedWord).join("\\W+")}$`, "i").test(name)));
}
