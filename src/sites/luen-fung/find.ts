import { claimsIn, needIn, type Need } from "./claims";
import { PRICED, UNSURE_HOW_MANY, hear } from "./hear";
import { serviceIn } from "./service";
import { spellOut } from "./plain";
import {
  FORMS,
  RUN,
  SIZE,
  joinUp,
  nameWords,
  plainText,
  num,
  packKey,
  readLine,
  sameSize,
  single,
  spoken,
  unitOf,
  wordsIn,
  type Line,
  type Read,
  type Size,
} from "./read";
import { alsoCalled } from "./names";
import { isKind, placeById, type PlaceId } from "./sort";
import { asTyped } from "./trade";
import { ANIMALS, CARTON, CUTS, HOLDS, HOW, SHORT, SLIPS, VAGUE, isEveryday, isRealWord, isWholeWord } from "./words";

export type { Line } from "./read";

/**
 * How a search went. The page says one of a few fixed things about it and nothing more: the rows show what's
 * printed, and a person at Luen Fung answers the rest.
 *
 *   all      every word typed was understood, and these lines answer it
 *   closest  a word was left over
 *   none     nothing to show
 *   unsure   it asks about an allergy, a diet or a claim, and no line prints the answer
 *   service  a question for the company, with what's published about it
 */
export interface Found {
  kind: "all" | "closest" | "none" | "unsure" | "service";
  lines: Line[];
  /** After the matches, lines near to what was asked for. */
  close: Line[];
  /** More than one thing was asked for: each one's own matches. */
  several: { typed: string; lines: Line[] }[];
  /** What's published, for a question to the company. */
  facts: string[];
  /** Fresh fruit or vegetables, which they carry chilled and don't print on the list. */
  produce: boolean;
}

/* ---------------------------------------------------------------- the search, taken apart */

/** One thing a line can meet or not, compared only with the field it belongs to. */
interface Part {
  weight: number;
  /** 2 when met, 1 when the whole case adds up to it, 0 when not. */
  met: (r: Read, line: Line) => 0 | 1 | 2;
  kind: "how" | "count" | "size" | "pack" | "number" | "code";
  /** For a trade mark, the word it's kept as. */
  mark?: string;
  /** For a count, the two numbers, so the nearest counts can come first. */
  pair?: [number, number];
}
interface Asked {
  /** The words for the thing itself, and the ones about how it's prepared, in the order typed. */
  words: string[];
  /** Words after "in" or "with", which only say what the thing comes in. */
  within: string[];
  parts: Part[];
  /** Everything left after the parts, words and numbers, with nothing dropped. */
  all: string[];
}

/** The one list of words that ask for nothing: everything else typed has to be answered by a line, or sent on. */
const FILLER = new Set(
  "a an the of and or my our some any please need want i we im id we'd do does you your u have has got is are there this that these those it its to in with x n s me us can could would like item items number no hi hello hey thanks thank".split(" ")
);
/** Words that only say they'd like some. */
const WANTING = new Set("carry sell stock order buy get find look looking still".split(" "));
/** Left out of a search: the filler, and "for", which only leads up to what a thing is for. */
const LEFT_OUT = new Set([...FILLER, "for"]);
const yes = (is: boolean) => (is ? 2 : 0);
const PIECES = /^(?:ct|pk|roll|doz)$/;

function sizePart(size: Size): Part {
  return {
    kind: "size",
    weight: 3,
    met: (r) => {
      const same = (s: Size) => sameSize(s, size, r.fluid);
      if ((r.each && same(r.each)) || r.sizes.some(same)) return 2;
      if (r.ranges.some(([a, b]) => a.unit === size.unit && a.n <= size.n && size.n <= b.n)) return 2;
      // "12 pack" is also twelve of anything in a case.
      if (size.unit === "pk" && r.packs === size.n) return 2;
      return r.each && r.packs > 1 && (r.each.unit === size.unit || (PIECES.test(r.each.unit) && PIECES.test(size.unit))) && same({ n: r.each.n * r.packs, unit: r.each.unit }) ? 1 : 0;
    },
  };
}
/** A range printed with its unit, "3-5 OZ", met with the unit or without. */
const inRange = (r: Read, a: number, b: number, unit: string) =>
  r.ranges.some(([x, y]) => x.n === a && y.n === b && (!unit || x.unit === unit || (unit === "ct" && x.unit === "ct")));
const countPart = (a: number, b: number): Part => ({
  kind: "count",
  weight: 6,
  pair: [a, b],
  met: (r) => yes(r.counts.has(`${a}/${b}`) || inRange(r, a, b, "")),
});
/** "Under 20", "smaller than 31/40": true of a count, or it isn't. Fewer to the pound is larger. */
const limitPart = (fits: (low: number, high: number) => boolean, near: number): Part => ({
  kind: "count",
  weight: 6,
  pair: [near, near],
  met: (r, line) =>
    yes(
      /^(?:SHRIMP|PRAWN|SQUID)\b(?!.*(?:BURGER|DUMPLING))/.test(line.description) &&
        [...r.counts].some((c) => {
          const [a = "", b = ""] = c.split("/");
          return a === "u" ? fits(1, Number(b) - 1) : fits(Number(a), Number(b));
        })
    ),
});

/**
 * Numbers with a slash or an x between them: 10/2, 4x10 lb, 16/20, 9x9, 6/#10. What they are depends on the
 * line. The same two numbers can be a count to the pound, a pack or a shape, so each line is asked all three.
 */
function runPart(run: string, typedUnit = ""): Part | null {
  const unit = typedUnit ? unitOf(typedUnit) : "";
  const key = packKey(run.replace(/"/g, ""));
  const nums = key.split("/");
  if (nums.length < 2) return null;
  const can = key.includes("#");
  const [low, high] = [Number(nums[0]), Number(nums[1])];
  const pair = nums.length === 2 && !can ? `${low}/${high}` : "";
  const shape = nums.join("x");
  const last = Number((nums[nums.length - 1] ?? "").replace("#", ""));
  const packs = nums.slice(0, -1).reduce((all, n) => all * Number(n), 1);
  // "4/10#" is ten pounds on an order sheet, and "6/10#" is a #10 can on a tin.
  const each = can ? (/#\d/.test(run) ? null : { n: last, unit: "lb" }) : unit ? { n: last, unit } : null;
  const isX = /x|×|\*|by/.test(run);
  // 16/20 climbs, and nobody packs shrimp sixteen to a case. That's a count.
  const climbs = !isX && pair !== "" && low <= last && last <= 400 && (!unit || unit === "ct");
  return {
    kind: climbs ? "count" : "pack",
    weight: climbs ? 6 : 5,
    pair: climbs ? [low, high] : undefined,
    met: (r) => {
      if (r.packed.has(unit ? `${key}${unit}` : key)) return 2;
      if (each && r.each && r.packs === packs && sameSize(r.each, each, r.fluid)) return 2;
      if (pair && (!unit || unit === "ct" || unit === "in") && r.counts.has(pair)) return 2;
      if (pair && !isX && inRange(r, low, high, unit)) return 2;
      if ((!unit || unit === "in" || unit === "ft") && [...r.shapes].some((s) => s === shape || s.startsWith(`${shape}x`))) return 2;
      return 0;
    },
  };
}

function takeApart(typed: string): Asked {
  const parts: Part[] = [];
  let t = ` ${joinUp(asTyped(typed))
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/(?<=\/\d+)p(?=\/\d)/g, "")
    // 40-50, 40/50 and "40 to 50" are one range.
    .replace(/(?<![\w#./-])(\d{1,4}) ?(?:-|–| to ) ?(\d{1,4})(?![\w./-]*[/.-]\d)/g, "$1/$2")
    .replace(/\bchicken tender\b/g, "chicken 1tender")} `;
  const take = (find: RegExp, read: (...m: string[]) => Part | null) => {
    t = t.replace(find, (...m: string[]) => {
      const part = read(...m);
      if (!part) return m[0] ?? "";
      parts.push(part);
      return " ";
    });
  };
  const mark = (word: string): Part => ({ mark: word, kind: "how", weight: 4, met: (r) => yes(r.marks.has(word)) });

  // "1headon" and the rest: trade marks, already made into single words.
  take(/\b(1(?!tender)[a-z]+)\b/g, (_, word = "") => (spoken(word) === word ? null : mark(word)));
  take(/(?<=\s)#?(\d{4,})(?=\s)(?! (?:ct|count|pcs?|pieces?|[a-z]))/g, (_, code = "") => ({
    kind: "code",
    weight: 9,
    met: (r) => yes(r.codes.has(code) || r.packs * (r.each?.unit === "ct" ? r.each.n : 0) === Number(code)),
  }));
  take(/(?<=\s)(?:#|no\.? ?|number )(\d{1,2})(?=\s)(?: cans?\b| tins?\b)?/g, (_, n = "") => ({
    kind: "pack",
    weight: 5,
    met: (_r, line) => yes(new RegExp(`#${n}(?!\\d)|/${n}#`).test(line.packSize) || new RegExp(`#${n}(?!\\d)`).test(line.description)),
  }));
  // "5 per lb" is printed 5/1.
  take(/(?<=\s)(\d{1,3}) (?:per|to a|to the|a|in a) ?1?lb(?=\s)/g, (_, n = "") => ({ kind: "count", weight: 6, met: (_r, line) => yes(new RegExp(`(?<![\\d/])${n}/1(?![\\d/])`).test(line.description)) }));
  const RELATIVE = "(?:smaller|less|lower|fewer|larger|bigger|greater|higher|more)";
  take(new RegExp(`(?<=\\s)(${RELATIVE}) than (?:a )?(\\d{1,3})/(\\d{1,3})(?=\\s)`, "g"), (_, how = "", a = "", b = "") => {
    // A bigger count is a smaller shrimp.
    if (/smaller/.test(how)) return limitPart((low) => low >= Number(b), Number(b) + 1);
    if (/larger|bigger/.test(how)) return limitPart((_low, high) => high < Number(a), Number(a) - 1);
    return null;
  });
  take(/(?<=\s)(?:u ?[/-]? ?|under )(\d{1,2})\b(?! ?(?:lb|oz|kg|gal|\/|"|in\b))(?: ?(?:ct|count)\b)?/g, (_, n = "") => limitPart((_low, high) => high < Number(n), Number(n) - 1));
  take(RUN, (_, run = "", unit) => runPart(run, typeof unit === "string" ? unit : ""));
  take(SIZE, (_, n = "", u = "") => sizePart({ n: num(n), unit: unitOf(u) }));
  if (/\b(?:shrimp|prawns?)\b/.test(t) || parts.some((p) => p.mark === "1tiger"))
    take(/(?<=\s)(\d{1,3}) (\d{1,3})(?=\s)/g, (_, a = "", b = "") => (num(a) < num(b) ? countPart(Number(a), Number(b)) : null));
  // "1000 clear cups" is how many. "sugar 50" is the pack.
  take(/(?<=\s)(\d+(?:\.\d+)?)(?=\s+([a-z])?)/g, (_, n = "", word) => {
    const many = Number(n);
    const counted = typeof word === "string" && word !== "";
    return {
      kind: "number",
      weight: 3,
      met: (r) => {
        const pieces = PIECES.test(r.each?.unit ?? "");
        if (r.numbers.has(String(many)) || (pieces && r.each?.n === many) || (!counted && (r.each?.n === many || r.packs === many))) return 2;
        if (pieces && r.each && r.each.n * r.packs === many) return 1;
        return counted && r.packs === many ? 2 : 0;
      },
    };
  });
  // "vinegar gallon"
  if (!parts.some((p) => p.kind === "size")) take(/\b(gallons?|gal|quarts?|dozen|kilos?|kg)\b/g, (_, u = "") => sizePart({ n: 1, unit: unitOf(u) }));

  const every = wordsIn(t).map((w) => SHORT[w] ?? w);
  const words = every.filter((w) => !LEFT_OUT.has(w) && !/^(lb|oz|kg|gm|ct|pc|ltr|inch|count|pound|ounce|piece|pk)$/.test(w));
  const left = words.filter((w) => !CARTON.has(w));
  for (const w of [...left]) {
    if (!w.startsWith("1") || w === "1tender") continue;
    left.splice(left.indexOf(w), 1);
    parts.push(mark(w));
  }
  const after = t.match(/^ +\S.*? (?:in|with|w|for) (.+)$/)?.[1];
  return {
    words: left.length > 0 ? left : parts.length > 0 ? [] : words,
    within: after ? wordsIn(after) : [],
    parts,
    all: [...every.filter((w) => !w.startsWith("1") || w === "1tender"), ...(t.match(/(?<![a-z\d])\d[\d.]*(?![a-z\d])/g) ?? [])],
  };
}

/* ---------------------------------------------------------------- the words of the list */

interface Word {
  lines: number;
  /** In the name of something to eat. */
  food: boolean;
  printed: boolean;
}
interface Book {
  /** The whole list, whatever part of it is being searched. */
  every: Line[];
  /** Every word in a name or another name. */
  words: Map<string, Word>;
  brands: Set<string>;
}
let book: Book | null = null;
function bookOf(all: Line[]): Book {
  if (book) return book;
  const words = new Map<string, Word>();
  const brands = new Set<string>();
  for (const line of all) {
    const r = readLine(line);
    const food =
      !/^(PLASTER|SALT WATER)/.test(line.description) &&
      !line.places.some((p) => p === "nonfood" || p === "household" || p === "personal");
    for (const w of [...r.words, ...r.marks]) {
      const known = words.get(w);
      const printed = r.flat.includes(` ${w} `);
      if (known) {
        known.lines += 1;
        known.food ||= food;
        known.printed ||= printed;
      } else words.set(w, { lines: 1, food, printed });
    }
    for (const w of r.brand) brands.add(w);
  }
  return (book = { every: all, words, brands });
}

/** Letters added, dropped, changed or swapped with a neighbor to turn one word into the other. */
function slips(a: string, b: string): number {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  const at = (i: number, j: number) => rows[i]?.[j] ?? 99;
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    rows.push(row);
    for (let j = 1; j <= b.length; j += 1) {
      let best = Math.min(at(i - 1, j) + 1, (row[j - 1] ?? 99) + 1, at(i - 1, j - 1) + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, at(i - 2, j - 2) + 1);
      row.push(best);
    }
  }
  return at(a.length, b.length);
}

/** What a misspelling could have meant, likeliest first. A real word that isn't on the list is never a misspelling. */
function meant({ words, brands }: Book, typed: string): string[] {
  const by = SLIPS[typed];
  if (!by && (typed.length < 4 || /\d/.test(typed) || isRealWord(typed) || isEveryday(typed))) return [];
  const near: { word: string; score: number }[] = [];
  const weigh = (word: string, { lines, food, printed }: Word) => {
    if (word.length < 4 || word[0] !== typed[0] || Math.abs(word.length - typed.length) > 2 || /\d/.test(word)) return;
    const allowed = printed && typed.length >= 7 && word[1] === typed[1] ? 2 : 1;
    const needed = slips(typed, word);
    if (needed <= allowed) near.push({ word, score: needed * 1000 - (food ? 400 : 0) - Math.min(lines, 300) });
  };
  for (const [word, known] of words) weigh(word, known);
  for (const word of brands) if (!words.has(word) && word.length > 4) weigh(word, { lines: 1, food: false, printed: true });
  const words6 = near.sort((a, b) => a.score - b.score).map((n) => n.word).slice(0, 6);
  return by ? [by, ...words6.filter((w) => w !== by)] : words6;
}

/** A typed word, and every word on the list it stands for. */
interface Term {
  word: string;
  as: Set<string>;
  /** Only the start of a word: still being typed. */
  begun?: boolean;
}
function termFor({ words, brands }: Book, word: string, last: boolean): Term | null {
  if (words.has(word) || brands.has(word)) return { word, as: new Set([word]) };
  if (!last || isWholeWord(word) || SLIPS[word]) return null;
  const as = new Set<string>();
  for (const w of words.keys()) if (w.startsWith(word)) as.add(w);
  if (word.length > 3) for (const w of brands) if (w.startsWith(word)) as.add(w);
  return as.size > 0 ? { word, as, begun: true } : null;
}

/* ---------------------------------------------------------------- is this line the thing? */

const meets = (set: Set<string>, term: Term) => {
  if (!term.begun) return set.has(term.word);
  for (const w of term.as) if (set.has(w)) return true;
  return false;
};

/** Every word asked for is in the line's name, and the line is that thing rather than something made with it. */
function isThing(r: Read, terms: Term[], { words }: Book, before = terms.length): boolean {
  const named: Term[] = [];
  for (const [i, term] of terms.entries()) {
    // "Tuna in water" is tuna.
    if (meets(r.words, term)) {
      // "Beef stock" isn't "stock bones".
      const of = i === terms.length - 1 && i > 0 && !term.begun && r.only.get(term.word);
      if (of && !terms.some((t) => meets(of, t))) return false;
      if (i < before) named.push(term);
    }
    // Whole brands are matched before this. Here it's part of one, and only if it isn't also a food: "Crab" is a brand too.
    else if (meets(r.brand, term) && !words.has(term.word)) continue;
    else return false;
  }
  if (named.length === 0) return true;
  const last = named[named.length - 1];
  const first = named[0];
  if (!last || !first) return false;
  if (meets(r.heads, last)) return true;
  if (named.length === 1) return false;
  const form = FORMS.has(last.word);
  if (form && r.side.has(last.word)) return false;
  return form ? FORMS.has(first.word) && meets(r.heads, first) : named.some((term) => meets(r.heads, term));
}

/* ---------------------------------------------------------------- a buyer's order */

/** Words that say what sort of thing follows: "SPICE GARLIC", "SAUCE OYSTER". What follows is nearly the thing. */
const SORT = new Set("sauce wrapper dressing juice drink extract cheese starch paste vinegar oil nut mix otis spunkmeyer".split(" "));
/** Words that only describe what follows: "PLASTIC STRAW", "FROZEN VEG CORN", "GROUND BEEF". What follows is the thing. */
const DESCRIBES = new Set(
  (
    "spice bamboo drinking noodle plastic paper foam frozen vegetable fish food black white red green hot sweet korean asian oriental dried fried mini golden steamed roast ground canned soft soy sea ice bathroom hand " +
    "disposable liquid fry dinner snow rock king shred rubber latex clear dish whole sausage tissue"
  ).split(" ")
);
const MADE =
  /SOFTENING|SHAKER|SEASON ALL|TENDERQUICK|(?<=^SEA SALT )(?:BASIL|GARLIC)|BATTERED|BREADED|STUFFED|FILTER|STIRRER|CREAMER|PASTRY|(?<=^CORNED BEEF )HASH|MARINATED|SOUP FLAVOR|W\/SOUP|SALA DRINK|W\/PARSLEY|(?<=^FROZEN EGG )NOODLE|(?<=^MACARONI & )CHEESE|(?<=^MILKFISH )BALL|(?<=^COCONUT )GEL|(?<=^MILK )COCONUT|(?<=^PINEAPPLE )SAUCE|SHUMAI|DUMPLING|USU YAKI|ICE BAR|AKAI KITSUNE|MIDORI TANUKI|DONBEI|(?<=^OLIVE )OIL|(?<=^RED BEAN )PASTE|(?<=^BLACK BEAN )(?:PASTE|GARLIC)|KOREAN(?= BBQ)|^NOODLE KING|(?<=ONION )PANCAKE|(?<=CREAM )OF|^NOODLE(?= CREAM)|(?<=^MISO )(?:RAMEN|SOUP)|(?<=^CINNAMON )ROLLS|HOLDER|MEATBALL|SKINS\b|FURIKAKE|CHIP|SENBEI|CRACKER|SPICY|HONEY|\bP\.?C\b|(?<=^CUP )(?:NOODLE|VANILLA)|(?<=^SPAGHETTI )(?:SAUCE|RING|ABC|PASTA SHELL)|(?<=^KIMCHI )(?:SAUCE|BASE)|(?<=JELLY )FISH|(?<=^SPICE GARLIC )(?:SALT|& )|(?<=^SPICE ONION )SALT/g;
const SACKS = /^(RICE|FLOUR|BAKERS FLOUR|SUGAR|OIL|SHORTENING|LIQUID FRYING|SOY SAUCE|VINEGAR WHITE|SPICE SALT)/;
const OUNCES: Record<string, number> = { lb: 16, oz: 1, kg: 35.3, gal: 128, l: 33.8, ml: 0.034, g: 0.035, qt: 32 };

interface Shape {
  /** The words the line opens with, then what the thing is, then the rest of its name, then everything else. */
  first: string[];
  near: string[];
  also: string[];
  name: string[];
  rest: string[];
  /** Made from the thing, or for it (battered, a filter, a pastry), so it comes after the thing. */
  made: string[];
  /** The name without its describing words, and its other names, as text to look for a phrase in. */
  says: string;
  known: string;
  /** Lines of the same sort share this, so a brand's main product can lead. */
  sort: string;
  /** Ounces in one pack, for goods bought by the sack or the tin. */
  bulk: number;
}
const shapes = new Map<string, Shape>();
function shapeOf(line: Line): Shape {
  const known = shapes.get(line.id);
  if (known) return known;
  const d = line.description;
  const cut = d.search(/\bWITH\b|\bW\/|\bFOR\b|\bIN\b|&|\bFLAVOR|\bFLV\b|,|\(/);
  const name = nameWords(cut > 3 ? d.slice(0, cut) : d);
  const first: string[] = [];
  const near: string[] = [];
  let sorted = false;
  for (const [i, word] of name.entries()) {
    // Shoyu ramen is ramen.
    if (word === "shoyu") continue;
    (sorted ? near : first).push(word);
    if (SORT.has(word) && i < 2) sorted = true;
    else if (!DESCRIBES.has(word)) break;
  }
  const others = alsoCalled(d).map((n) => nameWords(n).join(" "));
  const each = readLine(line).each;
  const shape: Shape = {
    first,
    near,
    also: others.flatMap((n) => n.split(" ")),
    name,
    rest: [...nameWords(d), ...nameWords(spellOut(d))],
    made: nameWords(`${(d.match(MADE) ?? []).join(" ")}${line.brand === "CHEF BOYARDEE" ? " boyardee" : ""}`),
    says: ` ${name.filter((w, k) => k >= first.length || !DESCRIBES.has(w)).join(" ")} `,
    known: `| ${others.join(" | ")} |`,
    sort: name.slice(0, 2).join(" "),
    bulk: SACKS.test(d) && each ? each.n * (OUNCES[each.unit] ?? 0) : 0,
  };
  shapes.set(line.id, shape);
  return shape;
}

/** How plainly a line is the thing, among the lines that are. */
function plainness({ first, near, also, name, rest, made, says, known }: Shape, words: string[]): number {
  const aside = made.length > 0 && !made.some((m) => words.some((w) => m.startsWith(w)));
  let score = aside ? -3.5 : 0;
  // "Tomato sauce" is TOMATO SAUCE before it is tomatoes in sauce.
  if (words.length > 1 && !aside) {
    const phrase = ` ${words.join(" ")} `;
    // SAUCE BBQ, WRAPPER LUMPIA: the sort of thing is printed first.
    if (says.startsWith(` ${[words.at(-1), ...words.slice(0, -1)].join(" ")} `)) score += 2;
    if (says.startsWith(phrase)) score += 5;
    else if (known.includes(phrase) || says.includes(phrase)) score += 1;
  }
  // The whole of one of its other names.
  if (known.includes(`| ${words.join(" ")} |`)) score += 1;
  const starts = (list: string[], w: string) => w.length > 2 && list.some((t) => t.startsWith(w));
  for (const w of words) {
    if (first.includes(w)) score += 8;
    else if (near.includes(w) || also.includes(w)) score += 6;
    else if (starts(first, w)) score += 5;
    else if (name.includes(w)) score += 4;
    else if (starts(name, w) || starts(also, w)) score += 3;
    else if (starts(rest, w)) score += 2;
    else score += 1;
  }
  return score;
}

/** The plainest first, then a brand's main product, then the bigger sacks and tins, then the order it's printed in. */
function inOrder(lines: Line[], words: string[]): Line[] {
  const byBrand = new Map<string, number>();
  const rows = lines.map((line, order) => {
    const shape = shapeOf(line);
    const r = readLine(line);
    const brand = words.some((w) => r.brand.has(w) && !r.words.has(w));
    if (brand) byBrand.set(shape.sort, (byBrand.get(shape.sort) ?? 0) + 1);
    return { line, order, shape, brand, score: plainness(shape, words) };
  });
  const usual = (row: (typeof rows)[number]) => (row.brand ? (byBrand.get(row.shape.sort) ?? 0) : 0);
  // A brand by itself: its own name printed in one description shouldn't outrank its other lines.
  const onlyBrand = words.length === 1 && rows.length > 0 && rows.every((r) => r.brand);
  return rows
    .sort((a, b) => (onlyBrand ? 0 : b.score - a.score) || usual(b) - usual(a) || b.shape.bulk - a.shape.bulk || a.order - b.order)
    .map((r) => r.line);
}

/* ---------------------------------------------------------------- the whole shelf */

/** A search for a part of the truck, or a shelf of it, rather than a thing. */
const SHELVES: [RegExp, PlaceId, string?][] = [
  [/^non[- ]?foods?( items?| supplies)?$|^supplies$/, "nonfood"],
  [/^sea ?foods?$/, "seafood"],
  [/^poultry$/, "poultry"],
  [/^produce$/, "produce"],
  [/^(frozen )?(vegetables?|veggies?|vegs?)$/, "produce", "vegetables"],
  [/^frozen (fruits?|berries)$/, "produce", "fruit"],
  [/^dry (goods?|foods?)$/, "dry"],
  [/^house ?hold( items?| goods)?$/, "household"],
  [/^cleaning( supplies| products?| (?:the )?(?:floors?|kitchens?|stuff|surfaces?|tables?|counters?))?$|^cleaners?$|^janitorial( supplies)?$/, "household", "cleaning"],
  [/^personal care$/, "personal"],
  [/^snacks?$/, "dry", "snacks"],
  [/^spices?$/, "dry", "spices"],
  [/^(drinks?|beverages?)$/, "dry", "drinks"],
  [/^dried goods$/, "dry", "dried"],
];
const shelved = (typed: string) => SHELVES.some(([is]) => is.test(typed));
function shelf(all: Line[], typed: string): Line[] | null {
  const [, id, kindId] = SHELVES.find(([is]) => is.test(typed)) ?? [];
  const place = placeById(id ?? null);
  if (!place) return null;
  const kind = place.kinds.find((k) => k.id === kindId);
  return all.filter((l) => l.places.includes(place.id) && (!kind || isKind(l.description, kind)));
}

/* ---------------------------------------------------------------- brands */

/** Letters and numbers only, a word at a time, so "Hunt's", "hunts" and "HUNT'S" are the same. */
function plainTokens(text: string): { key: string; at: number; end: number }[] {
  return [...plainText(text).matchAll(/[a-z0-9]+(?:['.][a-z0-9]+)*'?/g)]
    .map((m) => ({ key: m[0].replace(/[^a-z0-9]/g, "").replace(/(?<=[a-z]{3})s$/, ""), at: m.index, end: m.index + m[0].length }))
    .filter((t) => t.key !== "and" && t.key !== "n");
}
interface Brands {
  whole: Map<string, Set<Line>>;
  /** The start or end of a longer brand: "lee kum", "spunkmeyer". */
  part: Map<string, Set<Line>>;
}
let brandsKnown: Brands | null = null;
function brandsOf(all: Line[]): Brands {
  if (brandsKnown) return brandsKnown;
  const whole = new Map<string, Set<Line>>();
  const part = new Map<string, Set<Line>>();
  const add = (to: typeof whole, key: string, line: Line) => to.set(key, (to.get(key) ?? new Set()).add(line));
  for (const line of all) {
    const printed = line.brand.replace("PHEONIX", "PHOENIX");
    // "SWIFT/IBP" is on both shelves.
    for (const name of new Set([printed, ...printed.split("/")])) {
      const tokens = plainTokens(name).map((t) => t.key);
      if (tokens.length === 0) continue;
      add(whole, tokens.join(""), line);
      for (let from = 0; from < tokens.length; from += 1)
        for (let to = from + 1; to <= tokens.length; to += 1)
          if (to - from < tokens.length) add(part, tokens.slice(from, to).join(""), line);
    }
  }
  return (brandsKnown = { whole, part });
}
interface Branded {
  lines: Line[];
  /** What was typed besides the brand. */
  rest: string;
  /** The brand's name is also the name of something to buy: "crab", "squid", "spoon". */
  common: boolean;
  /** Only some of the brand's name was typed. */
  partly: boolean;
}
/** Brands printed as the place a thing comes from, or that read as one. "French fries" aren't by French's. */
const PLACE_NAMES = /^(?:china|korean?|taiwan|thailand|philippine|australian?|canada|poland|danish|norwegian|french|california|wisconsin)$/;
/** The longest brand in what was typed. */
function brandIn(all: Line[], text: string, book: Book): Branded | null {
  const { whole, part } = brandsOf(book.every);
  const here = all === book.every ? null : new Set(all);
  const tokens = plainTokens(text);
  for (const from of [whole, part])
    for (let size = Math.min(6, tokens.length); size > 0; size -= 1)
      for (let at = 0; at + size <= tokens.length; at += 1) {
        const run = tokens.slice(at, at + size);
        const lines = [...(from.get(run.map((t) => t.key).join("")) ?? [])].filter((l) => !here || here.has(l));
        const [first, last] = [run[0], run[run.length - 1]];
        if (lines.length === 0 || !first || !last) continue;
        const words = run.map((t) => single(t.key));
        const listed = (w: string) => FORMS.has(w) || isWholeWord(w) || HOW.has(w) || FILLER.has(w) || (from === part && (book.words.has(w) || w.length < 3 || /\d/.test(w)));
        if (from === part && words.every(listed)) continue;
        return {
          lines,
          rest: `${text.slice(0, first.at)} ${text.slice(last.end)}`.replace(/\s+/g, " ").trim(),
          partly: from === part,
          // "French" is a place, and "French's" is the mustard.
          common: words.length === 1 && (listed(words[0] ?? "") || PLACE_NAMES.test(words[0] ?? "")) && !/^french'?s$/i.test(text.slice(first.at, last.end)),
        };
      }
  return null;
}

/* ---------------------------------------------------------------- the answer */

/** An answer to one thing. */
interface Reply {
  found: Line[];
  close: Line[];
  /** Every size, count and way of preparing it was met. */
  exact: boolean;
}
const reply = (found: Line[], close: Line[] = [], exact = true): Reply => ({ found, close: [...new Set(close)].filter((l) => !found.includes(l)), exact });

/** Lines for something else that a kitchen might take instead, nearest first. */
function closeTo(all: Line[], words: string[]): Line[] {
  const rows = inOrder(all.filter((line) => readLine(line).near.length > 0), words).flatMap((line) => {
    const r = readLine(line);
    const near = r.near.find(
      ({ tokens }) =>
        tokens.length > 0 &&
        tokens.every((t) => words.includes(t)) &&
        words.every((w) => tokens.includes(w) || r.words.has(w) || HOW.has(w))
    );
    return near ? [{ line, rank: near.rank }] : [];
  });
  return rows.sort((a, b) => a.rank - b.rank).map((row) => row.line);
}

/** How far a line's count is from the one asked for. */
function countAway(r: Read, [low, high]: [number, number]): number {
  return Math.min(
    999,
    ...[...r.counts].map((pair) => {
      const [a = "", b = ""] = pair.split("/");
      return Math.abs((a === "u" ? Number(b) - 1 : (Number(a) + Number(b)) / 2) - (low + high) / 2);
    })
  );
}

interface Question {
  terms: Term[];
  how: string[];
  parts: Part[];
  said: string[];
  within?: string[];
  /** Every one of the lines is the thing already: a brand by itself. */
  given?: boolean;
}
function answer(all: Line[], pages: Book, { terms, how, parts, said, within = [], given = false }: Question): Reply | null {
  const before = terms.filter((term) => !within.includes(term.word)).length || terms.length;
  // A line that's only close to exactly this isn't this.
  const onlyClose = (r: Read) => r.near.some((n) => n.tokens.length === said.length && n.tokens.every((w, i) => w === said[i]));
  const things =
    terms.length > 0
      ? all.filter((line) => isThing(readLine(line), terms, pages, before) && !onlyClose(readLine(line)))
      : all;
  if (things.length === 0) return null;
  const every: Part[] = [...how.map((w): Part => ({ kind: "how", weight: 4, met: (r) => yes(r.words.has(w) || r.marks.has(w)) })), ...parts];
  const rows = things.map((line) => {
    const r = readLine(line);
    const met = every.map((p) => p.met(r, line));
    return { line, met, score: met.reduce<number>((sum, m, i) => sum + (m * (every[i]?.weight ?? 0)) / 2, 0) };
  });
  const best = Math.max(...rows.map((r) => r.score));
  // With nothing named, only a whole answer is an answer.
  if (terms.length === 0 && !given && (every.length === 0 || !rows.some((r) => r.met.every((m) => m > 0)))) return null;
  const ordered = (lines: Line[], met: (0 | 1 | 2)[]) =>
    inOrder(lines, said.filter((w) => !HOW.has(w) || met[how.indexOf(w)] !== 0));
  const top = rows.filter((r) => r.score === best);
  const lead = ordered(top.map((r) => r.line), top[0]?.met ?? [])[0];
  const met = top.find((r) => r.line === lead)?.met ?? [];
  let found = ordered(top.filter((r) => r.met.every((m, i) => m === met[i])).map((r) => r.line), met);
  // A count by itself is nearly always shrimp.
  if (terms.length === 0 && parts.some((p) => p.kind === "count")) {
    const shrimp = (l: Line) => (readLine(l).heads.has("shrimp") ? 0 : 1);
    found = [...found].sort((a, b) => shrimp(a) - shrimp(b));
  }
  if (met.every((m) => m > 0)) {
    // Ten 2 lb bags are 20 lb of shrimp too, after the 20 lb box.
    const adds = rows.filter((r) => !found.includes(r.line) && r.met.every((m) => m > 0)).map((r) => r.line);
    return reply([...found, ...ordered(adds, met)]);
  }
  const asked = every.find((p, i) => met[i] === 0 && p.pair)?.pair;
  if (asked && found.some((l) => countAway(readLine(l), asked) < 999))
    found = found
      .map((line, i) => ({ line, i, away: countAway(readLine(line), asked) }))
      // Dried shrimp has no count to compare.
      .filter((row) => row.away < 999)
      .sort((a, b) => a.away - b.away || a.i - b.i)
      .map((r) => r.line);
  return reply(found, [], false);
}

const inName = (l: Line, words: string[]) => {
  const r = readLine(l);
  return words.every((w) => r.raw.has(w) || r.words.has(w) || r.marks.has(w));
};
/** Packed the way that was asked for, with the words in the name, though it may be something else. */
const inTheName = (all: Line[], words: string[], parts: Part[], but: Line[] = []) =>
  inOrder(all.filter((l) => inName(l, words) && parts.every((p) => p.met(readLine(l), l) > 0) && !but.includes(l)), words);

/** The words typed, printed side by side: "rice stick", "beef gyoza", and "dishwashing" for DISH WASHING. */
function printedTogether(all: Line[], text: string): Line[] {
  const typed = wordsIn(plainText(text));
  const whole = typed.join("");
  if (whole.length < 5 || /\d/.test(text)) return [];
  return all.filter((l) => {
    const { run, named } = readLine(l);
    for (let from = 0; from < run.length; from += 1) {
      if (!whole.startsWith(run[from] ?? "")) continue;
      let sofar = "";
      let to = from;
      while (to < run.length && sofar.length < whole.length) sofar += run[to++] ?? "";
      // One word that's one word there too is only a word in the name. And "dragon fruit" isn't fruit by Dragon.
      if (sofar === whole && (typed.length > 1 || to - from > 1) && (from >= named || to - named > 1)) return true;
    }
    return false;
  });
}

/** One reading of some words, spelled as they are. */
function read(all: Line[], pages: Book, text: string, open: boolean, given = false): Reply | null {
  const { words: list, within, parts } = takeApart(text);
  if (list.length === 0 && parts.length === 0) return given ? reply(all) : null;
  if (list.length === 0) {
    const plain = answer(all, pages, { terms: [], how: [], parts, said: [], given });
    // "U15" is a count, and only shrimp is counted that way.
    return plain ?? (!given && parts.length === 1 && parts[0]?.pair && /\bu ?\/? ?\d|under/.test(text) ? read(all, pages, `${text} shrimp`, false) : null);
  }

  // A bag of rice is rice. A trash bag is a bag.
  let held = list;
  if (list.length > 1 && list.some((w) => HOLDS.has(w))) {
    const without = list.filter((w) => !HOLDS.has(w));
    const terms = list.filter((w) => !HOW.has(w)).map((w) => termFor(pages, w, false));
    const real = terms.every((x): x is Term => !!x) && all.some((l) => isThing(readLine(l), terms, pages));
    // "Paper bags" aren't paper.
    if (without.some((w) => !VAGUE.has(w)) && !real) held = without;
  }
  const thingWords = held.filter((w) => !HOW.has(w));
  // "16/20 peeled" names nothing, and every part of it is still on a line.
  if (thingWords.length === 0 && parts.length > 0) {
    const bare = answer(all, pages, { terms: [], how: held, parts, said: held });
    if (bare) return bare;
  }
  const named = thingWords.length > 0 ? thingWords : held;
  const how = thingWords.length > 0 ? held.filter((w) => HOW.has(w)) : [];
  const terms = named.map((w) => termFor(pages, w, open && w === list[list.length - 1]));
  let near = closeTo(all, held);
  // A tray can be the thing itself.
  if (near.length === 0 && held !== list) near = closeTo(all, list);
  if (terms.every((x): x is Term => !!x)) {
    const first = answer(all, pages, { terms, how, parts, said: held, within });
    // "Whole milk" isn't milk with a part missing: there's something closer to offer.
    if (first && !first.exact && parts.length === 0 && near.length > 0) return reply([], near, false);
    // "Shrimp 10/33 ct" is a pack of shrimp shumai. The pack is printed, and so is the word.
    const packed = parts.length > 0 ? inTheName(all, held, parts, first?.found) : [];
    if (packed.length > 0 && (!first || (!first.exact && parts.some((p) => p.kind === "pack" || p.kind === "count" || p.kind === "size")))) return reply(packed, first?.found);
    if (first) {
      const word = terms[0];
      const also =
        terms.length === 1 && word && !word.begun && how.length === 0 && parts.length === 0
          ? inOrder(all.filter((l) => readLine(l).flat.includes(` ${word.word} `) && !readLine(l).heads.has(word.word)), [word.word])
          : [];
      return reply(first.found, [...first.close, ...packed, ...near, ...also], first.exact);
    }
  }
  if (near.length > 0) return reply([], near, false);
  // A cut we don't list of an animal we do.
  const animal = named.filter((w) => ANIMALS.has(w));
  if (animal.length > 0 && animal.length < named.length && named.every((w) => ANIMALS.has(w) || CUTS.has(w))) {
    const kept = animal.map((w) => termFor(pages, w, false));
    const cuts = kept.every((x): x is Term => !!x) && answer(all, pages, { terms: kept, how: [], parts: [], said: animal });
    if (cuts) return { ...cuts, exact: false };
  }
  return null;
}

/** The whole brand first, then the rest of what was typed among its lines. */
function branded(all: Line[], pages: Book, text: string, open: boolean): Reply | null {
  const brand = brandIn(all, text, pages);
  if (!brand) return null;
  const { lines, rest, common, partly } = brand;
  // "Dragon fruit" is a fruit, not fruit by Dragon.
  if (!takeApart(rest).words.every((w) => takeApart(text).words.includes(w))) return null;
  const plain = read(all, pages, text, open);
  const asked = takeApart(rest);
  if (asked.words.length + asked.parts.length === 0) {
    const theirs = inOrder(lines, takeApart(text).words);
    if (/\bbrand\b/.test(text) || !plain?.exact || plain.found.length === 0) return reply(theirs);
    // "Crab" is crab. The biscuits with that name on the box come after it.
    if (common && plain.found.some((l) => !lines.includes(l) && inName(l, takeApart(text).words))) return reply(plain.found, [...theirs, ...plain.close]);
    // Best Foods makes mayonnaise. A food tray isn't one of theirs.
    const typedAll = wordsIn(plainText(text));
    const others = typedAll.length < plainTokens(text).length ? [] : plain.found.filter((l) => !lines.includes(l) && inName(l, typedAll));
    return reply([...theirs, ...others], others.length > 0 ? plain.close : []);
  }
  const theirs = read(lines, pages, rest, open, true);
  const having = lines.filter((l) => inName(l, asked.words) && asked.parts.every((p) => p.met(readLine(l), l) > 0));
  // "Spare ribs" are ribs, not ribs by Spare Time. "China crab" is any crab from there.
  if ((partly || common) && plain?.exact && plain.found.length > 0)
    return !partly && PLACE_NAMES.test(takeApart(text).words[0] ?? "") && asked.words.length > 0 ? reply([...new Set([...plain.found, ...(theirs?.exact ? theirs.found : []), ...having])], plain.close) : plain;
  // A name that's also a food only counts as the brand beside something else of theirs: "crab 10 lb" is crab.
  if (theirs && theirs.exact && theirs.found.length > 0 && !(common && asked.words.length === 0 && plain && plain.found.length > 0))
    return asked.words.length > 0 ? reply([...theirs.found, ...inOrder(having.filter((l) => !theirs.found.includes(l)), asked.words)], theirs.close) : theirs;
  // "Franks 5/4 lb" is hot dogs, though Frank's is a brand of sauce.
  const { words, parts } = takeApart(text);
  const packed = parts.length > 0 ? inTheName(all, words, parts) : [];
  if (packed.length > 0) return reply(packed, theirs?.found);
  // "Dragon drinking" is their DRINKING WATER: everything typed is there, if not as the name of the thing.
  if (having.length > 0) return reply(inOrder(having, asked.words));
  if (plain && plain.found.length > 0 && (common || partly || (plain.exact && words.length > asked.words.length))) return plain;
  if (common || partly) return null;
  // Theirs, though not in that size.
  if (theirs && theirs.found.length > 0) return theirs;
  if (asked.words.length > 0 && asked.words.every((w) => HOW.has(w) || HOLDS.has(w))) return reply(inOrder(lines, []), [], false);
  // They list the brand, and they list the thing, but not that brand of it.
  const others = asked.words.some((w) => pages.words.has(w)) ? read(all, pages, rest, open) : null;
  // "Silver Swan" isn't by Swan. It's another brand.
  if (!some(others)) return null;
  return reply([], [...(others?.found ?? []), ...(others?.close ?? []), ...inOrder(lines, [])], false);
}

const asPrinted = (s: string) => plainText(s).replace(/[^a-z0-9]+/g, " ").trim();
let printedNames: Map<string, Line[]> | null = null;
/** A name typed just as it's printed, with or without the brand before it, or the brand or the pack after it. */
function byName(all: Line[], { every }: Book, text: string): Line[] | null {
  if (!printedNames) {
    const names = (printedNames = new Map<string, Line[]>());
    for (const line of every)
      for (const key of new Set([asPrinted(line.description), asPrinted(`${line.brand} ${line.description}`)])) names.set(key, [...(names.get(key) ?? []), line]);
  }
  const typed = asPrinted(text);
  const same = printedNames.get(typed)?.filter((l) => all.includes(l));
  if (same?.length) return typed.includes(" ") ? same : null;
  const words = typed.split(" ");
  for (let n = words.length - 1; n > 1; n -= 1) {
    const lines = printedNames.get(words.slice(0, n).join(" "));
    const extra = words.slice(n).join(" ");
    const whole = lines?.filter((l) => ` ${asPrinted(`${l.brand} ${l.packSize} ${l.itemNumber} ${l.brand}`)} `.includes(` ${extra} `));
    if (whole && whole.length > 0) return whole;
  }
  return null;
}

/** All the ways of reading some words, before anything is taken for a misspelling. */
function look(all: Line[], pages: Book, text: string, open: boolean): Reply | null {
  const named = byName(all, pages, text) ?? shelf(all, text.toLowerCase());
  if (named) return reply(named);
  const seen = branded(all, pages, text, open) ?? read(all, pages, text, open);
  if (seen?.exact && seen.found.length > 0) return seen;
  const together = printedTogether(all, text);
  if (together.length === 0) return seen;
  // "Meatloaf" isn't MEAT LOAF MIX. More than one word, side by side, is what they asked for.
  const thing = /[^a-z]/i.test(text.trim()) || together.some((l) => [...readLine(l).heads].some((h) => h.length > 2 && single(text.toLowerCase()).endsWith(h)));
  return reply(inOrder(together, takeApart(text).words), [...(seen?.found ?? []), ...(seen?.close ?? [])], thing);
}

const some = (r: Reply | null): r is Reply => !!r && r.found.length + r.close.length > 0;

/** The same words with one run together or split: "porkbelly", "tall boy". */
function otherSpacings(pages: Book, text: string, all: Line[]): string[] {
  const tokens = text.split(" ");
  const tries: string[] = [];
  const known = (w: string) => pages.words.has(single(w)) || HOW.has(single(w));
  tokens.forEach((token, i) => {
    const put = (as: string, n = 1) => tries.push([...tokens.slice(0, i), as, ...tokens.slice(i + n)].join(" "));
    if (/^[a-z]{6,}$/.test(token) && !known(token))
      for (let at = 3; at <= token.length - 3; at += 1) {
        const [a, b] = [token.slice(0, at), token.slice(at)];
        if (known(a) && known(b) && all.some((l) => readLine(l).words.has(single(a)) && readLine(l).words.has(single(b)))) put(`${a} ${b}`);
      }
    const next = tokens[i + 1];
    if (next && /^[a-z]+$/.test(token + next) && known(token + next)) put(token + next, 2);
  });
  return tries;
}

/** The same words with the ones that aren't words put right. */
function otherSpellings(pages: Book, text: string, open: boolean): string[] {
  const { words } = takeApart(text);
  const guesses = new Map<string, string[]>();
  words.forEach((w, i) => {
    const fine = termFor(pages, w, open && i === words.length - 1) && !SLIPS[w];
    if (!fine) guesses.set(w, meant(pages, w));
  });
  let tried = [""];
  let changed = false;
  for (const token of text.split(/(?<=[^a-z'])|(?=[^a-z'])/i)) {
    const w = single(token.replace(/'/g, ""));
    const options = guesses.get(SHORT[w] ?? w) ?? [];
    if (options.length > 0) changed = true;
    tried = tried.flatMap((sofar) => [...options.map((o) => sofar + spoken(o)), ...(options.length > 0 ? [] : [sofar + token])]).slice(0, 24);
  }
  return changed ? tried.filter((t) => t !== text) : [];
}

interface Looked extends Reply {
  /** The words these lines answer, where they aren't quite the ones typed. */
  as: string;
}
/** The answer for one thing. */
function lookUp(all: Line[], pages: Book, core: string, open: boolean): Looked | null {
  const plain = look(all, pages, core, open);
  if (some(plain)) return { ...plain, as: core };
  for (const text of otherSpacings(pages, core, all)) {
    const spaced = look(all, pages, text, false);
    if (spaced && spaced.found.length > 0) return { ...spaced, as: text };
  }
  // "Soda" is only there in BAKING SODA.
  const words = wordsIn(plainText(core)).filter((w) => !LEFT_OUT.has(w) && !CARTON.has(w));
  const phrase = ` ${words.join(" ")} `;
  const besides = words.length > 0 && !/\d/.test(core) ? all.filter((l) => ` ${readLine(l).run.join(" ")} `.includes(phrase) && inName(l, words)) : [];
  if (besides.length > 0) return { ...reply([], inOrder(besides, words), false), as: core };
  for (const text of otherSpellings(pages, core, open)) {
    const put = look(all, pages, text, false);
    if (some(put)) return { ...put, exact: false, as: text };
  }
  return null;
}

/* ---------------------------------------------------------------- item numbers */

let byNumber: Map<string, Line> | null = null;
let byValue: Map<number, Line[]> | null = null;
const NUMBERED = /^(?:(?:item|items|product|code|sku|number|numbers|num|no|nos|and|or)\b[\s.:]*|[#\s,;&])*/;
/** "961-620" is 961620, and "120-150" is a range. */
const joinNumber = (text: string) => text.replace(/(?<![\d-])(\d{3})[ -](\d{3})(?![\d-])/g, (as, a: string, b: string) => (byNumber?.has(a + b) ? a + b : as));
const NUMBER = /(?<![\w./-])\d+(?![\w./-]| ?(?:lb|oz|ct|count|gal|g|ml|kg)\b)/g;
/** One or more item numbers, exactly as they're printed, zeros and all. Zeros typed in front are part of the number. */
function numbered(all: Line[], core: string, late = false): Reply | null {
  byNumber ??= new Map(all.map((l) => [l.itemNumber, l]));
  if (!byValue) {
    byValue = new Map();
    for (const l of all) byValue.set(Number(l.itemNumber), [...(byValue.get(Number(l.itemNumber)) ?? []), l]);
  }
  const text = joinNumber(core);
  const exact = [...new Set(text.match(NUMBER) ?? [])].flatMap((n) => (n.length > 4 ? (byNumber?.get(n) ?? []) : []));
  if (exact.length > 0) return reply(exact, exact.flatMap((l) => byValue?.get(Number(l.itemNumber)) ?? []));
  const only = text.replace(NUMBERED, "");
  const starts = /^\d{2,}$/.test(only) ? all.filter((l) => l.itemNumber.startsWith(only)) : [];
  // The maker's own codes, whole: 01315504-01.
  const inName = /\d/.test(only) && only.length > 3 ? all.filter((l) => readLine(l).codes.has(only)) : [];
  if (inName.length > 0) {
    // Zeros in front start an item number first.
    const lines = only.startsWith("0") ? [...new Set([...starts, ...inName])] : inName;
    return reply(lines, [...starts, ...(/^\d+$/.test(only) ? (byValue.get(Number(only)) ?? []) : [])]);
  }
  // A pack printed in letters: C.W.
  if (/^[a-z]\.[a-z]\.?$/.test(only)) {
    const packs = all.filter((l) => asPrinted(l.packSize) === asPrinted(only));
    if (packs.length > 0) return reply([...packs, ...all.filter((l) => ` ${asPrinted(l.description)} `.includes(` ${asPrinted(only)} `))]);
  }
  // "#10" is a can.
  if (!/^\d{2,}$/.test(only) || /^#\d{1,2}$/.test(text.trim())) return null;
  const same = byValue.get(Number(only)) ?? [];
  if (only.startsWith("0")) return starts.length > 0 ? reply(starts) : same.length > 0 ? reply(same) : reply([], [], false);
  const named = /[a-z#]/.test(text);
  if (same.length > 0 && (named || only.length > 2)) return reply(same, only.length > 2 ? starts : []);
  if (only.length < 4 && !named && !late) return null;
  const within = all.filter((l) => l.itemNumber.replace(/^0+/, "").startsWith(only));
  return only.length > 5 ? reply([], [], false) : reply([...starts, ...within.filter((l) => !starts.includes(l))]);
}

/* ---------------------------------------------------------------- which words a line answers */

/** What a thing comes in. "5 bags of rice" is an amount of rice. */
const COMES_IN = /^(?:case|cs|carton|box|bag|sack|pack|pk|package|pkg|pail|pallet|bucket|bottle|can|jar|jug|tub|bundle|crate|tin|drum|pouch|each|ea|lb|oz|pound|ounce|gallon|gal|kilo|kg|piece|pc|pair|dozen|ct|count)$/;
/**
 * The words typed that a line doesn't answer. Each one is part of the line's name, brand, number, pack or kind,
 * or it's an amount, or it's filler. Anything else is something only a person can answer.
 */
export function leftOver(line: Line, typed: string): string[] {
  const date = typed.match(DATE);
  if (date) return date;
  const r = readLine(line);
  const printed = asPrinted(`${line.brand} ${line.description} ${line.packSize} ${line.itemNumber}`);
  if (` ${printed} `.includes(` ${asPrinted(typed)} `) && asPrinted(typed)) return [];
  const unsure = typed.toLowerCase().match(PRICED) ?? typed.toLowerCase().match(UNSURE_HOW_MANY);
  if (unsure) return unsure;
  let mine = false;
  const text = joinNumber(typed.toLowerCase()).replace(NUMBER, (n) => {
    if (n.length < 2 || !(line.itemNumber.startsWith(n) || Number(n) === Number(line.itemNumber) || line.itemNumber.replace(/^0+/, "").startsWith(n)) || (n.length < 3 && !/\b(?:item|number|no)\b/.test(typed))) return n;
    mine = true;
    return " ";
  });
  if (mine && !/[a-z0-9]/.test(text)) return [];
  const codes = text.split(/[\s,?()]+/).filter((t) => r.codes.has(t.replace(/^#/, "")));
  const { parts, all } = takeApart(codes.reduce((t, c) => t.replace(c, " "), text));
  const squashed = asPrinted(`${line.brand} ${line.description}`).replace(/ /g, "");
  const names = [...r.words, ...r.brand];
  const words = all.filter((w, i) => {
    if (FILLER.has(w) || COMES_IN.test(w) || r.words.has(w) || r.brand.has(w) || r.marks.has(w) || r.raw.has(w) || r.heads.has(w)) return false;
    // Still being typed.
    if (i === all.length - 1 && w.length > 2 && names.some((n) => n.startsWith(w))) return false;
    if (w.length > 4 && squashed.includes(w.replace(/[^a-z0-9]/g, ""))) return false;
    return true;
  });
  const unmet = parts.filter((p) => p.met(r, line) === 0);
  // One amount goes with the item: "20 lb", "5 cases". A second number could be anything.
  const amounts = unmet.filter((p) => p.kind === "size" || p.kind === "number");
  // Two things were asked about, and this is one of them.
  if (/ (?:and|&|plus) /.test(asTyped(typed)) && !/&|\bAND\b/.test(`${line.description} ${line.brand}`)) words.push("and");
  if (amounts.length > 1 || (amounts.length > 0 && parts.length > amounts.length)) words.push("amounts");
  if (unmet.length > amounts.length) words.push("size");
  return words;
}

/* ---------------------------------------------------------------- the search */

/** A date is never a size or an amount: "Jan 15", "by 12/31". */
const DATE =
  /\b(?:by |on |before |until |for )?(?:the )?(?:(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)(?:uary|ruary|ch|il|ust|ember|ober)?\.? \d{1,2}(?:st|nd|rd|th)?\b(?!\/)|(?<![\d/])\d{1,2}(?:st|nd|rd|th)\b)|\b(?:by|(?<!price |prices |quote )on|before|until) (?:0?[1-9]|1[0-2])\/(?:0?[1-9]|[12]\d|3[01])(?:\/\d{2,4})?(?! ?(?:lb|oz|ct|kg|gm|gal))\b/gi;
const SEPARATE = /\s*(?:[,;+/\n]|\band\b|&|\bplus\b|\balso\b|\bor\b)\s*/;
const NOTHING: Found = { kind: "none", lines: [], close: [], several: [], facts: [], produce: false };

/** "Rice for the Jan 5 party" is still rice for a party. */
const withoutDate = (query: string) =>
  query.replace(DATE, (date: string, at: number) => (/^for /i.test(date) && /^ [a-z]/i.test(query.slice(at + date.length)) ? "for the" : " "));

/** "3 cases oxtail 5 cases rice" is two things, with no comma between them. */
function apart(text: string): string {
  const amounts = [...text.matchAll(/\b\d+ (?:cases?|cs|bags?|box(?:es)?|cartons?|sacks?)\b(?: of)?/gi)];
  if (amounts.length < 2 || SEPARATE.test(text)) return text;
  const leads = amounts[0]?.index === 0;
  const cuts = leads ? amounts.slice(1).map((m) => m.index) : amounts.slice(0, -1).map((m) => m.index + m[0].length);
  return [0, ...cuts].map((at, i) => text.slice(at, cuts[i]).trim()).join(", ");
}

const oneThing = (all: Line[], pages: Book, text: string, open = false): Looked | null => {
  const number = numbered(all, text);
  if (number) return { ...number, as: text };
  const thing = lookUp(all, pages, text, open);
  // "961" is on no line, so it's the start of an item number.
  const starts = !thing && /^\d{3}$/.test(text) && numbered(all, text, true);
  return starts ? { ...starts, as: text } : thing;
};
/** Whether the lines are the very thing: every size met, and no word left over. */
const whole = (r: Looked) => {
  const first = r.found[0];
  return r.exact && !!first && (shelved(r.as) || leftOver(first, r.as).length === 0);
};

/** "Rice, oxtail and calamari": each found by itself, or none of them are. */
function eachOf(all: Line[], pages: Book, core: string, by: RegExp = SEPARATE): Found["several"] {
  const things: string[] = [];
  let sorts = 0;
  for (const part of core.split(by)) {
    const thing = hear(part).core;
    if (!thing) continue;
    // "6 boxes gloves large, 2 boxes medium": medium isn't a thing by itself.
    if (things.length > 0 && takeApart(thing).all.length > 0 && takeApart(thing).all.every((w) => HOW.has(w))) {
      sorts += 1;
      continue;
    }
    // "Jasmine rice, 25 lb" is one thing and its size.
    if (things.length > 0 && takeApart(thing).words.length === 0 && !/\d{5}/.test(thing)) things.push(`${things.pop() ?? ""} ${thing}`);
    else things.push(thing);
  }
  if (things.length + sorts < 2 || things.length > 8) return [];
  // "Rice for 300 people" is rice, once it isn't something by its whole name.
  const answers = things.map((thing) => {
    const r = oneThing(all, pages, thing);
    const typed = r && whole(r) ? thing : thing.replace(/ for \S.*$/, "");
    return { typed, r: typed === thing ? r : oneThing(all, pages, typed) };
  });
  const several = answers.flatMap(({ typed, r }) => (r && whole(r) ? [{ typed, lines: r.found }] : []));
  if (by === SEPARATE) return several;
  // Three words in a row are three things only if every one of them is, and no line is two of them: "soy sauce".
  const lines = several.flatMap((s) => s.lines);
  const apart = several.every((s) => s.lines.some((l) => readLine(l).heads.has(single(s.typed))));
  return several.length === things.length && apart && new Set(lines).size === lines.length ? several : [];
}

const CHILLED =
  /\b(?:produce|fruits?|vegetables?|veggies|berries|greens|herbs|lettuce|romaine|cabbages?|kale|spinach|celery|carrots?|cucumbers?|tomato(?:es)?|onions?|scallions?|leeks?|garlic|ginger|potato(?:es)?|bell ?peppers?|peppers?|jalapenos?|broccoli|cauliflower|zucchini|squash|eggplants?|radish|daikon|bok ?choy|asparagus|mushrooms?|beansprouts?|bean sprouts?|cilantro|parsley|basil|mint|avocados?|apples?|bananas?|oranges?|lemons?|limes?|grapes?|melons?|watermelons?|cantaloupes?|honeydew|papayas?|mango(?:es)?|pineapples?|strawberr(?:y|ies)|blueberr(?:y|ies)|raspberr(?:y|ies)|pears?|peach(?:es)?|plums?|kiwis?|dragon ?fruit)\b/;
/** Asked for as fresh, or something that's only ever sold fresh and isn't on the list. */
function isProduce(core: string, found: boolean): boolean {
  if (/\b(?:fresh|chilled)\b/.test(core)) return CHILLED.test(core) && !/\b(?:juice|paste|sauce|powder|frozen|canned)\b/.test(core);
  return !found && CHILLED.test(core) && core.split(" ").length < 3 && !/\b(?:juice|jam|jelly|pie|sauce|chips?|powder|oil|candy|cake|syrup|dried|canned|frozen)\b/.test(core);
}

let requests: string[] | null = null;
/** Words for things to eat, for the kit's reader of foods to leave out. */
const isFood = ({ words }: Book) => (word: string) => !!words.get(word)?.food && isWholeWord(word) && !HOW.has(word) && !HOLDS.has(word);
/** Words printed in names that only say where or which, so by themselves they aren't what a sentence is about. */
const PLACED = /^(?:.{1,3}|back|front|bottom|table|side|home|home ?style|style|whole|half|point|round|center|list|page|time|order|price|more|same|other|hold|pick|cost)$/;
/** The few printed names and brands that would themselves read as leaving something out: SWEET & LOW, LEE CHEUNG WO. */
const namesLikeRequests = (pages: Book) =>
  (requests ??= [...new Set(pages.every.flatMap((l) => [l.description, l.brand]))].filter((d) => /\b(?:NO|NON|FREE|LOW|WO|W\/O|W\/OUT|WITHOUT)\b/.test(d)));

/** The lines that print what was asked for, of the thing that was asked for. */
function printing(all: Line[], pages: Book, need: Need): Line[] {
  const lines = all.filter((l) => need.met(l.description));
  if (lines.length === 0) return [];
  const core = hear(need.rest).core;
  const { words, parts } = takeApart(core);
  if (words.every((w) => CARTON.has(w)) && parts.length === 0 && !/\d/.test(core)) return lines;
  const r = oneThing(all, pages, core);
  // Asked among every line, then kept to the ones that print it, so a sauce can't stand in for tomatoes.
  const among = r && whole(r) ? r.found.filter((l) => lines.includes(l)) : [];
  if (among.length > 0) return among;
  const alone = lookUp(lines, pages, core, false);
  return alone && whole(alone) ? alone.found : [];
}

/** Search the list. */
export function findLines(all: Line[], typed: string): Found {
  const query = typed.trim().replace(/\s+/g, " ");
  const lower = query.toLowerCase();
  const pages = bookOf(all);
  const named = byName(all, pages, query);
  if (named) {
    // "Coconut cream" is one line's whole name, and what three others are.
    const more = look(all, pages, hear(query).core, false);
    const also = more?.exact ? more.found.filter((l) => !named.includes(l) && leftOver(l, query).length === 0) : [];
    return { ...NOTHING, kind: "all", lines: [...named, ...also], close: (more?.close ?? []).filter((l) => !named.includes(l) && !also.includes(l)) };
  }
  const onShelf = shelved(lower) && shelf(all, lower);
  if (onShelf) return { ...NOTHING, kind: "all", lines: onShelf };

  const need = needIn(query, namesLikeRequests(pages), isFood(pages));
  if (need) {
    const lines = printing(all, pages, need);
    // Asked what's in an item by its number, the item can be shown. The answer still isn't on the list.
    const about = lines.length === 0 && need.contents && /\d{5}/.test(query) ? numbered(all, lower) : null;
    const kind = !lines[0] ? "unsure" : leftOver(lines[0], lower.replace(/\bor\b/g, " ")).length > 0 ? "closest" : "all";
    return { ...NOTHING, kind, lines: about?.found ?? lines };
  }

  const heard = hear(apart(withoutDate(query)));
  const service = serviceIn(query);
  if (service) {
    const thing = oneThing(all, pages, heard.core);
    // SHIP BISCUIT is a biscuit.
    const itself = thing && whole(thing) && leftOver(thing.found[0] as Line, lower).length === 0;
    if (!itself) {
      const core = hear(service.rest).core;
      const about = takeApart(core).all.some((w) => !FILLER.has(w)) || /\d{4,}/.test(core) ? oneThing(all, pages, core) : null;
      const { words } = takeApart(core);
      // "What time" isn't something by Spare Time.
      const thing = about?.found[0];
      const lines = about && thing && whole(about) && (/\d{4,}/.test(core) || words.some((w) => readLine(thing).heads.has(w) || readLine(thing).words.has(w))) ? about.found : [];
      return { ...NOTHING, kind: "service", facts: service.facts, close: lines };
    }
  }

  const { core } = heard;
  if (!core) return NOTHING;
  const open = !/[\s?.!]$/.test(typed) && lower.endsWith(core);
  const several = (by = SEPARATE): Found | null => {
    const each = eachOf(all, pages, core, by);
    const every = each.length > 0 ? each : heard.full !== core ? eachOf(all, pages, heard.full, by) : [];
    return every.length > 0 ? { ...NOTHING, kind: "closest", several: every } : null;
  };

  let one = oneThing(all, pages, core, open);
  // "Man" may be the start of mango, but it isn't mango. "Time" isn't Spare Time.
  const begun = (l: Line) => isEveryday(core) && !readLine(l).raw.has(core) && !readLine(l).words.has(single(core)) && asPrinted(l.brand) !== core;
  if (one?.found[0] && begun(one.found[0])) one = { ...one, exact: false };
  if (one && whole(one)) {
    const found = heard.packs ? [...one.found].sort((a, b) => Number(readLine(b).packs === heard.packs) - Number(readLine(a).packs === heard.packs)) : one.found;
    // Everything around the thing counts too: "by Friday" is left over. "Do you carry" isn't.
    const left = found[0] ? leftOver(found[0], shelved(one.as) ? lower.replace(core, " ") : lower.replace(core, one.as)).filter((w) => !WANTING.has(w)) : [];
    return { ...NOTHING, kind: left.length > 0 ? "closest" : "all", lines: found, close: one.close, produce: isProduce(core, true) };
  }
  // Its own name, misspelled, is still its name.
  const nearest = one && (one.found[0] ?? one.close[0]);
  if (one && nearest && isOwnName(nearest, lower)) {
    const [lines, close] = one.found.length > 0 ? [one.found, one.close] : [one.close, []];
    return { ...NOTHING, kind: "all", lines, close, produce: isProduce(core, false) };
  }
  // "Tuna in oil or water" is one thing.
  if (SEPARATE.test(core) && !/\b(?:in|with) \w+ or \w+$/.test(core)) {
    const each = several();
    if (each) return each;
  }
  // "Imitation crab for california rolls": what it's for doesn't change what it is.
  const meantFor = core.match(/^(.+?) (?:for|with|from|contains?|containing|to (?:make|use|put|go)) \S/)?.[1];
  if (!one && meantFor) {
    const thing = oneThing(all, pages, meantFor);
    // What it's for stays in the text, so the message has it.
    if (thing) one = { ...thing, as: core.replace(meantFor, thing.as) };
  }
  if (!one && /^[a-z]+(?: [a-z]+){2,}$/.test(core)) {
    const each = several(/\s+/);
    if (each) return each;
  }
  // "Paper straws" are straws. The last word is the thing, and only the ones before it can go.
  if (!one) {
    const { words } = takeApart(meantFor ?? core);
    const last = words[words.length - 1];
    if (last && words.length > 1 && pages.words.has(last) && !VAGUE.has(last) && !HOW.has(last) && !CARTON.has(last)) {
      const known = words.filter((w, i) => i === words.length - 1 || pages.words.has(w)).map(spoken).join(" ");
      const closest = [known, spoken(last)].map((as) => ({ as, r: look(all, pages, as, false) })).find(({ r }) => some(r));
      if (closest?.r) one = { ...closest.r, as: core };
    }
  }
  // "Can you hold some pork belly til Saturday": the longest run of words that's something on the list.
  if (!one && (core.split(" ").length > 4 || /^(?:is|are|can|could|will|would|does|got|how|when|why)\b/.test(lower))) {
    const words = core.replace(/[,?.!]/g, " ").split(/\s+/);
    for (let size = Math.min(4, words.length - 1); size > 0 && !one; size -= 1)
      for (let at = 0; at + size <= words.length && !one; at += 1) {
        const run = words.slice(at, at + size);
        const last = single(run[size - 1] ?? "");
        if (run.some((w) => w.length < 3 || /\d/.test(w)) || PLACED.test(last) || HOW.has(last) || VAGUE.has(last) || CARTON.has(last) || !pages.words.get(last)?.printed || LEFT_OUT.has(run[0] ?? "")) continue;
        const thing = look(all, pages, run.join(" "), false);
        if (thing?.exact && thing.found.some((l) => readLine(l).heads.has(last))) one = { ...thing, as: core };
      }
  }
  const produce = isProduce(core, false);
  if (!one || one.found.length + one.close.length === 0) return { ...NOTHING, produce };
  return { ...NOTHING, kind: "closest", lines: [...one.found, ...one.close], produce };
}

/** Without its ending, so berry and berries are one word. */
const stem = (w: string) => w.replace(/ies$/, "y").replace(/ves$/, "f").replace(/(?<=[sxzo]|[cs]h)es$|(?<=[^s])s$/, "");
const letters = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** Whether only a line's own name, brand or number was typed, misspelled or not, and nothing else. */
export function isOwnName(line: Line, typed: string): boolean {
  const said = letters(typed);
  const full = [line.description, line.brand, `${line.brand} ${line.description}`, `${line.description} ${line.brand}`, line.itemNumber].map(letters);
  if (said && full.includes(said) && !/\?/.test(typed)) return true;
  const r = readLine(line);
  if (r.codes.has(typed.toLowerCase().replace(/^#/, "")) && ` ${letters(line.description)} `.includes(` ${said} `)) return true;
  // A size, a second thing, a question or a claim is more than a name.
  if (/[\d,;/+&?!$@\n]/.test(typed) || claimsIn(typed).claims.size > 0) return false;
  const words = said.split(" ");
  const own = letters(`${line.brand} ${line.description} ${spellOut(line.description)}`).split(" ");
  const meansOf = (w: string) => {
    const same = own.find((o) => stem(o) === stem(w));
    if (same || w.length < 4 || isEveryday(w) || isRealWord(w)) return same;
    return own.find((o) => o === SLIPS[w] || (o.length > 3 && o[0] === w[0] && slips(w, o) <= (w.length > 6 ? 2 : 1)));
  };
  const means = words.map(meansOf);
  if (new Set(means).size < words.length || means.includes(undefined)) return false;
  // "Soda" is a word in BAKING SODA, not its name.
  return means.some((o) => o && r.heads.has(single(o))) || letters(line.brand).split(" ").every((o) => means.includes(o));
}

/** Reads a line ahead of time, so the first search is as quick as the tenth. */
export function readAhead(line: Line) {
  readLine(line);
  shapeOf(line);
}
