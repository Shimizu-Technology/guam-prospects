/**
 * Rewrites a few ways of writing an order into the one way `find.ts` reads. Only the copy it searches with: the question is always what they typed.
 */

/** Said beside a "no", these never change what it refuses. */
export const MANNERS = "please|pls|plz|many thanks|thanks|thank you|thank u|thx|thnx|thanx|tnx|tks|tysm|tyvm|ty|so much|very much|in advance|much appreciated|appreciate it|appreciated|cheers|si yu['’]?us ma['’]?ase['’]?|si yu['’]?os ma['’]?[aå]se['’]?|salamat|for now|this time|this round|today|on this order";

const PACKS = "(?:packs?|pks?|pkgs?|packages?|cases?|cs|box(?:es)?|bx|bags?|trays?|cartons?|ctns?|sleeves?)";
const EACH = "(?:cts?|counts?|ea|each|pcs?|pieces?)";
const NOT_A_WEIGHT = "(?![\\d.]| ?-?(?:oz|ounces?|lbs?|pounds?|g|grams?|in(?:ch(?:es)?)?|mm|cm)\\b| ?[\"”″x×])";
/** Every way of saying a count: "packs of 18", "18 in a pack", "18 to a case", "18 per case", "18-packs", "18 pcs", "18s". */
const COUNT = [
  new RegExp(`(?<!\\d\\s?)\\b${PACKS} (?:of|with|w\\/) (\\d+)['’]?s?\\b${NOT_A_WEIGHT}(?: ?${EACH}\\b)?`, "gi"),
  new RegExp(`(?<![\\d.\\/])\\b(\\d+) ?(?:${EACH} ?)?(?:in|to|per|a|\\/) ?(?:(?:an?|each|the|every|one) )?${PACKS}\\b`, "gi"),
  new RegExp(`(?<![\\d.\\/])\\b(\\d+)[ -]?(?:${EACH}[ -]?)?(?:packs?|pks?|packages?)\\b(?! ?\\/| per\\b)`, "gi"),
  new RegExp(`(?<![\\d.\\/])\\b(\\d+)[ -]?${EACH}\\b`, "gi"),
  /(?<![\d./])\b(\d+)['’]?s\b/gi,
];
/** "6 count" is what's in one pack. "6 per case" can be boxes or trays too, so it keeps the shorter word. */
const counted = (text: string) => COUNT.reduce((t, re) => t.replace(re, (all, n: string) => `${n} ${/\b(?:cases?|cs|cartons?|ctns?)\b/i.test(all) ? "percase" : "count"}`), text).replace(/\bpercase\b/g, "ct");

const NO = "(?:no more|no|not|leav(?:e|ing) (?:out|off)|exclud(?:e|es|ing)|excl\\.?|skip(?:ping)?|without|w\\/o|minus|except(?: for)?|excepting|omit(?:ting)?|avoid(?:ing)?|hold|holding|drop|lose|nix|zilch|cut out|cut|cancel|remove|zero|none|nothing|never|(?:do not|don['’]?t) (?:want|need|send|give|include|bring|ship|like)(?: (?:me|us))?|other than|besides)";
const LINK = "(?:the|any|a|an|ones?|of|that|which|are|is|come|comes|coming|packed|sold|packaged|bagged|boxed|stuff|anything|in|by|with|for|as|to|me|us)";
/** After a "no", up to the end of that thought. */
const REFUSED = new RegExp(`\\b${NO}\\b(?!\\s*\\.)[^,;\\n]*`, "gi");
const END = "(?=\\s*(?:$|[,;.!\\n)]|(?:please|pls|plz|thanks?|thx|tnx|ty)\\b))";

/** "Leave out packs of 18", "hold the 18-packs", "skip 18 to a case" and "18 ct out" are all "no 18 ct". */
export function refusedCounts(text: string): string {
  let out = text.replace(new RegExp(`\\b(?:leave|leaving|keep|keeping|take) (?:the |any |all )?([^,;\\n]*?\\d[^,;\\n]*?) (?:out|off)\\b`, "gi"), (all, said: string) => {
    const read = counted(said).trim();
    return /^\d+ (?:ct|count)$/.test(read) ? `no ${read}` : all;
  });
  out = out.replace(REFUSED, (all) => {
    if (/\b(?:until|till|til)\b/i.test(all)) return all;
    let read = counted(all);
    if (!/\d+ (?:ct|count)\b/.test(read)) return all;
    // "Packs of 18 or 72": the second number is a count too.
    for (let last = ""; last !== read; ) [last, read] = [read, read.replace(/(\d+ (?:ct|count)(?: ?(?:,|\/|&|or|and|nor) ?(?:or |no |not )?)+)(\d+)(?=\s*(?:$|or\b|and\b|nor\b|[/&]))/gi, "$1$2 count")];
    return read.replace(new RegExp(`^${NO}(?: ${LINK})*\\s+(?=\\d+ (?:ct|count)\\b)`, "i"), "no ");
  });
  // "18 packs: no", "packs of 18 excluded".
  return out
    .split(/(?<=[,;\n])/)
    .map((piece) => {
      const read = counted(piece);
      const after = read.replace(new RegExp(`(\\d+ (?:ct|count))\\s*(?:[:=–—-]\\s*)?(?:no thanks?|no|nope|out|excluded|omitted|not needed)${END}`, "gi"), "no $1");
      return after === read ? piece : after;
    })
    .join("")
    // Wanted, "18 to a pack" is a size too, and not 18 inches.
    .replace(COUNT[1] as RegExp, (all, n: string) => (/^\d+ ?(?:in|to)\b/i.test(all) ? `${n} ct` : all));
}

const ZERO = "(?:x ?0|0|0 ?x|0 ?(?:cs|cases?|cts?|box(?:es)?|bags?|trays?|pks?|packs?|ea|pcs?|dz|doz(?:en)?)|qty:? ?0|nil|none|zero|zip|zilch|nada)";
/** In a list with amounts, "blueberry bagels -" and "blueberry bagels 0 cs" order none of them. */
export function noneOrdered(text: string): string {
  const out = text.replace(new RegExp(`([a-z]{3,})\\s*(?:[:=–—-]+\\s*)?(?<![\\d.])\\b${ZERO}(?=\\s*(?:$|[,;\\n]))`, "gi"), "$1: no");
  const pieces = out.split(/([,;\n]+)/);
  const things = pieces.filter((_, i) => i % 2 === 0);
  const amount = (p: string) => /\d/.test(p);
  if (things.length < 2 || !things.some(amount)) return out;
  // A dash before every line is a bullet.
  const bullets = things.filter((p) => /^\s*[-–—•]\s*\d/.test(p)).length > 0 || things.filter((p) => /^\s*[-–—]\s+[a-z]/i.test(p)).length > 1;
  return pieces
    .map((p, i) => {
      if (i % 2 === 1 || amount(p)) return p;
      if (/[a-z]\s*[-–—_]+\s*$/i.test(p)) return p.replace(/\s*[-–—_]+\s*$/, ": no");
      return !bullets && /^\s*[-–—]+\s+[a-z]/i.test(p) && things.some((x) => /^\s*\d/.test(x)) ? p.replace(/^(\s*)[-–—]+\s+/, "$1no ") : p;
    })
    .join("");
}

const YES_NO = "(?:yes|yep|yeah|yup|ok|okay|no|nope|nah)";
const SAID = `(?:(?!${YES_NO}\\b)[a-z][a-z'’-]*[ \\t]+){1,4}?${YES_NO}\\b(?![ \\t]+(?:need|more|rush|problem|worries)\\b)[ \\t,;./\\n]*`;
const RUN = new RegExp(`(^|[.:;,\\n/–—-]\\s*)((?:${SAID}){2,})(?=\\s*(?:$|\\n|(?:${MANNERS}|thank|hi|hello|hey)\\b))`, "gi");
/** "Scones. Chocolate no blueberry yes" is "scones: chocolate no, blueberry yes". */
export const yesAndNo = (text: string) =>
  text.replace(RUN, (_, before: string, run: string) => {
    const all = [...run.matchAll(new RegExp(`((?:(?!${YES_NO}\\b)[a-z][a-z'’-]*[ \\t]+){1,4}?)(${YES_NO})\\b`, "gi"))].map((m) => `${(m[1] ?? "").trim()} ${/^n/i.test(m[2] ?? "") ? "no" : "yes"}`);
    // What they want goes first, so either order reads the same.
    const each = [...all.filter((x) => x.endsWith(" yes")), ...all.filter((x) => x.endsWith(" no"))];
    return `${before.replace(/^[./–—-]\s*$/, ": ").replace(/^\n\s*$/, ": ")}${each.join(", ")}${/\s$/.test(run) ? ", " : ""}`;
  });

const NAMED = "([a-z][^,;.\\n!?\\d]{2,60}?)";
const OURS = "(?:in|at|on|behind) (?:the|our|my) (?:(?:walk[- ]?in|back|front) )?(?:cooler|fridge|bar|walk[- ]?in|freezer|stockroom|storeroom|back|pantry|kitchen|store|shop|shelf|shelves|counter|case|chiller|reefer|house|restaurant|rack)";
const ASKS = "(?:(?:so|and|we|i|please|pls|can|could|u|you)\\s+)*(?:need|send|get|want|order|bring) (?:me |us )?";
const UNITS = "(?:cases?|cs|box(?:es)?|bags?|trays?|packs?|pks?|dozen|dz|lbs?|pcs|more|another)";
/** "No bagels left, send 4" is an order for bagels, and "no bagels left, send 4 cs scones" is one for scones. */
const LEFT = new RegExp(`\\bno (?:more )?${NAMED} (?:left(?: ${OURS})?|${OURS})\\s*[,.;!]\\s*(${ASKS})((?:another |about |like )?(?:\\d+|a few|some|more|another)(?: ${UNITS})*)(?=\\s*(?:$|[,.;!\\n]|(?:please|pls|plz|thanks?|thx|asap|for|by|before|today|tomorrow|tonight|this|on)\\b))`, "gi");
const LEFT_OTHER = new RegExp(`\\bno (?:more )?${NAMED} (?:left(?: ${OURS})?|${OURS})\\s*[,.;!]\\s*(?=${ASKS}|(?:what|which|do (?:you|u|yall)|got any|have any|any)\\b)`, "gi");
/** "We're swimming in hot dog buns", "no thanks on the scones": a roundabout "no", with the thing it's about right after it. */
const WE = "(?:(?:we|i|they)(?:['’]?(?:re|m|ve)| are| am| have| still)? )?(?:(?:still|already|all|kind of|just|really|not) )*?";
const ENOUGH = "(?:hold(?:ing)? back on|no thank(?:s| you) (?:on|to)|(?:got|get|been|were) burned (?:on|by|with)|up to (?:our|my) (?:ears|eyeballs|necks?) in|not (?:really |exactly )?(?:a )?(?:big |huge )?fans? of)";
const NOT_FOOD = "(?!(?:orders?|customers?|guests?|work|people|tourists|kids|catering|parties|events?)\\b)";
/** Croissants can be loaded with almonds too, so these need somebody who is. */
const WE_HAVE = "(?:(?:we|i|they)(?:['’]?(?:re|m)| are| am)? (?:(?:still|already|all|just|really) )*(?:(?:drowning|swimming) in|loaded (?:up )?(?:with|on))|(?<=^\\s*|[.;!\\n]\\s*)(?:drowning|swimming) in|(?:already|all) loaded (?:up )?(?:with|on))";
const ROUNDABOUT = new RegExp(`(?:${WE_HAVE}|${WE}${ENOUGH}) (?:the |any |our |your )?${NOT_FOOD}${NAMED}(?: (?:here|last time|already|right now|this week|at the moment|as it is))*(?:\\s*[,.;!\\n]\\s*|\\s+(?:so|but)\\s+(?:just |only )?(?:the |some )?|\\s*$)`, "gi");
/** "4 cs hamburger buns; hot dog buns we're swimming in." */
const ROUNDABOUT_AFTER = new RegExp(`(^|[,;.\\n]\\s*)(?:the )?${NAMED},? (?:we|i)(?:['’]?(?:re|m)| are| am) (?:still |already |all )*(?:(?:drowning|swimming) in|loaded (?:up )?(?:with|on)|not (?:a )?(?:big |huge )?fans? of)(?=\\s*(?:$|[,;.!\\n]))`, "gi");
/** "Can you drop 5 cases of bagels tomorrow" is a delivery. */
const DROP = /\b(can|could|will|would) (?:u|you|ya|yall) (?:please |pls )?drop (?=\d+ [^,;.\n]*\b(?:today|tomorrow|tmrw|tonight|asap|(?:mon|tues?|wed(?:nes)?|weds|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:days?)?|by \w+|at \w+|this (?:week|morning|afternoon)|next week)\b)(?!.*\b(?:from|off|out|instead|add|down|change|replace|swap|keep|and|only|order|invoice)\b)/gi;
export const roundabout = (text: string) =>
  text
    .replace(LEFT, "$2$3 $1")
    .replace(LEFT_OTHER, "no $1 ; ")
    .replace(DROP, "please send ")
    .replace(ROUNDABOUT, (all, name: string) => `no ${name}${/[,.;!\n]\s*$|\b(?:so|but)\b/i.test(all) ? " ; need " : ""}`)
    .replace(ROUNDABOUT_AFTER, "$1no $2");

/** "Bagels and scones, just the second one": which one that is depends on how they counted, so it's Sales they ask. */
export const BY_PLACE = /\b(?:just|only) (?:the )?(?:first|second|third|1st|2nd|3rd|last|latter|former|other)(?: (?:one|item|two))?(?=\s*(?:$|[.!]|please|pls|thanks?))|\bthe (?:first|second|third|1st|2nd|3rd|last|latter|former)(?: (?:one|item))? only\b/i;

/** "Mosa's - 4 cs muffins", "P.O. 4471 - 12 bx": who's asking, or their number, before the first amount. */
export const WHO_ASKS = /^\s*(?:(\p{Lu}[\p{L}'’&.]*(?: [\p{L}'’&.]+){0,5})|p\.?\s?o\.?(?: ?(?:#|no\.?|number))? ?\d{3,})(?:\s+[-–—]\s+|\s*:\s+)(?=\d|(?:(?:we|i|please|pls) )?(?:need|want|order|send)\b)/iu;

/** "Damaged: 2 cs bagels", "Overstock: …": a list of what went wrong or what they have, and not a customer. The kit keeps its own copy of these. */
export const NOT_WHO = /\b(?:un(?:wanted|used|sold|needed|opened)|over(?:stock(?:ed)?|sent|shipped|supply|age)|excess|surplus|leftovers?|return(?:s|ed|ing)?|refunds?|credits?|complaints?|damaged?|damages|broken|spoil(?:ed|age)|expired|recall(?:ed|s)?|missing|short(?:ed|age)?|wrong|mistakes?|waste|donat\w*|discontinu\w*|sold|out|disposal|dispose|paused?|postponed?|later|received|have|on hand|in stock)\b/i;

/** ", deliver to 123 Marine Corps Dr" and "from Proa" at the very end: where it goes and who's asking. `isName` says the words can't be food. */
const STREET = "(?:st|street|ave?|avenue|rd|road|dr|drive|blvd|boulevard|hwy|highway|ln|lane|ct|court|route|rte|way|loop|pl|place)";
const WHERE_TO = new RegExp(`[\\s,;.\\n]+(?:(?:please|pls) )?(?:(?:deliver(?:y|ed)?|ship(?:ped)?|send|bring|drop(?:ped)? off)(?: (?:it|them|this|everything|is))?(?: to| at)?|to|at)[: ]+(\\d{1,5}[a-z]? (?:(?:[a-z.'’-]+ ){0,4}?${STREET}\\b\\.?(?: \\d{1,3}\\b)?|chalan(?: [a-z.'’-]+){1,3})(?:[ ,]+(?:unit|suite|ste|bldg|room|rm|apt) ?\\w{1,4}\\b)?(?:[ ,]+[a-z.'’-]+){0,3})(?=[\\s.!]*$)`, "i");
const FROM_WHOM = /[\s,]+from (?:the )?([\p{L}'’&. -]{2,40}?)[\s.!]*$/iu;
/** Said of where something was made, "from" isn't who's asking. */
const COUNTRY = /\b(?:france|french|italy|japan|korea|china|taiwan|thailand|vietnam|philippines|manila|indonesia|malaysia|singapore|india|australia|new zealand|usa?|u\.s\.?a?|america|mexico|canada|spain|germany|sweden|denmark|england|uk|ireland|holland|netherlands|belgium|switzerland|austria|greece|turkey|brazil|california|hawaii|texas|new york|chicago|seattle|san francisco|los angeles|saipan|rota|tinian|guam|majuro|palau|chuuk|pohnpei|yap|kosrae|scratch|frozen|here|there|you|stock)\b/i;
/** "2 cs bagels -Judy", "-- Rosa": a first name the shared list doesn't have. After one dash it has to be a first name, since "-Nutella" is a no. */
const FIRST = "(?:Abigail|Adam|Alejandro|Alice|Alicia|Allison|Alvin|Amber|Angel|Angelo|Antonio|Ariel|Audrey|Ava|Bea|Bella|Bonnie|Brad|Brenda|Brittany|Bruce|Caleb|Cameron|Carlo|Caroline|Cassie|Cecilia|Charlene|Charles|Chelsea|Chloe|Cora|Crystal|Curtis|Dana|Danielle|Darlene|Darren|Deb|Debbie|Deborah|Derrick|Desiree|Dominic|Edgar|Edwin|Eli|Ella|Ellen|Enrique|Erin|Ernesto|Esther|Eugene|Faith|Fernando|Frances|Gabriel|Gavin|Geoff|Gerry|Gilbert|Glen|Gordon|Herman|Holly|Isaac|Isabella|Jackie|Jaime|Jamie|Janice|Jasmine|Jean|Jeanette|Jerome|Jill|Joan|Joanna|Joanne|Jocelyn|Jodi|Joel|Jorge|Juanita|Judy|Kaitlyn|Kara|Kayla|Kelly|Kelvin|Kristen|Lance|Lea|Leah|Lee|Lily|Lito|Logan|Lola|Lorna|Lyn|Marc|Margaret|Marie|Marilyn|Mario|Marissa|Martha|Martin|Mateo|Maya|Mina|Miranda|Mitch|Molly|Nadia|Naomi|Nathan|Nelson|Noah|Noelle|Oliver|Olivia|Oscar|Pablo|Penny|Rafael|Ray|Rex|Richard|Robin|Rocky|Romeo|Rosa|Rosario|Rose|Rosie|Ruby|Sabrina|Seth|Shannon|Sheryl|Sofia|Stella|Stacy|Sylvia|Tammy|Tanya|Tara|Taylor|Trevor|Val|Valerie|Virginia|Warren|Wendy|Xavier|Zoe)";
const SIGNED = new RegExp(`\\s*(?:(?:\\s?[-–] ?(?=${FIRST}\\b)|[-–]{2,}\\s*|—\\s*)(\\p{Lu}[\\p{L}'’]+(?: \\p{Lu}[\\p{L}'’]*\\.?)?))[\\s.!]*$`, "u");
/** "It's Dan from Cove Bakery, need 3 cs scones." */
const ITS_ME = /^\s*(?:(?:hi|hello|hey|good (?:morning|afternoon|evening)|morning|hafa adai)[\s,!.]+)?(?:(?:it['’]?s|this is|i['’]?m|my name is)\s+([\p{L}'’]+(?: here)?(?:,? (?:from|at|with|of|@) (?:the )?[\p{L}'’& ]{2,40}?)?)|(\p{Lu}[\p{L}'’]+(?: here)?,? (?:from|at|with|@) (?:the )?\p{Lu}[\p{L}'’& ]{2,40}?))\s*(?:[,.:;!\n]|\s[-–—]\s)\s*(?=\S)/iu;
/** "to the Dededo store": where it goes. */
const TO_PLACE = /[\s,]+(?:to|for) (?:the|our|my) ([a-z'’ ]{0,30}?(?:store|shop|restaurant|cafe|café|hotel|kitchen|bakery|location|branch|office|warehouse|dock))[\s.!]*$/i;
export const whoAndWhere = (typed: string, isName: (name: string) => boolean) => {
  const counted = /\d/.test(typed);
  const signed = counted || /\b(?:no|not|w\/o|without|except|skip|minus|need|please|pls)\b/i.test(typed) ? SIGNED.exec(typed) : null;
  const ended = signed && isName(signed[1] ?? "") ? typed.slice(0, signed.index) : typed;
  const me = counted ? ITS_ME.exec(ended) : null;
  const begun = me && isName((me[1] ?? me[2] ?? "").replace(/\b(?:here|from|at|with|of|the)\b/gi, " ")) ? ended.slice(me[0].length) : ended;
  const to = counted ? TO_PLACE.exec(begun) : null;
  const text = to && /\d/.test(begun.slice(0, to.index)) && isName((to[1] ?? "").replace(/\b(?:store|shop|restaurant|cafe|café|hotel|kitchen|bakery|location|branch|office|warehouse|dock)$/i, " ")) ? begun.slice(0, to.index) : begun;
  const there = WHERE_TO.exec(text);
  const rest = there && there.index > 0 && isName((there[1] ?? "").replace(/\d+/g, "")) ? text.slice(0, there.index) : text;
  const who = FROM_WHOM.exec(rest);
  const name = who?.[1] ?? "";
  return who && /\d/.test(rest.slice(0, who.index)) && !COUNTRY.test(name) && name.trim().split(/\s+/).length < 5 && isName(name) ? rest.slice(0, who.index) : rest;
};

const SIZE = "\\d+(?:\\.\\d+)? ?-?(?:oz|ounces?|lbs?|pounds?|ct|count|ea|in|inch(?:es)?|[\"”″])";
const CASES = "(?:cases?|cs|box(?:es)?|bx|trays?|bags?|packs?|dozen|dz)";
/** Everyday turns of an order, said the plain way. */
export const orderly = (text: string) =>
  text
    // "A case each of plain, everything and blueberry bagels", "2 cs of each: plain and blueberry bagels".
    .replace(new RegExp(`\\b(?:quote (?:me |us )?)?(?:an?|one|two|three|\\d+) ${CASES} (?:each(?: of)?|of each|apiece(?: of)?)\\b:? (?=[a-z])`, "gi"), "need ")
    // "No 4 oz croissants, just 3 oz": the croissants are wanted, at 3 oz.
    .replace(new RegExp(`\\b(?:no|not|skip|without)(?: the| any)? (${SIZE}) ([a-z][a-z' -]*?)\\s*[,;]?\\s*(?:but )?(?:just|only|make it)(?: the)? (${SIZE})(?: ones?)?(?=\\s*(?:$|[,;.!\\n]|please|pls|thanks?))`, "gi"), "$3 $2, no $1 $2")
    // "Cancel the bagels keep the scones", "nix the bagels, double the scones".
    .replace(/(^|[.;,\n]\s*)(?:please |pls )?(?:cancel|nix|scratch|drop|skip|ditch) (?:the |my |our )?([a-z][^,;.\n]{2,60}?)(?:\s*[,;.]\s*|\s+)(?:and |but )?(?:keep|double(?: up)?(?: on)?(?= (?:the|my|our)\b)) (?:the |my |our )?(?=[a-z])/gi, "$1no $2 ; need ")
    // "Croissants, not the ones with cheese", "except for those with cheese".
    .replace(/[,;]?\s*\b(?:but )?(?:not|no|except(?: for)?|excluding|minus|other than|skip) (?:any of )?(?:the )?(?:ones?|those|kinds?) (?:with|that (?:have|has|come with|are|is)|containing|in) (?:the |any )?(?=[a-z])/gi, " without ")
    // "Buns; hold hot dog buns."
    .replace(/(^|[;,.\n]\s*|\band )hold (?=[a-z])(?!(?:the|off|on|it|that|this|them|back|for|until|till|my|our|your|your|up)\b)(?![^,;.\n]*\b(?:until|till|til|for)\b)/gi, "$1no ")
    // "All the bagels but the blueberry one."
    .replace(/\b(all|any|every)(?: of)? (?:the|your|our|my) ([a-z]+(?: [a-z]+){0,2}?) but (?:not )?(?:the |any )?(?=[a-z])/gi, "$1 $2 without ")
    // Beside the loaves they're the buns: "5 wonder white, 10 hotdog, 10 hamburger".
    .replace(new RegExp(`(\\b\\d+ ?(?:x|${CASES})? ?)(hot ?dogs?|hamburgers?|burgers?)(?=\\s*(?:$|[,;.\\n]))`, "gi"), (all, n: string, bun: string) => (/\b(?:wonder|white|wheat|loa(?:f|ves)|butterbread|buns?)\b/i.test(text) ? `${n}${bun.replace(/s$/i, "")} buns` : all));

/** Two ways an order changes: "hold the bagels, double the croissants" and "muffins next month, bagels now". `names` says whether words are only things on the list. */
type Names = (words: string) => boolean;
const LEAD = /^(?:[\s,;.!:–—-]+|(?:and|but|so|then|also|please|pls|can|could|you|we|i|me|us|just|only|send|need|want|give|order|get|bring|for|the|my|our|your|all|those|any|some|too (?:many|much)|of|more|do|have|had|got|took|bought|ordered|was|is|it|ok|okay|possible|if|like|to|let|lets|let['’]s|go|ahead|would|could|may|might|(?:we|i)['’]?(?:d|ll))\b)+/i;
const TAIL = /(?:[\s,;.!:–—-]+|\b(?:and|but|so|then|also|please|pls|instead|for now|right now|now|already|this time|this week|today|tomorrow|asap|at the moment|(?:starting|beginning|effective) [a-z]+|(?:for|by|on) (?:this |next )?\w+day|(?:until|till|til) [a-z ]+|(?:to|on|in|for|from) (?:my|our|the|this|next|\w+day['’]?s) (?:(?:next|last|current|\w+day) )?(?:order|list|delivery)))+$/i;
const bare = (words: string) => words.replace(LEAD, "").replace(TAIL, "").trim();
const eachOf = (words: string) => words.split(/\s*[,;]\s*(?:(?:and|or) )?|\s+(?:and|or|&)\s+/i).map(bare).filter(Boolean);
/** Muffin batter isn't a muffin, so "hold the muffins, double the muffin batter" only needs the batter. */
const stillRaw = (no: string, yes: string[]) => yes.some((y) => new RegExp(`\\b${no.replace(/s$/i, "")}s? (?:batter|dough)`, "i").test(y)) && !/\s/.test(no);
/** How many of them they don't want says nothing. "3 oz" does. */
const amountless = (words: string) => bare(words.replace(/^\s*(?:(?:the|my|our|those)\s+)?\d+ ?(?:x|cs|cases?|box(?:es)?|bx|bags?|trays?|packs?|dozen|dz)?\s+(?:of )?(?:the |my |our )?(?=[a-z])(?!(?:oz|ounces?|lbs?|pounds?|g|in|inch(?:es)?|cts?|counts?|ea|pcs?|pks?|pack)\b)/i, ""));
const said = (no: string[], yes: string[], but = "") => [...yes.map((x, i) => `need ${x}${i === yes.length - 1 ? but : ""}`), ...no.flatMap(eachOf).map(amountless).filter((x) => !stillRaw(x, yes) && !yes.flatMap(eachOf).some((y) => amountless(y) === x)).map((x) => `no ${x}`)].join(" ; ");

const OFF = "(?:(?:(?:we|i)(?:['’]?(?:re|m|ve)| are| am)? )?(?:(?:already|still|all|pretty|now|fully|really) )*(?:good|set|fine|covered|stocked(?: up)?|loaded(?: up)?) (?:on|with)|hold(?: off on| back on)?(?! \\d)|get(?:ting)? rid of|swap out|take (?:off|out)|cancel|nix|drop(?! \\d)|lose|scratch|skip|ditch|remove|no)";
const ON = "(?:(?:just|only)(?: (?:send|need|want|do|get|give))?|keep|double(?! choc)(?: up)?(?: on)?|send|add|need|want|bring|give)(?: (?:me|us))?";
const CUE = new RegExp(`(?:^|[\\s,;.!–—-]+)(?:(?:and|but|so|then|also|please|pls|we|i)[\\s,]+)*?(?:(${OFF})|(${ON}))(?=\\s)`, "gi");
function onAndOff(text: string, names: Names): string {
  const cues = [...text.matchAll(CUE)];
  if (!cues.some((c) => c[1] && !/^no$/i.test(c[1])) || !cues.some((c) => c[2])) return text;
  const no: string[] = [];
  const yes: string[] = [];
  const first = bare(text.slice(0, cues[0]?.index));
  if (first) yes.push(first);
  for (const [i, c] of cues.entries()) {
    const words = bare(text.slice(c.index + c[0].length, cues[i + 1]?.index));
    // "Just send scones": the first verb has nothing of its own.
    if (words) (c[1] ? no : yes).push(words);
    else if (c[1]) return text;
  }
  // "Cancel the cheesecakes, keep everything else."
  if (no.length > 0 && yes.length === 1 && /^(?:(?:everything|all) else|rest|others)(?: of (?:it|them|the (?:list|order)))?$/i.test(yes[0] ?? "") && no.flatMap(eachOf).every(names)) return `everything except ${no.flatMap(eachOf).join(" and ")}`;
  return no.length > 0 && yes.length > 0 && [...no, ...yes].flatMap(eachOf).every(names) ? said(no, yes) : text;
}

const DAY = "(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|(?:the )?(?:weekend|holidays|new year)|january|february|march|april|may|june|july|august|september|october|november|december)";
const WAIT = `(?:not|hold(?: off)?|wait|waiting) (?:until|untill|till|til|before) (?:next )?(?:week|month|year|later|${DAY})|(?:can|could|will) wait(?: (?:until|till|til) (?:next )?(?:week|month|year|later|${DAY}))?`;
const PAST = "(?:the )?(?:last|previous) (?:week|month|year|time|order|delivery|\\w+day)|yesterday";
export const LATER = new RegExp(`\\b(?:${WAIT}|${PAST}|(?:for |in |on )?(?:the )?next (?:week|month|year|time|order|delivery)|(?:for )?later(?: on)?|in (?:a|two|three|\\d|a few|a couple(?: of)?) (?:weeks?|months?))\\b`, "i");
const NOW = "(?:for |right )?(?:now|today|tonight)|asap|right away|this (?:week|month|order|morning|afternoon|\\w+day)";
const WHEN = new RegExp(`${LATER.source}|\\b(?:${NOW})\\b`, "gi");
function nowAndLater(text: string, names: Names): string {
  const whens = [...text.matchAll(WHEN)];
  const waits = (w: string) => new RegExp(`^${WAIT}$`, "i").test(w);
  const later = whens.filter((w) => LATER.test(w[0]));
  const past = (w: string) => new RegExp(`^(?:${PAST})$`, "i").test(w);
  // "Last week we didn't get bagels, this week send them."
  const them = new RegExp(`^\\s*(?:${PAST})[\\s,]+(?:we|i) (?:did not|didn['’]?t|never) (?:get|receive|order)(?: any| the| our)? (${THING})[\\s,;.]+(?:so )?(?:(?:this week|today|now)[\\s,]+)?(?:(?:please|pls) )?(?:send|need|want|get)(?: us)?(?: them| it| some)(?: (?:this week|today|now))?[\\s.!]*$`, "i").exec(text);
  if (them && names(bare(them[1] ?? ""))) return `need ${bare(them[1] ?? "")}`;
  // "Bagels last week, the same again today."
  const same = later.some((w) => past(w[0])) ? bare(text.replace(WHEN, " ").replace(/\b(?:the )?same(?: again| thing)?\b|\bagain\b|\brepeat\b/gi, " ").replace(/\s+/g, " ").replace(/^[\s,;.]+|[\s,;.]+$/g, "").replace(/\s+and$/i, "")) : "";
  if (same && !/\d/.test(text) && /\b(?:again|same|repeat|and (?:this|today|now))\b/i.test(text) && names(same)) return `need ${same}`;
  if (later.some((w) => past(w[0])) && /\b(?:again|same|like|also|too(?! many| much)|as well|repeat|plus|more|both)\b/i.test(text)) return text;
  if (later.length === 0 || (later.length === whens.length && !later.some((w) => waits(w[0])))) return text;
  // The words between one time and the next.
  const between = [...whens, undefined].map((w, i) => text.slice(i === 0 ? 0 : (whens[i - 1]?.index ?? 0) + (whens[i - 1]?.[0].length ?? 0), w?.index));
  const no: string[] = [];
  const yes: string[] = [];
  const used = new Set<number>();
  for (const [i, w] of whens.entries()) {
    const at = !used.has(i) && bare(between[i] ?? "") ? i : i + 1;
    const words = bare(between[at] ?? "");
    // "Bagels now, today."
    if (!words && i > 0 && !LATER.test(w[0]) && !LATER.test(whens[i - 1]?.[0] ?? "")) continue;
    if (!words || used.has(at)) return text;
    used.add(at);
    // "Bagels, muffins next month": only the muffins, or both?
    if (LATER.test(w[0]) && /[,;]/.test(words)) return text;
    // "2 cases this week, 3 cases next week" is two orders.
    if (LATER.test(w[0]) && !past(w[0]) && /\d/.test(words) && whens.some((x) => /^this week$/i.test(x[0]))) return text;
    (LATER.test(w[0]) ? no : yes).push(words);
  }
  for (const [i, b] of between.entries()) if (!used.has(i) && bare(b)) yes.push(bare(b));
  return no.length > 0 && yes.length > 0 && [...no, ...yes].flatMap(eachOf).every(names) ? said(no, yes) : text;
}

const TRADE = "(?:swap|switch|trade|exchange|change|replace|substitute|sub)(?:p?ing|ping)?(?: (?:out|over))?";
const INTO = "(?:for|with|to|into|by)";
const OUT_FOR_IN = new RegExp(`^(.*?)\\b${TRADE} ([^,;.!?\\n]+?)(?: out| over)? ${INTO} ([^;.!?\\n]+?)(?: instead)?((?:[;.!?\\n]|,? (?:and |then )?(?:also |please )*(?:add|send|need|keep) ).*)?$`, "is");
/** Only "substitute cookies for brownies" and "swap cookies in for brownies" say the new one first. */
const IN_FOR_OUT = new RegExp(`^(.*?)\\b(?:(?:substitute|sub) (?!out\\b)([^,;.!?\\n]+?)(?: in)? for|${TRADE} in ([^,;.!?\\n]+?) for|${TRADE} ([^,;.!?\\n]+?) in for) ([^;.!?\\n]+?)([;.!?\\n].*)?$`, "is");
/** "Swap out the muffins, cookies instead." */
const COMMA_INSTEAD = new RegExp(`^(.*?)\\b${OFF} ([^,;.!?\\n]+?)\\s*[,;.]\\s*([^,;.!?\\n]+?) instead([;.!?\\n].*)?$`, "is");
const WANTED_FIRST = /^((?:.*[,;.!?\n])?)([^,;.!?\n]+?) (?:instead of|in place of|in lieu of|rather than) ([^,;.!?\n]+?)([;.!?\n].*)?$/is;
const INSTEAD = /^(.*?)\b(?:instead of|in place of|in lieu of|rather than) ([^,;.!?\n]+?)(?:\s*[,;:]\s*|\s+(?=(?:send|give|get|need|want|add|we|i)\b))([^;.!?\n]+?)([;.!?\n].*)?$/is;
/** "Swap the brownies for cookies" orders cookies. `goods` says whether words are only things a kitchen orders, ours or not. */
function swaps(text: string, names: Names, goods: Names): string {
  const other = IN_FOR_OUT.exec(text);
  const first = WANTED_FIRST.exec(text);
  const [, before, out, into, after] = other
    ? [other[0], other[1], other[5], other[2] ?? other[3] ?? other[4], other[6]]
    : (OUT_FOR_IN.exec(text) ?? INSTEAD.exec(text) ?? COMMA_INSTEAD.exec(text) ?? (first ? [first[0], first[1], first[3], first[2], first[4]] : []));
  if (!out || !into) return text;
  // "Don't swap the brownies for cookies" keeps the brownies.
  const refuses = /\b(?:(?<!\bwhy )(?:no|not|don['’]?t|do not)|never|wont|won['’]t|cant|can['’]t|cannot|without|stop|quit)\b[^,;.!?\n]*$/i.exec(before ?? "");
  if (refuses) {
    const plainly = /^(?:no|not|never|don['’]?t|do not)(?: (?:ever|please))?\s*$/i.test(refuses[0]) && !bare((before ?? "").slice(0, refuses.index)) && !after;
    // Said any other way, it isn't clear which of the two they want.
    return plainly && eachOf(out).every(names) && eachOf(into).every(goods) ? said([into], [bare(out)]) : `no ${bare(out)} ; no ${bare(into)}`;
  }
  const no = amountless(out);
  // "…for cookies, no peanut butter" has a "no" of its own.
  const [, take = into, but = ""] = /^(.*?)(,?\s*\b(?:no|not|without|w\/o|except|minus)\b.*)$/is.exec(into) ?? [];
  let yes = bare(take);
  if (!no || !yes) return text;
  // "Swap the plain bagels for blueberry", "the 2 oz muffins for 4 oz".
  const last = (words: string) => (/[a-z'’-]+$/i.exec(words)?.[0] ?? "");
  if (!names(yes) && !/s$/i.test(yes) && names(no) && names(`${yes} ${last(no)}`)) yes = `${yes} ${last(no)}`;
  const gone = !goods(no) && names(yes) && names(`${no} ${last(yes)}`) ? `${no} ${last(yes)}` : no;
  const rest = [before ?? "", after ?? ""].map((words) => bare(words.replace(/^[\s,;.!?]*(?:and |then |also |please )*(?:add|send|need|keep)\b/i, ""))).filter((words) => /[a-z]/i.test(words));
  // Half of them stay on the order.
  const some = /^\s*(?:the )?(?:half|some|part|a few|\d+ of)\b/i.test(out);
  const left = some ? bare(gone.replace(/^(?:half|part|a few|\d+ of)\b(?: of\b)?/i, "")) : gone;
  if (![...eachOf(left), ...eachOf(yes)].every(goods) || !(names(left) || eachOf(yes).every(names)) || !rest.flatMap(eachOf).every(goods)) return text;
  return some ? said([], [...rest, left, yes], but) : said([left], [...rest, yes], but);
}

/** "Blueberry" beside "plain bagels" is the blueberry bagels. Gives nothing when either isn't something a kitchen orders. */
function pair(out: string, into: string, names: Names, goods: Names): [no: string, yes: string] | undefined {
  const last = (words: string) => (/[a-z'’-]+$/i.exec(words)?.[0] ?? "");
  let [no, yes] = [amountless(out), bare(into)];
  if (!no || !yes) return undefined;
  const kind = (words: string, other: string) => (!names(words) || !/s$/i.test(words)) && names(other) && !names(last(words)) && names(last(other)) && names(`${words} ${last(other)}`) ? `${words} ${last(other)}` : words;
  [no, yes] = [kind(no, yes), kind(yes, no)];
  return [...eachOf(no), ...eachOf(yes)].every(goods) ? [no, yes] : undefined;
}
const THING = "[^,;.!?\\n]+?";
const WHO = "(?:(?:we|i|you|u|they|yall|y['’]all)(?:['’](?:ve|d|re|m)|(?: (?:have|had|are|were))?)? )?";
const SENT = `${WHO}(?:just )?(?:got|received|sent(?: (?:me|us))?|gave (?:me|us)|delivered|shipped(?: (?:me|us))?|brought(?: (?:me|us))?)`;
const MEANT = `(?:(?:but|and) )?${WHO}(?:actually |really )?(?:wanted|ordered|needed|asked for|meant)`;
const SPLIT = "\\s*(?:[,;.–—-]\\s*|\\s(?=but\\b))";
/** What each way of saying it leaves off, and what it orders. */
const ONE_FOR_ANOTHER: [RegExp, no: number, yes: number][] = [
  // "Got bagels, wanted scones", "we ordered scones, you sent bagels".
  [new RegExp(`^\\s*${SENT} (${THING})${SPLIT}${MEANT} (${THING})(?: instead)?[\\s.!]*$`, "i"), 1, 2],
  [new RegExp(`^\\s*${WHO}(?:wanted|ordered|needed|asked for) (${THING})${SPLIT}(?:but )?${SENT} (${THING})(?: instead)?[\\s.!]*$`, "i"), 2, 1],
  // "Switch from bagels to scones".
  [new RegExp(`^(?:[\\s,]|\\b(?:hi|hello|hey|we|i|you|can|could|would|please|pls|like|want|wanna|need|to|are|is|re|m|d|ll|looking|going|let|lets|s|us|now|time|thinking|of|about)\\b|['’])*(?:switch|chang|mov|swapp?|go)(?:e|ing|ed)?(?: (?:over|out|things))? from (${THING}) (?:over )?(?:to|into|for) (${THING})[\\s.!?]*$`, "i"), 1, 2],
];
/** "Do not include bagels with my scones". */
const NOT_WITH = new RegExp(`^\\s*(?:please |pls )?(?:do not|don['’]?t) (?:include|send|put|add|pack|give(?: me| us)?) (?:any |the )?(${THING}) with (?:my|our|the) (${THING})[\\s.!]*$`, "i");
/** "Besides bagels we also need scones": both. */
const AS_WELL = new RegExp(`^\\s*(?:besides|in addition to|on top of|along with|as well as|apart from|aside from|other than)(?: the| our| my)? (${THING}),? (?:we|i|they)(?:['’](?:ll|d)| will| would)? (?:(?:also|still|too) )?(?:need|want|like|take|order)(?: some)? (${THING})(?:,? (?:too|as well|also))?[\\s.!]*$`, "i");
/** "Besides bagels, what do you have?" */
const WHAT_ELSE = new RegExp(`^\\s*(?:besides|other than|apart from|aside from|except(?: for)?)(?: the)? (${THING}),? (?:what|which|anything|got anything)(?: (?:else|other|others|things?|items?|stuff|do|does|can|are|is|you|u|yall|have|got|carry|sell|stock|offer|available|i|we|get|order|there|in))*[\\s.?!]*$`, "i");
/** "Scones if no bagels", "if you're out of bagels send scones": a first choice and a second, and both are worth seeing. */
const NONE_LEFT = "(?:(?:you(?:['’]?re| are)?|there(?:['’]?s| is| are)?|u|yall) )?(?:(?:have |got )?no(?: more)?|(?:(?:do not|don['’]?t) have|(?:are |is |run )?out of)(?: any| the)?|can['’]?t get)";
const IF_NONE = [new RegExp(`^\\s*(${THING}),? if (?:(?:you|u|yall|we) )?(?:(?:have|got|get|can)|available|possible|in stock)(?: (?:it|them|some|any|those))?[,;.]? (?:and )?(?:if not|otherwise|or else)(?: then)?,? (?:just |send |get )?(${THING})[\\s.!]*$`, "i"), new RegExp(`^\\s*(${THING}),? if ${NONE_LEFT} (${THING})(?: left)?[\\s.!]*$`, "i"), new RegExp(`^\\s*if ${NONE_LEFT} (${THING})(?: left)?,? (?:then |just )*(?:(?:please |pls )?(?:send|get|give|do|need|bring|we['’]?ll take|i['’]?ll take)(?: me| us)? )(${THING})(?: instead)?[\\s.!]*$`, "i")];
/** "Tired of muffins, need something new": everything but the muffins. */
const TIRED = new RegExp(`^\\s*(?:(?:we|i)(?:['’]?(?:re|m)| are| am)? )?(?:(?:so|getting|all) )?(?:(?:tired|sick|bored) (?:of|with)|over|done with|no(?: more)?)(?: the| these| those| our)? (${THING})(?:[\\s,;.!–—-]+|\\s)(?:(?:and|so|but) )?(?:${WHO}(?:need|want|looking for|like|try|do|get|send|give|have)(?: me| us)? |(?:do )?you (?:got|have) |(?:got|have) )?(?:something|anything|what)(?: else)?(?: (?:new|different|else|other))+(?: (?:do )?you (?:got|have))?[\\s.!?]*$`, "i");
/** "Yes to croissants, no to danish". */
const TO = /(?:^|[\s,;.!–—-]+)(?:(?:and|but) )?(yes|yeah|yep|ok|okay|no|nope|nah) (?:to|on|for)(?: the| your| any| all)? /gi;
const ONE_KIND = "(?:bagel|muffin|croissant|scone|cookie|cheesecake|do(?:ugh)?nut|(?:muffin )?batter)s?|danish(?:es)?";
const LISTED = "(?:plain|everything|blueberry|(?:double )?chocolate(?: chip| bar| fudge)?|choc(?: chip)?|banana(?: nut)?|cappuccino|butter|almond|peanut butter|oatmeal(?: raisin)?|oat raisin|cinnamon(?: raisin)?|powdered(?: sugar)?|frosted|crunch|apple|bear claw|new york|oreo)";
const HOW_MANY = "(?:\\d{1,3} ?(?:cs|cases?|bx|boxe?s?|dz|dozen|ea|x)? (?:of )?)";
/** "Scones: 2 blueberry, 1 chocolate", "muffins, chocolate and blueberry": the kind once, then its flavors. */
const HEADED = new RegExp(`^\\s*(?:(?:need|send|want|we need|i need|please send|get|can i get|do you have) )?(${ONE_KIND})(?: (?:pls|plz|please))?[\\s:,–—-]+(${HOW_MANY}?${LISTED}(?: x ?\\d+)?(?:(?:\\s*[,&+/]\\s*|\\s+)(?:(?:and|or) )?${HOW_MANY}?${LISTED}(?: x ?\\d+)?)+)(?: (?:pls|plz|please|thanks|thx))?[\\s.!?]*$`, "i");
/** "Cookies: chocolate chip yes, peanut butter no". */
const TICKS = "(?:yes|yep|yeah|ok|okay|no|nope)";
const TICKED = new RegExp(`^\\s*(?:(${ONE_KIND})\\s*[:,./\\n–—-]\\s*)?(${THING}(?:\\s*[:=–—-]\\s*|\\s)${TICKS}(?:(?:\\s*[,;./&\\n]\\s*|\\s+)(?:(?:and|but) )?${THING}(?:\\s*[:=–—-]\\s*|\\s)${TICKS})+)[\\s.!]*$`, "i");
const TICK = new RegExp(`(${THING})(?:\\s*[:=–—-]\\s*|\\s)(${TICKS})(?![a-z])(?:\\s*[,;./&\\n]\\s*|\\s+|$)(?:(?:and|but) )?`, "gi");
/** Whole sentences that order one thing and leave off another, said the plain way. Nothing when it's none of them. */
function turns(text: string, names: Names, goods: Names): string | undefined {
  for (const [re, no, yes] of [...ONE_FOR_ANOTHER, [NOT_WITH, 1, 2] as const]) {
    const m = re.exec(text);
    const both = m && pair(m[no] ?? "", m[yes] ?? "", names, goods);
    if (both) return said([both[0]], [both[1]]);
  }
  const headed = HEADED.exec(text);
  if (headed) return said([], [...(headed[2] ?? "").matchAll(new RegExp(LISTED, "gi"))].map((m) => `${m[0]} ${headed[1]}`));
  const [, heading = "", ticks = ""] = TICKED.exec(text) ?? [];
  const each_ = [...ticks.matchAll(TICK)].map((m) => ({ words: bare(m[1] ?? ""), yes: /^[yo]/i.test(m[2] ?? "") }));
  const [in_, out_] = [true, false].map((yes) => each_.filter((x) => x.yes === yes).map((x) => x.words)) as [string[], string[]];
  if (in_.length > 0 && out_.length > 0 && [...in_, ...out_].flatMap(eachOf).every((w) => w && !/[:/]/.test(w) && goods(heading ? `${w} ${heading}` : w))) return said(out_, in_.map((w) => (heading ? `${w} ${heading}` : w)));
  const well = AS_WELL.exec(text);
  if (well && goods(bare(well[1] ?? "")) && goods(bare(well[2] ?? ""))) return said([], [bare(well[1] ?? ""), bare(well[2] ?? "")]);
  const else_ = WHAT_ELSE.exec(text);
  if (else_ && eachOf(else_[1] ?? "").every(names)) return `everything except ${eachOf(else_[1] ?? "").join(" and ")}`;
  const tired = TIRED.exec(text);
  if (tired && eachOf(tired[1] ?? "").every(names)) return `everything except ${eachOf(tired[1] ?? "").join(" and ")}`;
  for (const [i, re] of IF_NONE.entries()) {
    const m = re.exec(text);
    const [first, second] = [bare(m?.[i === 1 ? 2 : 1] ?? ""), bare(m?.[i === 1 ? 1 : 2] ?? "")];
    if (first && second && [...eachOf(first), ...eachOf(second)].every(goods)) return said([], [first, second]);
  }
  const cues = [...text.matchAll(TO)];
  if (cues.length > 1 && !bare(text.slice(0, cues[0]?.index))) {
    const each = cues.map((c, i) => ({ yes: /^(?:y|o)/i.test(c[1] ?? ""), words: bare(text.slice(c.index + c[0].length, cues[i + 1]?.index)) }));
    const [yes, no] = [true, false].map((want) => each.filter((x) => x.yes === want).map((x) => x.words)) as [string[], string[]];
    if (yes.length > 0 && no.length > 0 && [...yes, ...no].flatMap(eachOf).every((w) => w && goods(w))) return said(no, yes);
  }
  return undefined;
}
/** "5 cs scones. Bagels later": only the scones, now. "Bagels, muffins next month" may be both. */
function laterOnly(text: string, goods: Names): string | undefined {
  const parts = text.split(/(\s*[,;.\n]+\s+)/);
  const each = parts.filter((_, i) => i % 2 === 0).map((words) => ({ words, later: LATER.test(words) && !new RegExp(`\\b(?:${PAST})\\b`, "i").test(words), counted: /\d/.test(words) }));
  const joints = parts.filter((_, i) => i % 2 === 1);
  const [now, wait] = [each.filter((x) => !x.later), each.filter((x) => x.later)];
  if (now.length === 0 || wait.length === 0) return undefined;
  const firm = joints.every((j) => /[;.\n]/.test(j)) || (now.every((x) => x.counted) && wait.every((x) => !x.counted));
  const no = wait.map((x) => bare(x.words.replace(new RegExp(LATER.source, "gi"), " ")));
  const yes = now.map((x) => bare(x.words));
  return firm && [...no, ...yes].flatMap(eachOf).every((w) => w && goods(w)) && no.length + yes.length === each.length ? said(no, yes) : undefined;
}
const A_KIND = /\b(?:bagels?|muffins?|croissants?|scones?|cookies?|danish(?:es)?|do(?:ugh)?nuts?|cheesecakes?|cakes?|buns?|rolls?|loa(?:f|ves)|breads?|brownies?|batters?|doughs?|claws?|horns?|snails?|napoleons?|snowballs?|pastr(?:y|ies)|tiramisu|ciabattas?)\b/i;
/** "5 cs scones, bagels not needed" leaves off the bagels. "Brownies, bagels not needed" may leave off both, so it isn't read here. */
const ownTurn = (whole: string, at: number, before: string) => !/^,/.test(before) || /\d|\b(?:need|send|want|get|order|please|pls|plz|only|just|yes|ok)\b/i.test(/[^,;.!?\n]*$/.exec(whole.slice(0, at))?.[0] ?? "");
/** Shorter turns inside a longer request. */
const inside = (text: string, goods: Names) =>
  text
    .replace(/\bnon[- ]butter (croissants?(?: doughs?)?)\b/gi, "$1, not butter")
    // "Do you have croissants? Not the almond one."
    .replace(/\s*\?+\s*(?=(?:(?:but|and|just) )?(?:not|no|except|without) (?!(?:today|now|yet|really|this|anymore|thanks?|thank|way|problem|rush|worries|need|hurry|more)\b)[a-z])/gi, ", ")
    // "Nobody buys bagels, send scones."
    // "Blueberry only, chocolate didn't move."
    .replace(/(^|[,;.!?\n]\s*|\b(?:and|but|because|cuz|since|the|as) )([a-z][a-z' ]*?) (?:did(?: not|n['’]?t)|do(?: not|n['’]?t)|does(?: not|n['’]?t)|(?:is|are|was|were)(?: not|n['’]?t)) (?:sell|move|selling|moving)(?: (?:well|here|at all|much|good))?(?=\s*(?:$|[,;.!?\n]))/gi, (all, before: string, what: string, at: number, whole: string) => (goods(bare(what)) && ownTurn(whole, at, before) ? `${before}no ${bare(what)}` : all))
    .replace(/\b(?:nobody|no ?one|no body)(?: here| ever| really)* (?:buys?|likes?|wants?|eats?|orders?|bought|ordered|ate|touch(?:es|ed)|is (?:buying|eating|ordering|touching)) (?:the |our |your |those |any )?([^,;.!?\n]+?)(?=\s*(?:$|[,;.!?\n]|\b(?:so|but|just)\b))/gi, (all, what: string) => (goods(bare(what)) ? `no ${bare(what)}` : all))
    // "Bagels, no longer needed. 5 cs scones."
    .replace(/(^|[;.\n,]\s*)(?:the |our |my )?([^;.!?\n,]+?),? (?:(?:is|are) )?(?:no longer|not|never) (?:needed|wanted|required)(?: any ?more| now)?\s*(?:[.,;\n]+\s*|$)/gi, (all, before: string, what: string, at: number, whole: string) => (goods(bare(what)) && ownTurn(whole, at, before) ? `${before}no ${amountless(what)}${at + all.length < whole.length ? ` ; ${/^(?:need|send|want|get|give|we|i|can|just|only|but|and|no|not|please|\W|\d)/i.test(whole.slice(at + all.length)) ? "" : "need "}` : ""}` : all))
    // "No chocolate croissants, just butter or almond": those are croissants too.
    .replace(/\b((?:no|not|without|skip|(?:don['’]?t|do not) (?:want|need|send))(?: the| any)? )([a-z][a-z' ]*? (bagel|muffin|croissant|scone|cookie|danish|donut|cheesecake|bun)s?)(\s*[,;.]?\s*(?:but )?(?:just|only) (?:the )?)([^;.!?\n]+?)(?=\s*(?:$|[;.!?\n]|(?:please|pls|thanks?)\b))/gi, (all, no: string, what: string, kind: string, just: string, want: string) => {
      const each = eachOf(want);
      return goods(what) && each.every((w) => !A_KIND.test(w) && goods(`${w} ${kind}`)) ? `${no}${what}${just}${each.map((w) => `${w} ${kind}`).join(" and ")}` : all;
    })
    // "No dough or batter just muffins and croissants": the "no" ends at "just".
    .replace(/\b((?:no|not|without|skip|hold) (?:the |any )?)([a-z][a-z' ]*?) ((?:just|only) (?!yet\b|for\b|now\b|the (?:one|two)\b))(?=[a-z\d])/gi, (all, no: string, what: string, just: string) => (eachOf(what).every((w) => goods(w)) ? `${no}${what} ; ${just}` : all));

/** "Leave out banana nut and batter" is both. After "without", the "and" may start another item. */
const LEAVE = /\b(leav(?:e|ing) (?:out|off) )([^;.!?\n]+?)(?=\s*(?:$|[;.!?\n]|(?:please|pls|thanks?)\b))/gi;
const PRICES = /\b(?:price ?)?(?:sheets?|lists?)\b|\bpdf\b|\bprices?\b/i;
const leaving = (text: string, goods: Names) =>
  text
    .replace(LEAVE, (all, leave: string, what: string) => (/\band\b/i.test(what) && eachOf(what).every(goods) ? `${leave}${eachOf(what).join(" or ")}` : all))
    // "Dough but not blueberry".
    .replace(/\b((?:dough|batter)s?),? but (?:not|no) (?=[a-z])/gi, "$1, no ")
    // "The produce price sheet, not the air one".
    .replace(/\b((?:no|not|except|without|skip|minus)(?: the)?) air(?:[- ]?(?:flown|freight(?:ed)?))?(?: produce)?\b/gi, (all, no: string) => (PRICES.test(text) ? `${no} air-flown` : all));

const MARK = "(?:yes|yep|yeah|yup|ok|okay|no|nope|nah|y|n|✓|✔|✅|✗|✘|❌)";
const MARKED = new RegExp(`(\\s*[:=(\\[–—-]+\\s*|\\s+)(${MARK})(?![\\w'’])[\\s)\\]]*(?:[,;./|&+–—-]|and\\b|but\\b)*\\s*`, "gi");
/** "Croissants(no) muffins(yes)": every item has its own mark, and nothing is left over. */
function markedOff(text: string, names: Names): string {
  const no: string[] = [];
  const yes: string[] = [];
  let at = 0;
  for (const m of text.matchAll(MARKED)) {
    const words = text.slice(at, m.index);
    if (!words.trim() || /[,;.\n]\s*$/.test(words)) return text;
    (/^(?:n|no|nope|nah|✗|✘|❌)$/i.test(m[2] ?? "") ? no : yes).push(bare(words));
    at = m.index + m[0].length;
  }
  if (no.length === 0 || yes.length === 0 || bare(text.slice(at).replace(new RegExp(`\\b(?:${MANNERS})\\b`, "gi"), "")) || ![...no, ...yes].flatMap(eachOf).every(names)) return text;
  return said(no, yes);
}
/** "We're out of croissants, send butter ones" is butter croissants. */
const ONES = /^(.*?)\b([a-z]+(?: [a-z]+)?)\s*,\s*(?:(?:please|pls|just|only|and|we|i|can|you|send|need|want|get|give|us|me)\s+)*([a-z]+(?: [a-z]+)?) ones\b/i;
const ofThem = (text: string, names: Names) => text.replace(ONES, (all, before: string, thing: string, flavor: string) => {
  const kind = [thing, thing.replace(/^\S+ /, "")].find((x) => names(x) && names(`${flavor} ${x}`));
  return kind && !names(flavor) && !/\d|[,;.]/.test(before) && !/\b(?:no|not|without|except)\b/i.test(`${before} ${thing} ${flavor}`) ? `need ${flavor} ${kind}` : all;
});
/** "Get rid of everything except the bagels" is only the bagels. */
export const ONLY_THESE = /^\s*(?:please |pls |can (?:you|we) )?(?:get rid of|cancel|remove|drop|skip|nix|scratch|take off|cut) (?:everything|all of it|it all|all)(?: else)? (?:except|but)(?: for)? /i;
const SMILE = "(?:[:;]['’]?-?[)(DPp3]|\\p{Extended_Pictographic}|\\u200d|\\ufe0f|\\p{Emoji_Modifier})";
/** "Thanks", "hi" and a smile at the very end. */
export const SIGN_OFF = new RegExp(`(?:[\\s,;.!]*(?:\\b(?:${MANNERS}|hi|hello|hey)\\b|${SMILE}))*[\\s,.!]*$`, "iu");
/** Read as they wrote it, and if that says nothing, without the "thanks" at the end. */
export const changes = (text: string, names: Names, goods: Names) => {
  const read = changed(text, names, goods);
  if (read !== text) return read;
  const plain = text.replace(SIGN_OFF, "");
  const again = plain === text ? plain : changed(plain, names, goods);
  return again === plain ? text : again;
};
const changed = (typed: string, names: Names, goods: Names) => {
  const kept = typed.replace(ONLY_THESE, "");
  if (kept !== typed && eachOf(kept).every(names)) return `only ${bare(kept)}`;
  const turned = turns(typed, names, goods);
  if (turned !== undefined) return turned;
  const text = leaving(inside(ofThem(typed, names), goods), goods);
  const marks = markedOff(text, names);
  const traded = marks === text ? swaps(text, names, goods) : marks;
  return traded === text ? (laterOnly(text, goods) ?? nowAndLater(onAndOff(text, names), names)) : traded;
};

const WRAP = "(?:(?:plastic|paper|extra|individual|single|carrier|grocery|shopping|take ?out|to[- ]go|gift|cardboard|bread|sandwich|cling|bubble|printed|separate|disposable|clear|coffee|twist|price) )*(?:bag(?:s|gies?)?|lids?|napkins?|box(?:es)?|straws?|labels?|utensils?|cutlery|silverware|forks?|spoons?|kni(?:fe|ves)|plates?|cups?|sleeves?|stickers?|tags?|logos?|packag(?:ing|es?)|wrapp(?:ing|ers?)|wraps?|foil|trays?|containers?|clamshells?|liners?|ties|tape|plastic|cardboard|paper|paper towels?|tissues?|gloves?|toothpicks?|doil(?:y|ies)|ribbons?)";
const NO_WRAP = "(?:(?:we |i )?(?:do not|don['’]?t) (?:need|want|send|include|use|give(?: (?:me|us))?|bother with)|no need for|leave (?:out|off)|(?:hold|skip|minus)(?: on)?|no|not (?:any|in)|w\\/ ?o(?:ut)?|without)(?: (?:the|any|a|an|more|your|kind of|type of|sort of))*";
const DONE = "(?=\\s*(?:$|[;.!?\\n)]|,(?=\\s*(?:no|not|without)\\b)|,(?![^;.!?\\n]*\\bn?or\\b)|(?:please|pls|plz|thanks?|thank you|thx|ty|but)\\b|and (?:please |pls )?(?:send|need|add|\\d)))";
const WRAPS = `${WRAP}(?:\\s*(?:,\\s*(?:and|or|nor)?|\\/|&|\\band\\b|\\bor\\b|\\bnor\\b)\\s*(?:no |any |without )?${WRAP}\\b)*`;
const NOT_WRAPPED = [
  new RegExp(`(^|[\\s,;:.(–—-]+)(?:(?:and|but|with|please|pls) )*\\b${NO_WRAP} ${WRAPS}\\b(?: (?:is |are )?(?:needed|required|necessary|at all|this time|today|either))?(?: (?:on|in|with|for|around) (?:them|it|those|these|that|this|any(?:thing| of (?:them|it))?|either|(?:the|this|my|our|each|every) (?:order|box(?:es)?|bags?|cases?|packages?|trays?)))?\\)?${DONE}`, "gi"),
  // "No lids on the muffins": the muffins stay.
  new RegExp(`(^|[\\s,;:.(–—-]+)(?:(?:and|but|with|please|pls) )*\\b${NO_WRAP} ${WRAPS} (?:on|in|with|for|around) (?:the |my |our )(?=[a-z])`, "gi"),
  new RegExp(`(^|[\\s,;:.(–—-]+)${WRAPS}(?:(?: is| are)? (?:not (?:needed|required|necessary)|unnecessary)|\\s*[:(–—-]\\s*(?:no|none)\\)?)${DONE}`, "gi"),
];
/** "Muffins and donuts, no bags": how to pack it isn't part of what they're ordering. A question about it is ("do they come without labels?"). */
export function unpacked(text: string): string {
  if (/^\s*(?:do|does|are|is|which|what|any)\b/i.test(text)) return text;
  const out = NOT_WRAPPED.reduce((t, re) => t.replace(re, (_, before: string) => (/[,;.\n]/.test(before) ? ", " : " ")), text);
  const left = out.replace(/^[\s,;:.–—-]+|[\s,;:–—-]+$/g, "").replace(/,\s*(?=[,;.!?\n])/g, "");
  return out !== text && bare(left) ? left : text;
}

/** "4 inch, not 5" is not 5 inch. */
export const sameUnit = (text: string) => text.replace(/(\d+(?:\.\d+)?)( ?-?(?:inch(?:es)?|in|oz|ounces?|lbs?|pounds?|["”″]))(,? (?:but )?not (?:the )?)(\d+(?:\.\d+)?)(?=\s*(?:$|[,;.!?\n)]|please|pls|thanks?))/gi, "$1$2$3$4$2");

/** "Everything you have but", "the whole list except": all one way of saying it. */
export const restOf = (text: string) => text.replace(/\b(?:everything|anything|all|(?:the |your )?(?:whole|entire|full) (?:list|menu|lineup|selection|catalog(?:ue)?))(?: (?:of )?(?:the |your )?(?:items?|products?|breads and pastries))?(?: (?:that(?:['’]s)? |which )?(?:(?:is )?(?:on|in|from) (?:the|your|this) (?:list|menu|page|site|catalog(?:ue)?)|(?:you|u|yall)(?:['’]ve)? (?:have|got|sell|carry|make|list)))?,? (?:except(?: for)?|but|other than|besides|minus|excluding|apart from|aside from) (?:the |any |all )?(?=[a-z])/gi, "everything except ");

const NOT_SO = "(?:no|not|without|w\\/ ?o(?:ut)?|minus|(?:(?:that|which) )?(?:aren['’]?t|isn['’]?t|are not|is not)|hold the|skip the)";
const HOW = "(?:(?:any|the|a|too|very|so|already|all|individually|pre|with|come|ones|extra)[ -]+)*";
/**
 * "Cinnamon rolls w/o icing", "bagels not sliced", "no icing on the cinnamon rolls": a "no" about how something comes, which the list doesn't print.
 * Gives the request without it, and those words. `before` says whether the words ahead of it name something.
 */
export function details(text: string, words: Iterable<string>, names: Names): { text: string; about: string[] } {
  const word = `(?:${[...words].join("|")})`;
  const run = `${HOW}${word}(?:\\s*(?:,|\\/|&|and|or|nor)+\\s*(?:${NOT_SO}\\s+)?${HOW}${word})*`;
  const about: string[] = [];
  const keep = (said_: string) => about.push(...(said_.toLowerCase().match(new RegExp(`\\b(?:pre-?)?${word}\\b`, "g")) ?? []));
  const out = text
    .replace(new RegExp(`(^|[,;.\\n]\\s*)${NOT_SO} (${run}) (?:on|in|with|for) (?:the |my |our |any |your )?([a-z][^,;.\\n]*)`, "gi"), (all, before: string, how: string, item: string) => (names(item) ? (keep(how), before + item) : all))
    .replace(new RegExp(`[\\s,;(–—-]+(?:but |and |please |pls )*${NOT_SO} (${run})\\)?(?=\\s*(?:$|[,;.!?\\n]|(?:and|but|please|pls|thanks?|for)\\b))`, "gi"), (all, how: string, at: number, whole: string) => (names(whole.slice(0, at)) ? (keep(how), "") : all));
  return { text: out, about: [...new Set(about)] };
}

const CASES_OF = "(?:\\d+ ?(?:cs|cases?|boxes|box|packs?|trays?|ea) (?:of )?)?";
const CLAUSE_START = "(^|[,;.!?\\n]\\s*|\\band )(?:(?:we|i)(?:['’]?(?:re|m|ve)| are| am)? )?";
const THEN_NEED = "\\s*[,;.]\\s*(?:so |but |and )?(?:just |only )?(?:looking for|need|want|send|get)(?: us| me)? ";
const RETURNED = new RegExp(`${CLAUSE_START}(?:returning|return|sending back) ${CASES_OF}(?:the |our |my )?(${THING})${THEN_NEED}`, "g");
const HAD = new RegExp(`${CLAUSE_START}(?:already have|(?:have|got)(?= [^,;.!?\\n]+ already\\b)) (?:the |our |some |enough )?(${THING})(?: already)?${THEN_NEED}`, "g");
const SCRATCHED = new RegExp(`(^|[,;.\\n]\\s*)${CASES_OF}(${THING})\\s*[,;.]\\s*(?:actually |wait |no )?(?:scratch|cancel|nix|drop|forget|never ?mind|skip|lose) (?:the |that |those )?\\2\\s*[,;.]\\s*(?:and |then )?(?:just |only )?(?:(?:get|send|need|give|want)(?: us| me)? )?(${THING})(?: instead)?(?=\\s*(?:$|[,;.!\\n]))`, "g");
const ALL_NON = /^(.*[a-z]),? (?:(?:and )?(?:all|both|each)(?: of (?:them|those))?|everything) (?:non[- ]|without |with no |no )([a-z]+)\s*[.!]*$/;
/** The plain croissant is the butter one: "plain croissants", "croissants, no plain". */
export const plainOne = (text: string) =>
  text
    .replace(/\bplain (?=butter croissants?\b)/gi, "")
    .replace(/\bplain(?= croissants?\b(?! dough))/gi, "butter")
    .replace(/(\bcroissants?,? \(?(?:but |and )?(?:no|not|without|except) )plain\b(?! [a-z])/gi, "$1butter");
/** Other words for "mini". */
export const SMALL = /\b(?:petite|bite[- ]?sized?)\b/i;
export const sameWords = (text: string) => text.replace(new RegExp(SMALL.source, "gi"), "mini").replace(/\bcheese cake/gi, "cheesecake").replace(/(^|[\s(,;:])-(?=le chef\b)/gi, "$1no ");
/** What can follow a number that isn't the start of a line: a unit, a time, or where and when. */
export const NOT_A_LINE = "oz|ounces?|fl|lbs?|pounds?|ct|counts?|packs?|pks?|pkgs?|pcs?|pieces?|ea|each|in|inch(?:es)?|x|per|g|kg|gal|mm|cm|ml|slices?|trays?|cuts?|am|pm|st|nd|rd|th|to|or|and|for|by|on|at|before|after|until|till|from|of|off|a|an|please|pls|more|less|extra|only|times|total|left|people|persons?|guests|kids|adults|students|years?|months?|weeks?|days?|hours?|hrs?|min(?:ute)?s?|dollars?|bucks|percent|street|st|route|rte|road|rd|ave|locations?|stores?|different|kinds?|types?|flavou?rs?|sizes?|items?|things?|cs$|cases?$|boxe?s?$|dozen$|dz$";
/** "1 wonder loaf 2 honey wheat 1 butterbread": in an order that counts each thing first, every number starts a line. */
const numbered = (text: string, names: Names) => text.split(/([,;\n]+)/).map((part, i) => (i % 2 ? part : countFirst(part, names))).join("");
function countFirst(text: string, names: Names): string {
  const start = /^\D*(?=\d)/.exec(text)?.[0] ?? text;
  if (start.trim().split(/\s+/).length > 6 || names(start) || /\b(?:no|not|without|skip|hold|cancel|except|minus|swap|change|replace|return\w*|trade|switch)\b/i.test(start)) return text;
  const pieces = text.slice(start.length).split(new RegExp(`(?<=[a-z]{3}\\)?)(?<!\\b(?:for|with|and|than|from|about|only|just|unit|route|room|suite|size|around|over|under|say|like|maybe|need|want|send|get)) +(?=\\d{1,3} (?!(?:${NOT_A_LINE})\\b)(?:(?:cs|cases?|boxe?s?|dozen|dz) (?:of )?)?[a-z]{2})`, "i"));
  return pieces.length > 1 && pieces.filter((p) => names(p)).length > 1 ? start + pieces.join(", ") : text;
}
const KIND_OF = "bagels|muffins|croissants|scones|cookies|donuts|brownies|cheesecakes|danish(?:es)?|loaves|buns";
/** "Muffins, choc or blueberry only", "10 cases croissants, 5 butter 5 almond": the flavors are all of that one product. */
const FLAVORS_OF = new RegExp(`^(.*?)(?:\\d+ ?(?:cs|cases?|boxe?s?)? ?(?:of )?)?\\b(${KIND_OF})(\\s*[,:(-]\\s*| )([^.;\\n()]+?)\\)?\\s*[.!]*$`, "i");
function flavorsOf(text: string, listed: Names): string {
  const [, before = "", kind = "", joint = "", rest = ""] = FLAVORS_OF.exec(text) ?? [];
  if (!rest || new RegExp(`\\b(?:${KIND_OF}|no|not|without|except)\\b`, "i").test(rest) || (before.trim() !== "" && !/^\W*(?:(?:hi|hello|need|want|send|get|order|please|pls|can|could|i|we|you|us|me|some)\b\W*)+$/i.test(before))) return text;
  const only = /\b(?:only|just)\b/i.test(rest);
  const each = rest.replace(/\b(?:only|just|ones?|the|either|both)\b/gi, " ").trim().split(/\s*(?:,|\/|&|\+|\bor\b|\band\b|(?<=[a-z]) (?=\d))\s*/i).filter(Boolean).map((f) => /^(?:(\d{1,3}) ?(?:(?:cs|cases?|boxe?s?)\b ?(?:of )?)?)?([a-z][a-z ]*?)$/i.exec(f.trim()));
  if (each.length < 2 || !each.every((f) => f && listed(`${f[2]} ${kind}`))) return text;
  // "Croissants, butter and cheese" may be three things.
  if (/,/.test(joint) && !only && !each.every((f) => f?.[1])) return text;
  return `${before}${each.map((f) => `${f?.[1] ? `${f[1]} ` : ""}${f?.[2]} ${kind}`).join(/\bor\b/i.test(rest) ? " or " : ", ")}${only ? " only" : ""}`;
}
/** The whole message put the way the search reads it. It's only for reading: what they typed is what's asked and said back. */
export function rephrased(text: string, goods: Names, listed: Names, names: Names): string {
  const plain_ = sameWords(text)
    .replace(/\bdef(?:initely|inately)? not\b/gi, "not")
    // "Muffins but only blueberry", "bagels but the plain ones only"
    .replace(/,? but (?:the )?(?:only|just) (?:the )?([^,;.\n]+?)(?: ones?)?(?=\s*(?:$|[,;.!\n]))/gi, (all, what: string) => (/\b(?:no|not)\b/i.test(what) ? all : `, ${what} ones only`))
    .replace(/,? but (?:the )?([^,;.\n]+?) ones? only\b/gi, (all, what: string) => (/\b(?:no|not)\b/i.test(what) ? all : `, ${what} ones only`))
    // "Hold off on the cheesecake, but brownies yes"
    .replace(/^\s*(?:hold off on|hold|skip|no) (?:the )?([a-z' ]+?),? but (?:the )?([a-z' ]+?) (?:yes|ok|okay|(?:is|are) (?:ok|okay|fine|good))\s*[.!]*$/i, (all, out: string, now: string) => (goods(out) && goods(now) ? `${now}, no ${out}` : all));
  return flavorsOf(numbered(plain_, names), listed);
}
/** Lowercase text, before the kit reads its "no". Swaps and orders that take the long way round, put as "no A, need B". */
export function longWay(text: string, goods: Names, listed: Names): string {
  return plainOne(text)
    // "Unfilled croissants", "croissants with nothing inside"
    .replace(/\bunfilled ([a-z ]+?)(?=\s*(?:$|[,;.!\n]))/g, "$1 no filled")
    .replace(/\b(?:with )?nothing (?:filled|inside|in them|in it)\b|\b(?:without|with no|no) (?:any )?fillings?(?: (?:inside|in them|in it))?\b/g, "no filled")
    // "No filled croissants, just plain ones", "croissants, just plain"
    .replace(/\bno ([a-z' ]*? ([a-z]+))(\s*[,;.]\s*(?:just|only) )(?:the )?([a-z]+) ones?(?=\s*[.!]*$)/g, (all, out: string, kind: string, just: string, now: string) => (listed(plainOne(`${now} ${kind}`)) ? plainOne(`no ${out}${just}${now} ${kind}`) : all))
    .replace(/^((?:.*[,;.\n] ?)?)([a-z]+)\s*,\s*(?:just|only) (?:the )?(plain|filled)(?: ones?)?(?=\s*[.!]*$)/g, (all, before: string, kind: string, now: string) => (listed(plainOne(`${now} ${kind}`)) ? plainOne(`${before}${now} ${kind}`) : all))
    // "Can the croissants, send scones"
    .replace(/(^|[,;.!\n]\s*)can the ([a-z' ]+?)(?=\s*(?:$|[,;.!\n]))/g, (all, before: string, what: string) => (listed(what) ? `${before}no ${what}` : all))
    // "Sub in muffins for the bagels"
    .replace(/\b(?:sub|substitute) in (?=[^,;.!?\n]+ for )/g, "swap in ")
    // "Swap in blueberry muffins for the chocolate ones"
    .replace(/\bswap in ([a-z' ]*? ([a-z]+)) for (?:the )?([a-z]+) ones?\b/g, (all, now: string, kind: string, was: string) => (listed(`${was} ${kind}`) ? `swap in ${now} for the ${was} ${kind}` : all))
    // "Returning 2 cs bagels, need muffins", "already have bagels. looking for muffins"
    .replace(RETURNED, "$1no $2, need ")
    .replace(HAD, "$1no $2, need ")
    // "2 cs bagels, scratch the bagels, get muffins instead"
    .replace(SCRATCHED, "$1no $2, need $3")
    // "Muffins and scones all non chocolate"
    .replace(ALL_NON, (all, what: string, trait: string) => (goods(what) ? `${what}, no ${trait}` : all))
    // "Last time we got chocolate muffins, this time blueberry" is blueberry muffins.
    .replace(/^last (?:time|week|month|order) (?:we |i )?(?:got|ordered|had|bought) (?:the )?([a-z' ]+? ([a-z]+))\s*[,;.]\s*(?:so )?this (?:time|week|month|order) (?:we want |we need |just |only )?([a-z]+)\s*[.!]*$/, (all, had: string, kind: string, now: string) => (goods(had) && now !== kind && listed(`${now} ${kind}`) ? `no ${had}, need ${now} ${kind}` : all))
    // "Bagels please, don't be late", "bagels fresh, never frozen"
    .replace(/[\s,;.]*\b(?:please |pls )?(?:do not|don['’]?t) be (?:so |too )?late(?: (?:again|this time|this week|today|please|pls))*(?=\s*(?:$|[,;.!\n]))/g, "")
    .replace(/[\s,;]*\bfresh\s*,?\s*(?:never|not) frozen\b|[\s,;]*\bnever frozen\b/g, " fresh")
    // "Need sum bagels n muffins 4 da weekend"
    .replace(/\b(need|want|get|send|gimme) sum (?=[a-z])/g, "$1 some ")
    .replace(/ (?:4|for|fo) da (?=[a-z])/g, " for the ")
    .replace(/(?<=[a-z]{2}) n (?=[a-z]{2})/g, " and ");
}
