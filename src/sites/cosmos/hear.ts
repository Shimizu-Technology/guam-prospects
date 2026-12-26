import { fold } from "../../kit/search";
import { THINGS } from "./words";

/*
 * A buyer types the way they talk: "need shampoo for my hotel by Friday". This finds the part that names
 * a thing, "shampoo", and leaves the rest alone. Whatever comes off still reaches Cosmos: the message
 * carries the sentence as it was typed.
 */

export interface Heard {
  /** What's left to look for on the wall. */
  thing: string;
  /** Something was taken off it, so the sentence itself belongs in the message. */
  spoken: boolean;
  /** Only the start of a sentence so far: "do you have". */
  started: boolean;
  /** They want a store display. */
  display: boolean;
  /** "gluten free", "halal": nothing here can answer that. */
  diet: string;
  /** About Cosmos, not about a product: "do you deliver", "are you hiring". */
  business: boolean;
}

const PLACE =
  "(?:movie )?theaters?|cinema|concessions?(?: stands?)?|vending(?: machines?)?|gas stations?|front desk|lobby|lobbies|pool|mini ?bar|take ?-?out|to go|catered|hotels?|motel|resort|restaurants?|cafe|café|cafeteria|canteen|kitchens?|stores?|shops?|supermarket|minimart|mini mart|market|mart|schools?|church|office|bar|grill|deli|bakery|gym|salon|spa|clinic|hospital|airline|airport|base|ship|boat|warehouse|laundromat|laundry|housekeeping|janitorial|guests?|rooms?|staff|crew|employees|customers|clients|students|family|party|parties|wedding|fiesta|events?|buffet|breakfast|lunch|dinner|brunch|catering|caterer|food truck|business|company|team|property|airbnb|apartments?|house|home|use|resale|retail|wholesale|me|us|sale|trick or treat(?:ers|ing)?|halloween|christmas|easter|holidays?|valentine’?'?s?(?: day)?|new year’?'?s?|birthdays?|opening|shel(?:f|ves)";
const FOR = new RegExp(`(?:^|\\s)(?:for|at|in|on|to|inside) ((?:(?!(?:for|at|in|on|to|inside) )[\\w'’-]+ ){0,4}?)(?:${PLACE})(?=[\\s,.!?]|$)(?: (?:${PLACE}|and|supplies|department|floor|program|side)(?=[\\s,.!?]|$))*`, "gi");
const OF_A = /^(?:hotels?|motel|resort|restaurants?|cafe|canteen|guest rooms?|housekeeping|janitorial|school|office|store|party|(?:movie )?theater|concession stand|vending machine|our|my) (?=\S)/i;

const MANY = "\\d[\\d,]*|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|(?:a )?few|a couple|several|some|half a|a dozen|another|more";
const COUNTED = "cases?|cartons?|pallets?|boxes|box|bottles?|cans?|jars?|tubs?|tubes?|units?|pcs|pieces?|dozens?|trays?|flats?|containers?";
/** "10 cases of". A pack count can be the size on the label, so "6 pack" stays. */
const AMOUNTS = [
  new RegExp(`(?<![#\\w.])(?:(?:${MANY}) )?(?:${COUNTED}|sleeves?|pouches|orders?) of (?=\\D)`, "gi"),
  new RegExp(`(?<![#\\w.])(?!(?:25|100) )(?:(?:${MANY}) )(?:packs?|packets?|bags?) of (?=\\D)`, "gi"),
  new RegExp(`(?<![#\\w.])\\d[\\d,]* (?:cases?|cartons?|pallets?|boxes|bottles?|cans?|jars?|tubs?|tubes?|units?|dozens?|dz)\\b(?! \\d)`, "gi"),
  /\bx ?\d+\b|\b\d+ ?x (?=\d)/gi,
  /\b(?:by the|per|a|each) (?:case|carton|pallet|box|bottle|pack|unit|dozen)\b/gi,
];

const DAY = "mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|today|tomorrow|tonight|noon|week|weekend|month|year|morning|afternoon|christmas|new year’?'?s?|halloween|easter|january|february|march|april|may|june|july|august|september|october|november|december|\\d+(?:st|nd|rd|th)";
const VILLAGE =
  "guam|tumon|tamuning|dededo|yigo|mangilao|barrigada|hag[aå]t[nñ]a|agana(?: heights)?|agat|h[aå]gat|santa rita|piti|asan|maina|sinajana|mongmong|toto|maite|chalan pago|ordot|yona|talofofo|inarajan|merizo|umatac|harmon|andersen|naval base|saipan|rota|tinian|cnmi|palau|chuuk|pohnpei|yap|micronesia";
const ASIDES = [
  // Whose hair it's for says something about the shampoo, and only a label can answer it.
  /\s(?:for|on) (?:(?:very|dry|damaged|oily|normal|colou?red|colou?r|treated|curly|fine|thick|thin|long|frizzy|sensitive|all|types? of|and|or) )+(?:hair|skin|scalp|hands)(?: types?)?\b/gi,
  new RegExp(`\\b(?:by|before|on|this|next|until|till|every|each|in) (?:(?:this|next|the|end of|end of the|early|late) )*(?:${DAY})(?: \\d+(?:st|nd|rd|th)?)?(?=[\\s,.!?]|$)`, "gi"),
  /\b(?:asap|urgent(?:ly)?|today|tomorrow|tonight|right now|right away|now|currently|at the moment|soon|again|weekly|monthly|daily|if (?:possible|available|you (?:have|carry|sell) (?:it|them|any|some)))\b/gi,
  new RegExp(`\\b(?:(?:to|in|on|at|around|near|here in|for) )?(?:${VILLAGE})(?=[\\s,.!?]|$)`, "gi"),
  /\b(?:(?:back|still) )?(?:in stock|out of stock|available|availability|on hand|on sale|for sale|left in stock)\b/gi,
  /\b(?:left|(?<!plug )in|here|there|please|pls|plz|thanks|thank you|thx|ty)(?=[\s,.!?]*$)/gi,
];
/** Asked of the company as much as of a product. */
const MONEY = /\b(?:price lists?|prices?|pric(?:e|ing) (?:of|for|on)|pricing|costs?|quotes?|quotation|discounts?|wholesale|in bulk|bulk|how much|minimum order|moq|lead time|deliver(?:y|ies|ed|ing)?|shipping|shipped|ship|pick ?up|drop off|expiry date|expiration date|expir(?:y|ation|e|es)|best before)\b/gi;
const BUSINESS =
  /\b(?:deliver(?:y|ies)?|shipping|ship|pick ?up|minimum(?: order)?|moq|hours|open|close|closed|address|locat(?:ed|ion)|directions|hiring|jobs?|careers?|vacanc(?:y|ies)|apply|application|resume|work for|repair(?:s|ed)?|fix|broken|warranty|refunds?|returns?|invoices?|account|payment|credit|terms|manager|owner|phone|email|fax|catalog(?:ue)?|website|sales ?(?:rep|person|man|team)|price ?lists?|prices?|pricing|quotes?|samples?|distributor|warehouse|showroom|saipan)\b/i;

const BE = "is|are|was|am|do|does|did|can|could|would|will|may|might|have|has|shall|should|any chance";
const WHO = "you|u|ya|yall|y'all|y’all|we|i|they|cosmos|it|there|anyone|somebody|someone";
/** The run-up to a request, taken off the front a piece at a time. */
const LEAD = new RegExp(
  `^(?:${[
    "hi|hello|hey|h[aå]fa adai|good (?:morning|afternoon|evening|day)|aloha|greetings|please|pls|plz|kindly|okay|ok|also|and|so|just|sorry|excuse me|quick question|cosmos|guys|team|there",
    `(?:${BE}) (?:${WHO})(?: guys| all| folks)?`,
    `(?:${WHO}) (?:${BE})`,
    "is|are|does|do|can|could|will",
    "how much|how many|how long|how soon|how often|how do|how",
    "what(?:'s|’s|s| is| are| kinds?| types?| brands?| sizes?| size)?|which(?: brands?| kinds?| sizes?)?|where|when|who|whats",
    "(?:i|we|they|my boss|our chef|our manager)(?:'m|’m|'re|’re|'d|’d|'ll|’ll|'ve|’ve)?|im|were|id",
    "(?:need|needs|needing|want|wants|require|requires|looking|look|searching|search|hoping|trying|find|get|got|getting|have|having|hav|carry|sell|stock|supply|offer|order|ordering|buy|buying|purchase|restock|reorder|bring|send|give|quote|check|checking|ask|asking|wondering|know|tell|interested|like|use|using|try|run|running|ran|low|out|come|comes|deliver|ship|provide|be|able|still|currently|also|really|ever|possibly|available)(?: (?:for|in|to|on|if|about|me|us|at|up|of|from))*",
    "any|some|more|another|the|a|an|of|your|our|my|for|to|if|about|it|kinds? of|types? of|brands? of|sizes? of|me|us|something|anything|bulk|not sure if|in|on|with|from|at",
  ].join("|")})(?=[\\s,.:!?]|$)[\\s,.:!?]*`,
  "i",
);
const TRAIL = new RegExp(
  `[\\s,.!?;:-]+(?:(?:that |which )?(?:${BE}) (?:${WHO})(?: guys)?(?: (?:have|carry|sell|get|stock|offer|order|buy|supply|deliver|ship|bring|bring in|still|currently|also|any|some|it|them|one|come|recommend))*(?: in)?|(?:that )?you (?:guys )?(?:have|carry|sell|got|stock|supply)|(?:from|with) (?:you|cosmos)(?: guys)?|(?:that )?(?:we|i) can (?:order|buy|get)|to (?:buy|order|sell|stock|purchase)|or (?:not|no)|yet|cost|costs|come|comes|run|and|or|for|to|the|a|with|by|of|at|on)$`,
  "i",
);

const DIET =
  /\b(?:gluten|nuts?|peanuts?|dairy|lactose|sugar|fat|caffeine|alcohol|msg|soy|egg|wheat|allergen|cruelty|fragrance|scent|paraben|sulfate|phosphate|cholesterol|carb|sodium|pork|gelatin)[ -]?free\b|\b(?:halal|kosher|vegan|vegetarian|organic|keto|non[ -]?gmo|plant[ -]based|unscented|hypoallergenic|unsweetened|decaf|low[ -](?:sugar|sodium|fat|carb|calorie)|(?:no|without|zero) (?:added )?(?:sugar|nuts|peanuts|gluten|dairy|gelatin|pork)|diabetics?|allerg(?:y|ies|ic|en|ens)(?: (?:safe|friendly|to [a-z]+))?)\b/i;
const DISPLAY = /\b(?:(?:an?|the|some|your|our) )?(?:(?:in[ -]?store|store|shelf|floor|product|pallet) )?(?:displays?|end ?caps?|endcaps?)(?: (?:racks?|stands?|units?|for|of|with|from))*\b|\b(?:an? )?racks?(?= (?:in|at|inside) (?:our|my|the|your)\b)/gi;

const squeeze = (text: string) =>
  text
    .replace(/\s+/g, " ")
    .replace(/\s+([,.!?;])/g, "$1")
    .replace(/^[\s,.!?;:&+/-]+|[\s,.!?;:&+/-]+$/g, "");

/** `named` says whether a run of words is a name in its own right, so "Off" or "Best Foods" is never taken apart. */
export function hear(typed: string, named: (text: string) => boolean): Heard {
  const plain = squeeze(typed);
  const nothing = { spoken: false, started: false, display: false, diet: "", business: false };
  if (named(plain)) return { ...nothing, thing: plain };

  const diet = DIET.exec(plain)?.[0].toLowerCase() ?? "";
  const display = new RegExp(DISPLAY.source, "i").test(plain);
  let text = plain;
  if (display) text = squeeze(text.replace(DISPLAY, " "));
  for (const aside of [...AMOUNTS, ...ASIDES, MONEY]) text = squeeze(text.replace(aside, " "));
  // "For my dog grooming shop" says something about the shampoo. "For our hotel" doesn't.
  text = squeeze(text.replace(FOR, (all, between: string) => (fold(between).split(" ").some((word) => THINGS.has(word) && !new RegExp(`^(?:${PLACE})$`).test(word)) ? all : " ")));

  let last = "";
  while (last !== text && !named(text)) {
    last = text;
    const start = LEAD.exec(text)?.[0];
    if (start && !beginsWithName(text, named)) text = squeeze(text.slice(start.length));
    if (!named(text)) text = squeeze(text.replace(TRAIL, " "));
    if (!named(text)) {
      const less = text.replace(OF_A, "");
      if (less !== text) text = squeeze(less);
    }
  }
  const spoken = fold(text) !== fold(plain);
  return { thing: text, spoken, started: !text && !display && !/\?\s*$/.test(typed) && !BUSINESS.test(plain) && onlyLead(plain), display, diet, business: BUSINESS.test(plain) };
}

function beginsWithName(text: string, named: (text: string) => boolean): boolean {
  const words = text.split(" ");
  return [4, 3, 2, 1].some((length) => words.length >= length && named(words.slice(0, length).join(" ")));
}
function onlyLead(text: string): boolean {
  let rest = text;
  for (let match = LEAD.exec(rest); match && rest; match = LEAD.exec(rest)) rest = rest.slice(match[0].length).trim();
  return !rest;
}

/** Reads as a question already, so nothing has to be asked for them. */
export const isQuestion = (typed: string) =>
  /\?\s*$/.test(typed) || new RegExp(`^(?:(?:hi|hello|hey|h[aå]fa adai|please|good (?:morning|afternoon|evening|day))[ ,!.]+)*(?:how|what|which|where|when|who|whats|${BE})\\b(?! bottle)`, "i").test(typed.trim());

/** Little words, dropped one by one when the sentence was put together some other way. */
export const FILLER = new Set(
  "i im me my we us our you your u ya they it its this that these those there here something anything what which who whom how much many long soon is are was were be been do does did have has had having got get getting need needs needing want wants like would could can will shall should may please thanks also just only still really very good great best cheap cheapest cheaper nice any some more most lot lots bunch few of for to with at by from on in about and or if so as the a an order orders ordering buy buying purchase use used using stock stocked carry sell selling supply offer deliver delivered delivery ship available availability price prices pricing cost costs quote per each every new wondering know tell let looking look find search interested come comes coming going run running ran out low back again now today week month asap soon month weekly currently usually brand brands kind kinds type types size sizes sort option options guys team check see try hav yet not sure no yes maybe case cases guam hotel restaurant kitchen store shop guests guest customers rooms room expiry expiration expire date dates one ones thing things product products item items".split(
    " ",
  ),
);
