import { saysNo } from "../../kit/diet";
import type { Item } from "./data";
import { assorted, belongs, groupFor, isKind, namesAnother } from "./groups";
import { hasSize, readSizes } from "./sizes";
import { CHANGES, COMES_IN, DESCRIBES, DIET, FLAVOR_STEMS, folded, KINDS_OF, stem } from "./words";

/**
 * What a buyer says they don't want, in the words of this list: "chicken, omit Tyson", "lettuce, hold the iceberg",
 * "2 cases bagels (no blueberry), 3 cases romaine". Allergies and common foods are the shared reader's.
 */
export interface Unwanted {
  /** In the words of the list: "red onion", "16/20", "leafy greens". */
  said: string;
  words: string[];
  is: (item: Item) => boolean;
  /** A food or a flavor, which may be in something without its name saying so. */
  food?: boolean;
}
export interface RuledOut {
  /** The search without any of it. */
  left: string;
  /** The search with a misspelled word after a "no" put right, for the shared reader. */
  fixed: string;
  /** Each thing they don't want. There's at least one of it on the list, so "we left it out" is true. */
  out: Unwanted[];
  /** They don't want it hot, which few listings say. */
  mild: boolean;
  /** There's a "no" in it we can't place. Then nothing is listed. */
  unread: boolean;
  /** "Fruit, no apples, bananas": the bananas may be wanted or not. They're in `out`, and nothing is listed until they ask to see it. */
  open: boolean;
  /** Those, and what comes before them, are of one kind: apples and bananas are both fruit. */
  within?: boolean;
}

/** After "no" or "not", these rule out nothing to eat. */
const NOT_A_THING = "(?!\\s*(?:\\.? ?#?\\d|(?:sure|rush|hurry|worries|problem|idea|clue|later|longer|yet|less|more than|if|only|too|so|very|overly|have|today|tomorrow|tonight|until|till|before|after|on|else|need to|substitut\\w*|subs|swaps?|replacements?|partials?|back ?orders?|exceptions?|receipts?|signature|invoices?)\\b))";
const DONT = "(?:do not|does not|did not|will not|don['’]?t|doesn['’]?t|won['’]?t|didn['’]?t)";
/** "Pass on the hearts", "we've had enough lamb", "hold the iceberg": a no without the word. */
const SOFTER = "(?:a )?(?:hard )?pass(?:ing)? on|(?:(?:(?:i|we)(?:['’]ve|ve)? )?(?:had|got)|(?:i|we) have) (?:more than )?enough(?: of)?|(?:sick|tired|done|fed up|over it) with|['’]?cept(?: for)?|nada|nt(?= )|(?<=(?:^|[,;(]|\\b(?:with|and|but))\\s*)zero(?= (?!sugar|carb|cal|fat|salt|sodium))|hold off(?: on| with)?|hold(?= the| any)";
const LEAD = [
  SOFTER, `no more${NOT_A_THING}`, "no need (?:for|to (?:send|add|include|bring|put|pack))", "(?:you )?(?:don['’]?t|do not) (?:have|need) to (?:send|add|include|bring|put|pack)", `(?:no|not)\\b${NOT_A_THING}`, "without", "neither", "w\\/ ?o(?:ut)?", "n0(?= )", "(?<=[\\s(]|^)-(?=[a-z]{3})", "(?<=\\()-(?=\\s?[a-z]{3})", "86(?= (?:the |any |all )?[a-z]{4})", "cancel", "remove", "scratch", "drop(?= (?:the|all|any))", "(?:stop|quit) (?:sending|ordering|buying)(?: us| me)?", "not interested in", "munga", "taya", "ti ya-?hu", "minus", "except(?:ing)?(?: for)?", "exclud(?:e|es|ing)", "save for", "omit(?:s|ting)?", "avoid(?:s|ing)?", "skip(?:ping)?", "(?:leave|leaving|take) (?:out|off)(?= )", "ditch", "nix",
  "other than", "apart from", "aside from", "(?<=\\S )besides", "instead of", "rather than", "(?<=\\b(?:any|every)(?:thing)? )but", "(?<=\\b(?:all|any|every)(?: [a-z]+)? )but", "never(?: (?:buy|want|use|eat|like|order|get|take|serve|sell))?", "sans", "nor", "hates?", "dislikes?", "can(?:['’]?t|not| not) (?:stand|do|use|sell|serve)",
  `${DONT} (?:want|like|need|eat|use|send|give|include|add|bring|put|take|buy|get|order|show|sell|serve)(?: me| us)?`, "(?<!(?:not|n['’]?t) )forget(?: about)?", "sick of", "tired of", "(?:that|which) (?:isn['’]?t|aren['’]?t|is not|are not)", "(?:is|are)n['’]?t from",
].join("|");
/** "No garlic this week", "hold off on romaine til next week": when it's for never changes what it is. */
const FOR_NOW = "(?:(?:for|at) )?(?:this|next) (?:time(?: around)?|week|weekend|month|order|round|delivery|trip|go|one)|today|tonight|(?:for |right )?now|at the moment|any ?more|either|at all|for (?:me|us)|(?:until|till|til) (?:(?:the|next|after|this|further|we|i|you|it|more|new|first|end|of|say|says|call) )*[a-z0-9'’]+(?: (?:week|month|day|notice|year|order|delivery|again))?";
const NO_WORD = "(?:no|not|without|w\\/o|skip|hold off(?: on)?|pass on|except(?: for)?|excluding|minus|omit|avoid|nor|forget|cancel|(?:do not|don['’]?t) (?:want|need|send|add|include|give|bring))(?: me| us)?";
const LATER = new RegExp(`(\\b${NO_WORD}\\s+(?!(?:right|for|at|this|next|until|till?|now|today|tonight|tomorrow|anymore)\\b)[a-z\\d][^,;.\\n]*?),? (?:${FOR_NOW})(?=$|[\\s,;.!)])`, "gi");
/** "No pork, and some garlic", "no pork and 2 cs garlic", "no pork, also garlic": what comes next is something they do want. */
const AND_SOME = new RegExp(`(\\b${NO_WORD}\\s[^;.\\n]*?)[\\s,]+(?:(?:and|plus|then|&|\\+)\\s+(?:also |then |just )*(?=(?:some|another|a few|a couple|(?:a|one|two|three|four|five|six|ten|\\d+) ?(?:cases?|cs|box(?:es)?|bags?|sacks?|lbs?|pounds?|#|dozen|pallets?|pcs?|heads?) (?:of )?(?!(?:or|and|nor|please|pls|thanks?|bags?|sacks?|box(?:es)?|cases?|packs?|tubs?|sizes?|ones?)\\b)[a-z]{3,}|(?:i |we )?(?:get|send|give|add|need|want|bring))\\b)|(?:and )?also (?!(?:no|not|without|skip|none|don|omit|avoid|except)\\b)(?=[a-z\\d]))(?:some )?`, "gi");
/** "Cookies ex Tim Tam". Not "eggs ex large". */
const EX = /(?<=[a-z]\s)(?:ex|excl?)\.?(?= [a-z])(?! ?(?:large|lg|lge|small|sm|lean|sharp|virgin|jumbo|fancy|hot|thick|thin)\b)/gi;
/** "NO: iceberg, red leaf", "excluding -" and a list under it: every line of it is left out, up to a blank line or an amount. */
const HEADED = new RegExp(`(^|[\\s,.;(])(?:please )?(?:${NO_WORD}|exclude|leave out|left out|do not send|don['’]?t send|not wanted|avoid|ex(?:cl?)?\\.?)(?: (?:these|the following|this|items?|list))?\\s*(?::|(?<=\\s)[-\u2013\u2014](?=\\s|\\n))\\s*((?:[^\\n.;\\d]*[a-z][^\\n.;\\d]*)(?:\\n[ \\t*\u2022-]*(?!\\s*(?:${"just|only|need|want|send|please|order|and send|we need|i need"})\\b)[^\\n.;:\\d]*[a-z][^\\n.;:\\d]*(?=\\n|$))*)`, "gi");
const underIt = (_: string, before: string, list: string) => `${before}except ${list.split(/\n+/).map((one) => one.replace(/^[\s*\u2022-]+|[\s,]+$/g, "")).filter(Boolean).join(", ")}`;
/** "Hi", in front of a no, and "please" and "thanks" at the end are only manners. */
const HELLO = /^\s*(?:(?:hi|hello|hey|h[aå]fa adai|buenas|good (?:morning|afternoon|evening|day))\b[\s,.!]*)+(?=(?:no|not|nothing|without|skip|hold|avoid|omit|don['’]?t|do not|[a-z]+ is)\b)/i;
const MANNERS = /[\s,.!]*\b(?:please|pls|plz|thanks?(?: (?:you|u|again|so much|a lot))*|thx|ty|salamat(?: po)?|si yu['’]?us ma['’]?[aå]se['’]?|po)[\s.!]*$/i;
/** "Calrose rice, 15 lb is no good", "bagels, blueberry is out": said after the thing they do want. */
const NO_GOOD = /^(.*[a-z].*?)[,;.]\s+(?:the |but )?([a-z\d][\w /#.'’-]{1,28}?) (?:is|are|isn['’]?t|aren['’]?t|(?:is|are) not) (?:a )?(?:no good|no go|no use|out(?: of the question)?|off the table|for (?:us|me|them)|any good|what we (?:want|need))[\s.!]*$/is;
/** Not "ribeye, brisket and oxtail are out", which is about all three, and so may "ribeye, brisket are out" be. */
const noGood = (all: string, wanted: string, said: string) => (/\b(?:and|or|n)\b|[&/+](?!\d)/i.test(said) || (/\baren?['’]?t?\b/i.test(all.slice(all.lastIndexOf(said) + said.length)) && !/\d|^the /i.test(all.slice(wanted.length + 1).trim())) || /\b(?:is|are) (?:for|any good|what)/i.test(all) || /\b(?:it|that|this|they|he|she|we|i|you|order|truck|office|phone|power)$/i.test(said) ? all : `${wanted}, no ${said}`);
/** "Do not substitute ribeye with brisket" wants the ribeye. "Twix for Snickers" could go either way, so it isn't read. */
const DONT_SWAP = /\b(?:(?:please|pls) )?(?:do not|don['’]?t|dont|never|no) (?:substitut(?:e|ing)|sub(?:bing)?|swap(?:ping)?|switch(?:ing)?|replac(?:e|ing)) (?:the |my |our )?([a-z][\w &'’-]*?) (?:with|by) (?:the |any )?(?=[a-z\d])/gi;
const NO_SUBS = /[\s,;.]*\b(?:(?:please|pls) )?(?:no|without|don['’]?t (?:want|send)(?: any)?) (?:sub(?:stitut(?:e|ion))?s?|alternatives?|replacements?|swaps?)(?: (?:or|and) (?:sub(?:stitut(?:e|ion))?s?|alternatives?|replacements?|swaps?))? (?:such as|like|with) (?=[a-z\d])/gi;
const dontSwap = (_: string, wanted: string) => (/^(?:it|them|that|this|those|these|anything|any|items?|mine)$/i.test(wanted.trim()) ? "no " : `${wanted}, no `);
/** "Ribeye, brisket and oxtail are off the list": it comes last, and it's about every one of them. "Snickers, the almond is out" is only about the almond. */
const JOIN = "(?:\\s*,\\s*(?:(?:and|or) )?|\\s+(?:and|or|n)\\s+|\\s*[&/+]\\s*)";
/** A name of up to five words, none of them the "and" between two names, so there's only one way to cut a long list. */
const NAMED = "(?!(?:and|or|n) )[a-z][a-z'’-]*(?: (?!(?:and|or|n) )[a-z][a-z'’-]*){0,4}?";
const JOINED_NO = new RegExp(`(^|[.;!?\\n]\\s*)((?:${NAMED}${JOIN}){1,8}${NAMED}) (?:(?:is|are|were)(?: all| both)? (?:off (?:the|our|my) (?:list|menu|order|table)|(?:an? )?no[ -]?go|out(?: of the question)?|no good|no use|not for (?:us|me|them)|not (?:needed|wanted))|(?:isn['’]?t|aren['’]?t) (?:for (?:us|me|them)|needed|wanted|any good)|(?:did not|didn['’]?t) (?:sell|move|work))(?=\\s*(?:$|[,.;!?\\n]))`, "gi");
const NOT_NAMES = /\b(?:no|not|without|except|need|want|send|give|get|have|only|just|but|we|i|you|it|they|this|that|one)\b/i;
const noEach = (names: string) => names.split(new RegExp(JOIN, "i")).map((name) => `no ${name.trim()}`).join(", ");
const eachNo = (all: string, before: string, names: string) => (NOT_NAMES.test(names) || (/^\s*(?:is|isn['’]?t)\b/i.test(all.slice(before.length + names.length)) && !/\b(?:and|or|n)\b|[&/+]/i.test(names)) ? all : `${before}${noEach(names)}`);
/** "Bacon and ham didn't sell, eggs please": once they ask, it's something they do want. */
const ASKING = "(?![^.!?\\n]*\\b(?:too|also|as well|same|either|neither)\\b)(?=[^.!?\\n]*\\b(?:please|pls|plz)\\b(?:\\W+(?:thanks?(?: (?:you|u|again|so much|a lot))*|thx|tnx|tnks|hi|hello|hey|po|salamat))*\\W*$)";
export const THEN = new RegExp(`(${JOINED_NO.source})\\s*[,.;!]+\\s*(?!(?:and|or|nor|also|no|not|same)\\b)${ASKING}`, "gi");
/** "Ribeye is the one I don't want. Brisket please", "romaine I don't need. Eggs please": the no comes after its name. */
const NOT_THIS = new RegExp(`(^|[.;!?\\n]\\s*)((?:${NAMED}${JOIN}){0,8}${NAMED}),? (?:(?:(?:is|are) (?:the ones?|something|what) (?:that )?)?(?:i|we) (?:don['’]?t|do not) (?:want|need)|(?:isn['’]?t|aren['’]?t|is not|are not) (?:the ones? |something )?(?:what |that )?(?:i|we)(?: (?:want|need)|['’]?(?:m| am|re| are) (?:after|looking for)))\\s*(?:$|[.,;!]+\\s*(?=(.*)))`, "gis");
// "Drinks, Prime is not what we want" wants the drinks.
const notThis = (all: string, before: string, names: string, rest = "") => (NOT_NAMES.test(names) || (/,/.test(names) && !/\b(?:and|or|n)\b|[&/+]/i.test(names)) || /^\s*(?:it|same|that|those|these|either|neither|nor|or|and)\b|\b(?:too|also|as well|same|either|neither|nor)\b/i.test(rest) ? all : `${before}${noEach(names)}${rest.trim() ? (/^\s*(?:no|not|need|want|send|give|just|only|i|we)\b/i.test(rest) ? ". " : ". need ") : ""}`);
/** "Eggs, romaine (skip), garlic": the bracket is about the line it's on, and goes after the rest of the order. */
const SKIPPED = /(^|[,;\n]\s*)(?:\d+ ?(?:x |cs |cases? |bags? |box(?:es)? |lbs? )?(?:of )?)?([a-z][a-z'’ -]{1,40}?) ?\((?:please )?(?:skip|no|none|cancel|hold|not needed|don['’]?t need|not (?:today|this time))(?: (?:it|this|that|this one|this time|for now|please))?\)(?:\s*[,;\n]\s*|(?=\s*$))/gi;
const skipLast = (query: string) => {
  const skipped: string[] = [];
  const rest = query.replace(SKIPPED, (all: string, before: string, name: string) => (NOT_NAMES.test(name) ? all : (skipped.push(name.trim()), before)));
  if (skipped.length === 0) return query;
  const kept = rest.replace(/^[\s,;]+|[\s,;.]+$/g, "");
  return `${kept}${kept ? ", " : ""}${skipped.map((name) => `no ${name}`).join(", ")}`;
};
/** What goes in food without its name saying so. "Eggs are a no go" may be about more than the eggs. */
export const IN_FOOD = /\b(?:eggs?|milk|dairy|cheese|butter|cream|nuts?|peanuts?|almonds?|cashews?|hazelnuts?|walnuts?|pecans?|wheat|flour|gluten|soy|sesame|fish|shellfish|shrimps?|prawns?|crabs?|lobsters?|clams?|mussels?|oysters?|pork|sugar|msg)\b/i;
/** "Ribeye and brisket are off the list. Oxtail too": and that's a third. */
const THIRD = new RegExp(`(${JOINED_NO.source}|(?:^|[.;!?\\n]\\s*)${NAMED} (?:i|we) (?:don['’]?t|do not) (?:want|need))\\s*[.,;!]+\\s*(?:and |same with )?(${NAMED}),? (?:too|as well|also)(?=\\W*$)`, "gi");
const noThird = (...said: string[]) => (NOT_NAMES.test(said[4] ?? "") ? (said[0] ?? "") : `${said[1]}, no ${said[4]}`);
const ORDER_NOW = /^[\s,.;!]*(?:(?:so|but|and|just|please|pls|we|i) )*(?:need|want|send|give|get|bring|\d)/i;
/**
 * "Ribeye (skip), brisket", "limes I don't need. Skittles please", "bacon and ham didn't sell, send eggs": a line of the order
 * they don't want, and the rest of it reads the same without that line. Nothing here says they can't have it in their food.
 */
export function setAside(query: string): { wanted: string; names: string[] } | undefined {
  const names: string[] = [];
  const drop = (said: string) => names.push(...said.split(new RegExp(JOIN, "i")).map((name) => name.trim()).filter(Boolean));
  if (query.search(THIRD) >= 0) return undefined;
  const wanted = query
    .replace(SKIPPED, (all: string, before: string, name: string) => (NOT_NAMES.test(name) ? all : (drop(name), before)))
    .replace(NOT_THIS, (all: string, before: string, said: string, rest = "") => (notThis(all, before, said, rest) === all || !/[a-z]{3}/i.test(rest) ? all : (drop(said), before)))
    .replace(JOINED_NO, (all: string, before: string, said: string, at: number, whole: string) => (eachNo(all, before, said) === all || !ORDER_NOW.test(whole.slice(at + all.length)) || (IN_FOOD.test(said) && !/(?:sell|move|work)$/i.test(all)) ? all : (drop(said), before)))
    .replace(/^[\s,.;!]+|[\s,;]+$/g, "");
  return names.length > 0 && /[a-z]{3}/i.test(wanted) ? { wanted, names } : undefined;
}
/** "Romaine + eggs - bacon": beside a plus, the dash takes away. */
const plusMinus = (query: string) => (/[a-z] ?\+ ?[a-z\d]/i.test(query) ? query.replace(/(?<=[a-z\d)]) [-\u2013\u2014] ?(?=[a-z])/gi, ", no ") : query);
/** "Bagels, blueberry excluded": the no comes last. */
const LEFT_OUT = new RegExp(`([,;(]\\s*(?:and )?)(?:the |any )?(${NAMED}) (?:excluded|omitted|left out|not included)(?=\\W*$|[,;.)])`, "gi");
export const tidyNo = (query: string) => plusMinus(skipLast(query.replace(LEFT_OUT, "$1no $2")).replace(THIRD, noThird)).replace(HELLO, "").replace(MANNERS, "").replace(JOINED_NO, eachNo).replace(NOT_THIS, notThis).replace(DONT_SWAP, dontSwap).replace(NO_SUBS, ", no ").replace(NO_GOOD, noGood).replace(/\b(?:hard|firm|big|definite|absolute|solid|total|strong|flat|huge|clear|absolutely|definitely) (?=(?:no|nope|pass)\b(?! \w))/gi, "").replace(HEADED, underIt).replace(EX, "except").replace(/\bking[ -]sized?\b/gi, "kingsize").replace(new RegExp(`(\\b${NO_WORD}(?: the| any)?) (?:extra|x)[ -]?large\\b`, "gi"), "$1 xl").replace(LATER, "$1").replace(AND_SOME, "$1. need ");
/** What ends it: a comma, or the start of what they do want. */
const STOP = "$|[,;.?!()\\n]|\\s+-(?=[a-z]{3})|\\s+(?:no|not|without|but|just|only|need|give|send|want|i|we|instead|for|with|please|pls|then|because|since|thanks?|thank you|delivered|by|to|here|and (?:\\d+|send|need|give|i|we))\\b|\\s+(?:and )?\\d+ ?(?:cases?|cs|box(?:es)?|bags?|sacks?|lbs?|pounds?|pallets?)\\b";
/** "No Skiba, Tyson and Vion" is no to all three. "No Skiba, 2 cases eggs and milk" and "no Skiba, just Vion and Tyson" aren't. */
const WANTS = "(?:\\d+|just|only|need|give|send|want|i|we|but|instead|then|please|pls|also|plus|add|with|can|do|have|some|another|get|bring|order|quote)";
const NEXT = `(?! ?${WANTS}\\b)(?:[^,;.?!()\\n\\d_]|_[\\w'’]+_(?!\\w))+`;
const SAID = new RegExp(`(?:[\\s,(]|^)(?:(?:(?:my|our|the) (?:kids?|guests?|customers?|staff|crew|chef|boss|wife|husband|son|daughter|family|clients?)|but|and|just|with|or|i|we|they|he|she|that|which|please|pls) )*(?:${LEAD})(?:(?<=-)|(?![a-z-]))\\s*((?:[^,;.?!()\\n]+(?:, ?${NEXT})*,? (?:or|nor|and(?! ${WANTS}\\b)) [^,;.?!()\\n]+?|[^,;.?!()\\n]*?))(?=${STOP})`, "i");
/** Bare names after a "no", a comma apart, to the end of the sentence: nothing says which side they're on. */
const BARE_LIST = new RegExp(`^(?:\\s*,\\s*(?!(?:and |or )?(?:no|not|${WANTS})\\b)(?:[^,;.?!()\\n\\d_:]|_[\\w'’]+_(?!\\w))+)+(?=\\s*(?:$|[.!?\\n]))`, "i");
/** After these, a list is all left out. */
const REST_OF = /\b(?:ex|excl?|except(?:ing)?|exclud(?:e|es|ing)|omit(?:s|ting)?|other than|apart from|aside from|besides|save for|all but|avoid(?:s|ing)?)\b|\bbut\b/i;
/** "Tyson-free", "pork is banned here", "leave the iceberg out". */
const AROUND = [
  /\b(?:keep|leave|take|leaving|keeping) (?:the |any |all )?([a-z][a-z ]*?) (?:out|off)\b/i,
  /\b([a-z'’]+)[ -]free\b(?! (?:range|delivery|shipping|samples?|pickup|of)\b)/i,
  /\b(?:swap|replace|switch|trade) (?:out )?(?:the |my |our )?([a-z][a-z ]*?) (?:for|with)\b/i,
  /(?:^|[,.;\n]\s*)([a-z'’][a-z'’ ]*?)[?,:]? no(?= ?(?:$|[,.;!\n]))/i,
  /\b([a-z'’]+(?: [a-z'’]+)?) (?:is|are) (?:a |all )?(?:no[ -]?go|banned|forbidden|off (?:the table|limits)|not (?:wanted|allowed|ok|okay|needed|welcome))\b(?: here)?/i,
];
const SOFT = new RegExp(`(?:^|[\\s,(])(?:${SOFTER})(?![a-z-])|\\b(?:keep|leave) (?:the |any )?[a-z ]+? off\\b`, "i");
/** Last in "no thighs chicken", it's the food itself. */
const FOOD_LAST = /^(?:chicken|beef|pork|duck|turkey|lamb|fish|seafood|meat|shrimps?|prawns?|onions?|lettuces?|peppers?|cheeses?|potato(?:es)?|cabbages?|mushrooms?|squash|tomato(?:es)?|apples?|grapes?|carrots?|rice|yogurts?|gum|chips|cookies|candy|eggs?|juices?|drinks?|bread|bagels?|chocolates?|cream|berries|fruits?|vegetables)$/;
const SMALL = /^(?:the|a|an|any|ones?|from|of|kinds?|types?|that|those|these|this|your|my|our|added|extra|in|it|them|anything|brands?|stuff|things?|items?|really|single|out|made|by|me|us|all|more|some|other|like|x|for|named|called)$/;
const HOT = /\b(?:spicy|hot|spiced)\b/i;
/** How they want it, or how the order goes, where the shared reader hears a "no". None of these is a food to leave out. */
const HOW = /\b(?:not|never) (?:cut|overly [a-z]+)\b|\b(?:don['’]?t|do not) (?:substitute|drop)\b|\bno email\b/gi;

/**
 * "Sure Fresh" isn't "not sure", "Signature Select" isn't "no signature", and "5 Gum" isn't five of anything.
 * Names like these are held together with "_" while the rest is read.
 */
const HELD = /\d|[^\w\s'’-]|^(?:sure|signature)\b/i;
const letGo = (text: string) => text.replace(/_/g, " ").replace(/ {2,}/g, " ");
/** "No 16/20", "not 50 lb", "without the 4 packs": a size they don't want, read before any size is one they do. */
const SIZE = "(?:\\d+(?:\\.\\d+)?\\s?[/x×]\\s?\\d+(?:\\.\\d+)?(?![\\d/])(?:\\s?(?:lbs?|oz|cts?|count|l|ml|g|kg)\\b)?|\\d+(?:\\.\\d+)?(?:\\s?-\\s?\\d+)?\\s?-?(?:#|%|(?:lbs?|pounds?|oz|ounces?|cts?|count|pks?|packs?|dozen|doz|dz|kgs?|kilos?|gal|gallons?|liters?|l|ml|g|inch|in)\\b\\.?))(?:\\s(?:bags?|sacks?|box(?:es)?|cases?|tubs?|packs?|sizes?|bottles?|cans?|ones?)\\b)?";
const AFTER_NO = "(?<=\\b(?:no|not|without|w\\/o|except(?: for)?|excluding|minus|skip|omit|avoid|or|nor|and|than|of|but)(?: [a-z]+)? (?:the |any |in )?)";
const SIZED = new RegExp(`${AFTER_NO}${SIZE}`, "gi");
/**
 * "Ground beef no 73", "lemons 115 not 140", "rice, don't want 50": a number by itself, which is the size, the count or the
 * percent printed on that product. Never how many they want, a day, or the start of another line.
 */
const BARE = "#?\\d{1,4}(?:\\.\\d+)?(?:['’]?s\\b)?(?![\\w%#./×-]*\\d|[%#\\w])(?!\\s*(?:x|×|to|thru)\\s*\\d|\\s*(?:cases?|cs|cse?|bags?|sacks?|box(?:es)?|bxs?|pallets?|trays?|cans?|days?|weeks?|months?|hours?|people|guests|am|pm|more|less|or more|a|per|each)\\b)";
const BARE_NO = "(?<=\\b(?:no|not|without|w\\/o|except(?: for)?|exclud(?:e|ing)|minus|skip|omit|avoid|nor|hold|other than|(?:do not|don['’]?t|dont) (?:want|need|send|give|like|take|get)(?: me| us)?|(?:any(?:thing)?|all) but)(?: (?:the|any|those|that|in|a|size|count|number))* )";
const BARED = new RegExp(`${BARE_NO}${BARE}`, "gi");
const numbersIn = ({ brand, name, pack }: Item) => (`${brand} ${name} ${pack}`.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
/** The rest of a list of sizes: "no 16/20, 21/25 or 13/15". Not "no 16/20, 10 lb ribeye", where the last one starts another line. */
const MORE_SIZES = new RegExp(`(_size\\d+_)\\s*(?:,\\s*(?:(?:or|nor|and)\\s+)?|/\\s*|&\\s*|\\b(?:or|nor|and)\\s+)(?:no |not |any |the )*(${SIZE}|${BARE})(?=\\s*(?:$|[,.;:)!?/&+\\n]|\\b(?:or|nor|and|please|pls|thanks?|either|size)\\b))`, "i");
/** "No 5, 10 or 15 lb": the unit is said once, for all of them. */
const SHARED_UNIT = /((?:\b\d+(?:\.\d+)?(?:\s?,\s?(?:or |and )?|\s?\/\s?|\s(?:or|and|nor)\s))+)(\d+(?:\.\d+)?)\s?(lbs?|pounds?|#|oz|cts?|kgs?|gal|ml|l|pks?|packs?|dozen|doz|dz)(?![a-z])/gi;
function hold(query: string, names: string[]): string {
  const plain = (text: string) => text.toLowerCase().replace(/’/g, "'");
  const text = plain(query);
  return names
    .flatMap((name) => (/king size/i.test(name) ? [name, name.replace(/king size/gi, "kingsize")] : [name]))
    .filter((name) => HELD.test(name) && text.includes(plain(name)))
    .sort((a, b) => b.length - a.length)
    .reduce((held, name) => held.replace(new RegExp(`(?<![\\w])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]")}(?!\\w)`, "gi"), (same) => `_${same.replace(/\band\b/gi, " ").replace(/[^a-z0-9'’]+/gi, " ").trim().replace(/ /g, "_").replace(/\bm_m['’]?s(?![a-z])/i, "MMs")}_`), query);
}

interface List {
  items: Item[];
  /** The word on the list for one they typed, or nothing. */
  find: (word: string) => string;
  has: (item: Item, word: string) => boolean;
  names: string[];
  brands: string[];
  isFood: (word: string) => boolean;
}
const pairsIn = new WeakMap<Item, string>();
/** "No babyback" is no baby back: two words of a name typed as one. */
function joined(item: Item): string {
  let all = pairsIn.get(item);
  if (all === undefined) {
    const words = folded(`${item.brand} ${item.name}`).split(" ");
    pairsIn.set(item, (all = ` ${words.slice(1).map((word, i) => stem(`${words[i] ?? ""}${word}`)).join(" ")} `));
  }
  return all;
}
/** Head on, feet on. */
const HOFO = /\bhofo\b/i;
export function ruledOut(query: string, { items, find, has, names, brands, isFood }: List): RuledOut {
  const none = { left: query, fixed: query, out: [], mild: false, unread: false, open: false };
  const sizes: string[] = [];
  const nos = /\b(?:no|not|without|w\/o|except|minus|skip|omit|avoid|nor|than|instead of|but)\b/i;
  // Only after a "no" of some kind: "16/20 or 21/25" is what they want.
  const keep = (size: string) => `_size${sizes.push(size.trim()) - 1}_`;
  const near = folded(query);
  /** The word is in its name, or it's one of those without saying so. */
  const owns = (item: Item, word: string) => has(item, word) || belongs(item, stem(word), near) || (word.length > 6 && joined(item).includes(` ${stem(word)} `));
  const known = (word: string) => find(word) || (isKind(stem(word)) ? word : "");
  /** What a plain name on the list covers, or nothing when it isn't one. */
  const wanted = (text: string): Unwanted["is"] | undefined => {
    const [last = ""] = text.split(/[,;.\n]|\b(?:and|or)\b/).map((one) => one.trim()).filter((one) => /[a-z]{2}/i.test(one)).slice(-1);
    const words = folded(last.replace(/_size\d+_/g, " ")).split(" ").filter((word) => word && !SMALL.test(word) && !COMES_IN.test(word) && !/^(?:\d+|cs|cases?|lbs?|bags?|box(?:es)?|need|want|get|send|please|pls|can|hi|hello|but|with|just|only|have|you|do|order|give|show)$/.test(word)).map(known);
    const group = groupFor(words.join(" "), near);
    return words.length === 0 || words.includes("") ? undefined : group ? group.has : (item) => words.every((word) => owns(item, word));
  };
  let held = hold(query, [...names, ...brands])
    .replace(SHARED_UNIT, (same: string, more: string, last: string, unit: string, at: number, all: string) => (nos.test(all.slice(0, at)) && !names.some((name) => name.includes(same)) && !/^\s*\d+\/\d+\s*$/.test(`${more}${last}`) ? `${more.replace(/\d+(?:\.\d+)?/g, (one) => `${one} ${unit}`)}${last} ${unit}` : same))
    .replace(/(\d+\/\d+)\/(?=\d+\/\d+)/g, "$1, ")
    .replace(SIZED, (size: string, at: number, all: string) => (nos.test(all.slice(0, at)) ? keep(size) : size))
    // "Tomatoes no 10" is the can, unless some tomato here is printed with a 10.
    .replace(BARED, (size: string, at: number, all: string) => (/^(?:1|2|10)$/.test(size) && /\bno\s*$/i.test(all.slice(0, at)) && !items.some((item) => numbersIn(item).includes(+size) && wanted(all.slice(0, at).replace(/\W*\bno\s*$/i, ""))?.(item)) ? size : keep(size)));
  for (let last = ""; last !== held; ) [last, held] = [held, held.replace(MORE_SIZES, (_, one: string, more: string) => `${one} or ${keep(more)}`)];
  /** Sizes go back as they were typed. */
  const free = (text: string) => letGo(text.replace(/_size(\d+)_/g, (_, at: string) => sizes[+at] ?? ""));
  const nay = (text: string) => saysNo(text.replace(/_[\w'’]+_(?!\w)/g, "it").replace(/\bsugar (?=snap|bab)/gi, "").replace(HOW, " ").replace(new RegExp(`${DIET.source}|\\bgluten[ -]?free\\b`, "gi"), (same) => (/^organic$/i.test(same) ? same : " ")), names);
  if (held === query && !nay(query) && !SOFT.test(query)) return none;
  // "Ginger, Turmeric & Lime" is one name, comma and all.
  let left = held;
  let fixed = left;
  const out: Unwanted[] = [];
  let [mild, unread, spoken, open, within] = [false, false, false, false, false];
  /** "No Dole" and "no Tyson" turn down a maker, not a food. */
  const ownBrand = (said: string) => brands.some((brand) => folded(brand).split(" ").includes(said) || folded(brand) === said);
  /** Reads one thing they said no to. False when it isn't a word on the list. */
  const read = (body: string): boolean => {
    let all = true;
    for (const one of body.split(/\s*(?:,|\/|&|\+|\b(?:or|and|nor)\b)\s*(?:no |not |any )?/i)) {
      if (HOT.test(one)) mild = true;
      const size = /_size(\d+)_/.exec(one);
      const plain = one.replace(/_size\d+_/g, " ");
      const add = (unwanted: Unwanted) => (items.some(unwanted.is) ? out.push(unwanted) > 0 : (all = false));
      if (size) {
        const typed = sizes[+(size[1] ?? 0)] ?? "";
        const not = readSizes(typed.replace(/^#|['’]?s$/gi, "").replace(/\s(?:bags?|sacks?|box(?:es)?|cases?|tubs?|sizes?)$/i, "")).sizes;
        const bare = /^#?\d+(?:\.\d+)?(?:['’]?s)?$/i.test(typed) ? parseFloat(typed.replace("#", "")) : undefined;
        const on = folded(plain).split(" ").filter((part) => part && !SMALL.test(part) && !COMES_IN.test(part)).map(known);
        if (on.includes("") || not.length === 0) all = false;
        else add({ said: typed, words: on, is: (item) => on.every((word) => owns(item, word)) && (not.some((one) => hasSize(`${item.brand} ${item.name} ${item.pack}`, one)) || (bare !== undefined && numbersIn(item).includes(bare))) });
        continue;
      }
      const group = groupFor(folded(one).split(" ").filter((part) => part && !SMALL.test(part)).join(" "), near);
      if (group) {
        add({ said: letGo(one).trim().toLowerCase().replace(/^(?:the|any|all|more) /, ""), words: [], is: group.has, food: true });
        continue;
      }
      const words = one.split(/[\s_-]+/).filter((word) => word && !HOT.test(word));
      const meant = words.map((word) => ({ word, on: folded(word).split(" ").filter((part) => part && !SMALL.test(part) && !COMES_IN.test(part)).map((part) => [part, known(part)] as const) }));
      const said = meant.flatMap(({ on }) => on);
      // "100% Wheat": the number isn't what they mind
      const missing = said.filter(([part, there]) => !there && !/^\d+$/.test(part));
      if (said.length === 0 && !HOT.test(one) && one.trim()) all = false;
      if (missing.length > 0) all = false;
      // Nuts and salmon aren't on the list at all, so there's nothing to leave out and nothing to say about it.
      else if (said.some(([, there]) => there) && said.every(([, there]) => !there || items.some((item) => owns(item, there)))) {
        const on = said.flatMap(([, there]) => (there ? [there] : []));
        const flavor = on.every((word) => FLAVOR_STEMS.has(stem(word)));
        add({ said: on.join(" "), words: on, food: flavor || on.some(isFood) || !(ownBrand(on.join(" ")) || on.every((word) => KINDS_OF.has(word) || DESCRIBES.has(word) || CHANGES.has(word) || /^(?:frozen|chilled|fresh)$/.test(word))), is: (item) => on.every((word) => owns(item, word) || (HOFO.test(item.name) && /^(?:heads?|feet)$/.test(word))) || (flavor && (on.join(" ") === "sour" && item.category === "candy" ? !namesAnother(item, on) : assorted(item))) });
      }
      for (const { word, on } of meant) {
        const [[part = "", there = ""] = []] = on;
        if (on.length === 1 && there && there !== part) fixed = fixed.replace(new RegExp(`(?<![a-z0-9])${word.replace(/[^\w]/g, "\\$&")}(?![a-z0-9])`, "gi"), there);
      }
    }
    return all && body.trim() !== "";
  };
  for (let turn = 0; turn < 40; turn += 1) {
    const around = AROUND.map((pattern) => pattern.exec(left.replace(new RegExp(`${DIET.source}|\\b(?:gluten|wheat|dairy|nut|peanut|egg|soy)[ -]?free\\b`, "gi"), (same) => "_".repeat(same.length)))).find(Boolean);
    const said = around ?? SAID.exec(left);
    if (!said) break;
    // "Hold the order until Friday" isn't about food.
    if (read(said[1] ?? "")) spoken = true;
    else if (!/^\W*(?:and |please )*hold\b/i.test(said[0])) unread = true;
    const before = left.slice(0, said.index);
    let after = left.slice(said.index + said[0].length);
    // "Fruit except apples, bananas, mango" is no to all three. "Fruit, no apples, bananas" may not be.
    const list = around || /\bjust|only\b/i.test(said[0]) ? null : BARE_LIST.exec(after);
    const base = wanted(before);
    const whole = REST_OF.test(said[0]);
    if (list && (base || whole)) {
      const refused = out[out.length - 1];
      const pieces = list[0].split(",").map((one) => one.trim()).filter(Boolean);
      // "Lettuce, no iceberg, tomatoes": iceberg is a lettuce and tomatoes aren't, so that's the next thing they want.
      const inside = (is: Unwanted["is"]) => items.some((item) => is(item) && base?.(item));
      for (const one of pieces) {
        const theirs = wanted(one);
        if (!theirs) break;
        if (!whole && refused && inside(refused.is) && !inside(theirs)) break;
        if (!read(one)) unread = true;
        else if (!whole) {
          open = true;
          within ||= Boolean(refused && inside(refused.is) && inside(theirs));
        }
        after = after.slice(after.indexOf(one) + one.length);
      }
    }
    left = `${before} , ${after}`;
  }
  // "No thighs chicken", "no red onions": the cut or the color is what they don't want, and the food is.
  const last = out[out.length - 1];
  const food = last?.words[last.words.length - 1] ?? "";
  if (last && last.words.length > 1 && !unread && FOOD_LAST.test(food)) {
    const rest = left.replace(/\b(?:\d+ ?(?:cases?|cs|lbs?|bags?|boxes)|please|pls|only|just|ones?|is|are|the|fine|instead)\b/gi, " ");
    // "No red onions, white ones only"
    if (!/[a-z]{3}/i.test(rest)) left = `${food} ${left}`;
    else if ((rest.match(/[a-z]+/gi) ?? []).every((word) => KINDS_OF.has(word.toLowerCase()) || word.toLowerCase() === "regular")) left = `${rest.trim()} ${food}`;
  }
  left = left
    .replace(/\(\s*,?\s*\)?|\)/g, " ")
    .replace(/\bfor (?:me|us|him|her|them|my [a-z]+)\b/gi, " ")
    .replace(/\s*(?:,\s*)+/g, ", ")
    .replace(/^(?:[\s,]|(?:but|and|or|just)\b)+|(?:[\s,]|\b(?:but|and|or|just|with|i|we|are|am|def|definitely|anything|instead|please|pls))+$/gi, "")
    .trim();
  if (out.length === 0 && !mild && !unread && !spoken && !nay(left)) return none;
  return { left: free(left).trim(), fixed: free(fixed), out, mild, unread: unread || nay(left), open, within };
}
