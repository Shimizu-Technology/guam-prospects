import { refusals, ruledOut, turnsAway } from "../../kit/guard";
import { item, ITEMS, type Item } from "./lib";
import type { Answer } from "./search";

/**
 * The last look at every row before it's shown. The search decides what fits. This only takes away what prints something
 * the buyer turned down, however the sentence was put.
 */

/**
 * Both sides said one way, so a size, a wrapper or a fraction is one word and never half of another: "X-Large" isn't large,
 * "paper wrapped" isn't paper, and a third isn't a 1 and a 3.
 */
const ONE_WAY: [RegExp, string][] = [
  // A number with this in front of it is a name, not a no.
  [/\b(?:item|code|part|model|stock|cat(?:alog)?|sku|ref|style|product|scoop|disher)s? no\.? (?=[a-z]*\d)|\bno\. ?(?=\d)/gi, " "],
  // The check trips over this word.
  [/\bconstructor\b/gi, "builder"],
  // "Flat lid no hole + 2 cases PC1298": the plus starts a new line.
  [/ \+ (?=\S)/g, " ; "],
  [/\b(?:x|extra)[- ]?large\b|\bxl\b/gi, "sizexl"],
  [/\bmedium density\b/gi, "mediumdensity"],
  // "Drop off 4 cases" is a delivery.
  [/\bdrop(?:ping|ped)?[- ]?off\b/gi, "bring"],
  // "Napkins not today, tomorrow" is a delivery day.
  [/\bnot (?:today|now|this week),? (?:but )?(?=(?:tomorrow|next week|(?:on )?(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*)\b)/gi, " "],
  // A knife with a rounded tip isn't round.
  [/\brounded tip/gi, "roundedtip"],
  [/\b(paper|poly|cello|plastic|individually)[- ]?wrap(?:p?ed|p?ers?|pings?|s)?\b/gi, "$1wrap"],
  [/(?<![\d/.])(?:1\/2|½|half)(?: ?-?size)?(?![\d/″"])/gi, "sizehalf"],
  [/(?<![\d/.])(?:1\/3|⅓|third)(?: ?-?size)?(?![\d/″"])/gi, "sizethird"],
  [/(?<![\d/.])(?:1\/4|¼|quarter)(?: ?-?size)?(?![\d/″"])/gi, "sizequarter"],
  [/(?<![\d/.])(?:1\/6|⅙|sixth)(?: ?-?size)?(?![\d/″"])/gi, "sizesixth"],
  [/(?<![\d/.])(?:1\/9|⅑|ninth)(?: ?-?size)?(?![\d/″"])/gi, "sizeninth"],
  [/(?<![\d/.])(?:2\/3|⅔)(?: ?-?size)?(?![\d/″"])/gi, "sizetwothirds"],
  [/\bfull(?: ?-?size)?\b/gi, "sizefull"],
  [/(\d*)([½⅓⅔¼¾⅛⅜⅝⅞])/g, "$1."],
  // "9 × 6″" is 9x6, and it's 9 inches and 6 inches.
  [/(\d+(?:\.\d+)?) ?(?:″|"|in(?:ch(?:es)?)?)? ?[x×] ?(\d+(?:\.\d+)?)(?: ?(?:″|"|in(?:ch(?:es)?)?(?![a-z])))?/gi, "$1x$2"],
  [/(\d) ?(?:″|")/g, "$1 in"],
  // A roll is inches by feet: "12x200 ft" is one size, and "200 feet" and "200'" are its length.
  [/(\dx\d+) ?(?:ft\b|feet\b|foot\b|['’](?![a-z]))/gi, "$1"],
  [/(\d),(?=\d{3} ?-?(?:ft|feet|foot|['’])(?![a-z]))/gi, "$1"],
  [/(\d)[ -]?(?:ft\b|feet\b|foot\b|['’](?![a-z]))/gi, "$1ft"],
  [/(\d)[ -]?(mic|mil|ply|comp)[a-z]*/gi, "$1$2"],
];
const PARTS_OF_ONE: Record<string, string> = { "½": "5", "⅓": "33", "⅔": "67", "¼": "25", "¾": "75", "⅛": "125", "⅜": "375", "⅝": "625", "⅞": "875" };
export const oneWay = (said: string) => ONE_WAY.reduce((all, [way, put]) => (put === "$1." ? all.replace(way, (_, n: string, part: string) => `${n || 0}.${PARTS_OF_ONE[part]}`) : all.replace(way, put)), said);
/** A row's own words, with each measurement in a size and each end of a range said in full. */
const rowWay = (said: string) =>
  oneWay(said.replace(/(\d+(?:\.\d+)?)[–-](\d+(?:\.\d+)?)( ?(?:oz|gal|″|in)(?![a-z]))/gi, "$1$3 ; $2$3").replace(/\b([2-9]) comp[a-z]*/gi, "$1 comp ; compartments"))
    .replace(/(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)/g, "$& ; $1 in ; $2 in");
/** A glove's "S, M, L" in words. */
const lettered = (said: string) => said.replace(/^(?:XXL|XL|[SML])$/, (hit) => ({ S: "small", M: "medium", L: "large", XL: "xl" })[hit] ?? hit);

/** What else a listing's own words say it is. */
const MADE: [RegExp, string][] = [
  [/styrofoam/i, "foam"],
  [/hardwood|wooden/i, "wood"],
  [/bagasse/i, "compostable"],
  [/\bfilm wrap\b/i, "plastic"],
  [/toilet tissue/i, "toilet paper"],
  [/\btrash bag/i, "garbage bag"],
  [/hinged container/i, "hinged box clamshell"],
  [/steam table pan/i, "hotel pan"],
  [/^goblet|^wine|^tall wine|^hi-ball|^mug|^pint|^cooler|^collins|^rocks|^old fashioned|^flute|^champagne|^brandy/i, "glass"],
];

/**
 * Everything a row prints about the thing itself, one line for each code in it. Left out: how it's packed ("50 to a sleeve"
 * isn't its size), what it goes with ("for 12 oz cups", "lids sold separately"), and a list of handle colors to pick from.
 */
export function printed(one: Item, wraps = false): { code?: string; size?: string; text: string }[] {
  const title = (wraps ? one.title : one.title.replace(/\b(?:paper|poly|cello) wrapped\b/gi, "wrapped")).replace(/\((China|Japan|Taiwan)\)/gi, " made in $1 ");
  const about = (one.detail ?? "")
    .replace(/\b(?:For|Listed (?:for|as|two)|Does not fit|Its listing|Rolls, and|Lids sold|Handle color|The [\d.]+ oz has)\b[^.]*\.?/g, " ")
    .replace(/(?:[a-z]+, )+[a-z]+ or [a-z]+ handles?/gi, " ")
    .replace(/Poly wrapped:/g, wraps ? "poly wrapped:" : "wrapped:");
  const made = MADE.filter(([test]) => test.test(title)).map(([, word]) => word);
  const tags = (one.tags ?? []).filter((tag) => tag !== "bio" && !(tag === "paper" && /paper wrapped/i.test(one.title)));
  const all = [title, about, ...made, ...tags].join(" ; ");
  const codes = one.codes ?? [];
  const sizes = (one.size ?? "").split(", ");
  const unit = / ?(?:oz|″)$/.exec(one.size ?? "")?.[0] ?? "";
  // "12, 18, 24″" under one code: one way to look for each.
  if (codes.length < 2) return sizes.map((size, i) => ({ ...(codes[0] && { code: codes[0][1] }), ...(sizes.length > 1 && { size: i + 1 < sizes.length ? size : size.slice(0, size.length - unit.length) }), text: rowWay(`${all} ; ${lettered(size)}${i + 1 < sizes.length && !size.endsWith(unit) ? unit : ""} ; ${codes[0]?.[1] ?? ""}`) }));
  // A label that gives the size stands for it. A color doesn't.
  const sized = sizes.length > 1 || / to /.test(one.size ?? "");
  // Foil and film are inches by feet: "12 × 200" is a 200 ft roll. Pallet wrap says how many rolls first.
  if (one.group === "wraps") {
    const long = (label: string) => label.replace(/^(?:4 × )?(\d+) × (\d{3,4})(?!\d)/, (_, wide: string, feet: string) => `${wide}x${feet} ; ${wide} in ; ${feet} ft`).replace(/(\d),(\d{3})/g, "$1$2");
    return codes.map(([label, code]) => ({ code, text: `${oneWay(`${all} ; ${long(label)}`)} ; ${/^Sheets/.test(label) ? "sheet" : "roll"} ; ${code}` }));
  }
  return codes.map(([label, code]) => ({ code, text: rowWay(`${all} ; ${label}${sized && /^[\d.½¼¾⅓⅔]+$/.test(label) ? unit : ""} ; ${sized && /\d|^(?:x-)?(?:small|medium|large)|^xx?l/i.test(label) ? "" : (one.size ?? "")} ; ${code}`) }));
}

const LINES = new Map<string, ReturnType<typeof printed>>();
const linesOf = (one: Item, typed: string) => {
  const key = `${one.id}${/wrap/i.test(typed) ? "w" : ""}`;
  if (!LINES.has(key)) LINES.set(key, printed(one, /wrap/i.test(typed)));
  return LINES.get(key)!;
};
/** One no on its own, so a long order is read once and not once for every row. */
interface No {
  text: string;
  words: string[];
}
/** A page of pasted text is read a few lines at a time, so none of it is missed and it's read quickly. */
const inPieces = (said: string): string[] => {
  if (said.length <= 1500) return [said];
  const out = [""];
  for (const some of said.split(/(?<=[,;\n])|(?= (?:no|not|without) )/)) {
    if (out.at(-1)!.length + some.length > 400) out.push("");
    out[out.length - 1] += some;
  }
  return out.filter((one) => one.trim());
};
/** One search asks this of the same text a few times. */
const READ = new Map<string, { nos: No[]; wanted: Set<string> }>();
export const nosIn = (said: string): { nos: No[]; wanted: Set<string> } => {
  const known = READ.get(said);
  if (known) return known;
  const read = inPieces(oneWay(said)).map((piece) => refusals(piece));
  const next = { wanted: new Set(read.flatMap(({ wanted }) => [...wanted])), nos: read.flatMap(({ refused }) => refused.map((words) => ({ text: `no ${words.join(" ")}`, words }))) };
  if (READ.size > 20) READ.clear();
  READ.set(said, next);
  return next;
};

/** "Those are too big", "not that": about something already said. */
const ASIDE = /[,;.]?\s*\b(?:(?:those|they|these|that|it)(?:['’]?(?:s|re)| is| are| was| were) (?:way |just |much |a bit )*too [a-z]+|(?:not|none of) (?:that|those|these|them)(?=\s*(?:[,;.!?\n]|$)))/gi;
const OCCASION = /\s+for (?:the|our|my|a|this) (?:wedding|party|fiesta|event|weekend|holidays?|birthday|christening|baptism|funeral|rosary)\b/gi;
/** What shows they do want a thing: a count, or a word that asks. */
const MEANT = /\b(?:please|pls|plz|need|want|wanted|send|get|give|bring|only|just|yes)\b|\b\d+ ?(?:cs|cases?|boxe?s?|packs?|dz|dozen|rolls?)\b|\bx ?\d|[-–—:=] ?[1-9]\d*$/i;
const COUNT = "(?:\\d+ (?:(?:cs|cases?|boxe?s?|packs?|dz|dozen|rolls?)(?: of)? )?)?";
/** "2 cs plates scratch that 3 cs forks", "plates no good last time", "5 forks 3 lids 0 straws": the no goes in front of what it's about. */
const plainNos = (said: string) => {
  const counted = /^\s*(?:\d+ [a-z][a-z -]*?[a-z](?:\s+(?=\d)|\s*$)){2,}$/i.test(said) && /(?:^|\s)0 [a-z]/i.test(said);
  return (counted ? said.replace(/([a-z])\s+(?=\d+ [a-z])/gi, "$1, ").replace(/(^|, )0 /g, "$1no ") : said)
    .replace(new RegExp(`(^|[,;.\\n]\\s*)${COUNT}((?:(?! and )[^,;.\\n&])+?)[,;.]? (?:scratch|cancel|forget|strike|ignore|undo) that\\b[,;.]?\\s*(?=\\S)`, "gi"), "$1no $2; ")
    .replace(/(^|[,;.\n]\s*)((?:(?! and )[^,;.\n&])+?) (?:(?:is|are|was|were) )?(?:no|not|not any) good(?: (?:last time|before|for us|anymore))?(?=\s*(?:[,;.\n]|$))/gi, "$1no $2");
};
/** "Need other options", beside what they already have. */
const OTHERS = /^(?:(?:i|we) )?(?:(?:need|want|show(?: me)?|got|have|any|looking for|what) )+(?:some |any |the )?(?:other|another|different|more)(?: (?:options?|ones?|kinds?|choices?|types?))?$/i;
const HAVE = /^(?:(?:i|we) |we['’]?ve |i['’]?ve )(?:(?:already|still) )?(?:have|got|carry|use)(?: got)? (?!no\b)(.+)$/i;
/** A no said without saying "no", or after the thing: "black lids can wait, 16 oz cups". What's wanted, in their words, and what isn't. Nothing when a clause holds some of each. */
export function sorted(said: string): { wish: string; off: string[] } | undefined {
  if (said.length > 400) return undefined;
  const typed = plainNos(said);
  const wish: string[] = [];
  const off: string[] = [];
  let before = "";
  const clauses = typed.replace(ASIDE, " ").replace(OCCASION, "").split(/([;\n!?]|\.(?!\d)|,(?!\d{3})| but )/i);
  const others = clauses.some((one) => OTHERS.test(one.trim()));
  for (const [i, part] of clauses.entries()) {
    // "Clear lids but black lids not needed": the two are set against each other.
    if (i % 2) {
      if (/but/i.test(part)) before = "";
      continue;
    }
    const clause = part.trim();
    if (!clause || OTHERS.test(clause)) continue;
    const had = others && wish.length ? HAVE.exec(clause)?.[1] : undefined;
    if (had) {
      off.push(...refusals(`no ${oneWay(had)}`).refused.map((words) => words.join(" ")));
      continue;
    }
    const { refused, wanted } = refusals(oneWay(clause));
    if (refused.length && !wanted.size) {
      // "Napkins, forks and straws can wait": the no comes last, so it may be about the napkins too. It has to be plain they want them.
      const last = oneWay(clause).toLowerCase().replace(/^(?:(?:the|those|that|my|our|and|but|\d+ (?:cs|cases?|boxe?s?)(?: of)?) )+/, "").startsWith(refused[0]![0]!);
      if (last && before && !MEANT.test(before)) return undefined;
      off.push(...refused.map((words) => words.join(" ")));
      before = "";
    } else if (!refused.length && !/\b(?:no|not|none|never|without|except|nor)\b|n['’]?t\b/i.test(clause)) {
      wish.push(clause.replace(/\s[-–—:=]\s?\d+$/, "").replace(/^(?:(?:i|we) )?wanted /i, "need "));
      before = clause;
    } else return undefined;
  }
  // The whole has to turn down the same things as its clauses do. It leaves out a word they also want: "clear lids but black lids not needed" is no to black.
  const all = refusals(oneWay(typed)).refused;
  const each = off.map((one) => one.split(" "));
  const within = (few: string[], many: string[]) => few.every((word) => many.includes(word));
  if (!wish.length || !off.length || off.some((one) => /\bsize[a-z]/.test(one)) || !all.every((few) => each.some((many) => within(few, many))) || !each.every((many) => all.some((few) => within(few, many)))) return undefined;
  // "Tongs, no forks, plus forks": both, so nobody can tell.
  const { wanted } = refusals(oneWay(wish.join(", ")));
  if (each.some((many) => many.every((word) => wanted.has(word)))) return undefined;
  return { wish: wish.join(", "), off };
}
/** Everything they said is a no, and to more than one kind of thing: "no black lids and dinner napkins". */
export function onlyNos(typed: string, names: (word: string) => boolean, one: (word: string) => string): boolean {
  const { nos, wanted } = nosIn(typed);
  return !wanted.size && new Set(nos.flatMap(({ words }) => words.filter(names).slice(-1).map(one))).size > 1;
}

const NO = /\b(?:no|not|without|except|skip) [^,;.\n]{1,300}/gi;
/** The nos that name a thing of their own: "no foam cups". They hold for every line of an order, unless it's all they asked for. */
export const namedNos = (typed: string, text: string, names: (word: string) => boolean): No[] => {
  const { wanted } = nosIn(typed);
  return [...new Set([typed, text])].flatMap((said) => (oneWay(said).match(NO) ?? []).flatMap((no) => nosIn(no).nos.filter(({ words }) => words.some(names) && !words.every((word) => wanted.has(word)))));
};

type Line = ReturnType<typeof printed>[number];
const rowsIn = ({ found, near, more, chart }: Answer): Item[] => [
  ...new Set([...found, ...near, ...more.flatMap(({ items }) => items), ...(chart ? [...chart.sold, ...chart.lids] : []), ...(chart?.cups.flatMap((cup) => [...cup.ids, ...cup.lids.flat(), ...(cup.ask ?? []).flat()].map(item)) ?? [])]),
];
const hits = (texts: string[], lines: Line[]) => texts.flatMap(inPieces).flatMap((said) => lines.filter(({ text }) => ruledOut(said, text)));
/** All they said, held against every row of every line of an order at once. A size or a color turned down on one line ("paper cups no 12 oz and foam cups no 16 oz") is left to that line. */
export function struckIn(answer: Answer, whole: string, names: (word: string) => boolean, named: No[] = []): (part: Answer) => Set<Line> {
  const parts = answer.parts ?? [];
  const lines = (one: Answer) => rowsIn(one).flatMap((row) => linesOf(row, whole));
  const every = [...new Set(parts.flatMap((part) => lines(part.answer)))];
  const all = new Set(hits([oneWay(whole)], every));
  // The nos that hold for every line are read once here, not once a line.
  const always = hits([...new Set(named.map(({ text }) => text))], every);
  if (!all.size) return () => new Set(always);
  const said = nosIn(whole).nos;
  const own = new Map(parts.map((part) => [part.answer, new Set(nosIn(part.title).nos.map((no) => no.text))]));
  return (part) => {
    const mine = own.get(part);
    const others = new Set([...own].flatMap(([one, nos]) => (one === part ? [] : [...nos])));
    const theirs = said.filter((no) => !mine?.has(no.text) && others.has(no.text) && !no.words.some(names));
    return theirs.length ? new Set(hits(said.filter((no) => !theirs.includes(no)).map((no) => no.text), lines(part)).concat(always)) : new Set([...all, ...always]);
  };
}
/** The rows and codes that can't be shown. `typed` is what was said on one line of an order, and `struck` what all of it takes away. */
export function lastCheck(answer: Answer, typed: string, named: No[], whole = typed, struck = new Set<Line>()): { gone: Set<Item>; codes: string[] } {
  const gone = new Set<Item>();
  const codes: string[] = [];
  // All of it first, which also reads a limit like "max 12 oz". Each text is read once, then held against every row.
  const texts = [...new Set([oneWay(typed), ...named.map(({ text }) => text)])];
  const rows = rowsIn(answer).map((one) => ({ one, lines: linesOf(one, whole) }));
  const hit = new Set([...struck, ...hits(texts, rows.flatMap(({ lines }) => lines))]);
  for (const { one, lines } of rows) {
    const out = lines.filter((line) => hit.has(line));
    if (out.length === lines.length) gone.add(one);
    // Some of its codes: the row stays, without them.
    else if ((one.codes ?? []).length > 1) codes.push(...out.map(({ code }) => code!));
  }
  return { gone, codes };
}

/** The item in a question, against what they typed under it: "no foam" on a foam cup. Then the form asks whether it stays. */
export function turnsDown(typed: string, rows: [label: string, value: string][]): boolean {
  const code = rows.find(([label]) => label === "Code")?.[1];
  const title = rows.find(([label]) => label === "Item")?.[1];
  const said = oneWay(typed);
  const lines = ITEMS.filter((one) => one.title === title && (!code || one.codes?.some(([, each]) => each === code))).flatMap((one) => linesOf(one, typed).filter((line) => !code || !line.code || line.code === code));
  // A cup asked about in white or generic isn't one listing.
  const name = oneWay(title ?? "");
  if (!lines.length) return turnsAway(said, name, rowWay(rows.filter(([label]) => label !== "Sold as").map(([, value]) => value).join(" ; ")));
  // "PCB15510/12" isn't a 12.
  return lines.every(({ text, size, code: mine }) => turnsAway(said, name, size && mine ? text.replace(mine, "") : text));
}
