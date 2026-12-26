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

function withoutLabels(line: string, reader: Reader): string {
  const found = /^(.*?)(^|[;.,\n]\s*|\s[-–]\s+)([^;:.,\n]{1,48}?)\s*:(?![/\d]{2})(.*)$/s.exec(line);
  if (!found) return line;
  const [, before = "", mark = "", label = "", rest = ""] = found;
  const after = rest.trimStart();
  const start = `${before}${mark}`;
  if (/\d$/.test(label) && /^\d/.test(rest)) return line;
  if (reader.saysNo(label)) return `${start}${label} ${withoutLabels(after, reader)}`;
  const state = STATE.exec(label)?.[1];
  if (state) {
    const [own = "", ...more] = after.split(/(?=[;.]\s)/);
    return `${start}\n${own.split(/\s*(?:,|&|\band\b)\s*/i).map((food) => (food.trim() ? `${state} ${food}` : "")).join(", ")}${withoutLabels(more.join(""), reader)}`;
  }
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
  // "Swap A for B" is said both ways round, so neither is shown.
  { read: new RegExp(`\\b(?:swap|switch|trade|exchange)(?:ping|ing)? ${THE}(${SOME}) for ${THE}(${SOME})${END}`, "gi"), out: [1, 2], want: 0 },
  { read: new RegExp(`[,(]?\\s*\\b(?:instead of|in place of|in lieu of|rather than) ${THE}(${SOME})${END}`, "gi"), out: [1], want: 0 },
];
const PACKS = "(?:cs|cases?|ctns?|cartons?|bx|box(?:es)?|bags?|cans?|lbs?|ea|each|pcs|sacks?)";
const ZERO = `(?:x ?0|0 ?x|0|zero|none|nil)(?![\\d./]| ?%)`;
const ZERO_AFTER = new RegExp(`(?<=^|[\\n;,])([^\\n;,]*?\\p{L}{3}[^\\n;,\\d]*?)(?:\\s*(?:\\d+ ?\\/ ?)?#\\s?10(?: cans?)?)?\\s*[-–:=(x]*\\s*(?<![\\d.])\\b${ZERO}(?: ?${PACKS})?\\b\\)?\\s*(?=$|[\\n;,.])`, "giu");
const ZERO_BEFORE = new RegExp(`(?<=^|[\\n;,]|\\band\\b)\\s*(?:x ?0|0 ?x|0|zero)(?![\\d./]| ?%)(?: ?${PACKS}\\b)?(?: of)?[-–\\s]+(\\p{L}[^\\n;,\\d]*)(?=$|[\\n;,\\d])`, "giu");

const NO = "(?:no more|no|not|without|w\\/o|except(?: for)?|excluding|exclude|excl\\.?|minus|hold the|skip the|leave (?:out|off)|omit|avoid|nothing with|(?:do not|don['’]?t) (?:send|want|need|include|add|bring)(?: us| me)?|cancel|drop|remove|sans)";
const NOES = new RegExp(`(?:[,(]\\s*|\\s)?(?:\\b(?:but|and|or|with|please|pls) )*(?<![\\p{L}\\d'’])${NO} (?!\\d)${THE}`, "giu");
/** Where a list of noes stops and the order goes on. */
const GOES_ON = /[\n.;)]|(?<![#\d])\d|,?\s*\b(?:but|just|only|add|want|need|send|give|get|also|plus)\b|\+/i;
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

/** Takes out every "no": "no A, B or C", "no A, no B". It carries on through commas, "and" and "or" until the line, the sentence or the next amount. */
export function withoutNoes(text: string, leave: Leave): { wanted: string; refused: Refused[] } {
  const refused: Refused[] = [];
  let wanted = "";
  let rest = text;
  for (;;) {
    NOES.lastIndex = 0;
    const no = NOES.exec(rest);
    if (!no) break;
    const tail = rest.slice(no.index + no[0].length);
    const again = new RegExp(NOES.source, "iu").exec(tail);
    const end = tail.search(GOES_ON);
    const stop = Math.min(end < 0 ? tail.length : end, again ? again.index : tail.length);
    const words = tail.slice(0, stop);
    wanted += rest.slice(0, no.index);
    if (!words.trim() || leave(words, `${no[0]}${words}`)) wanted += `${no[0]}${words}`;
    else {
      refused.push(...each(words, true));
      wanted += "\n";
    }
    rest = tail.slice(stop);
  }
  return { wanted: `${wanted}${rest}`.replace(/\n\s*[,.;)]+/g, "\n"), refused };
}
