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
  [/\b(?:hi|high)[- ]?ball(?=s?\b)/gi, "hi-ball"],
  [/\binter-?folded\b(?= napkins?)/gi, "interfold"],
  [/\bsee[- ]thr(?:u|ough)\b/gi, "clear"],
  [/\bheavyduty\b/gi, "heavy duty"],
  [/\b(?:tnx|thnx|thanx|tks)\b/gi, "thanks"],
  [/\bstemware\b/gi, "stemmed glasses"],
  [/\b(?:long|tall|short)[- ]stem(?:med)?\b/gi, "stemmed"],
  [/\bscotch ?brite?\b/gi, "scotch-brite"],
  [/\bnonstick\b/gi, "non-stick"],
  [/\b(paper|poly|cello|plastic)wrapped\b/gi, "$1 wrapped"],
  [/\b(paper|poly|cello|plastic)[- ]wrap(?:p?ers?|pings?|s)\b(?=\s*(?:$|[,.;!?)]|straws?|toothpicks?|chopsticks?))/gi, "$1 wrapped"],
];
/** "No holeless" is the lids with a hole. "Holeless" is the ones without. */
const HOLE = "hole[- ]?less|no[- ]holes?(?: ones?| kinds?)?";
const NO = "(?:no|not|non|without|w\\/o|with ?out|minus|except(?: for)?|excluding|avoid|skip|nothing|zero|sans|none of (?:it|them|these|those|this)|none)";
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
    // "12 oz cups 9 inch plates" has no commas, and each plural ends a line.
    const apart = (line: string) => {
      const out: string[] = [""];
      for (const word of line.trim().split(/\s+/)) {
        const before = out.at(-1)!.trim().split(/\s+/).at(-1)!;
        if (/[a-z]s$/i.test(before) && words.kind(before.toLowerCase()) && !/^(?:with|w\/|for|no|not|in|of|and|or|only)$/i.test(word) && things(out.at(-1)!) && line.trim().split(/\s+/).length > 2) out.push(word);
        else out[out.length - 1] += ` ${word}`;
      }
      return out.map((one) => one.trim());
    };
    const lines = order.split(LINES).filter((line) => /[a-z\d]/i.test(line)).flatMap((line) => (things(line) > 1 ? apart(line) : [line]));
    if (!traits || things(order) < 2 || (!whole && new RegExp(`\\b(?:${NO}|only|just|if|but|instead)\\b|n['’]t\\b`, "i").test(order))) return undefined;
    // "Plastic cups, forks not plastic": the cups are plastic, so the no is only about the forks.
    if (traits.some((one) => wordsOf(order).includes(one))) return undefined;
    // "Beer mugs, glass not plastic": the glass is what the mugs are made of.
    if (!whole && lines.some((line) => traitsOnly(line) || /^(?:real )?glass$/i.test(line.trim()))) return undefined;
    const no = traits.join(" or ");
    // "Film wrap" is one thing said in two words.
    const single = (line: string) => things(line) === 1 || (things(line) === 2 && /^[a-z]+ [a-z]+$/i.test(line.trim()));
    if (!lines.every(single) && !whole) return undefined;
    if (!lines.every(single)) return { text: `${order.replace(/[\s,;.]+$/, "")}, all non ${traits.join(" or ")}`, each: traits };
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
  /** What goes when something else comes in its place: "swap in gloves for the napkins". */
  instead?: string[];
  /** Each thing one no was carried over, for the heading: "foam cups", "paper cups". */
  off?: string[];
  /** Where a new line of the order starts after a no: "no black lids, 12 oz cups". */
  lines?: string[];
  /** Turned down, and never on this list: "SJ91, no milk". */
  aside?: string;
  /** "How come there's no tongs": what they want, and a question about it. */
  asks?: boolean;
  /** All of it is turned down, so nothing is shown: "86 list: forks, spoons". */
  nothing?: boolean;
}
const COUNTED = /^(?:(?:the|our|my|your|those|these|some|any|a|an) )*(?:\d+ (?:cs|cases?|bx|boxes|packs?|cartons?|ctns?|dozen|dz)(?: of)? )?(?:(?:the|our|my|those|these) )*/i;
/** What's off today, off the menu or cancelled: a no on everything after it. */
const OFF = /^\s*(?:(?:the|our|todays?|today['’]s|this week['’]?s) )*(?:86(?:['’]?e?d)?(?: list| items?| today)?|banned(?: items?| list)?|(?:cancel(?:l?ed)?|discontinued|deleted?|removed?|refused|unwanted|declined|not wanted|not needed|off)(?: items?| list)|(?:do not|don['’]?t|dont) (?:send|order|buy|need|want)(?: list)?|not (?:this (?:week|time|order|month)|today|now|needed|ordering))\s*[:=–—-]\s*/i;
/** "Not today", "is a no this week": said after the thing it's about. */
const NOT_NOW = /\b(?:(?:is|are|['’]s|['’]re) )?(?:(?:a |an )?no(?: go)? (?:for )?(?:this (?:week|time|order|month)|today|now)|not (?:for )?(?:this (?:week|time|order|month)|today|now|right now)|not needed (?:this (?:week|time)|today))(?=\s*(?:$|[,.;\n)]|\b(?:and|but|just|only)\b))/i;
/** One line of an order at a time, and what's off this time is a plain no: "forks not today, 2 cs spoons" is "no forks, 2 cs spoons". */
function notToday(text: string, words: Words, instead: string[]): string {
  // "Not today, tomorrow" is still an order.
  if (!NOT_NOW.test(text) || /\b(?:today|now)[,.;]? (?:but |just )?(?:by |for |on )?(?:tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day|next|later)\b/i.test(text)) return text;
  const off: string[] = [];
  const left = text
    .split(/(?:[,.;\n]\s*(?:(?:and|but) )?|\s+(?:but|just|only)\s+)/i)
    .filter((line) => {
      const hit = NOT_NOW.exec(line);
      if (!hit) return /[a-z\d]/i.test(line);
      const before = line.slice(0, hit.index).trim();
      if (!oursIn(before, words) || /\b(?:no|not|only)\b|n['’]t\b|\?/i.test(before) || /[a-z\d]/i.test(line.slice(hit.index + hit[0].length))) return true;
      off.push(...before.split(/\s+(?:and|&|or)\s+/i).map((name) => name.replace(COUNTED, "")));
      return false;
    });
  // With nothing else in the order, there's nothing to show.
  if (!off.length) return text;
  if (!left.length) return `no ${off.join(", no ")}`;
  instead.push(...off);
  return left.join(", ");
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
const ASKED_TO = "(?:(?:hi|hello|hey|please|pls|plz|can you|could you|can we|could we|i want to|we want to|i['’]d like to|we['’]d like to|let['’]?s|just|and|but|ok|okay|so|then)[ ,]+)*";
const SWAP = "(?:swap|sub|substitute|switch|trade|exchange|change|replace)";
const POLITELY = "(?:[ ,]+(?:please|pls|plz|thanks|thank you|instead|this time|this week|now))*";
/** Each way to say one thing goes and another comes, and which of the two is said first. */
const SWAPS: [RegExp, "comes" | "goes"][] = [
  [new RegExp(`^${ASKED_TO}(?:swap|sub|substitute|switch|trade|put) in (.+?) (?:for|instead of|in place of) (.+?)${POLITELY}$`, "i"), "comes"],
  [new RegExp(`^${ASKED_TO}(?:swap|sub|substitute|switch|trade|put) (.+?) in (?:for|instead of|in place of) (.+?)${POLITELY}$`, "i"), "comes"],
  [new RegExp(`^${ASKED_TO}(?:sub|substitute) (.+?) for (.+?)${POLITELY}$`, "i"), "comes"],
  [new RegExp(`^${ASKED_TO}${SWAP} (?:out )?(.+?) (?:with|to|into|by) (.+?)${POLITELY}$`, "i"), "goes"],
  [new RegExp(`^${ASKED_TO}(?:swap|switch|trade|exchange|change|replace) (?:out )?(.+?) for (.+?)${POLITELY}$`, "i"), "goes"],
  [new RegExp(`^${ASKED_TO}(?:(?:we|i) (?:want|need) )?not (?!(?:just|only|sure)\\b)(.+?),? but (.+?)${POLITELY}$`, "i"), "goes"],
];
/** "Swap in gloves for the napkins", "not napkins but gloves", "already have napkins, looking for gloves": gloves, and no napkins. */
const oursIn = (said: string, words: Words) => words.code(said) || wordsOf(said).some((word) => words.kind(word)) || words.names(said);
function swapped(text: string, words: Words, instead: string[]): string {
  const ours = (said: string) => oursIn(said, words);
  const bare = (said: string) => said.replace(COUNTED, "").trim();
  const put = (goes: string, comes: string) => {
    if (ours(bare(goes))) instead.push(bare(goes));
    return comes.replace(/^(?:the|our|my|some) /i, "");
  };
  const clean = (...said: string[]) => !/^(?:us|me|it|them|this|that|everything|all)\b/i.test(said[1] ?? "") && said.every((one) => one.length < 60 && !/\b(?:no|not|never|or|for|with|same|again|without)\b|n['’]t\b/i.test(one)) && ours(bare(said[0]!));
  // One order line at a time, so what's around the swap stays as it is.
  let next = text
    .split(/([,;.\n]\s*(?=\D|\d+ ))/)
    .map((line) => {
      for (const [pattern, first] of SWAPS) {
        const hit = pattern.exec(line);
        if (!hit) continue;
        const [comes, goes] = first === "comes" ? [hit[1]!, hit[2]!] : [hit[2]!, hit[1]!];
        return clean(comes, goes) ? put(goes, comes) : line;
      }
      return line;
    })
    .join("");
  // "Already have napkins. Looking for gloves", "returning 2 cs napkins, need gloves".
  next = next.replace(new RegExp(`^${ASKED_TO}(?:(?:(?:we|i)(?:['’]ve)? )?(?:already|still) (?:have|got|has)(?: (?:plenty|enough|lots|a lot)(?: of)?)?|(?:(?:we|i)(?:['’]re|['’]m| are| am)? )?(?:returning|sending back|bringing back)) ([^,;.\\n]+?)[,;.]\\s*(?:(?:but|so|and|now|just|we|i|am|are|['’]re|['’]m) ?)*(?:looking for|need|want|get|send)(?: us| me)? ([^\\n]+?)[\\s.]*$`, "i"), (all, goes: string, comes: string) => (clean(comes.split(",")[0]!, goes) ? put(goes, comes) : all));
  // "Last time 2 cs napkins, this time gloves", "napkins last time, gloves this time".
  const THEN = "(?:last (?:time|week|month|order)|before|previously)";
  const NOW_ = "(?:this (?:time|week|month|order)|now|today)";
  const GOT = "(?:,? ?(?:(?:it|that) was|(?:we|i|you)? ?(?:got|had|ordered|bought|sent)(?: us)?))?";
  for (const pattern of [new RegExp(`^${ASKED_TO}${THEN}${GOT},? ([^,;.\\n]+?)[,;.] *(?:(?:but|so|and) )?${NOW_},? (?:(?:we|i) )?(?:(?:need|want|send|get|just|only|do) )*([^,;\\n]+?)[\\s.]*$`, "i"), new RegExp(`^${ASKED_TO}([^,;.\\n]+?) ${THEN}[,;.] *(?:(?:but|so|and) )?([^,;\\n]+?) ${NOW_}[\\s.]*$`, "i")]) next = next.replace(pattern, (all, goes: string, comes: string) => (clean(comes, goes) && ours(bare(goes)) ? put(goes, comes) : all));
  // "2 cs napkins, scratch the napkins, get gloves instead".
  next = next.replace(/^([^\n]*?)[,;.]\s*(?:(?:actually|no|sorry|wait|and|but)[ ,]+)*(?:scratch|cancel|forget|nix|drop|skip|scrap|kill|never ?mind) (?:the |that |those )?([^,;.\n]+?)[,;.]\s*(?:(?:and|but|just|please) )*(?:get|send|give|do|make it|need|want)(?: us| me)? ([^,;.\n]+?) instead[\s.]*$/i, (all, before: string, goes: string, comes: string) => {
    if (!clean(comes, goes)) return all;
    const kept = before.split(/\s*[,;]\s*/).filter((line) => !wordsOf(bare(goes)).every((word) => wordsOf(line).includes(word)) && line.trim());
    return [...kept, put(goes, comes)].join(", ");
  });
  return next;
}
/** "Why is there no tongs", "you don't have any tongs?": asked of a thing they want. */
const NONE_THERE = /^\s*(?:(?:hi|hello|hey|so|wait)[ ,]+)*(?:(?:why|how come)(?: is| are|['’]s)?(?: there(?:['’]?s| is| are)?| (?:do |are )?(?:you|u|yall|y['’]all)(?: guys)?(?: have| got| carry| sell)?)? no|(?:why|how come) (?:(?:do|does) ?n['’]?t|dont|do not) (?:you|u)(?: guys)? (?:have|carry|sell)(?: any)?|(?:why|how come) (?:you|u)(?: guys)? (?:don['’]?t|do not) (?:have|carry|sell)(?: any)?|(?:you|u|yall|y['’]all)(?: guys)? (?:(?:have|got|carry|sell) no|(?:don['’]?t|do not) (?:have|carry|sell)(?: any)?)(?=.*\?))\s+(?:more )?([^?\n]+?)\s*(?:on the list|here|anymore|online)?\s*[?.!]*\s*$/i;
/** Said beside an order, and nothing to look for: "don't be late", "4 da weekend". */
const BESIDE: [RegExp, string][] = [
  [/[,.;]?\s*(?:and )?(?:please |pls )?(?:do not|don['’]?t) be late\b(?: (?:please|pls))?/gi, ""],
  [/(?:\s+fresh)?[,;]?\s*(?:always |only )?(?:fresh[,;]? )?(?:never|not) frozen\b/gi, ""],
  [/\s+(?:4|for) (?:da|the|this|dis) (?:weekend|wkend|wknd|party|fiesta)\b/gi, ""],
  [/\bneed sum\b/gi, "need some"],
  [/(?<=[a-z]) n (?=[a-z\d])/gi, " and "],
];
/** "Napkins but please do not include gloves": the same as "no gloves". */
const LEAVE_OUT = /[,;]?\s*\b(?:but |and )?(?:(?:please|pls|plz|kindly)[, ]+)?(?:(?:do not|don['’]?t) (?:(?:please|pls) )?(?:include|add|send|give (?:me|us)|put in|mix in|throw in)(?: (?:me|us))?|(?<=(?:but|and|please|pls) )(?:exclude|leave (?:off|out)|hold(?= the (?!order|rest|delivery|line|door)[a-z\d]))(?![^\n]*\b(?:till|until|for|by|at)\b))(?: (?:any|the))?\s+(?=[a-z\d])/gi;
/** "We don't have any more napkins, can we get 3 cases": out of them, and ordering more. */
const RESTOCK = /^\s*(?:(?:hi|hello|hey|so|ok)[ ,!.]+)*(?:(?:we|i)(?: are|['’]?re| am|['’]?m)? )?(?:(?:all |completely |totally |just )?(?:do not|don['’]?t) have (?:any(?: more)?|anymore|no more)|(?:have|got) no more|(?:have|got) no|(?:all |just )?(?:ran |run |running )?out of|no more)(?: of)? (?:the |our )?([^,;.?!\n]+?)(?: left| anymore)?[,;.!]?\s+(?:(?:so|and|please|pls) )*(?:(?:can|could|may) (?:we|i|you)(?: please)? (?:get|have|order|send|bring|do)(?: us| me)?|(?:we |i )?(?:need|want)|(?:please |pls )?send(?: us| me)?)(?: (?:another|more|some))?(?: (\d+ ?(?:cs|cases?|bx|boxes|packs?|cartons?|ctns?|dozen|dz|sleeves?|rolls?)?))?(?: more)?(?: of (?:them|those|it))?(?: (?:please|pls|thanks))*[\s.?!]*$/i;
/** Other ways of saying no: no room for it, somebody else brings it, crossed off with an x, or carried on by "or any". */
const ALSO_NO: [RegExp, string][] = [
  [/\b(?:(?:(?:we|i)(?: are|['’]?re| am|['’]?m)? )?(?:out of|short on|have no(?: more)?|got no(?: more)?|(?:do not|don['’]?t) have(?: any| the)?|no)) (?:space|room|storage)(?: left)? for (?:the |any |more )?(?=[a-z\d])/gi, "no "],
  [/\b(?:(?:my|our|the|an) ?other (?:guy|lady|supplier|vendor|distributor|store|place|company)|(?:my|our|another) (?:guy|supplier|vendor|distributor))(?: already)? (?:brings?|has|does|supplies|covers|handles|sends|delivers|is bringing|gets)(?: us| me)? (?:the |our |my )?(?=[a-z\d])(?!(?:better|cheaper|lower|good|more|it|them|that|this|these|a|on|every|same)\b)/gi, "no "],
  [/\((?:x|minus) (?=[a-z\d][^()]*\))([^()]*)\)/gi, "no $1"],
  [/(?<=\b(?:no|not|without|except) [^,;.\n]{2,40}?)[ ,]+(?:or|nor|and) any(?:thing)?(?: (?:other|else|more))?(?: (?:with|made (?:of|from|with)|in))?(?: any)? (?=[a-z\d])/gi, " or "],
];
/** A no to one thing, up to where the sentence turns: "no foam cups or paper cups, just clear cups". */
const TURNED_DOWN = /(?<!\b(?:if|why|say|says|said|there['’]?s|there is|there are|have|has|got) )(?<![\w'’-])(?:(?:we |i |they )?(?:(?:do not|don['’]?t|does not|doesn['’]?t) (?:really )?(?:need|want|use|like|send|order|get|bring|include|give)|(?:would not|wouldn['’]?t|will not|won['’]?t) (?:need|want|take))(?: (?:us|me))?|no|not|without|w\/o|with ?out|except(?:ing)?(?: for)?|excluding|exclude|skip|avoid|minus|omit|cancel|drop|leave out|other than)(?: (?:any|the|those|these|more))? (?!(?:than|sure|only|just|more|less|need|rush|problem|hurry|worries|later|matter|too|so|that|this|if|until|before|after|over|under|bigger|smaller|larger|to)\b)/gi;
/** Where the no stops and something wanted starts. */
const NEW_WISH = /^(?:(?:but|and|so|or|then|,)? ?)*(?:what about|how about|thanks|thank|thx|ok|okay|just|only|need|want|get|send|give|order|bring|looking|i|we|i['’]?(?:d|ll|m)|we['’]?(?:d|ll|re)|also|plus|instead|please|pls|can|could|do|are|is|yes|rather|give|make|use|take|try|show|if|because|cause|cuz|since|for|with|but|have|has|\d+ ?(?:cs|cases?|ctns?|cartons?|bx|boxes|dz|doz|dozens?|packs?|pks?|rolls?|sleeves?|pcs?|pieces?|ea|each|x)|x ?\d+|a (?:case|box|couple|few|dozen)|some|(?:one|two|three|four|five|six|ten) (?:cs|cases?|boxes|packs?|dozen|rolls?|sleeves?))\b/i;
const SIZED = /^\d[\d./½¼¾ x×-]*\s?(?:oz|ounces?|gal(?:lons?)?|inch(?:es)?|in|mm|qt|″|")(?![a-z])/i;
/** "No foam cups or paper cups" is no foam cups and no paper cups. The no goes on through every "or", "and" and comma. */
function carried(text: string, words: Words, off: string[], lines: string[]): string {
  // "Glass" alone is what it's made of.
  const noun = (said: string) => (/^glass$/i.test(said.trim()) ? undefined : /\b(?:toilet|parchment|deli|wax|butcher|tissue) paper$/i.test(said.trim()) ? "paper" : wordsOf(said).reverse().find((word) => words.kind(word)));
  let out = "";
  let from = 0;
  for (const lead of text.matchAll(TURNED_DOWN)) {
    if (lead.index < from) continue;
    const start = lead.index + lead[0].length;
    const refused: string[] = [];
    let at = start;
    let end = start;
    let comma = false;
    let or = false;
    const ahead = /[^;.:\n]*$/.exec(text.slice(0, lead.index))![0];
    const onLine = Boolean(noun(/[^,]*$/.exec(ahead)![0]));
    // A new line of the order starts here, and the no stays behind.
    const starts = (said: string) => lines.push(said.trim());
    // "16 oz cups and no dome lids and napkins": the ands go down the order.
    const listed = Boolean(noun(ahead)) && /(?:\band|&)\s*$/i.test(ahead);
    for (;;) {
      const next = /^(.*?)(?=\s*(?:[,.;:!?()\n]|$)|\s+(?:or|nor|and|but|just|only|also|plus|instead|please|pls|thanks|we|i|need|want|for|if|because)\b|\s*&|\s+[-–—]\s)/i.exec(text.slice(at))?.[1] ?? "";
      if (refused.length && !or && /^\S.* (?:with|w\/) /i.test(next) && !/\b(?:no|not|without|except)\b/i.test(next)) starts(next);
      if (!next.trim() || /\b(?:no|not|with|without|except|w\/)\b/i.test(next)) break;
      // "No foam cups, nuke the toothpicks": a word that isn't a thing, and a sentence of its own.
      if (refused.length && /^\s*(?!of|all|any|both)[a-z]+ (?:the|those|that|these|my|our) /i.test(next)) break;
      // "No forks, tongs instead": the tongs are what they'd like.
      if (refused.length && /^\s*(?:instead|only)\b/i.test(text.slice(at + next.length))) break;
      // "12 oz cups no lids, napkins": the no is about the cups, and the comma ends their line.
      const other = refused.length > 0 && !refused.some((one) => noun(one) === noun(next)) && !/^[^;.\n]*?\s(?:or|nor)\s/i.test(text.slice(at));
      const lids = Boolean(noun(ahead)) && refused.every((one) => /\blids?$/i.test(one));
      if (other && ((comma && (onLine || lids)) || (listed && noun(next)))) {
        starts(next);
        break;
      }
      // "No cotton, 12 oz cups, forks": what it's made of, and then the order goes on.
      if (comma && !refused.some(noun) && !/^[^;.\n]*?\s(?:or|nor)\s/i.test(text.slice(at))) break;
      // "No black lids, 12 oz cups": a size starts what they do want.
      if (comma && other && refused.some(noun) && noun(next) && SIZED.test(next) && !refused.some((one) => /\d/.test(one))) {
        starts(next);
        break;
      }
      if (refused.length && !noun(next) && !traitsOnly(next) && !words.code(next)) break;
      refused.push(next.trim());
      end = at + next.length;
      const join = /^(?:\s*,\s*(?:and |or |nor )?|\s+(?:or|nor|and)\s+|\s*&\s*)(?:(?:any|the|those|these)(?: other)? )?/i.exec(text.slice(end));
      if (!join || NEW_WISH.test(text.slice(end + join[0].length))) break;
      at = end + join[0].length;
      comma = /^\s*,\s*$/.test(join[0]);
      or = /\bn?or\b/i.test(join[0]);
      // "No 12 oz and foam cups no 16 oz": the second has a no of its own.
      if (/^[^,;.\n]*?\s(?:no|not|without)\b/i.test(text.slice(at).split(/\s(?:or|nor|and)\s/i)[0]!)) break;
    }
    const named = refused.filter(noun);
    if (named.length < 2 || !noun(refused[0]!) && !named.length) continue;
    const each = refused.map((one, i) => (noun(one) ? one : `${one} ${noun(refused.slice(i + 1).find(noun) ?? "") ?? noun([...refused.slice(0, i)].reverse().find(noun) ?? "") ?? ""}`.trim()));
    const before = text.slice(from, lead.index).replace(/[\s,]*(?:\b(?:but|and))?[\s,]*$/i, "");
    off.push(...each);
    const after = text.slice(end).replace(/^\s+for (?:us|me)\b/i, "").replace(/^[\s,]*(?:(?:but|and|also|plus|so)\s+)*(?=[a-z\d])/i, "");
    // "Skip the dome lids and flat lids for the 16 oz cups": it's lids for those cups they want.
    const cups = each.every((one) => /\blids?$/i.test(one)) && !before.trim() ? /^for ((?:the |my |our )?[^,;.\n]+)$/i.exec(after.trim()) : null;
    if (cups && noun(cups[1]!)) return `lids for ${cups[1]!}, ${each.map((one) => `no ${one}`).join(", ")}`;
    out += `${before}${before.trim() && !/[,;.:\n]\s*$/.test(before) ? ", " : before.trim() ? " " : ""}${each.map((one) => `no ${one}`).join(", ")}${/^for\b/i.test(after) ? " " : /^[a-z\d]/i.test(after) ? ", " : ""}`;
    from = text.length - after.length;
  }
  return out + text.slice(from);
}
/** "No full size pans, need 1/3 pans": one row holds every size of pan, so it's the size that's turned down. */
function pansOff(text: string, words: Words): string {
  const PANS = new RegExp(`\\b(no|not) (?:the |any )?(${PART})(?: (?:steam table|hotel))? pans?\\b(?!\\s*(?:lids?|covers?|liners?))`, "gi");
  const rest = text.replace(PANS, " ");
  if (rest === text) return text;
  const bare = text.replace(PANS, "$1 $2");
  if (/\bpans?\b/i.test(rest)) return bare;
  return oursIn(rest, words) ? rest.replace(/(?:\s*,)+\s*/g, ", ").replace(/^[\s,]+|[\s,]+$/g, "") : `pans, ${bare}`;
}
/** "Forks y knives n lids y": each answer is about the words before it. What's wanted goes first. */
const yesNo = (said: string) => {
  if (!/^\s*(?:[a-z][a-z ]*?[a-z][\s:-]+(?:y|n|yes|no)\b[\s,;/]*){2,}$/i.test(said) || !/[\s:-](?:n|no)\b/i.test(said)) return said;
  const lines = [...said.matchAll(/([a-z][a-z ]*?[a-z])[\s:-]+(y|n|yes|no)\b/gi)].map(([, thing, answer]) => ({ thing: thing!.trim(), yes: /^y/i.test(answer!) }));
  return [...lines.filter(({ yes }) => yes).map(({ thing }) => thing), ...lines.filter(({ yes }) => !yes).map(({ thing }) => `no ${thing}`)].join(", ");
};
/** "No milk this week" is a no to milk, whichever week it is. */
const NOT_THIS_WEEK = /\b(no (?!rush\b|need\b)[a-z][a-z -]{2,30}?) (?:this (?:week|time|order|month)|today|for now|right now)(?=\s*(?:$|[,.;\n)]))/gi;

export function settled(typed: string, words: Words): Settled {
  if (typed.length > 3000) return { text: typed };
  const swaps: [string, string][] = [];
  const swap = (was: string, put: string) => {
    if (was.toLowerCase() === put.toLowerCase()) return was;
    swaps.push([put, was]);
    return put;
  };
  let text = SPELLED.reduce((all, [slip, right]) => all.replace(slip, (was: string, one: unknown) => swap(was, typeof one === "string" ? right.replace("$1", one) : right)), typed);
  text = text.replace(/^(\s*(?:no|nothing|not) [a-z]+(?: (?:or|and) [a-z]+)?),? (?:please|pls|thanks|thank you)(?=\s*[.!\n]\s*[a-z\d])/i, "$1");
  // "No paper wrapped straws": straws, and only their wrapping is turned down.
  text = text.replace(/\b(no|not|without|except) (?:the |any )?((?:paper|poly|cello|plastic|individually) wrapped) (straws?|stirrers?|toothpicks?|chopsticks?|cutlery|utensils?|forks?|spoons?|napkins?)\b/gi, (all, _no: string, wrap: string, thing: string, at: number) => (words.kind(wordsOf(text.slice(0, at)).at(-1) ?? "") ? all : `${thing} no ${wrap}`));
  text = text.replace(/\b(?:without|w\/o|minus) (?:a |the |any )?wrapp(?:ers?|ings?)\b/gi, "not wrapped").replace(/\b(no|not|except|without|minus) ((?:the |any )?)straw-less sippers?(?: (?:lids?|ones?|kinds?))?\b/gi, "$1 $2straw-less").replace(/\bno (?:the |any )?(?=straw-less\b(?! (?:sipper )?lids?))/gi, "not ");
  text = text.replace(/\b(?:on|off) (?:the|your|ur) shel(?:f|ves)\b/gi, "in stock");
  text = yesNo(text)
    .replace(/\ball (?=out of (?:space|room|storage)\b)/gi, "")
    // "Forks x knives": the knives are crossed off.
    .replace(/^\s*([a-z][a-z ]*[a-z]) x ([a-z][a-z ]*[a-z])\s*$/i, (all, wish: string, no: string) => (oursIn(wish, words) && oursIn(no, words) ? `${wish}, no ${no}` : all))
    .replace(/\b(?:scratch|cancel|drop|remove|nix|omit) (?:the |that )?(\S+?)(?=[\s.!]*$)/gi, (all, code: string) => (/\d/.test(code) && words.code(code) ? `no ${code}` : all));
  // "Instead of black lids what dinner napkins do you recommend": the napkins, and no black lids.
  text = text
    .replace(/^((?:(?:hi|hello|hey|so|ok|please)[ ,]+)*)(?:instead of|in place of|rather than) ((?!what\b|which\b)[^,;.?!\n]+?),? (?:what|which) ([^,;.?!\n]+?) (?:do|would|can|could|should) (?:you|u|ya|i|we) [^,;.?!\n]+[\s?.!]*$/i, "$1$3, no $2")
    .replace(/^((?:(?:hi|hello|hey|so|ok|please)[ ,]+)*)(?:what|which) ([^,;.?!\n]+?) (?:do|would|can|could|should) (?:you|u|ya) (?:recommend|suggest|have|carry|sell|got),? (?:instead of|in place of|rather than) ([^,;.?!\n]+?)[\s?.!]*$/i, "$1$2, no $3");
  // Both the pads and the foil print it as "heavy duty".
  if (/\b(?:pads?|foil|scourers?)\b/i.test(text)) text = text.replace(/\bheavy\b(?![ -]?(?:duty|weight))/gi, "heavy duty");
  const instead: string[] = [];
  for (const [said, put] of ALSO_NO) {
    // "My other guy brings the portion cups, need tumblers": those rows go, and the word cup stays.
    const before = instead.length;
    if (put !== " or ") text = text.replace(new RegExp(`${said.source}([^,;.()\\n]+)\\)?`, "gi"), (all, ...got: unknown[]) => {
      const off = String(got.filter((one, i) => typeof one === "string" && i < got.length - 2).at(-1) ?? "");
      const rest = text.replace(all, " ");
      if (/^\(/.test(all) || !oursIn(off, words) || !oursIn(rest, words) || /\b(?:no|not|but)\b/i.test(off)) return all;
      instead.push(...off.split(/\s+(?:and|or|&)\s+/i).map((one) => one.replace(COUNTED, "").trim()));
      return "";
    });
    if (instead.length > before) text = text.replace(/^[\s,;.]+|[\s,;]+$/g, "");
    text = text.replace(said, put);
  }
  text = text.replace(LEAVE_OUT, (all, at: number) => (at > 0 && !/[.;:\n]/.test(text) && oursIn(text.slice(0, at), words) ? " not " : all));
  const low = RESTOCK.exec(text);
  if (low && oursIn(low[1]!, words) && !/\b(?:no|not|but|only)\b/i.test(low[1]!)) text = `${low[2] ? `${low[2].trim()} ` : ""}${low[1]!}`;
  // "Red and green, no blue": either of the two will do.
  const HUE = "(?:red|green|blue|black|white|yellow|brown|clear|natural|purple|tan|orange|pink|beige)";
  text = text.replace(new RegExp(`(?<!\\b(?:no|not|without|or|nor|except)(?: [a-z]+)? )\\b(${HUE})(?: and | ?& ?)(${HUE})\\b(?=[^,;.\\n]*,? (?:no|not|without) )`, "gi"), "$1 or $2");
  // "Not the whole opener": not the opener.
  text = text.replace(/\b(no|not|without)( the)? (?:whole|entire|complete)(?= [a-z]+)/gi, "$1$2");
  if (OFF.test(text)) return { text, nothing: true };
  const wants = NONE_THERE.exec(text);
  if (wants && (words.code(wants[1]!) || wordsOf(wants[1]!).some((word) => words.kind(word)))) return { ...settled(wants[1]!, words), asks: true };
  if (/\b(?:no|not|never|n|da|dis|sum|don['’]?t)\b/i.test(text)) for (const [said, put] of BESIDE) text = text.replace(said, put);
  text = swapped(thisTime(notToday(text, words, instead), words).replace(NOT_THIS_WEEK, "$1"), words, instead);
  const off: string[] = [];
  const lines: string[] = [];
  text = pansOff(carried(text, words, off, lines), words);
  // "SJ91, no milk": a code, and a no to something this list never had.
  const beside = /^([^\n]*?[a-z\d])[,;.]? (?:and |but )?(?:no|skip the|without) ([a-z]{3,}(?: [a-z]{3,})?)[\s.!]*$/i.exec(text);
  const aside = beside && beside[1]!.split(/[,;]\s*/).every((one) => words.code(one.replace(COUNTED, ""))) && !oursIn(beside[2]!, words) && !words.tells(wordsOf(beside[2]!)[0]!) ? beside[2]! : undefined;
  if (aside) text = beside![1]!;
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
  const codes = [...(coded.gone ?? []), ...instead.filter((one) => words.code(one))];
  const things = instead.filter((one) => !words.code(one));
  const order = forEachLine(coded.text, words);
  return { text: order.text, ...(codes.length && { gone: codes }), ...(things.length && { instead: things }), ...(aside && { aside }), ...(off.length > 1 && { off }), ...(lines.length && { lines }), ...(swaps.length && { swaps }), ...(joined.length && { joined }), ...(order.each && { each: order.each }) };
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
