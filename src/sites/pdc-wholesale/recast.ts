/**
 * The same request in plainer words, before anything is read. Each one has the pieces that must be things on the list
 * for it to count, so "pay next week" and "switch from cash to card" stay as they are.
 */
type Recast = [said: RegExp, plainly: (found: RegExpMatchArray) => string, things: number[]];
const KIND_WORDS = "(?: (?:please|pls|plz|tnx|thx|thanks?|thank you|hi|hello)\\b)*";
const END = `(?=${KIND_WORDS}\\s*(?:$|[,.;!?\\n]))`;
const THING = "([a-z][a-z\\d'\\u2019& -]*?)";
const HOW_MANY = "(?:\\d+ ?(?:cs|cases?|lbs?|bags?|box(?:es)?)? (?:of )?)?";
const WHEN = "(?:time|week|month|order)";
const HOW = "(?:frozen|fresh|chilled|boneless|bone[- ]in|skinless|skin[- ]on|sliced|shredded|diced|ground|whole|half|large|small|medium|jumbo|xl|sweet|sour|red|green|yellow|white)";
const LEAN: Record<string, string> = { seventy: "7", eighty: "8", ninety: "9" };
const ONES: Record<string, string> = { "": "0", three: "3", five: "5" };
export const RECASTS: Recast[] = [
  // "80 percent", "80 pct", "eighty percent" and "20% fat" are how ground beef is printed: 80%.
  [/(?<![\d.,/])(\d\d) ?(?:%|percent|per cent|pct\.?) fat\b(?! ?free)/gi, ([, fat]) => `${100 - Number(fat)}%`, []],
  [/(?<![\d.,/])(\d\d) ?(?:(?:percent|per cent|pct\.?)(?: lean)?|% lean)(?![a-z])/gi, ([, share]) => `${share}%`, []],
  [/\b(seventy|eighty|ninety)(?:[ -](three|five))? ?(?:percent|per cent|pct\.?|%)(?: lean)?(?![a-z])/gi, ([, tens = "", ones = ""]) => `${LEAN[tens.toLowerCase()]}${ONES[ones.toLowerCase()]}%`, []],
  [/\beighty[ -\/]twenty\b/gi, () => "80/20", []],
  // "Corn beef" is corned beef, and "wat price" is what price.
  [/\bcorn(?=[ -]beef\b)/gi, () => "corned", []],
  [/\bwat(?= (?:is |are |the |ur |your )*[a-z])/gi, () => "what", []],
  [/\b(parrot|rabbit)fish\b/gi, ([, name]) => `${name} fish`, []],
  // "We're out of russets, need 10 cases 70ct"
  [new RegExp(`^\\W*(?:(?:we|i)(?:['\\u2019]?(?:re|m)| are| am)? )?(?:all )?(?:ran out of|out of|low on|running low on) (?:the )?${THING}[,.;]? (?:(?:so|and|can|could|please|pls|we|i|you) )*(?:need|want|send|get)(?: us| me)? ((?:\\d+ ?(?:cs|cases?|boxe?s?|bags?) (?:of )?)?)(?:the )?(\\d+(?:\\/\\d+)? ?-?(?:ct|count|lbs?|oz|#)?(?: (?:bags?|cases?|size))?)${END}`, "gi"), ([, thing, much, size]) => `${much}${thing} ${size}`, [1]],
  // "Omit the cilantro from my order: limes, cilantro, garlic"
  [new RegExp(`^\\W*(?:(?:please|pls|can you|could you) )*(?:omit|drop|remove|cancel|skip|hold|leave out|take out|take off|scratch|delete) (?:the |all |any )?${THING} (?:from|off|out of|on|in) (?:my|the|our|this|that) (?:order|list|usual)\\s*[:,.;-]+\\s*(?=[a-z\\d])`, "gi"), ([, not]) => `no ${not}; `, [1]],
  // "No romaine or anything with iceberg", "is shrimp on the shelf today", "2 dozen shrimp for now"
  [/(?<=\b(?:no|not|without|except|skip|minus) [a-z' ]+),? (?:or|and|nor) (?:anything|any|something|stuff)(?: else)? (?:with|containing|that has) (?:the |any )?(?=[a-z])/gi, () => " or ", []],
  [new RegExp(`^\\W*(?:is|are) (?:the |there )?(?:any )?${THING} (?:on (?:the|your) shel(?:f|ves)|in the (?:freezer|cooler|warehouse))(?: (?:today|now|right now|this week))?${END}`, "gi"), ([, thing]) => String(thing), [1]],
  [new RegExp(`(?<=[a-z]{3}) (?:just )?for now${END}`, "gi"), () => "", []],
  // "We don't have any more shrimp can we get 3 cases"
  [new RegExp(`^\\W*(?:(?:we|i) )?(?:(?:don['\\u2019]?t|do not) have any more|have no more|ran out of|(?:are|re) out of) ${THING}[,.;]? (?:so )?(?:(?:can|could) (?:we|i|you) (?:please )?(?:get|have|send)|(?:we|i)? ?need|send)(?: us| me)? (\\d+ ?(?:cs|cases?|boxe?s?|bags?|lbs?)|more|some)(?: more)?${END}`, "gi"), ([, thing, much]) => `${/\d/.test(much ?? "") ? `${much} ` : ""}${thing}`, [1]],
  // "2 dozen shrimp" is how many, and only eggs are listed by the dozen.
  [new RegExp(`\\b(?:\\d+|an?|one|two|three|half a|a few) dozen (?:of )?(?!(?:[a-z]+ )*(?:eggs?|chada|itlog)\\b)(?:the )?${THING}(?=${KIND_WORDS}\\s*(?:$|[,.;!?\\n])| for )`, "gi"), ([, thing]) => String(thing), [1]],
  // "Need shrimp and romaine. Can you send a price list?": it goes in their message as it is.
  [new RegExp(`(?<=[a-z]{3}\\)?)[.,;!]? (?:can|could|please|pls)(?: you)? (?:please )?(?:send|email|share|give)(?: (?:us|me))? (?:a |the |your )?(?:price ?list|prices|pricing|quote|catalog)\\??${END}`, "gi"), () => "", []],
  // "Drinks, not caffeinated" and "any drinks that aren't caffeinated" are "drinks, no caffeine".
  [/\b(?:that (?:are|is) |(?:that |which )?(?:are|is)(?=n['\u2019]?t))?(?:no|not|non|n['\u2019]?t)[ -]caffeinated\b/gi, () => "no caffeine", []],
  // "1½ oz", "1 1/2 oz" and "one and a half oz" are 1.5 oz.
  [/\b(\d+) ?(?:\u00bd|(?:and )?1\/2|and a half)(?= ?-?(?:fl ?)?(?:oz|ounces?|lbs?|pounds?|g|kg|l|liters?|gal(?:lons?)?)\b)/gi, ([, whole]) => `${whole}.5`, []],
  [/\bone and (?:a|one) half(?= ?-?(?:fl ?)?(?:oz|ounces?|lbs?|pounds?|g|kg|l|liters?|gal(?:lons?)?)\b)/gi, () => "1.5", []],
  // "Other lettuce than romaine", "any other candy than Skittles"
  [new RegExp(`\\b(?:(?:any|some|an) ?)?other (?:kinds? of |types? of )?${THING}(?: kinds?)? (?:than|besides|except(?: for)?) (?:the )?${THING}${END}`, "gi"), ([, kind, not]) => `${kind}, no ${not}`, [1, 2]],
  [new RegExp(`\\banother ${THING} (?:than|besides) (?:the )?${THING}${END}`, "gi"), ([, kind, not]) => `${kind}, no ${not}`, [1, 2]],
  // "Romaine no longer needed. 5 cs iceberg"
  [new RegExp(`(?<=^|[,.;\\n]\\s*)${HOW_MANY}(?:the )?${THING},? (?:(?:is|are) )?(?:no longer|not) (?:needed|wanted|required)${END}`, "gi"), ([, not]) => `no ${not}`, [1]],
  // "5 cs iceberg, romaine later"
  [new RegExp(`(?<=[a-z\\d)][,.;]\\s+)(?:and )?${HOW_MANY}(?:the )?${THING} (?:later|next (?:week|month|time|order))(?=${KIND_WORDS}\\s*[.!]?$)`, "gi"), ([, not]) => `no ${not}`, [1]],
  // "Got romaine, wanted iceberg"
  [new RegExp(`^\\W*(?:(?:we|i|you|u|you guys) )?(?:got|sent|received|delivered|brought|ordered)(?: (?:us|me))?(?: the)? ${HOW_MANY}${THING}(?: by (?:mistake|accident|error))?[,.;]? (?:but )?(?:(?:we|i) )?(?:had |really )?(?:wanted|ordered|asked for|needed) (?:the )?(?=[a-z\\d])`, "gi"), () => "", [1]],
  // "Yes to iceberg, no to romaine", "switch from romaine to iceberg"
  [new RegExp(`\\byes to (?:the )?${THING}(,? (?:and |but )?)no to (?:the )?${THING}${END}`, "gi"), ([, yes, , not]) => `${yes}, no ${not}`, [1, 3]],
  [new RegExp(`\\bno to (?:the )?${THING},? (?:and |but )?yes to (?:the )?${THING}${END}`, "gi"), ([, not, yes]) => `${yes}, no ${not}`, [1, 2]],
  [new RegExp(`\\bswitch(?:ing)? (?:us |me )?from (?:the )?${THING} to (?:the )?${THING}${END}`, "gi"), ([, not, yes]) => `${yes}, no ${not}`, [1, 2]],
  // "Anything but sour skittles" is in find.ts, where the flavors are.
  // "Don't want to run out of romaine", "we don't have any romaine left for the weekend"
  [new RegExp(`\\b(?:(?:we|i) )?(?:really )?(?:don['\\u2019]?t|do not) (?:want|wanna) (?:to )?run out of (?:the )?${THING}(?: (?:this|for the|over the) (?:week|weekend))?${END}`, "gi"), ([, thing]) => String(thing), [1]],
  [new RegExp(`\\b(?:we|i) (?:don['\\u2019]?t|do not) have any(?: more)? ${THING} left(?: (?:this|for the|for this|over the) (?:week|weekend))?${END}`, "gi"), ([, thing]) => String(thing), [1]],
  [/\b(?:it['\u2019]?s )?not a (?:huge|big|large) order[\s,;:.]*(?:just )?(?=[a-z\d])/gi, () => "", []],
  // "No problem if you're out of romaine, 2 cs iceberg is fine"
  [new RegExp(`(?:^|[,.;]?\\s+)no (?:problem|worries|biggie) if (?:(?:you|u)(?:['\\u2019]?re| are)? )?out of (?:the )?${THING}(?:[,.;]\\s*|\\s*$)`, "gi"), () => "", [1]],
  [/(?<=\d ?(?:(?:cs|cases?|lbs?|bags?|box(?:es)?) )?(?:of )?[a-z]{3,}(?: [a-z]+)?) (?:is|are|would be|will be) (?:fine|ok|okay|good)(?=\s*(?:$|[.!]|please|pls|tnx|thx|thanks?|hi\b))/gi, () => "", []],
  [/(?<=[a-z]{3}),? no (?:subs|substitutes?|substitutions?)(?: please| pls)?(?=\s*(?:$|[,.;!\n]|for\b))/gi, () => "", []],
  // "Iceberg please, don't be late", "need sum romaine n eggs 4 da weekend"
  [/(?<=[a-z\d]),? (?:and |but |just )?(?:please |pls )?(?:don['\u2019]?t|do not) (?:be|come|arrive|show up) late(?: (?:again|this time|please|pls))?(?=\s*(?:$|[,.;!\n]))/gi, () => "", []],
  [/(?<=(?:^|\b(?:need|want|get|send|have|got|like|us|me) ))sum (?=[a-z\d])/gi, () => "some ", []],
  [/(?<=[a-z]{3}) 4 (?:da|d|the) (?=(?:weekend|week|party|fiesta|bbq|store|shop|restaurant)\b)/gi, () => " for the ", []],
  // "Shrimp, brisket and ribeye all non frozen", "brisket, ribeye (no frozen)": the no at the end is for every one.
  [new RegExp(`(?<=[a-z]{3}\\)?)(?<!\\b(?:that['\\u2019]?s|thats|is|at|for|of|need|want))(?:[,.]? (?:all|both|each|every one|everything)(?: of (?:them|it|those|these))?,?(?: (?:to be|be|is|are|must be|should be))?| (?=\\()) ?\\(?(?:non|no|not|without|w\\/o)[ -]([a-z][a-z -]*?)\\)?(?=${KIND_WORDS}[\\s.!]*$)`, "gi"), ([, not]) => `, no ${not}`, []],
  // "Last time we got frozen ribeye, this time chilled": the same thing, the other way
  [new RegExp(`^\\W*last ${WHEN}\\b,? (?:(?:we|i) )?(?:(?:got|had|ordered|bought|took) )?${HOW_MANY}(?:the )?(?:${HOW} )*${THING}(?: ${HOW})?[\\s,.;]+(?:(?:and|but|so) )*this ${WHEN}\\b,? (?:(?:we|i|want|need|get|send|just|only|please|pls) )*(${HOW})(?: (?:ones?|please|pls|instead))*[\\s.!]*$`, "gi"), ([, thing, how]) => `${how} ${thing}`, [1]],
  // A mark after each name
  [/\s*(?:\u274c|\u2716\ufe0f?|\u2717|\ud83d\udc4e|\ud83d\udeab)/gu, () => " (no)", []],
  [/\s*(?:\u2705|\u2714\ufe0f?|\u2713|\ud83d\udc4d)/gu, () => " (yes)", []],
  // "Romaine, no kale, plus iceberg and garlic": the no is over.
  [/(?<=\b(?:no|without|skip) [a-z' ]+),? (?:plus|and also|but also) (?=[a-z\d])/gi, () => "; ", []],
  // "No 2 cs eggs. 3 cs romaine"
  [/(?<=\b(?:no|not|cancel|skip) )(?:the )?\d+ ?(?:cs|cases?|bags?|box(?:es)?) (?:of )?(?=[a-z])/gi, () => "", []],
  // A quart is 32 oz.
  [/(?<=\b(?:no|not|without) )(?:1 |one )?quarts?(?: (?:cartons?|containers?|bottles?|packs?|sizes?|ones))?\b/gi, () => "32 oz", []],
];

const ASKING = "(?:(?:and|then|but|also|please|pls|plz|can|could|you|u|we) )*";
/** Where a swap may start, and not "don't swap romaine for iceberg". */
const FROM = `(^\\W*|[,;.!?\\n]\\s*|\\s+)(?<!\\b(?:not|never|cannot|no|without|don['\\u2019]?t|won['\\u2019]?t|can['\\u2019]?t)\\s+)${ASKING}`;
const THE = "(?:(?:the|my|our|some|that|those) )?";
const NAME = "((?:\\d+ ?(?:cs|cases?|lbs?|bags?|box(?:es)?)? ?(?:of )?)?[a-z%\\d][a-z\\d%'\u2019& -]*?)";
const bare = (name = "") => name.replace(/^\d+ ?(?:(?:cs|cases?|lbs?|bags?|box(?:es)?) )?(?:of )?(?=[a-z])/i, "");
/** What they want first, and the no after it: that way round, a no about something that might be in it still leaves it listed. */
const swapped = (from = "", not = "", yes = "", next = "") => `${from.trim() ? from : from && ", "}${yes.replace(/,? not (?:that|those|it|them)$/i, "")}, no ${bare(not)}${next && "; "}`;
/** "…, 1 cs garlic": the next thing they want isn't part of the no. */
const NEXT = `(?:${KIND_WORDS}(\\s*[,.;]\\s*)(?=[a-z\\d]))?`;
const REST = "([a-z\\d][^,.;!?\\n]*?)(?=\\s*(?:$|[,.;!?\\n]))(?:(\\s*[,.;]\\s*)(?=[a-z\\d]))?";
/** Whichever way round a swap is written, only the new one is wanted. These are read before every other rewrite. */
const SIZE = "(\\d+(?:\\.\\d+)? ?-?(?:fl ?oz|oz|lbs?|ct|count|packs?|pk|ml|g|kg|l|gal|qt)\\b)";
const EVENT = "(?: for (?:the |our |a |my )?(?:wedding|party|fiesta|event|catering|christening|funeral|birthday|reception|banquet))?";
export const SWAPS: Recast[] = [
  // "All out of space for iceberg so only romaine", "my other guy brings the iceberg, I need romaine"
  [new RegExp(`(^\\W*|[,;.\\n]\\s*)(?:(?:we|i)(?:['\\u2019]?(?:re|m)| are| am| have)? )?(?:all )?(?:out of|no|no more) (?:(?:freezer|cooler|shelf|storage) )?(?:space|room) for ${THE}${NAME}[,.;]? (?:(?:so|and|but|just|only|now) )*(?:(?:we|i) )?(?:need |want |send |get )?(?:just |only )?${REST}`, "gi"), ([, from, not, rest, next]) => swapped(from, not, rest, next), [2, 3]],
  [new RegExp(`(^\\W*|[,;.\\n]\\s*)(?:(?:my|our|the|another) )?(?:(?:other|usual|regular|old|last) )?(?:guy|vendor|supplier|distributor|wholesaler|driver) (?:already )?(?:brings?|brought|has|sends?|sent|gave|delivers?|delivered|supplies|does|handles|carries|got|covers) (?:us |me )?${THE}${NAME}[,.;] ?(?:(?:so|and|but|just) )*(?:(?:we|i) )?(?:just |only )?(?:need |want |send |get )?${REST}`, "gi"), ([, from, not, rest, next]) => swapped(from, not, rest, next), [2, 3]],
  // "Iceberg no, romaine"
  [new RegExp(`^(\\W*)${NAME},? no[,;] ?${REST}`, "gi"), ([, from, not, rest, next]) => swapped(from, not, rest, next), [2, 3]],
  // "Romaine (x iceberg)", "instead of iceberg what lettuce do you recommend"
  [new RegExp(`(^\\W*|[,;.\\n]\\s*)${NAME} ?\\(x ${THE}${NAME}\\)${NEXT}`, "gi"), ([, from, yes, not, next]) => swapped(from, not, yes, next), [2, 3]],
  [new RegExp(`(^\\W*|[,;.\\n]\\s*)instead of ${THE}${NAME},? (?:what|which)(?: other| kind of| kinds of)? ${NAME} (?:do|would|can|could|should) (?:you|u|we|i)(?: guys)? (?:recommend|suggest|have|carry|sell|get|use|order)${END}`, "gi"), ([, from, not, yes]) => swapped(from, not, yes), [2, 3]],
  // "I don't want brisket, what about shrimp"
  [new RegExp(`(^\\W*|[,;.\\n]\\s*)(?:(?:we|i) )?(?:don['\\u2019]?t|do not) (?:want|need|like) ${THE}${NAME}[,.;] ?(?:(?:so|but|and) )?(?:what|how) about ${THE}${NAME}${END}${NEXT}`, "gi"), ([, from, not, yes, next]) => swapped(from, not, yes, next), [2, 3]],
  // "Send romaine, not the iceberg ones, those are too big"
  [new RegExp(`(^\\W*(?:(?:please|pls|just) )*(?:send |need |want |get )?|[,;.\\n]\\s*)${NAME}${EVENT}[,.;] ?(?:but )?(?:not|none of|no) (?:that |those |the |any |your )?${NAME}(?: ones?| kind| type)?(?:[,.;] ?(?:those|these|they|that|it|the)(?:['\\u2019]?(?:re|s)| are| is| were| was) (?:too|so|way too|very|just|always) [a-z ]+?)${END}`, "gi"), ([, from, yes, not]) => swapped(from, not, yes), [2, 3]],
  [new RegExp(`(^\\W*(?:(?:please|pls|just) )*(?:send |need |want |get )?|[,;.\\n]\\s*)${NAME}${EVENT}[,.;]? (?:but )?none of (?:that |those |the |your )?${NAME}${END}${NEXT}`, "gi"), ([, from, yes, not, next]) => swapped(from, not, yes, next), [2, 3]],
  // "Romaine no iceberg 28 oz": the size is about the romaine.
  [new RegExp(`(^\\W*|[,;.\\n]\\s*)${NAME},? (?:no|not) ${THE}([a-z][a-z' &-]*?) ${SIZE}${END}${NEXT}`, "gi"), ([, from, yes, not, size, next]) => swapped(from, not, `${yes} ${size}`, next), [2, 3]],
  // "Wings no Tyson and shrimp no head on": each no goes with its own.
  [new RegExp(`^(\\W*)${NAME} (no|without|w\\/o) ([a-z][a-z' -]*?),? and ${NAME} (no|without|w\\/o) ([a-z][a-z' -]*?)${END}`, "gi"), ([, from, one, no, trait, two, not, other]) => `${from}${one} ${no} ${trait}; ${two} ${not} ${other}`, [2, 5]],
  // "Don't cancel the romaine"
  [new RegExp(`(^\\W*|[,;.\\n]\\s*)(?:please |pls )?(?:don['\\u2019]?t|do not|never) (?:cancel|drop|skip|remove|leave (?:out|off)|scratch|omit) ${THE}${NAME}${END}`, "gi"), ([, from, yes]) => `${from}${yes}`, [2]],
  // "Romaine - 2, iceberg - 0, eggs - 3"
  [/^[^\n]*?[a-z)] ?[-:=\u2013] ?0(?=\s*(?:$|[,;\n]))[^]*$/gi, ([all]) => {
    const lines = all.split(/[,;\n]+/).map((line) => /^\W*([a-z][a-z\d%'\u2019& ]*?) ?[-:=\u2013] ?(\d+)(?: ?(?:cs|cases?))?\s*$/i.exec(line));
    if (!lines.every(Boolean)) return all;
    const of = (none: boolean) => lines.filter((line) => (Number(line?.[2]) === 0) === none);
    return [...of(false).map((line) => `${line?.[2]} cs ${line?.[1]}`), ...of(true).map((line) => `no ${line?.[1]}`)].join(", ");
  }, []],
  // "Swap romaine in for the iceberg", "sub in romaine for iceberg"
  [new RegExp(`${FROM}(?:swap|sub|substitute|switch|trade|change|put) in ${THE}${NAME} (?:for|instead of|in place of) ${THE}${NAME}${END}${NEXT}`, "gi"), ([, from, yes, not, next]) => swapped(from, not, yes, next), [2, 3]],
  [new RegExp(`${FROM}(?:swap|sub|substitute|switch|trade|change|put) ${THE}${NAME} in (?:for|instead of|in place of) ${THE}${NAME}${END}${NEXT}`, "gi"), ([, from, yes, not, next]) => swapped(from, not, yes, next), [2, 3]],
  // "Substitute iceberg with romaine", and "substitute romaine for iceberg", which is the other way round
  [new RegExp(`${FROM}(?:swap|sub|substitute|switch|trade|exchange|replace|change)(?: out)? ${THE}${NAME}(?: out)? (?:with |w\\/ ?|by )${THE}${NAME}${END}${NEXT}`, "gi"), ([, from, not, yes, next]) => swapped(from, not, yes, next), [2, 3]],
  [new RegExp(`${FROM}(?:sub|substitute) ${THE}${NAME} for ${THE}${NAME}${END}${NEXT}`, "gi"), ([, from, yes, not, next]) => swapped(from, not, yes, next), [2, 3]],
  [new RegExp(`${FROM}(?:swap|switch|trade|exchange|replace|change)(?: out)? ${THE}${NAME}(?: out)? for ${THE}${NAME}${END}${NEXT}`, "gi"), ([, from, not, yes, next]) => swapped(from, not, yes, next), [2, 3]],
  // "Not iceberg but romaine"
  [new RegExp(`(^\\W*|[,;.\\n]\\s*)(?:(?:we|i) (?:want|need) )?not (?!(?:sure|just|only|exactly|really|too|urgent|a|an)\\b)${THE}${NAME},? but (?:rather )?${THE}${NAME}${END}${NEXT}`, "gi"), ([, from, not, yes, next]) => swapped(from, not, yes, next), [2, 3]],
  // "2 cs iceberg, scratch that, get romaine instead"
  [new RegExp(`(^\\W*)${ASKING}${NAME}[,.;]? (?:(?:actually|no|wait|oops)[,.]? )*(?:scratch|cancel|forget|nix|strike) (?:that|it)[,.;]? (?:(?:and|just|get|send|give|make it|do|us|me|i want|we want|i need|we need) )*${THE}${NAME}(?: instead)?${END}${NEXT}`, "gi"), ([, from, not, yes, next]) => swapped(from, not, yes, next), [2, 3]],
  // "Already have iceberg. Looking for romaine", "returning 2 cs iceberg, need romaine"
  [new RegExp(`(^\\W*|[,;.\\n]\\s*)(?:(?:we|i)(?:['\\u2019]?(?:re|m|ve)| are| am)? )?(?:already (?:have|got)(?: (?:enough|plenty of|lots of))?|(?:returning|sending back|return)) ${THE}${NAME}(?:[,.;]\\s*(?:(?:so|but|and|just|now) )*|\\s+(?:so|but|and) )(?:(?:we|i)(?:['\\u2019]?(?:re|m)| are| am)? )?(?:looking for |need |want |send |get )?${REST}`, "gi"), ([, from, not, rest, next]) => swapped(from, not, rest, next), [2]],
  // "Iceberg is a no this week, 3 cs romaine"
  [new RegExp(`(^\\W*|[,;.\\n]\\s*)${THE}${NAME}(?: is| are|['\\u2019]s)? (?:a (?:hard |big )?no(?: for (?:us|me|now))?(?: (?:today|tonight|this (?:time|week|month|order)))?|not (?:today|tonight|this (?:time|week|month|order)))(?:[,.;]\\s*(?:(?:so|but|and|just) )*|\\s+but )(?!(?:maybe |just )?(?:tomorrow|tmrw|tonight|next|on|by|later|(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*)\\b)${REST}`, "gi"), ([, from, not, rest, next]) => swapped(from, not, rest, next), [2]],
  // "Why is there no romaine?", "you dont have romaine?": they want it.
  [new RegExp(`(^\\W*|[,;.!?\\n]\\s*)(?:(?:so|hi|hey|hello|wait) )*(?:(?:why|how come)(?: (?:is|are)|['\\u2019]?s)?(?: there(?:['\\u2019]?s| is| are)?| (?:you|u|ya|yall)(?: guys)?(?: have| got| carry| sell)?)? no|(?:why|how come) (?:(?:don['\\u2019]?t (?:you|u)|(?:you|u) don['\\u2019]?t) (?:have|carry|sell)(?: any)?)) ${NAME}${END}`, "gi"), ([, from, yes]) => `${from}${yes}`, [2]],
  [new RegExp(`(^\\W*|[,;.!?\\n]\\s*)(?:(?:so|hi|hey|hello|wait) )*(?:you|u|ya|yall)(?: guys)? (?:(?:have|got|carry|sell) no|(?:don['\\u2019]?t|do not) (?:have|carry|sell)(?: any)?) ${NAME}(?= ?\\?)`, "gi"), ([, from, yes]) => `${from}${yes}`, [2]],
];
/** "Don't swap romaine for iceberg": a person reads that one. */
export const NO_SWAP = /\b(?:don['\u2019]?t|do not|never|not to|won['\u2019]?t|can['\u2019]?t|cannot) (?:please |ever )?(?:swap|sub|substitute|switch|trade|exchange|replace) [^.;\n]* (?:for|with|in)\b/i;
/** "No beef, just ground beef" */
export const NO_JUST = new RegExp(`(^\\W*|[,;.\\n]\\s*|\\b(?:hi|hello|please|pls|and) )(?:no|not|skip|without) (?:any |the )?${THING}[,;.]? (?:but )?(?:just|only) (?:the |some )?${NAME}(?: only)?${END}`, "gi");
/** "Skip the chicken thighs, just wings", "please don't include romaine, I need iceberg" */
export const NOT_THEN = new RegExp(`(^\\W*|[;.\\n]\\s*)(?:(?:please|pls|hi|hello|can you|you can) )*(?:no|skip|leave out|cancel|hold|drop|(?:don['\\u2019]?t|do not) (?:want|need|send|include|add|give (?:me|us))) (?:any |the )?${THING}[,;.]? (?:but )?(?:just|only|(?:(?:just|i|we) )*(?:need|want)) (?:(?:just|only|the|some) )*${NAME}(?: only)?${END}`, "gi");
/** "Swap romaine for iceberg and garlic for onions": two swaps in a line, so a person reads them. */
export const TWO_SWAPS = /\b(?:swap|sub|substitute|switch|trade|replace|exchange)\b[^.;,\n]*? (?:for|with) [^.;\n]*?(?:,| and) (?:[^.;,\n]*?) (?:for|with) (?!(?:the |my |our |this |next )?(?:mon|tue|wed|thu|fri|sat|sun|tomorrow|today|tonight|weekend|week|party|fiesta|restaurant|store|shop|delivery|pick)|\d+ (?:people|pax))/i;
