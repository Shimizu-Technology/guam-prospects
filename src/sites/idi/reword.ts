/**
 * Rewrites a few ways of writing an order into the one way `find.ts` reads. Only the copy it searches with: the question is always what they typed.
 */

/** Said beside a "no", these never change what it refuses. */
export const MANNERS = "please|pls|plz|many thanks|thanks|thank you|thank u|thx|thnx|thanx|tnx|tks|tysm|tyvm|ty|so much|very much|in advance|much appreciated|appreciate it|appreciated|cheers|si yu['’]?us ma['’]?ase['’]?|si yu['’]?os ma['’]?[aå]se['’]?|salamat|for now|this time|today|on this order";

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
const counted = (text: string) => COUNT.reduce((t, re) => t.replace(re, "$1 ct"), text);

const NO = "(?:no more|no|not|leav(?:e|ing) (?:out|off)|exclud(?:e|es|ing)|excl\\.?|skip(?:ping)?|without|w\\/o|minus|except(?: for)?|excepting|omit(?:ting)?|avoid(?:ing)?|hold|holding|drop|lose|nix|zilch|cut out|cut|cancel|remove|zero|none|nothing|never|(?:do not|don['’]?t) (?:want|need|send|give|include|bring|ship|like)(?: (?:me|us))?|other than|besides)";
const LINK = "(?:the|any|a|an|ones?|of|that|which|are|is|come|comes|coming|packed|sold|packaged|bagged|boxed|stuff|anything|in|by|with|for|as|to|me|us)";
/** After a "no", up to the end of that thought. */
const REFUSED = new RegExp(`\\b${NO}\\b(?!\\s*\\.)[^,;\\n]*`, "gi");
const END = "(?=\\s*(?:$|[,;.!\\n)]|(?:please|pls|plz|thanks?|thx|tnx|ty)\\b))";

/** "Leave out packs of 18", "hold the 18-packs", "skip 18 to a case" and "18 ct out" are all "no 18 ct". */
export function refusedCounts(text: string): string {
  let out = text.replace(new RegExp(`\\b(?:leave|leaving|keep|keeping|take) (?:the |any |all )?([^,;\\n]*?\\d[^,;\\n]*?) (?:out|off)\\b`, "gi"), (all, said: string) => {
    const read = counted(said).trim();
    return /^\d+ ct$/.test(read) ? `no ${read}` : all;
  });
  out = out.replace(REFUSED, (all) => {
    if (/\b(?:until|till|til)\b/i.test(all)) return all;
    let read = counted(all);
    if (!/\d+ ct\b/.test(read)) return all;
    // "Packs of 18 or 72": the second number is a count too.
    for (let last = ""; last !== read; ) [last, read] = [read, read.replace(/(\d+ ct(?: ?(?:,|\/|&|or|and|nor) ?(?:or |no |not )?)+)(\d+)(?=\s*(?:$|or\b|and\b|nor\b|[/&]))/gi, "$1$2 ct")];
    return read.replace(new RegExp(`^${NO}(?: ${LINK})*\\s+(?=\\d+ ct\\b)`, "i"), "no ");
  });
  // "18 packs: no", "packs of 18 excluded".
  return out
    .split(/(?<=[,;\n])/)
    .map((piece) => {
      const read = counted(piece);
      const after = read.replace(new RegExp(`(\\d+ ct)\\s*(?:[:=–—-]\\s*)?(?:no thanks?|no|nope|out|excluded|omitted|not needed)${END}`, "gi"), "no $1");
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
const LEAD = /^(?:[\s,;.!:–—-]+|(?:and|but|so|then|also|please|pls|can|could|you|we|i|me|us|just|only|send|need|want|give|order|get|bring|for|the|my|our|your|all|those|any|some|more|do|have)\b)+/i;
const TAIL = /(?:[\s,;.!:–—-]+|\b(?:and|but|so|then|also|please|pls|instead|for now|right now|now|already|this time|this week|today|tomorrow|asap|at the moment|(?:for|by|on) (?:this |next )?\w+day|(?:until|till|til) [a-z ]+|to (?:my|our|the|this) (?:order|list)))+$/i;
const bare = (words: string) => words.replace(LEAD, "").replace(TAIL, "").trim();
const eachOf = (words: string) => words.split(/\s*[,;]\s*(?:(?:and|or) )?|\s+(?:and|or|&)\s+/i).map(bare).filter(Boolean);
/** Muffin batter isn't a muffin, so "hold the muffins, double the muffin batter" only needs the batter. */
const stillRaw = (no: string, yes: string[]) => yes.some((y) => new RegExp(`\\b${no.replace(/s$/i, "")}s? (?:batter|dough)`, "i").test(y)) && !/\s/.test(no);
const said = (no: string[], yes: string[]) => [...no.flatMap(eachOf).filter((x) => !stillRaw(x, yes) && !yes.flatMap(eachOf).some((y) => y.replace(/^\d+ \w+ /, "") === x.replace(/^\d+ \w+ /, ""))).map((x) => `no ${x}`), ...yes.map((x) => `need ${x}`)].join(" ; ");

const OFF = "(?:(?:(?:we|i)(?:['’]?(?:re|m|ve)| are| am)? )?(?:(?:already|still|all|pretty|now|fully|really) )*(?:good|set|fine|covered|stocked(?: up)?|loaded(?: up)?) (?:on|with)|hold(?: off on| back on)?(?! \\d)|cancel|nix|drop(?! \\d)|lose|scratch|skip|ditch|remove|no)";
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
export const LATER = new RegExp(`\\b(?:${WAIT}|(?:for |in |on )?(?:the )?next (?:week|month|year|time|order|delivery)|(?:for )?later(?: on)?|in (?:a|two|three|\\d|a few|a couple(?: of)?) (?:weeks?|months?))\\b`, "i");
const NOW = "(?:for |right )?(?:now|today|tonight)|asap|right away|this (?:week|order|morning|afternoon)";
const WHEN = new RegExp(`${LATER.source}|\\b(?:${NOW})\\b`, "gi");
function nowAndLater(text: string, names: Names): string {
  const whens = [...text.matchAll(WHEN)];
  const waits = (w: string) => new RegExp(`^${WAIT}$`, "i").test(w);
  const later = whens.filter((w) => LATER.test(w[0]));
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
    if (LATER.test(w[0]) && /\d/.test(words) && whens.some((x) => /^this week$/i.test(x[0]))) return text;
    (LATER.test(w[0]) ? no : yes).push(words);
  }
  for (const [i, b] of between.entries()) if (!used.has(i) && bare(b)) yes.push(bare(b));
  return no.length > 0 && yes.length > 0 && [...no, ...yes].flatMap(eachOf).every(names) ? said(no, yes) : text;
}
export const changes = (text: string, names: Names) => nowAndLater(onAndOff(text, names), names);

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
