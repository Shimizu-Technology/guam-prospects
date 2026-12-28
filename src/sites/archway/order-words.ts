/* The rest of an order: how many are in a box, where it goes, and why something isn't wanted. Each is read so it never changes which items they named. */

/* ---------- "50 pouches" ---------- */

const NUMBERS: Record<string, string> = { twelve: "12", fifteen: "15", twenty: "20", "twenty four": "24", "twenty five": "25", thirty: "30", forty: "40", fifty: "50", hundred: "100", "one hundred": "100", "a hundred": "100" };
const MANY = "(?:\\d{2,3}|twenty[ -](?:four|five)|twelve|fifteen|twenty|thirty|forty|fifty|(?:one |a )?hundred)";
/** What the things in a box get called. A box is how many they want, unless it says what's in it: "20-pouch boxes". */
const EACH = "(?:(?:tea|filter|iced tea|brew) ?)?(?:pouch(?:es|s)?|bag(?:gie)?s?|packets?|pac?k?et(?:te)?s?|pckts?|pkts?|packs?|pks?|sachets?|satchets?|sashets?|sachettes?|envelopes?|pieces?|pcs?|counts?|cnt|ct|filters?|sticks?|sleeves?)";
const PER_BOX = "(?:[\\s-]*(?:\\/|per|to a|in a|in each|to the|a|each)[\\s-]*(?:box|bx|carton|ctn|pack)(?![\\p{L}]))?";
const BOXES = "(?:[\\s-]+(?:size|sized|box(?:es)?|cartons?|ones?|kinds?|count|ct)(?![\\p{L}]))*";
const JOINED = "(?:\\s*(?:,\\s*(?:or|and|nor)?|\\/|&|\\bor\\b|\\band\\b|\\bnor\\b)\\s*(?:(?:no|not|the)\\s+)*)";
/** "No 20 pouches or 24 pouches". After an "and" it's only one more to leave out when no item follows: "no 20 pouches and 24 bags of taro". */
const MORE = `(?:[\\s-]*${EACH}\\s*(?:\\/|\\bor\\b|\\bnor\\b|,\\s*(?:or|nor)\\b|(?:,\\s*)?\\band\\b(?=\\s+(?:no |the )*${MANY}[\\s-]*${EACH}\\s*(?:$|[,;.!?\\n)]|(?:please|pls|thanks?|size|ones?|box(?:es)?)\\b)))\\s*(?:(?:no|not|the)\\s+)*${MANY})`;
const TURNED = "\\b(?:no|not|without|w\\/o|except(?: for)?|minus|skip|hold|avoid|never|nothing|none of|non|excluding|(?:do ?n['’]?t|do not) (?:want|need|send|like|give (?:me|us)|send (?:me|us)))[\\s-]+(?:(?:any|the|in|with|of|those|a|to be|come in|ones?|boxe?s?)[\\s-]+)*";
const COUNTED_IN = new RegExp(`(${TURNED})?(?:\\b(?:boxe?s?|bx|cartons?|packs?|cases?) (?:of|with|w\\/) )?(${MANY}(?:${JOINED}${MANY}|${MORE})*)[\\s-]*(?:${EACH})(?![\\p{L}\\p{N}'’])${PER_BOX}${BOXES}`, "giu");
/** "No 20s", "the 50s only", "no 20 boxes": said of a size, so it's never how many they want. */
const BARE = new RegExp(`(${TURNED})(${MANY}(?:${JOINED}${MANY})*)(?:['’]?s\\b|[\\s-]+(?:box(?:es)?|cartons?|size)\\b)(?![\\s-]*of\\b)|\\b((?:only|just) (?:the )?|the )(20|24|50)['’]?s\\b|\\b(20|24|50)['’]?s(?= only\\b)`, "giu");

/** A count, however what's counted is called, written the one way the search reads. `boxed` says if it's a size here or how many they want. */
export function countsOf(text: string, boxed: (before: string, after: string, said: string) => boolean): string {
  const all = (many: string) => many.split(/\s*(?:,|\/|&|\bor\b|\band\b|\bnor\b)\s*/i).map((one) => one.replace(/^(?:(?:no|not|the)\s+)+/i, "").replace(new RegExp(`[\\s-]*${EACH}$`, "iu"), "").trim().toLowerCase().replace("-", " ")).filter(Boolean).map((one) => NUMBERS[one] ?? one);
  const no = (many: string) => all(many).map((one) => `no ${one} count`).join(", ");
  // "Iced tea no 20 count" reads the same with a comma, and an order after it stays apart.
  const near = (whole: string, from: number, to: number, said: string) => `${from > 0 && /[^\s,;(]\s*$/.test(whole.slice(0, from)) ? ", " : ""}${said}${/^\s*[\p{L}\d]/u.test(whole.slice(to)) ? ", " : ""}`.replace(/^, (?=, )/, "");
  return text
    .replace(BARE, (found, turned: string | undefined, many: string, just: string | undefined, one: string | undefined, last: string | undefined, at: number, whole: string) =>
      turned ? near(whole, at, at + found.length, no(many)) : `${just ?? ""}${one ?? last} count`)
    .replace(COUNTED_IN, (found, turned: string | undefined, many: string, at: number, whole: string) => {
      if (/[\p{L}\p{N}./$-]$/u.test(whole.slice(0, at)) || Number(all(many)[0]) < 12) return found;
      if (turned) return near(whole, at, at + found.length, no(many));
      return boxed(whole.slice(0, at), whole.slice(at + found.length), found) ? all(many).map((one) => `${one} count`).join(" or ") : found;
    })
    .replace(/[ ,]+(?=, no \d+ count)/g, "");
}

/* ---------- "for our hotel in Tumon" ---------- */

const VILLAGE = "(?:(?:upper |east |west |north |south |central )?(?:tumon|tamuning|dededo|yigo|harmon|mangilao|barrigada(?: heights)?|hag[aå]t[nñ]a(?: heights)?|agana(?: heights)?|hagat|agat|santa rita|talofofo|inarajan|merizo|umatac|yona|sinajana|piti|asan(?:[ -]maina)?|chalan pago(?:[ -]ordot)?|ordot|mongmong(?:[ -]toto)?(?:[ -]maite)?|toto|maite|maina)(?:,? guam)?)";
const PLACE = "(?:shops?|cafe|café|coffee shop|stores?|hotels?|resorts?|restaurants?|bars?|kitchen|bakery|branch(?:es)?|locations?|office|airport|base|school|church|gym|stand|kiosk|truck|cart|lounge|market|mart|spa|club|clinic|hospital|warehouse|site|spot|place)";
const PART = "[\\p{L}\\p{N}'’&.-]+";
const TOWARD = "(?:(?:that['’]?s |which is |these are |this is |all |it['’]?s |going |headed |to go )*(?:for|to|at|over to|out to|down to|up to))";
/** "For Tumon", "for our hotel in Tumon", "for the airport store", "to the Dededo branch". */
const GOING = new RegExp(`[\\s,;(–—-]*\\b${TOWARD} (?:(?:our|my|the|a|this) (?:(?!(?:no|not|and|or|for|to|in|at)\\b)${PART} ){0,3}?${PLACE}(?![\\p{L}]| ${PLACE}(?![\\p{L}]))(?: (?:in|at|on|over in|near|by) (?:the )?${VILLAGE}(?![\\p{L}]))?|(?:the |our )?${VILLAGE}(?![\\p{L}])(?: ${PLACE}(?![\\p{L}]))?)\\)?`, "giu");
/** At the front of it: "for our hotel in Tumon: 2 taro, 1 chai". */
const FIRST = new RegExp(`^${GOING.source}\\s*[:,–—-]?\\s*(?:(?:we|i) )?(?=\\S)`, "iu");

/** An order without where it goes. With one place and nothing turned down it's read as it's typed. */
export function goesTo(text: string, ours: (words: string) => boolean): string {
  if (!/\b(?:no|not|without|sans|skip|hold|minus|except|dont|only|just|\p{L}+n['’]t)\b/iu.test(text) && (text.match(GOING)?.length ?? 0) < 2) return text;
  const front = FIRST.exec(text);
  const rest = front && !text.includes("?") && ours(text.slice(front[0].length)) ? text.slice(front[0].length) : text;
  const out = rest.replace(GOING, (...args) => {
    const [all, at, whole] = [args[0] as string, args.at(-2) as number, args.at(-1) as string];
    const before = whole.slice(0, at);
    const clause = before.split(/[,;.!?\n]|\band\b/i).at(-1) ?? "";
    // "Do you deliver to Tumon", "not for the airport store": it's about the place.
    return /\b(?:no|not|never|deliver\w*|ship\w*|sen[dt]|bring|drop(?: off)?|go|going|come|close|open|near|visit|drive|\p{L}+n['’]t)\s*$/iu.test(before) || !(ours(clause) || ours(before)) ? all : "";
  });
  return out !== text && ours(out) ? out : text;
}

/** "No Lavazza, and one Kona Fancy": with an amount it's wanted, and the no is over. */
export const amountsApart = (text: string) =>
  text.replace(/(\b(?:no|not|without|skip|hold)\s[^,;.!?\n]{3,40}?)[\s,;]+(?:and|but|so)\s+(?=(?:(?:we|i)(?: do| still| really)? )?(?:need|send|want|give (?:me|us)|get (?:me|us)|add)\s+(?:\d|\p{L}))/giu, "$1; ").replace(/(\b(?:no|not|without|skip|hold)\s[^,;.!?\n]{3,40}?)\s*[,;]\s*(?:and|plus|also|but|then)\s+(?:(?:also|then)\s+)?(?=(?:\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|a (?:case|bag|box|bottle|jug|jar) of)\s+(?!(?:count|ct|gal|gallon|lbs?|oz|kg)\b)\p{L})/giu, "$1, ");

/* ---------- "because we have a case" ---------- */

const WHY = /[\s,;(–—-]*(?:^|[\s,;(–—-])(?:(?:just |only |mainly |mostly )?(?:because|becuase|becasue|beacuse|bcause|becuz|bcuz|bcoz|bcos|'?cause|’cause|'?cuz|coz|cos|'?cus|bc|b\/c|kasi|kase|dahil|due to|owing to|on account of|seeing (?:as|that)|given that)(?![\p{L}'’])(?: of(?!\p{L}))?|as (?=(?:we|i|it|they|nobody|no ?one|customers?)\b)|(?:since|now that) (?=(?:we|i|it|they|the|our|my|nobody|no ?one|customers?|people|there|that|this|those|sales|last|its|it’s|theyre|were|weve)\b))\s*(?=\S)/iu;
/** A new order starts here, whatever came before it. */
const THEN = /[\s,]+(?:(?:and|but|so|then) )*(?:(?:we|i)(?:['’]?ll| will| would|['’]?d)? )?(?:need|send|gimme|give (?:us|me)|get (?:us|me)|want|take|can (?:we|i|you|u)|could (?:we|i|you)|please|pls|plz|just (?:send|need|the|give|want)|only (?:send|need|the|give|want)|add|instead)\b/giu;
const WHO_WANTS = /^(?:we|i|they|customers?|people|guests|everyone|everybody)(?: (?:really|just|all|only|would))*$/iu;
const NEGATES = /\b(?:no|not|never|dont|didnt|doesnt|do|did|does|nobody|to|they|customers?|people|who|\p{L}+n['’]t)$/iu;
/** An allergy or what's in it is never only a reason. */
const FOOD = /\b(?:milk|dairy|lact\p{L}*|nuts?|peanuts?|almonds?|allerg\p{L}*|gluten|celiac|soy|wheat|eggs?|diabet\p{L}*|sugar\p{L}*|caff?ein\p{L}*|decaf|vegan|vegetarian|halal|kosher|dye|red #?40|intoleran\p{L}*|sensitiv\p{L}*|pregnan\p{L}*|keto|sick(?! of\b)|reaction|ingredients?)\b/iu;
const NO_FOOD = /^\S+ (?:the |any |want |need )*(?:milk|dairy|lactose|(?:tree |pea)?nuts?|almonds?|gluten|wheat|soy|eggs?)$/iu;
const WISH = /\b(?:want|wants|wanted|prefer|prefers|need|needs|like|likes|love|loves|ask|asks|asking|asked|instead|rather)\b/iu;
const NAY = /\b(?:no|not|nobody|no ?one|never|none|hate\p{L}*|didnt|dont|doesnt|wont|cant|isnt|wasnt|\p{L}+n['’]t)\b/iu;
/** Said right after a no, with nothing to say it's why: "no taro, we have a case", "no red velvet it never sells". It never names an item, or an allergy. */
const PEOPLE = "(?:(?:my|our|the|some|most|half)(?: of)?(?: my| our| the)? )?(?:customers?|guests?|clients?|regulars|people|boss|owner|manager|chef|staff|crew|team|kids|wife|husband|partner)";
const NOBODY = "(?:nobody|no[ -]?one|none of (?:them|(?:my|our|the) (?:customers|guests|staff))|hardly any(?:one|body)|not many (?:people|customers)|not a lot of (?:people|customers))";
const IT = "(?:it|they|them|that|that one|those|these|this one|the (?:last|previous|other) (?:case|bag|box|one|batch|order|shipment|delivery)|last (?:case|bag|box|one|batch))";
const VERY = "(?:(?:just|still|already|really|only|always|all|kinda|kind of|a bit|a little|way|so|very|super|pretty|honestly|actually|never|also) )*";
const POOR = "(?:too (?:strong|bitter|sweet|expensive|pricey|costly|sour|weak|dark|light|heavy|big|small|slow|salty|watery|chalky|gritty|thick|thin|rich|old|plain|much money|high|artificial)|weird|bad|funny|off|awful|gross|nasty|terrible|horrible|disgusting|burnt|bitter|strong|sour|bland|watery|chalky|expired|stale|broken?|damaged|leak(?:ed|ing|y)|spoiled|crushed|clumpy|slow(?:[ -](?:seller|mover|moving))?|a (?:slow|bad) (?:seller|mover)|overstocked|stocked up|expensive|pricey|costly|overpriced|the wrong (?:one|item|thing)|wrong|discontinued|over budget)";
const AFTERWARDS = "(?: (?:of (?:it|them|that|those)|on (?:it|them|that)|about (?:it|them)|it|them|that|this|here|too|anymore|any more|again|at all|last (?:time|week|month|order|year)|this (?:time|week|month)|for (?:us|me|now|them)|for (?:our|my) (?:customers|guests|budget|shop|cafe)|right now|now|already|still|left|in stock|on hand|in the (?:back|freezer|storeroom)|on the shelf|from (?:last|before)(?: (?:time|week|month|order))?|lately|these days|so well|very well|well|much|good|either|there|tbh|lol|sorry|po|na))*";
const PLAIN_WHY =
  `(?:(?:and |but |as )?(?:` +
  `${NOBODY} ${VERY}(?:is |are |was )?(?:orders?|ordered|ordering|buys?|bought|buying|drinks?|drank|drinking|likes?|liked|wants?|wanted|touch(?:es|ed)?|asks? for|asked for|gets?|uses?|used|cares? for)` +
  `|(?:${PEOPLE}|everyone|everybody|we|i) ${VERY}(?:hates?|hated|dislikes?|disliked|complain(?:s|ed)?|can['’]?t stand|sent (?:it|them) back|(?:did ?n['’]?t|did not|does ?n['’]?t|does not|do ?n['’]?t|do not|never|wo ?n['’]?t) ${VERY}(?:like|liked?|order|ordered|buy|bought|drink|want|care for|use|used|need|enjoy))` +
  `|(?:(?:we|i)(?:['’]?(?:ve|re))? |we are |i am )?${VERY}(?:(?:have|has|got|had)(?: got)? ${VERY}(?:too (?:much|many)|(?:more than )?enough|plenty|lots|a lot|a ton|tons|loads|a few|some|(?:a|an|one|two|three|four|five|\\d{1,2})(?: (?:full|whole|half|extra|unopened|open|more))*(?: (?:cases?|bags?|boxe?s?|cs|jugs?|bottles?|tubs?|jars?)))|stocked up|overstocked|good on (?:it|that|those)|full)` +
  `|(?:${IT} |it['’]?s |they['’]?re |that['’]?s |its |theyre )?${VERY}(?:(?:did ?n['’]?t|did not|does ?n['’]?t|does not|do ?n['’]?t|do not|is ?n['’]?t|is not|are ?n['’]?t|are not|was ?n['’]?t|was not|wo ?n['’]?t|not|never|hardly|barely|stopped) (?:(?:really|even|that|very|ever|been) )*(?:sells?|selling|sold|moves?|moved|moving|popular|liked|a hit|good|great|worth it|do(?:ing)? (?:well|great|good|much)|go(?:ing|es)? (?:over )?(?:well|fast)|work(?:ed|ing)?(?: out)?|taste (?:good|right|great|nice))|sells? (?:slow(?:ly)?|bad(?:ly)?|poorly)|(?:just )?(?:sits?|sat|sitting)(?: there)?|went bad|goes bad|(?:(?:is|was|were|are|tastes?|tasted|tasting|smells?|smelled|came(?: out| in)?|arrived|got|looks?|looked) )?${VERY}${POOR})` +
  `|(?:(?:(?:you|they|u) (?:guys )?)?(?:sent|gave|brought)(?: us| me)? |(?:we|i) (?:got|received) |it was |was |got )?(?:the )?wrong (?:one|item|thing|kind|order)` +
  `|(?:bad|poor|slow) (?:reviews|sales|feedback)|(?:got |had )?(?:too many |some )?complaints` +
  `)${AFTERWARDS})`;
const AFTER_NO = new RegExp(`(\\b(?:no|skip|hold|not|without|minus|(?:do ?n['’]?t|do not) (?:want|need|send)) (?!(?:one|body|more|longer|need|problem|worries|rush|idea|sure)\\b)(?:the |any )?[^,;.!?()\\n]{3,40}?)(?:\\s*\\(\\s*${PLAIN_WHY}\\s*\\)|(?:\\s*[,;.!–—-]+\\s*|\\s+)${PLAIN_WHY})(?=\\s*(?:$|[,;.!?)\\n–—-]|(?:and|but|so|need|send|please|pls|just|only|thanks?|can|could|for|to)\\b))`, "giu");
/** "We have a case of taro so no taro, need matcha". */
const SO_NO = /^(?:(?:hi|hey|hello)[\s,!.]+)?(?:we|i)(?:['’]ve)? (?:(?:just|still|already) )*(?:have|got|has)(?: got)? [^,;.!?\n]{3,50}?[,;]? so (?=(?:no|skip|hold|(?:do ?n['’]?t|do not) (?:send|need|want))\b)/iu;

/** The no is over once they've said why, unless what comes next is joined to it: "no taro, too sweet, or matcha". */
const closedBy = (no: string, after: string) => (/^[\s,;.–—-]*(?:and|or|nor|same|also no|but)\b/i.test(after) ? no : `${no};`);
/** What they'd like, without why. The message keeps every word of it. */
export function withoutWhy(text: string, ours: (words: string) => boolean): string {
  if (text.length > 3000) return text;
  let out = text.replace(SO_NO, "");
  for (let from = 0, turn = 0; turn < 12; turn++) {
    const found = WHY.exec(out.slice(from));
    if (!found) break;
    const at = from + found.index;
    const start = at + found[0].length;
    const rest = out.slice(start);
    let end = /\)|[,;!?\n]|\.(?!\d)|\s[–—-]\s/u.exec(rest)?.index ?? rest.length;
    for (const then of rest.slice(0, end).matchAll(THEN)) {
      if (then.index === 0 || NEGATES.test(rest.slice(0, then.index)) || WHO_WANTS.test(rest.slice(0, then.index))) continue;
      end = then.index;
      break;
    }
    const why = rest.slice(0, end);
    const wished = /^(?:we|i|they|customers?|people|guests|everyone|everybody) (?:(?:really|just|all|only|would) )*(?:want|need|prefer|rather have) (?=\S)/iu.exec(why);
    // "No taro because we want honeydew" asks for honeydew.
    if (wished && !NAY.test(why) && ours(why) && /\b(?:no|skip|not|hold)\s[^,;.!?\n]*$/i.test(out.slice(0, at))) {
      out = `${out.slice(0, at)}; ${out.slice(start + wished[0].length)}`;
      from = at + 1;
      continue;
    }
    // "Because we want honeydew" on its own is the order, and "because of the milk" is about what's in it.
    if (why.trim() === "" || FOOD.test(why) || (WISH.test(why) && !NAY.test(why) && ours(why))) {
      from = start;
      continue;
    }
    // "The same as we had", "as soon as it's in".
    if (/^\W*as\b/i.test(found[0]) && /\b(?:same|soon|well|much|many|long|such|just|far|good)$/i.test(out.slice(0, at))) {
      from = start;
      continue;
    }
    const before = out.slice(0, at).replace(/[\s,;(–—-]+$/u, "");
    const after = rest.slice(end).replace(/^\)/, "");
    // The no is over once they've said why. What comes next is wanted, unless it's joined to it.
    const next = after.replace(/^[\s,;–—-]+(?=[\p{L}\d])/u, "");
    const closed = next !== after || /^[\p{L}\d]/u.test(after);
    out = before === "" ? after.replace(/^[\s,;.!–—-]+/u, "") : closed ? `${before}${/^(?:and|or|nor|same|also no|but)\b/i.test(next) ? ", " : "; "}${next}` : `${before}${after}`;
    from = before.length;
  }
  // "No milk, customers can't stand it" is still about the milk, and an allergy is never cut.
  const said = out.replace(AFTER_NO, (all, no: string, at: number, whole: string) => (FOOD.test(all.slice(no.length)) || NO_FOOD.test(no) ? all : closedBy(no, whole.slice(at + all.length))));
  if (said !== out) out = said.replace(/;\s*(?:[,;–—-]+\s*)+(?=\S)/gu, "; ").replace(/;\s*(?=\)|$)/g, "").replace(/;\s*(?=\S)/gu, "; ");
  return out !== text && ours(out) ? out : text;
}

/** Their own reason in their own words: "no chamomile, it takes forever to finish a box". Never what may change the order. */
const OWN_WHY = new RegExp(`(\\b(?:no|skip|hold|not|without|(?:do ?n['’]?t|do not) (?:want|need|send)) [^,;.!?()\\n]{3,40}?)(?:\\s*[,;.(–—-]+\\s*([^,;.!?()\\n]{6,80})\\)?|\\s+((?:${PEOPLE}|${NOBODY}|it|its|it['’]s|they|theyre|they['’]re|the last|last (?:case|bag|box|one|batch|time)) [^,;.!?()\\n]{3,80}))(?=\\s*(?:$|[,;.!?\\n]))`, "giu");
const TELLS = /\b(?:it|its|it['’]s|they|theyre|they['’]re|that|the|was|were|is|are|did|does|has|had|have|looks?|says?|said|my|our|last|always|never|im|i['’]m|\p{L}+n['’]?t)\b/iu;
const TURNS = /\d|\b(?:actually|cancel|wait|instead|but|only|unless|until|if|or|and|yes|yeah|mind|kidding|joke|jk|forget|scratch|skip|remove|add|send|need|want|give|get|same|else|other|double|both|either|neither|also|too|except|without|hold|stop|allerg\p{L}*|please|pls|order)\b/iu;
export const withoutOwnWhy = (text: string, ours: (words: string) => boolean) =>
  text.replace(OWN_WHY, (all, no: string, why: string | undefined, more: string | undefined, at: number, whole: string) => {
    const said = why ?? more ?? "";
    return said.trim().split(/\s+/).length < 3 || !TELLS.test(said) || TURNS.test(said) || FOOD.test(said) || NO_FOOD.test(no) || ours(said) || !(ours(no) || /\d count$/.test(no)) ? all : closedBy(no, whole.slice(at + all.length));
  }).replace(/;\s*[,;.!]*\s*(?=\S)/gu, "; ").replace(/;\s*$/, "");

/* ---------- "sans", "na", "anything besides" ---------- */

/** "Sans" is without. It isn't Harney & Sons. */
export const withoutSans = (text: string) => text.replace(/(^|[^\p{L}])sans(?![\p{L}'’])/giu, "$1without");
/** "Na" and "po" say nothing about an item. A PO is a purchase order. */
export const withoutNa = (text: string) =>
  text
    .replace(/\bwala na (?:kaming|akong|kami(?:ng)?) (?=\p{L}{3})/giu, "we ran out of ")
    .replace(/\bwala nang (?=\p{L}{3})/giu, "no ");
const SMALL = /([\p{L}\p{N}]|^)[\s,]*\b(?:na|naman|nga|po|opo|ho)\b(?![\p{L}'’./-]| ?(?:#|\d|number|no\b|box\b))(?=\s*(?:$|[\p{L}\d,;:.!?)\n]))/giu;
export function withoutSmall(text: string): string {
  let out = text;
  for (let turn = 0; turn < 3; turn++) out = out.replace(SMALL, (all, before: string, at: number, whole: string) => (/\b(?:a|the|our|my|by|with|on|under|new|this|wag|wala|hindi)$/i.test(whole.slice(0, at + 1)) ? all : before));
  return /[\p{L}\d]/u.test(out) ? out.replace(/^\s*[,;]\s*/, "") : text;
}

const FORM = "(?:sauces?|syrups?|powders?|frappes?|smoothies?|purees?|concentrates?|teas?|coffees?|beans?|protein)";
/** "Caramel, not the sauce the syrup" is caramel syrup. "Lavazza, anything besides Super Crema" is Lavazza without it. */
export const oneNotTheOther = (text: string, ours: (words: string) => boolean) =>
  text
    .replace(new RegExp(`([^,;.!?\\n]{3,60}?)[\\s,(–—-]+not (?:the |in )?(${FORM})(?: ones?)?,? (?:but |just |its |it['’]s |i mean |need )*the (${FORM})(?![\\p{L}])(?: ones?)?\\)?`, "giu"), (all, item: string, not: string, want: string) => (ours(item) ? `${item.replace(/^(?:(?:we|i)(?:['’]?re| are)? )?(?:(?:just|all|almost) )*(?:ran |run |running )?(?:out of|low on) /iu, "")} ${want}, no ${not}` : all))
    .replace(/^([^;.!?\n]{3,60}?)[\s,:–—-]+(?:(?:i['’]?ll take|give me|send(?: me| us)?|show me|need|want|we want|really|literally) )*(?:any|every)(?:thing|one| ?of (?:them|those)| kind)?(?: else| of (?:them|those))? (?:besides|but|except(?: for)?|other than|apart from|aside from|excluding|minus) (?:the )?(?=\p{L}{3})/iu, (all, item: string) => (ours(item) ? `${item}, no ` : all));
