/**
 * What's typed is often a sentence: "how much is a case of calamari?", "I need 40 lbs of chicken breast by
 * Friday". This takes off everything around the thing itself, only to look it up. Nothing here reaches the
 * message: that carries what was typed.
 */
export interface Heard {
  /** The thing, without the question around it. */
  core: string;
  /** "24 bottles": the case that holds that many comes first, and nothing is promised about it. */
  packs: number;
  /** Everything typed that might be a thing, when only the last part was taken for it. */
  full: string;
}

/** What a whole order is counted in. */
const CASES = "(?:cases?|cs|boxes|box|bags?|sacks?|cartons?|ctns?|pails?|pallets?|buckets?|crates?|bundles?|orders?|pairs?)";

const YOU = "(?:you|u|ya|we|i|they|luen fung)(?: (?:guys|all|folks|still|also|currently|ever|happen to|please|now|just|maybe))*";
const HAVE =
  "(?:have|got|get|carry|carrying|sell|selling|stock|stocking|offer|supply|bring in|order|buy|purchase|find|see|like|try|to|give me|send me|quote me|tell me|sell me|get me|deliver|ship|the|a price (?:on|for))";
const WHAT = "(?:is|are|does|do|would|will|for|the|your|price|prices|pricing|cost|costs|rate|of|on|about|a|an|it|be|kinds?|types?|brands?|sizes?|sorts?|available|today|current|you|u|we|charge|charging|got|have|carry|sell|stock|asking)";
const CASES_OF = "case|box|bag|pack|carton|sack";
/** The end of a message: "please call back", "let me know when it's ready". It's to us, and never something to find. */
const BYE =
  "(?:(?:and|so|also|then|please|pls|plz|just|kindly) )*(?:(?:can|could|would|will) (?:you|u|ya|someone|somebody|sales) )?(?:please |pls )?(?:" +
  "(?:call|text|e-?mail|ring|phone|message|contact|get back to|reply to|hit)(?: (?:me|us|back|up|asap|today|tomorrow|soon|anytime|first|please|pls|thanks|when (?:it.?s |they.?re |its |you can|you get a chance|possible)?(?:ready|in)?|if (?:any|you have) questions?|with (?:a |the |your )?(?:price|prices|total|quote|availability)|to confirm|at (?:this number|\\d[\\d -]*)))+|" +
  "let (?:me|us) know(?: (?:asap|soon|please|pls|today|tomorrow|thanks|when (?:it.?s |they.?re |its |you can|possible)?(?:ready|in)?|if (?:that|this|it|you)(?:.?s| is| can)?(?: (?:ok|okay|possible|works|available|do it|help))?|(?:the|your) (?:price|prices|total|cost|availability)|how much))*|" +
  "(?:many |much )?thanks?(?: (?:you|u|again|in advance|so much|a lot|much|very much|everyone|all|guys|team|po))*|(?:see|talk to) (?:you|ya|u)(?: (?:soon|then|later|tomorrow))*|talk soon|have a (?:good|great|nice|blessed) (?:day|one|weekend|night)|cheers|(?:much )?appreciated?(?: (?:it|you|your help))?|god bless|(?:maraming )?salamat(?: po)?|si yu'?[ou]*'?s ma'?a?'?se'?|un dangkulo na si yu'?[ou]*'?s ma'?a?'?se'?|take care|regards|best regards|sincerely|(?:looking forward|waiting) (?:to|for) (?:hearing from you|your (?:reply|call)))";
export const SAYS_BYE = new RegExp(`^${BYE}$`);
const OPENERS = [
  "(?:(?:can|could|may) (?:i|we) )?mix (?:and|&|n) match(?: (?:some|different|the|a few|cases|boxes|bags|flavors|kinds|types))*(?: (?:of|with|on))?",
  "(?:(?:can|could|would|will) (?:you|u|ya)(?: guys)? )?(?:please |pls )?(?:quote|price) (?:me|us)(?: (?:a|some))?(?: (?:price|prices|quote|pricing))?(?: (?:on|for|of))?",
  "(?:how'?s it going|how are (?:you|u|ya)(?: (?:doing|guys|all|today))*|what'?s up|(?:sorry|hate) to bother (?:you|u)|hope (?:you|all)[a-z' ]{1,20} well)",
  "what (?:do|would|did) (?:you|u|ya)(?: guys| all)? (?:recommend|suggest)(?: for)?",
  "(?:any chance (?:you|u|ya)(?: guys)?(?: (?:have|got|carry|sell))?|let me (?:get|have)|wanna (?:try|get|order|buy)|gimme|lemme get|uh+|um+|reordering|set aside)",
  "(?:yo|hiya|howdy|sup|hola|aloha|bruh|bro|good day|po|first time customer|(?:hi|hello|hey) (?:po|there|guys|all|team))",
  "(?:just )?wondering (?:if|whether) (?:you|u|ya)(?: (?:guys|have|carry|sell|got|still))*",
  "(?:trying|hoping|looking|need|wanting) to (?:find|get|buy|source|order|stock up on)",
  "(?:may|meron|mayroon)(?: (?:po|ba|kayo|kayong|kami|ng|nang))+",
  "how (?:big|heavy|large|small|long|thick|wide)(?: (?:is|are|the|a|an|your))*",
  "(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening|day)|excuse me|quick question|sir|maam)",
  "(?:something|anything) (?:for|to)",
  `(?:(?:we|i) )?could (?:really )?use(?: some| a| more)*|(?:we|i) (?:normally |usually )?(?:use|go through|buy|order) (?:about |around |like )?\\d+ ${CASES}(?: of)?`,
  "(?:we|i) (?:just )?(?:ordered|bought)(?: some| the| a| an)?",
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
const TO = "(?:delivered |shipped |sent )?to (?:my|our|the) (?:restaurant|store|hotel|house|kitchen|shop|bakery|cafe|school|church)";
/** Where a buyer cooks or sells, and what they're cooking for. */
const SPOT = "(?:restaurant|store|hotel|house|kitchen|shop|bakery|cafe|school|church|cafeteria|food truck|truck|snack bar|snack shack|shack|stand|front desk|bar|resort|market|daycare|office|crew|staff|team|customers|family|kids|menu)";
const EVENT = "(?:party|fiesta|wedding|event|birthday|baptism|christening|graduation|potluck|bbq|barbecue|funeral|rosary|reunion|fundraiser|luncheon|lunch|dinner|breakfast|brunch|baking|holidays?|weekend|typhoon|storm|rush|quinceanera|shower|banquet|picnic|camp)";
const CLOSERS = [
  BYE,
  "(?:by|at|before|around|after|no later than) (?:about |around )?(?:\\d{1,2}(?::\\d{2})? ?(?:am|pm|a\\.m\\.?|p\\.m\\.?|o'?clock)|\\d{1,2}:\\d{2}|noon|midnight|lunch(?:time)?|closing|opening|dinner|breakfast)",
  "when(?:ever)? (?:you|u|ya) (?:get|have) (?:a|the) (?:chance|time|minute)|when(?:ever)? (?:you|u|ya) can|with (?:the|my|our) next (?:delivery|order)|(?:next|this|last) (?:month|week|weekend|time|year)|(?:like|as) (?:last time|before|always|usual)|(?:we|i) (?:got|had|bought|ordered)(?: (?:before|last (?:time|week|month)))?",
  "(?:to|on|with) (?:(?:my|our|the) )?order",
  "(?:too|as well|also|lol|haha+|hehe|rn|pls|so much|naman|lang|po|ba|kayo|or something(?: (?:similar|like (?:that|it)))?|(?:and|&) stuff|if possible|if you can|for (?:me|us))",
  `(?:for|before|after|during|by) (?:(?:a|an|the|my|our|his|her|this|that|next|tomorrow|tonight|sunday|saturday|friday|big|small) )*(?:[a-z]+(?:'?s)? ){0,2}(?:${SPOT}|${EVENT})`,
  "for (?:about |around |like )?\\d+ (?:people|guests|pax|persons|heads|kids|students)",
  "[?.!,;:]+",
  "(?:please|pls|plz|thanks|thank you|thank u|thx|ty|asap|urgent(?:ly)?|si yu'?[ou]*'?s ma'?a?'?se'?|(?:maraming )?salamat(?: po)?|ok(?:ay)? bye|bye)",
  "(?:still )?(?:so |too |that |really )?(?:expensive|pricey)|(?:can|could) (?:we|i|you) (?:please )?(?:add|get|have|do|make it|send) (?:\\d+|a few|a couple|some|one|two|three) more(?: (?:cases?|boxes|bags|cs))?|yesterday|last (?:mon|tues|wednes|thurs|fri|satur|sun)day",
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
  `(?:(?:i|we|please|just|and|will|would|ill|i'll) )*(?:need|want|send|get|give|order|take|like|do|bring|maybe|probably)(?: (?:me|us|like|about|around|maybe|at least|just|to|get))* (?:${"\\d{1,4}|one|two|three|four|five|six|a|a couple|a few"}) (?:cases?|cs|boxes|box|bags?|sacks?|cartons?|of (?:them|those|it))`,
  "(?:products?|items?|stuff|ones)",
  "on (?:your|the) (?:list|site|website|page)|would be (?:great|nice|good|perfect|awesome|amazing|lovely)|(?:a|per|each|every) week",
].map((c) => new RegExp(`(?:^|[\\s,])(?:${c})$|[?.!,;:]+$`));

const NUMBERS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20 };
const MANY = `(?:\\d{1,4}|${Object.keys(NUMBERS).join("|")}|a|an|another|half a|a couple(?: of)?|couple(?: of)?|a few|few|several|a half|1/2|half)(?: more)?`;
/** What's inside a case. With "of" it's an order: "6 cans of tuna". */
const PIECES = "(?:bottles?|cans?|jars?|jugs?|tubs?|packs|pkgs?|packages?|trays?|rolls?|pieces?|pcs|units?|containers?|tubes?|cups?|sticks?|loaves|heads?)";

/** Whatever leads up to these, what follows is the thing: "I run a small bakery and need bread flour". */
const CUE =
  /^.*\b(?:needs?|wants?|looking for|searching for|you(?: guys)? (?:still |also )?(?:stock|have|carry|sell|got|offer)|prices? (?:of|for|on)|quote (?:for|on)|deals? on|specials? on|sale on|discounts? on|find|buy|order(?! for\b)|purchase|get(?= (?:more|some|another) )|interested in|stock(?:ing)? up on|(?:low|out|short) (?:on|of)|throw in|(?:send|give|bring|get) (?:me|us)|add(?= (?:\d|a |some |one |two |three ))|(?:can|could|may) (?:i|we|u|you|ya)(?: guys| all| please| just| also)* (?:get|have|do|grab|add|send|bring))\s+(?=\S)/;

/** "5-6 cases", "2 1/2 cases", "2.5 cases": an amount that isn't one whole number. */
export const UNSURE_HOW_MANY = new RegExp(`(?<![\\d/.-])(?:\\d+ \\d/\\d|\\d+\\.\\d+|\\d+(?: ?[-–] ?| to | or )\\d+) ${CASES}(?: of)?(?![a-z])`, "g");
/** A price in what was typed. Only a person can answer one. */
export const PRICED = /(?:[$@]|\bat (?=\$)) ?\$?\d+(?:\.\d+)?(?: ?(?:\/|per |a |each)(?: ?(?:lb|case|cs|each|pound|box|bag))?\b)?/g;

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
  const said = typed.toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, " ").trim()
    // "5 or 6 cases", "2 1/2 cases", "$5", "@ 4.99": how many and how much, never a size.
    .replace(UNSURE_HOW_MANY, " ")
    .replace(PRICED, " ")
    .replace(/\s+/g, " ")
    .trim()
    // Franks print it as 5/1.
    .replace(/(?<!\d ?[-–/] ?|\bto )\b(\d{1,2}) (?:per|to a|to the) (?:lb|pound)\b/, "$1/1");
  // "Which cheese do you have for pizza" is cheese.
  const which = said.match(/^(?:what|which)(?: (?:kinds?|types?|sizes?|sorts?|brands?) of)? (?!(?:do|is|are|does|can)\b)(.+?) (?:(?:do|can|would) (?:you|u|we|i)|are there|is there)\b/)?.[1];
  // "Picking up tomorrow: 2 soy sauce". "Jasmine rice: 10 bags" is rice.
  const after = said.match(/^[a-z' ]{2,50}: *(.*[a-z]{3}.*)$/)?.[1];
  const thing = after && /[a-z]{3}/.test(after.replace(new RegExp(`${MANY} ?${CASES}`, "g"), " ")) ? after : said;
  let core = peel(which ?? thing, OPENERS);
  // "What sizes of gloves do you have": the end goes the same way as the start.
  core = peel(peel(core, CLOSERS), OPENERS);
  const full = core;
  const cued = core.replace(CUE, "");
  if (cued !== core) core = peel(peel(cued, OPENERS), CLOSERS);
  // "Is it fresh or frozen?" asks us, not the list.
  core = core.replace(/ (?:fresh|raw|whole|wild|imported) or (?:frozen|cooked|cut|sliced|farmed|farm raised|local)$| (?:(?:skin|head|tail|shell|bone)[- ]?(?:on|off|in|less)|boneless|peeled) or (?:(?:skin|head|tail|shell|bone)?[- ]?(?:on|off|in|less|out)|boneless|unpeeled)$/, "");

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
  return { core: core.replace(/\s+/g, " ").trim(), packs, full };
}
