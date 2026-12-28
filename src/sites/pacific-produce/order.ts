/** Reads the shape of a pasted order: its headings, its columns, and what it says to leave out. It never decides what a food is. find.ts does that. */

interface Reader {
  /** These words name a food. */
  isFood: (text: string) => boolean;
  /** These words say no to something. */
  saysNo: (text: string) => boolean;
}

const list = (text: string) => new Set(text.trim().split(/\s+/));

/** What follows one of these is about the order. "Deliver to: Tamuning Elementary" isn't a food. */
const ABOUT = /^\W*(?:(?:deliver(?:y|ed)?|ship(?:ping|ped)?|bill|sold|send|attn|attention)\b.*|school|hotel|store|restaurant|customer|company|business|site|location|address|name|from|to|by|contact|phone|tel|cell|fax|email|date|due|time|dept|department|account|acct.*|p\.?o\.?.*|invoice.*|ref.*|page|total.*|signed|requested by|ordered by|prepared by)\W*$/i;
/** The names of columns. */
const COLUMNS = list("item items product products description desc qty quantity unit units uom size pack case cases price cost total notes note food foods ordered order each amount no # and");
/** A line with one of these and no food in it is a heading. */
const HEADING = /\b(?:menu|order|orders|reorder|school|elementary|middle|high|academy|college|cafeteria|kitchen|hotel|resort|store|market|mart|restaurant|cafe|catering|banquet|bar|buffet|dept|department|week|weekly|breakfast|lunch|dinner|supper|brunch|snacks?|list|p\.?o\.?|acct|account|invoice|page|delivery|deliver|need(?:ed)?|am|pm|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues?|wed|thu(?:rs)?|fri|sat|sun)\b/i;
const STATE = /^\W*(frozen|canned|fresh)(?: (?:goods?|foods?|items?|stuff))?\W*$/i;
const REFERENCE = /\b(?:acct|account|p\.?o\.?|invoice|ref|customer|cust)\.? ?(?:no\.?|number|num|#)? ?#?\d[\w-]*\b\.?/gi;
const PERSON = /\b(?:[Mm]rs?|MRS?|[Mm]s|[Mm]iss|[Cc]hef|[Aa]ttn:?)\.? [A-Z][a-z]+\b\.?/g;
const ASKING = /^chef\.? (?:needs?|wants?|asks?|says?|orders?)/i;

/** "Not this week:" on a line of its own is about every line under it, down to a gap or the next heading. */
export function underHeading(text: string): string {
  let no = "";
  return text
    .split(/\r?\n/)
    .map((line) => {
      const label = /^([^:]{1,48}):?\s*$/.exec(line)?.[1];
      if (label && NOT_ORDERED.test(label) && (line.includes(":") || /\b(?:list|items?)\b/i.test(label))) {
        no = label;
        return "";
      }
      if (!line.trim() || line.includes(":")) no = "";
      return no ? `${no}: ${line.replace(/^\s*(?:[•*·▪◦‣–—-]|\d{1,2}[.)])\s+/, "")}` : line;
    })
    .join("\n");
}

/** "Lunch:", "PO 1123", "Item 1", a row of column names: none of them is a food. Everything left is still the buyer's own words, one food to a line where that can be told. */
export function withoutHeadings(text: string, { isFood, saysNo }: Reader): string {
  const lines = text
    .replace(REFERENCE, "\n")
    .replace(PERSON, (all) => (ASKING.test(all) || isFood(all.replace(/^\S+/, "")) ? all : "\n"))
    // "6 / 10 lb" is a size. "x6 / Tomato" is the next food.
    .replace(/(?<!\d)\s+[/|]\s+|\s+[/|]\s+(?!\d)/g, "\n")
    .replace(/\((\d{1,3})\)/g, " x$1 ")
    .split(/\r?\n/);
  return lines
    .map((line) => {
      const words = line.toLowerCase().replace(/[^\p{L}#\s]/gu, " ").split(/\s+/).filter(Boolean);
      if (words.length > 1 && words.every((w) => COLUMNS.has(w))) return "";
      const plain = line
        .replace(/^\s*(?:[•*·▪◦‣]|[-–—](?=\s)|\(?\d{1,2}[.)](?=\s)|(?:line|item|no\.?|#) ?\d{1,3}(?=\s*[-–:.)]|\s*$))\s*[-–:.)]?\s*/i, "")
        .replace(/\t+/g, " ");
      const said = withoutLabels(plain, { isFood, saysNo });
      const alone = lines.length > 1 && !/\d ?(?:cs|cases?|x|bx|lbs?)\b|\bx ?\d/i.test(said) && HEADING.test(said) && !isFood(said) && !saysNo(said);
      return alone ? "" : said;
    })
    .filter((line) => line.trim() !== "")
    .join("\n");
}

/** "Overstock: 2 cs bananas" and "Received: 3 cs bacon" are what they already have or are sending back. */
const NOT_ORDERED =
  /^\W*(?:(?:we|i|already|the|our|items?|foods?|stuff) )*(?:over(?:stock(?:ed)?|sent|shipped|supply|age)|excess|surplus|leftovers?|return(?:s|ed|ing)?|refunds?|damaged?|damages|broken|spoil(?:ed|age)|expired|recall(?:ed|s)?|discontinued|disposal|received|have|on hand|not (?:for |on )?(?:today|tonight|tomorrow|now|yet|needed|wanted|(?:this|next) (?:week|month|time|order|round|delivery|one|invoice))|86(?:['’]?d|ed)?|cancell?(?:ed|ations?|s)?|removed?|removals?|banned|out(?: of stock)?|skip(?:ped)?|dropped|struck|(?:taken |crossed )?off(?: the (?:list|menu|order))?)(?: (?:list|items?|foods?|orders?|products?|stuff|ones?|this (?:week|month|time|order)|today))*\W*$/i;

function withoutLabels(line: string, reader: Reader): string {
  const found = /^(.*?)(^|[;.,\n]\s*|\s[-–]\s+)([^;:.,\n]{1,48}?)\s*:(?![/\d]{2})(.*)$/s.exec(line);
  if (!found) return line;
  const [, before = "", mark = "", label = "", rest = ""] = found;
  const after = rest.trimStart();
  const start = `${before}${mark}`;
  if (NOT_ORDERED.test(label) && !(/\bhave\b/i.test(label) && /\?/.test(after))) {
    const [own = "", ...more] = after.split(/(?=[;.]\s)/);
    return `${start}\n${own.split(/\s*(?:,|&|\band\b(?! beans))\s*/i).map((food) => (food.trim() ? `no ${food.replace(/^\s*\d+ ?(?:cs|cases?|bx|box(?:es)?|bags?|cans?|lbs?)?\b ?(?:of )?/i, "")}` : "")).join(", ")}${withoutLabels(more.join(""), reader)}`;
  }
  if (/\d$/.test(label) && /^\d/.test(rest)) return line;
  if (reader.saysNo(label)) return `${start}${label} ${withoutLabels(after, reader)}`;
  const state = STATE.exec(label)?.[1];
  if (state) {
    const [own = "", ...more] = after.split(/(?=[;.]\s)/);
    return `${start}\n${own.split(/\s*(?:,|&|\band\b)\s*/i).map((food) => (food.trim() ? `${state} ${food}` : "")).join(", ")}${withoutLabels(more.join(""), reader)}`;
  }
  // "Fruit platter: melon, pineapple" is what they're making out of the rest.
  if (/\b(?:platters?|trays?|boards?|plates?|spread|basket|display|bar)\s*$/i.test(label) && /[,&/]/.test(after) && reader.isFood(after)) return `${start}\n${withoutLabels(after, reader)}`;
  // "bacn: 5 cs" is a food nobody could read, not a heading.
  const only = !/\p{L}{3}/u.test(after.split(/[,;]/)[0]!.replace(/\b(?:cases?|ctns?|cartons?|box(?:es)?|bags?|cans?|lbs?|pounds?|each|pcs|sacks?|none|zero|dozen)\b/gi, "")) && /\d|none|zero/i.test(after);
  if (reader.isFood(label) || (only && !HEADING.test(label) && !ABOUT.test(label))) return `${start}${/^\W*(?:\d|x ?\d|none|zero)/i.test(after) || !/[,&/]/.test(after) ? `${label} ${withoutLabels(after, reader)}` : `${label} (${after})`}`;
  if (ABOUT.test(label) && !reader.isFood(after) && !reader.saysNo(after)) return start;
  return `${start}\n${withoutLabels(after, reader)}`;
}

/** Something the order says to leave out. */
export interface Refused {
  text: string;
  /** "No bacon" may be about what's in the food. "Bananas x0" and "romaine for iceberg" are only about which one to send. */
  inside: boolean;
  /** Said the way an order turns one thing down for another: "skip ham", "not wings", "no turkey, just ham". */
  ordered?: boolean;
  /** "Without bacon" is about what's in it, more than "no bacon" is. */
  within?: boolean;
  /** "Cup noodles except shrimp": one kind of what they do want. */
  except?: boolean;
  /** A sentence of its own, after the foods: "Beef patties, tomatoes. No milk." */
  apart?: boolean;
  /** On a list headed "NO:". */
  label?: boolean;
  /** Rows already picked out: "peppers, but not the red ones". */
  rows?: string[];
  /** Picked out by their size: "oil, not the big one". */
  bySize?: boolean;
  /** What stands between the "no" before it, or the last full stop, and this one: the foods "no red" is about. */
  beside?: string;
}

const THE = "(?:(?:from|the|our|my|any|all|your|that|those) )*";
const SOME = "[^\\n.;,\\d]{2,48}?";
const END = "(?=\\s*(?:$|[\\n.;,)]|\\d|x ?\\d|\\b(?:please|pls|thanks|this|next|today|tomorrow|for (?:the|our|us|me)|on (?:mon|tue|wed|thu|fri|sat|sun))\\b))";
const SWAPS: { read: RegExp; want: number; out: number[] }[] = [
  // "Swap out B for A", "replace B with A", "change B to A".
  { read: new RegExp(`\\b(?:swap|switch|trade|exchange|sub|change|replace)(?:ping|ing|e)? out ${THE}(${SOME}) (?:for|with|to) ${THE}(${SOME})${END}`, "gi"), out: [1], want: 2 },
  { read: new RegExp(`\\b(?:swap|switch|trade|exchange|change|replac(?:e|ing)|sub(?:stitut(?:e|ing))?)(?:ping|ing)? ${THE}(${SOME}) (?:with|by|to) ${THE}(${SOME})${END}`, "gi"), out: [1], want: 2 },
  // "Substitute A for B", "sub in A for B".
  { read: new RegExp(`\\b(?:sub(?:bing)?|substitut(?:e|ing))(?: in)? ${THE}(${SOME}) (?:for|in place of|instead of) ${THE}(${SOME})${END}`, "gi"), out: [2], want: 1 },
  { read: new RegExp(`\\breplac(?:e|ing) ${THE}(${SOME}) for ${THE}(${SOME})${END}`, "gi"), out: [1], want: 2 },
  // "Swap in B for A" is the other way round.
  { read: new RegExp(`\\b(?:swap|switch|trade|exchange)(?:ping|ing)? in ${THE}(${SOME}) for ${THE}(${SOME})${END}`, "gi"), out: [2], want: 1 },
  { read: new RegExp(`\\b(?:swap|switch|trade|exchange|chang(?:e|ing))(?:ping|ing)? (?:from )?${THE}(${SOME}) for ${THE}(${SOME})${END}`, "gi"), out: [1], want: 2 },
  { read: new RegExp(`[,(]?\\s*\\b(?:instead of|in place of|in lieu of|rather than) ${THE}(${SOME})${END}`, "gi"), out: [1], want: 0 },
];
const PACKS = "(?:cs|cases?|ctns?|cartons?|bx|box(?:es)?|bags?|cans?|lbs?|ea|each|pcs|sacks?)";
const ZERO = `(?:x ?0|0 ?x|0|zero|none|nil)(?![\\d./]| ?%)`;
const ZERO_AFTER = new RegExp(`(?<=^|[\\n;,])([^\\n;,]*?\\p{L}{3}[^\\n;,\\d]*?)(?:\\s*(?:\\d+ ?\\/ ?)?#\\s?10(?: cans?)?)?\\s*[-–:=(x]*\\s*(?<![\\d.])\\b${ZERO}(?: ?${PACKS})?\\b\\)?\\s*(?=$|[\\n;,.])`, "giu");
const ZERO_BEFORE = new RegExp(`(?<=^|[\\n;,]|\\band\\b)\\s*(?:x ?0|0 ?x|0|zero)(?![\\d./]| ?%)(?: ?${PACKS}\\b)?(?: of)?[-–\\s]+(\\p{L}[^\\n;,\\d]*)(?=$|[\\n;,\\d])`, "giu");

const NO = "(?:no more|not interested in|hold off on|no|not|without|w\\/o|except(?: for)?|excluding|exclude|excl\\.?|minus|hold the|skip the|leave (?:out|off)|omit|avoid|nothing with|(?:do not|don['’]?t) (?:send|want|need|include|add|bring)(?: us| me)?(?: any)?(?: more)?|cancel|drop|remove|skip|scratch|sans)";
/** These may be about what's in the food. The others are only about which one to send. */
const MAYBE_INSIDE = /^\W*(?:(?:but|and|or|with|please|pls)\s+)*(?:no(?! more|t)|without|w\/o|minus|except|exclud|excl|omit|avoid|nothing with|sans)/i;
const NOES = new RegExp(`(?:[,(]\\s*|\\s)?(?:\\b(?:but|and|or|with|please|pls) )*(?<![\\p{L}\\d'’])${NO} (?!\\d)${THE}`, "giu");
/** Where a list of noes stops and the order goes on. */
const GOES_ON = /[\n.;)]|,?\s*\b(?:any |the )?(?:other|different) (?:colou?rs?|kinds?|types?|sizes?|foods?)\b|(?<![#\d])\d|,?\s*\b(?:but|just|only|add|want|need|send|give|get|also|plus)\b|\+/i;
const POLITE = /\b(?:please|pls|plz|thanks|thank you|thx|ty|for (?:us|me|now|this order|this one)|this (?:time|week|order)|today|at all|whatsoever|either|again|anymore|any more|whatever)\b|[!?"“”()]/gi;

/** Says a "no" is about the order or how a food comes, so it stays in the text. */
type Leave = (refused: string, whole: string) => boolean;

/** The foods in "A, B or C", without the talk around them. "Pork and beans" is one. */
const each = (words: string, inside: boolean): Refused[] =>
  words
    .replace(/\bpork\s*(?:and|&|n)\s*beans?\b/gi, "pork beans")
    .split(/\s*(?:[,/&]|\b(?:and|or|nor)\b)\s*/i)
    .map((one) => one.replace(new RegExp(`^\\s*${NO} ${THE}`, "i"), "").replace(POLITE, " ").replace(/\s+/g, " ").trim())
    .filter((one) => /\p{L}/u.test(one))
    .map((one) => ({ text: one, inside }));

/** Takes out what an order swaps away or wants none of: "bananas x0", "substitute romaine for iceberg". What's left is what they want. */
export function withoutSwaps(text: string, leave: Leave): { wanted: string; refused: Refused[] } {
  const refused: Refused[] = [];
  let wanted = text;
  for (const { read, want, out } of SWAPS) {
    wanted = wanted.replace(read, (all: string, ...m: string[]) => {
      if (out.some((n) => leave(m[n - 1]!, all))) return all;
      out.forEach((n) => refused.push(...each(m[n - 1]!, false)));
      return want ? ` ${m[want - 1]!} ` : "\n";
    });
  }
  for (const read of [ZERO_AFTER, ZERO_BEFORE]) {
    wanted = wanted.replace(read, (all: string, food: string) => {
      if (leave(food, all)) return all;
      refused.push(...each(food, false));
      return "\n";
    });
  }
  return { wanted, refused };
}

/** What an order swaps away, in the buyer's words. "Don't swap the bananas" swaps nothing. */
export function swappedAway(text: string): string[] {
  if (/\b(?:no|not|never|avoid|refuse)\b|n['’]t\b|\b(?:dont|wont|cant)\b/i.test(text)) return [];
  return SWAPS.flatMap(({ read, out }) => [...text.matchAll(read)].flatMap((found) => out.flatMap((n) => each(found[n]!, false).map((one) => one.text))));
}

/** Takes out every "no": "no A, B or C", "no A, no B". It carries on through commas, "and" and "or" until the line, the sentence or the next amount. */
export function withoutNoes(text: string, leave: Leave): { wanted: string; refused: Refused[] } {
  const refused: Refused[] = [];
  let wanted = "";
  let rest = text;
  for (;;) {
    NOES.lastIndex = 0;
    const no = NOES.exec(rest);
    if (!no) break;
    let tail = rest.slice(no.index + no[0].length);
    const again = new RegExp(NOES.source, "iu").exec(tail);
    const end = tail.search(GOES_ON);
    let stop = Math.min(end < 0 ? tail.length : end, again ? again.index : tail.length);
    // "No rice, bacon only": the last food in the list is the one they do want.
    const wants = /^[\s,]*(?:only|instead)\b\s*(?:$|[\n.;,!]|please|pls|thanks)/i.test(tail.slice(stop)) ? tail.slice(0, stop).lastIndexOf(",") : -1;
    if (wants > 0) stop = wants;
    // "Skip bananas, grapes still good": the list ends where one of them is fine.
    const FINE = /(?<=\p{L}{3}.*)\b(?:still (?:good|fine|ok|okay|on)|stays?(?: on)?|(?:is|are) (?:good|fine|ok|okay|on))\s*$/iu;
    const fine = [...tail.slice(0, stop).matchAll(/,([^,]*)/g)].find((piece) => FINE.test(piece[1]!));
    if (fine) {
      stop = fine.index;
      tail = tail.slice(0, stop) + fine[0].replace(FINE, "") + tail.slice(stop + fine[0].length);
    }
    const ordered = !MAYBE_INSIDE.test(no[0]) || wants > 0 || /^[\s,.;]*(?:just|only|(?:i |we )?(?:need|want|send|give|get))\b/i.test(tail.slice(stop));
    const words = tail.slice(0, stop);
    wanted += rest.slice(0, no.index);
    if (!words.trim() || leave(words, `${no[0]}${words}`)) wanted += `${no[0]}${words}`;
    else {
      // "Cabbage, no red. Peppers, no green": each one is about the food beside it.
      const beside = wanted.split(/[\n.;]/).filter((bit) => /\p{L}{3}/u.test(bit)).at(-1);
      refused.push(...each(words, true).map((one) => ({ ...one, beside, ordered, within: /without|w\/o|with no|nothing with|sans/i.test(no[0]), except: /except|exclu|excl|\bnot\b/i.test(no[0]), apart: /[.\n;]\s*$/.test(wanted + (/^\s*/.exec(no[0])?.[0] ?? "")) && /^\s*(?:$|[.\n;!])/.test(tail.slice(stop)) })));
      wanted += "\n";
    }
    rest = tail.slice(stop);
  }
  return { wanted: `${wanted}${rest}`.replace(/\n\s*[,.;)]+/g, "\n"), refused };
}

/* ---------- what's left when no other reading works ---------- */

/** "Lose the celery, keep the carrots": where one thing said ends and the next one starts. */
const CLAUSE = /\s*(?:[,;\n]|[.!?](?=\s|$)|\s[-–—]+\s|(?<!\b(?:any|every|no|all)(?:thing)?)\s+but\s+|\s+and\s+(?=(?:then )?(?:just|only|still|keep|send|give|get|need|want|leave|i|we|yes|yeah)\b)|\s+as long as\s+|\s+(?=(?:so(?! (?:none|no|not|don|skip|leave|drop|take|cancel|hold|pass)\b)|not the)\b)|\s+(?=(?:that|which|if it|if they)(?: is| are)?(?: ?isn| ?aren| not)))\s*/i;
/** Said about what they do want. After a "no", nothing else is taken for one. */
const YES = /^\W*so\b|\b(?:in|stays?)\W*$|\b(?:yes|yeah|yep|yup|need|want|send|keep|give|instead|works?|ok|okay|fine|(?:just|only)(?! (?:got|had|have|ordered|bought|received|about|a)\b)|\d+ ?(?:cs|cases?|bx|box(?:es)?|ctns?|lbs?|bags?))\b|\bx ?\d/i;
/** About what's in a food, or in a pot of it. Only the label could say. */
const IN_IT = /\b(?:with|without|w\/o|in (?:it|them|the|my|our|your)|on (?:it|them)|inside|made|contain\w*|free)\b/i;
/** "We've gone off turkey." */
const WENT_OFF = /\b(?:we|i)(?:['’]?(?:re|m|ve)| are| am| have)? (?:gone |going )?off (?=\p{L}{3})/iu;

/** What they turned down, and the foods named before it: "sugar, the brown not the powdered". `whole` when it names a food by itself. */
interface Against {
  text: string;
  foods: string[];
  whole: boolean;
  /** Only "no X" or "without X", which might be about what's in the food they want. */
  plain: boolean;
}

interface Said {
  /** Names a food. */
  isFood: (word: string) => boolean;
  /** Says which one: a color, a cut, how it comes. */
  saysWhich: (word: string) => boolean;
  saysNo: (text: string) => boolean;
}

/** "Grapes? Nah", "pears, no thanks", "rather ham than turkey", "peaches yes pears no", each said the plain way round. */
const plainly = (text: string) =>
  text
    .replace(/([^.,;?!\n]+)\?+\s*(?:no|nah|nope)\b/gi, "no $1")
    .replace(/(?<![\p{L}'’])((?:(?!(?:but|and|so)\b)[\p{L}'’]+ ){0,2}\b[\p{L}'’]+)\s*,\s*no (?:thanks|thank you|thx)\b/giu, "no more $1")
    .replace(/\brather (?:have |get |take )?([^.,;\n]+?) than ([^.,;\n]+)/gi, "want $1, no more $2")
    .replace(/\b(yes|no|in|out) (?=(?:[\p{L}]+ ){1,2}(?:yes|no|in|out)\b)/giu, "$1, ")
    .replace(/\b(?:(?:don['’]?t|do not) bother|enough|done|finished) with\b/gi, "skip");

/**
 * One thing said about each food: "potatoes in, tomatoes out", "celery is a no go this week, just carrots".
 * Null unless every part is plainly for or against, so nothing here ever guesses.
 */
export function eachSaid(text: string, { isFood, saysWhich, saysNo }: Said): { wanted: string; refused: Against[] } | null {
  const refused: Against[] = [];
  const wanted: string[] = [];
  const before: string[] = [];
  for (const clause of plainly(text).split(CLAUSE)) {
    if (!clause?.trim()) continue;
    const words = clause.toLowerCase().split(/([:/()]|[^\p{L}\p{N}'’:/()]+)/u).filter((word) => word.trim() && !/^ones?$/.test(word));
    const runs: string[][] = [[]];
    for (const word of words) {
      if (/^[:/()]$/.test(word)) runs.push([]);
      else if (!/['’]|^can$/.test(word) && (isFood(word) || saysWhich(word))) runs.at(-1)!.push(word);
      else if (runs.at(-1)!.length > 0) runs.push([]);
    }
    const foods = runs.filter((run) => run.some(isFood)).map((run) => run.join(" "));
    const which = runs.filter((run) => run.length > 0).map((run) => run.join(" "));
    const against = saysNo(clause) || WENT_OFF.test(clause);
    if (against || (refused.length > 0 && foods.length > 0 && !YES.test(clause))) {
      if (IN_IT.test(clause) || which.length === 0) return null;
      if (foods.length === 0 && before.length === 0) return null;
const plain = /^\W*(?:(?:but|and|please|pls)\s+)*(?:no|non|without|not(?! the\b))[ -]+(?!more\b|longer\b|go\b|need\b)/i.test(clause);
      // Every word that says which one counts: "no brown and powdered" is both sugars.
      refused.push(...which.map((name) => ({ text: name, foods: [...foods.filter((food) => food !== name), ...[...before].reverse()], whole: foods.includes(name), plain })));
    } else {
      // "Forget both of those", "the same for the other": it can't be told what it means.
      if (which.length === 0 && /\b(?:it|them|those|these|that|both|same|other|rest)\b/i.test(clause)) return null;
      wanted.push(clause.replace(/\s+but$/i, ""));
    }
    before.push(...foods);
  }
  return refused.length > 0 && wanted.length > 0 ? { wanted: wanted.join(", "), refused } : null;
}
