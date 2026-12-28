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

/** Why they don't want it. A reason isn't part of the order, unless it's about someone's health or faith. */
const WHO = "(?:(?:our|the|my|most|some) )?(?:customers?|guests?|clients?|staff|cooks?|chefs?|boss|kids|people|everyone|everybody|nobody|they|we|i)";
const HATE = "(?:really |just |all |always |absolutely )*(?:hates?|dislikes?|complain(?:s|ed)?(?: about)?|(?:won['’]?t|don['’]?t|do not|doesn['’]?t|never) (?:really )?(?:like|want|eat|use|buy|take|touch|need)|can['’]?t stand)";
const REASON = new RegExp(`[\\s,;.(–—-]+(?:(?:because|cuz|coz|bc|since|due to)\\b[^,;\\n]+|(?:(?:and|as|but|so) )?${WHO} ${HATE} (?:it|them|that|those|this|these)|(?:(?:and|as|but|because|since) )?(?:we|i)(?:['’]ve| have)? (?:still )?(?:have |got )*(?:plenty|enough|lots|loads|a lot|too much|too many)(?: of)?(?: (?:the|it|them|those|that|these))?(?: \\d+(?: ?[a-z#]+)?(?: (?:ones?|bags?|size))?)?(?: (?:left|already|here|on hand|in stock))*)\\)?(?=\\s*(?:[,.;!?\\n)]|$))`, "gi");
export const HEALTH = /\b(?:allerg\w*|halal|haram|kosher|muslims?|islamic|jewish|adventists?|religio\w*|faith|church|ramadan|intoleran\w*|sensitiv\w*|celiac|coeliac|vegans?|vegetarians?|diet\w*|safe|reaction|sick|pregnan\w*|doctor|hindus?)\b/i;
const ONES = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
/** "Eight pack", "twenty five pound". */
const IN_WORDS = new RegExp(`\\b(?:(${TENS.join("|")})(?:[ -](${ONES.slice(0, 9).join("|")}))?|(${ONES.join("|")}))(?=[ -](?:packs?|pk|ct|count|oz|ounces?|lbs?|pounds?|gal|gallons?|inch(?:es)?|liters?|litres?|kgs?|kilos?|pieces?|pcs?)\\b)`, "gi");
const inDigits = (_: string, ten?: string, more?: string, one?: string) => String(one ? ONES.indexOf(one.toLowerCase()) + 1 : (TENS.indexOf((ten ?? "").toLowerCase()) + 2) * 10 + (more ? ONES.indexOf(more.toLowerCase()) + 1 : 0));
/** Said around an order in a hurry. Each is put the way the rest reads it. */
const SHORTHAND: [RegExp, string][] = [
  [/\bno need (?:for )?(?:the |any )?(?!to\b)(?=[a-z])/gi, "no "],
  [/(?:\s*[,;]|\s+[–—-])\s+(?:the )?([a-z]{3,}(?: [a-z]{3,})?) (?:is |are )?not (?:needed|required)\b/gi, ", no $1"],
  [/^([a-z]{3,}(?: [a-z]{3,}){0,3}) (\d{1,2} ?(?:cs|cases?|bags?|boxes|box))(?=,? no [a-z ]+[\s.!]*$)/i, "$2 $1"],
  [/(?<=\b(?:no|not|without) (?:the |any )?(?:bone[ -]?in|boneless|frozen|skinless|skin[ -]on)) (?:cuts?|pieces?)\b/gi, ""],
  [/(?<=[a-z]) lang\b/gi, ""],
  [/^\W*(?:is|are) there (?:no|not any)(?: more)? (?=[^,;\n]+\?)/i, "do you have "],
  [/(?<=[a-z\d)]) +> +(?=[a-z])/gi, ", not "],
  [/^([^\d,;\n]+?),? (?:please )?make (?:that|it) (?:the )?(?=\d)/i, "$1 "],
  [/(?<=[a-z\d])\s*[,.;]\s*(?:please |pls |and |just )*(?:call|text|ring|message)(?: (?:me|us|back|me back|us back))?(?: (?:please|pls|asap|today|tomorrow|thanks))*[\s.!]*$/i, ""],
];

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

/** "Soy sauce, but low sodium", "but make it gluten-free": it's what they want the soy sauce to be, so it goes in front of it. */
const BUT = "\\s*[,;–—-]*\\s*\\bbut\\s+(?:(?:make|get|need|want|like|prefer|have|has|be|is|it|them|they|that|i|we|us|me|the|a|an|to|in|only|just|all|should|must|please|pls|with|of|kind|one|ones)\\s+)*";
const CLAIM = "(?:(?:low(?:er)?|less|reduced)[ -]?(?:in )?(?:sodium|salt|fat|sugar)|(?!(?:tax|toll|duty|risk|hands) ?-?free)[a-z]{3,}[ -]free|organic|halal|kosher|vegan|vegetarian|non[ -]?gmo|unsalted|unsweetened|whole[ -](?:grain|wheat)|natural|low[ -]carb)";
const BUT_IT_IS = new RegExp(`(^|[,;\\n]\\s*|\\band\\s+)((?:\\d{1,3} ?(?:${COUNTS}) (?:of )?)?)((?!(?:and|but) )[a-z][a-z' -]*?)${BUT}(${CLAIM})(?: (?:ones?|kind|version|type|please|pls|thanks))*(?=\\s*(?:$|[,.;!?\\n]|(?:and|plus|also)\\b))`, "gi");
/** A size, a color or how hot it is. None of them is an item. */
const LOOK = "(?:\\d+(?:\\.\\d+)?[ -]?(?:oz|ounces?|lbs?|pounds?|gal(?:lons?)?|ct|count|in|inch(?:es)?|ml|ltr|liters?|kg|gm?)(?: (?:bags?|size|cans?|bottles?))?|white|black|brown|red|green|blue|yellow|pink|purple|clear|x?-?small|medium|x?-?large|extra (?:large|small)|jumbo|mini|spicy|mild|hot|sweet|plain|original|regular|\\d{1,3}/\\d{1,3}(?: ?(?:ct|count))?|(?:crinkle|steak|shoestring|wedge|straight|thin|regular|natural)[ -]cut|boneless|bone[ -]?in|skinless|sliced|diced|shredded)";
/** Two of one sort are two items: "medium and large". Two sorts are one: "white, 1 gallon". */
const SORTS = [/^\d+\//, /^\d/, /small|medium|large|jumbo|mini/i, /white|black|brown|red|green|blue|yellow|pink|purple|clear/i, /spicy|mild|hot|sweet|plain|original/i, /cut$/i, /bone|skin/i, /ed$/i];
const sortOf = (kind: string) => SORTS.findIndex((is) => is.test(kind));
/** These can be: a flavor or a material describes the item before it only when we list it that way. */
const MADE_OF = "(?:foam|styrofoam|plastic|paper|wooden|wood|bamboo|metal|aluminum|foil|glass|vanilla|chocolate|strawberry|mango|guava|taro|matcha|lemon|lime|orange|grape|apple|pineapple|peach|coconut|garlic|teriyaki|bbq)";
const DESCRIBES = new RegExp(`^(?:the |in )?((?:${LOOK}|${MADE_OF})(?:(?: and | & | or )(?:${LOOK}|${MADE_OF}))*)(?: (?:ones?|kind|size|flavou?r))?( only)?(?: (?:please|pls|thanks))?(?:\\s+(?:but )?((?:no|not|without) .+))?[\\s.!]*$`, "i");
const IS_LOOK = new RegExp(`^${LOOK}$`, "i");
const SIZE = /\s*\b\d+(?:\.\d+)?[ -]?(?:oz|ounces?|lbs?|pounds?|gal(?:lons?)?|ct|count|in|inch(?:es)?|ml|ltr|liters?|kg|gm?)\b/i;
const HOW_MANY = `(?:x ?)?(?:\\d{1,3}|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|half an?) ?(?:${COUNTS})`;
const ONLY_AMOUNT = new RegExp(`^(?:(?:and|qty:?|just|make it) )?(?:${HOW_MANY}|(?:x ?)?\\d{1,3} ?x?)(?: (?:each|total|only|please|pls|thanks|thank you))*[\\s.!]*$`, "i");
const HAS_AMOUNT = new RegExp(`(?:^|\\s)${HOW_MANY}\\b`, "i");
/**
 * "To go boxes, not foam, 3 cs" is one item, and so is "curry paste, red not green". An amount by itself, or a lone size,
 * color or flavor, belongs to the item before it.
 */
function together(typed: string): string {
  const bits = typed.split(/(\s*[,;\n]\s*)/);
  let out = bits[0] ?? "";
  let item = out;
  let sorts: number[] = [];
  for (let i = 1; i < bits.length; i += 2) {
    const [mark = "", bit = ""] = [bits[i], bits[i + 1]];
    const before = out.split(/[,;\n]/).at(-1)?.trim() ?? "";
    const said = SAYS_NO.test(before);
    // "(8, 12,16OZ)" is all one size.
    const inside = (out.match(/\(/g) ?? []).length > (out.match(/\)/g) ?? []).length;
    if (!inside && ONLY_AMOUNT.test(bit) && /[a-z]{3}/i.test(item) && !/^\d+$/.test(before)) {
      if (!said && !DESCRIBES.test(before) && !HAS_AMOUNT.test(before) && /[a-z]{2}/i.test(bit)) out += ` ${bit}`;
      continue;
    }
    const m = inside || said || /^\d+$/.test(before) || !/[a-z]{3}/i.test(item) || ONLY_AMOUNT.test(item) ? null : bit.match(DESCRIBES);
    const name = item.replace(AMOUNT_FIRST, "").replace(SIZE, "").trim();
    const kinds = m?.[1]?.split(/ (?:and|&|or) /i) ?? [];
    if (m && !DESCRIBES.test(item) && kinds.every((kind) => IS_LOOK.test(kind) || known?.named(`${name} ${kind}`))) {
      const more = sorts.includes(sortOf(kinds[0] ?? "")) || (SIZE.test(item) && SIZE.test(kinds[0] ?? ""));
      out += kinds.map((kind, k) => (k === 0 && !more ? ` ${kind}` : `, ${name} ${kind}`)).join("") + (m[2] ?? "") + (m[3] ? `, ${m[3]}` : "");
      sorts = [...sorts, ...kinds.map(sortOf)];
      continue;
    }
    out += mark + bit;
    if (NO_FIRST.test(bit)) continue;
    sorts = [];
    if (!said) item = bit;
  }
  return out;
}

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
  const asked = typed.replace(OPENING, "").replace(FOLLOWING, "").replace(BUT_IT_IS, (all: string, lead: string, count: string, item: string, claim: string) => (SAYS_NO.test(item) ? all : `${lead}${count}${claim} ${item}`));
  const plain = SHORTHAND.reduce((s, [from, to]) => s.replace(from, to), together(asked));
  let text = (HEALTH.test(plain) ? plain : plain.replace(REASON, "")).replace(IN_WORDS, (all: string, ...rest: (string | undefined)[]) => { const is = inDigits(all, rest[0], rest[1], rest[2]); put.push([is, all]); return is; }).replace(/\bcream[ -]style\b/gi, (all) => { put.push(["creamstyle", all]); return "creamstyle"; }).replace(/\baji[ -]no[ -]moto\b/gi, (all: string) => { put.push(["ajinomoto", all]); return "ajinomoto"; }).replace(AT_LEAST, amount).replace(POUNDS, (all: string, at: number, whole: string) => {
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

interface Lookups {
  listed: (piece: string) => boolean;
  same: (a: string, b: string) => boolean;
  alike: (a: string, b: string) => boolean;
  /** Whether any line is both. */
  overlap: (a: string, b: string) => boolean;
}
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
export function piecesOf(typed: string, { listed, same, alike, overlap }: Lookups): Piece[] | null {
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
      if (!/,/.test(m[0]) && listed(refused) && !alike(itemOf(so), refused) && !overlap(itemOf(so), refused)) continue;
      if (same(itemOf(so), one)) return null;
    }
    push(m.index);
    from = m.index + m[0].length;
  }
  push(typed.length);
  // "Napkins no, forks", "I don't want cups, what about rice", "shrimp not today, 2 cs squid": the no is to the whole item.
  if (pieces.some((p) => p.no && (/\bno\W*$/i.test(p.typed) || /^(?:\W*(?:i|we|you|it|they|its|is|are|just|so|really)\b)*\W*$/i.test(p.item) || NOT_NOW.test(p.typed)))) return null;
  return pieces.length > 1 && pieces.slice(0, -1).some((p) => p.no) && pieces.every((p) => p.item) ? pieces : null;
}

/** What one thing can be, more than what it is. */
const KIND_OF = /^(?:the )?(?:\d+(?:\.\d+)?[ -]?(?:oz|lbs?|gal|ct|in|inch|pack|pk|ml|kg|g)|foam|styrofoam|plastic|paper|wooden|wood|bamboo|metal|aluminum|foil|glass|white|black|brown|red|green|blue|yellow|clear|small|medium|large|jumbo|mini|vanilla|chocolate|strawberry|mango|guava|taro|matcha|lemon|lime|orange|grape|apple|spicy|mild|hot|sweet|plain|original)$/i;
export interface Either {
  /** What could be wanted or not, in their words. */
  said: string;
  /** The order put each way. */
  yes: string;
  no: string;
  /** What to show until they say, and whether that's already without it. */
  now: string;
}
/**
 * "Cups, no straws, napkins and gloves" is an order for napkins and gloves, or a no to them. So it is with "cups, no foam,
 * plastic", and "beef, no tongue, tripe and tails". One other thing after the no ("forks, no knives, straws") is wanted.
 */
export function eitherWay(typed: string, { listed, same, alike, overlap }: Lookups): Either | null {
  const { before = "", y = "", z = "" } = typed.match(/^(?<before>.*?[a-z\d)]),?\s+(?:but )?(?:no|not|without|minus|except|skip)\s+(?:the |any )?(?<y>[^,;\n\d][^,;\n]*?|\d[^,;\n]*?)\s*,\s*(?<z>[^;\n]+?)[\s.!]*$/i)?.groups ?? {};
  if (!before || !y || !z || /\b(?:no|not|and|or)\b/i.test(y) || SAYS_NO.test(before) || !/[a-z]{3}/i.test(before)) return null;
  const cut = z.search(/(?:^|\s*[,;]\s*|\s+)(?:and\s+)?(?:(?:plus|also|then)\b|\+)/i);
  let list = cut < 0 ? z : z.slice(0, cut);
  let rest = cut < 0 ? "" : z.slice(cut);
  for (const m of list.matchAll(/(?:^|\s*,\s*(?:and\s+)?|\s+and\s+)/gi)) {
    const next = list.slice(m.index + m[0].length);
    if (!(AMOUNT_FIRST.test(next) && !KIND_OF.test(next)) && !NO_FIRST.test(next)) continue;
    rest = `, ${next}${rest}`;
    list = list.slice(0, m.index);
    break;
  }
  const some = list.replace(/^\s*and\s+/i, "").split(/\s*,\s*(?:and\s+)?|\s+(?:and|&)\s+/i).map((s) => s.trim()).filter(Boolean);
  if (some.length === 0 || /\b(?:or|nor)\b/i.test(list) || SAYS_NO.test(list)) return null;
  const item = before.split(BETWEEN).at(-1)?.trim() ?? before;
  if (!listed(item)) return null;
  const kinds = KIND_OF.test(y) && some.every((s) => KIND_OF.test(s));
  const its = some.some((s) => same(item, s));
  // How many of them they want: so they want them.
  if (some.some((s) => HAS_AMOUNT.test(s))) return null;
  if (!kinds && !its && !(some.length > 1 && listed(y) && !overlap(item, y) && some.every((s) => listed(s) && alike(y, s)))) return null;
  if (!kinds && (!some.every(listed) || (some.length === 1 && /^\s*and\s/i.test(list)))) return null;
  const all = `${before}, no ${y}`;
  const lead = before.slice(0, before.length - item.length);
  const yes = kinds ? `${some.map((s, i) => (/^\d/.test(s) ? `${i ? "" : lead}${item} ${s}` : `${i ? "" : lead}${item.replace(/^((?:\d+ ?(?:cs|cases?)? )?)/i, `$1${s} `)}`)).join(" plus ")}, no ${y}` : `${all}${some.map((s) => ` plus ${s}`).join("")}`;
  const no = `${all}${some.map((s) => `, no ${s}`).join("")}`;
  return { said: list.replace(/^\s*and\s+/i, "").trim(), yes: yes + rest, no: no + rest, now: (kinds || its ? no : all) + rest };
}

const NUMBER = /(?<![\w./-])\d{5,7}(?![\w./-])/g;
const NO_NUMBER = /[\s,;]*\b(?:but |and |just |please )*(?:not|no|without|except(?: for)?|minus|skip|leave out|hold|(?:do not|don['’]?t) (?:send|want|need|include|add))(?: (?:the|item|number|any))* #?(\d{5,7}(?:(?:\s*,\s*|\s+(?:and|or|nor)\s+)#?\d{5,7})*)(?![\w./-])/gi;
/** They've thought again, and said so. That's a no like any other. */
const THOUGHT_AGAIN = /\b(?:actually|cancel|scratch|never ?mind|nvm|changed|instead|forget|wait|sorry|oops|have|got|had|left)\b/i;
/** Item numbers they both asked for and left out, and the order without them. */
export function tornNumbers(typed: string): { torn: string[]; rest: string; just?: Just } | null {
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
    .filter((piece) => !torn.some((n) => piece.includes(n)) && /[a-z\d]/i.test(piece));
  return { torn, rest: rest.join(", "), just: justThe(rest) };
}
/** What's left of an order once what they left out themselves is gone, when that's all there is to say about it. */
function justThe(pieces: string[]): Just | undefined {
  const some = pieces.map((piece) => piece.replace(/[\s,;]*\bbut\W*$/i, "").trim()).filter((piece) => /[a-z\d]/i.test(piece));
  if (some.length === 0 || some.length > 4 || some.some((piece) => NO_FIRST.test(piece) || SAYS_NO.test(piece))) return undefined;
  const names = some.map((piece) => piece.replace(AMOUNT_FIRST, "").replace(/^\s*(?:(?:of|the|some|need|want|send|i|we)\s+)+/i, "").trim() || piece);
  return { said: names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`, q: some.join(", ") };
}
export interface Just {
  /** The names, for a sentence. */
  said: string;
  /** The order without the rest. */
  q: string;
}
/** The same for a thing by name: "rice and napkins but not rice". */
export function tornNames(typed: string): { torn: string[]; just?: Just } {
  const NONE = { torn: [] };
  if (THOUGHT_AGAIN.test(typed)) return NONE;
  const { refused } = refusals(typed);
  if (refused.length === 0) return NONE;
  const at = typed.search(SAYS_NO);
  const nameOf = (piece: string) => piece.trim().replace(/[\s,;]*\bbut\W*$/i, "").replace(AMOUNT_FIRST, "").trim().replace(/^(?:of |the |some |need |want |send )+/i, "").trim();
  const pieces = typed.slice(0, Math.max(at, 0)).split(BETWEEN);
  const asked = pieces.map(nameOf).filter(Boolean);
  if (asked.length < 2) return NONE;
  const twice = (name: string) => typed.toLowerCase().split(name.toLowerCase()).length > 2;
  const torn = [...new Set(asked.filter((name) => twice(name) && refused.some((stems) => new RegExp(`^${stems.map(asTypedWord).join("\\W+")}$`, "i").test(name))))];
  if (torn.length === 0) return NONE;
  const isTorn = (name: string) => torn.some((one) => one.toLowerCase() === name.toLowerCase());
  // "…but not soy sauce, and 2 cs napkins" goes on, so there's more to it than what's left before the no.
  const after = torn.reduce((s, name) => s.toLowerCase().split(name.toLowerCase()).join(" "), typed.slice(at).replace(SAYS_NO, " ")).replace(/\b(?:the|any|more|please|pls|thanks|and|or|out)\b/gi, "");
  return { torn, just: /[a-z\d]/i.test(after) ? undefined : justThe(pieces.filter((piece) => !isTorn(nameOf(piece)))) };
}
