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
