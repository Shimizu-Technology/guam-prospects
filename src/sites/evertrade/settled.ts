import { traitAt } from "./asked";
import type { Words } from "./heard";

/**
 * A search put one way before anything reads it. The same thing wanted and turned down is spelled alike, a no said once for
 * the whole order is said for each line, and a size that shares its unit has one of its own. What's sent is always as typed.
 */

/** Spellings of what the list prints, so "strawless" finds and refuses what "Straw-less" does. */
const SPELLED: [RegExp, string][] = [
  [/\bst[yi]r(?:o|a)?-? ?(?:ph?|f)(?:o|a)(?:a|o)?me?s?\b(?! ?board)/gi, "styrofoam"],
  [/\bst[yi]r(?:o|a)?-? ?(?:ph|f)oams?\b/gi, "styrofoam"],
  [/\balum\b\.?(?= )/gi, "aluminum"],
  [/(?<=\b(?:no|not|non|except|without|minus|w\/o|but|skip)(?: the| any| for)? )straw ?less\b/gi, "straw-less"],
  [/\bsipper lids? (?:with )?(?:no|not|without|w\/o|minus)(?: (?:a|the|any))? straws?(?! holes?)\b/gi, "straw-less sipper lids"],
  [/\b(?:no|non)[- ]straws? sipper lids?\b/gi, "straw-less sipper lids"],
  [/\bcellophane\b(?! (?:wrap|roll|film)s?\s*(?:$|[,.;]))/gi, "cello"],
  [/\b(?:hi|high)[- ]?ball\b/gi, "hi-ball"],
  [/\binter-?folded\b(?= napkins?)/gi, "interfold"],
  [/\bsee[- ]thr(?:u|ough)\b/gi, "clear"],
  [/\bheavyduty\b/gi, "heavy duty"],
  [/\bscotch ?brite?\b/gi, "scotch-brite"],
  [/\bnonstick\b/gi, "non-stick"],
  [/\b(paper|poly|cello|plastic)wrapped\b/gi, "$1 wrapped"],
  [/\b(paper|poly|cello|plastic)[- ]wrap(?:p?ers?|pings?|s)\b(?=\s*(?:$|[,.;!?)]|straws?|toothpicks?|chopsticks?))/gi, "$1 wrapped"],
];
/** "No holeless" is the lids with a hole. "Holeless" is the ones without. */
const HOLE = "hole[- ]?less|no[- ]holes?(?: ones?| kinds?)?";
const NO = "(?:no|not|non|without|w\\/o|with ?out|minus|except(?: for)?|excluding|avoid|skip|nothing|zero|sans|none)";
const SOFT = "(?:\\s+(?:please|pls|plz|thanks|thank you|thx|ok|okay|for (?:me|us)))*[\\s.!)]*";
/** Everything they asked for, said in a word or two. */
const EVERY = "(?:all(?: of (?:it|them|these|those|that|this)| (?:three|four|five|\\d|items?|things?|lines?|the above))?|both(?: of (?:them|these|those))?|every ?(?:thing|one)|each(?: one)?|(?:the )?(?:whole|entire) (?:order|thing|lot|list)|(?:for|on) (?:all|both|everything|each))";
const BE = "(?:[,:]?\\s+(?:(?:has|have|needs?|got|gotta|must|should|can|want(?:ed)?)(?: to)?(?: be)?|to be|is|are|be|in|made|come))*";

/** The traits a text is made of from end to end, "foam or plastic", or nothing when it says anything else. */
function traitsOnly(text: string): string[] | undefined {
  const all: string[] = [];
  let left = text.trim().toLowerCase();
  while (left) {
    const hit = traitAt(left);
    if (!hit) return undefined;
    all.push(left.slice(0, hit.length));
    left = left.slice(hit.length).replace(new RegExp(`^(?: (?:ones?|kinds?|stuff|products?|items?|material|type))?(?:\\s*(?:,|\\/|&)\\s*|\\s+(?:or|and|nor)\\s+|\\s+|$)(?:(?:${NO}|any)\\s+)*`), "");
  }
  return all.length ? all : undefined;
}
const wordsOf = (text: string) => text.toLowerCase().split(/[^a-z]+/).filter(Boolean);
/** The lines of an order: "12 oz cups", "9 inch plates". */
const LINES = /\s*(?:[,;\n]|\s(?:and|&|plus|\+)\s)\s*/i;

/** "12 oz cups, 9 inch plates, 9x9 boxes all non foam": the no is about every line. */
function forEachLine(text: string, words: Words): { text: string; each?: string[] } {
  const things = (said: string) => wordsOf(said).filter((word) => words.kind(word)).length;
  const spread = (typed: string, said: string, whole: boolean) => {
    const order = typed.replace(/^\s*(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening)|please|pls|need|we need|i need|can (?:i|we) (?:get|have|order))\b[\s,!.:]*)+/i, "");
    const traits = traitsOnly(said.replace(new RegExp(`${SOFT}$`, "i"), ""));
    const lines = order.split(LINES).filter((line) => /[a-z\d]/i.test(line));
    if (!traits || things(order) < 2 || (!whole && new RegExp(`\\b(?:${NO}|only|just|if|but|instead)\\b|n['’]t\\b`, "i").test(order))) return undefined;
    // "Plastic cups, forks not plastic": the cups are plastic, so the no is only about the forks.
    if (traits.some((one) => wordsOf(order).includes(one))) return undefined;
    // "Beer mugs, glass not plastic": the glass is what the mugs are made of.
    if (!whole && lines.some((line) => traitsOnly(line) || /^(?:real )?glass$/i.test(line.trim()))) return undefined;
    const no = traits.join(" or ");
    if (!lines.every((line) => things(line) === 1)) return { text: `${order.replace(/[\s,;.]+$/, "")}, all non ${traits.join(" or ")}`, each: traits };
    return { text: lines.map((line) => `${line.replace(/[\s.]+$/, "")} no ${no}`).join(", "), each: traits };
  };
  const tail = new RegExp(`^([\\s\\S]*?[a-z\\d″"])[\\s,;.(–—-]*(?:\\b(?:and|but|please|pls)\\s+)*(\\b${EVERY}${BE}[,:]?\\s+)?(?:\\b(?:and|but|that(?: are|['’]s| is)?|which are)\\s+)*\\b${NO}(?:[- ]+(?:any|the|a|an|made (?:of|from)|in))*[- ]+([a-z][a-z ,/&-]*?)${SOFT}$`, "i").exec(text);
  const free = new RegExp(`^([\\s\\S]*?[a-z\\d″"])[\\s,;.(–—-]*(?:\\b(?:and|but|please|pls)\\s+)*(\\b${EVERY}${BE}[,:]?\\s+)([a-z]+)[- ]free${SOFT}$`, "i").exec(text);
  for (const hit of [tail, free]) if (hit) {
    const next = spread(hit[1]!, hit[3]!, Boolean(hit[2]));
    if (next) return next;
  }
  // "No foam: 12 oz cups, 9 inch plates", "all foam free: 12 oz cups, 9 inch plates".
  const head = new RegExp(`^(?:(?:hi|hello|hey|please|pls|need|we need|i need)[\\s,]+)*(?:${EVERY}${BE}[,:]?\\s+)?${NO}[- ]+(?:any )?([a-z][a-z ,/&]*?)(?: (?:please|pls|on this order|for (?:all|any|everything)(?: of (?:it|them|these))?|at all|products|stuff))*\\s*[:–—-]\\s+([\\s\\S]+)$`, "i").exec(text);
  const lead = new RegExp(`^(?:${EVERY}${BE}[,:]?\\s+)([a-z]+)[- ]free\\s*[:–—-]\\s+([\\s\\S]+)$`, "i").exec(text);
  for (const hit of [head, lead]) if (hit) {
    const next = spread(hit[2]!, hit[1]!, true);
    if (next) return next;
  }
  return { text };
}

const PART = "(?:full|half|quarter|third|(?:1\\/[23469]|2\\/3|½|⅓|⅔|¼|⅙|⅑))(?:[- ]sized?)?";
const UNIT = "oz|ounces?|inch(?:es)?|in|gal(?:lons?)?|mm|″|\"";
const NUMBER = "\\d+(?:\\.\\d+)?";

export interface Settled {
  text: string;
  /** Turned down for every line of an order: "foam". */
  each?: string[];
  /** What was put another way, and how they typed it, so a line's heading keeps their words. */
  swaps?: [put: string, typed: string][];
  /** Sizes turned down together, for a line's heading: "no 1/3" is really "no 1/3 or 1/4". */
  joined?: [string, string][];
  /** Codes turned down beside something else: "no 88122, half pan". */
  gone?: string[];
  /** All of it is turned down, so nothing is shown: "86 list: forks, spoons". */
  nothing?: boolean;
}
/** What's off today, off the menu or cancelled: a no on everything after it. */
const OFF = /^\s*(?:(?:the|our|todays?|today['’]s|this week['’]?s) )*(?:86(?:['’]?e?d)?(?: list| items?| today)?|banned(?: items?| list)?|(?:cancel(?:l?ed)?|discontinued|deleted?|removed?|refused|unwanted|declined|not wanted|not needed|off)(?: items?| list)|(?:do not|don['’]?t|dont) (?:send|order|buy|need|want)(?: list)?|not (?:this (?:week|time|order|month)|today|now|needed|ordering))\s*[:=–—-]\s*/i;
/** "Not today", "is a no this week": said after the thing it's about. */
const NOT_NOW = /\b(?:(?:is|are|['’]s|['’]re) )?(?:(?:a |an )?no(?: go)? (?:for )?(?:this (?:week|time|order|month)|today|now)|not (?:for )?(?:this (?:week|time|order|month)|today|now|right now)|not needed (?:this (?:week|time)|today))(?=\s*(?:$|[,.;\n)]|\b(?:and|but|just|only)\b))/i;
/** One line of an order at a time, and what's off this time is a plain no: "forks not today, 2 cs spoons" is "no forks, 2 cs spoons". */
function notToday(text: string, words: Words): string {
  // "Not today, tomorrow" is still an order.
  if (!NOT_NOW.test(text) || /\b(?:today|now)[,.;]? (?:but |just )?(?:by |for |on )?(?:tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day|next|later)\b/i.test(text)) return text;
  return text
    .split(/([,.;\n]\s*(?:(?:and|but) )?|\s+(?:but|just|only)\s+)/i)
    .map((line) => {
      const hit = NOT_NOW.exec(line);
      if (!hit) return line;
      const before = line.slice(0, hit.index).trim();
      const after = line.slice(hit.index + hit[0].length);
      const names = before.split(/\s+(?:and|&|or)\s+/i);
      return wordsOf(before).some((word) => words.kind(word)) && !/\b(?:no|not|only)\b|n['’]t\b|\?/i.test(before) ? names.map((name) => `no ${name.replace(/^(?:the|any|some|more|and) /i, "")}`).join(", ") + after : line;
    })
    .join("");
}
/** "Last time we got white napkins, this time brown": brown napkins. The second half says what's new, and the first says what it is. */
function thisTime(text: string, words: Words): string {
  const hit = /^\s*(?:last (?:time|week|month|order)|before|previously|usually|normally|we usually|we normally)\b[,:]?\s*(?:(?:we|i|you(?: guys)?|they|it) (?:got|had|ordered|get|order|bought|sent|was|were|used|took|did)(?: us| me)? )?([^,;.\n]+?)\s*[,;.]\s*(?:(?:and|but|so) )?(?:this (?:time|week|month|order)|now|today)\b[,:]?\s*(?:(?:we|i)(?:['’]d| would| will|['’]ll)? (?:want|need|like|take|get)(?: it| them)?(?: in)? |(?:make|do) (?:it|them|that) |in )?([^,;.\n]+?)[\s.!]*$/i.exec(text);
  if (!hit) return text;
  const [, first, second] = hit as unknown as [string, string, string];
  if (/\b(?:no|not|same|again|without)\b|n['’]t\b/i.test(second) || wordsOf(second).some((word) => words.kind(word))) return text;
  const at = [...first.matchAll(/[a-z]+(?:['’-][a-z]+)*/gi)].filter((one) => words.kind(one[0].toLowerCase()));
  const thing = at.at(-1)?.[0];
  if (!thing || at.length !== 1 || !(traitsOnly(second.replace(/ (?:ones?|kind|instead|please|pls)\b/gi, "")) ?? /^\d+(?:\.\d+)? ?(?:oz|ounces?|inch(?:es)?|in|mm|gal(?:lons?)?|″|")$/i.test(second))) return text;
  // The kind keeps the name in front of it: "trash bags", "hotel pans".
  const name = /\b(?:trash|garbage|paper|t-shirt|steam table|hotel|to-go|portion|cocktail|dinner|beverage|toilet|tongue|wooden)(?= [a-z]+$)/i.exec(first.slice(0, at[0]!.index + thing.length));
  const kept = name && !(traitAt(name[0]) && traitsOnly(second.replace(/ .*/, ""))) ? `${name[0]} ` : "";
  return `${second.replace(/ (?:ones?|kind|instead|please|pls)\b/gi, "").trim()} ${kept}${thing}`;
}
export function settled(typed: string, words: Words): Settled {
  if (typed.length > 3000) return { text: typed };
  const swaps: [string, string][] = [];
  const swap = (was: string, put: string) => {
    if (was.toLowerCase() === put.toLowerCase()) return was;
    swaps.push([put, was]);
    return put;
  };
  let text = SPELLED.reduce((all, [slip, right]) => all.replace(slip, (was: string, one: unknown) => swap(was, typeof one === "string" ? right.replace("$1", one) : right)), typed);
  // "No paper wrapped straws": straws, and only their wrapping is turned down.
  text = text.replace(/\b(no|not|without|except) (?:the |any )?((?:paper|poly|cello|plastic|individually) wrapped) (straws?|stirrers?|toothpicks?|chopsticks?|cutlery|utensils?|forks?|spoons?|napkins?)\b/gi, (all, _no: string, wrap: string, thing: string, at: number) => (words.kind(wordsOf(text.slice(0, at)).at(-1) ?? "") ? all : `${thing} no ${wrap}`));
  text = text.replace(/\b(?:without|w\/o|minus) (?:a |the |any )?wrapp(?:ers?|ings?)\b/gi, "not wrapped").replace(/\b(no|not|except|without|minus) ((?:the |any )?)straw-less sippers?(?: (?:lids?|ones?|kinds?))?\b/gi, "$1 $2straw-less").replace(/\bno (?:the |any )?(?=straw-less\b(?! (?:sipper )?lids?))/gi, "not ");
  // Both the pads and the foil print it as "heavy duty".
  if (/\b(?:pads?|foil|scourers?)\b/i.test(text)) text = text.replace(/\bheavy\b(?![ -]?(?:duty|weight))/gi, "heavy duty");
  if (OFF.test(text)) return { text, nothing: true };
  text = thisTime(notToday(text, words), words);
  // "No holeless ones", "except the no hole ones": the ones that have a hole.
  text = text.replace(new RegExp(`\\b${NO}(?: (?:the|any|a))* (?:${HOLE})(?=\\s*(?:$|[,.;!?)]|ones?|please|lids?))`, "gi"), "with a hole").replace(/\bhole[- ]?less\b/gi, "no hole");
  // "Lids but no holes", "SJ91 but not SJ93".
  text = text.replace(/,? \bbut (?=(?:no|not|without)\b)/gi, (all, at: number) => (/\d\S*$/.test(text.slice(0, at)) || /\b(?:lids?|pans?)$/i.test(text.slice(0, at)) ? " " : all));
  // "8, 12 and 16 oz" already reads right. "8 12 and 16 oz paper cups": every number there is so many ounces.
  text = text.replace(new RegExp(`(?<![\\w.#/″"-])((?:${NUMBER}(?:,? | ?, ?| ?\\/ ?)){1,5})(and |or |& ?|, ?and |, ?or )(${NUMBER}) ?(${UNIT})(?![a-z])`, "gi"), (all, before: string, _join: string, last: string, unit: string) => (/^\S+ $/.test(before) || (/^o/i.test(unit) && !/\d \d/.test(before)) ? all : swap(all, `${(before.match(/\d+(?:\.\d+)?/g) ?? []).map((n) => `${n} ${unit}`).join(" or ")} or ${last} ${unit}`)));
  text = text.replace(new RegExp(`(?<![\\w.#/″"-]|\\bfor )((?:${NUMBER}(?:,? | ?, ?| ?\\/ ?)){2,5}${NUMBER}) ?(oz|ounces?|gal(?:lons?)?)(?![a-z])`, "gi"), (all, list: string, unit: string) => {
    const sizes = list.match(/\d+(?:\.\d+)?/g) ?? [];
    return sizes.every((n, i) => !i || Number(sizes[i - 1]) < Number(n)) ? swap(all, `${sizes.slice(0, -1).map((n) => `${n} ${unit}`).join(" or ")} or ${sizes.at(-1)} ${unit}`) : all;
  });
  // "No full size or half": neither.
  const joined: [string, string][] = [];
  text = text.replace(new RegExp(`\\b(no|not|without|except|minus) ((?:the |any )?)(${PART}|${NUMBER} ?(?:${UNIT}))((?:(?:\\s*,\\s*|\\s+)?(?:(?:or|nor|and|&)\\s+)?(?:(?:no|not|any)\\s+)?(?:${PART}|${NUMBER} ?(?:${UNIT})))+)(?![\\w/])`, "gi"), (all, no: string, _the: string, first: string, rest: string) => {
    if (!/\b(?:or|nor|and|&)\b|&/i.test(rest)) return all;
    const others = rest.match(new RegExp(`${PART}|${NUMBER} ?(?:${UNIT})`, "gi")) ?? [];
    joined.push([`${no} ${first}`, `${no} ${[first, ...others].join(" or ")}`]);
    return [first, ...others].map((one) => `${no} ${one}`).join(" ");
  });
  // "Black garbage bags 45": what they hold.
  text = text.replace(/\b((?:trash|garbage|rubbish|can) (?:bags?|liners?)(?: (?:in )?(?:black|clear|white|natural))?),? (12|13|15|16|33|44|45|55|56|60)(?=\s*(?:$|[,.;!?\n]))/gi, "$1 $2 gal");
  // "9x9 bagasse only": a box, and only that.
  text = text.replace(/^((?:just |only )?)(\d+(?:\.\d+)? ?x ?\d+(?:\.\d+)?)? ?(bagasse|foam|styrofoam|plastic|clear plastic) ?(\d+(?:\.\d+)? ?x ?\d+(?:\.\d+)?)?((?: only| please| pls)*)$/i, (all, before: string, one = "", stuff: string, two = "", after = "") => ((one || two) && /only|just/i.test(before + after) ? `${one || two} boxes ${stuff} only` : all));
  // "No 88122, half pan 6″": beside something else, no and one of the codes here is a no.
  const coded = codesOut(text, words);
  const order = forEachLine(coded.text, words);
  return { text: order.text, ...(coded.gone && { gone: coded.gone }), ...(swaps.length && { swaps }), ...(joined.length && { joined }), ...(order.each && { each: order.each }) };
}
/** A code turned down beside the rest of an order is taken out of it, where nothing can take it for "number 88122". */
function codesOut(text: string, words: Words): { text: string; gone?: string[] } {
  const gone: string[] = [];
  const isCode = (one: string) => /\d/.test(one) && one.length > 3 && words.code(one);
  const rest = text.replace(/(^|[,;.\n]\s*|(?<!\b(?:item|items|code|codes|part|parts|model|cat|catalog|stock|style|product|sku|ref|order|pan|box))\s)(?:(?:and|but|please|pls) )*(?:no|not|skip|without|minus|except|cancel|drop)(?!\.) (?:the |any |more )?([a-z\d][\w-]*\d[\w-]*(?:(?:\s*,\s*|\s+)(?:or|nor|and)\s+(?:no |not )?[a-z\d][\w-]*\d[\w-]*)*)(?=\s*(?:$|[,;.\n)]|please|pls|thanks))/gi, (all, before: string, list: string) => {
    const codes = list.split(/(?:\s*,\s*|\s+)(?:or|nor|and)\s+(?:no |not )?/i);
    if (!codes.every(isCode)) return all;
    gone.push(...codes);
    return before.trim() ? before : "";
  });
  if (!gone.length) return { text };
  const left = rest.replace(/^[\s,;.]+|[\s,;.]+$/g, "").replace(/([,;])\s*(?=[,;])/g, "");
  return /[a-z\d]{3}/i.test(left.replace(/\b(?:hi|hello|please|pls|thanks|thank you|need|want|order|the|we|i)\b/gi, "")) ? { text: left, gone } : { text };
}
