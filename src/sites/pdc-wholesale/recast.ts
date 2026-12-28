/**
 * The same request in plainer words, before anything is read. Each one has the pieces that must be things on the list
 * for it to count, so "pay next week" and "switch from cash to card" stay as they are.
 */
type Recast = [said: RegExp, plainly: (found: RegExpMatchArray) => string, things: number[]];
const KIND_WORDS = "(?: (?:please|pls|plz|tnx|thx|thanks?|thank you|hi|hello)\\b)*";
const END = `(?=${KIND_WORDS}\\s*(?:$|[,.;!?\\n]))`;
const THING = "([a-z][a-z\\d'\\u2019& -]*?)";
const HOW_MANY = "(?:\\d+ ?(?:cs|cases?|lbs?|bags?|box(?:es)?)? (?:of )?)?";
export const RECASTS: Recast[] = [
  // "Other lettuce than romaine", "any other candy than Skittles"
  [new RegExp(`\\b(?:(?:any|some|an) ?)?other (?:kinds? of |types? of )?${THING}(?: kinds?)? (?:than|besides|except(?: for)?) (?:the )?${THING}${END}`, "gi"), ([, kind, not]) => `${kind}, no ${not}`, [1, 2]],
  [new RegExp(`\\banother ${THING} (?:than|besides) (?:the )?${THING}${END}`, "gi"), ([, kind, not]) => `${kind}, no ${not}`, [1, 2]],
  // "Romaine no longer needed. 5 cs iceberg"
  [new RegExp(`(?<=^|[,.;\\n]\\s*)${HOW_MANY}(?:the )?${THING},? (?:(?:is|are) )?(?:no longer|not) (?:needed|wanted|required)${END}`, "gi"), ([, not]) => `no ${not}`, [1]],
  // "5 cs iceberg, romaine later"
  [new RegExp(`(?<=[a-z\\d)][,.;]\\s+)(?:and )?${HOW_MANY}(?:the )?${THING} (?:later|next (?:week|month|time|order))(?=${KIND_WORDS}\\s*[.!]?$)`, "gi"), ([, not]) => `no ${not}`, [1]],
  // "Got romaine, wanted iceberg"
  [new RegExp(`^\\W*(?:(?:we|i|you|u|you guys) )?(?:got|sent|received|delivered|brought)(?: (?:us|me))?(?: the)? ${HOW_MANY}${THING}[,.;]? (?:but )?(?:(?:we|i) )?(?:had )?(?:wanted|ordered|asked for|needed) (?:the )?(?=[a-z\\d])`, "gi"), () => "", [1]],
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
