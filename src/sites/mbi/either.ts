/**
 * Two things in one order, one wanted and one not: "I'm good on ketchup, just the BBQ sauce", "chips next month, cookies now",
 * "swap Lay's for Doritos". Only the wording is read here. find.ts looks each side up by itself.
 */
export interface Either {
  yes: string;
  no: string;
  /** "I'm good on ketchup, BBQ sauce" could be one of each or two they have, so the page asks before it shows the second. */
  unsure?: boolean;
  /** Split between two words, with nothing there to say so. */
  guess?: boolean;
}

const HELLO = String.raw`^\s*(?:(?:so|ok|okay|hi|hey|hello|yeah|actually|and|but|well|oh)[\s,!.]+)*`;
const END = String.raw`[\s.!?]*$`;
const WANT = String.raw`(?:(?:so|but|and|then)\s+)?(?:(?:we|i)\s+)?(?:(?:just|only)(?:\s+(?:need|want|send|get|do|the|some|add|bring))*|need|want|send(?:\s+(?:us|me))?|(?:get|give|bring)\s+(?:us|me))\s+(?:the\s+|some\s+)?`;
const HAVE = String.raw`(?:(?:i\s?['’]?m|i\s+am|we\s?['’]?re|we\s+are|we\s+r|i|we|i['’]?ve|we['’]?ve)\s+)?(?:(?:all|still|already|pretty|really|quite|totally|currently)\s+)*(?:(?:good|set|fine|ok|okay|covered)\s+(?:on|for)|(?:loaded|stocked|overstocked|overloaded|full)(?:\s+up)?\s+(?:with|on|of)|(?:(?:have|got|ended\s+up\s+with|(?:am|are|is)\s+left\s+with)\s+)?(?:enough|plenty|too\s+(?:much|many)|(?:a\s+lot|lots|tons|loads)\s+of)(?:\s+of)?)\s+(?:the\s+|our\s+)?`;
const DAY = String.raw`(?:(?:next|this)\s+)?(?:mon|tues?|wed(?:nes)?|thurs?|thu|fri|sat(?:ur)?|sun)(?:day)?|tomorrow|(?:the\s+)?(?:weekend|\d{1,2}(?:st|nd|rd|th)?)|next\s+\w+|(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)\p{L}*(?:\s+\d{1,2})?`;
const NOT_YET = String.raw`(?:(?:is\s+|are\s+)?not\s+(?:un)?(?:till?|before)\s+(?:${DAY}))`;
const LATER = String.raw`(?:(?:can\s+wait\s+(?:un)?till?\s+|(?:for|on)\s+(?:the\s+)?)?next\s+(?:week|month|time|order|year|delivery|round)|later(?:\s+on)?|another\s+time|${NOT_YET})`;
const NOW = String.raw`(?:right\s+now|for\s+now|now|today|tonight|this\s+(?:week|time|order|month)|asap|first)`;
const GAP = String.raw`(?:\s*[,;.–-]\s*|\s+)(?:(?:and|but|so)\s+)?`;
const ASK = String.raw`(?:(?:can|could|would|may)\s+(?:we|you|u|i)(?:\s+(?:please|pls))?|please|pls|(?:we|i)(?:\s+(?:want|need|would\s+like)|['’]d\s+like)\s+to|let['’]?s|time\s+to|want\s+to|need\s+to)\s+`;
const OURS = String.raw`(?:(?:the|our|my|usual|regular|last\s+week['’]?s)\s+)*`;
const WHEN = String.raw`(?:\s+(?:this|next)\s+(?:time|week|month|order)|\s+(?:today|tomorrow|now|please|pls|thanks?|from\s+now\s+on|going\s+forward))*`;

const made = (source: string) => new RegExp(source, "iu");
const made2 = (source: string) => new RegExp(source, "giu");
const HAD = String.raw`(?:(?:we|i)\s+(?:got|had|ordered|bought|took|did|used)\s+|(?:it\s+)?was\s+|you\s+sent\s+(?:us\s+)?)?`;
const [LAST, THIS] = [String.raw`last\s+(?:time|week|month|order|delivery|year)`, String.raw`this\s+(?:time|week|month|order|delivery|year|round)`];
/** Tried in order. The names say which side is which. */
const FORMS: RegExp[] = [
  // "2 cs ketchup, scratch the ketchup, get oats instead"
  made(`${HELLO}(?:\\d+\\s*(?:cs|cases?|boxes|bx)?\\s*(?:of\\s+)?)?(?<no>[^,;.]+?)\\s*[,;.]\\s*(?:actually\\s+)?(?:scratch|cancel|drop|remove|skip|forget|lose|delete|nix)\\s+(?:the\\s+|that\\s+)?\\k<no>\\s*[,;.]\\s*(?:(?:just|and|then)\\s+)*(?:get|send|add|need|want|give\\s+(?:us|me))\\s+(?:the\\s+|some\\s+)?(?<yes>.+?)(?:\\s+instead)?${WHEN}${END}`),
  made(`${HELLO}not\\s+(?!only\\b|just\\b|sure\\b)(?:the\\s+)?(?<no>[^,;.]+?)\\s*,?\\s+but\\s+(?:the\\s+)?(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}(?:(?:we|i)(?:['’]?ve)?\\s+)?(?:already|still)\\s+(?:have|got)\\s+(?:some\\s+|the\\s+)?(?<no>[^,;.]+?)${GAP}(?:${WANT}|looking\\s+for\\s+|(?=\\d))(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}(?:(?:we['’]?re|i['’]?m)\\s+)?(?:returning|sending\\s+back|return)\\s+(?:the\\s+)?(?<no>[^,;.]+?)${GAP}${WANT}(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}${HAVE}(?<no>.+?)${GAP}${WANT}(?<yes>.+?)${END}`),
  made(`${HELLO}${HAVE}(?<no>(?:[^,;.]|\\.(?=\\S))+?)\\s*[,;.]\\s*(?<yes>[^,;]+?)\\s+(?:please|pls|plz)${END}`),
  made(`${HELLO}(?:just\\s+|only\\s+)?(?:the\\s+)?(?<yes>(?:[^,;.]|\\.(?=\\S))+?)\\s*[,;.]\\s*(?:but\\s+|and\\s+)?(?:i\\s?['’]?m|i\\s+am|we\\s?['’]?re|we\\s+are|we|i)\\s+${HAVE}(?<no>[^,;]+?)${END}`),
  made(`${HELLO}(?<no>.+?)\\s+${LATER}${GAP}(?:(?:just|only)\\s+)?(?<yes>.+?)\\s+${NOW}${END}`),
  made(`${HELLO}(?<no>.+?)\\s+${LATER}${GAP}${NOW}\\s*,?\\s+(?:(?:just|only)\\s+)?(?<yes>.+?)${END}`),
  made(`${HELLO}(?<yes>.+?)\\s+${NOW}${GAP}(?<no>.+?)\\s+${LATER}${END}`),
  made(`${HELLO}(?<no>(?:[^,;.]|\\.(?=\\S))+?)\\s+${NOT_YET}\\s*[,;.]\\s*(?:and\\s+|but\\s+)?(?<yes>.+?)${END}`),
  made(`${HELLO}(?<yes>.+?)\\s*[,;.]\\s*(?:and\\s+|but\\s+)?(?<no>(?:[^,;.]|\\.(?=\\S))+?)\\s+${NOT_YET}${END}`),
  made(`${HELLO}(?:${ASK})?(?:(?:do|have|get|take|send)\\s+)?(?<yes>.+?)\\s+(?:instead\\s+of|in\\s+place\\s+of|rather\\s+than)\\s+${OURS}(?<no>(?:[^,;.]|\\.(?=\\S))+?)${WHEN}${END}`),
  made(`${HELLO}(?:instead\\s+of|in\\s+place\\s+of|rather\\s+than)\\s+${OURS}(?<no>[^,;]+?)\\s*[,;]\\s*(?:${WANT}|(?:${ASK})(?:have|get|do)\\s+)?(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}(?:instead\\s+of|in\\s+place\\s+of|rather\\s+than)\\s+${OURS}(?<no>[^,;]+?)\\s+(?:${ASK}(?:have|get|do|send|order|try)|${WANT})\\s*(?:the\\s+|some\\s+)?(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}(?:please\\s+)?(?:don['’]?t|do\\s+not)\\s+(?:include|send|put|add|bring)\\s+(?:any\\s+|the\\s+)?(?<no>[^,;.]+?)\\s+with\\s+(?:my|our|this|the)\\s+(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}(?:nobody|no\\s+one|(?:the\\s+|our\\s+|my\\s+)?(?:customers?|guests?|people|kids|staff|crew|they)(?:\\s+(?:here|really))*\\s+(?:don['’]?t|do\\s+not|doesn['’]?t|never|won['’]?t))\\s+(?:really\\s+|even\\s+)?(?:buys?|likes?|wants?|eats?|orders?|drinks?|touch(?:es)?|picks?)\\s+(?:the\\s+)?(?<no>(?:[^,;.]|\\.(?=\\S))+?)\\s*[,;.]\\s*(?:so\\s+|but\\s+)?${WANT}(?<yes>.+?)(?:\\s+instead)?${WHEN}${END}`),
  made(`${HELLO}(?:(?:we|i)\\s+|you\\s+(?:guys\\s+)?)?(?:got|received|sent|delivered|brought)\\s+(?:us\\s+|me\\s+)?(?:the\\s+)?(?<no>.+?)${GAP}(?:(?:we|i)\\s+)?(?:wanted|ordered|needed|asked\\s+for|meant)\\s+(?:the\\s+)?(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}yes\\s+(?:to|on|for)\\s+(?:the\\s+)?(?<yes>.+?)${GAP}no\\s+(?:to|on|for)\\s+(?:the\\s+)?(?<no>.+?)${WHEN}${END}`),
  made(`${HELLO}no\\s+(?:to|on|for)\\s+(?:the\\s+)?(?<no>.+?)${GAP}yes\\s+(?:to|on|for)\\s+(?:the\\s+)?(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}${HAD}(?<no>.+?)\\s+${LAST}${GAP}${THIS}\\s*,?\\s*(?:${WANT})(?!same|again|more|another|double)(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}(?<no>(?:[^,;.]|\\.(?=\\S))+?)\\s*,?\\s+(?:(?:is|are)\\s+)?(?:no\\s+longer|not)\\s+needed\\s*[,;.]\\s*(?:just\\s+|only\\s+|but\\s+)?(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}(?:it['’]?s\\s+)?(?:no\\s+problem|no\\s+worries|fine|ok|okay|all\\s+good)\\s+if\\s+(?:you\\s?['’]?re\\s+|you\\s+are\\s+)?out\\s+of\\s+(?:the\\s+)?(?<no>.+?)\\s*[,;.]\\s*(?<yes>.+?)(?:\\s+(?:is|are|will\\s+be|would\\s+be)\\s+(?:fine|ok|okay|good|great))?${WHEN}${END}`),
  // "5 cs ketchup, Doritos later": only what has an amount of its own is wanted. "Doritos, ketchup can wait" is about both.
  made(`${HELLO}(?<yes>\\d+\\s[^,;]+?(?:\\s*[,;]\\s*\\d+\\s[^,;]+?)*)\\s*[,;.]\\s*(?:and\\s+|but\\s+)?(?:the\\s+)?(?<no>(?!\\d)(?:(?!\\bcan\\s+wait\\b)(?:[^,;.]|\\.(?=\\S)))+?)\\s+(?!can\\s+wait\\b)${LATER}${END}`),
  made(`${HELLO}${LAST}\\s*,?\\s*${HAD}(?<no>.+?)${GAP}${THIS}\\s*,?\\s*(?:${WANT})?(?!same|again|more|another|double)(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}${HAD}(?<no>.+?)\\s+${LAST}${GAP}(?:${WANT})?(?!same|again|more|another|double)(?<yes>.+?)\\s+${THIS}${END}`),
  made(`${HELLO}(?:${ASK})?(?:swap(?:\\s+out)?|trade|exchange)\\s+${OURS}(?<no>.+?)\\s+(?:for|to|with)\\s+(?:the\\s+|some\\s+)?(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}(?:${ASK})?(?:switch(?:ing)?|chang(?:e|ing)|move|moving)\\s+(?:us\\s+|me\\s+|over\\s+)?(?:from\\s+)?${OURS}(?<no>.+?)\\s+(?:over\\s+)?(?:to|for|with)\\s+(?:the\\s+|some\\s+)?(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}(?:${ASK})?(?:switch(?:ing)?|chang(?:e|ing)|move|moving)\\s+(?:us\\s+|me\\s+)?(?:over\\s+|back\\s+)?to\\s+(?:the\\s+)?(?<yes>.+?)\\s+from\\s+${OURS}(?<no>.+?)${WHEN}${END}`),
  made(`${HELLO}(?:${ASK})?(?:replace|sub(?:stitute)?(?:\\s+out)?)\\s+${OURS}(?<no>.+?)\\s+(?:with|by)\\s+(?:the\\s+|some\\s+)?(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}(?:${ASK})?(?:get\\s+rid\\s+of|take\\s+(?:off|out)|remove|drop|cancel|ditch|scratch|lose|delete|bin|nix|toss)\\s+(?:the\\s+)?(?<no>.+?)${GAP}(?:then\\s+)?(?:add|put\\s+(?:in|on)|send|get|give\\s+(?:us|me))\\s+(?:in\\s+|on\\s+)?(?:the\\s+|some\\s+)?(?<yes>.+?)${WHEN}${END}`),
  made(`${HELLO}(?:${ASK})?(?:add|send|get)\\s+(?:the\\s+|some\\s+)?(?<yes>.+?)${GAP}(?:get\\s+rid\\s+of|take\\s+(?:off|out)|remove|drop|cancel|ditch|scratch|lose|delete|bin|nix|toss)\\s+(?:the\\s+)?(?<no>.+?)${WHEN}${END}`),
  made(`${HELLO}(?:the\\s+)?(?<no>(?:[^,;.]|\\.(?=\\S))+?)\\s+(?:is|are|was|were|got|gets)\\s+(?:(?:way|just|a\\s+bit|always|getting|now)\\s+)*(?:too\\s+\\w+|(?:sold\\s+)?out|gone|expensive|pricey|no\\s+good|bad)\\s*[,;.]\\s*(?:so\\s+|but\\s+)?(?:${WANT})?(?<yes>.+?)\\s+instead${WHEN}${END}`),
  made(`${HELLO}(?:(?:we|i)\\s+)?never\\s+(?:really\\s+)?(?:use|buy|eat|drink|order|need|sell|carry|want|touch)\\s+(?:the\\s+)?(?<no>(?:[^,;.]|\\.(?=\\S))+?)\\s*[,;.]\\s*(?:so\\s+|but\\s+)?(?:what|which|any|do\\s+you\\s+have|have\\s+you\\s+got|got|just|need|send)\\s+(?:other\\s+|any\\s+|kinds?\\s+of\\s+)?(?<yes>.+?)(?:\\s+(?:do\\s+you|you|have\\s+you)\\s+(?:have|got|carry|sell))?${WHEN}${END}`),
  made(`${HELLO}(?:no\\s+more|no|stop(?:\\s+sending)?|enough|done\\s+with|not)\\s+(?:of\\s+)?(?:the\\s+)?(?<no>(?:[^,;.]|\\.(?=\\S))+?)\\s*[,;.]\\s*(?:but\\s+|and\\s+)?(?:${WANT})?(?<yes>[^,;]+?)\\s+instead${WHEN}${END}`),
];
/** "Minus beef: 2 cs pizza". "W/o milk: creamer 2" may be about what's in it, so it isn't read here. */
const MINUS = made(`${HELLO}(?:minus|skip|less)\\s+(?:the\\s+)?(?<no>[^,;.:]+?)\\s*:\\s*(?:${WANT})?(?<yes>.+?)${END}`);
const NO_COMMA = made(`${HELLO}(?:no\\s+more|no|stop(?:\\s+sending)?|enough|done\\s+with)\\s+(?:of\\s+)?(?:the\\s+)?(?<both>(?:[^,;.]|\\.(?=\\S))+?)\\s+instead${WHEN}${END}`);
const TWO = made(`${HELLO}${HAVE}(?<no>(?:[^,;.]|\\.(?=\\S))+?)\\s*,\\s*(?<yes>(?:[^,;.]|\\.(?=\\S))+?)${END}`);

const ANSWER = String.raw`\s*((?!(?:no|yes)\b)[\p{L}\d][^,;:=()\n]*?)\s*[:=(,]?\s*(?<![\p{L}])(yes|yep|ok|no|nope)(?![\p{L}])\s*\)?(?:\s*[,;.]\s*|\s+|$)`;
/** Each way the words split into one wanted and one not. The first that names two real things wins. */
export function eithers(text: string): Either[] {
  const got: Either[] = [];
  const counted = counts(text);
  if (counted) return [counted];
  for (const form of [...FORMS, MINUS]) {
    const { yes, no } = form.exec(text)?.groups ?? {};
    if (yes && no) got.push({ yes, no });
  }
  // "Ketchup: no Doritos: yes", "ketchup no, Doritos yes": each thing with its own answer after it.
  if (new RegExp(`^(?:${ANSWER})+[\\s.!]*$`, "iu").test(text)) {
    const each = [...text.matchAll(new RegExp(ANSWER, "giu"))].map(([, name = "", answer = ""]) => ({ name: name.trim(), wanted: /^(?:y|ok)/i.test(answer) }));
    const [ours, theirs] = [each.filter(({ wanted }) => wanted), each.filter(({ wanted }) => !wanted)];
    if (ours.length > 0 && theirs.length > 0) got.unshift({ yes: ours.map(({ name }) => name).join(", "), no: theirs.map(({ name }) => name).join(", ") });
  }
  const words = NO_COMMA.exec(text)?.groups?.both?.split(/\s+/) ?? [];
  for (let at = words.length - 1; at > 0 && words.length <= 8; at -= 1) got.push({ no: words.slice(0, at).join(" "), yes: words.slice(at).join(" "), guess: true });
  const { yes, no } = TWO.exec(text)?.groups ?? {};
  if (got.length === 0 && yes && no) got.push({ yes, no, unsure: true });
  return got;
}

const ABOUT = String.raw`(?:(?:p\.?\s?o\.?|purchase\s+order|invoice|inv|account|acct|a\/c|ref(?:erence)?|quote)\.?\s*(?:(?:no|num(?:ber)?|id)\b\.?)?\s*(?:is\s+)?[:#]*|(?:order|customer|cust|job|ticket)\s*(?:#|(?:no|num(?:ber)?|id)\b\.?\s*[:#]?))`;
const PAPER = new RegExp(String.raw`(^|[\s,;:(–-])(?:(?:for|on|under|per|re|against|our|my|the|this\s+is)[\s:]+)*${ABOUT}\s*[a-z]{0,4}-?\d{2,}[\w/-]*\)?(?=$|[\s,;:.)!–-])`, "giu");
/** "Toothpaste PO 5512", "invoice #88213: ketchup": the paperwork, not the thing. */
export const withoutPaper = (text: string) => text.replace(PAPER, "$1 ").replace(/^[\s,;:.–-]+|[\s,;:–-]+$/g, "").replace(/\s*[,;:]\s*(?=[,;:])/g, "");

/** "No flavor", "plain", "original": the kind that prints no flavor. */
export const NO_FLAVOR = /\b(?:(?:no|without|w\/o|zero) (?:any |added )?flavou?r(?:s(?! of\b)|ed(?! \p{L}))?(?!\p{L}|s of\b|ed\b)|(?:un|non[- ]?)flavou?red|flavou?r(?:less|[- ]free)|not flavou?red|plain|(?<!\b(?:ensure|anchor|mammoth|sauce,?) )original(?! (?:fix|soft|sweet|shake|spread)))\b(?! (?:text|colou?r|box|packag\w*|bag))/iu;
/** "No scent", "unscented", "fragrance free": none of our rows says. */
export const NO_SCENT = /\b(?:(?:no|without|w\/o|zero) (?:any |added )?(?:scents?|fragrances?|perfumes?|smell)|un(?:scented|perfumed)|(?:scent|fragrance|perfume)[- ]?(?:free|less)|not scented)\b/i;

/** "No bags", "no lids": how to pack it. We sell none of them. "Milk, no straw" may be on its way to strawberry. */
export const PACKING = /(?:^\s*|[\s,.;]+)(?:and |but |with )?(?:no|without|w\/o|skip the|hold the) (?:any |plastic |paper |extra |shopping )*(?:bags?|lids?|straws|napkins?|labels?|stickers?|utensils?|cutlery|ice(?! ?(?:cream|cold|coffee|tea|bars?|pops?)))(?=\s*(?:$|[,.;!?\n]|please\b|pls\b|just\b|only\b|thanks?\b))\s*(?:please|pls)?/giu;
/** "Call before delivery - ask for Joe": a note to the driver. */
export const NOTE = /[\s,.;–-]+(?:(?:and|but|please|pls|just) )*(?:(?:call|text|ring|phone) (?:me |us )?(?:first|ahead|before|when|upon|on|once|if)(?!\p{L})[^,.;\n]*|ask for \p{L}+)(?:\s*[-–,]\s*ask for \p{L}+)?[\s.!]*$/iu;
/** "No substitutes": only the thing itself, and nothing close. */
export const NO_SUBSTITUTES = /[\s,.;(–-]*(?:(?:and|but|please|pls) )*(?:no|without) (?:any )?(?:subs|substitut(?:es?|ions?|ing)|alternatives?|replacements?)(?: please| pls)?\)?(?:[\s.!]*$|(?=\s+(?:for|at|to|by|on|deliver\w*)(?!\p{L})))/iu;
/** "Don't swap ketchup for Doritos": which of the two is on the order, it doesn't say. */
export const NO_SWAPPING = /\b(?:do ?n[o'’]?t|do not|never|did ?n[o'’]?t|did not) (?:ever |please )?(?:swap|switch|trade|exchange)(?:ed|ped)? .+ (?:for|to|with) /iu;

/** What people can't eat, more often than what they don't order: "no nuts, chocolate instead". No row says what's inside, so the page asks. */
const CANT_EAT = /^(?:(?:the|any|all|our|more|of) )*(?:(?:tree|mixed) )?(?:nuts?|peanuts?|almonds?|cashews?|walnuts?|hazelnuts?|pistachios?|dairy|lactose|gluten|wheat|soy|eggs?|sesame|shellfish|seafood|shrimp|crab|sugar|pork|gelatine?|alcohol|caffeine|msg|garlic|onions?|cinnamon|coconut)\b(?! joy)/i;
const EATEN = /\bnever (?:really )?(?:eat|drink|touch)\b/i;
/** "Loaded with eggs, just the ketchup" is about the shelf. Nuts and dairy are in too many rows to say "we left out nuts". */
const ON_THE_SHELF = /\b(?:good|set|fine|covered|loaded|stocked|overstocked|enough|plenty|swap|switch|next|later)\b/i;
export const mayBeInside = (text: string, no: string) =>
  (CANT_EAT.test(no.trim()) && !(ON_THE_SHELF.test(text) && !/nut|almond|cashew|pistachio|dairy|lactose|gluten|wheat|soy/i.test(no))) || (EATEN.test(text) && /\b(?:milk|fish|macadamias?|beef|chicken|butter|cheese|cream|chocolate)\b/i.test(no));

const BOTH = [
  made(`${HELLO}(?:besides|aside\\s+from|on\\s+top\\s+of|along\\s+with|in\\s+addition\\s+to)\\s+(?:the\\s+)?(?<a>[^,;.]+?)\\s*,?\\s+(?:(?:we|i)(?:['’]d)?\\s+)?(?:(?:also|will)\\s+)*(?:need|want|like|get|take|send)\\s+(?:some\\s+|the\\s+)?(?<b>.+?)${END}`),
  made(`${HELLO}(?<a>.+?)\\s*,?\\s+if\\s+(?:you\\s+have|you\\s+got|you['’]?ve\\s+got|you\\s+carry|in\\s+stock|available|possible)(?:\\s+(?:it|them|any|some))?\\s*[,;.]\\s*(?:and\\s+|but\\s+)?(?:if\\s+not|otherwise|or\\s+else|else)\\s*,?\\s+(?:then\\s+)?(?:just\\s+)?(?<b>.+?)${END}`),
  made(`${HELLO}(?<a>[^,;.]+?)\\s*[,;.]?\\s+(?:(?:and|or|but)\\s+)?if\\s+not\\s*,?\\s+(?:then\\s+)?(?<b>.+?)${END}`),
];
const FALLBACK = made(`${HELLO}(?<a>[^,;.]+?)\\s*,?\\s+if\\s+(?:there['’]?s\\s+|you\\s+have\\s+|you['’]?re\\s+out\\s+of\\s+)?(?:no\\s+)?(?<b>[^,;.]+?)${END}`);
/** "Besides ketchup we also need gum", "ketchup if you have it, if not BBQ sauce", "gum if no ketchup": they'd take either, so nothing is ruled out. */
export function bothOf(text: string): { a: string; b: string } | undefined {
  const all = BOTH.map((form) => form.exec(text)?.groups);
  if (all[0] && !/\b(?:also|too|as well|in addition|on top|along with)\b/i.test(text)) all[0] = undefined;
  const last = /\bif\s+(?:(?:there['’]?s\s+|you\s+have\s+)?no|you['’]?re\s+out\s+of)\s/i.test(text) ? FALLBACK.exec(text)?.groups : undefined;
  const { a, b } = [...all, last].find((got) => got?.a && got.b) ?? {};
  if (!a || !b) return undefined;
  const clean = (side: string) => side.replace(/\s+(?:too|also|as well)$/i, "").trim();
  // "Ice cream if no milk", "chocolate if no nuts" may be about what's in it.
  if (last && !all.some((got) => got?.a) && (CANT_EAT.test(b.trim()) || /^(?:milk|fish|macadamias?(?: nuts?)?|beef|chicken)$/i.test(b.trim()))) return undefined;
  return { a: clean(a), b: clean(b) };
}

const RUN_OUT = /^\s*(?:(?:hi|hello|hey|so|please)[\s,!.]+)*(?:(?:we|i)\s+)?(?:really\s+)?(?:(?:do ?n[o'’]?t|do not|never)\s+want\s+to|can(?:no|['’]?)t|must\s+not|do ?n['’]?t\s+let\s+us)\s+run\s+out\s+of\s+/iu;
const NONE_LEFT = /^\s*(?:(?:hi|hello|hey|so)[\s,!.]+)*(?:we|i)\s+(?:(?:do ?n[o'’]?t|do not)\s+have\s+any|have\s+no|got\s+no|ain['’]?t\s+got)\s+(?:more\s+)?([^,;.]+?)\s+left(?:\s+(?:for|by|at|in|before)\s+[^,;.]+)?[\s.!]*$/iu;
/** "Don't want to run out of ketchup", "we don't have any Lay's left for the weekend": they need it. */
export const runningOut = (text: string) => {
  const more = text.replace(RUN_OUT, "");
  if (more !== text) return more.replace(/\s+(?:(?:this|next|for the|over the|on the)\s+(?:weekend|week|month|holidays?|party|fiesta))[\s.!]*$/i, "");
  return NONE_LEFT.exec(text)?.[1] ?? text;
};
/** "Any other chips than Doritos", "another gum than Eclipse". */
export const otherThan = (text: string) => text.replace(/\b(?:(?:any|some|the)\s+)?(?:an)?other\s+((?:[\p{L}'’&-]+\s+){1,3}?)(?:than|besides|except)\s+(?=\p{L})/giu, "$1other than ");

const EIGHTY_SIX = /^\W*(?:(?:the|our|today['’]?s?|on)\s+)*86(?:['’]?e?d)?(?:\s+list)?\b\s*[:–-]?\s*(?!(?:cs|cases?|bx|box(?:es)?|ct|pcs?|pkts?|packs?|bags?|bottles?|cans?|x|oz|lbs?|kg|g|ml|l|each|ea)\b|\d)(?=\p{L})/iu;
/** "86 list: spam, hot sauce", "86 ketchup, need oats": all of it is off, up to where they say what they need. */
export function eightySix(text: string): { no: string; yes: string } | undefined {
  const list = text.replace(EIGHTY_SIX, "");
  if (list === text) return undefined;
  const [no = "", ...yes] = list.split(/[\s,;.]+(?:(?:but|and|so)\s+)?(?:(?:we|i)\s+)?(?:still\s+)?(?:need|want|send|get|looking\s+for)\s+/iu);
  return { no, yes: yes.join(", ") };
}
const SWAPS = String.raw`(?:swap|switch|sub|substitute|trade|put)`;
const STOP = String.raw`(?=\s*(?:$|[,;.!?\n]|(?:please|pls|this|next|and|today|tomorrow)(?!\p{L})))`;
/** "Swap oats in for the ketchup", "swap in oats for ketchup", "swap ketchup out for oats", "substitute ketchup with oats": all "swap ketchup for oats". */
export const swapped = (text: string) =>
  text
    .replace(made2(String.raw`(?<!\p{L})(?<!(?:n['’]?t|not|never)\s)${SWAPS}\s+in\s+(?:the\s+|some\s+)?([^,;.\n]+?)\s+for\s+(?:the\s+|our\s+|my\s+)?([^,;.\n]+?)${STOP}`), "swap $2 for $1")
    .replace(made2(String.raw`(?<!\p{L})(?<!(?:n['’]?t|not|never)\s)${SWAPS}\s+(?:the\s+|some\s+)?([^,;.\n]+?)\s+in\s+for\s+(?:the\s+|our\s+|my\s+)?([^,;.\n]+?)${STOP}`), "swap $2 for $1")
    .replace(made2(String.raw`(?<!\p{L})(?<!(?:n['’]?t|not|never)\s)${SWAPS}\s+(?:out\s+)?(?:the\s+|our\s+|my\s+)?([^,;.\n]+?)\s+(?:out\s+for|with)\s+(?:the\s+|some\s+)?([^,;.\n]+?)${STOP}`), "swap $1 for $2");
export const SWAP = made(String.raw`(?<!\p{L})(?<!(?:n['’]?t|not|never)\s)swap\s+[^,;.\n]+?\s+for\s+[^,;.\n]+?${STOP}`);
const THERE = String.raw`(?:\s+(?:here|in\s+stock|today|on\s+(?:the|your|this)\s+(?:list|site|page)))?[\s?!.]*$`;
const WHY_NO = [
  made(`${HELLO}(?:why|y|how\\s+come)\\s+(?:(?:is|are|do|does)\\s+)?(?:there(?:['’]?s)?\\s+|(?:you|u)(?:\\s+guys)?\\s+)?(?:(?:is|are|have|got|carry|sell)\\s+)?(?:no(?:\\s+more)?|not\\s+any(?:\\s+more)?)\\s+(?<yes>[^,;.?]+?)${THERE}`),
  made(`${HELLO}(?:you|u|y['’]?all)(?:\\s+guys)?\\s+(?:have|got|carry|sell)\\s+no\\s+(?<yes>[^,;.?]+?)(?=[^?]*\\?)${THERE}`),
  made(`${HELLO}(?:(?:why|how\\s+come)\\s+)?(?:you|u|y['’]?all)(?:\\s+guys)?\\s+(?:don['’]?t|do\\s+not)\\s+(?:have|got|carry|sell)\\s+(?:any\\s+)?(?<yes>[^,;.?]+?)(?=[^?]*\\?)${THERE}`),
];
/** "Why is there no ketchup", "you have no oats?": a question about something they want. "Why is there no sugar in it" isn't. */
export const whyNo = (text: string) => {
  const yes = WHY_NO.map((form) => form.exec(text)?.groups?.yes).find(Boolean);
  return yes && !/\b(?:in|with|inside|more|left)\b/i.test(yes) ? yes : text;
};
/** "Ketchup fresh, please don't be late", "need sum ketchup n oats 4 da weekend": how and when, not what. */
export const plainWords = (text: string) =>
  text
    .replace(/(?:[\s,]+fresh(?=[\s,.;–-]))?[\s,.;–-]*(?:(?:and|but|please|pls|plz|just)\s+)*(?:do ?n[o'’]?t|do not)\s+(?:be|come|arrive|deliver|show\s+up)\s+(?:\p{L}+\s+)?late(?:\s+(?:please|pls|again|this\s+time))?[\s.!]*$/iu, "")
    .replace(/(?<=\p{L})\s+n\s+(?=\p{L}{3})/giu, " and ")
    .replace(/(?<=\b(?:need|want|get|send|got)\s)sum(?=\s+\p{L})/giu, "some")
    .replace(/\s+(?:4|for)\s+(?:da|the|dis|this)\s+(?:weekend|wknd|wkend|party|fiesta)[\s.!]*$/iu, "");
export const NEVER_FROZEN = /[\s,]*(?:\bfresh[\s,]+)?(?:and\s+)?\b(?:never|not)\s+(?:been\s+)?frozen[\s.!]*$/iu;
/** "Ketchup - 2, butter - 0, oats - 3". */
export function counts(text: string): Either | undefined {
  const parts = text.split(/\s*[,;\n]\s*/).filter(Boolean).map((part) => /^\s*([\p{L}][^,;\d]*?)\s*[-–:=]\s*(\d{1,3})\s*$/u.exec(part));
  if (parts.length < 2 || !parts.every(Boolean)) return undefined;
  const all = parts.map((part) => ({ name: part?.[1] ?? "", many: Number(part?.[2]) }));
  const [yes, no] = [all.filter(({ many }) => many > 0), all.filter(({ many }) => many === 0)];
  return yes.length > 0 && no.length > 0 ? { yes: yes.map(({ name, many }) => `${many} cs ${name}`).join(", "), no: no.map(({ name }) => name).join(", ") } : undefined;
}
/** "No condiments, just ketchup": one kind of what they turned down, or another name for it. find.ts tells which. */
export const JUST_ONE = made(`${HELLO}no\\s+(?:the\\s+)?(?<no>[^,;.]+?)\\s*,?\\s+(?:just|only)\\s+(?:the\\s+)?(?<yes>[^,;.]+?)${END}`);
export const cantEat = (no: string) => CANT_EAT.test(no.trim()) || /^(?:milk|fish|macadamias?(?: nuts?)?|beef|chicken|butter|cheese|cream|chocolate)$/i.test(no.trim());
/** "Hot sauce, no chips" */
export const WITHOUT = made(`${HELLO}(?<yes>[^.;]+?)\\s*,\\s*(?:but\\s+)?(?:no|skip(?:\\s+the)?)\\s+(?<no>[^,;.]+?)${END}`);
const NOT_THIS = [
  made(`${HELLO}no\\s+(?:the\\s+)?(?<no>[^,;.]+?)\\s*[,;.]\\s*(?:${WANT})?(?<yes>[^,;.]+?)(?:\\s+(?:please|pls|only))?${END}`),
  made(`${HELLO}(?<yes>[^,;.]+?)\\s*,?\\s+(?:but\\s+)?(?:no|not)\\s+(?:the\\s+)?(?<no>[^,;.]+?)(?:\\s+(?:please|pls))?${END}`),
];
/** "No crisps, chips please", "chips, no crisps" */
export const notThis = (text: string) => NOT_THIS.map((form) => form.exec(text)?.groups).find(Boolean);
