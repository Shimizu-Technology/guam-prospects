import { FIRST_NAMES } from "./diet.ts";

/**
 * Splits a whole order into its items, in the order typed: "2 cases oxtail, 1 case 16/20 shrimp" is two.
 * Read "no pork" and allergies from the whole text first (diet.ts): "no pork and beef" would otherwise come apart.
 * It only cuts. Every part is the buyer's own text, so nothing is reworded, and nothing goes missing without a part to show for it.
 */
interface OrderOptions {
  /** Printed product names, so "Half & Half" and "Mac and Cheese" stay whole. */
  names?: Iterable<string>;
}

const UNIT =
  "(?:cases?|cse?s?|c\\/s|ctns?|cartons?|boxe?s?|bxs?|plts?|skids?|sks?|bags?|bibs?|dozens?|dz|doz|dzn|csa|crts?|skds?|pcs|pieces?|packs?|pks?|pkts?|pallets?|bottles?|btls?|cans?|tubs?|trays?|flats?|jars?|rolls?|sacks?|pails?|buckets?|sleeves?|bundles?|ケース|箱|袋|本|個|枚|パック)";
const NUMBER = "(?:\\d+(?:[.,]\\d+)?|[½¼¾]|an?|one|two|three|four|five|six|seven|eight|nine|ten|half an?)";
/** Starts an item: "3 cases", "2 cs", "1 1/2 dozen". */
const AMOUNT = new RegExp(`(?<![\\p{L}\\p{N}/.,x×-])(?:\\d+ )?(?:\\d/\\d|${NUMBER})\\s?${UNIT}(?![\\p{L}\\p{N}])`, "giu");
const WEIGHT = "(?:lbs?|pounds?|#|oz|kg|kilos?|g|gal|gallons?|liters?|l|ml)";
/** "10 lb flour 5 lb sugar": only when a word that isn't a unit follows. "rice 50 lb bag" is one item. */
const LEADING_WEIGHT = new RegExp(`(?<![\\p{L}\\p{N}/.,x×-])\\d+(?:\\.\\d+)?\\s?${WEIGHT}\\s+(?:${UNIT}\\s+)?(?:of\\s+)?(?!${UNIT}(?![\\p{L}\\p{N}])|${WEIGHT}(?![\\p{L}\\p{N}]))(?=\\p{L}{3})`, "giu");
const TRAILING_WEIGHT = new RegExp(`(?<=\\p{L}{3}\\s)\\d+(?:\\.\\d+)?\\s?(?:lbs?|pounds?|kg|kilos?)(?![\\p{L}\\p{N}])(?=\\s*$|\\s+(?!${UNIT}(?![\\p{L}\\p{N}]))\\p{L}{3})`, "giu");
const PEOPLE = "(?:hungry |little |small |big )?(?:people|persons?|pax|adults?|grown[ -]?ups?|kids?|keiki|children|child|teens?|teenagers?|toddlers?|babies|guests?|staff|workers|employees|students|teachers|seniors|elders|boys|girls|men|women|ladies|aunt(?:ie)?s|uncles|cousins|friends|famil(?:y|ies))";
/** "500 plates 500 forks 500 cups": a bare number and a thing, but not "2 inch", "3 compartment", "12 people" or "7 am". */
const BARE_AMOUNT = new RegExp(`(?<![\\p{L}\\p{N}/.,x×#$-])\\d{1,4}\\s+(?!(?:${WEIGHT}|${UNIT}|${PEOPLE}|ounces?|in|inch(?:es)?|cm|mm|ft|feet|foot|ply|counts?|ct|compartments?|comp|holes?|way|percent|proof|grade|series|sheets?|sided?|star|day|days|hours?|hrs?|minutes?|mins?|weeks?|months?|years?|yrs?|am|pm|a\\.m|p\\.m|st|nd|rd|th|street|per|each|and|or|to|by|of|for|on|at|x|jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec|january|february|march|april|august|september|october|november|december|flavou?rs?|colou?rs?|kinds?|types?|sizes?|varieties|servings?|locations?|stores?|islands?|tables?|plates? of)(?![\\p{L}\\p{N}]))(?=\\p{L}{3})`, "giu");
/** An amount, a size or a day by itself belongs to the item before it: "rice, 20 bags". */
const ONLY_AMOUNT = new RegExp(`^(?:\\s|[.,x×/()#-]|\\d|${NUMBER}\\s?(?=${UNIT})|${UNIT}(?![\\p{L}])|${WEIGHT}(?![\\p{L}])|each|total|only|please|pls|thanks|asap)+$`, "iu");
/** "shrimp, not head on", "ground beef, fresh not frozen", "soy sauce, regular only, not lite": how they want the item before it. */
const STATE = "(?:fresh|frozen|raw|(?:un|pre)?cooked|boneless|skinless|peeled|deveined|(?:bone|skin|shell|head|tail|fat|peel)[ -]?(?:on|off|in|out|less)|(?:no|without) (?:bones?|skin|shells?|heads?|tails?|fat(?: cap)?|core))";
const KIND = "(?:regular|plain|lite|light|diet|unsalted|salted|sweetened|unsweetened)";
const ONLY_STATE = new RegExp(`^(?:(?:please |pls |just |only |but )?(?:(?:not|no|never|without|minus|skip|leave out|(?:i |we )?(?:don['’]?t|do not) (?:want|need|like))(?: the| any)? )?${STATE}(?: (?:only|please|pls|and|or|not|if possible|thanks))*[ .!]*)+$|^(?:(?:not|only|just) ${KIND}|${KIND} only)(?: (?:please|pls))?[ .!]*$`, "iu");
/** A unit with no amount is an item: "no mini, sleeves". */
const BARE_UNIT = new RegExp(`^${UNIT}$`, "iu");
/** Everyday pairs that are one thing. */
const PAIRS = /\b(?:(?:mac(?:aroni)?|half|salt|sweet|fish|peanut butter|pork|cookies?|biscuits?|ham|surf|bed|head|rice)\s*(?:and|&|'?n'?)\s*(?:cheese|half|vinegar|pepper|sour|chips?|jelly|beans?|cream|gravy|turf|bath|shoulders)|black\s*(?:and|&|'?n'?)\s*white)\b/giu;
/** Not a place to cut: "thick and thin", "hot and spicy", "boneless/skinless", "peeled & deveined". Both sides describe one item. */
const DESCRIBE = "hot|sour|spicy|mild|thick|thin|small|medium|large|big|red|white|green|blue|yellow|black|brown|fresh|frozen|peeled|deveined|skinless|boneless|sliced|diced|cooked|raw|whole|long|short|sweet|salty|assorted";
const BOTH_DESCRIBE = new RegExp(`\\b(?:(?:${DESCRIBE})(?:\\s+(?:and|&)\\s+|\\s*[&/]\\s*)(?:${DESCRIBE})|p\\s?&\\s?d|arm\\s*(?:&|and)\\s*hammer|lea\\s*(?:&|and)\\s*perrins|johnson\\s*(?:&|and)\\s*johnson|[a-z]\\s?&\\s?[a-z](?:['’]?s)?(?=\\s|$))\\b`, "giu");

/** Words before the first amount that aren't an item. */
const LEAD_IN = /\b(?:i|we|need|want|order|can|get|please|pls|hi|hello|to|would|like|have|send|us|me|deliver|hey|hafa|håfa|adai|good|morning|afternoon|evening|day|sir|maam|po|yes|ok|okay|so|just|also|the|for|today|tomorrow|this|week|my|our|gimme|give|could|you|ill|take|buenas|usual|its|it|is|here)\b/giu;

/** A letter nobody types stands in for each character of a phrase that stays whole. */
const HELD = "\uE000";

const HEADING = /^\s*(?:(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening))[ ,]+)?(?:(?:i|we)(?:['\u2019]re)? )?(?:(?:need|want|looking for|ordering|order|get|getting) )?(?:some |these |the |our |all )?(?:drinks|beverages|supplies|groceries|things|stuff|items|snacks)(?: [\p{L}'\u2019&-]+){0,8}|(?:[\p{L}'\u2019&-]+ ){0,5}?(?:platters?|trays?|boards?|lists?|orders?|items|menu|buffet|specials?|salad|soup|kit|bar|spread|party|banquet|fiesta)|(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening))[ ,]+)?(?:this is |it['\u2019]?s |all )?(?:order|list|items|things|stuff|menu|platter|for|making|to make)(?: [\p{L}'\u2019&-]+){1,5})\s*:\s*(?=\S)/iu;

const GREETING = "(?:(?:hi|hello|hey|h[ae\u00e5]fa adai|good (?:morning|afternoon|evening)|buenas|aloha)(?: (?:there|guys|team|all|everyone))?[\\s,!.-]*)*";
const AT_PLACE = "(?:(?: ?@ ?| (?:from|at|with|of|over at) )[^,.;:!?\\n\\d]{2,45}?)";
/** What comes after who's writing: a stop, or the start of the order itself. */
const ORDER_STARTS = "(?:\\s*[,.;:!\\n]\\s*(?:and )?|\\s+[-\u2013\u2014]\\s+|\\s+(?=(?:(?:i|we)(?:['\u2019]?d| would)? (?:need|want|like|love)|need|needs|want|looking|ordering|order|can|could|may|please|pls|\\d)(?![\\p{L}])))(?=\\S)";
/** "Hi, this is Maria from Hyatt,", "its joe at proa", "Kalani with Meskla here -": who's writing, not something to buy. */
const INTRODUCTION = [
  new RegExp(`^\\s*${GREETING}(?:this is|it['\u2019]?s|i['\u2019]?m|i am|my name is|my names|name is) (?:${FIRST_NAMES})(?: \\p{L}[\\p{L}'\u2019]*\\.?)?${AT_PLACE}?(?: (?:here|again))?${ORDER_STARTS}`, "iu"),
  new RegExp(`^\\s*${GREETING}(?:${FIRST_NAMES})${AT_PLACE}?(?: here)${ORDER_STARTS}`, "iu"),
  // A name that isn't on the list needs capitals and a place: "This is Kalani from Proa,".
  /^\s*(?:(?:[Hh]i|[Hh]ello|[Hh]ey|[Hh][a\u00e5]fa [Aa]dai|[Gg]ood (?:morning|afternoon|evening))[\s,!.-]*){0,3}(?:[Tt]his is|[Ii]t['\u2019]?s|[Ii]['\u2019]?m|[Mm]y name is) \p{Lu}[\p{L}'\u2019]+(?: \p{Lu}[\p{L}'\u2019]*\.?)?(?: ?@ ?| (?:from|at|with) )(?:the )?\p{Lu}[^,.;:!?\n\d]{1,45}?(?: here)?\s*[,.;:!\n]\s*(?=\S)/u,
];
const REFUSES = /\b(?:no|not|without|skip|except|dont|don['\u2019]t|cancel|hold|minus|never|remove|avoid|out|off|stop|drop|delete|scratch|everything|all|anything|allerg\w*|banned|forbidden|prohibited|unwanted|discontinued|86(?:['\u2019]?d|ed)?|cancell?\w*|refus\w*|reject\w*|exclu\w*|recall\w*|(?:black|exclusion|return)[ -]?list(?:ed)?|return(?:s|ed|ing)?|removed|removals?|deleted|dropped|stopped|paused?|skipped|dislikes?|hates?|overstock\w*)\b/i;

/**
 * "Fruit platter: melon, pineapple", "Produce list: romaine, onions", "for chili: beans, tomato sauce": the words before the colon say what it's for, not what to buy.
 * "Hi, this is Maria from Hyatt, 3 taro" comes back as "3 taro".
 * Match on what this returns, and keep the buyer's whole text for Ask. "Chicken: thighs, wings" and anything with a no or an amount before the colon come back as typed.
 */
export function withoutHeading(text: string): string {
  for (const pattern of INTRODUCTION) {
    const who = pattern.exec(text)?.[0];
    if (who && !REFUSES.test(who.replace(/\bhi all\b/i, ""))) {
      text = text.slice(who.length);
      break;
    }
  }
  const heading = HEADING.exec(text)?.[0];
  return heading && !REFUSES.test(heading) ? text.slice(heading.length) : text;
}

export function splitOrder(text: string, { names = [] }: OrderOptions = {}): string[] {
  let shape = text;
  const hold = (pattern: RegExp) => {
    shape = shape.replace(pattern, (all) => HELD.repeat(all.length));
  };
  for (const name of names) {
    if (!/[,;+&/\n]|\s(?:and|n)\s/i.test(name)) continue;
    hold(new RegExp(`(?<![\\p{L}\\p{N}])${name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")}(?![\\p{L}\\p{N}])`, "giu"));
  }
  hold(PAIRS);
  hold(BOTH_DESCRIBE);
  // "S&W pork and beans", "B&M", "M&M", "A&W": one brand.
  hold(/(?<![\p{L}\p{N}])\p{L} ?& ?\p{L}(?:s|['’]s)?(?![\p{L}\p{N}])/giu);
  // "No shrimp or" goes on in the next line.
  hold(/(?<=(?<![\p{L}\p{N}])(?:no|without|skip|nor)\s[^.;\n\r]{2,60}\s(?:or|nor)[ \t]*)[\n\r]+/giu);

  // "Need: bacon, ham. Don't need: rice, eggs": one list each, and the second is all a no. It runs to the end of its sentence.
  hold(/(?<=(?<![\p{L}\p{N}])(?:(?:don['’]?t|do not) (?:need|want|send|include)|no|not needed|skip|leave out|without)\s*:\s*)(?=\S)[^.;/\n\r]+?(?=\s*(?:[.;/\n\r]|$))/giu);
  // "cake for 12 kids and 10 grownups": one party.
  hold(new RegExp(`(?<![\\p{L}\\p{N}])\\d+ ${PEOPLE}(?:(?:\\s*[,+&]\\s*|\\s+)(?:(?:and|plus|n)\\s+)?\\d+ ${PEOPLE})+(?![\\p{L}\\p{N}])`, "giu"));
  // "shrimp, no 16/20, 21/25 or 13/15": every size belongs to the no.
  hold(/(?<=(?<![\p{L}\p{N}])(?:no|not|without|skip|except)\s+)\d+\/\d+(?:(?:\s*,\s*(?:(?:or|and|nor)\s+)?|\s+(?:or|and|nor)\s+)\d+\/\d+)+/giu);

  const cuts: [from: number, to: number][] = [];
  // "2 baguettes n 1 boule" is two. "Grab n go" isn't cut.
  // A comma in "1,200" and a slash in "16/20", "w/o" or "1/2" aren't cuts. "milk/eggs" is.
  const between = /[;\n\r、，；•]+|,(?!\d{3}(?!\d))|(?<=\D),(?=\d)|(?<=\p{L}{3})\s*\/\s*(?=\p{L}{3})|\s\/\s(?!\d)|(?<=\p{L}{3})\s\/\s(?=\d{1,3}\s+(?!(?:lbs?|pounds?|oz|ounces?|kg|kilos?|gal|gallons?|liters?|count|per)(?!\p{L}))\p{L}{3})|\s*[&＆]\s*(?!\d*\s*(?:up|under)\b)|\s\+\s*|(?<=\p{L})\+\s*(?=[\p{L}\d])|(?<![\p{L}\p{N}])(?:and|plus|also|tsaka|yan)(?![\p{L}\p{N}])|(?<=\p{L}{3}\s)['’]?n['’]?\s+(?=\d)/giu;
  // "No shrimp. Rice please": the no ends with its sentence.
  for (const found of shape.matchAll(/[.!]\s+(?=\p{L})/gu)) if (/(?:^|[.!;\n\r])\s*(?:no|without|skip|hold the|leave out|cancel|drop|remove)\s[^.!;\n\r]{2,80}$/i.test(shape.slice(Math.max(0, found.index - 100), found.index)) && !/\b(?:no|bldg|st|oz|lb|lbs|cs|ct)$/i.test(shape.slice(0, found.index))) cuts.push([found.index, found.index + found[0].length]);
  // "2 cs pita. no taro", "I need pita. Please leave out taro"
  for (const found of shape.matchAll(/(?<=[\p{L}\p{N})]{2})[.!]\s+(?=(?:(?:please|pls|plz|but|and|also|just|we|i)[,\s]+){0,3}(?:(?:don['’]?t|do not) (?:need|want|send|include)\b|(?:no|without|skip|leave out|nothing with|hold the|minus|not(?= the\s))\s+(?:the\s+)?(?!(?:it|this|that|these|those|them|both|all|thanks?|thank|rush|hurry|problem|worries|more|one|other|others)\b)\p{L}{3}))/giu)) if (!/\b(?:bldg|st|apt|ste|blvd|ave|rd|p\.?\s?o|ref|inv|acct?|dept)$/i.test(shape.slice(0, found.index))) cuts.push([found.index, found.index + found[0].length]);
  // "taro: no pita: yes", "taro (no) pita (yes)", "taro no pita yes": each no and yes belongs to what's before it.
  const marks = [...shape.matchAll(/(?<=\p{L}\s?\(\s?)(?:no|yes)\s?\)|(?<=\p{L}\s?[:=]\s?)(?:no|yes)(?![\p{L}\p{N}])/giu)];
  const ends = marks.length > 1 ? marks : /^\s*(?!no\b|yes\b)(?:(?:(?!no\b|yes\b)[\p{L}'\u2019&-]+\s+){1,4}(?:no|yes)\b[\s,.!]*){2,}$/iu.test(shape) && /\bno\b/i.test(shape) && /\byes\b/i.test(shape) ? [...shape.matchAll(/(?<=\s)(?:no|yes)(?![\p{L}\p{N}])/giu)] : [];
  for (const found of ends) if (/^\s+[\p{L}\p{N}]/u.test(shape.slice(found.index + found[0].length))) cuts.push([found.index + found[0].length, found.index + found[0].length]);
  // "minus taro: 2 cs pita, 2 cs ribs": the no ends at the colon when amounts come after it.
  for (const found of shape.matchAll(/(?<=(?:^|[.;\n]\s*)(?:no|minus|without|w\/o|skip|hold(?: the)?|leave out|except)\s+[\p{L}'\u2019&-]+(?:\s[\p{L}'\u2019&-]+){0,3}\s?):\s*(?=[^.;\n]*(?<![\p{L}\p{N}])\d)/giu)) cuts.push([found.index, found.index + found[0].length]);
  // "pita instead of taro", "instead of taro can we get pita", "swap taro for pita": what they want and what they don't are two pieces.
  for (const found of shape.matchAll(/(?<=[\p{L}\p{N})]\s?)(?<!^\s*(?:so|but|and|please|pls|hi|hello|hey)\s?)(?<!(?<![\p{L}])(?:got|received|why|sent|gave|came|delivered|arrived|shipped)\s[^.;!?\n]{0,60})\s(?=instead of\s+\p{L})|(?<=(?:^|[.!;\n])\s*(?:(?:so|but|and|please|pls|hi|hello|hey)\s+)?instead of\s+(?:(?!(?:can|could|may|we|i|you|give|send|get|let|just|please|pls|do)\b)[\p{L}'\u2019&-]+\s){1,4})(?=(?:can|could|may|we|i|you|give|send|get|let|just|please|pls)\s)|(?<=(?<![\p{L}\p{N}])(?<!(?:don['\u2019]?t|not|never|no|won['\u2019]?t|can['\u2019]?t|cannot|without)\s(?:[\p{L}'\u2019]+\s){0,3})(?:swap|switch|replace|trade|change)\s+(?!(?:us|me|our|it|that|this|them|over|you|your|things|everything)\b)(?:(?!(?:for|with|to|and|or|out|in)\b)[\p{L}'\u2019&-]+\s){1,4})(?=(?:for|with|to)\s+\p{L})/giu)) cuts.push([found.index, found.index]);
  // "swap pita in for the taro", "swap in pita for taro": here the first one is what they want. "substitute taro with pita": the second.
  for (const found of shape.matchAll(/(?<=(?<![\p{L}\p{N}])(?<!(?:don['\u2019]?t|not|never|no|won['\u2019]?t|can['\u2019]?t|cannot|without)\s(?:[\p{L}'\u2019]+\s){0,3})(?:(?:swap|sub|substitute|switch|trade)\s+(?:in\s+(?:(?!(?:for|with|to|and|or|out|in)\b)[\p{L}'\u2019&-]+\s){1,4}|(?:(?!(?:for|with|to|and|or|out|in)\b)[\p{L}'\u2019&-]+\s){1,4}in\s)))(?=for\s+\p{L})|(?<=(?<![\p{L}\p{N}])(?<!(?:don['\u2019]?t|not|never|no|won['\u2019]?t|can['\u2019]?t|cannot|without)\s(?:[\p{L}'\u2019]+\s){0,3})(?:sub|substitute)\s+(?:(?!(?:for|with|to|and|or|out|in)\b)[\p{L}'\u2019&-]+\s){1,4})(?=with\s+\p{L})/giu)) cuts.push([found.index, found.index]);
  // "not taro but pita". Not "not just taro but pita", "not sure but pita maybe".
  for (const found of shape.matchAll(/(?<=(?:^|[.,;\n]\s*)(?:(?:we|i)\s+(?:want|need)\s+)?not\s+(?!(?:just|only|sure|urgent|a|an|too|very|so|bad|many|much|really|exactly|that|this|to|in|on|for|now|today|yet)\b)(?:(?!(?:for|with|to|and|or|but)\b)[\p{L}'\u2019&-]+\s){1,3})(?=but\s+\p{L})/giu)) cuts.push([found.index, found.index]);
  // "pita but please do not include taro", "pita but hold the taro", "pita please exclude taro"
  for (const found of shape.matchAll(/(?<=[\p{L}\p{N})])(?<!(?:^|\s)(?:so|but|and|please|pls|hi|hello|hey|all|any|anything|everything|nothing))\s+(?=(?:but\s+(?:(?:please|pls)\s+)?|(?:please|pls)\s+)(?:(?:do not|don['\u2019]?t)\s+(?:include|send|add|put|give|bring|want|need)|hold the|skip(?: the)?|leave out|omit|exclude|drop the)\s+(?!(?:it|them|this|that|these|those|any|anything|until|till|before|after|on|to|at)\b)\p{L}{3})/giu)) cuts.push([found.index, found.index + found[0].length]);
  // "last time taro this time pita", "do not include taro with my pita"
  for (const found of shape.matchAll(/(?<=(?<!\p{L})last (?:time|week|month|order)\s[^,.;!?\n]{2,60})\s(?=this (?:time|week|month|order)\s+\p{L})|(?<=(?<!\p{L})(?:don['\u2019]?t|do not) (?:include|send|put|add|bring)\s(?:(?!(?:with|and|or)\b)[\p{L}'\u2019&-]+\s){1,4})(?=with (?:my|our|this)\s+\p{L})/giu)) cuts.push([found.index, found.index]);
  for (const found of shape.matchAll(between)) cuts.push([found.index, found.index + found[0].length]);
  // "2x50lb rice 3x40lb chicken thighs" cuts before each amount after the first. "rice 2x50lb" on its own has nothing to cut.
  const packs = [...shape.matchAll(/(?<![\p{L}\d.])\d{1,3}\s?x\s?\d{1,3}(?:\.\d+)?\s?(?:lbs?|oz|kg|gal|ct|pc)(?=\s+\p{L}{3})/giu)];
  if (packs.length > 1 && /(?:^|[,;:.!?\n]|\b(?:need|want|send|get|order|me|us|please|pls|for|like))\s*$/i.test(shape.slice(0, packs[0]!.index))) for (const found of packs.slice(1)) if (/\p{L}{3}\s+$/u.test(shape.slice(0, found.index))) cuts.push([found.index, found.index]);

  // "1. rice 2. eggs"
  const numbered = [...shape.matchAll(/(?<![\p{L}\p{N}.,])\d{1,2}[.)]\s+(?=[\p{L}\d])/gu)];
  if (numbered.length > 1) for (const found of numbered) cuts.push([found.index, found.index]);

  // "5 cases bacon 2 cases romaine" cuts before each amount, "bacon 5 cases romaine 2 cases" after each one.
  let start = 0;
  for (const [from, to] of [...cuts.sort((a, b) => a[0] - b[0]), [shape.length, shape.length] as [number, number]]) {
    const amounts = [...shape.slice(start, from).matchAll(AMOUNT)].map((found) => [start + found.index, start + found.index + found[0].length] as const);
    if (amounts.length > 1) {
      const leads = !/[\p{L}\p{N}\uE000]/u.test(shape.slice(start, amounts[0]![0]).replace(LEAD_IN, ""));
      if (leads) for (const [at] of amounts.slice(1)) cuts.push([at, at]);
      else for (const [, at] of amounts.slice(0, -1)) cuts.push([at, at]);
    }
    const weights = amounts.length ? [] : [...shape.slice(start, from).matchAll(LEADING_WEIGHT)];
    const weightLeads = weights.length > 1 && !/[\p{L}\p{N}\uE000]/u.test(shape.slice(start, start + weights[0]!.index));
    if (weightLeads) for (const found of weights.slice(1)) cuts.push([start + found.index, start + found.index]);
    // "500 plates 500 forks 500 cups": only when every number in it counts a thing.
    const bare = amounts.length || weights.length ? [] : [...shape.slice(start, from).matchAll(BARE_AMOUNT)];
    if (bare.length > 1 && bare.length === (shape.slice(start, from).match(/\d+/g) ?? []).length && !/[\p{L}\p{N}\uE000]/u.test(shape.slice(start, start + bare[0]!.index).replace(LEAD_IN, ""))) for (const found of bare.slice(1)) cuts.push([start + found.index, start + found.index]);
    // "kale 2 taro 3 ginger 1": it opens with a thing and closes with a number.
    const trails = amounts.length || weights.length ? undefined : /^[^\d\uE000]*\p{L}{3}\s+\d{1,4}(?:\s+[^\d\uE000]*\p{L}{3}\s+\d{1,4})+(?=\s*[.!?]*\s*$)/u.exec(shape.slice(start, from));
    if (trails && bare.length + 1 === trails[0].match(/\d+/g)!.length && !/(?<!\p{L})(?:for|until|till|from|about|around|table|room|rm|size|apt|unit|bldg|suite|route|number|than|over|under|only|last|next|dec|jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|the|and|with|part|item)\s+\d/iu.test(trails[0])) for (const found of [...trails[0].matchAll(/\d+/g)].slice(0, -1)) cuts.push([start + found.index + found[0].length, start + found.index + found[0].length]);
    // "honeydew x2 taro x3", "taro qty 2 pita qty 3": the same, and the sign says which way it goes.
    if (/^[^\d\uE000]*\p{L}{3}/u.test(shape.slice(start, from))) {
      const signed = [...shape.slice(start, from).matchAll(/(?<=\p{L}{3}\s)(?:x\s?|qty\.?:?\s?|quantity:?\s)\d{1,4}(?![\p{L}\p{N}/.-]|\s?(?:x\s?\d|lbs?|oz|ct|kg|gal|ml|in)(?!\p{L}))/giu)];
      for (const found of signed) if (/^\s+(?!no\b|not\b|without\b|for\b|please\b|by\b|each\b|total\b|only\b|if\b|on\b|to\b|in\b|at\b|with\b|cases?\b)\p{L}{3}.*?(?:x\s?|qty\.?:?\s?|quantity:?\s)\d/iu.test(shape.slice(start + found.index + found[0].length, from))) cuts.push([start + found.index + found[0].length, start + found.index + found[0].length]);
    }
    // "butter 5 lb cheese 10 lb": each weight ends its item. "ribeye 12 oz steak 10 lb" is one.
    const after = amounts.length || weightLeads ? [] : [...shape.slice(start, from).matchAll(TRAILING_WEIGHT)];
    if (after.length > 1 && /^\s*$/.test(shape.slice(start + after.at(-1)!.index + after.at(-1)![0].length, from))) for (const found of after.slice(0, -1)) cuts.push([start + found.index + found[0].length, start + found.index + found[0].length]);
    start = Math.max(start, to);
  }

  const parts: string[] = [];
  let at = 0;
  for (const [from, to] of [...cuts.sort((a, b) => a[0] - b[0]), [text.length, text.length] as [number, number]]) {
    if (from < at) continue;
    const part = text.slice(at, from).trim();
    if (parts.length && ((/[\p{L}\p{N}]/u.test(part) && ONLY_AMOUNT.test(part) && !BARE_UNIT.test(part) && !/\d{4}/.test(part)) || (ONLY_STATE.test(part) && !ONLY_STATE.test(parts.at(-1)!)))) parts[parts.length - 1] += `, ${part}`;
    else if (/[\p{L}\p{N}]/u.test(part)) parts.push(part);
    at = to;
  }
  return parts;
}
