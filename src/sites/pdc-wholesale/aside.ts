import { ruledOut } from "../../kit/guard";
import type { Item } from "./data";
import { NOT_WANTED } from "./middle";

/**
 * Things buyers turn down by a name the list doesn't print, or that would be read as something wider: "the little packets" are the
 * portion packs, and "no hot sauce" says nothing about soy sauce. The order is read without them, and their rows never show.
 */
interface Named {
  said: string;
  words: string;
  /** Is it one, given how they said it? */
  is: (item: Item, typed: string) => boolean;
}
/** What came off their order. */
type Off = { said: string; is: (item: Item) => boolean };
const PLANT = "(?:oat|almond|soy|coconut|rice|cashew) ?milks?";
const names = (pattern: RegExp) => ({ name }: Item) => pattern.test(name);
const NAMED: Named[] = [
  {
    said: "single-serve packets",
    words: "(?:(?:little|small|tiny|mini|individual|single|portion|pc) )*(?:packets?|pkts?|sachets?)|(?:little |small |individual )?single[ -]serv(?:e|ing)s?(?: (?:packs?|cups?|ones?|sizes?))?|(?:little |small )?(?:individual|portion)(?:[ -]control)?(?: (?:packs?|portions?|servings?|cups?|sizes?|ones?))|portions|individuals|pc(?: (?:packs?|ones?|items?))?",
    is: names(/^PC /),
  },
  // Every Denanche' drizzle is one, whether or not its name says it.
  { said: "hot sauce", words: "hot sauces?", is: (item) => /hot sauce/i.test(item.name) || item.brand.startsWith("Denanche") },
  { said: "oat milk", words: `${PLANT}(?:(?:\\s*[,/&]\\s*|\\s+)(?:(?:or|and|nor|no) )*${PLANT})*`, is: ({ name }, typed) => /\boat milk/i.test(name) && /\boat/i.test(typed) },
  // None of these is on the list, so there's nothing to hold an order for.
  { said: "", words: "(?:hoagie|hot ?dog|hamburger|burger|dinner|sandwich|sub|slider|kaiser) (?:rolls?|buns?)", is: () => false },
];
const refuses = NAMED.map((named) => ({
  ...named,
  all: new RegExp(`[\\s,;(]*(?:\\b(?:but|and|please|pls)\\s+)?(?<![a-z'\u2019])${NOT_WANTED} (?:in )?(?:${named.words})\\s*\\)?(?=\\s*(?:$|[,;.!?\\n]|(?:please|pls|thanks?|thx|tnx|but|just|only|no|not|and (?:no|not|just|only|\\d|an?))\\b))`, "gi"),
}));

/** The order without those, and what they were. */
export function setNamedAside(query: string): { left: string; out: Off[] } {
  const out: Off[] = [];
  let left = query;
  for (const { all, said, is } of refuses) left = left.replace(all, (typed) => (out.push({ said, is: (item) => is(item, typed) }), ""));
  if (out.some(({ said }) => /packets/.test(said))) left = left.replace(/\b(?:big|large|bulk) (?=[a-z])/gi, "");
  return { left: left.replace(/^[\s,;.]+/, ""), out };
}
let last: { text: string; out: Off[] } = { text: "", out: [] };
/** Does this row go by one of those names? */
export function namedAside(text: string, item: Item): boolean {
  if (last.text !== text) last = { text, out: setNamedAside(text).out };
  return last.out.some(({ is }) => is(item));
}

/** "Because our customers hate them" is why, and nothing to look for. */
const REASON = /[\s,]+(?:(?:because|cuz|coz|cause|bec)(?: of)? [^,.;!?\n]+|(?:(?:our|my|the) [a-z]+|they|we|i|nobody|no one)(?: (?:all|really|just))* (?:hates?|(?:do not|don['’]?t|does not|doesn['’]?t|won['’]?t|never) (?:like|eat|buy|want|touch|finish|use)|can['’]?t stand|(?:eats?|buys?|wants?|likes?)) (?:it|them|those|that|these))(?=\s*(?:$|[,.;!?\n]))/gi;
const DAY = "(?:(?:this|next|on) )?(?:(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?|today|tomorrow|tonight|weekend)";
const GUESTS = "(?:for|of|with) (?:about |around )?\\d+(?: ?(?:ppl|people|pax|guests?|persons?|kids|heads?))?";
/** "Party for 100 ppl", "bbq Saturday": what it's for. */
const OCCASION = new RegExp(`(?:\\b(?:for|having|its|it['’]s) )?(?:\\b(?:a|an|the|our|my|this|big|birthday|office|beach|family|kids|kid['’]?s|children['’]?s|staff|school|company|christmas|holiday|new year['’]?s?|pool|house|dinner|watch|super bowl) )*\\b(?:party(?! ?(?:wings?|packs?|sizes?|mix|platters?|trays?))(?: ${DAY})?(?: ${GUESTS})?|(?:bbq|barbecue|fiesta|cookout|wedding|christening|graduation)(?: ${DAY}| ${GUESTS})+)[\\s,.;:-]*(?:(?:i|we) )?(?:need )?`, "gi");
/** The same order in fewer words. */
const SHORT: [RegExp, string][] = [
  [/(^|[\s,;])!(?=[a-z]{3})/gi, "$1no "],
  [/^\s*no need (?:the |of )?([a-z][a-z ]*?), ([a-z][a-z ]*?) (?:lang|lng|only)\s*$/i, "$2, no $1"],
  [/^\s*(?:is|are) there no more ([a-z][a-z ]*?)\s*\?*\s*$/i, "$1"],
  [/^\s*([a-z][a-z ]{2,30}?) x\s*,\s*(.+)$/i, "$2, no $1"],
  [/\b(?:without|no) (?:any )?breading\b/gi, "not breaded"],
  // "Shrimp, no cooked cuts": the no is on "cooked".
  [/\b(without|no|not) ((?:any )?(?!(?:cold|other|more|special|custom)\b)[a-z-]+) cuts\b/gi, "$1 $2"],
  [/(\b(?:without|no|not) [a-z]+) and (?=(?:an? )?(?:\d+ )?(?:cases?|cs|bags?|box(?:es)?) )/gi, "$1, "],
];
/** "Gum... no wait, cookies", "2 cs ribeye, get thighs instead", "change pork belly to pork butt". */
const PLEASE = "(?:(?:and|but|then|actually|or rather|just|please|pls|ok|i|we|i['\u2019]?ll|we['\u2019]?ll|let['\u2019]?s|can|could|you|u) )*";
const SEND = `${PLEASE}(?:(?:make (?:it|that)|change (?:it|that) to|switch (?:it|that)? ?to|get|give|send|do|want|need|use|take|bring|have)(?: me| us)? )?`;
const ITEM = "[^,;.!?()\\n]";
const KEEP = "(?<!\\b(?:don['\u2019]?t|do not|not|never|won['\u2019]?t|can['\u2019]?t) )";
const TRADES: RegExp[] = [
  new RegExp(`(?<!${ITEM})(${ITEM}{3,60}?)(?:[ ,;.]*[,;.] *| [-\u2013\u2014] | (?=(?:but|then) ))${SEND}(${ITEM}{3,40}?),? instead(?! of)\\b`, "gi"),
  new RegExp(`(?<!${ITEM})(${ITEM}{3,60}?)[ ,;.]+(?:oh |oops |sorry |actually )*(?:no,? wait|wait,? no|actually,? no)[ ,;.]+${SEND}(${ITEM}{3,})`, "gi"),
  new RegExp(`${KEEP}\\b(?:swap|switch|replace|trade|exchange|change)(?: out)? (?!(?:it|that|this|them|to|from|in)\\b)(${ITEM}{3,40}?) (?:for|to|with) (${ITEM}{3,})`, "gi"),
];
/** The other way around: "swap in pork butt for pork belly", "swap pork butt in for the pork belly". Two swaps in one go are for a person. */
const SWAP_IN = new RegExp(`${KEEP}\\b(?:swap|switch|sub|trade) (?:in (?:the |some )?(${ITEM}{3,40}?)|(?!(?:in|it|that|this|them)\\b)(${ITEM}{3,40}?) in) for ((?:(?! and )${ITEM}){3,})(?=[,;.!?()\\n]|$)`, "gi");
const AMOUNT = /^\s*(?:(?:the|my|our|all|please|pls|can|could|i|we|you|need|want|send|get|give|me|us|of|\d+(?:\.\d+)?|cs|cases?|boxe?s?|bags?|dozen|dz|lbs?) )*/i;
/** "Cancel last week's tripe, send pork belly instead" already says so. */
const CALLED_OFF = /^(?:cancel|skip|drop|forget|remove|scratch|hold|stop|lose|minus|leave)\b/i;
/** The new one stays where it was, and the old one is a no at the end. Only when the shared last check reads it as turned down too. */
function traded(query: string): string {
  const off: string[] = [];
  const trade = (all: string, about: string, next: string) => {
    const old = about.replace(AMOUNT, "").replace(/ (?:please|pls|thanks|thx)$/i, "").trim();
    if (!old || CALLED_OFF.test(old) || !ruledOut(all, old)) return all;
    off.push(old);
    return next.trim();
  };
  let text = query.replace(SWAP_IN, (all: string, first: string | undefined, second: string | undefined, about: string) => trade(all, about, first ?? second ?? ""));
  for (const said of TRADES) text = text.replace(said, trade);
  return off.length > 0 ? [text.replace(/[\s,;.!?]+$/, ""), ...off.map((old) => `no ${old}`)].join(", ") : query;
}
export function inFull(query: string): string {
  let text = traded(query).replace(REASON, "");
  if (!/\bwings?\b/i.test(query) || !/\bparty\b/i.test(query)) text = text.replace(OCCASION, " ");
  for (const [short, full] of SHORT) text = text.replace(short, full);
  return text === query ? query : text.trim();
}
