import type { Product } from "./data";

/** What a pack is: "no jars" and "not in bottles" are about that, and never about what's inside. Also the few wordings that are put one way before anything is read. */

type Pack = "bag" | "tea bag" | "pouch" | "jar" | "bottle" | "jug" | "box" | "can" | "tub";
const CALLED: [Pack, string][] = [
  ["tea bag", "tea ?bags?"],
  ["bag", "bags?|sacks?"],
  ["pouch", "pouch(?:es)?|sachets?"],
  ["jar", "jars?"],
  ["bottle", "bottles?|btls?"],
  ["jug", "jugs?"],
  ["box", "box(?:es)?|cartons?"],
  ["can", "cans?|tins?"],
  ["tub", "tubs?|buckets?|pails?"],
];
const packOf = (word: string): Pack => CALLED.find(([, is]) => new RegExp(`(?:^|\\s)(?:${is})$`, "i").test(word))![0];
const PACK = `(?:${CALLED.map(([, is]) => is).join("|")}|(?:plastic|glass|metal|steel) (?:jars?|bottles?|jugs?|cans?|tins?|tubs?))(?![\\p{L}\\p{N}'’-])`;
const KINDS = "coffees?|teas?|espressos?|beans?|lattes?|frappes?|powders?|mix(?:es)?|syrups?|sauces?|smoothies?(?: bases?)?|proteins?";
const NOT =
  "(?:(?:but|and|with|come|comes|packed|sold|anything|something|ones?|that(?:['’]?s| is| are|['’]?re| (?=(?:do|does|is|are)))?|which(?: is| are)?)\\s+)*" +
  "(?:no|not|without|w\\/ ?o|never|nothing|except(?: for)?|minus|skip|hold|avoid|(?:is|are|does|do)(?:n['’]?t| not)(?: (?:want|like|send(?: me| us)?|take|come|be))?|can['’]?t (?:have|take|use))\\s+" +
  "(?:(?:any|anything|the|those|ones?|come|comes|packed|sold|that|is|are|it|them)\\s+)*(?:(?:in|from|with)\\s+)?(?:(?:any|an?|the)\\s+)?";
const AND = "\\s*(?:,\\s*(?:or|and|nor)?|\\/|&|\\bor\\b|\\band\\b|\\bnor\\b)\\s*(?:(?:no|not|in|any|a)\\s+)*";
const REFUSED = new RegExp(
  `[\\s,;(–-]*\\b(${NOT})(${PACK}(?:${AND}${PACK})*)\\)?(?=\\s*(?:$|[,;.!?\\n)]|(?:and|but|or|just|only|please|pls|plz|thanks?|thank|thx|tnx|ty|for|if|with|either|today|this|we|i|${KINDS})(?![\\p{L}\\p{N}])))`,
  "iu",
);
/** "Bags: no" and "jars not ok". */
const REFUSED_LAST = new RegExp(`(?:^|[\\s,;(]+)(${PACK}(?:${AND}${PACK})*)\\s*(?:[:=]\\s*no|\\(\\s*no\\s*\\)|(?:is |are )?not (?:ok(?:ay)?|allowed|good)|(?:won['’]?t|don['’]?t|do not) work)(?=\\s*(?:$|[,;.!?\\n]))`, "iu");
/** "No bags of taro left" and "we have no jars" ask for them. */
const RAN_LOW = /\b(?:have|has|had|got|there['’]?s|there is|there are|we['’]?re|almost|with)\s*$/i;

export interface Refused { rest: string; packs: Pack[]; said: string; line: string }
/** The containers they don't want, and what they typed without that. */
export function packsRefused(text: string): Refused | undefined {
  const packs = new Set<Pack>();
  const names: string[] = [];
  const lines: string[] = [];
  const take = (words: string, line: string) => {
    for (const word of words.match(new RegExp(PACK, "giu")) ?? []) {
      packs.add(packOf(word.toLowerCase()));
      names.push(word.toLowerCase().replace(/^(?:plastic|glass|metal|steel) /, "").replace(/(?:x|ch)$/, "$&es").replace(/[^s]$/, "$&s"));
    }
    lines.push(line.replace(/^[\s,;(–-]+/, "").replace(/^(?:(?:but|and|with) )+(?=no|not)/i, "").replace(/[\s)]+$/, ""));
  };
  let rest = text;
  for (const [refusal, group] of [[REFUSED, 2], [REFUSED_LAST, 1]] as const) {
    for (let found = refusal.exec(rest); found; found = refusal.exec(rest)) {
      const [before, after] = [rest.slice(0, found.index), rest.slice(found.index + found[0].length)];
      if (group === 2 && RAN_LOW.test(before) && /^(?:but |and )*no\b/i.test(found[1]!.trim())) return undefined;
      take(found[group]!, found[0]);
      rest = `${before}${/\S/.test(before) && /^\s*[\p{L}\d]/u.test(after) && !/^\s*(?:please|pls|plz|thanks?|thx|tnx|ty)\b/i.test(after) ? ", " : ""}${after.replace(before.trim() ? /^$/ : /^[\s,;.:]+/, "")}`;
    }
  }
  return packs.size > 0 ? { rest: rest.trim(), packs: [...packs], said: [...new Set(names)].join(" and "), line: lines.join(", ") } : undefined;
}

/** Does it come in one of these? Nothing when its pack doesn't say. */
export function comesIn(p: Product, packs: Pack[]): boolean | undefined {
  const printed = p.pack.toLowerCase();
  const holds = CALLED.filter(([, is]) => new RegExp(`\\b(?:${is})\\b`).test(printed)).map(([pack]) => pack);
  const has = (pack: Pack) => holds.includes(pack);
  if (packs.some(has)) return true;
  if (holds.length === 0) return undefined;
  // "Box of 20, 3-gallon size" doesn't say what the 20 are in. They make gallons, so they aren't tea bags for a cup.
  return p.layer === "tea" && !has("tea bag") && !has("pouch") && packs.includes("pouch") ? undefined : false;
}

/** "Half-gallon jugs", "3 lb bags", "boxes of 50 pouches". */
export function packed(p: Product, one = false): string | undefined {
  const [first = ""] = p.pack.replace(/[\u00a0\u2060]/g, " ").split(/, /);
  if (/half gallon/.test(p.pack)) return one ? "a half-gallon jug" : "half-gallon jugs";
  if (/^Box of /.test(first)) return one ? first.replace("Box", "a box") : first.replace("Box", "boxes");
  if (/bottles$/.test(first)) return first;
  if (/(?:bag|jar|jug)$/.test(first)) return one ? `a ${first}` : `${first}s`;
  return /\bjars\b/.test(p.pack) ? "jars" : undefined;
}

const CAFFEINATED = "caff?[ei]{1,2}n+(?:at|it)?ed";
const TRAIT_KIND = `(?:(?:black|green|iced|hot|herbal|ground|frappe|smoothie|latte)\\s+)*(?:${KINDS}|drinks?|items?|products?|options?|flavou?rs?|stuff|things?|ones?|kinds?)`;
const ADJECTIVE_PACK: [RegExp, string][] = [[/bagged/i, "bags"], [/bottled/i, "bottles"], [/canned/i, "cans"], [/jarred/i, "jars"], [/boxed/i, "boxes"]];
/** "Not caffeinated", "no caffeinated teas" and "any that aren't caffeinated" all say no caffeine. A bottled one comes in bottles. */
const AS_TRAIT = new RegExp(
  `(?:(?:\\b(?:that|which|who|and|but|is|are|it['’]?s)\\s+)*\\b(?:(?:is|are|ai)(?:n['’]?t| not)|not|no|non|never|nothing|without|skip|hold|avoid|except|do ?n['’]?t (?:want|need|like|send)|do not (?:want|need|like|send))[\\s-]+(?:(?:any|anything|the|that|is|are|too|very|really|your|be)\\s+)*|\\bun-?)(${CAFFEINATED}|bagged|bottled|canned|jarred|boxed)(?![\\p{L}\\p{N}])(?:\\s+(${TRAIT_KIND})(?![\\p{L}\\p{N}]))?`,
  "giu",
);
const FOOD = "(?:tree nuts?|peanuts?|nuts?|milk|dairy|lactose|soy|gluten|wheat|eggs?|coconuts?|almonds?)";
/** "But the customer can't have milk" is an allergy, or as good as one. */
const CANT_HAVE = new RegExp(`[\\s,;.]*(?:\\b(?:but|and|because|since|cause|cuz)\\s+)?(?:\\b(?:the|my|our|one|a|an|this|that|some|of|other)\\s+)*\\b(?:customers?|guests?|clients?|someone|somebody|one|kids?|child|son|daughter|wife|husband|friend|boss|person|people|staff|they|he|she|i|we)\\s+(?:(?:just|really|who)\\s+)*(?:can['’]?t|cannot|can not|must not|should ?n['’]?t|is ?n['’]?t able to|are ?n['’]?t able to|(?:is|are) not able to)\\s+(?:have|drink|eat|do|take|handle|tolerate)\\s+(?:any\\s+)?(${FOOD}(?:(?:\\s+(?:or|and)|,)\\s+${FOOD})*)(?![\\p{L}\\p{N}])`, "giu");
const DOSE = "(?:x|cs|cases?|bags?|boxe?s?|bottles?|jugs?|jars?|cartons?|packs?|ctns?|btls?|bx)";
const NOT_COUNT = "(?!(?:lbs?|pounds?|oz|ounces?|kgs?|kilos?|g|grams?|ml|l|lit(?:er|re)s?|gal|gall?ons?|ct|counts?|pcs?|pieces?|per|each|ea|am|pm|st|nd|rd|th|people|persons?|guests?|customers?|days?|weeks?|months?|years?|hours?|hrs?|min(?:ute)?s?|percent|pct|half|size|sizes)(?![\\p{L}]))";
/** "2x dek", "1 case vanilla whey", "3 thai tea": how many of the next thing. */
const NEXT = new RegExp(`([\\p{L}\\p{N}”"’)]) (?=\\d{1,3} ?(?:${DOSE} (?!per\\b|each\\b)(?:of )?)?${NOT_COUNT}(\\p{L}{3,}(?: \\p{L}+)?))`, "giu");
/** An order with no commas in it: each new amount starts the next thing. */
function spaced(text: string, ours: (text: string) => boolean): string {
  // "Taro 3 honeydew 2" has its amounts after the names, and is read further on.
  const [, before = ""] = /^([^\d,;\n]{0,40}?)\b\d{1,3} ?\p{L}/u.exec(text) ?? [];
  if (!/^[^\d,;\n]{0,40}\b\d{1,3} ?\p{L}/u.test(text) || ours(before) || /\b\d{1,3}(?: ?(?:x|cs|cases?|bags?|boxe?s?|bottles?|jugs?|jars?|each|ea))?[\s.!]*$/i.test(text)) return text;
  return text.replace(NEXT, (all, last: string, next: string, at: number) => (/\b(?:of|for|to|at|by|or|and|about|than|no|plus|box|in|on|x|the|another|need|want|get|send|us|me|take|only|just|per|size|n|then|tapos|saka|also|with|substitute|sub|swap|replace|switch|change|trade|except|without|not|minus|cancel|remove|skip|have|had|got|instead|over|under|every|all)$/i.test(text.slice(0, at + 1)) || !/\d ?\p{L}/u.test(text.slice(0, at)) || !ours(next) ? all : `${last}, `));
}
const HALVES = /(^|[^\d./])(\d{1,2}|one|two|three)(?:\s*½|(?:\s*-\s*|\s+(?:and |& ?)?)(?:1\/2|½)|\s+(?:and|&|n)\s+(?:a|one)[\s-]half)(?![\d/])\s*-?\s*(?:of a )?(gallons?|gall?ons?|gals?|lbs?|pounds?)?(?![\p{L}])/giu;
const DIGIT: Record<string, string> = { one: "1", two: "2", three: "3" };

/** The same thing, worded the one way the search reads it. Only for looking up: the message keeps what they typed. */
export function reworded(text: string, sizes: (size: string) => boolean, ours: (text: string) => boolean): string {
  return spaced(text, ours)
    // "Same order as last week: 2 cases Super Crema and 1 case Taro".
    .replace(/^((?:(?:hi|hello|hey|good (?:morning|afternoon|evening))(?: (?:there|team|all|guys|everyone|folks))?[\s,!.]+)*)(?:(?:can we (?:get|do|have)|we need|please|pls|need|send|the|our) )*(?:same|usual|regular|repeat)(?: (?:order|thing|stuff))?(?: (?:as|from|like) (?:last|the last|before|previous)(?: (?:time|week|month|order|one))?)?(?: (?:please|pls))?\s*[:–—-]\s*(?=\d|\p{L})/iu, "$1")
    // Every 3-gallon iced tea makes 3 gallons. Two of them print "box of 20" where the third says pouches.
    .replace(/^(?=.*\b(?:iced )?teas?\b)(.*?\d(?:\.\d)?[\s-]*gal(?:lon)?s?(?:[\s-]*sizes?)?) (?:pouch(?:es)?|packets?|packs?)\b/isu, "$1")
    .replace(/^(?:just|only) (?=[^,;.!?\n]+ (?:and|or|&) [^,;.!?\n]+ (?:syrups?|teas?|coffees?|powders?|sauces?)\b)/i, "")
    // "Don't want hazelnut or caramel, just vanilla and berry syrups" names both.
    .replace(/^((?:(?:we|i) )?(?:(?:do ?n['’]?t|do not) (?:want|need|send)|no) [^,;.!?\n]{3,60}?),? (?:just|only) (?=[^,;.!?\n]+ (?:and|or|&) [^,;.!?\n]+$)/iu, "$1; ")
    .replace(/\bpure[\s-]+made\b/gi, "puremade")
    .replace(HALVES, (all, before: string, whole: string, unit: string | undefined) => {
      const size = `${DIGIT[whole.toLowerCase()] ?? whole}.5`;
      // "2 1/2 gallon jugs" are two of the half gallons, when nothing here is 2.5.
      if (/\blotus\b/i.test(text) || !sizes(`${size}${unit ? (/^[gG]/.test(unit) ? "gal" : "lb") : ""}`)) return all;
      return `${before}${size}${unit ? ` ${unit}` : ""}`;
    })
    .replace(/\b(?:a |one )?gallon and a half\b/gi, "1.5 gallon")
    .replace(/\bgimm(?:e|ie)\b/gi, "need")
    .replace(/\ball (?:of )?(?:your|ur|the) (?=\p{L})/giu, "all ")
    // "All frappe flavors" is all the frappes.
    .replace(/\b(coffee|tea|frappe|powder|smoothie|syrup|sauce)s? flavou?rs?\b(?! ?(?:syrup|sauce|powder))/gi, "$1s")
    .replace(/\b(?:(?:i|we)(?:['’]?d| would)? )?(?:rather|prefer(?: to)?|preferably) not (?:to )?(?:(?:have|get|want|do|use|order|take|see) )?(?:any |the )?(?=\p{L})/giu, "no ")
    .replace(/\bdiet (?=(?:\p{L}+ )?syrups?\b|(?:vanilla|caramel|hazelnut|raspberry)\b)/giu, "sugar free ")
    .replace(/\b(?:that|which) (?:are|is)(?:n['’]?t| not) (?=ground\b|whole ?bean)/gi, "not ")
    .replace(/\b(?:that|which) (?:are|is)(?:n['’]?t| not) (gluten[\s-]*free)\b\s*\?*/gi, "not $1")
    .replace(/\bin (?:a |the )?(ground|whole ?bean) form\b/gi, "$1")
    .replace(/\bbrown (?:paper )?bags?\b/gi, "paper bags")
    .replace(/\bno iced (teas?|coffees?),? (?:just|only) hot(?: (?:teas?|coffees?|ones?))?\b/gi, "$1, no iced")
    .replace(/\bno sweetened (syrups?),? (?:just |only )?(?:the )?sugar[\s-]?free(?: (?:ones?|syrups?))?(?: only)?\b/gi, "sugar free $1")
    .replace(CANT_HAVE, ", allergic to $1")
    // "Please remove vanilla from our order and add caramel syrup".
    .replace(/^((?:(?:hi|hello|hey|please|pls|can you|could you)[\s,!.]+)*)(?:remove|take off|take|drop|cancel|cut) (?:the |all )?([^,;.!?\n]{3,50}?) (?:from|off|out of) (?:our|my|the|this|that)(?: \p{L}+)? ?(?:order|list)[\s,;.]*(?:and |then |but )*(?:please )?(?:add|send|put|get|give|include|bring)(?: us| me| in| on)? (?:the |some )?(?=\p{L}|\d)/iu, "$1no $2; ")
    // "Don't send me raspberry sugar free again, regular raspberry only".
    .replace(/\b(?:do ?n['’]?t|do not|stop) (?:send|sending|give|giving|bring|bringing)(?: me| us)? (?:the |any )?([^,;.!?\n]{3,50}?) (?:again|any ?more),? (?:and |but )?(?:(?:just|only|send|give me|the) )*(?:(?:regular|normal|plain) )?([^,;.!?\n]{3,50}?)(?: only| please)*([\s.!]*)$/iu, "no $1, $2$3")
    // "No raspberry sugar free" is no sugar free raspberry.
    .replace(/\b(no|not|without) (?:the |any )?((?!sugar)\p{L}{4,}) (sugar[\s-]?free|zero sugar)\b(?= *(?:$|[,;.!?\n]))/giu, "$1 $3 $2")
    .replace(AS_TRAIT, (all, trait: string, kind: string | undefined, at: number, whole: string) => {
      const no = `no ${ADJECTIVE_PACK.find(([is]) => is.test(trait))?.[1] ?? "caffeine"}`;
      const before = whole.slice(0, at);
      if (!kind || /^(?:drinks?|items?|products?|options?|stuff|things?|ones?|kinds?)$/i.test(kind)) return `${/[\p{L}\p{N}]\s*$/u.test(before) && !/\s$/.test(before) ? " " : ""}${no}`;
      // "Super crema, no caffeinated teas": the no is about the teas. The coffee stays.
      const rest = `${before} ${whole.slice(at + all.length)}`;
      if (no === "no caffeine" && ours(rest) && !new RegExp(`\\b${kind.slice(-4, -1)}`, "i").test(rest)) return `no ${kind}`;
      return `${kind} ${no}`;
    });
}
