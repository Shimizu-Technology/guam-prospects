/**
 * What's typed is often a sentence: "how much is a case of calamari?", "I need 40 lbs of chicken breast by
 * Friday". This takes off everything around the thing itself. Sizes stay. How many cases doesn't matter to
 * the list, so it comes off too, and goes in the message with the rest of what was typed.
 */
export interface Heard {
  /** The thing, without the question around it. */
  core: string;
  /** It was asked as a question, or said as a sentence. */
  sentence: boolean;
  /** How many of something: "10 cases". Not a size. */
  quantity: string;
  /** "24 bottles": the case that holds that many comes first, and nothing is promised about it. */
  packs: number;
  /** Everything typed that might be a thing, when only the last part was taken for it. */
  full: string;
}

const YOU = "(?:you|u|ya|we|i|they|luen fung)(?: (?:guys|all|folks|still|also|currently|ever|happen to|please|now|just|maybe))*";
const HAVE =
  "(?:have|got|get|carry|carrying|sell|selling|stock|stocking|offer|supply|bring in|order|buy|purchase|find|see|like|try|to|give me|send me|quote me|tell me|sell me|get me|deliver|ship|the|a price (?:on|for))";
const WHAT = "(?:is|are|does|do|would|will|for|the|your|price|prices|pricing|cost|costs|rate|of|on|about|a|an|it|be|kinds?|types?|brands?|sizes?|sorts?|available|today|current|you|u|we|charge|charging|got|have|carry|sell|stock|asking)";
const CASES_OF = "case|box|bag|pack|carton|sack";
const OPENERS = [
  "(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening|day)|excuse me|quick question|sir|maam)",
  "(?:something|anything) (?:for|to)",
  "(?:please|pls|plz|kindly|ok|okay|so|and|also|or|um|just|only)",
  `(?:do|does|did|can|could|would|will|may|might|are|have|has) ${YOU}(?: ${HAVE})*`,
  "(?:i|we|im|i'm|we're|i am|we are|i'd|we'd|i'll|we'll|my (?:restaurant|store|kitchen|boss|chef)|our (?:restaurant|store|kitchen|chef))(?: (?:just|really|also|still|currently|needs?|wants?|like|would|love|looking|searching|trying|hoping|wondering|after|in need of|interested in|run out of|ran out of|out of|low on|for|to|if|you|have|carry|sell|get|buy|order|find|purchase|source|some|take|got))+",
  "(?:looking|searching|hunting|shopping|look|search|asking) (?:for|to (?:buy|order|get|find|purchase)|about|around for)",
  `how many (?:come|comes|are|is)(?: there)? in (?:a|an|the|each|your)(?: (?:${CASES_OF}) of)?`,
  `(?:how much|how many|what|whats|what's|which)(?: ${WHAT})*`,
  "(?:price|prices|pricing|cost|quote|rate|availability|stock|inventory)(?: (?:check|list|quote))?(?: (?:of|for|on|per|please))+",
  "(?:price ?check|price|prices|pricing)",
  "(?:is|are|r)(?: there)?(?: (?:the|your|any|some|this|these|those|my|our))*",
  "(?:any|some|the|a|an|your|got any|got|needs?|want|wanted|wanting|get me|give me|send me|show me|find me|where can i (?:find|get|buy)|where (?:is|are)|who (?:sells|has)|have any|carry|order|ordering|reorder|to order|quote|buy|buying|to buy|purchase|restock(?:ing)?|out of|more|for|of|my|our)",
].map((o) => new RegExp(`^(?:${o})(?=[\\s,:!.?]|$)[\\s,:!.]*`));

const DAY = "(?:mon|tues|wednes|thurs|fri|satur|sun)days?";
const SHORT_DAY = "(?:mon|tues?|wed|thurs?|fri|sat|sun|(?:the )?weekend|week|month|christmas|new year'?s?|the holidays?|noon|lunch|dinner|morning|now)";
const WHEN = `(?:(?:by|for|before|on|until|this|next|every|starting) )+(?:${DAY}|${SHORT_DAY}|today|tonight|tomorrow)|${DAY}|today|tonight|tomorrow`;
const TO =
  "(?:delivered |shipped |sent )?to (?:saipan|rota|tinian|palau|guam|chuuk|pohnpei|kosrae|yap|majuro|the marshalls|micronesia|tumon|tamuning|dededo|yigo|hagatna|barrigada|mangilao|agat|harmon|(?:my|our|the) (?:restaurant|store|hotel|house|kitchen|shop|bakery|cafe|school|church))";
const CLOSERS = [
  "[?.!,;:]+",
  "(?:please|pls|plz|thanks|thank you|thank u|thx|ty|asap|urgent(?:ly)?|si yu'?u?s ma'?a?se'?|salamat)",
  WHEN,
  TO,
  "(?:in|on|have in) ?-?stock|available|availability|on hand|for sale|right now|now|left|at the moment|currently",
  `(?:do|can|could|would|will) ${YOU}(?: ${HAVE})*(?: (?:any|some|it|them|that|those))*`,
  "(?:you|u) (?:have|got|carry|sell)",
  "(?:how much|what|whats|what's)(?: (?:is|are|the|price|cost|for|it|that))*",
  "prices?|pricing|cost|costs|quote|rate",
  "(?:cost|go for|sell for|come in)",
  "(?:per|by the|a|each|by|in) (?:cases?|pounds?|lbs?|box|boxes|pieces?|unit|bag|pallet|bulk)",
  "(?:for|at) (?:(?:my|our|the|a) )?(?:restaurant|store|hotel|house|kitchen|shop|bakery|cafe|school|party|fiesta|wedding|event|menu)",
  "(?:i|we) (?:need|want)",
  "(?:products?|items?|stuff)",
].map((c) => new RegExp(`(?:^|[\\s,])(?:${c})$|[?.!,;:]+$`));

const NUMBERS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20 };
const MANY = `(?:\\d{1,4}|${Object.keys(NUMBERS).join("|")}|a|an|another|half a|a couple(?: of)?|couple(?: of)?|a few|few|several|a half|1/2|half)(?: more)?`;
/** What a whole order is counted in. */
const CASES = "(?:cases?|cs|boxes|box|bags?|sacks?|cartons?|ctns?|pails?|pallets?|buckets?|crates?|bundles?|orders?)";
/** What's inside a case. With "of" it's an order: "6 cans of tuna". */
const PIECES = "(?:bottles?|cans?|jars?|jugs?|tubs?|packs|pkgs?|packages?|trays?|rolls?|pieces?|pcs|units?|containers?|tubes?|cups?|sticks?|loaves|heads?)";

/** Whatever leads up to these, what follows is the thing: "I run a small bakery and need bread flour". */
const CUE =
  /^.*\b(?:needs?|wants?|looking for|searching for|you(?: guys)? (?:still |also )?(?:stock|have|carry|sell|got|offer)|prices? (?:of|for|on)|quote (?:for|on)|deals? on|specials? on|sale on|discounts? on|find|buy|order|purchase|interested in)\s+(?=\S)/;

function peel(text: string, from: RegExp[]): string {
  let t = text;
  for (let again = true; again; ) {
    again = false;
    for (const off of from) {
      const next = t.replace(off, "").trim();
      if (next !== t) {
        t = next;
        again = true;
      }
    }
  }
  return t;
}

export function hear(typed: string): Heard {
  const said = typed.toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, " ").trim();
  // "Which cheese do you have for pizza" is cheese.
  const which = said.match(/^(?:what|which)(?: (?:kinds?|types?|sizes?|sorts?|brands?) of)? (?!(?:do|is|are|does|can)\b)(.+?) (?:(?:do|can|would) (?:you|u|we|i)|are there|is there)\b/)?.[1];
  let core = peel(which ?? said, OPENERS);
  // "What sizes of gloves do you have": the end goes the same way as the start.
  core = peel(peel(core, CLOSERS), OPENERS);
  const full = core;
  const cued = core.replace(CUE, "");
  if (cued !== core) core = peel(peel(cued, OPENERS), CLOSERS);
  // "Is it fresh or frozen?" asks us, not the list.
  core = core.replace(/ (?:fresh|raw|whole|wild|imported) or (?:frozen|cooked|cut|sliced|farmed|farm raised|local)$| (?:(?:skin|head|tail|shell|bone)[- ]?(?:on|off|in|less)|boneless|peeled) or (?:(?:skin|head|tail|shell|bone)?[- ]?(?:on|off|in|less|out)|boneless|unpeeled)$/, "");
  const bare = said.replace(/^(?:a|an|the|some|any) /, "").replace(/[?.!, ]+$/, "");
  const sentence = core !== bare && /\s/.test(said) && !/^prices? \w+$|^[\w' -]+ prices?$/.test(said);

  let quantity = "";
  let packs = 0;
  const order = (_: string, many: string) => {
    quantity = many.trim();
    return " ";
  };
  for (const find of [
    new RegExp(`^(?:about |around |at least |up to |x ?)?(${MANY} ?${CASES})(?: of)? (?=\\S)`),
    new RegExp(`^(?:about |around |at least )?(${MANY} ?${PIECES}) of (?=\\S)`),
    new RegExp(`^(?:big |small |large |little )?(${CASES}|${PIECES}) of (?=\\S)`),
    new RegExp(`(?<=\\S)[ ,-]+(?:x ?|qty:? ?)?(${MANY} ?${CASES})$`),
    /(?<=\S)(?<!\d ?(?:lbs?|oz|ct|gal|kg)?)[ ,-]+(?:x ?|qty:? ?)(\d{1,3})$/,
  ])
    core = core.replace(find, order).trim();
  if (!quantity)
    core = core.replace(/(?<!(?:[#\d/x]|number|num|no\.?|size) ?)\b(\d{1,4}) (?:bottles?|cans?|jars?)\b(?: of)?/, (_, n: string) => {
      packs = Number(n);
      return " ";
    });
  if (core && quantity) core = peel(core, OPENERS);
  return { core: core.replace(/\s+/g, " ").trim(), sentence: sentence || quantity !== "", quantity, packs, full };
}

/** Something the office answers, not the list. */
export const FOR_THE_OFFICE =
  /\b(?:deliver(?:y|ies|ed|ing|s)?|shipping|ship|pick ?up|hours|open|opened|closed|close|closing|hiring|hire|jobs?|career|apply|credit|account|minimum|payment|pay|invoice|terms|address|location|directions?|refund|returns?|exchange|discount|repairs?|parts?|catalog|sample|samples|manager|email|phone|website|parking|holiday)\b/;
