import { foodInEnglish, putOff, saysNo, signature } from "../../kit/diet";
import { refusals, ruledOut as turnedOff } from "../../kit/guard";
import { splitOrder, withoutHeading } from "../../kit/order";
import { partsToShow, unsureWords } from "../../kit/plain";
import { claimsIn, claimsOn, needIn, type Need } from "./claims";
import { PRICED, SAYS_BYE, UNSURE_HOW_MANY, hear } from "./hear";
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
import type { Day } from "./facts";
import { NEAR_NAMES, alsoCalled, nearTo } from "./names";
import { isKind, placeById, type PlaceId } from "./sort";
import { SAID } from "./said";
import { alsoMeans, mustSay, PLAIN_OF, saysHow, UN } from "./means";
import { Reworded, noesIn, saidAgain, thingsIn, type Again } from "./kinds";
import { readNoes, type Is, type No } from "./noes";
import { asTyped, opposites, withoutParts } from "./trade";
import { cancelled, cheaper, condition, justThis, unsaidCut, notFrom, printsFrom } from "./asides";
import { lessRefused, printed as rowPrints } from "./lastcheck";
import { AMOUNT_FIRST, HEALTH, NO_FIRST, asTypedWord, eitherWay, learn, piecesOf, plainly, tornNames, tornNumbers, type Piece } from "./theirno";
import { ANIMALS, CARTON, CUTS, HOLDS, HOW, SHORT, SLIPS, VAGUE, isEveryday, isRealWord, isWholeWord, PLACES_NAMED } from "./words";

export type { Line } from "./read";
export { asFar, asTyped, partWaits } from "./starts";

/**
 * How a search went. The page says one of a few fixed things about it and nothing more: the rows show what's
 * printed, and a person at Luen Fung answers the rest.
 *
 *   all      every word typed was understood, and these lines answer it
 *   closest  a word was left over
 *   none     nothing to show
 *   unsure   it asks about an allergy, a diet or a claim, and no line prints the answer
 *   service  only a question for the company, with what's published about it
 *   order    more than one thing, each with its own answer in `parts`
 */
export interface Found {
  kind: "all" | "closest" | "none" | "unsure" | "service" | "order";
  lines: Line[];
  /** After the matches, lines near to what was asked for. */
  close: Line[];
  /** Every part of an order, in the order typed. */
  parts: OrderPart[];
  /** What's published, where the company was asked something or a place was named. */
  facts: string[];
  /** The desk it goes to, if not the main office. */
  to?: string;
  /** Fresh fruit or vegetables, which they carry chilled and don't print on the list. */
  produce: boolean;
  /** They said no to something, so the page offers nothing that could bring it back. */
  no: boolean;
  /** What they said no to, in their words, where the page read it and left it out. */
  leftOut: string[];
  /** Things that were typed and that these lines don't answer. */
  missed?: string[];
  /** Words that could turn the whole sentence around. The lines wait behind a button until they ask for them. */
  guess: boolean;
  /** "What do you sell": it's the whole list. */
  browse?: boolean;
  /** Brands they don't want that aren't on the list anyway. */
  unlisted?: string[];
  /** The list has it, and every line of it is what they said no to. */
  gone?: Gone;
  /** They asked for it without this, and no line prints which ones are. */
  cant?: "skin" | "bones";
  /** They said no pork, and what's here is plain meat with no pork in its name. */
  byName?: true;
  /** The day they'd come, so its hours go with the answer. */
  day?: Day;
  /** The one phrase that couldn't be told apart, in their words. It's said once, over all of it. */
  unclear?: string;
  /** What they both asked for and said no to. A person has to ask which. */
  torn?: string[];
  /** All of one thing but the brands they don't want: its name. */
  others?: string;
  /** What they most likely mean by it: "Just rice?" */
  just?: { said: string; q: string; number: boolean };
  /** What every line of it prints about itself, where they asked for that or something close to it. */
  marked?: Marked;
  /** What the rows can't settle, for a person to answer. */
  ask?: AskToo;
  /** Something after a no that they may want or may not, and the order put each way. */
  either?: { said: string; yes: string; no: string };
}
/** "Gluten-free soy sauce", printed that way. Or they need low sodium, and it says LESS SODIUM, which isn't the same. */
export interface Marked {
  name: string;
  mark: string;
  need?: string;
}
/** What there's nothing left of, and its one brand if that's all there is. */
export interface Gone {
  name: string;
  brand?: string;
}
/** Where it's from, a word the rest don't print, and how it should arrive. */
export interface AskToo {
  from?: true;
  word?: string;
  state?: string;
  price?: true;
  /** A cut they don't want that no row mentions. */
  cut?: string;
}
export interface OrderPart {
  marked?: Marked;
  ask?: AskToo;
  /** The buyer's own text for it. */
  typed: string;
  /** The thing itself, to name it in a sentence. */
  name: string;
  /** `note` is something said about the order, like "no substitutions". */
  kind: "all" | "closest" | "none" | "unsure" | "produce" | "note";
  lines: Line[];
  missed?: string[];
  gone?: Gone;
  cant?: "skin" | "bones";
  /** "All non breaded" was said of this too, and its lines don't print that. */
  untold?: string;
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
  const names = new Set(all.map((l) => l.brand.toLowerCase()).filter(Boolean));
  const made: Book = { every: all, words, brands };
  learn({
    named: (name) => { const its = lookUp(all, made, name, false); return its?.exact && its.found.length > 0 ? new Set(its.found.map((l) => l.id)) : null; },
    brand: (name) => names.has(name.toLowerCase().trim()),
    spelled: (word) => {
      if (word.length < 5 || /(?:ing|ed|ly)$/.test(word) || words.has(word) || words.has(single(word)) || brands.has(word) || isRealWord(word) || isEveryday(word) || FOODS_REFUSED.some((food) => food === single(word))) return undefined;
      return FOODS_REFUSED.find((food) => food[0] === word[0] && Math.min(slips(word, food), slips(single(word), food)) === 1) ?? meant(made, word)[0];
    },
  });
  return (book = made);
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
  // "Deer" isn't deep, and "pika" isn't pike. In a short word every letter counts.
  if (!by && (typed.length < 5 || /\d/.test(typed) || isRealWord(typed) || isEveryday(typed))) return [];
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
const OUNCES: Record<string, number | undefined> = { lb: 16, oz: 1, kg: 35.3, gal: 128, l: 33.8, ml: 0.034, g: 0.035, qt: 32 };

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
    .map((m) => ({ key: m[0].replace("pheonix", "phoenix").replace(/[^a-z0-9]/g, "").replace(/(?<=[a-z]{3})s$/, ""), at: m.index, end: m.index + m[0].length }))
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
function closeTo(all: Line[], words: string[], parts: Part[] = []): Line[] {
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
  // In the size that was asked for, first.
  const met = (line: Line) => parts.reduce((sum, p) => sum + p.met(readLine(line), line), 0);
  return rows.sort((a, b) => a.rank - b.rank || (parts.length > 0 ? met(b.line) - met(a.line) : 0)).map((row) => row.line);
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
    // "Flour 50 lb bag" is flour, though one flour says RED BAG.
    const sized = parts.length > 0 && without.some((w) => pages.words.get(w)?.food && FORMS.has(w));
    const real = !sized && terms.every((x): x is Term => !!x) && all.some((l) => isThing(readLine(l), terms, pages));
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
  let near = closeTo(all, held, parts);
  // A tray can be the thing itself.
  if (near.length === 0 && held !== list) near = closeTo(all, list, parts);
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
  if (together.length === 0) {
    // "Water softening salt" is SALT WATER SOFTENING: every word is on one line, in another order.
    const { words, parts } = takeApart(text);
    const own = words.filter((w) => !HOW.has(w));
    if (own.length < 2 || parts.length > 0 || !own.every((w) => pages.words.get(w)?.printed)) return seen;
    const every = inTheName(all, words, parts).filter((l) => own.every((w) => readLine(l).raw.has(w)));
    return every.length === 0 ? seen : reply(every, [...(seen?.found ?? []), ...(seen?.close ?? [])], !seen);
  }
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
  // "Chiken tigh": beside a meat that's spelled wrong too, a short word is one of its cuts.
  if ([...guesses].some(([w, as]) => ANIMALS.has(as[0] ?? w)))
    for (const [w, as] of guesses) if (as.length === 0 && w.length > 2 && !isEveryday(w)) guesses.set(w, [...CUTS].filter((cut) => cut[0] === w[0] && slips(w, cut) === 1));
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
  // Canned beans were asked for, and these are frozen.
  if (/^FROZEN/.test(line.description) && /\b(?:cans?|canned)\b/.test(typed.toLowerCase())) words.push("can");
  return words;
}

/* ---------------------------------------------------------------- the search */

/** A date is never a size or an amount: "Jan 15", "by 12/31". */
const DATE =
  /\b(?:by |on |before |until |for )?(?:the )?(?:(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)(?:uary|ruary|ch|il|ust|ember|ober)?\.? \d{1,2}(?:st|nd|rd|th)?\b(?!\/)|(?<![\d/])\d{1,2}(?:st|nd|rd|th)\b)|\b(?:by|(?<!price |prices |quote )on|before|until) (?:0?[1-9]|1[0-2])\/(?:0?[1-9]|[12]\d|3[01])(?:\/\d{2,4})?(?! ?(?:lb|oz|ct|kg|gm|gal))\b/gi;

/** "Rice for the Jan 5 party" is still rice for a party. */
const withoutDate = (query: string) =>
  query.replace(DATE, (date: string, at: number) => (/^for /i.test(date) && /^ [a-z]/i.test(query.slice(at + date.length)) ? "for the" : " "));

const oneThing = (all: Line[], pages: Book, text: string, open = false): Looked | null => {
  const number = numbered(pages.every, text);
  if (number) return { ...number, as: text };
  const thing = lookUp(all, pages, text, open);
  // "961" is on no line, so it's the start of an item number.
  const starts = !thing && /^\d{3}$/.test(text) && numbered(pages.every, text, true);
  return starts ? { ...starts, as: text } : thing;
};
/** Whether the lines are the very thing: every size met, and no word left over. */
const whole = (r: Looked) => {
  const first = r.found[0];
  return r.exact && !!first && (shelved(r.as) || leftOver(first, r.as).length === 0);
};

const CHILLED =
  /\b(?:produce|fruits?|vegetables?|veggies|berries|greens|herbs|lettuce|romaine|cabbages?|kale|spinach|celery|carrots?|cucumbers?|tomato(?:es)?|onions?|scallions?|leeks?|garlic|ginger|potato(?:es)?|bell ?peppers?|peppers?|jalapenos?|broccoli|cauliflower|zucchini|squash|eggplants?|radish|daikon|bok ?choy|asparagus|mushrooms?|beansprouts?|bean sprouts?|cilantro|parsley|basil|mint|avocados?|apples?|bananas?|oranges?|lemons?|limes?|grapes?|melons?|watermelons?|cantaloupes?|honeydew|papayas?|mango(?:es)?|pineapples?|strawberr(?:y|ies)|blueberr(?:y|ies)|raspberr(?:y|ies)|pears?|peach(?:es)?|plums?|kiwis?|dragon ?fruit)(?= (?:heads?|leaf|leaves|bunch(?:es)?)$|$)/;
const FRESH = /\b(?:fresh|chilled)\b/;
const KEPT_FOOD = /\b(?:juice|jam|jelly|pie|sauce|paste|chips?|powder|oil|candy|cake|syrup|dried|canned|frozen)\b/;
/** Asked for as fresh, or something that's only ever sold fresh and isn't on the list. "Banana ketchup" is a ketchup. */
function isProduce(core: string, found: boolean): boolean {
  if (!CHILLED.test(core) || KEPT_FOOD.test(core)) return false;
  return FRESH.test(core) || (!found && core.split(" ").length < 3);
}

let requests: string[] | null = null;
/** Words for things to eat, for the kit's reader of foods to leave out. */
const isFood = ({ words, every }: Book) => (word: string) =>
  !!words.get(word)?.food && isWholeWord(word) && !HOW.has(word) && !HOLDS.has(word) && !(brandsOf(every).whole.has(word) && !ANIMALS.has(word));
/** Words printed in names that only say where or which, so by themselves they aren't what a sentence is about. */
const PLACED = /^(?:.{1,3}|back|front|bottom|table|side|home|home ?style|style|whole|half|point|round|center|list|page|time|order|price|more|same|other|hold|pick|cost)$/;
/** The few printed names and brands that would themselves read as leaving something out: SWEET & LOW, LEE CHEUNG WO. */
const namesLikeRequests = (pages: Book) =>
  (requests ??= [...new Set(pages.every.flatMap((l) => [l.description, l.brand]))].filter((d) => /\b(?:NO|NON|FREE|LOW|WO|W\/O|W\/OUT|WITHOUT)\b/.test(d)));
let printedOnce: string[] | null = null;
const needOf = (text: string, pages: Book) => needIn(withoutBrandNo(text, pages), (printedOnce ??= pages.every.map((l) => l.description)), namesLikeRequests(pages), isFood(pages));

/** The brand of two words or more that something starts with: "sugar in the raw". Never "sugar", which is a food. */
function brandAt(text: string, pages: Book): { lines: Set<Line>; end: number } | null {
  const { whole } = brandsOf(pages.every);
  const tokens = plainTokens(text.slice(0, 60));
  if (!tokens[0] || !/^\W*$/.test(text.slice(0, tokens[0].at))) return null;
  for (let n = Math.min(tokens.length, 6); n > 1; n -= 1) {
    const last = tokens[n - 1];
    const lines = whole.get(tokens.slice(0, n).map((t) => t.key).join(""));
    if (last && lines && !/[,;\n]/.test(text.slice(tokens[0].at, last.end))) return { lines, end: last.end };
  }
  return null;
}
/** "No Fry Star" says nothing about what's fried. */
function withoutBrandNo(text: string, pages: Book): string {
  const plain = plainText(text);
  let left = text;
  for (const m of plain.matchAll(REFUSED)) {
    const after = plain.slice(m.index + m[0].length);
    const brand = brandAt(after, pages);
    if (!brand) continue;
    const said = m[0] + after.slice(0, brand.end);
    const at = left.toLowerCase().indexOf(said);
    if (at >= 0) left = `${left.slice(0, at)} ${left.slice(at + said.length)}`;
  }
  return left;
}

/** The lines that print what was asked for, of the thing that was asked for. */
function printing(all: Line[], pages: Book, need: Need, rest = need.rest): Line[] {
  const lines = all.filter((l) => need.met(l.description));
  if (lines.length === 0) return [];
  const core = hear(rest).core;
  const { words, parts } = takeApart(core);
  if (words.every((w) => CARTON.has(w)) && parts.length === 0 && !/\d/.test(core)) return lines;
  // Asked among every line, then kept to the ones that print it, so a sauce can't stand in for tomatoes.
  const r = oneThing(all, pages, core);
  const among = r && whole(r) ? [...r.found, ...r.close.filter((l) => leftOver(l, r.as).length === 0)].filter((l) => lines.includes(l)) : [];
  if (among.length > 0) return among;
  const alone = lookUp(lines, pages, core, false);
  return alone && whole(alone) ? alone.found : [];
}

/* ---------------------------------------------------------------- what they don't want */

/** "No substitutions" is about the order. It rules out no line, and only a person can answer it. */
const NOT_LISTED: Is = () => false;
const ABOUT_THE_ORDER = /^(?:substitut\w*|subs?|subbing|replacements?|swaps?|switch\w*|back ?orders?|partials?|partial (?:cases?|orders?)|changes?|exceptions?|calls?|texts?|deliver\w*|dent\w*|damag\w*|expired|broken|crushed|short[- ]dated)(?: (?:cans?|cases?|boxes|ones|please))?$/;
/** A "no" to something that can't be told from the list. Nothing's shown then, in case it's the very thing they don't want. */
const UNREAD: Is = () => false;
const REFUSED =
  /(?:\b(?:but not|but no|and not|not|no|without|minus|except(?: for)?|omit(?:ting)?|avoid(?:ing)?|skip|exclud(?:e|ing)|leave out|other than|apart from|aside from|instead of|rather than|sans|nix|ditch|(?:do not|don'?t|doesn'?t|dont) (?:want|send|need|like|give|bring|use|carry)(?: (?:me|us))?)|(?<=\b(?:any|anything|everything|all|nothing)\b[^,;]{0,40}) but) (?:any |the |a |an |from |by |made by )*(?=[a-z]|5 star\b|#?1 brand\b|\d+ ?[/-] ?\d|\d{4,}\b)/g;
/** Where the thing they don't want ends. */
const ENDS = /[,;:.!?()]| (?:please|pls|plz|and|for|by|in|on|to|just|but|with|thanks|thank|if|unless|because|until|only|this|that|these|today|tomorrow|or|nor|no|not|without|is|are)\b/;
/** "Not sure", "no rush", "no more than 5": nothing's being left out. */
const NOT_THAT = /^(?:more|less|fewer|rush|problem|worr\w+|thank\w*|left|longer|one|idea|charge|sure|yet|too|later|just|only|until|till|before|after|today|tomorrow|tonight|urgent|out|wanted|needed|allowed|ok|okay|good|welcome|into|than|really|necessarily|matter|need|sample|deliver\w*|have|got|get|in|on|for|you|we|i|it|the)\b/;

let printedWords: Set<string> | null = null;
/** Words printed on the list a slip or two away from a misspelled one. More than were meant is fine: these get left out. */
const almost = (pages: Book, typed: string): string[] =>
  typed.length < 4 || isRealWord(typed) || isEveryday(typed)
    ? []
    : [...(printedWords ??= new Set(pages.every.flatMap((l) => asPrinted(l.description).split(" "))))].filter((w) => w.length > 3 && w[0] === typed[0] && Math.min(slips(typed, w), slips(`${typed}s`, w)) <= (typed.length > 5 ? 2 : 1));

/** Which lines something they don't want is: a brand, a number, a size, or how it's made. */
function whichAre(phrase: string, pages: Book): Is {
  const brands = brandsOf(pages.every);
  const tokens = plainTokens(phrase);
  for (let n = tokens.length; n > 0; n -= 1) {
    const key = tokens.slice(0, n).map((t) => t.key).join("");
    const brand = brands.whole.get(key) ?? (key.length > 3 && !pages.words.has(key) ? brands.part.get(key) : undefined);
    // Swiss is a brand of cocoa and a kind of cheese. Neither shows.
    if (brand) return (l) => brand.has(l) || (n === 1 && key.length > 3 && [...readLine(l).raw].some((printed) => printed.startsWith(key)));
  }
  // "No 16/20", "not 961620".
  const numbers = phrase.match(/\d+(?: ?[/-] ?\d+)*/g) ?? [];
  if (numbers.length > 0) {
    const each = numbers.map((n) => n.replace(/ /g, "").replace(/-/g, "/"));
    const words = takeApart(phrase.replace(/\d+(?: ?[/-] ?\d+)*/g, " ")).words.filter((w) => !FILLER.has(w) && !COMES_IN.test(w));
    const theirs: Is = (l) => {
      const text = ` ${`${l.description} ${l.packSize}`.replace(/(\d) ?- ?(?=\d)/g, "$1/")} `;
      return each.every((n) => (n.includes("/") ? new RegExp(`(?<![\\d/])${n}(?![\\d/])`).test(text) : Number(l.itemNumber) === Number(n))) && words.every((w) => readLine(l).words.has(w) || readLine(l).raw.has(w));
    };
    return pages.every.some(theirs) ? theirs : UNREAD;
  }
  // "Not too spicy": spicy. "No spicy ones": the same.
  const plain = takeApart(phrase.replace(/^(?:(?:too|so|very|really|overly|super|all|that|at all|extra) )+/, "")).words.filter((w) => !FILLER.has(w) && !/^(?:ones?|kind|type|stuff|coating|added)$/.test(w));
  // "Not raw", "not salted": what doesn't say is no answer.
  const says = mustSay(plain);
  if (says) return (l) => !says(l.description);
  // Each word as they typed it, or everything a misspelling could have meant.
  const words = plain
    .map((w) => (pages.words.has(w) || HOW.has(w) || saysHow(w) ? { as: [w], slip: false } : { as: [...meant(pages, w), ...almost(pages, w)], slip: true }));
  const theirs: Is = (l) => {
    const r = readLine(l);
    return words.every(({ as, slip }) => as.some((w) => alsoMeans(w, l.description) || r.raw.has(w) || (w.length > 3 && [...r.raw].some((printed) => printed.startsWith(w))) || r.words.has(w) || r.marks.has(w) || (slip && (r.brand.has(w) || ` ${asPrinted(l.description)}`.includes(` ${w}`)))));
  };
  // "No dented" is about the cans. "Tomato, no crushed" is about the tomatoes.
  if (ABOUT_THE_ORDER.test(phrase.trim()) && !/^(?:crushed|broken)$/.test(phrase.trim())) return NOT_LISTED;
  return words.length > 0 && pages.every.some(theirs) ? theirs : UNREAD;
}

/** Takes the things they don't want out of the text, brands and all, and says which lines are those. */
function ruledOut(text: string, pages: Book): { rest: string; out: Is[] } {
  const out: Is[] = [];
  const brands = brandsOf(pages.every);
  const isClaim = (phrase: string) => needOf(`no ${phrase}`, pages) !== null;
  const refuse = (phrase: string) => out.push(whichAre(phrase, pages));
  let rest = withoutParts(plainText(text));
  for (const [typed, not] of PLAIN_OF) rest = rest.replace(typed, () => (refuse(not), ""));
  rest = rest.replace(UN, (_, word: string) => (refuse(word), " "));
  // "Tyson-free", "keep the Tyson out".
  rest = rest.replace(/\b([a-z][a-z'& ]*?)[- ]free\b/g, (all, name: string) => {
    const last = name.trim().split(" ").slice(-2);
    const brand = [last.join(" "), last.at(-1) ?? ""].find((b) => brands.whole.has(plainTokens(b).map((t) => t.key).join("")));
    if (!brand) return all;
    refuse(brand);
    return name.trim().slice(0, -brand.length);
  });
  rest = rest.replace(/\b(?:keep|leave) (?:the |any |all )?([a-z][a-z' ]{2,30}?) (?:out|off)\b/g, (_, phrase: string) => {
    refuse(phrase);
    return " ";
  });
  for (let from = 0; ; ) {
    REFUSED.lastIndex = from;
    const m = REFUSED.exec(rest);
    if (!m) break;
    const at = m.index + m[0].length;
    const after = rest.slice(at);
    if (NOT_THAT.test(after)) {
      from = at;
      continue;
    }
    const whose = brandAt(after, pages);
    let end = whose ? whose.end : after.search(ENDS);
    if (end < 0) end = after.length;
    // "No MSG" is something a line can print. claims.ts reads those.
    if (!whose && isClaim(after.slice(0, end))) {
      from = at;
      continue;
    }
    refuse(after.slice(0, end));
    // "No Tyson or Foster Farms".
    for (let or = after.slice(end).match(/^ (?:or|nor) /); or; or = after.slice(end).match(/^ (?:or|nor) /)) {
      const next = after.slice(end + or[0].length);
      const stop = next.search(ENDS);
      const phrase = stop < 0 ? next : next.slice(0, stop);
      // "No vinegar or seafood": seafood is far more than the lines that print the word.
      if (isClaim(phrase)) out.push(UNREAD);
      else refuse(phrase);
      end += or[0].length + phrase.length;
      if (!phrase) break;
    }
    rest = `${rest.slice(0, m.index)} ${after.slice(end)}`;
    from = m.index;
  }
  return { rest: rest.replace(/\s+/g, " ").replace(/^[\s,]+|[\s,]+$/g, ""), out };
}

/** Ways a kitchen says no that the kit doesn't read yet: "86 the jasmine", "hold the jasmine", "forget jasmine". */
const KITCHEN_NO =
  /\bnot (?:on|for|in|with) (?:the|a|an|my|our) (?!rush|hurry|list)|\bhold (?:the|all|any) (?!.*\b(?:til|till|until|for|on|by)\b)|\b(?:86|eighty[- ]six|lose|drop(?! .*\b(?:at|to|by) (?:our|my|the|us)\b)|scratch|cancel|cut|ban|leave|pull) (?:the|all|any) |\b(?:86|86'?d|forget|pass(?:ing)? on|stay(?:ing)? away from|steer(?:ing)? clear of|done with|tired of|enough) (?=[a-z]{4})(?!(?:count|pack|piece|case|gram)s?\b)|\bzero (?!sugar|sodium|salt|fat|trans|cal)(?=[a-z])|\b(?:hold (?:off|up on)|lay off|hard pass|opposite of|scrap|remove|removing|delete|stopped|quit|terrible|awful|horrible)\b|\btake (?:[a-z]+ ){1,3}off\b|\bnon[ -](?!stick|fat|dairy|pareil|food|skid|slip|gmo|alcohol|woven)|\bis out\b|\b(?:can|could|should|has to|have to) go\b(?! (?:in|on|to|with|out))|\b(?:na+h+|nope+|veto\w*|deal ?breakers?|yuck\w*|gross|nasty|against|useless|un(?:acceptable|welcome|wanted|needed|usable|popular)|reject\w*|returned|excepted|prohibit\w*|disallow\w*|declin\w*|disappoint\w*|sick of|disqualif\w*|problems?|aside|wary|worried|trouble|dont care for|not for us)\b|\bstop (?:sending|with|the)\b|\bdo without\b|\b(?:is|are|was|were) (?:banned|bad|a no|wrong|off)\b|\boff (?:the (?:table|list|menu)|limits)\b/;
/** "Tortillas, corn is unacceptable": what's said about a thing that isn't one of these might be a no. */
const SAID_OF_IT =
  /^(?!(?:is|are|was|what|when|where|why|how|which|who|if|do|does|did|can|could|there|that|this|it|we|i|you|they|my|our|price)\b)[a-z' ]{3,40}? (?:is|are|was|were|got|gets) (?:a |an |so |too |very |really |just )*(?!(?:available|in|fine|ok|okay|good|great|best|better|perfect|needed|urgent|low|empty|due|open|closed|also|still|all|for|the|what|you|we|it|must|priority|important|frozen|fresh|usual|same|cheap\w*|enough)\b)[a-z]{3,}/;
const MINUS = /[a-z\d)][ \t]+-(?=[a-z]{3})/;
let dashed: string[] | null = null;
/** What was typed without the names that are printed with a dash before a word. */
const withoutDashes = (text: string, pages: Book) =>
  (dashed ??= [...new Set(pages.every.map((l) => l.description.toLowerCase()))].filter((name) => MINUS.test(name))).reduce((left, name) => left.replaceAll(name, " "), text.toLowerCase());
let printedNo: string[] | null = null;
let namesNo: string[] | null = null;
/** What was typed with every printed name that has a no in it blanked out, letter for letter: YUKI NO YADO, NO SALT. */
const pastNames = (lower: string, pages: Book) =>
  (namesNo ??= [...new Set(pages.every.map((l) => l.description.toLowerCase()))].filter((name) => /\b(?:no|not|without|w\/o|minus|free)\b/.test(name))).reduce((text, name) => (text.includes(name) ? text.replaceAll(name, " ".repeat(name.length)) : text), lower);
/** Every no in it that isn't part of a name. */
const saidNoes = (lower: string, pages: Book) => noesIn(pastNames(lower, pages), (text) => brandAt(text, pages)?.end ?? 0);
/**
 * Whether there's a "no" left that nothing above could read, in whatever words. The kit's `saysNo` is the last look.
 * A line that's shown when it was ruled out is worse than no lines at all.
 */
function unread(text: string, need: Need | null, pages: Book): boolean {
  if (need?.diet) return false;
  const { rest, out } = ruledOut(text.replace(/\s*\n\s*/g, ", "), pages);
  if (out.includes(UNREAD) || KITCHEN_NO.test(rest)) return true;
  printedNo ??= [...new Set(pages.every.flatMap((l) => [l.description, l.brand]))].filter((name) => saysNo(name));
  const left = asTyped(withoutDashes(need ? need.rest : rest, pages).replace(HOLDING, "save ")).replace(/\bdeliver\w*(?: is)? (?:for )?free\b/g, " ");
  return saysNo(left, printedNo) || NO_ELSEWHERE.test(text);
}
/** "Can you hold a case of ribeye for me until Monday" is asking for it. */
const HOLDING = /\bhold (?=(?:me |us )?(?:a|an|one|two|three|some|my|our|\d+)\b.*\b(?:until|till?|for (?:me|us|pick ?up))\b)/i;
/** "Oxtail なし": the word for no in Japanese, Chinese or Korean, after one in English. */
const NO_ELSEWHERE = /[a-z0-9)]\s*(?:は|を|が)?\s*(?:な[しい]|ナシ|無|抜|ぬき|ヌキ|以外|除|ダメ|だめ|駄目|禁|いらな|要らな|やめ|不|嫌|别|別|勿|免|没|沒|빼|없|말고|싫)|(?:不|别|別|勿|免|没|沒)[^a-z]{0,3}\s*[a-z]/i;

/* ---------------------------------------------------------------- an order, taken apart */

/** Two things typed together that are one: brands, trade marks, and names on the list. */
const ONE_NAME =
  "p&d|p & d|peeled & deveined|bnls/skls|boneless/skinless|skinless/boneless|boneless & skinless|skinless & boneless|head on/shell on|hot & sour|sweet & sour|sweet & low|macaroni & cheese|spaghetti & meatballs|peas & carrots|" +
  "mix & match|pieces & stems|garlic & herbs|garlic & herb|lea & perrins|half & half|mild/hot|to go|pots & pans|bread & butter pickles|cookies & cream|surf & turf";
let pairs: string[] | null = null;
function heldNames(text: string, pages: Book): string[] {
  if (!pairs) {
    const brands = [...new Set(pages.every.map((l) => l.brand.toLowerCase()))].filter((b) => /[&,/]| and /.test(b));
    const both = [...ONE_NAME.split("|"), ...brands].flatMap((n) => [n, n.replace(/ ?& ?/g, " and "), n.replace(/ ?& ?/g, " & "), n.replace(/ ?& ?/g, "&"), n.replace(/ ?& ?/g, " n ")]);
    pairs = [...new Set([...both, ...pages.every.map((l) => l.description.toLowerCase()).filter((d) => /[,;+&/]| and /.test(d))])];
  }
  const typed = text.toLowerCase().replace(/\s+/g, " ");
  return pairs.filter((name) => typed.includes(name));
}

/** "Turkey, no tail" is the tail itself, and "beef, no bones" the bones. */
const cutsNot = (typed: string) =>
  [...typed.toUpperCase().matchAll(/\b(?:NO|NOT|WITHOUT|MINUS|SKIP) (HEAD|TAIL|SKIN|BONE|SHELL)S?\b/g)].map((m) => new RegExp(`(?<!W/O |W/OUT |NO )\\b${m[1] ?? ""}S?\\b(?!-? ?(?:OFF|LESS))`));

/** One thing in an order, or something said about it. */
interface Clause {
  /** The buyer's own text for it. */
  typed: string;
  /** What's left to look for, once places, services and refusals are off it. */
  search: string;
  /** The thing itself, to name it in a sentence. */
  name: string;
  out: Is[];
  /** Nothing to look for: "deliver Friday", "no substitutions". */
  note: boolean;
  /** "No wings, thighs or feet": the thighs and the feet are ruled out too. */
  maybeNot?: boolean;
  /** What was typed without how many: "3 chicken wing". Set where the number is what cut the order. */
  said?: string;
  /** Only something they don't want: "no jasmine". */
  refusal?: boolean;
}

/** Whether there's anything to look for, past the asking. */
const asksFor = (text: string) => {
  const { core } = hear(withoutDate(text));
  const { all, parts } = takeApart(core);
  return all.some((w) => /[a-z]/.test(w) && !FILLER.has(w) && !WANTING.has(w) && !COMES_IN.test(w)) || parts.some((p) => p.kind !== "number") || /\d{2,}/.test(core);
};

/** Who's asking: "I run a small bakery". */
const INTRO =
  /^(?:(?:hi|hello|hey)[ ,]+)?(?:i|we|i'm|we're|my|our|this is)\b(?!.*\b(?:needs?|wants?|order|buy|looking|like|get|send|give|bring|add|do (?:you|u)|(?:can|could) (?:we|i|you|u))\b).*\b(?:run|own|manage|operate|work|cater|opened|opening|(?:small|new|the|a|my|our) (?:bakery|restaurant|cafe|hotel|store|party|wedding|fiesta|food truck|kitchen))\b/;

/** Who they are and what it's for: "hi its Tony from the food truck", "graduation party next Friday", "200 people". */
const TALK =
  /\b(?:food trucks?|restaurants?|hotels?|cafes?|cafeterias?|kitchen|schools?|church|bakery|stores?|shop|customers?|cook|chef|owner|party|parties|wedding|birthday|baptism|christening|graduation|fiesta|potluck|bbq|barbecue|cookout|fundraiser|reunion|funeral|event|catering|caterer|people|guests|pax|kids|students|coming up|(?:good )?morning|afternoon|evening|quick(?: one| question| order)?|asap|usual|prepping|smallest (?:pack|size|case)|biggest (?:pack|size|case)|super bowl|here|good (?:morning|afternoon|evening|day)|hello|hi|hey|hafa adai|po|thanks?|thank you|boss|maybe|probably|about|around)\b/g;
const ASKING = /\b(?:need|needs|want|wants|get|send|give|bring|order|buy|looking|looks|have|carry|stock|price|quote|how much|add|find)\b/;
const TRADE = /^(?:(?:we|i)(?: (?:just|also|mostly|only))* (?:sell|make|serve|cook|run|own|operate|manage|opened|do|use|go through)|(?:just|newly|recently) opened)\b/;
const WHAT_FOR = /^(?:it'?s |they'?re |its )?for (?:[a-z]+ing|(?:the|my|our|a|an|his|her) [a-z' ]{3,30})$/;
/** "Hi Maria here from the snack bar", "hows it going", "sorry to bother you". */
const GREETS =
  /^(?:great|perfect|awesome|cool|nice|wonderful|sounds good|got it)$|^(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening|day))\b ?)+(?:(?:its|it's|this is|im|i'm) )?(?:[a-z]+ )?(?:here|from|at|with)\b|^(?:(?:hi|hello|hey|yo) )*(?:how'?s it going|how are (?:you|u|ya)[a-z ]*|what'?s up|(?:sorry|hate) to bother (?:you|u)|hope [a-z' ]+ well)$/;
/** "Trying to cut costs", "i need to place a big order", "cooking for my mother in law tonight", "how big are they". */
const ERRAND =
  /^(?:(?:hi|hello|hey) )?(?:(?:(?:i|we|im|i'm|were|we're|just|need|want|trying|looking|have|got|would like)(?: to)? )*(?:place|make|put in|got|have) (?:a|an|my|our) (?:(?:big|small|large|quick|new|special) )?order|(?:trying|looking|need|want) to (?:cut|save|lower) (?:on )?(?:costs?|money)|(?:(?:im|i'm|i am|were|we're) )?(?:cooking|baking|hosting|planning|catering|shopping) (?:for|a|an|my|our) [a-z' ]*(?:tonight|tomorrow|today|people|friends|family|in[- ]laws?|birthday|party|dinner|wedding|shower|weekend)(?: tonight| tomorrow| today)?|how (?:big|long|heavy|small|much|many) (?:is|are) (?:they|it|those|these|them)|(?:(?:i.?m|we.?re|it.?s|this is|my|our) )*(?:first time|new)(?: (?:ordering|customer|buying|here|calling|to this|order))*|how (?:does|do) (?:it|this|that|ordering|i|we|you|this site|delivery)(?: (?:all|even))? (?:work|order|start|begin|place an order|set up an account)|(?:the |my |our )?same (?:order|thing|things|stuff|as)\b[a-z ]*\b(?:last|before|usual|always|time|week|month|yesterday)[a-z ]*|(?:(?:do|would) (?:you|u|ya)(?: guys)? have |got |need |want |looking for )?(?:anything|something|stuff|ideas)(?: (?:good|nice|easy|cheap))? for (?:a |an |the |my |our |some )?(?:[a-z']+ ){0,2}(?:party|fiesta|wedding|birthday|potluck|bbq|event|baptism|christening|graduation|luncheon|reunion|funeral|cookout))$/;
function isTalk(text: string, pages: Book): boolean {
  const said = text.toLowerCase().replace(/\b\d+(?:st|nd|rd|th)\b/g, " ").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim().replace(/\b(its|it's|this is|im|i'm|name is|name's) [a-z]+(?= (?:from|at|with|here)\b|$)/, "$1");
  if (ERRAND.test(said) || SAYS_BYE.test(said)) return true;
  // "Fiesta 6/#10" is a brand and a pack.
  if (/\d ?[/x#]/i.test(text.replace(/\b(?:party|wedding|birthday|event|graduation|dinner|lunch) (?:on )?(?:1[0-2]|0?[1-9])\/\d{1,2}$/i, ""))) return false;
  if (!said || ASKING.test(said) || said.split(" ").length > 12) return false;
  if (GREETS.test(said)) return true;
  if ((TRADE.test(said) && !/\d/.test(said)) || WHAT_FOR.test(said)) return true;
  const rest = said.replace(TALK, " ");
  // "Chicken, no paws, party, or quarters": words the list prints, one by one, are things on it.
  const each = said.replace(/^(?:and|or|nor) /, "").split(/ (?:and|or|nor) /);
  if (each.every((w) => !w.includes(" ") && pages.words.get(single(w))?.printed)) return false;
  // What's left over can't be anything on the list.
  // "Bbq sticks", "party cups".
  return rest !== said && !/\b(?:sticks?|cups?|trays?|rolls?|plates?|bowls?|chips?|liners?|bread|meals?)\b/.test(rest) && (rest.match(/[a-z']+/g) ?? []).every((w) => FILLER.has(w) || isEveryday(w) || /^(?:cases?|boxes|bags?|next|last|big|small|new)$/.test(w)) && !/\d{3,}(?! (?:people|guests|pax|kids|students))|\d ?[/x]/.test(said);
}

function clauseOf(typed: string, pages: Book): Clause {
  const text = typed.trim().replace(/\s+/g, " ");
  const service = serviceIn(text);
  // SHIP BISCUIT is a biscuit, and FLOUR BAKERS SPECIAL isn't on special.
  const itself = byName(pages.every, pages, text) ?? (service?.facts.length ? wholly(text, pages) : null);
  const clause = (search: string, out: Is[], note: boolean): Clause => ({ typed, search, name: hear(withoutDate(search)).core || text, out, note });
  if (itself) return clause(text, [], false);
  // "10 boxes" of something by its whole printed name.
  const bare = text.replace(HOW_MANY, " ").trim();
  if (bare !== text && byName(pages.every, pages, bare)) return clause(bare, [], false);
  const { rest, out } = ruledOut(service ? service.rest : text, pages);
  if (INTRO.test(rest) || (service && INTRO.test(text)) || (out.length === 0 && isTalk(rest, pages))) return clause(rest, out, true);
  const { core } = hear(withoutDate(rest));
  // "Anything but jasmine" leaves only "anything".
  if (out.length > 0 && /^(?:(?:any|every)(?:thing| kind)?|all|just|ok|okay|fine|good|is|are|the|us|me|it)?(?: (?:is|are|else|fine|good|ok|okay|works?))*$/.test(core)) return clause(rest, out, true);
  // "Yours" and "W&G" are brands.
  return clause(rest, out, !asksFor(rest) && !needOf(rest, pages) && !(core && oneThing(pages.every, pages, core)?.found.length));
}
/** The lines that answer every word of it. */
function wholly(text: string, pages: Book): Line[] | null {
  const thing = oneThing(pages.every, pages, hear(text).core);
  return thing && whole(thing) && leftOver(thing.found[0] as Line, text.toLowerCase()).length === 0 ? thing.found : null;
}

/** The word for the thing itself, to go with a second size or count of it. */
const thingIn = (search: string) => takeApart(hear(search).core).words.filter((w) => !HOW.has(w) && !HOLDS.has(w) && !CARTON.has(w)).map(spoken).join(" ");
const COUNTS = /^(.*?\b\d{1,3} ?[/-] ?\d{1,3}\b)\s*(?:,|&|\band\b|\bor\b|\+|\s)\s*(\d{1,3} ?\/ ?\d{1,3}\b(?! ?(?:lbs?|oz|ct|kg|gal|#)).*)$/is;

/** An amount, or a word for wanting something, so it isn't still about what they don't want. */
const ASKS_AGAIN = /^\W*\d|^\W*(?:a|one|two|three|four|five|six|some) (?:case|box|bag|pack)|\b(?:need|want|send|order|add|get|give|also|but|just|only|plus|yes|deliver\w*|pick ?up|please|thanks?)\b/i;
/** After a number, a word that makes it a size or a pack and not how many they want. */
const MEASURES =
  /^(?:lbs?|pounds?|oz|ounces?|g|gm|gr|grams?|kgs?|kilos?|ml|l|ltr|liters?|gal|gallons?|qts?|quarts?|pts?|pints?|in|inch|inches|ft|feet|cm|mm|ct|count|pcs?|pieces?|pk|pack|ply|percent|pct|compartments?|comp|section|way|up|star|x|by|to|and|or|per|for|each|more|days?|weeks?|months?|hours?|minutes?|people|persons?|guests?|am|pm|dozen|dz)$/i;
/** "3 chicken wing", "2 x oxtail" and "oxtail x2" without the number. */
const withoutMany = (part: string) => part.replace(/^(?:x?\d{1,3}x?)\s+(?:x\s+)?|\s+x?\d{1,3}x?$/gi, "");
/**
 * "2 shrimp 16/20 3 chicken wing 1 oxtail": an order with nothing between its parts but how many of each.
 * A size, a pack or a count never starts one. It's only cut when something on the list is in at least one part and every part names something.
 */
function byQuantity(text: string, pages: Book): string[] {
  const tokens = [...text.matchAll(/\S+/g)].map((m) => ({ word: m[0], at: m.index, end: m.index + m[0].length }));
  if (tokens.length < 4 || tokens.length > 400 || byName(pages.every, pages, text)) return [text];
  const many = /^(?:\d{1,3}|\d{1,3}x|x\d{1,3})$/i;
  const word = (i: number) => tokens[i]?.word.replace(/[,.;]+$/, "") ?? "";
  const names = (i: number) => /^(?:[a-z][a-z'&/-]{2,}|\d{1,3}[/-]\d{1,3})$/i.test(word(i)) && !MEASURES.test(word(i));
  /** Whether what's at `i` says how many, and how many words that takes: "2", "2x", "2 x", "2 cases of". */
  const starts = (i: number) => {
    if (!many.test(word(i)) || /^(?:x|by|#|no\.?|number|item|size|under|over|to|-|\/|u)$/i.test(word(i - 1))) return false;
    let next = /^x$/i.test(word(i + 1)) ? i + 2 : i + 1;
    if (/^(?:cs|cases?|box(?:es)?|bx|bags?|ctns?|cartons?|sacks?)$/i.test(word(next)) && names(next + 1)) next += 1;
    if (/\d[/-]\d/.test(word(next)) && !names(next + 1)) return false;
    return names(next) && !brandAt(text.slice(tokens[i]?.at), pages);
  };
  const cuts: number[] = [];
  const lead = tokens.findIndex((_, i) => starts(i));
  const opening = lead < 0 ? "" : tokens.slice(0, lead).map((t) => t.word).join(" ");
  if (lead >= 0 && takeApart(opening).words.every((w) => WANTING.has(w) || FILLER.has(w))) {
    for (let i = lead; i < tokens.length; i += 1) if (starts(i)) cuts.push(tokens[i]?.at ?? 0);
  } else if (many.test(word(tokens.length - 1))) {
    // "Oxtail 2 tripe 3 rice 4", "oxtail x2 rice x3".
    for (let i = 1; i < tokens.length; i += 1)
      if (many.test(word(i)) && !/^(?:x|by|#|no\.?|number|item|size)$/i.test(word(i - 1)) && (i === tokens.length - 1 || names(i + 1))) cuts.push(tokens[i]?.end ?? 0);
    cuts.pop();
    cuts.unshift(0);
  }
  if (cuts.length < 2) return [text];
  cuts[0] = 0;
  const parts = cuts.map((at, i) => text.slice(at, cuts[i + 1]).trim());
  const things = parts.map((part) => hear(withoutMany(part)).core);
  const real = things.every((core) => takeApart(core).words.some((w) => !HOW.has(w) && !CARTON.has(w)) || some(oneThing(pages.every, pages, core)));
  return real && things.some((core) => some(oneThing(pages.every, pages, core))) ? parts : [text];
}

/** "Good morning 2 cases butter 1 case flour": the hello before an order, so it can't take the first thing with it. */
function helloIn(text: string, pages: Book): string {
  const opening = text.match(/^([^\d]{2,160}?)(?=\s\d{1,3}(?: ?x)?\s+[a-z]{2,}|\s\d{1,3}x\s)/i)?.[1] ?? "";
  if (!opening || byName(pages.every, pages, text) || saysNo(opening) || UNSETTLED.test(opening) || TOGETHER.test(opening.toLowerCase())) return "";
  // "Good afternoon this is Maria from the hotel. We need for Friday:"
  const pieces = opening.split(/[.!:;\n]+/).filter((piece) => /[a-z]/i.test(piece));
  const only = !hear(opening).core || isTalk(opening, pages) || (pieces.length > 1 && pieces.every((piece) => !hear(withoutDate(piece)).core || isTalk(piece, pages))) || (/\b(?:need|needs|want|wants|send|order|add|bring|get)(?: (?:me|us))?$/i.test(opening) && !lookUp(pages.every, pages, hear(opening).core, false)?.exact);
  // "Need 2 oxtail 1 beef tongue": the asking goes with the oxtail.
  if (!only || takeApart(opening).words.every((w) => WANTING.has(w) || FILLER.has(w))) return "";
  const rest = text.slice(opening.length).trim();
  return splitOrder(rest).flatMap((part) => byQuantity(part, pages)).length > 1 ? opening : "";
}

/** Only how many, by when, or which size: "need 10 cs asap", "need them by Monday", "can you cover 5 cases this week". Never something to find. */
const aboutIt = (typed: string) => {
  const text = plainText(withoutDate(typed)).replace(/'/g, "");
  const left = text.replace(HOW_MANY, " ").replace(/\b(?:(?:this|next|by|before|on|for|every|each|the|end of|first thing) )*(?:week|weekend|month|morning|afternoon|evening|night|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues?|wed|thurs?|fri|sat|sun|today|tomorrow|tmrw|tonight|noon|eod|asap|now|soon)s?\b/g, " ").match(/[a-z0-9]+/g) ?? [];
  return /[a-z]{3}/.test(text) && !/\d ?(?:lbs?|oz|kg|gal|ct|#|gm?|ml)\b/.test(text) && left.every((w) => ABOUT_IT.has(w) || FILLER.has(w) || WANTING.has(w) || /^\d{1,4}$/.test(w)) && (left.length === 0 || /[a-z]/.test(text)) && !/^\W*\d{4,}\W*$/.test(text);
};
const ABOUT_IT = new Set("them those these it cover need needs want wants asap urgent urgently please pls plz thanks can could would will you u ya we i by before for at least about around maybe only just more another extra like be ready case cases cs box boxes bag bags lb lbs pcs pack packs size sizes kind kinds brand brands type types what which how much many bring send get have do does come comes in price prices cost costs each per one ones today rush if possible soon as".split(" "));

/** Every part of what was typed, in order, each the buyer's own text. */
function clausesOf(text: string, pages: Book): Clause[] {
  const hello = helloIn(text, pages);
  const order = text.slice(hello.length).trim();
  // "Can you quote me on 2 cases of thighs and 1 case of shrimp": the asking goes with the thighs.
  const asking = order.match(/^[a-z][^\d,;\n]{2,80}?(?= (?:\d{1,3}|one|two|three|four|five|six|a|an) ?(?:cases?|cs|box(?:es)?|bags?|lbs?|x)\b)/i)?.[0] ?? "";
  const first = asking && !hear(asking).core && takeApart(asking).words.length < 12 ? asking.length : 0;
  // "7 tilapia 1 squid": where only the amounts part them, the amounts are read as amounts.
  const ask = order.slice(first).trim();
  const split = !/[,;\n&+/]|\b(?:and|or)\b|[.!?]\s/i.test(ask) && byQuantity(ask, pages).length > 1 ? [ask] : splitOrder(ask, { names: heldNames(text, pages) });
  if (first && split[0]) split[0] = order.slice(0, order.indexOf(split[0], first) + split[0].length);
  // "9 cases shrimp 31/40 3 cases oxtail": the count goes with the shrimp before it.
  for (const [i, part] of split.entries()) {
    const size = i > 0 ? part.match(/^(\d{1,3}[/-]\d{1,3}) +(?=\d{1,3} )/) : null;
    if (!size?.[1] || !text.includes(`${split[i - 1]} ${part}`)) continue;
    split[i - 1] = `${split[i - 1]} ${size[1]}`;
    split[i] = part.slice(size[0].length);
  }
  const cut = split.flatMap((whole) => {
    // "No mini, sleeves" is two things they don't want.
    const no = whole.toLowerCase().search(REFUSED);
    const comma = no < 0 || byName(pages.every, pages, whole) ? -1 : whole.indexOf(", ", no);
    return comma < 0 ? [whole] : [whole.slice(0, comma), ...whole.slice(comma + 2).split(/, +/)].filter((part) => /\S/.test(part));
  }).flatMap((part) => {
    // "2 cs hash browns. Delivery to Agat before 9am. Salamat": the rest of it is to us.
    const stop = part.search(/(?<=[a-z]{3}|\d)[.!?]+\s+(?=[a-z])/i);
    const after = stop < 0 ? "" : part.slice(stop).replace(/^[.!?\s]+/, "");
    if (!after || byName(pages.every, pages, part) || saysNo(after)) return [part];
    // "Shrimp 21/25 peeled. Can you bring Saturday morning?": the shrimp is its own thing, and nothing after it is.
    if (some(oneThing(pages.every, pages, hear(withoutDate(part.slice(0, stop))).core)) && !byName(pages.every, pages, part.slice(0, stop + 1)) && after.length > 5) return [part.slice(0, stop), after];
    return after.split(/[.!?]+(?:\s+|$)/).every((said) => !said.trim() || isTalk(said, pages) || SAYS_BYE.test(said.toLowerCase()) || namesNothing(serviceIn(said)?.rest ?? said, pages, !!serviceIn(said)?.facts.length)) ? [part.slice(0, stop), after] : [part];
  }).flatMap((part) => {
    // "Shrimp 16/20, 21/25" is two counts of it.
    const counts = part.match(COUNTS);
    const climbs = [...(counts ? `${counts[1] ?? ""} ; ${counts[2] ?? ""}`.matchAll(/(\d{1,3}) ?[/-] ?(\d{1,3})/g) : [])].every(([, a, b]) => Number(a) < Number(b));
    if (counts?.[1] && counts[2] && climbs && /[a-z]{3}/i.test(part) && !/\d ?(?:lb|oz|ct|kg|gal|#)/i.test(part)) return [counts[1], counts[2]];
    // "Shrimp or prawns", when each of them is something.
    const [a = "", b = "", ...more] = part.split(/\s+or\s+/i);
    if (b && more.length === 0 && !/\b(?:in|with|for) \S+$/i.test(a) && ruledOut(a, pages).out.length === 0 && thingIn(b) && wholly(ruledOut(a, pages).rest, pages) && some(oneThing(pages.every, pages, hear(b).core))) return [a, b];
    return [part];
  });
  const counted = new Map<string, string>();
  const clauses: Clause[] = (cut.length > 0 ? cut : [text]).flatMap((part) => {
    const parts = byQuantity(part, pages);
    // "Need oxtail 2 cases rice 1 case eggs": the eggs come after the rice's count.
    const [, first = "", second = ""] = cut.length > 1 && parts.length < 2 ? part.match(/^([a-z][a-z ]{2,}? \d{1,3} (?:cs|cases?|box(?:es)?|bags?)) ([a-z][a-z ]{2,})$/i) ?? [] : [];
    if (first && !saysNo(part) && hear(first.replace(HOW_MANY, " ")).core && [withoutMany(first), second].every((one) => some(oneThing(pages.every, pages, hear(one).core)) && !takeApart(hear(one).core).words.every((w) => HOW.has(w)))) return [first, second];
    if (parts.length < 2) return parts;
    for (const p of parts) counted.set(p, withoutMany(p));
    return parts;
  }).map((part) => {
    const said = counted.get(part);
    return said ? { ...clauseOf(said, pages), typed: part, said } : clauseOf(part, pages);
  });
  if (hello) clauses.unshift({ typed: hello.trim(), search: "", name: hello.trim(), out: [], note: true });
  // "We're out of leg quarters, need 10 cs asap", "what sizes do you have": all of it is about the thing beside it.
  if (clauses.length > 1) for (const c of clauses) if (!c.note && c.out.length === 0 && aboutIt(c.typed) && clauses.some((o) => o !== c && !o.note && !aboutIt(o.typed))) c.note = true;
  // With nothing beside it, there's nothing to find: "need 10 cs asap".
  if (clauses.every((c) => c.note || (c.out.length === 0 && aboutIt(c.typed) && /\d/.test(c.typed) && /\b(?:need|want|asap|by|urgent|today|tomorrow|them|cover|each)\b/i.test(c.typed)))) for (const c of clauses) c.note = true;
  // "Udon noodles, the frozen ones", "tofu, firm if possible": which of them.
  for (const [i, c] of clauses.entries()) {
    const before = clauses[i - 1];
    const which = c.note || !before || before.note || c.out.length > 0 ? undefined : c.typed.toLowerCase().match(/^(?:(?:just|only|and|but|like) )*(?:the )?([a-z][a-z -]*?) (?:ones?|bags?|box(?:es)?|cans?|packs?|tubs?|bottles?|kinds?|if (?:possible|you (?:have|got|can)(?: (?:it|them|any))?)|preferred|preferably|is (?:fine|ok|okay|best))(?: (?:please|pls|plz|thanks))?[ .!?]*$/)?.[1];
    if (!before || !which || saysNo(c.typed) || !which.split(/[ -]+/).every((w) => HOW.has(w) || HOW.has(single(w)) || FILLER.has(w) || !pages.words.has(single(w)) || /^(?:big|bigger|biggest|small|smaller|smallest|little|firm|soft|cheap|cheaper|cheapest|good|nice|long|short|normal|usual)$/.test(w)) || !/\b(?:the|ones?|if|preferred|preferably|fine|ok|okay|best)\b/i.test(c.typed)) continue;
    c.note = true;
    const more = `${hear(before.search).core} ${which}`;
    const its = oneThing(pages.every, pages, more);
    if (its && whole(its)) before.search = more;
  }
  // "Cheese, need 2 cases": how many, of the cheese.
  if (clauses.length > 1) for (const c of clauses) if (c.typed.toLowerCase().replace(HOW_MANY, " ") !== c.typed.toLowerCase() && !/\d/.test(c.typed.toLowerCase().replace(HOW_MANY, " ")) && takeApart(c.typed.toLowerCase().replace(HOW_MANY, " ")).all.every((w) => FILLER.has(w) || WANTING.has(w))) c.note = true;
  const refuses = clauses.map((c) => c.out.some((is) => is !== NOT_LISTED) || (c.note && cutsNot(c.typed).length + opposites(c.typed).length > 0));
  // "No wings, thighs or feet": the no carries on until something's asked for again.
  let from = 0;
  const joined = clauses.map((c) => {
    const at = text.indexOf(c.typed, from);
    const between = at < 0 ? "" : text.slice(from, at).trim();
    if (at >= 0) from = at + c.typed.length;
    return between;
  });
  const phraseOf = (c: Clause) => c.typed.toLowerCase().replace(/^(?:and|or|nor) /, "");
  const goesOn = (i: number) => {
    const c = clauses[i];
    return !!c && /^(?:[,/&+]|(?:, ?)?(?:and|or|nor|n|&))$/i.test(joined[i] ?? "") && c.out.length === 0 && (!ASKS_AGAIN.test(c.typed) || brandAt(phraseOf(c), pages) !== null);
  };
  const isBrand = (typed: string) => brandsOf(pages.every).whole.has(plainTokens(typed).map((t) => t.key).join(""));
  /** "No tail, whole or neck": the "or" makes a list of it. */
  const listed = (i: number): boolean => goesOn(i) && (/\b(?:or|nor)\b/i.test(`${joined[i] ?? ""} ${clauses[i]?.typed ?? ""}`) || listed(i + 1));
  const onlyHow = (typed: string) => takeApart(typed).words.every((w) => HOW.has(w) || FILLER.has(w) || /^(?:head|shell|tail|skin|bone)$/.test(w));
  for (const [i, clause] of clauses.entries()) {
    const before = clauses[i - 1];
    if (!before || !goesOn(i)) continue;
    const said = before.typed.toLowerCase();
    const no = [...said.matchAll(REFUSED)].at(-1);
    const refused = no ? said.slice(no.index + no[0].length) : "";
    const whose = brandAt(refused, pages);
    const open = before.maybeNot || ((before.out.length + opposites(before.typed).length > 0 || (listed(i) && !NOT_THAT.test(refused) && !needOf(before.typed, pages))) && !before.out.includes(NOT_LISTED) && !!refused && (whose ? /^\W*$/.test(refused.slice(whose.end)) : refused.search(ENDS) < 0));
    if (!open) continue;
    const subject = clauses.slice(0, i).filter((c) => !c.note).at(-1);
    const phrase = phraseOf(clause);
    const { out } = ruledOut(`no ${phrase}`, pages);
    // "Fries, not seasoned, oxtail": seasoned only says how the fries come, and there are no oxtail fries.
    const about = () => {
      if (before.maybeNot || !onlyHow(refused) || whose || (isBrand(refused) && isBrand(phrase)) || onlyHow(phrase) || listed(i)) return true;
      const its = subject && oneThing(pages.every, pages, hear(subject.search).core);
      return !!its?.found.some((l) => out.some((is) => is(l)));
    };
    if ((clause.note && !onlyHow(phrase)) || !about()) continue;
    clause.maybeNot = true;
    clause.note = true;
    clause.out = out.length > 0 ? out : [UNREAD];
  }
  // Said by itself, a no is never something they're ordering.
  for (const [i, c] of clauses.entries()) c.refusal = c.note && (!!c.maybeNot || !!refuses[i]);
  let thing = "";
  let fresh = false;
  for (const clause of clauses) {
    if (clause.note) continue;
    const { core } = hear(withoutDate(clause.search));
    const { words, parts } = takeApart(core);
    // "6 boxes gloves large, 2 boxes medium": medium gloves.
    if (thing && words.every((w) => HOW.has(w)) && (words.length > 0 || parts.some((p) => p.kind === "count" || p.kind === "size")) && !/\d{4}/.test(core)) clause.search = `${thing} ${core}`;
    else thing = thingIn(clause.search) || thing;
    // "Fresh lettuce and tomatoes": fresh tomatoes.
    if (FRESH.test(core)) fresh = true;
    else if (fresh && isProduce(core, false)) clause.search = `fresh ${core}`;
    else fresh = false;
  }
  // "Rice, oxtail, no jasmine": said by itself, it's about all of them.
  // "I said no platter" is about the bacon before it. "Noodles, no udon" has a thing of its own.
  const itsOwn = (c: Clause) => {
    const its = oneThing(pages.every, pages, hear(c.search).core);
    // "Brown, not white" isn't a thing. It's about the sugar.
    const last = takeApart(its?.as ?? "").words.at(-1) ?? "";
    return !!its && whole(its) && (/\d{4}/.test(its.as) || (!HOW.has(last) && !VAGUE.has(last) && !/^(?:white|brown|red|black|green|yellow|dark|light)$/.test(last) && its.found.some((l) => readLine(l).heads.has(last))));
  };
  const notes = clauses.filter((c) => c.note || (c.out.length > 0 && !itsOwn(c)));
  // "Oysters, no shell".
  const marks = notes.flatMap((c) => opposites(c.typed));
  const cuts = notes.flatMap((c) => cutsNot(c.typed));
  const out = [...notes.flatMap((c) => c.out).filter((is) => is !== NOT_LISTED), ...cuts.map((cut) => (l: Line) => cut.test(l.description)), ...(marks.length > 0 ? [(l: Line) => marks.some((mark) => readLine(l).marks.has(mark))] : [])];
  if (out.length > 0)
    for (const clause of clauses) {
      const its = clause.note ? null : oneThing(pages.every, pages, hear(clause.search).core);
      const shown = its && [...its.found, ...its.close];
      // Oxtail isn't rice, so "no jasmine" changes nothing about it.
      clause.out = [...clause.out, ...out.filter((is) => !shown?.length || shown.some(is))];
    }
  return clauses;
}
/** "Milk eggs butter": three things in a row, if every one of them is something and no line is two of them. */
function inARow({ typed, search, out }: Clause, pages: Book): Clause[] | null {
  const { core } = hear(withoutDate(search));
  if (!/^[a-z]+(?: [a-z]+)+$/.test(core) || core.length > 200 || needOf(search, pages)) return null;
  const words = core.split(" ").filter((w) => !FILLER.has(w));
  if (words.length < 3) return null;
  const seen = new Set<Line>();
  for (const word of words) {
    if (HOW.has(single(word)) || VAGUE.has(single(word)) || CARTON.has(single(word)) || HOLDS.has(single(word))) return null;
    const lines = wholly(word, pages);
    if (!lines?.some((l) => readLine(l).heads.has(single(word))) || lines.some((l) => seen.has(l))) return null;
    for (const l of lines) seen.add(l);
  }
  // Each keeps the words before it, so none of what was typed is missing.
  let from = 0;
  return words.map((word, i) => {
    const at = typed.toLowerCase().indexOf(word, from);
    const end = i === words.length - 1 || at < 0 ? typed.length : at + word.length;
    const mine = typed.slice(from, end).trim();
    from = end;
    return { typed: mine || word, search: word, name: word, out, note: false };
  });
}

/* ---------------------------------------------------------------- an answer to one part */

interface Answer {
  kind: "all" | "closest" | "none" | "unsure";
  lines: Line[];
  close: Line[];
  produce: boolean;
  missed?: string[];
}
const NONE: Answer = { kind: "none", lines: [], close: [], produce: false };

/** Words that are printed on the list as part of something else entirely: razor clams, roach nowhere at all. */
const LOOKALIKE = /^(?:urinal .*|(?:disposable |shaving |safety )?razors?(?: blades?)?|(?:cock)?roach(?:es)? .*|(?:bug|ant|insect|fly|mosquito) (?:spray|killer))$/;
/** What a food is made into. Another food's puree isn't an answer to this one. */
const MADE_OF_IT = /^(?:puree|paste|pulp|concentrate|extract|jam|juice|syrup|chip|powder|popsicle|pie|nugget|patty|jerky|broth)$/;
/** Near these, never quite them: the list has cookies with chocolate chips, and boxes for pizza. */
const ONLY_NEAR = /^(?:(?:kitchen |dish )?sponges?|(?:cake|pie|pastry|donut|doughnut|bakery) box(?:es)?|(?:chocolate|choc) chips?)$/;

/** A whole number of cases, boxes or bags. */
const HOW_MANY = /(?<![\d./-] ?)\b(?:\d{1,4}|one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty) ?(?:cases?|cs|cartons?|ctns?|box(?:es)?|bx|bags?|sacks?|pallets?|pails?|tubs?|bundles?)\b(?: of)?(?! ?\/)/g;

/** Two words that are one food. By itself the last is something else: a fish cake is no funnel cake, and goat milk isn't from a cow. */
const ONE_THING = /^(?:cake|ball|meatball|stick|loaf|pie|pudding|butter|milk|cream|cheese|oil|flour|egg|soup|broth|stock|cracker|chip|jam|jelly|syrup|ham|bacon|burger|patty|hotdog|sausage|jerky|bun|roll|wine|ale|beer|soda|cone|cooker|tank|tail|head|skin|liver|plant|cane|cloth|pop|bar|tart|bread|leg|claw|ice cream|dumpling|wonton|cookie|candy)$/;
/** These by themselves aren't what they're made of either: a sugar cone, ginger ale. */
const NOT_ITS_FOOD = /^(?:cone|cooker|tank|ale|beer|soda|wine|plant|cane|cloth|pop|egg|milk|butter|cheese)$/;
/** "Fish cake", when there's none: the fish, or nothing, and never whatever else is called a cake. */
function anotherThing(core: string, lines: Line[], all: Line[], pages: Book): Answer | null {
  const words = takeApart(core.replace(/\bice cream (?=[a-z])/, "icecream ")).words;
  const last = words.at(-1) ?? "";
  const before = words.slice(0, -1).filter((w) => !HOW.has(w) && !VAGUE.has(w) && !CARTON.has(w) && !FILLER.has(w) && !/^(?:garlic|honey|sandwich|maple|toast)$/.test(w));
  if (lines.length === 0 || before.length === 0 || before.length > 2 || !ONE_THING.test(last)) return null;
  const its = (l: Line, w: string) => { const r = readLine(l); return r.words.has(w) || r.raw.has(w) || r.brand.has(w) || alsoCalled(l.description).includes(w); };
  const first = before.find((w) => ANIMALS.has(w)) ?? before[0] ?? "";
  if (!before.some((w) => isFood(pages)(w) || ANIMALS.has(w) || NOT_LISTED_FOOD.test(w))) return null;
  if (lines.some((l) => before.every((w) => its(l, w))) && !NOT_ITS_FOOD.test(last)) return null;
  if (lines.some((l) => words.every((w) => its(l, w)))) return null;
  const whose = ANIMALS.has(first) && !NOT_ITS_FOOD.test(last) && !/^(?:oil|soup|cracker|chip|flour|jam|syrup)$/.test(last) ? oneThing(all, pages, spoken(first)) : null;
  if (!whose || !whole(whose)) return NONE;
  const near = (l: Line) => (/\b(?:BALL|PATT(?:Y|IES)|NUGGET|FRITTER)S?\b/.test(l.description) ? 1 : 0);
  return { ...NONE, kind: "closest", lines: [...new Set([...all.filter((l) => near(l) && l.description.toLowerCase().startsWith(first)), ...whose.found.filter((l) => all.includes(l))])], missed: [core] };
}
/** "Imitation crab for a party" without what it's for. */
const meantOnly = (core: string) => core.replace(/ (?:for|with|w|from|to) \S.*$/, "");
/** What the page says we don't see: the word, if it's nowhere on the list, or else the two of them together. */
function notSeen(words: string[], core: string, pages: Book): string[] | undefined {
  const real = words.filter((w) => !/ing$/.test(w));
  if (real.length === 0) return undefined;
  const brand = real.filter((w) => UNLISTED.has(w));
  if (brand.length > 0) return brand.map(typedBrand);
  return real.every((w) => !pages.words.has(single(w)) && !pages.words.has(w)) ? real : [core.length < 41 ? core.replace(/^(?:(?:that|those|this|these|some|any|the|your|an?|good|nice) )+/, "") : real.join(" ")];
}
const NOT_LISTED_FOOD = /^(?:goat|almond|apple|coffee|cookie|oat|rice|soy|cashew|turkey|carrot|pumpkin|cranberry|snow|icecream|rose|birthday|wedding|pound|sponge|crab)$/;

/** How it's cooked, before what it is: "bbq ribs", "korean short ribs", "adobo chicken thighs". */
const STYLE = "(?:korean|japanese|filipino|chinese|hawaiian|chamorro|mexican|asian|bbq|bar-?b-?q|barbecued?|barbeque|teriyaki|kalbi|galbi|bulgogi|adobo|asado|jerk|cajun|buffalo|satay|tandoori|smoked|grilled|marinated|huli huli|sweet (?:and|&) sour|lemon pepper|char siu|honey garlic)(?: style)?";
const STYLED = new RegExp(`^(?:(?:some|the) )?((?:${STYLE} )+)((?:(?:beef|pork|chicken|turkey|boneless|bone[- ]?in) )*(?:(?:short ?|spare ?|back ?|baby back ?)?ribs?|wings?|thighs?|drumsticks?|breasts?|legs?|leg quarters?|belly|butt|shoulder|brisket|steaks?|chops?|tails?|feet|gizzards?|quarters?|tenders?))$`);
const SAUCY = /SAUCE|SAUC\b|MARINADE|SEASONING|SPICE\b|POWDER|\bMIX\b|BASTE|GLAZE|PASTE|DRESSING/;
/** The meat first, and what goes on it after. */
function styled(pages: Book, clause: Clause, said: string, open: boolean): Answer {
  const plain = answerOne(pages, clause, said, open);
  const core = hear(withoutDate(clause.search).replace(HOW_MANY, " ")).core;
  const cut = core.match(STYLED)?.[2];
  if (!cut || plain.lines.length === 0 || !plain.lines.some((l) => SAUCY.test(l.description))) return plain;
  const own = plain.lines.filter((l) => !SAUCY.test(l.description));
  const its = answerOne(pages, { ...clause, search: cut }, cut, false).lines.filter((l) => !SAUCY.test(l.description) && !own.includes(l));
  if (its.length === 0) return plain;
  return { ...plain, kind: "closest", lines: [...own, ...its, ...plain.lines.filter((l) => SAUCY.test(l.description))], missed: own.length > 0 ? plain.missed : [core] };
}

/** What the list has for one thing. `said` is every word that has to be answered for the lines to be more than close. */
function answerOne(pages: Book, { search, out }: Clause, said: string, open: boolean): Answer {
  const isnt = opposites(search);
  const cuts = cutsNot(said);
  const all = out.length + isnt.length + cuts.length === 0 ? pages.every : pages.every.filter((l) => !out.some((is) => is(l)) && !cuts.some((cut) => cut.test(l.description)) && !isnt.some((mark) => readLine(l).marks.has(mark)));
  const lower = said.toLowerCase();
  // "2 cases" is how many they want. "5 lb" is the pack, and has to be on the row.
  const left = (line: Line, as = lower) => leftOver(line, as.replace(HOW_MANY, " ").replace(/^\W*(?:what|which)(?= .+ (?:do|can|are|is|have|you)\b)/, " ")).filter((w) => !WANTING.has(w));

  // "Oxtail rice" finds rice. The oxtail is something too, and the page says it wasn't looked up.
  const missing = (line: Line | undefined, dropped: string[] = []): string[] | undefined => {
    if (!line || out.length + isnt.length + cuts.length > 0 || ruledOut(said, pages).out.length > 0) return undefined;
    const thing = (w: string) => !HOW.has(w) && !VAGUE.has(w) && !CARTON.has(w) && !HOLDS.has(w) && !isEveryday(w) && pages.every.some((l) => readLine(l).heads.has(w) || alsoCalled(l.description).includes(w));
    // In the words they typed: "filet", though the list says fillet.
    const about = hear(lower).full;
    const typed = lower.split(/[^a-z']+/).filter((w) => w && about.includes(w));
    const asSaid = (w: string) => typed.find((t) => t === w || wordsIn(t).includes(w)) ?? typed.map((t, i) => `${t} ${typed[i + 1] ?? ""}`).find((two) => wordsIn(two).length === 1 && wordsIn(two).includes(w));
    const words = [...new Set([...dropped.filter((w) => !isEveryday(w) && !/^(?:super|little|still|about|lil|big|small)$/.test(w)), ...left(line).filter(thing)].map(asSaid).filter((w): w is string => !!w))];
    return notSeen(words, meantOnly(hear(withoutDate(search)).core), pages);
  };

  const named = byName(all, pages, search);
  if (named) {
    // "Coconut cream" is one line's whole name, and what three others are.
    const more = look(all, pages, hear(search).core, false);
    const asked = needOf(search, pages);
    const also = asked ? printing(all, pages, asked).filter((l) => !named.includes(l)) : more?.exact ? more.found.filter((l) => !named.includes(l) && leftOver(l, search).length === 0) : [];
    return { ...NONE, kind: out.length > 0 || (search !== said && left(named[0] as Line).length > 0) ? "closest" : "all", lines: [...named, ...also], close: (more?.close ?? []).filter((l) => !named.includes(l) && !also.includes(l)) };
  }
  const onShelf = shelved(search.toLowerCase()) && shelf(all, search.toLowerCase());
  if (onShelf) return { ...NONE, kind: out.length > 0 ? "closest" : "all", lines: onShelf };

  const need = needOf(search, pages);
  if (need) {
    const lines = printing(all, pages, need);
    if (!lines[0]) return { ...NONE, kind: "unsure" };
    // LESS SODIUM isn't low sodium, so those only come close.
    const near = /\b(?:low(?:er)?|reduced)[- ]sodium\b/.test(search) && !/LOW SODIUM/.test(lines[0].description);
    return { ...NONE, kind: near || out.length > 0 || left(lines[0], lower.replace(/\bor\b/g, " ")).length > 0 ? "closest" : "all", lines };
  }

  const heard = hear(withoutDate(search));
  const { core } = heard;
  if (!core || LOOKALIKE.test(core)) return NONE;
  // "Fresh tomatoes" aren't in a can.
  if (FRESH.test(core) && isProduce(core, false)) return { ...NONE, produce: true };

  if (ONLY_NEAR.test(core)) return { ...NONE, kind: "closest", lines: closeTo(all, takeApart(core).words) };

  const dropped: string[] = [];
  let one = oneThing(all, pages, core, open);
  if (one && all !== pages.every) one = { ...one, found: one.found.filter((l) => all.includes(l)), close: one.close.filter((l) => all.includes(l)) };
  // "Man" may be the start of mango, but it isn't mango. "Time" isn't Spare Time.
  const begun = (l: Line) => isEveryday(core) && !readLine(l).raw.has(core) && !readLine(l).words.has(single(core)) && asPrinted(l.brand) !== core;
  if (one?.found[0] && begun(one.found[0])) one = { ...one, exact: false };
  if (one && whole(one)) {
    // The line the home page shows for this word comes first.
    const promised = SAID.find(([says]) => says === core)?.[1];
    const first = (l: Line) => (l.description === promised ? 2 : 0) + (heard.packs && readLine(l).packs === heard.packs ? 1 : 0);
    const lines = [...one.found].sort((a, b) => first(b) - first(a));
    // Everything around the thing counts too: "by Friday" is left over. "Do you carry" isn't.
    const over = lines[0] ? left(lines[0], shelved(one.as) ? lower.replace(core, " ") : lower.replace(core, one.as)) : [];
    return { kind: over.length > 0 || out.length > 0 ? "closest" : "all", lines, close: one.close, produce: isProduce(core, true), missed: over.length > 0 ? missing(lines[0]) : undefined };
  }
  // "Imitation crab for california rolls": what it's for doesn't change what it is.
  const meantFor = core.match(/^(.+?) (?:for|with|w|from|contains?|containing|to (?:make|use|put|go)) \S/)?.[1];
  const its = meantFor ? oneThing(all, pages, meantFor) : null;
  if (meantFor && its && (!one || (/ (?:for|w) /.test(core) && whole(its)))) {
    const thing = its;
    // What it's for stays in the text, so the message has it.
    one = { ...thing, as: core.replace(meantFor, thing.as) };
  } else if (!one?.exact && !NEAR_NAMES.has(core) && !(one?.found[0] && leftOver(one.found[0], core).length === 0)) {
    // "Pig feet split", "heavy whipping cream qt": a word about how it comes, or one that's on no line, hides the thing.
    const typedWords = core.split(" ");
    const loose = (w: string) => HOW.has(single(w)) || /^(?:big|little|small|regular|lots|usual)$/.test(w) || COMES_IN.test(w) || w === "qt" || (!one && !pages.words.has(single(w)) && !/\d/.test(w));
    if (typedWords.length > 1 && typedWords.length < 7)
      for (const [i, w] of [...typedWords.entries()].reverse()) {
        if (!loose(w) || (typedWords.length === 2 && typedWords[1 - i] === "orange")) continue;
        const less = lookUp(all, pages, typedWords.filter((_, k) => k !== i).join(" "), false);
        if (!less || !(whole(less) || (!one && some(less)))) continue;
        // "Shin ramyun" isn't shin of beef. The last word is the thing, and nothing on the list has it.
        const unknown = !HOW.has(single(w)) && !COMES_IN.test(w) && w !== "qt";
        const kept = typedWords.filter((_, k) => k !== i);
        if (unknown && kept.every((k) => VAGUE.has(single(k)))) continue;
        if (unknown && kept.length === 1 && !less.found.some((l) => readLine(l).raw.has(single(kept[0] ?? "")) || readLine(l).raw.has(kept[0] ?? ""))) continue;
        one = { ...less, as: core, exact: false };
        if (unknown) dropped.push(w);
        break;
      }
  }
  // "Paper straws" are straws. The last word is the thing, and only the ones before it can go.
  if (!one) {
    const { words } = takeApart(meantFor ?? core);
    const last = words[words.length - 1];
    // "Mango puree" is nearer to mango than to tomato puree.
    const made = last && words.length > 1 && MADE_OF_IT.test(last) ? oneThing(all, pages, words.slice(0, -1).map(spoken).join(" ")) : null;
    if (made && whole(made) && isWholeWord(words[0] ?? "")) {
      one = { ...made, as: core, exact: false };
      dropped.push(last ?? "");
    } else if (last && words.length > 1 && last !== "orange" && pages.words.has(last) && !VAGUE.has(last) && !HOW.has(last) && !CARTON.has(last)) {
      const known = words.filter((w, i) => i === words.length - 1 || pages.words.has(w)).map(spoken).join(" ");
      const closest = [known, spoken(last)].map((as) => ({ as, r: look(all, pages, as, false) })).find(({ r }) => some(r));
      if (closest?.r) one = { ...closest.r, as: core };
    }
  }
  // "Can you hold some pork belly til Saturday": the longest run of words that's something on the list.
  if (!one && (core.split(" ").length > 4 || /^(?:is|are|can|could|will|would|does|got|how|when|why)\b/.test(lower))) {
    const words = core.replace(/[,?.!]/g, " ").split(/\s+/).slice(0, 60);
    for (let size = Math.min(4, words.length - 1); size > 0 && !one; size -= 1)
      for (let at = 0; at + size <= words.length && !one; at += 1) {
        const run = words.slice(at, at + size);
        const last = single(run[size - 1] ?? "");
        if (run.some((w) => w.length < 3 || /\d/.test(w)) || PLACED.test(last) || HOW.has(last) || VAGUE.has(last) || CARTON.has(last) || !pages.words.get(last)?.printed || LEFT_OUT.has(run[0] ?? "")) continue;
        const thing = look(all, pages, run.join(" "), false);
        if (thing?.exact && thing.found.some((l) => readLine(l).heads.has(last))) one = { ...thing, as: core };
      }
  }
  const lines = one ? [...one.found, ...one.close].filter((l) => all.includes(l)) : [];
  const instead = anotherThing(meantFor ?? core, lines, all, pages);
  if (instead) return { ...NONE, ...instead };
  const produce = isProduce(core, lines.length > 0);
  return lines.length > 0 ? { ...NONE, kind: "closest", lines, produce, missed: missing(lines[0], dropped) } : { ...NONE, produce };
}

/** Answers already worked out. Typing on at the end of an order only changes its last part. */
const answered = new Map<string, Answer>();
function answerPart(pages: Book, clause: Clause, open: boolean): Answer {
  const key = clause.out.length > 0 ? "" : JSON.stringify([clause.search, clause.typed, open]);
  const known = key ? answered.get(key) : undefined;
  if (known) return known;
  const answer = styled(pages, clause, serviceIn(clause.said ?? clause.typed)?.rest ?? (clause.said ?? clause.typed).replace(/\s+/g, " "), open);
  if (answered.size > 300) answered.clear();
  if (key) answered.set(key, answer);
  return answer;
}

/** An item asked about by its number, unless it is, or has, the food they don't want. */
function byItsNumber(text: string, pages: Book, need: Need): Line[] {
  // A number doesn't answer for the food they said no to beside it: "961620, no shellfish".
  // Neither does "961620 gluten free". "Is 961620 gluten free?" only asks about it.
  if (!/\d{5}/.test(text) || need.avoid.length > 0 || !/\?\s*$|^\s*(?:is|are|does|do|has|have|was|will|can|what|which)\b/i.test(text)) return [];
  return numbered(pages.every, text.toLowerCase())?.found ?? [];
}

const NOTHING: Found = { kind: "none", lines: [], close: [], parts: [], facts: [], produce: false, no: false, leftOut: [], guess: false };

/** Endings that aren't a food or a thing left out: "boneless" is a cut, and "free delivery" is free. */
const NOT_WITHOUT = /^(?:bone|skin|head|tail|shell|rind|seed|pit|stem|stain|regard|sleeve|cord|wire|end|count|use|need|feel|for|is|are|be|it|get|got|ship|shipping|deliver|delivery|toll|hassle|stress|more|or|much|no|any|for|buy|one|two)$/;
/** "Latex-free", "powder free", "pork-less", "nutless": things they want none of, one word each. */
function withoutAny(typed: string, pages: Book): string[] {
  const text = plainText(typed);
  return [
    ...[...text.matchAll(/\b([a-z]{3,})[- ]?free\b(?! (?:deliver|ship|sample|range|of charge))/g)].map((m) => m[1] ?? ""),
    ...[...text.matchAll(/\bfree (?:of|from) (?:any |all )?([a-z]{3,})\b/g)].map((m) => m[1] ?? ""),
    ...[...text.matchAll(/\b([a-z]{3,})-less\b/g)].map((m) => m[1] ?? ""),
    ...[...text.matchAll(/\b([a-z]{3,})less\b/g)].map((m) => m[1] ?? "").filter((x) => pages.words.has(single(x))),
    ...[...text.matchAll(/\b([a-z]{3,}) less\b(?! (?:than|sodium|salt|sugar|fat))/g)].map((m) => m[1] ?? "").filter((x) => pages.words.has(single(x))),
  ].filter((x) => !NOT_WITHOUT.test(x));
}

/** Words printed on the list, or in its other names, that can still turn a sentence around. */
const TURNS = /^(?:go|goes|gone|back|less|hold|holds|stay|stays|over|was|were|off|out|no|not|non|without|free|never|stop|skip|leave|leaves|left|drop|pass|done|away|end|minus|none|nor|kill|hate|lose|lay|scratch|against|wo|cutting|under|down|instead|gross|return|returns|break|broken|crushed|empty|refuse|waste|trash|garbage)$/;
let vocabulary: Set<string> | null = null;
let turned: string[] | null = null;
/** Every word of ours: names, brands, plain readings, other names, and what buyers call things. */
function knows(pages: Book, typed: string): (word: string) => boolean {
  if (!vocabulary) {
    const words = (vocabulary = new Set<string>());
    const add = (text: string) => {
      for (const w of plainText(text).toLowerCase().replace(/['’]/g, "").match(/[a-z]+/g) ?? []) if (!TURNS.test(w)) words.add(w);
    };
    for (const l of pages.every) {
      add(`${l.description} ${l.brand} ${l.packSize} ${spellOut(l.description)} ${alsoCalled(l.description).join(" ")}`);
      for (const n of readLine(l).near) add(n.tokens.join(" "));
    }
    for (const name of NEAR_NAMES) add(name);
    add(PLACES_NAMED);
    add("trashbag trashbags");
    // Brands asked for here that aren't on the list. The food beside one still shows, and the page says the brand wasn't matched.
    add("rufina datu puti jufran lorins purefoods mama sitas marca pina baguio lauriat lola nutriasia ligo delimondo monde nissin saranggola");
    for (const set of [HOW, ANIMALS, CUTS, HOLDS, VAGUE]) add([...set].join(" "));
    for (const table of [SHORT, SLIPS]) add(`${Object.keys(table).join(" ")} ${Object.values(table).join(" ")}`);
  }
  const words = vocabulary;
  const known = (word: string) => words.has(word) || words.has(single(word));
  // "Porkbelly", "trashbag". The kit tries each slip of a word too, and "already" isn't "all ready".
  const joined = (word: string) => word.length > 6 && typed.includes(word) && Array.from({ length: word.length - 5 }, (_, i) => i + 3).some((at) => known(word.slice(0, at)) && known(word.slice(at)) && !isEveryday(word.slice(0, at)) && !TURNS.test(word.slice(at)) && pages.words.has(single(word.slice(0, at))) && pages.words.has(single(word.slice(at))));
  return (word) => known(word) || joined(word);
}
/** What's left of what was typed once every "no" that was read is out of it, a part at a time. */
interface Searched extends Found {
  rest?: string[];
  noes?: No[];
}

/** Words that are on lines, though nobody means those lines by them: "head on", "easy open", "gluten free". */
const NOT_A_THING = new Set("on off open free".split(" "));
const DAYS = /^(?:(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:days?)?|today|tomorrow|tonight|weekends?|weekdays?|holidays?|mornings?|afternoons?|evenings?)$/;
/** Whether there's nothing in it that could be a thing: only small words, days and how many. With `asked`, it's a question they answer elsewhere on the site. */
function namesNothing(text: string, pages: Book, asked: boolean): boolean {
  const words = hear(withoutDate(text)).core.match(/[a-z\d'&/.-]*[a-z\d]/g) ?? [];
  const heads = (w: string) => pages.every.some((l) => readLine(l).heads.has(single(w)));
  if (words.length === 0) return asked;
  return (asked || words.some((w) => NOT_A_THING.has(w))) && words.every((w) => NOT_A_THING.has(w) || FILLER.has(w) || WANTING.has(w) || DAYS.test(w) || (/^\d{1,3}$/.test(w) && words.length > 1) || (isEveryday(w) && !heads(w)));
}

/** Gives each no that only says how a thing comes to its item, and one about an item number to all of them. */
function withNoes(clauses: Clause[], noes: No[], text: string, before: number, pages: Book) {
  let from = 0;
  const starts = clauses.map((c) => {
    const at = text.indexOf(c.typed, from);
    if (at >= 0) from = at + c.typed.length;
    return at < 0 ? from : at;
  });
  for (const no of noes) {
    const things = clauses.flatMap((c, i) => (c.note ? [] : [{ c, at: starts[i] ?? 0 }]));
    const mine = things.filter(({ at }) => at <= Math.max(0, no.at - before)).at(-1)?.c ?? things[0]?.c;
    for (const { c } of things) {
      if (no.own && c !== mine) continue;
      const its = oneThing(pages.every, pages, hear(withoutDate(c.search)).core);
      if (!its || [...its.found, ...its.close].some(no.is)) c.out.push(no.is);
    }
  }
}

/** Something they don't want, wherever it's said, and the lines it is. */
interface Ban {
  from: number;
  to: number;
  is: Is;
  kind: "cut" | "number" | "pack" | "brand" | "thing";
  /** The words for it. */
  what: string;
}
const CUT_SAID = /^(?:the |any |its |with |a )*((?:heads?|shells?|tails?|skins?|rinds?|bones?)(?:[- ]?(?:on|off|in|less))?|boneless|skinless|headless)(?: (?:ones?|please|pls|plz|thanks?))*$/;
const CARRIES_ON = /^\s*(?:(?:,|\n|\/|&|\band\b|\bor\b|\bnor\b)\s*)+(?:(?:no|not|without|any|the|either)\s+)*/;
const SAYS_NO = new RegExp(`(?:${REFUSED.source.replace(/ \(\?:any \|the[\s\S]*$/, "")}|\\b(?:hold the|hold|lose the|drop the|w\\/o|never|no need for|can'?t (?:have|use|take)|cannot (?:have|use|take))) (?:any |the |a |an |from |by |made by )*(?=[a-z\\d])`, "g");

/** Reads every no again, from all of it at once and with the lists that follow, for the last check before anything's drawn. */
function bansIn(typed: string, pages: Book): Ban[] {
  const text = pastNames(typed.toLowerCase().replace(/[’‘`]/g, "'"), pages);
  if (text.length !== typed.length) return [];
  const read = (phrase: string): { is: Is; kind: Ban["kind"] } | null => {
    const what = phrase.trim();
    if (!what || NOT_THAT.test(what)) return null;
    if (CUT_SAID.test(what)) {
      const marks = opposites(`${/(?:on|off|in|less)$/.test(what) ? "not" : "no"} ${what}`.replace(/\b(?:the|any|its|with|a) /g, ""));
      return marks.length > 0 ? { is: (l) => marks.some((mark) => readLine(l).marks.has(mark)), kind: "cut" } : null;
    }
    if (/^(?:items? |numbers? |# ?)*\d{4,6}$/.test(what)) return { is: (l) => Number(l.itemNumber) === Number(what.match(/\d{4,6}/)?.[0]), kind: "number" };
    if (/^\d+(?:\.\d+)? ?(?:lbs?|oz|kg|gal|ct|ml|#)\b/.test(what)) return null;
    // "No tuna in water" names a food, but it's which tuna, and no allergy. One word by itself may be one.
    if (needOf(`no ${what}`, pages) !== null) {
      const words = thingsIn(what);
      const [noun = "", ...others] = words;
      const all = words.length > 1 ? wholeIs(noun, others.join(" "), pages) : null;
      return all ? { is: all, kind: "thing" } : null;
    }
    const brand = brandsOf(pages.every).whole.has(plainTokens(what).map((t) => t.key).join(""));
    const is = whichAre(what, pages);
    return is === UNREAD || is === NOT_LISTED ? null : { is, kind: brand ? "brand" : "thing" };
  };
  const bans: Ban[] = [];
  SAYS_NO.lastIndex = 0;
  for (let m = SAYS_NO.exec(text); m; m = SAYS_NO.exec(text)) {
    let at = m.index + m[0].length;
    const until = () => {
      const whose = brandAt(text.slice(at), pages);
      const end = whose ? whose.end : text.slice(at).search(new RegExp(`${ENDS.source}|\\n`));
      return end < 0 ? text.length : at + end;
    };
    let end = until();
    const first = read(text.slice(at, end));
    if (!first) continue;
    bans.push({ from: m.index, to: end, ...first, what: text.slice(at, end) });
    for (let more = text.slice(end).match(CARRIES_ON); more; more = text.slice(end).match(CARRIES_ON)) {
      at = end + more[0].length;
      const stop = until();
      const next = read(text.slice(at, stop));
      if (!next || !(next.kind === first.kind && (first.kind !== "thing" || /\b(?:or|nor)\b/.test(more[0])))) break;
      bans.push({ from: m.index, to: stop, ...next, what: text.slice(at, stop) });
      end = stop;
    }
    SAYS_NO.lastIndex = Math.max(end, m.index + 1);
  }
  return bans;
}

/** The last check before anything's drawn. A line that's something they said no to is never on the page, however it got there. */
function lastCheck(found: Found, typed: string, rest: string[], noes: No[], pages: Book): Found {
  const bans = [...bansIn(typed.replace(HOLDING, "save "), pages), ...noes.map((n): Ban => ({ from: n.from, to: n.to, is: n.is, kind: n.own ? "pack" : "thing", what: "\n" }))];
  if (found.leftOut.length > 0 && found.lines.length + found.close.length === 0 && found.parts.every((p) => p.lines.length === 0)) found = { ...found, leftOut: [] };
  if (bans.length === 0) return found.leftOut.length > 0 ? { ...found, leftOut: found.leftOut.filter((said) => said.length > 0 && !/\b(?:substitut|replace|swap)/i.test(said)) } : found;
  const lower = typed.toLowerCase();
  const wantedToo = bans.reduce((text, b) => text.slice(0, b.from) + " ".repeat(b.to - b.from) + text.slice(b.to), lower);
  let from = 0;
  const places = found.parts.map((p) => {
    const at = typed.indexOf(p.typed, from);
    if (at >= 0) from = at + p.typed.length;
    return at < 0 ? null : { from: at, to: at + p.typed.length };
  });
  const counts = (i: number) => /^\W*\d/.test(found.parts[i]?.typed ?? "");
  const parts = found.parts.map((p, i) => {
    const place = places[i];
    const mine = bans.filter((b) => {
      if (!place || (b.from >= place.from && b.from < place.to) || b.kind === "number") return true;
      const own = wantedToo.slice(place.from, place.to);
      if (new RegExp(`\\b${b.what.trim().replace(/s$/, "").replace(/[^a-z\d]+/g, "\\W+")}`).test(own)) return false;
      if (b.kind !== "cut" && b.kind !== "pack") return true;
      // In an order with amounts, "no tail" is about the item it's beside.
      const whose = places.findIndex((q) => q && b.from >= q.from && b.from < q.to);
      return whose < 0 ? !counts(i) : whose > i && !counts(i) && !counts(whose);
    });
    const lines = p.lines.filter((l) => !mine.some((b) => b.is(l)));
    return lines.length === p.lines.length ? p : { ...p, lines, kind: lines.length > 0 ? ("closest" as const) : ("unsure" as const) };
  });
  const keep = (l: Line) => !bans.some((b) => b.is(l));
  const lines = found.lines.filter(keep);
  const close = found.close.filter(keep);
  const shown = [...lines, ...close, ...parts.flatMap((p) => p.lines)];
  // "Left out" only when something was, and nothing on the page belongs to it.
  const could = found.leftOut.length > 0 ? rest.flatMap((part) => { const { core } = hear(withoutDate(ruledOut(part, pages).rest)); const its = lookUp(pages.every, pages, core, false); return [...(its?.found ?? []), ...(its?.close ?? []), ...(shelf(pages.every, core) ?? [])]; }) : [];
  const leftOut = shown.length === 0 ? [] : found.leftOut.filter((said) => {
    const at = typed.indexOf(said);
    const its = bans.filter((b) => at < 0 || (b.from < at + said.length && b.to > at));
    return its.length > 0 && could.some((l) => its.some((b) => b.is(l))) && !shown.some((l) => its.some((b) => b.is(l)));
  });
  const less = lines.length < found.lines.length;
  return { ...found, parts, lines, close, leftOut, no: true, kind: found.lines.length > 0 && lines.length === 0 ? "unsure" : less && found.kind === "all" ? "closest" : found.kind };
}

/** When a no takes away every line there is of something, the page says that, and never that it isn't on the list. */
function noneLeft(found: Found, typed: string, rest: string[], noes: No[], pages: Book): Found {
  const bans = [...noes.filter((n) => n.is !== NOT_LISTED), ...bansIn(typed.replace(HOLDING, "save "), pages)];
  if (bans.length === 0 || found.guess) return found;
  const goneOf = (text: string): Gone | undefined => {
    const { core } = hear(withoutMany(withoutDate(ruledOut(text, pages).rest).replace(HOW_MANY, " ")));
    const its = core ? lookUp(pages.every, pages, core, false) : null;
    if (!its?.exact || its.found.length === 0 || !its.found.every((l) => bans.some((b) => b.is(l)))) return undefined;
    const [brand, ...others] = new Set(its.found.map((l) => l.brand));
    const byBrand = !!brand && others.length === 0 && bans.some((b) => its.found.every(b.is) && brandsOf(pages.every).whole.has(plainTokens(typed.slice(b.from, b.to).toLowerCase().replace(/^[\s,;:.(–—-]+/, "").replace(/^.*?\b(?:than|the|by|from|no|not|without|except|but)\s+/g, "").replace(/^(?:the|not|no) /, "").replace(/(?: (?:brands?|kinds?|ones?|please))+\W*$/, "")).map((t) => t.key).join("")));
    return { name: core, ...(byBrand ? { brand: brand.toLowerCase().replace(/(?<![a-z'])[a-z]/g, (c) => c.toUpperCase()) } : {}) };
  };
  if (found.lines.length + found.close.length === 0 && found.parts.length === 0) {
    const gone = rest.length === 1 && rest[0] ? goneOf(rest[0]) : undefined;
    return gone ? { ...found, kind: "unsure", gone, leftOut: [] } : found;
  }
  return found.parts.some((p) => p.lines.length === 0) ? { ...found, parts: found.parts.map((p) => { const gone = p.kind === "note" || p.kind === "unsure" || p.lines.length > 0 ? undefined : goneOf(p.name); return gone ? { ...p, gone } : p; }) } : found;
}
/** "Please", "thanks" and "ok" never change what someone wants, so they're read as if they weren't there. The message still has them. */
export function unpleased(typed: string): string {
  const less = typed
    .replace(/(^|[\s,.;:!?(])(?:please|pls|plz)(?=$|[\s,.;:!?)])/gi, "$1")
    .replace(/([\s,.;!?]+)(?:(?:many |ok |okay )?(?:thanks|thank (?:you|u)|thx|ty|salamat)(?: (?:so much|very much|a lot|in advance|again|po|guys|all))?|(?<=[,.;!?\n]\s*)(?:ok|okay)|po(?: salamat)?)(?=[\s.!]*$)/gi, "")
    .replace(/^(?:ok|okay|thanks|thank you)[\s,.!]+(?=\S)/i, "")
    .replace(/^(?:hi|hello|hey|hafa adai)[\s,.!]+(?=\S)(?!(?:its|it['’]?s|this|i['’]?m|my name|there|how|guys|team|boss|sir|maam|mam|everyone|all|c|chew)\b)/i, "");
  if (less === typed || !/[a-z0-9]/i.test(less)) return typed;
  // What came before it is a finished word.
  const tidy = less.replace(/[ \t]{2,}/g, " ").replace(/ +(?=[,.;!?\n])/g, "").replace(/,(?:\s*,)+/g, ",").replace(/^[\s,]+/, "").replace(/[\s,]+$/, "");
  return tidy.length > 0 && /(?:please|pls|plz|thanks|thank (?:you|u)|thx|ty|salamat|ok|okay|po|much|lot|advance|again|guys|all)[\s.!]*$/i.test(typed) ? `${tidy} ` : tidy;
}
let isName: Set<string> | null = null;
/** The things on the list a piece names, or null when a run of its words is on the list and isn't any one thing. */
function thingsNamed(piece: string, pages: Book, any = false): string[] | null {
  // Only what a line is, never a word that's just on one: SHIP, PARTY, EAT.
  isName ??= new Set(pages.every.flatMap((l) => [...readLine(l).heads]));
  const words = plainText(withoutDate(piece)).toLowerCase().match(/[a-z][a-z'&-]*/g) ?? [];
  const on = (w: string) => pages.words.has(single(w)) && !LEFT_OUT.has(w) && !WANTING.has(w) && !/^(?:cases?|cs|lbs?|oz)$/.test(w);
  // "Bags", "paper" and "small" only name something beside another word: trash bags.
  const weak = (w: string) => HOW.has(w) || isEveryday(w) || CARTON.has(w) || HOLDS.has(single(w));
  const runs: string[][] = [[]];
  for (const w of words) if (on(w)) runs.at(-1)?.push(w); else if (runs.at(-1)?.length) runs.push([]);
  const exact = (name: string) => { const its = lookUp(pages.every, pages, name, false); return !!its?.exact && its.found.length > 0; };
  const named: string[] = [];
  const sure: string[] = [];
  for (const run of runs) {
    const strong = run.some((w) => !weak(w));
    let name = "";
    for (let long = run.length; long > (strong ? 0 : 1) && !name; long--) for (let at = 0; at + long <= run.length && !name; at++) {
      const some = run.slice(at, at + long);
      // Nothing that could name a thing is left off either end.
      if ((any || [...run.slice(0, at), ...run.slice(at + long)].every(weak)) && some.some((w) => !weak(w) || (long > 1 && HOLDS.has(single(w)))) && exact(some.join(" "))) name = some.join(" ");
    }
    if (name) sure.push(name);
    if (name || strong) named.push(name || run.join(" "));
  }
  return any || named.every((name) => sure.includes(name) || !name.split(" ").some((w) => isName?.has(single(w)) || isName?.has(w))) ? sure : null;
}
/** What a no can hang on without being one: "tell us if the forks are out". */
const HANGS = /\b(?:if|unless|whether|because|cause|cuz)\b/i;
/** "Forks is out of the question, napkins ok", "hold forks until Friday, napkins now": the no is over before the next thing starts. */
const DONE_WITH: RegExp[] = [
  // "Need a break on forks, too pricey, skip, just napkins".
  /^\W*(?:(?:i|we) )?(?:need|want|take|taking) a break (?:on|from) (?:the )?(?<no>[^,.;!?\n]+?)\s*[,.;!\n].*?\b(?:just|only|need|send) (?<yes>[^,.;!?\n]+?)[\s.!]*$/i,
  /^\W*(?<no>[^,.;!?\n]+? (?:is|are) (?:out of the question|off limits|off the (?:menu|list|order|table)|a no[- ]go|not an option|not needed)|hold (?!on\b|off\b|my\b|our\b|the order\b)[^,.;!?\n\d]+? (?:until|till?|for) [^,.;!?\n]+?)\s*(?:[,.;!\n]|\bbut\b)+\s*(?:(?:but|and|just|only) )*(?<yes>[^,.;!?\n]+?)(?: (?:is|are))?(?: (?:ok|okay|fine|good|instead|now|today|only|asap))+[\s.!]*$/i,
  /^\W*(?<no>[^,.;!?\n]+?)[,.;!\s]+(?:(?:actually|no|wait|sorry|scratch that|oops)[,.;!\s]+)+(?:make (?:that|it|them)|change (?:that|it|them) to|i mean|i meant) (?<yes>[^,.;!?\n]+?)(?: instead)?[\s.!]*$/i,
  // "Trash bags instead of paper plates", "foam cups are fine, paper cups are not".
  /^\W*(?:(?:i|we|please|pls|just|can|could|you|u|need|want|send|get|give|me|us|take|have|prefer) )*(?<yes>[^,.;!?\n]+?),? (?:instead of|rather than|in place of|in lieu of)(?: the| any)? (?<no>[^,.;!?\n]+?)(?: (?:this time|please|pls))?[\s.!]*$/i,
  /^\W*(?<yes>[^,.;!?\n]+?) (?:is|are) (?:ok|okay|fine|good|great)[,.;]? (?:but )?(?<no>[^,.;!?\n]+?) (?:is|are)(?: not|n['’]?t)[\s.!]*$/i,
  // A stand-in is only for something they want, and here that's all that's left.
  /^\W*no (?:substitut(?:e|es|ions?)|subs?|swaps?|alternatives?|replacements?)(?:,? (?:such as|like|including|or alternatives such as|or alternatives like))? (?!for\b)(?<no>[^,.;!?\n]+?)[,.;!]\s*(?<yes>[^,.;!?\n]+?)[\s.!]*$/i,
  /\b(?:do not|don['’]?t|never|no) (?:substitut(?:e|ing)|sub|swap|switch|replac(?:e|ing))(?: out)? (?<yes>[^,.;!?\n]+?) with (?<no>[^,.;!?\n]+?)[\s.!]*$/i,
];
/**
 * What they do want, where a no was too much for the search: put the one way it always reads, "napkins, no forks", so every
 * way of saying it gets the same lines, and an allergy is still an allergy. Null when the two can't be told apart for certain.
 */
function theirNo(typed: string, pages: Book): TheirNo | null {
  const linesOf = (name: string) => lookUp(pages.every, pages, name, false)?.found ?? [];
  const put = (wanted: string[], not: string, sure = false): TheirNo | null => {
    const pieces = not.split(/[,;\n|]+|[.!]+(?=\s|$)/).map((said) => said.trim()).filter((said) => /[a-z]/i.test(said));
    const named = pieces.map((said) => thingsNamed(said, pages, true));
    // What's left has to say no itself, or be held back by itself. "3 cs napkins" and "need napkins" are neither.
    const isNo = (said: string) => { if (saysNo(said) || /\b(?:good ?bye|bye|good riddance|ew+|yuck|nil|eliminate|subtract|deduct|strike|yank|undo|kill|ignore|sin|sorry|recall(?:ed)?|rethinking|refund(?:ed)?|wrong|bad|had|can the)\b/i.test(said) || HAS_IT.test(said) || /[a-z)] ?x? ?0\b/i.test(said) || putOff(typed).some((late) => said.toLowerCase().startsWith(late))) return true; const alone = findOnce(pages.every, said); return alone.guess || cameToNothing(alone); };
    if (!sure && pieces.some((said, i) => named[i]?.length && !isNo(said))) return null;
    // "Not Cock Globe" is a brand, and brands are read elsewhere.
    if (pieces.some((said) => saidNoes(said.toLowerCase(), pages).some((n) => brandAt(said.slice(n.at, n.to), pages)))) return null;
    // "No dairy or sausage": the sausage is on the list, and the dairy may be what they can't eat.
    if (pieces.some((said) => mayHurt(said))) return null;
    const no = named.flatMap((names) => names ?? []);
    const theirs = wanted.map((said) => thingsNamed(said, pages));
    if (no.length === 0 || no.some((name) => mayHurt(name) || thingsIn(name).every((w) => CARTON.has(w) || CARTON.has(`${w}s`) || /^pack$/.test(w))) || theirs.some((names) => !names?.length)) return null;
    const want = new Set(theirs.flatMap((names) => (names ?? []).flatMap(linesOf)));
    if (no.some((name) => linesOf(name).some((l) => want.has(l)))) return null;
    return inWords(wanted, no, pieces.filter((_, i) => named[i]?.length));
  };
  for (const said of DONE_WITH) {
    const { yes, no } = typed.match(said)?.groups ?? {};
    if (yes && no && !saysNo(yes)) return put([yes], no, true);
  }
  // "Forks? Hard pass", "no: forks", "forks-free", "napkins (-forks)": about the forks and nothing else.
  const turnedOff = typed
    .replace(/\s*[([]\s*[-–]\s*([a-z][^)\]]*)[)\]]/gi, ", no $1")
    .replace(/,?\s*\bexcluding\s*[:–-]\s*/gi, " except ")
    .replace(/(?<=[a-z]),? exclude (?=[a-z]{3})/gi, " except ")
    .replace(/(?<=[a-z])\s+w\/o?\.?o?\s?(?=[a-z]{3})(?!(?:the |any )?(?:tails?|heads?|shells?|skins?|bones?)\b)(?<=w\/o\.?\s?)/gi, ", no ")
    .replace(/\b(?:(?:all|any) (?:items?|of it|of them)|everything|all)? ?\bex(?:c|cl|cept)?\. (?=[a-z]{3})/gi, " no ")
    .replace(/\bwhat(?:['’]?s| is| do| does| are)? (?:the |your )?([a-z][a-z '-]*?) (?:cost|run|go for|going for|sell for)\b(?: (?:me|us|these days|now))?/gi, "how much for $1")
    .replace(/(^|[,.;!\n]\s*)(?:and |but )?(yes|no) to (?=[a-z]{3})/gi, (_, before: string, said: string) => (/^y/i.test(said) ? before : `${before}no `))
    .replace(/(?<=^|[,.;!?\n]\s*)(?:(?:do (?:we|i)|we|i) )?(?:(?:need|want|buy|order|get) )?([^,.;!?\n]+)\?+ ?(?:not me|over my dead body|hard no|(?:nah|no),? not (?:us|me)|asking so (?:i|we) can avoid (?:it|them)|nope|nah|nah,? thanks|really\?*|seriously\?*|no|no,? thanks?(?: you)?|(?:hard|ill|i'll|we'll|we’ll|gonna) pass|pass|not (?:today|tonight|now|this (?:time|week|month|order))|not for (?:us|me)|yuck|ew+|pfft|ugh)(?=[\s.!]*(?:$|[,.;!?\n]))/gi, (all, thing: string) => (thingsNamed(thing, pages)?.length === 1 && !saysNo(thing) && !/\b(?:need|want|send|order)\b/i.test(thing) ? ` no ${thing.trim()}` : all))
    .replace(/(^|[,.;!\n]\s*)(?:no|not|do(?:n['’]?t| not) (?:need|want|send)|skip|without)\s*:\s*(?=[a-z][^,\n]*(?:$|[,.;\n]\s*(?:just|only|need|send|want)\b))/gi, "$1no ")
    .replace(/(^|[,.;!\n]\s*)(?:(?:can (?:you|u) |please )?(?:keep|make) (?:it|this|the order|my order) )?([a-z]+(?: [a-z]+)?)-(?:free|proof)(?=[\s.!]*(?:$|[,.;\n]))/gi, (all, before: string, thing: string) => (thingsNamed(thing, pages)?.length === 1 && !MAY_BE_ALLERGY.test(single(thing.toLowerCase())) ? `${before}no ${thing}` : all));
  if (turnedOff !== typed) return theirNo(turnedOff, pages) ?? (cameToNothing(findOnce(pages.every, turnedOff)) ? null : { text: turnedOff, leftOut: [] });
  // "Napkins except dinner" is every napkin but the dinner napkins.
  const { of, kind } = (typed.match(BUT_ONE_KIND) ?? typed.match(ANY_BUT))?.groups ?? {};
  const noun = of && thingsNamed(of, pages)?.length === 1 ? thingsIn(of).at(-1) : undefined;
  if (of && kind && noun && !saysNo(of) && !thingsIn(kind).some((w) => MAY_BE_ALLERGY.test(w) || isSafety(w)) && [...claimsIn(`no ${kind}`).claims].every((claim) => claim === `no ${kind.toLowerCase()}`) && wholeIs(noun, kind.toLowerCase(), pages)) return { text: `${of}, not ${kind} ${noun}`, leftOut: [typed.slice(typed.indexOf(of) + of.length).replace(/^[\s,]+|[\s.!]+$/g, "").replace(/^exclude /i, "")], kinds: true };
  const matched = (piece: string) => (thingsNamed(piece, pages, true) ?? []).length > 0;
  // "Our forks order was wrong. Need napkins": each sentence is read alone, and only the plain ask is an ask.
  const sentences = typed.split(/(?<=[a-z\d)])[.!?]+\s+(?=\S)(?<!\b(?:no|oz|lbs?|pcs?|pkgs?|cs|ct|doz|dz|st|dr|mrs?|ms|excl?|incl?|approx|ea|gal|ex|exc)\.\s+)|\s*\n\s*/i).filter((said) => /[a-z]/i.test(said));
  if (sentences.length > 1 && sentences.length < 6 && !HANGS.test(typed)) {
    const reads = sentences.map((said) => ({ said, alone: findOnce(pages.every, said) }));
    const asks = reads.filter(({ said, alone }) => !alone.guess && !cameToNothing(alone) && alone.kind !== "service" && ASKS_FOR_IT.test(said) && !saysNo(said)).map(({ said }) => said);
    const others = reads.filter(({ said }) => !asks.includes(said));
    if (asks.length > 0 && others.length > 0 && others.every(({ said, alone }) => (alone.guess || cameToNothing(alone)) && (thingsNamed(said, pages, true) ?? []).length > 0)) {
      const plain = put(asks, others.map(({ said }) => said).join("|"), true);
      if (plain) return plain;
    }
  }
  if (HANGS.test(typed)) return null;
  const wanted = partsToShow(splitOrder(typed).flatMap((part) => part.split(/\s+but\s+(?=(?:please |pls |can you |could you )?(?:hold|no|not(?! (?:now|anymore|any more|today|yet|this)\b)|skip|without|don['’]?t|do not|leave|never|forget|pause|cancel|minus)\b)/i)).flatMap((part) => part.split(/(?<=[a-z\d)][.!;]+)\s+(?=[a-z\d])(?<!\b(?:no|oz|lbs?|pcs?|pkgs?|cs|ct|doz|dz|st|dr|mrs?|ms|excl?|incl?|approx|ea|gal|btls?|pkts?|ctns?|dets?)\.\s+)/i)), matched, knows(pages, typed), typed);
  // "We ran out of room for ramen": by itself it's held back, so it's nothing they want here.
  const plain = wanted.length > 1 ? wanted.filter((said) => { const alone = findOnce(pages.every, said); return !alone.guess && !cameToNothing(alone); }) : wanted;
  if (plain.length === 0) return null;
  let left = typed;
  for (const said of plain) left = left.replace(said, () => "|");
  return put(plain, left);
}
const ASKING_FIRST = /^\W*(?:(?:so|and|but|we|i|just|also|now|then|ok|please|pls|instead|can|could|you|u|do|will|let['’]?s|lets|need|want|send|get|give|bring|order|quote|take|me|us|have|sell|carry|how much (?:for|is|are)|price (?:on|for|of)) )+(?=[a-z\d]{2})/i;
const ASKS_FOR_IT = /\b(?:please|pls|plz)[\s.!]*$|^\W*(?:(?:so|and|but|we|i|just|also|now|then|ok|instead) )*(?:need|want|send|get me|get us|give me|give us|bring|looking for|just|only|how much|quote|can (?:i|we) (?:get|have)|do you (?:have|sell|carry))\b/i;
const BUT_ONE_KIND = /^\W*(?:(?:all|any|every|all the) )?(?<of>[^,.;!?\n]+?),? (?:(?:but )?(?:not?|without|minus|skip)|except(?: for)?|excluding|other than|besides|apart from|aside from|anything but)(?: (?:the|any|for))* (?<kind>[a-z][a-z' -]*?)(?: (?:ones?|kinds?|types?|sizes?))?[\s.!]*$/i;
const ANY_BUT = /^\W*(?:any|all|every|all the) (?<of>[^,.;!?\n]+?),? but (?:the )?(?<kind>[a-z][a-z' -]*?)(?: (?:ones?|kinds?|types?))?[\s.!]*$/i;
/** A no to chicken may be an allergy. A no to chicken thighs is about which cut. */
const HAS_IT = /^\W*(?:(?:hi|hey|hello)\W+)?(?:(?:we|i)(?:['’]ve)? )?(?:already |still )?(?:have|got)\b|\b(?:is|are) (?:all )?(?:good|fine|set)\W*$|\bnot (?:now|anymore|any more)\b|\bex(?:c|cl|cept)?\. /i;
const mayHurt = (name: string) => { const words = thingsIn(name.replace(/(?<=\b(?!glove)[a-z]{3,}) powder$/i, "")); return words.some((w) => MAY_BE_ALLERGY.test(single(w)) || isSafety(w)) && !(words.length > 1 && words.some((w) => CUTS.has(single(w)))); };
/** What's in it can make someone ill, so a line that doesn't say is no answer. */
const isSafety = (w: string) => /^(?:latex|powder|powdered|sulfite|bpa|palm|yeast|corn|caffeine|preservative|mustard|coconut|celery|lupin)s?$/.test(w);
/** Nothing on the page, and they said no to something: it may only be the way they said it. */
const cameToNothing = (found: Found) => found.kind !== "service" && found.kind !== "all" && !found.gone && !found.cant && found.lines.length + found.close.length === 0 && found.parts.every((p) => p.lines.length === 0 && !p.gone && !p.cant);

/** Search the list. Whatever goes wrong in here, the page stays up with what they typed, and they can ask us. */
/** Said around an order, and nothing about the thing itself. */
const A_DAY = "(?:today|tonight|tomorrow|tmrw|tmr|asap|a\\.s\\.a\\.p\\.?|(?:mon|tues?|wed(?:nes)?|thurs?|fri|sat(?:ur)?|sun)(?:day)?|weekend|week|month|morning|afternoon|evening|noon|lunch ?time)";
const AROUND = new RegExp(`\\b(?:for|by|before|on|at|to|in) (?:(?:the|our|my|this|next|a|tomorrow) )*(?:${A_DAY}|stores?|shops?|restaurants?|cafe|kitchen|pick ?up|delivery)\\b|\\b(?:this|next|every) ${A_DAY}|\\b${A_DAY}(?![a-z'’-])|\\b\\d{1,3} ?(?:x|cs|cases?|bx|box(?:es)?|ctns?|cartons?)\\b(?: of\\b)?|\\b(?:hi|hello|hey|hafa adai|please|pls|plz|thanks?(?: you)?|(?:we|i)(?:['’]?d)?(?: would)? (?:need|want|like|ordered|wanted)|need|want(?:ed)?|ordered|keep|yes to|looking for(?: the)?|no subs|for [a-z]+ (?:cafe|restaurant|store|shop)|send|bring|(?:can|could) (?:you|u|we|i)(?: (?:please|get|have))?|do (?:you|u)(?: guys)? (?:have|sell|carry)|us|me|just|only|also|rush|urgent|this time|is fine|instead)\\b`, "gi");
/** Is it that thing, with nothing but when and please around it? Then it's an item, and never "the closest". */
function plainMatch(all: Line[], found: Found, asked: string): Found {
  if (found.kind === "order") return found.parts.some((p) => p.kind === "closest") ? { ...found, parts: found.parts.map((p) => (p.kind === "closest" && !p.missed && !p.gone && !p.cant && isPlain(all, p.lines, p.typed, found.leftOut) ? { ...p, kind: "all" as const } : p)) } : found;
  if (found.kind !== "closest" || found.guess || found.missed || found.browse || found.byName || found.cant || found.close.length > 0 || found.lines.length === 0) return found;
  return isPlain(all, found.lines, asked, found.leftOut) ? { ...found, kind: "all" } : found;
}
function isPlain(all: Line[], lines: Line[], asked: string, leftOut: string[]): boolean {
  const said = asked.replace(TO_PLACE, "").replace(NO_OTHERS, "").toLowerCase();
  const out = leftOut.map((text) => text.toLowerCase().replace(/^(?:no|not|without|w\/o|except|exclud\w+) /, ""));
  // Only what's left of it once the part with the no is gone.
  const kept = said.split(/[,.;\n]+|(?=\b(?:no|not|without|w\/o|except|exclud\w+|minus|skip|but)\b)/).filter((piece) => !out.some((text) => piece.includes(text)) && !/^\W*but\W*$/.test(piece));
  if (out.length > 0 && kept.join("").length === said.length) return false;
  const core = kept.join(", ").replace(AROUND, " ").replace(/\s+/g, " ").replace(/^[\s,]+|[\s,!?.]+$/g, "");
  if (!/[a-z]{3}/.test(core) || core === said.trim()) return false;
  const alone = findOnce(all, core);
  return alone.kind === "all" && (out.length > 0 ? lines.every((l) => alone.lines.includes(l)) : lines.length === alone.lines.length && lines.every((l) => alone.lines.includes(l)));
}
export function findLines(all: Line[], asked: string): Found {
  try {
    const found = findWanted(all, asked);
    // "Forks." is the end of their sentence, and "forks" is the thing.
    return found.parts.some((p) => /[a-z\d)][\s.,;:!]+$/i.test(p.typed)) ? { ...found, parts: found.parts.map((p) => ({ ...p, typed: p.typed.replace(/(?<=[a-z\d)])[\s.,;:!]+$/i, "") })) } : found;
  } catch {
    return { ...NOTHING, kind: "unsure" };
  }
}
/** "Forks ruined the party" names forks, and party wings aren't any. */
function offSubject(typed: string, lines: Line[], pages: Book): boolean {
  if (lines.length === 0 || /\d{4}/.test(typed) || typed.trim().split(/\s+/).length < 3 || /\b(?:cheaper|better|other|nicer|bigger|smaller) than\b/i.test(typed)) return false;
  // "Soy sauce -kikkoman" names no Kikkoman.
  typed = typed.replace(/\bw\/o (?:the |any )?(?:tails?|heads?|shells?|skins?|bones?)\b/gi, " ").replace(/(?<=\s)-(?=[a-z]{3})[a-z']+/gi, " ");
  // "How much is Peter Pan" is about the brand, and never a pan.
  const brand = brandIn(pages.every, typed, pages);
  if (brand && !brand.partly && lines.some((l) => brand.lines.includes(l))) return false;
  const named = thingsNamed(typed.replace(/\b(?:prices?|pricing|quote|cost) (?:on|for|of)\b/gi, " ").replace(/\b\d+(?:\.\d+)? ?(?:lbs?|oz|kg|g|gal|ct|count|ml|#|pounds?|ounces?)(?![a-z])/gi, " "), pages);
  if (!named || named.length === 0) return false;
  const theirs = new Set(named.flatMap((name) => { const its = lookUp(pages.every, pages, name, false); return its ? [...its.found, ...its.close] : []; }));
  // "Corn dogs" is only read as corn, and CORN DOGS prints it.
  return !lines.some((l) => theirs.has(l) || named.some((name) => { const words = thingsIn(name).filter((w, _, its) => its.length === 1 || !/^(?:cooked|raw|frozen|fresh|dried|sliced|whole)$/.test(w)); return words.length > 0 && words.every((w) => new RegExp(`\\b${w}`, "i").test(l.description)); }));
}
/** "Napkins, cover up the forks": an item that by itself may be a no is one in an order too. */
function asAlone(all: Line[], found: Found, typed: string): Found {
  if (found.kind === "closest" && !found.browse && !found.byName && offSubject(typed, [...found.lines, ...found.close], bookOf(all))) return { ...NOTHING, facts: found.facts, to: found.to, kind: "unsure", no: true };
  if (found.kind !== "order" || found.guess || found.parts.length < 2) return found;
  const parts = found.parts.map((p) => {
    if (p.kind === "closest" && offSubject(p.typed, p.lines, bookOf(all))) return { ...p, name: p.typed.replace(/[\s.,;:!?]+$/, ""), kind: "unsure" as const, lines: [], missed: undefined };
    if (p.kind !== "closest" || p.lines.length === 0 || p.typed.trim().split(/\s+/).length < 3) return p;
    const alone = findOnce(all, p.typed);
    return alone.guess || (alone.kind === "unsure" && alone.lines.length + alone.close.length + alone.parts.length === 0) ? { ...p, name: p.typed.replace(/[\s.,;:!?]+$/, ""), kind: "unsure" as const, lines: [], missed: undefined } : p;
  });
  return parts.some((p, i) => p !== found.parts[i]) ? { ...found, parts, no: true } : found;
}
/** "Napkins and forks are a no go, send 2 cs lids": what's said at the end is about all of them. "Sold out here, send 2 cs" is an order for them. */
interface TheirNo {
  text: string;
  leftOut: string[];
  kinds?: boolean;
  /** They'd asked for it first, so it's a change to the order and nothing more. */
  back?: true;
  /** What they want, and each thing they don't, by themselves. */
  want?: string;
  not?: string[];
}
const inWords = (asks: string[], not: string[], leftOut: string[]): TheirNo => {
  // "Send 4 noodles" is how many, and "send 4 oz cups" is what size.
  const wanted = asks.length === 1 ? asks.map((said) => said.replace(/^(\W*(?:(?:please|pls|we|i|need|want|send|bring|get|order|just) )+)\d{1,2} (?=[a-z]{4})(?!(?:inch|ounce|pound|gallon|count|piece|compartment|case|pack|star)s?\b)/i, "$1")) : asks;
  const want = wanted.map((said) => said.trim().replace(ASKING_FIRST, "").replace(/[\s,]*(?:please|pls|plz)?[\s.!?]*$/i, "")).join(", ");
  return { text: `${want}, ${not.map((name) => `no ${name}`).join(", ")}`, leftOut, want, not };
};
/** "Oxtail, no kimchi": where no line of one is any of the other, and nobody's allergic to it, it's the oxtail. */
function lessTheirs(all: Line[], { text, want, not, back }: TheirNo, pages: Book): Found {
  const read = findOnce(all, text);
  const mixed = (l: Line) => /\b(?:MIX|MIXED|ASSORTED|ASST|COMBO|VARIETY)\b/.test(l.description);
  if (back && want && (read.guess || cameToNothing(read))) return withoutMixes(lessLines(findOnce(all, want), mixed), text, pages, true);
  const whole = !cameToNothing(read) && !read.guess && !read.unclear && read.parts.every((p) => p.kind === "note" || p.lines.length > 0 || p.kind === "produce" || p.kind === "none");
  if (whole || !want || !not || not.some(mayHurt)) return read;
  const theirs = new Set(not.flatMap((name) => { const its = lookUp(pages.every, pages, name, false); return its ? [...(back && !its.exact ? [] : its.found), ...(back ? [] : its.close)] : []; }));
  return withoutMixes(lessLines(findOnce(all, want), (l) => theirs.has(l) || (mixed(l) && [...theirs].some((x) => x.category === l.category))), text, pages, true);
}
const LIST_END = new RegExp(
  "^\\W*(?<list>[a-z][^.;!?\\n\\d]*?),? (?:(?:(?:is|are|were|was) (?:all |both )?(?<out>a no[- ]go|no[- ]gos?|a no|off(?: (?:the|our|my) (?:list|menu|order|table|truck))?|not (?:needed|wanted|what (?:i|we) (?:want|need|like))|no good|cancel+ed|out|sold out|all gone|gone)|(?:is|are|was)n['’]?t (?:what (?:i|we) (?:want|need|like)|needed|wanted)|(?:is|are) the ones? (?:i|we) (?:don['’]?t|do not) (?:want|need|like)|(?:did|do|does)(?:n['’]?t| not) (?:sell|move)|(?:i|we) (?:don['’]?t|do not) (?:need|want|like))(?<here> (?:here|over here|at (?:my|our) [a-z]+))?)(?:\\s*[,.;!\\n]\\s*(?:(?:so|but|and|just) )*(?<rest>.*))?$",
  "is"
);
/** "Napkins and forks, scratch the forks": the no takes back something they'd just asked for. */
const TAKES_BACK = new RegExp(
  "^\\W*(?<list>.+?)(?:[,.;\\s]+(?:but|and|then|actually|so|oh|wait|sorry|ok|on second thoughts?|(?:i |we )?changed (?:my|our) minds?))*[,.;\\s]+(?<how>no|not|without|minus|skip|hold|lose|nix|86|scratch|drop|cancel|remove|delete|forget(?: about)?|never ?mind|take (?:out|off)|leave (?:out|off)|(?:we |i )?(?:don['’]?t|do not) (?:want|need|send))(?: (?:the|any|those|that|on))* (?<what>[a-z][^,.;!?\\n\\d]*?)(?: (?:please|pls|plz|thanks|instead|after all|(?:from|off) (?:my|the|our|that|this) (?:order|list)))*(?:[\\s.!]*$|(?:\\s*[,.;]\\s*|\\s+)(?:and |then )?(?<more>(?:add|send|get|need|just|only)\\b.*)$)",
  "is"
);
const WHEN = /\b(?:this|next) (?:time|week|month|order|round)\b|\b(?:today|tonight|tomorrow|right now|now|anymore|please|pls|thanks?|thank you|at all|either|cases?|cs|box(?:es)?|bx|packs?|for us|for me)\b/gi;
/** Whether a name is all of what they said, give or take when: "napkins" is only part of "dinner napkins". */
const isAllOf = (name: string, said: string) => { const its = thingsIn(name); return thingsIn(said.replace(WHEN, " ")).every((w) => its.includes(w)); };
const JOINED = /\s*[,;\n]\s*(?:(?:and|or|&|\+)\s+)?|\s+(?:and|or|&|n)\s+|\s*[+&]\s*/i;
function takenBack(asked: string, pages: Book): TheirNo | null {
  const { list, how, what, more } = asked.match(TAKES_BACK)?.groups ?? {};
  if (!list || !how || !what || saysNo(list) || HANGS.test(asked) || ABOUT_THEM.test(asked.toLowerCase())) return null;
  const one = (piece: string) => (thingsNamed(piece, pages) ?? []).length === 1;
  const wanted = list.split(JOINED).filter((piece) => /[a-z]/i.test(piece));
  const gone = what.split(JOINED).filter(Boolean);
  const names = (piece: string, no: string) => { const its = thingsIn(piece); const words = thingsIn(no); return words.length > 0 && words.length <= its.length && words.every((w) => its.includes(w)); };
  // "3 cs napkins, actually take out forks".
  if (wanted.length === 1 && !more && !/^(?:no|not|without|minus|hold|skip|lose)$/i.test(how) && one(wanted[0] ?? "") && gone.every((no) => one(no) && !mayHurt(no)) && !gone.some((no) => names(wanted[0] ?? "", no) || names(no, wanted[0] ?? ""))) return inWords(wanted, gone, []);
  if (wanted.length < 2 || (more && (saysNo(more) || !(thingsNamed(more, pages) ?? []).length))) return null;
  const isGone = (piece: string) => gone.some((no) => names(piece, no));
  const left = wanted.filter((piece) => !isGone(piece));
  // "Shrimp and rice, drop the shrimp" changes an order. "Shrimp and rice, no shrimp" may be about what they can't eat.
  if (/^(?:no|not|without|minus)$/i.test(how) && gone.some(mayHurt)) return null;
  if (left.length === 0 || !left.every(one) || !gone.every((no) => wanted.some((piece) => names(piece, no)))) return null;
  return { ...inWords([...left, ...(more ? [more] : [])], wanted.filter(isGone).flatMap((piece) => { const named = thingsNamed(piece, pages); return named?.length === 1 && isAllOf(named[0] ?? "", piece) ? named : [piece.toLowerCase().replace(/^[^a-z]*(?:\d+ ?(?:cases?|cs|box(?:es)?|bx|bags?|packs?) )?|[^a-z]+$/g, "")]; }), []), back: true };
}
/** "No napkins left, send 4": it's what they've run out of, so it's what they need. */
const NONE_LEFT = /^\W*(?:(?:we|i)(?:['’]ve| have)? (?:have|got|have got)? ?)?(?:there(?:['’]?s| is| are) )?no (?:more )?(?<thing>[a-z][^,.;!?\n\d]*?) (?:left|in stock|(?:on|in|at) (?:the|our|my) (?:shelf|shelves|cooler|fridge|freezer|back|pantry|kitchen|store|shop|stockroom|storeroom|case|chiller|walk-?in))(?: (?:here|now|today))?[\s,.;!]+(?:(?:so|and|we|i|please|pls|can|could|you|u) )*(?:need|send|get|bring|order|want)(?: (?:me|us))? (?:about |another )?(?:\d{1,3}|one|two|three|four|five|six|a few|a couple|some)(?: more)?(?: ?(?:cases?|cs|box(?:es)?|bx|bags?|packs?))?(?: more)?(?: (?:please|pls|asap|today|tomorrow|thanks))*[\s.!]*$/i;
const NOT_AN_ORDER = /^\W*(?:(?:please|pls|hi|hey|our|the|for) )*(?:un(?:wanted|used|sold|needed|opened)|over ?(?:stock(?:ed)?|sent|shipped|supply|age)|excess|surplus|leftovers?|returns?|returned|returning|refunds?|credits?|complaints?|damaged?|damages|broken|spoil(?:ed|age)|expired|recall(?:ed|s)?|short(?:ed|age)|wrong|mistakes?|waste|donations?|discontinued|sold|disposal|paused?|on pause|postponed|received|on hand|in stock|cancel+ed)(?: items?| product| stuff)?\s*(?::|\s[-–—])\s+(?<no>[^.;!?\n]+)(?:[.;!?\n]+\s*(?:(?:please|pls|we|i|just|but|also|and) )*(?:need|send|want|order|get) (?<yes>[^.;!?\n]+))?[\s.!]*$/i;
/** "Call before delivery - ask for Joe", "invoice to Joe's Diner", "Call Mike." */
const NOTE_AT_END = /(?<=[a-z\d])\s*[,.;\n–—-]+\s*(?:(?:please|pls|and|just) )*(?:(?:[Cc]all|[Tt]ext|[Rr]ing|[Mm]essage) (?:(?:me|us|him|her|ahead|first) ?)?(?:(?:before|when|once|after|upon|on|for) (?:delivery|arrival|you|it|its|it's|they|the|we|ur|your)\b[^,;\n?]*|\p{Lu}[\p{L}'’]+(?: \p{Lu}[\p{L}'’]+)?)?|(?:[Ii]nvoice|[Bb]ill|[Cc]harge)(?: (?:it|this|them))? to [^,;\n?]+|[Aa]sk for \p{Lu}[\p{L}'’]+)[\s.!]*$/u;
/** "Napkins, no alternatives": theirs or nothing, so nothing that's only near it. */
const NO_OTHERS = /(?<=[a-z\d])\s*[,.;–—-]*\s*(?:and |but |please )?no (?:alternatives?|alternates?|substitut(?:es?|ions?)|subs|replacements?|swaps?)(?: (?:please|pls|thanks?|allowed|ok))*[\s.!]*$/i;
/** "Napkins deliver to Pay-Less Maite". Off the island is a question of its own. */
const TO_PLACE = /[\s,.;]+(?:please )?(?:deliver(?:ed)?|delivery|drop(?:ped)? off|ship|send it)(?: (?:it|them))? to (?!.*\b(?:Saipan|Rota|Tinian|Palau|Chuuk|Pohnpei|Yap|Kosrae|Hawaii|Manila|Japan|Philippines|Korea|Micronesia|CNMI)\b)\p{Lu}[\p{L}'’-]*(?: \p{Lu}[\p{L}'’-]*){0,4}[\s.!]*$/u;
const TO_STREET = /[\s,.;]+(?:to|at) \d{1,5}[a-z]? (?:[a-z.]+ ){0,4}(?:(?:dr|drive|st|street|rd|road|ave|avenue|blvd|way|ln|lane)\b|(?:route|rte|hwy|highway|marine corps) \d{1,3}\b)[^;\n?\d]*$/i;
const TO_ADDRESS = /[\s,.;]*\b(?:(?:please|pls|can you|and) )*(?:deliver(?:ed)?|delivery|drop(?:ped)?(?: (?:it|them|this))?(?: off)?|send (?:it|them|this)|ship(?:ped)?(?: (?:it|them|this))?|bring (?:it|them|this)) (?:to|at) \d{1,5}[a-z]? [a-z][^,;\n?]*(?:, ?[a-z]+)?[\s.!]*$/i;
/** "Mosa's - 4 cs napkins", "P.O. 4471 - 12 bx forks": who's asking, or the number they file it under, is no part of the order. */
const SOME_SIZES = "\\d{1,3}(?:\\.\\d+)?(?:(?:\\s*,\\s*|\\s+)\\d{1,3}(?:\\.\\d+)?)*\\s*,?\\s*(?:and|or|&)\\s*\\d{1,3}(?:\\.\\d+)?";
const ONE_UNIT = "(?:oz|ounces?|z|inch(?:es)?|in|lbs?|pounds?|gal|gallons?|ct|count)";
const NO_SIZES = new RegExp(`(?<=\\b(?:no|not|without) (?:the )?)(?<sizes>${SOME_SIZES})[ -]?(?<unit>${ONE_UNIT})\\b`, "gi");
const SIZES_THING = new RegExp(`(?<=^|[,;\\n]\\s*|\\b(?:need|want|send|get|have|sell|please|pls|cs|cases?|of|for)\\s+)(?<sizes>${SOME_SIZES})[ -]?(?<unit>${ONE_UNIT}) (?<thing>[a-z][a-z' -]*?)(?=\\s*(?:$|[,;.!?\\n]))`, "gi");
const THING_SIZES = new RegExp(`(?<=^|[,;\\n]\\s*)(?<thing>[a-z][a-z' -]*?) (?<sizes>${SOME_SIZES})[ -]?(?<unit>${ONE_UNIT})(?=\\s*(?:$|[,;.!?\\n]))`, "gi");
/** "8 12 and 16 oz foam cups" is three sizes of one thing. */
function eachSize(typed: string): string {
  const sizes = (text = "") => text.match(/\d+(?:\.\d+)?/g) ?? [];
  const each = (all: string, ...rest: unknown[]) => {
    const { sizes: some, unit, thing = "" } = rest.at(-1) as Record<string, string | undefined>;
    return /\b(?:and|or|no|not|non|without|except)\b/i.test(thing) ? all : sizes(some).map((n) => `${n} ${unit} ${thing}`).join(", ");
  };
  return typed.replace(NO_SIZES, (...all: unknown[]) => { const { sizes: some, unit } = all.at(-1) as Record<string, string | undefined>; return sizes(some).map((n) => `${n} ${unit}`).join(" or "); }).replace(SIZES_THING, each).replace(THING_SIZES, each);
}
function withoutWho(said: string, pages: Book): string {
  const each = overAll(said, pages);
  const typed = eachSize(each ? (BODY_PART.test(each.no) ? each.items.map((item) => `${item} ${each.no}`).join(", ") : `${each.items.join(", ")}, ${each.no}`) : said.replace(/\bunwrapped straws?\b/gi, "straws no wrap"));
  // "-Joe", "(Joe @ Proa)" and "deliver to 123 Marine Corps Dr" are who it's from and where it goes.
  const signed = signature(typed);
  const left = (signed ? typed.slice(0, -signed.length) : typed).replace(TO_ADDRESS, "").replace(TO_STREET, "").replace(NOTE_AT_END, "").replace(/^\W*(?:(?:hi|hey|hello|please|pls)\b\W*)*circle k\b(?: (?:in |at )?(?:tamuning|tumon|dededo|yigo|mangilao|hag[aå]t[nñ]a|agana|barrigada|harmon|agat|santa rita|sinajana|yona|mongmong|maite|piti|chalan pago))?[\s:,–—-]*(?=[a-z\d])/i, "").replace(/\bany (?:flavou?rs?|kinds?|types?|ones?|sorts?) (?:but|except)\b/gi, "except").replace(/\b(?:(?:we|i) )?(?:don['’]?t|do not) have an? (?:supplier|vendor|source) for(?= )/gi, "need").replace(/^((?!.*\ball of it\b)[^,;.\n]*[a-z] )'?cept(?= [a-z])/i, "$1except").replace(/\b(?:(?:we|i) )?(?:(?:could|can|will|[a-z]*['’]ll) )?(?:live|go|do|manage|down to) (?:without|no) (?=[a-z])/gi, "no ");
  const ask = left.replace(/^\W*(?:(?:hi|hey|hello|hafa adai|good (?:morning|afternoon|evening)|please|pls|plz)\b[\s,.!]*)+/i, "").replace(/(?:[\s,.!]*\b(?:please|pls|plz|thanks?(?: you)?|thx|ty)\b)+[\s.!]*$/i, "");
  // "Why is there no napkins", "you don't have any napkins?": it's something they want.
  const missing = ask.match(/^\W*(?:why (?:is|are|do) (?:there|you|we)(?: guys)?(?: have)?|how come(?: (?:there(?:['’]?s| is| are)?|you(?: guys)? have))?) (?:no|not any) (?:more )?(?<one>[a-z][a-z ]*?)[\s.!?]*$/i)?.groups?.one ?? ask.match(/^\W*(?:so )?(?:you|u)(?: guys)? (?:have no|(?:don['’]?t|do not) have any) (?:more )?(?<one>[a-z][a-z ]*?)\s*\?[\s?!]*$/i)?.groups?.one;
  if (missing && (thingsNamed(missing, pages) ?? []).length === 1) return `do you have ${missing}`;
  // "No beef, just ground beef": the one kind of it they want.
  const { all: whole, one: kindOf } = ask.match(/^\W*no (?<all>[a-z][a-z ]*?)\s*[,.;]?\s*(?:just|only) (?:the )?(?<one>[a-z][a-z ]*?)[\s.!]*$/i)?.groups ?? {};
  if (whole && kindOf && kindOf.toLowerCase() !== whole.toLowerCase() && kindOf.toLowerCase().endsWith(` ${whole.toLowerCase()}`)) {
    const [one, every] = [kindOf, whole].map((name) => findOnce(pages.every, name));
    if (one && every && one.kind === "all" && !one.guess && one.lines.length > 0 && one.lines.length < every.lines.length && one.lines.every((l) => every.lines.includes(l))) return kindOf;
  }
  // "Other napkins than dinner napkins".
  const than = ask.match(/^\W*(?:(?:do you have|need|want|send) )?(?:any |some )?(?:an)?other (?<kind>[a-z][a-z ]*?) than (?<one>[a-z][a-z ]*?)[\s.!?]*$/i)?.groups;
  if (than?.kind && than.one && !mayHurt(than.one) && [than.kind, than.one].every((piece) => (thingsNamed(piece, pages) ?? []).length === 1)) return `${than.kind}, not ${than.one}`;
  // "Anything but apple juice" is about juice.
  const anyBut = ask.match(/^\W*(?:(?:i|we|need|want|send|show|me|us) )*anything but (?:the )?(?<one>[a-z]+ (?:[a-z]+ )*(?<kind>[a-z]+))[\s.!]*$/i)?.groups;
  if (anyBut?.one && anyBut.kind && !mayHurt(anyBut.one)) {
    const [one, kind] = [anyBut.one, anyBut.kind].map((name) => ((thingsNamed(name, pages) ?? []).length === 1 ? lookUp(pages.every, pages, name, false) : null));
    if (one?.exact && kind?.exact && kind.found.length > one.found.length && one.found.every((l) => kind.found.includes(l))) return `${anyBut.kind}, not ${anyBut.one}`;
  }
  // "Foam cups or paper cups in 12 oz": the size is said of both.
  const sized = ask.match(/^\W*(?<a>[^,.;!?\n\d]+?) (?<or>or|and|&) (?<b>[^,.;!?\n\d]+?),? in (?<size>\d+(?:\.\d+)? ?(?:oz|z|ounces?|lbs?|gal|gallons?))[\s.!?]*$/i)?.groups;
  if (sized?.a && sized.b && sized.size && [sized.a, sized.b].every((piece) => !saysNo(piece) && (thingsNamed(piece, pages) ?? []).length === 1)) return `${sized.a} ${sized.size} ${sized.or} ${sized.b} ${sized.size}`;
  const both = BOTH.map((said) => ask.match(said)?.groups).find((said) => said?.one && said.two);
  // "Chicken if no shrimp" may be about what's in it.
  if (both?.one && both.two && !(mayHurt(both.one) && /\bif no\b/i.test(left) && !/\b(?:left|in stock|available)\b/i.test(left)) && !saysNo(both.two) && !saysNo(both.one) && (thingsNamed(both.one, pages) ?? []).length === 1 && namesAny(both.two, pages)) return `${both.one}, ${both.two}`;
  const short = /[a-z]{3}/i.test(left) ? left : typed;
  // "No foam cups, plates, trays": the no is over every line of it.
  const over = short.match(new RegExp(`^((?:\\W*(?:please|pls))?\\W*no (?:${MATERIAL}))( [^,;:.!?\\n]+(?:,[^,;:.!?\\n]+?){2,}?)(?:[\\s,]*\\b(?:please|pls|thanks?|thank you)\\b)*[\\s.!]*$`, "i"));
  const plain = asNo(short, pages).replace(/,? \(((?:not|no) [a-z][^()\n]*)\)/gi, (all: string, no: string) => ((thingsNamed(no, pages) ?? []).length === 1 ? `, ${no}` : all)).replace(/\b(?:a )?couple(?: of)? (?=(?:cases?|cs|box(?:es)?|bags?|packs?)\b)/gi, "2 ").replace(/\bsend over\b/gi, "send").replace(/(?<=[a-z\d])\s*[,.;]\s*(?:(?:and|but|please|pls) )*(?:don['’]?t|do not) be late\b/i, "").replace(/(?<=[a-z]) only,? no (?=[a-z])/i, ", no ").replace(/(?<=\b)([a-z]{3,}) n (?=([a-z]{3,}))/gi, (all: string, a: string, b: string) => (!/^(?:mac|macaroni|half|salt|sweet|surf|cookies?|peanut|fish|pork|rice|beans?)$/i.test(a) && [a, b].every((name) => (thingsNamed(name, pages) ?? []).length === 1) ? `${a} and ` : all)).replace(/\b4 da (?=weekend|week|party|fiesta)/gi, "for the ").replace(/\b(no|not|non) ([a-z]+(?:ed|less)) (?:cuts?|pieces?)\b/gi, "$1 $2").replace(/^(\W*(?:\d+ ?(?:cs|cases?) )?)([a-z][a-z ]*?),? fresh,? never frozen\b/i, "$1fresh $2").replace(/(?<=[a-z]),? (?:is |are )?no longer (?:needed|wanted)\b/i, " not needed").replace(/\b(?:(?:we|i) )?(?:(?:really|just) )?(?:don['’]?t want to|do not want to|don['’]?t wanna|can['’]?t|cannot|can not) (?:run|be) out of (?=[a-z])/gi, "need ").replace(/^\W*(?:(?:we|i) )?(?:don['’]?t|do not) have any (?:more )?([a-z][a-z ]*?) left\b(?: for (?:the |this )?(?:weekend|week|party|event|fiesta|today|tomorrow))?/i, (all: string, thing: string) => ((thingsNamed(thing, pages) ?? []).length === 1 ? `need ${thing}` : all)).replace(/\b(?:it['’]?s )?not (?:a |an )?(?:very |that |super )?(?:huge|big|large) (?:order|one)\b[\s,.;:-]*(?:(?:but|just) )*/gi, "").replace(/\b(?:you guys|you all|y['’]?all)(?= (?:send|bring|drop|deliver|ship)\b)/gi, "you").replace(/\b(today|tomorrow|tmrw|tmr|mon|tues?|wed|thu|fri|sat|sun|monday|tuesday|wednesday|thursday|friday|saturday|sunday) (?:morning|afternoon|evening)\b/gi, "$1");
  // "Forks(no) napkins(yes)", "forks: no napkins: yes", "forks=no, napkins=yes".
  const marked = plain.replace(/^\W*(?:(?:hi|hey|hello|please|pls)\b[\s,.!]*)+/i, "").replace(/(?:[\s,.!]*\b(?:please|pls|plz|thanks?|thank you)\b)+[\s.!]*$/i, "");
  const marks = [...marked.matchAll(/([a-z][a-z' ]*?)(?:\s*\(\s*(yes|no)\s*\)|\s*[:=]\s*(yes|no)\b|\s+(yes|no)(?=\s+[a-z]|[\s.!]*$))[\s,.;]*/gi)];
  if (marks.length > 1 && marks.map((m) => m[0]).join("").trim() === marked.trim() && marks.every((m) => (thingsNamed(m[1] ?? "", pages) ?? []).length === 1)) {
    const said = marks.map((m) => ({ no: /no/i.test(m[2] ?? m[3] ?? m[4] ?? ""), name: (m[1] ?? "").trim() })).sort((a, b) => Number(a.no) - Number(b.no));
    return said.map(({ no, name }) => (no ? `no ${name}` : name)).join(", ");
  }
  const asked = over?.[1] && over[2]?.split(",").every((piece) => isOneThing(piece, pages) && !saysNo(piece) && !/\d|\b(?:just|only|need|want|send|please|pls)\b/i.test(piece)) ? `${over[1]}:${over[2]}` : plain;
  const po = asked.match(/^\W*(?:(?:hi|hey|hello|please|pls)\b\W*)*(?:p\.? ?o\.?|purchase order|order|ref|invoice)(?: ?(?:#|no\.?|number|num))? ?:? ?#?[a-z]{0,3}-?\d[\w-]*\s*(?:[-–—:,]\s*|\s)(?=\d{1,3} ?[a-z]|(?:need|want|send|please|we need)\b|[a-z][a-z ]{2,40} (?:x ?)?\d{1,3}\b)/i)?.[0];
  if (po) return asked.slice(po.length);
  const [head = "", name = ""] = asked.match(/^\s*((?:\p{Lu}[\p{L}'’&.]*|[\p{L}]+['’]s)(?: [\p{L}'’&.]+){0,5})(?:\s+[-–—]\s+|\s*:\s+)(?=\d|(?:(?:we|i|please|pls) )?(?:need|want|order|send)\b)/iu) ?? [];
  return head && !NOT_AN_ORDER.test(asked) && !/^(?:have|got|skip|remove|cancel|delete)$/i.test(name.trim()) && !/^\p{Ll}(?!.*['’]s\b)/u.test(name) && !saysNo(name) && (thingsNamed(name, pages, true) ?? []).length === 0 ? asked.slice(head.length) : asked;
}
/** Three more ways to say "rice, no napkins", put that way so the rest of the search reads them as it does any other. */
const PER = "oz|ounces?|lbs?|pounds?|g|kg|ml|gal|gallons?|in|inch|inches|ct|count|packs?|pk|pcs?|pieces?";
const NO_ROOM = /^\W*(?:(?:hi|hey|hello|sorry)\W+)?(?:(?:we|i)(?:['’]?(?:re|m)| are| am| have)? )?(?:(?:all|completely|totally) )?(?:out of|no(?: more)?) (?:[a-z]+ )?(?:space|room)(?: left)? for (?:the |any |more )*(?<no>[^,.;!?\n\d]+?)\s*(?:[,.;]\s*(?:so )?|\bso )(?:(?:we|i|just|only|need|want|send|get) )+(?<yes>[^,.;!?\n]+?)[\s.!]*$/i;
const CROSSED = /^(?<yes>[^,.;!?()\n]+?),? \(x (?<no>[a-z][^,.;!?()\n\d]+?)\)[\s.!]*$/i;
/** "Napkins no, forks". */
const NO_AFTER = /^\W*(?<no>[a-z][a-z ]*?) no\s*,\s*(?<yes>[a-z][a-z ]*?)[\s.!]*$/i;
const PLEASE_NOT = /^(?<yes>[^,.;!?()\n]+?),? but (?:please|pls) (?:do not|don['’]?t) (?:include|add|send) (?:any |the )?(?<no>[^,.;!?()\n\d]+?)[\s.!]*$/i;
/** "10 forks no napkins 5 rice": the next amount starts the next item. */
const NO_BETWEEN = new RegExp(`^\\W*(?<first>\\d{1,3} [a-z][a-z ]*?),? no (?<not>[a-z][a-z ]*?) (?<then>\\d{1,3} (?!(?:${PER}|cs|cases?)\\W*$)[a-z][a-z ]*?)[\\s.!]*$`, "i");
/** "Rice no cups, also napkins", and "cups no, rice, napkins". "Rice no cups and napkins" may be a no to both, so it isn't one. */
const NO_THEN = /^\W*(?<one>(?:\d{1,3} )?[a-z][a-z ]*?) no (?<none>[a-z][a-z ]*?)(?<more>(?:\s*[,;]\s*|\s+(?=(?:also|plus) ))[^.!?\n]+?)[\s.!]*$/i;
const NONE_THEN = /^\W*(?<none>[a-z][a-z ]*?) no\s*(?<more>[,;][^.!?\n]+?)[\s.!]*$/i;
const MORE_ITEMS = /\s*[,;]\s*(?:(?:and|also|plus) )*|(?:^|\s+)(?:and |also |plus )+/i;
function asNo(typed: string, pages: Book): string {
  const { first, not, then } = typed.match(NO_BETWEEN)?.groups ?? {};
  if (first && not && then && [first, not, then].every((name) => !saysNo(name) && (thingsNamed(name, pages) ?? []).length === 1)) return `${first}, ${then}, no ${not}`;
  // "Jasmine rice no paper cups, also napkins": whether or not the list has the cups, the no ends where the next item starts.
  const { one, none, more } = (typed.match(NO_THEN) ?? typed.match(NONE_THEN))?.groups ?? {};
  const items = [one ?? "", ...(more ?? "").split(MORE_ITEMS)].map((item) => item.trim()).filter(Boolean);
  if (none && items.length > 1 && !mayHurt(none) && !INGREDIENT.test(single(none.toLowerCase())) && [none, ...items].every((name) => !saysNo(name) && (thingsNamed(name, pages) ?? []).length === 1)) return `${items.join(", ")}, no ${none}`;
  const { yes, no } = [NO_ROOM, CROSSED, PLEASE_NOT, NO_AFTER].map((said) => typed.match(said)?.groups).find((said) => said) ?? {};
  return yes && no && !saysNo(yes) && !saysNo(no) && [yes, no].every((name) => (thingsNamed(name, pages) ?? []).length === 1) ? `${yes}, no ${no}` : typed;
}
const MATERIAL = "foam|styrofoam|plastic|paper|wooden|wood|bamboo|metal|aluminum|foil|glass";
const SWAPS = /^\W*(?:(?:hi|hey|hello|please|pls|can you|actually|ok) )*(?:cancel|nix|hold(?! (?:off|fire|back|on|up)\b)|drop(?! off)|scratch|skip|lose|remove|86|forget|ditch|kill|cut) (?:the |any |my |our )?(?<no>[a-z][^,.;!?\n\d]*?)(?:\s*[,.;!\n]\s*|\s+)(?:(?:and|but|then|just) )*(?:keep|double|leave|send|add|bring|make|up|need|want) (?:up )?(?:the |on |my |our |more |some )?(?<yes>[a-z][^,.;!?\n]*?)[\s.!]*$/i;
const SIZED = "\\d+(?:\\.\\d+)?[ -]?(?:oz|ounces?|lbs?|gal|gallons?|in|inch|ct|ml|kg)";
const OTHER_SIZE = new RegExp(`^\\W*(?:no|not|skip|don['’]?t (?:want|need|send)) (?:the |any )?(?<was>${SIZED}) (?<thing>[a-z][^,.;!?\\n\\d]*?)\\s*[,.;]?\\s*(?:just|only|need|send|want|but|give me) (?:(?:the|some|just|only) )*(?<now>${SIZED})(?: (?:ones?|(?<again>[a-z][^,.;!?\\n\\d]*?)))?[\\s.!]*$`, "i");
const AMOUNT = "(?:(?:we (?:got|had|ordered) |it was |got |had |ordered )?(?:the )?(?:\\d{1,3} ?(?:x|cs|cases?|bx|box(?:es)?|ctns?|cartons?|bags?|packs?)? )?(?:of )?)";
const BEFORE = "(?:last (?:time|week|month|order)|yesterday|before)";
const NOW = "(?:this (?:time|week|month|order)|today|now)";
const NEW_ONE = "(?:(?:we|i|just|only|need|want|send|get|do|its|it['’]s|please) )*";
/** What they had before and what they want now. */
const HELLO = "^\\W*(?:(?:hi|hey|hello|please|pls|can you|could you|can we|could we|we want to|i want to|ok|actually|just)\\b[\\s,.!]*)*";
const NO_ONE = "(?:the |our |my |all (?:the )?)?(?<no>[^,.;!?\\n\\d]+?)";
const YES_ONE = "(?:the |some )?(?<yes>[^,.;!?\\n]+?)";
const THEN_END = "(?:\\s*(?:,|,? ?\\b(?:and|plus|also)\\b)\\s*(?:(?:and|plus|also) )*(?<more>[^.;!?\\n]+?))?(?: instead| please| pls| this time| this week)*[\\s.!]*$";
const OLD_AND_NEW = [
  // "Swap napkins in for the forks", "sub in napkins for forks".
  new RegExp(`${HELLO}(?:swap|sub|switch|substitute|trade) ${YES_ONE} in (?:for|instead of) ${NO_ONE}${THEN_END}`, "i"),
  new RegExp(`${HELLO}(?:swap|sub|switch|trade) in ${YES_ONE} (?:for|instead of) ${NO_ONE}${THEN_END}`, "i"),
  // "Substitute forks with napkins".
  new RegExp(`${HELLO}(?:substitute|sub|switch|swap|replace|trade)(?: out)? ${AMOUNT}${NO_ONE} with ${YES_ONE}${THEN_END}`, "i"),
  // "Substitute napkins for forks" puts the napkins in, and "swap forks for napkins" takes the forks out.
  new RegExp(`${HELLO}(?:substitute|sub) (?!in |out )${YES_ONE} for ${NO_ONE}${THEN_END}`, "i"),
  new RegExp(`${HELLO}(?:swap|switch|trade|replace)(?: out)? (?!in )${AMOUNT}${NO_ONE} for ${YES_ONE}${THEN_END}`, "i"),
  new RegExp(`^\\W*not ${NO_ONE},? but ${YES_ONE}${THEN_END}`, "i"),
  // "2 cs forks, scratch the forks, get napkins instead".
  new RegExp(`${HELLO}${AMOUNT}(?<was>[^,.;!?\\n\\d]+?)\\s*[,.;]\\s*(?:actually )?(?:scratch|cancel|nix|drop|skip|forget|no) (?:the |that )?(?<no>\\k<was>)\\s*[,.;]\\s*(?:get|send|make it|need|want|give me|do) ${YES_ONE}(?: instead)?[\\s.!]*$`, "i"),
  // "Already have shrimp. looking for tilapia", "returning 2 cs rice, need noodles".
  new RegExp(`${HELLO}(?:(?:we|i)(?:['’]re| are|['’]m| am)? )?(?:already (?:have|got)|returning|sending back) ${AMOUNT}${NO_ONE}\\s*[,.;]\\s*(?:(?:just|only|now|so|but|we|i|can we) )*(?:need|want|send|looking for|get) ${YES_ONE}[\\s.!]*$`, "i"),
  // "We got shrimp last week so this week only tilapia".
  new RegExp(`${HELLO}(?:we|i) (?:got|had|bought|ordered) ${AMOUNT}${NO_ONE} last (?:time|week|month|order)\\s*(?:[,.;]\\s*|\\bso )(?:so )?(?:this (?:time|week|month|order) )?(?:only|just) ${YES_ONE}[\\s.!]*$`, "i"),
  // "Curry powder not needed. 5 cs seaweed".
  new RegExp(`${HELLO}${NO_ONE},? (?:(?:is|are) )?(?:not|no longer) (?:needed|wanted)\\s*[,.;]\\s*(?:(?:just|only|need|send|but) )*${YES_ONE}[\\s.!]*$`, "i"),
  // "Rice, no milk this week".
  new RegExp(`${HELLO}${YES_ONE}\\s*,\\s*(?:no|skip(?: the)?|without) ${NO_ONE} (?:today|tonight|this (?:time|week|month|order))[\\s.!]*$`, "i"),
  // "Got trash bags, wanted tilapia", "you sent forks, we ordered napkins".
  /^\W*(?:(?:i|we|you|u|yall|they) )?(?:got|received|sent(?: (?:us|me))?|gave us|brought) (?:the |us |me )?(?<no>[^,.;!?\n\d]+?)\s*(?:[,.;]\s*(?:but )?|\bbut )(?:(?:i|we) )?(?:wanted|ordered|asked for|needed) (?<yes>[^,.;!?\n]+?)[\s.!]*$/i,
  // "No problem if you're out of forks, 2 cs napkins is fine".
  /^\W*(?:no (?:problem|worries|prob)|it['’]?s (?:ok|okay|fine)|ok(?:ay)?|fine) if (?:(?:you|u|ya|yall)(?:['’]?(?:re|r)| are)? )?(?:all )?out of (?:the )?(?<no>[^,.;!?\n\d]+?)\s*[,.;]\s*(?:(?:just|then|so|we|i|need|want|send|take|will|['’]ll) )*(?<yes>[^,.;!?\n]+?)(?: (?:is|are) (?:fine|ok|okay|good))?(?: please| pls)?[\s.!]*$/i,
  new RegExp(`^\\W*${BEFORE},? ${AMOUNT}(?<no>[^,.;!?\\n\\d]+?)\\s*[,.;]\\s*(?:but |and )?${NOW},? ${NEW_ONE}(?<yes>[^,.;!?\\n]+?)[\\s.!]*$`, "i"),
  new RegExp(`^\\W*${AMOUNT}(?<no>[^,.;!?\\n\\d]+?) ${BEFORE}\\s*[,.;]\\s*(?:but |and )?${NEW_ONE}(?<yes>[^,.;!?\\n]+?) ${NOW}(?: please| pls)?[\\s.!]*$`, "i"),
  /^\W*(?:(?:the|our|my) )?(?:customers?|guests?|people|folks|kids|staff|crew|boss|chef|cooks?|clients?|diners|students|everyone|everybody) (?:really |just )?(?:don['’]?t|do not|doesn['’]?t|does not|didn['’]?t|did not|never) (?:really |even )?(?:like|buy|want|order|care for|go for) (?:the |our |your )?(?<no>[^,.;!?\n\d]+?)(?: anymore| any more| at all)?\s*[,.;]\s*(?:(?:so|just|only|we|i|need|want|send|get|but|please|can you) )*(?<yes>[^,.;!?\n]+?)[\s.!]*$/i,
];
/** "Besides forks we also need napkins", "napkins if no forks": both of them, so nothing's left out. */
const BOTH = [
  /^\W*(?:besides|apart from|aside from|other than|on top of|in addition to|along with|as well as) (?:the |my |our )?(?<one>[^,.;!?\n]+?),? (?:we|i)(?:['’]?ll|['’]?d)? (?:(?:also|still|will|would) )*(?:need|want|like|take|have)(?: some| the)? (?<two>[^.;!?\n]+?)(?:,? (?:too|also|as well))?[\s.!]*$/i,
  /^\W*(?<one>[^,.;!?\n]+?) if (?:you|u|ya|yall) (?:have|got|carry|sell)(?: (?:it|them|any|some|that))?\s*[,.;]?\s*(?:and |but )?(?:if not|otherwise|or else|if you don['’]?t|else)[\s,]+(?:then |just |send |get )*(?<two>[^,.;!?\n]+?)[\s.!]*$/i,
  /^\W*(?<two>[^,.;!?\n]+?),? if (?:there(?:['’]?s| is| are) |you have |you got |youre |you['’]re )?(?:no|out of|not any) (?:more )?(?<one>[^,.;!?\n]+?)(?:(?: are| is)? (?:left|in stock|available))?[\s.!]*$/i,
  /^\W*if (?:there(?:['’]?s| is| are) |you have |you got |you['’]?re )?(?:no|out of|not any) (?:more )?(?<one>[^,.;!?\n]+?)(?: left| in stock| available)?,? (?:then |just |send |get |we(?:['’]ll)? |take |need |want )+(?<two>[^,.;!?\n]+?)[\s.!]*$/i,
];
/** "Milk, no quart cartons": no pack that's made of quarts, whatever the number. */
const NO_QUARTS = /[\s,;.]*\b(?:no|not|without|w\/o|skip)(?: (?:any|the|in|1))* (?:quarts?|qts?)(?: (?:jugs?|cartons?|bottles?|sizes?|packs?|containers?|ones?|cans?|jars?|tubs?|boxes))?(?=\s*(?:$|[,;.\n!?)]|\b(?:please|pls)\b))/i;
/** Puts a no like that where it always reads. Null when it says nothing of the kind, "nothing" when nothing's asked for. */
function noAtTheEnd(asked: string, pages: Book): TheirNo | { want: string; out?: string } | "nothing" | null {
  const empty = asked.match(NONE_LEFT)?.groups?.thing;
  if (empty && (thingsNamed(empty, pages) ?? []).length === 1) return { want: empty };
  // "You sent trash bags instead of forks" is about an order that went wrong. A person reads it.
  if (/^\W*(?:you|u|they|y['’]?all)(?: guys)? (?:sent|gave|shipped|delivered|brought) [^,.;!?\n]+ instead of [^,.;!?\n]+$/i.test(asked)) return "nothing";
  const back = takenBack(asked, pages);
  if (back) return back;
  const single = (piece: string) => (thingsNamed(piece, pages) ?? []).length === 1;
  // "Overstock: 2 cs forks. Need napkins": what's under that heading is what they have too much of.
  const over = asked.match(NOT_AN_ORDER)?.groups;
  const [, wanted = "", under = ""] = asked.match(/^\W*([^,.;!?\n]+?)\s*[,.;]\s*(.+)$/s) ?? [];
  const tooMany = NOT_AN_ORDER.exec(under)?.groups;
  if (tooMany?.no && !tooMany.yes && single(wanted) && single(tooMany.no) && !saysNo(wanted)) return inWords([wanted], thingsNamed(tooMany.no, pages) ?? [], []);
  // "No more forks, napkins instead", "forks are too expensive, napkins instead".
  const instead = (asked.match(/^\W*(?:no|not) (?:more )?(?<no>[^,.;!?\n\d]+?)\s*[,.;]\s*(?:(?:just|we|i|need|want|send|get|do) )*(?<yes>[^,.;!?\n]+?) instead[\s.!]*$/i)
    ?? asked.match(/^\W*(?:the )?(?<no>[^,.;!?\n\d]+?) (?:is|are|was|were|got|cost) (?:way |far |just |a bit |getting )?too (?:expensive|pricey|much|high|costly|dear)\s*[,.;]\s*(?:(?:just|so|we|i|need|want|send|get|do) )*(?<yes>[^,.;!?\n]+?)(?: instead)?[\s.!]*$/i))?.groups;
  if (instead?.no && instead.yes && !(mayHurt(instead.no) && /^\W*no/i.test(asked)) && single(instead.no) && single(instead.yes) && !saysNo(instead.yes)) return { ...inWords([instead.yes], thingsNamed(instead.no, pages) ?? [], []), ...(mayHurt(instead.no) ? { back: true as const } : {}) };
  // "Napkins and forks, no labels": it's how to pack it, and there are none on the list.
  const packing = asked.match(/^\W*(?<list>[^;!?\n]+?)\s*[,.;]\s*(?:and |but |with )?no (?<none>(?:price )?(?:labels?|stickers?|tags?|markings?|logos?|receipts?|paperwork|pallets?|shrink ?wrap))(?: (?:please|pls|thanks?))*[\s.!]*$/i)?.groups;
  if (packing?.list && packing.none && !saysNo(packing.list) && (thingsNamed(packing.none, pages) ?? []).length === 0 && namesAny(packing.list, pages)) return { want: packing.list, out: packing.none };
  // "2 cs forks, 3 cs napkins, no eggplant": theirs is the order, and there's no eggplant on the list.
  const theirs = asked.match(/^\W*(?<list>[^.;!?\n]+?),?\s+(?:and |but )?(?:no|skip(?: the)?|without|hold the) (?<none>[a-z]+(?: [a-z]+)?)[\s.!]*$/i)?.groups;
  if (theirs?.list && theirs.none && !saysNo(theirs.list) && !mayHurt(theirs.none) && NOT_OURS.test(theirs.none) && (thingsNamed(theirs.none, pages) ?? []).length === 0 && namesAny(theirs.list, pages)) return { want: theirs.list, out: theirs.none };
  // "No kombuchas just napkins and forks": there's none on the list to leave out.
  const { none, list: rest0 } = asked.match(/^\W*no (?<none>[a-z]+(?: [a-z]+)?),? (?:just|only) (?<list>[^.;!?\n]+?)[\s.!]*$/i)?.groups ?? {};
  if (none && rest0 && !saysNo(rest0) && !mayHurt(none) && NOT_OURS.test(none.replace(/s$/i, "")) && namesAny(rest0, pages)) return { want: rest0, out: none };
  if (over?.no) return over.yes && single(over.no) && single(over.yes) && !saysNo(over.yes) ? inWords([over.yes], thingsNamed(over.no, pages) ?? [], []) : "nothing";
  // "Rice, sorry trash bags".
  const sorry = asked.match(/^\W*(?<yes>[^,.;!?\n]+?)\s*[,.;]\s*(?:sorry,? (?:the |no )?|can the )(?<no>[^,.;!?\n]+?)[\s.!]*$/i)?.groups
    // "We have trash bags, need more noodles", "trash bags would bankrupt us, just noodles".
    ?? asked.match(/^\W*(?:(?:hi|hey|hello)\W+)?(?:(?:we|i)(?:['’]ve)? )?(?:already |still )?(?:have|got) (?<no>[^,.;!?\n\d]+?)(?: (?:here|in stock|already))*\s*[,.;]\s*(?:(?:just|we|i|so|but|can you|could you|please) )*(?:need|send|get|want|order)(?: more)? (?<yes>[^,.;!?\n]+?)[\s.!]*$/i)?.groups
    ?? asked.match(/^[^,.;!?\n]*\b(?:don['’]?t|do not) bother (?:with|about) (?:the |any )?(?<no>[^,.;!?\n\d]+?)\s*[,.;]\s*(?:(?:just|we|i|so|but|need|send) )*(?<yes>[^,.;!?\n]+?)[\s.!]*$/i)?.groups
    ?? asked.match(/^\W*(?<no>[^,.;!?\n\d]+?) would (?:bankrupt|ruin|kill|sink) us\s*[,.;]\s*(?:(?:just|we|i|so|but|need|send) )*(?<yes>[^,.;!?\n]+?)[\s.!]*$/i)?.groups;
  if (sorry?.no && sorry.yes && single(sorry.yes) && single(sorry.no) && !saysNo(sorry.yes) && !saysNo(sorry.no) && !mayHurt(sorry.no)) return inWords([sorry.yes], thingsNamed(sorry.no, pages) ?? [], []);
  // "I'm good on chicken thighs, just the noodles", "noodles, chicken thighs not till friday": it's about when, never what they can't eat.
  const off = (asked.match(/^\W*(?:(?:hi|hey|hello)\W+)?(?:(?:i|we)(?:['’]?(?:m|re)| am| are) )?(?:all |still )?(?:good|set|fine|ok|okay|stocked) (?:on|for) (?<no>[^,.;!?\n\d]+?)\s*[,.;]\s*(?:(?:just|only|we|i|so|but|need|send) )+(?:the )?(?<yes>[^,.;!?\n]+?)[\s.!]*$/i)
    // "Shrimp not today, 2 cs squid", "forks is a no this week, napkins 2 cs".
    ?? asked.match(/^\W*(?<no>[^,.;!?\n\d]+?) (?:(?:is|are) )?(?:a )?(?:no|not|off|out) (?:for )?(?:today|tonight|this (?:time|week|month|order))\s*[,.;]\s*(?:(?:just|only|but|need|send) )*(?<yes>[^,.;!?\n]+?)[\s.!]*$/i)
    ?? asked.match(/^\W*(?<yes>[^,.;!?\n]+?)\s*[,.;]\s*(?<no>[^,.;!?\n\d]+?) not (?:till?|until|before) [a-z][^,.;!?\n]*[\s.!]*$/i)
    ?? asked.match(/^\W*(?<no>[^,.;!?\n\d]+?) (?:next (?:month|week|time|order)|later|tomorrow|another (?:day|time))\s*[,.;]\s*(?:(?:just|only|need|send) )*(?<yes>[^,.;!?\n]+?) (?:now|today|for now|right now)[\s.!]*$/i))?.groups;
  if (off?.no && off.yes && single(off.yes) && single(off.no) && !saysNo(off.yes) && !saysNo(off.no)) return { ...inWords([off.yes], thingsNamed(off.no, pages) ?? [], []), ...(mayHurt(off.no) || mayHurt(off.yes) ? { back: true as const } : {}) };
  // "Last time forks, this time napkins", "the customers don't like forks, send napkins": the order is the second.
  const was2 = OLD_AND_NEW.map((said) => asked.match(said)?.groups).find((said) => said?.no && said.yes && !(said.more && saysNo(said.more)));
  if (was2?.no && was2.yes && single(was2.no) && single(was2.yes) && !saysNo(was2.yes) && !saysNo(was2.no)) return { ...inWords([was2.yes, ...(was2.more && !saysNo(was2.more) ? [was2.more] : [])], thingsNamed(was2.no, pages) ?? [], []), ...(mayHurt(was2.no) || mayHurt(was2.yes) ? { back: true as const } : {}) };
  // "Wontons - 2, siu mai - 0, spring rolls - 3": none of the one with a nought.
  const counted = asked.split(/\s*[,;\n]\s*/).map((piece) => piece.match(/^\W*(?<thing>[a-z][a-z' ]*?)\s*[-–—:]\s*(?<n>\d{1,3})[\s.!]*$/i)?.groups);
  if (counted.length > 1 && counted.every((piece) => piece?.thing && !saysNo(piece.thing)) && counted.some((piece) => Number(piece?.n) === 0) && counted.some((piece) => Number(piece?.n) > 0)) {
    const rows = counted.map((piece) => ({ none: Number(piece?.n) === 0, said: Number(piece?.n) === 0 ? (piece?.thing ?? "") : `${piece?.n} ${piece?.thing}`, lines: findOnce(pages.every, piece?.thing ?? "").lines }));
    const [none, some] = [true, false].map((no) => rows.filter((row) => row.none === no)) as [typeof rows, typeof rows];
    if (rows.every((row) => row.lines.length > 0) && !none.some((row) => row.lines.some((l) => some.some((other) => other.lines.includes(l))))) return { want: some.map((row) => row.said).join(", "), out: none.map((row) => row.said).join(", ") };
  }
  // "Cancel the forks keep the napkins", "hold the forks, double the napkins".
  const swap = asked.match(SWAPS)?.groups;
  if (swap?.no && swap.yes && !/\b(?:until|till?|for|from|about|following)\b/i.test(swap.no) && single(swap.no) && single(swap.yes) && !saysNo(swap.yes)) return { ...inWords([swap.yes], [swap.no], []), ...(mayHurt(swap.no) ? { back: true as const } : {}) };
  // "No 12 oz foam cups, just 8 oz".
  const { was, thing = "", now, again = "" } = asked.match(OTHER_SIZE)?.groups ?? {};
  if (was && now && was !== now && single(thing) && (!again || single(again))) return { want: `${now} ${thing}`, out: `${was} ${thing}` };
  // "No thanks on the forks, napkins please".
  const { no: nothanks = "", yes = "" } = asked.match(/^\W*(?:no,? thanks?(?: you)?|pass|hard pass|(?:i['’]?ll|we['’]?ll) pass) (?:on|to|for) (?:the |any )?(?<no>[^,.;!?\n]+?)\s*[,.;!\n]+\s*(?:but )?(?<yes>[^,.;!?\n]+?(?: please| pls| plz)|(?:just|only|need|send|get|want|\d).+)$/i)?.groups ?? {};
  if (nothanks && yes && (thingsNamed(nothanks, pages) ?? []).length === 1 && (thingsNamed(yes, pages) ?? []).length > 0 && !saysNo(yes)) return inWords([yes], [nothanks], []);
  // "Napkins or forks but not lids".
  const or = asked.match(/^\W*([^,.;!?\n]+?) or ([^,.;!?\n]+?),? but (?:not|no) ([^,.;!?\n]+?)[\s.!]*$/i);
  if (or && [or[1], or[2], or[3]].every((piece) => piece && single(piece) && !saysNo(piece))) return inWords([or[1] ?? "", or[2] ?? ""], [or[3] ?? ""], []);
  // "Forks? Really? Just napkins".
  const why = asked.match(/^\W*([^,.;!?\n]+?)(?: again)?\?+ ?(?:really|seriously)\?*[\s,.!]+(.*[a-z]{3}.*)$/i);
  if (why?.[1] && why[2] && single(why[1]) && (thingsNamed(why[2], pages) ?? []).length > 0 && !saysNo(why[2])) return inWords([why[2]], [why[1]], []);
  // "Kimchi (skip), oxtail, salmon".
  const skipped = [...asked.matchAll(/([^,;.()\n]+?) ?[([] ?(?:skip(?: (?:it|this|that))?|no|none|cancel(?:l?ed)?|pass|not (?:today|needed|wanted|now|this (?:time|week|order))|out|hold|x|0|don['’]?t send|leave (?:it )?off) ?[)\]]/gi)];
  if (skipped.length > 0 && skipped.every((m) => single(m[1] ?? ""))) {
    const left = skipped.reduce((text, m) => text.replace(m[0], ""), asked).replace(/^[\s,;.]+|[\s,;]+$/g, "").replace(/([,;])(?:\s*[,;])+/g, "$1");
    return /[a-z]{3}/i.test(left) ? inWords([left], skipped.map((m) => (m[1] ?? "").trim().replace(/^(?:and|or) /i, "")), []) : "nothing";
  }
  const { list, out, here, rest = "" } = asked.match(LIST_END)?.groups ?? {};
  // "Tilapia only, salmon is off the menu": only the last of them.
  if (!list || saysNo(list) || /\b(?:only|just|need|want|send|get|please|pls|yes|ok|okay|now)\b/i.test(list) || (list.includes(",") && !/\band\b|&|\bor\b|\bn\b/i.test(list))) return null;
  const things = list.split(/,|\band\b|&|\bor\b|\+/i).map((piece) => piece.trim()).filter(Boolean);
  if (things.length === 0 || !things.every(single)) return null;
  const amount = /^(?:please |pls )?(?:send|need|bring|get|want|we need|i need)(?: (?:me|us))? (?:about )?\d{1,3}(?: ?[a-z]+)?(?: (?:of )?(?:each|more|of (?:them|it|those)))?(?: (?:please|pls))?[\s.!]*$/i.test(rest) && !(thingsNamed(rest, pages) ?? []).length;
  const gone = /^(?:out|sold out|all gone|gone)$/i.test(out ?? "");
  if (gone && amount) return { want: things.join(", ") };
  // "Rice is out, need oxtail" may be about their shelf or their order. Left to the rest of the search.
  if (gone && (here || (things.length === 1 && rest))) return null;
  if (!/[a-z]{3}/i.test(rest) || /^(?:what|which|anything|got anything)\b.*\b(?:else|other)\b/i.test(rest)) return "nothing";
  if ((thingsNamed(rest, pages, true) ?? []).length === 0 || saysNo(rest)) return null;
  return inWords([rest], things, []);
}
/** What can be in something as well as beside it: "sauce, no sugar". Nothing's claimed about those. */
const INGREDIENT = /^(?:salt|sugar|pepper|oil|vinegar|starch|flour|garlic|onion|syrup|honey|spice|seasoning|water|ice|cream|butter|mix|flavor|sweetener|vegetable|tomato|chili|ginger|lemon|lime|foam|plastic|paper|handle|bone|tail|head|skin|shell)$/;
/** The list prints these both ways. */
const asCut = (w: string) => (w === "regular" ? "reg(?:ular)?" : w === "chocolate" ? "choc(?:o(?:late)?)?" : w);
/**
 * A no beats a yes. The last thing done to any answer, over all of what they typed: whatever a no names isn't on the page,
 * even where they ask for it as well, and a thing they named that isn't there is said to be left out.
 */
function noBeatsYes(first: Found, asked: string, not: string[], pages: Book): Found {
  const found = first.leftOut.length > 0 ? { ...first, leftOut: first.leftOut.filter((said) => !/^\W*(?:no|non|not)\W*$/i.test(said)).map((said) => said.replace(/^(?:for|on|about) (?=[a-z])/i, "")) } : first;
  const rows = (a: Found) => [...a.lines, ...a.close, ...a.parts.flatMap((p) => p.lines)];
  if (rows(found).length === 0) return found;
  // "We're over jasmine rice, send rice": what's behind the button has none of it either.
  if (found.guess) {
    const pieces = splitOrder(asked);
    const held = pieces.length < 2 || pieces.length > 8 ? [] : pieces.filter((piece) => { const alone = findOnce(pages.every, piece); return alone.guess || cameToNothing(alone); }).flatMap((piece) => { const named = thingsNamed(piece, pages); return named?.length === 1 ? named : []; });
    const out = new Set(held.flatMap((name) => { const its = lookUp(pages.every, pages, name, false); return its?.exact ? its.found : []; }));
    return out.size > 0 ? lessLines(found, (l) => out.has(l)) : found;
  }
  const lower = asked.toLowerCase().replace(/[’‘`]/g, "'").replace(/(?<=\b(?:except|excluding|without|not?|need|want|send|skip)):/g, " ");
  const phrases = saysNo(asked, printedNo ?? []) && !HANGS.test(asked)
    ? saidNoes(lower, pages).filter((n) => !/^\s*(?:left\b|in stock\b|(?:on|in|at) (?:the|our|my) )/.test(lower.slice(n.to))).flatMap((n) => {
      // "No lids or straws".
      const but = /\b(?:except|exclud\w*|other than|besides|apart from|aside from)\b/.test(lower.slice(n.from, n.at));
      const also = lower.slice(n.to).match(but ? /^(?:\s*(?:,|,? ?\b(?:or|and|nor)\b) *[a-z][^,.;!?\n]*?)+(?=[,.;!?\n]|$| (?:please|pls|plz|thanks?)\b| but\b)/ : /^(?:(?:\s*,\s*(?!(?:or|nor)\b)[a-z][^,.;!?\n]*?)*\s*,?\s*(?:or|nor) (?:any |the )?[a-z][^,.;!?\n]*?)+(?=[,.;!?\n]|$| (?:please|pls|plz|thanks?)\b| but\b)/)?.[0].split(but ? /\b(?:or|and|nor)\b|,/ : /\b(?:or|nor)\b|,/) ?? [];
      return [lower.slice(n.at, n.to), ...also].map((said) => said.replace(/[\s,]+/g, " ").trim()).filter(Boolean);
    }).filter((said) => !/^(?:just|only|even)\b/.test(said) && !/\b(?:left|\d+)\b/.test(said) && saysNo(`no ${said}`))
    : [];
  // "No Bavarian, no regular": a word that's only printed on some of it counts as much as a thing's own name.
  // "No tail" is a cut, and each line's cut has been read already.
  const read = phrases.filter((said) => !brandAt(said, pages) && !/\b(?:heads?|shells?|tails?|skins?|rinds?|bones?|boneless|skinless|headless|peeled|deveined)\b/.test(said)).map((said) => said.replace(WHEN, " ").replace(/\s+/g, " ").trim().replace(/^(?:(?:for|on|about|with|of|to|send|get|a quote|the|any) )+/, "")).filter((said) => { const words = thingsIn(said); return words.length > 0 && words.length < 6 && !(words.every((w) => CARTON.has(w)) && !thingsNamed(said, pages)?.length); });
  const brands = phrases.flatMap((said) => brandAt(said, pages) ?? []);
  // "Rice only, jasmine rice another time".
  const later = putOff(asked).flatMap((said) => { const named = thingsNamed(said, pages); return named?.length === 1 ? named : []; });
  const names = [...new Set([...not.filter((said) => !/^(?:heads?|shells?|tails?|skins?|rinds?|bones?)$/i.test(said)), ...read, ...later])];
  // It's on the list, and it isn't for now, so nobody's told there's none.
  const isLater = (p: OrderPart) => p.kind === "none" && putOff(asked).some((said) => p.typed.toLowerCase().includes(said));
  if (later.length > 0 && found.parts.some(isLater)) return noBeatsYes({ ...found, parts: found.parts.map((p) => (isLater(p) ? { ...p, kind: "unsure" as const, missed: undefined } : p)) }, asked, not, pages);
  if (names.length + brands.length === 0) return found;
  /** A line that prints all of it, and not as something it's without. */
  const prints = (l: Line, name: string) => { const words = thingsIn(name); const says = `${l.description} ${spellOut(l.description)}`.replace(/\b(?:NO|NON|W\/O|W\/OUT|WITHOUT|LESS)[ -][A-Z]+|\b[A-Z]+[ -](?:FREE|LESS)\b/g, " "); return words.length > 0 && (words.every((w) => new RegExp(`\\b${asCut(w)}(?:e?s)?\\b`, "i").test(says)) || alsoCalled(l.description).includes(name)); };
  const lines = new Map(names.map((name) => { const its = lookUp(pages.every, pages, name, false); return [name, new Set(its?.exact ? its.found : [])]; }));
  // Chamorro sausage is what many here call chorizo. Where all of it is near what they said no to, being near says nothing.
  const isNear = (l: Line, name: string) => nearTo(l.description).some((n) => n.name === name);
  const near = names.filter((name) => rows(found).some((l) => !isNear(l, name)));
  const isOut = (l: Line) => names.some((name) => lines.get(name)?.has(l) || prints(l, name)) || near.some((name) => isNear(l, name)) || brands.some((b) => b.lines.has(l));
  const fewer = lessLines(found, isOut);
  // What's only near what they want stays off the page once they've said no to something.
  const less = fewer.lines.length > 0 && fewer.close.length > 0 ? { ...fewer, close: [] } : fewer;
  const left = rows(less);
  if (left.length === 0) return { ...less, leftOut: [] };
  const said = new Set(thingsIn([...less.leftOut, ...less.parts.map((p) => p.typed)].join(" ")));
  const gone = names.filter((name) => {
    const words = thingsIn(name);
    if (!not.includes(name) && !(thingsNamed(name, pages) ?? []).some((own) => isAllOf(own, name)) && !rows(found).some((l) => prints(l, name))) return false;
    return (not.includes(name) || !mayHurt(name)) && words.length > 0 && !words.every((w) => said.has(w)) && (not.includes(name) || !words.every((w) => INGREDIENT.test(w))) && !left.some((l) => words.every((w) => new RegExp(`\\b${asCut(w)}`, "i").test(`${l.description} ${spellOut(l.description)}`)));
  });
  return gone.length > 0 ? { ...less, leftOut: [...less.leftOut, ...gone.map((name) => { const at = lower.indexOf(name); return at < 0 ? name : asked.slice(at, at + name.length); })] } : less;
}
/** "Don't substitute napkins with forks" is how to fill an order, and nothing to list. */
const NO_SWAP = /\b(?:don['’]?t|do not|never|no|not|without) (?:\w+ )?(?:sub(?:bing|s)?|substitut\w*|swap\w*|replac\w*|switch\w*|exchang\w*|trad(?:e|ing)|chang(?:e|ing))\b/i;
/** Words around one wanted thing that change nothing about it. Any other word, and a person reads the message. */
const SAYS_NOTHING = new Set("what which about do does did can could would will have has had got get need want wanted send bring order ordered recommend suggest is are be there so just only then instead too large small big dont".split(" "));
/**
 * "Napkins no, forks", "forks no napkins 28 oz": one thing wanted, and everything refused is on the list by its own name.
 * The kit reads which is which, and it's put as "forks 28 oz, no napkins" for the search. Null where anything else is said,
 * or where what they said no to could make someone ill.
 */
function saidPlainly(typed: string, pages: Book): { text: string; loosely: boolean } | null {
  const one = (name: string) => (thingsNamed(name, pages) ?? []).length === 1;
  const kept = typed.match(/^\W*(?:(?:please|pls) )?(?:don['’]?t|do not|never) (?:cancel|drop|remove|skip) (?:the |my |our )?(?<yes>[a-z][a-z ]*?)(?: please| pls)?[\s.!]*$/i)?.groups?.yes;
  if (kept) return one(kept) && !saysNo(kept) ? { text: kept, loosely: false } : null;
  // "No fewer than six per pack" is a limit the list may not settle, so what's shown is only the closest.
  const least = typed.replace(/[\s,]*\b(?:no|not) (?:fewer|less) than (?:\d+|one|two|three|four|five|six|eight|ten|twelve|a dozen) (?:per|to a|in a|each|a) ?(?:pack|case|box|bag)?[\s.!]*$/i, "");
  if (least !== typed) return one(least) && !saysNo(least) ? { text: least, loosely: true } : null;
  if (ABOUT_THEM.test(typed.toLowerCase()) || NO_SWAP.test(typed)) return null;
  const { refused, wanted } = refusals(typed);
  if (refused.length === 0) return null;
  const noes = refused.map((stems) => inFull(typed, stems));
  if (!noes.every((no) => no && one(no) && !mayHurt(no) && !INGREDIENT.test(single(no.toLowerCase())) && lookUp(pages.every, pages, no, false)?.exact)) return null;
  const rest = [...wanted].filter((w) => !SAYS_NOTHING.has(w));
  const yes = inFull(typed, rest.filter((w) => !/^\d/.test(w)));
  if (!yes || !one(yes) || !lookUp(pages.every, pages, yes, false)?.exact) return null;
  const sizes = [...typed.matchAll(new RegExp(`\\b\\d+(?:\\.\\d+)?[ -]?(?:${PER})\\b`, "gi"))].map(([size]) => size);
  if (sizes.length > 1 || rest.filter((w) => /^\d/.test(w)).length !== sizes.length) return null;
  return { text: `${[yes, ...sizes].join(" ")} no ${noes.join(" or ")}`, loosely: false };
}
/** The buyer's own spelling of what the kit read. */
const inFull = (typed: string, stems: string[]) => typed.match(new RegExp(`\\b${stems.map(asTypedWord).join("\\W+")}`, "i"))?.[0];
/** Things to eat with or off, and to clean up with. A no to one is never about what's in the food, or what it's packed in. */
const TABLEWARE = new RegExp(`[a-z]\\W+(?:cups?|plates?|spoons?|forks?|sporks?|knife|knives|napkins?|towels?|cutlery|utensils?|straws?|gloves?|aprons?|toothpicks?|chopsticks?|placemats?|tablecloths?)$|^(?:${MATERIAL}) (?:bowls?|trays?|lids?|containers?)$`, "i");
/** A dish or a snack of its own, whether or not it's on the list. */
const DISH = /[a-z]\W+(?:pizzas?|burgers?|burritos?|(?<=(?:hoagie|dinner|kaiser|cinnamon|sushi|hamburger|hot dog|french) )(?:rolls?|buns?)|bagels?|muffins?|tacos?|sandwich(?:es)?|fries|chips|crackers|cookies|donuts?|dogs|bread|cakes?|pies?)$/i;
/** What's in food as much as beside it. A no to one may be about the food, so a person reads it. */
const IN_FOOD = /\b(?:sauce|oil|powder|paste|seasoning|mix|seeds?|nuts?|juice|syrup|added|free|colou?rs?|colou?ring|flavou?rs?|flavou?ring)$/i;
/** These always go to a person: a wrong guess could make someone ill. */
const ALWAYS_ASK = /^(?:fish|seafood|shellfish|shrimp|prawn|crab|lobster|clam|oyster|mussel|scallop|squid|octopus|calamari|crawfish|egg|nut|peanut|almond|cashew|walnut|pecan|sesame|wheat|gluten|soy|soya|tofu)s?$/;
const NOT_EATEN = /^(?:PAPER|PLASTIC|FOAM|TOILET|TRASH|CAN LINER|BLEACH|FOIL|CLEAR|DINNER NAPKIN|DISPENSER NAPKIN|CUP|LID|STRAW|TISSUE|BATHROOM|HAND TOWEL|KITCHEN|BAMBOO SKEWER)/;
/** Listed, and nothing like anything else on the list. */
const STANDS_IN = ["aluminum foil", "toilet paper", "oven cleaner"];
/**
 * "Jasmine rice no paper cups 28 oz": there are no paper cups on the list, so the search has nothing to tell where the no
 * ends, and "steak knives" looks like a steak. A listed thing stands in for them, every way of saying no reads as it does
 * for that, and their own words go back in the answer. It's the same for a whole food that's nothing to do with what they
 * want: "paper towels, no pork belly". `fits` says whether that's so of what the search found.
 */
function standIn(typed: string, pages: Book): { text: string; back: (said: string) => string; fits: (l: Line) => boolean } | null {
  if (!/[a-z] [a-z]/i.test(typed) || typed.length > 600 || ABOUT_THEM.test(typed.toLowerCase()) || NO_SWAP.test(typed)) return null;
  const { refused, wanted } = refusals(typed);
  let text = typed;
  const put: [string, string][] = [];
  // What stands in is never shown: nobody asked for it.
  const theirs = new Set<Line>(STANDS_IN.filter((name) => !typed.toLowerCase().includes(name)).flatMap((name) => lookUp(pages.every, pages, name, false)?.found ?? []));
  let plain = /./;
  for (const stems of refused) {
    const no = inFull(typed, stems);
    if (!no || !/[a-z] [a-z]/i.test(no) || stems.some((w) => ALWAYS_ASK.test(w) || isSafety(w)) || wanted.has(stems.at(-1) ?? "")) continue;
    const its = lookUp(pages.every, pages, no, false);
    if (TABLEWARE.test(no)) {
      if (its?.exact || mayHurt(no)) continue;
    } else {
      if (IN_FOOD.test(no) || !(its?.exact || DISH.test(no))) continue;
      if (its?.exact) for (const l of [...its.found, ...its.close]) theirs.add(l);
      if (mayHurt(no)) plain = NOT_EATEN;
      else if (plain !== NOT_EATEN) plain = PLAINLY_ITSELF;
    }
    const other = STANDS_IN.find((name) => !put.some(([, used]) => used === name) && !name.split(" ").some((w) => typed.toLowerCase().includes(w)));
    if (!other) return null;
    text = text.replace(no, other);
    put.push([no, other]);
  }
  return put.length > 0 ? { text, back: (said) => put.reduce((s, [no, other]) => s.replace(new RegExp(other, "gi"), no), said), fits: (l) => !theirs.has(l) && (plain.test(l.description) || NOT_EATEN.test(l.description)) } : null;
}
/** What they asked for. The page puts it through `asTyped`, whose last step is the check on what they said no to. */
export function findWanted(all: Line[], typed: string): Found {
  bookOf(all);
  // A cupcake liner is no cup, though it's called a baking cup.
  if (/\bcups?\b/i.test(typed) && !/\b(?:bak\w*|liners?|cup ?cakes?|muffins?|reynolds|paper)\b/i.test(typed)) {
    const found = findIn(all, typed);
    const less = (lines: Line[]) => lines.filter((l) => !/^CUPCAKE LINER/.test(l.description));
    return { ...found, lines: less(found.lines), close: less(found.close), parts: found.parts.map((p) => ({ ...p, lines: less(p.lines) })) };
  }
  return findIn(all, typed);
}
function findIn(all: Line[], typed: string): Found {
  const { text, back } = plainly(typed);
  const numbers = tornNumbers(text);
  if (numbers) return { ...(/[a-z\d]/i.test(numbers.rest) ? inPieces(all, numbers.rest) : { ...NOTHING, kind: "unsure" }), no: true, torn: numbers.torn, just: numbers.just && { ...numbers.just, number: /^[\d, and]+$/.test(numbers.just.said) } };
  const only = withJust(all, text);
  if (only) return inTheirWords(only, back);
  const either = ABOUT_THEM.test(text.toLowerCase()) ? null : eitherWay(text, lookups(all));
  if (either) {
    const found = inPieces(all, either.now);
    // Nothing's been left out that they haven't said no to yet.
    const some = either.said.toLowerCase().split(/\W+/).filter((w) => w !== "and");
    return { ...found, no: true, leftOut: found.leftOut.filter((out) => !some.some((w) => out.toLowerCase().includes(w))), either: { said: either.said, yes: either.yes, no: either.no } };
  }
  const off = cancelled(text);
  const found = off ? withoutCancelled(all, off, text) : inPieces(all, text);
  const { torn, just } = tornNames(text);
  if (just) {
    const left = inPieces(all, just.q);
    return inTheirWords({ ...left, close: left.lines.length > 0 ? [] : left.close, no: true, torn, just: { ...just, number: false } }, back);
  }
  const own = torn.length > 0 ? { ...found, torn, leftOut: found.leftOut.filter((out) => !torn.some((name) => out.toLowerCase().includes(name.toLowerCase()))) } : { ...found, others: otherBrands(all, found, text), marked: found.parts.length === 0 && (found.kind === "all" || found.kind === "closest") ? markedAs(all, text, found.lines) : undefined, parts: found.parts.map((p) => (p.missed || p.gone || p.cant || p.ask ? p : { ...p, marked: markedAs(all, p.typed, p.lines) })) };
  return text === typed ? own : inTheirWords(own, back);
}
const inTheirWords = (found: Found, back: (said: string) => string): Found => ({
  ...found,
  leftOut: found.leftOut.map(back),
  missed: found.missed?.map(back),
  unclear: found.unclear && back(found.unclear),
  parts: found.parts.map((p) => ({ ...p, typed: back(p.typed), name: back(p.name), missed: p.missed?.map(back) })),
});
/** What they want it to be, and every line there is prints it, or prints "less sodium" where they need low. */
function markedAs(all: Line[], typed: string, lines: Line[]): Marked | undefined {
  if (lines.length === 0 || ABOUT_THEM.test(typed.toLowerCase())) return undefined;
  const low = typed.match(/\b(?:low(?:er)?|reduced)[- ]?(?:sodium|salt)\b/i)?.[0];
  const free = typed.match(/\b[a-z]{3,}[- ]free\b/i)?.[0];
  const said = low ?? free;
  const [name, ...more] = said ? (thingsNamed(typed.replace(said, " ").replace(AMOUNT_FIRST, " "), bookOf(all)) ?? []) : [];
  if (!said || !name || more.length > 0 || saysNo(typed.replace(said, " "))) return undefined;
  const print = (mark: RegExp) => lines.every((l) => mark.test(l.description));
  if (low) return print(/\bLESS SODIUM\b/) ? { name, mark: "less sodium", need: low.toLowerCase().replace(/ /g, "-") } : undefined;
  const mark = said.toLowerCase().replace(/ /g, "-");
  return print(new RegExp(`\\b${mark.replace("-", "[- ]")}\\b`, "i")) ? { name, mark } : undefined;
}
/** "Soy sauce, no Kikkoman": the thing's name, when all that's gone is a brand and every line left prints another one. */
function otherBrands(all: Line[], found: Found, typed: string): string | undefined {
  if (found.kind !== "all" || found.guess || found.ask || found.parts.length > 0 || found.lines.length === 0 || found.lines.some((l) => !l.brand)) return undefined;
  const brands = new Set(all.map((l) => l.brand.toLowerCase()));
  const noes = refusals(typed).refused.map((stems) => inFull(typed, stems)?.toLowerCase());
  if (noes.length === 0 || !noes.every((no) => no && brands.has(no))) return undefined;
  const [name, ...more] = thingsNamed(noes.reduce<string>((text, no) => text.toLowerCase().replace(no ?? "", " "), typed), bookOf(all)) ?? [];
  return name && more.length === 0 ? name : undefined;
}
/** "Never the pre-cooked" and "but" are no items, so an order never counts them as one. */
const counted = (found: Found): Found => ({ ...found, parts: found.parts.map((p, i) => (p.lines.length === 0 && p.kind !== "note" && ((i > 0 && NO_FIRST.test(p.typed)) || /^\W*(?:(?:but|leave|out|off|plus|and|also|then)\W*)+$/i.test(p.name)) ? { ...p, kind: "note" as const, missed: undefined, gone: undefined, cant: undefined } : p)) });
/** "Cancel the shrimp and send 3 cases of squid": the squid, and nothing with shrimp in its name. */
function withoutCancelled(all: Line[], { said, rest, sure }: { said: string[]; rest: string; sure?: true }, typed: string): Found {
  const pages = bookOf(all);
  const its = said.map((name) => lookUp(all, pages, name, false));
  if ((!sure && its.some((one) => !one?.exact)) || !/[a-z]{3}/i.test(rest)) return inPieces(all, typed);
  const gone = new Set(its.flatMap((one) => one?.found ?? []));
  const names = said.map((name) => `not ${name}`).join(", ");
  const found = inPieces(all, rest);
  const left = lessLines(found, (l) => gone.has(l) || turnedOff(names, rowPrints(l)));
  return { ...left, kind: sure && left.lines.length > 0 ? found.kind : left.kind, parts: left.parts.filter((p, i) => p.lines.length > 0 || found.parts[i]?.lines.length === 0), close: left.lines.length > 0 ? [] : left.close, no: true, leftOut: [...said, ...left.leftOut] };
}
const FISHES = /\b(?:FISH|SALMON|TUNA|TILAPIA|MACKEREL|SARDINES?|MILKFISH|BANGUS|COD|MAHI|SNAPPER|SWAI|PAMPANO|POMFRET|CROAKER|ATULAI|ANCHOV(?:Y|IES)|SQUIDFISH|CATFISH|HALIBUT|TROUT|EEL|UNAGI|BONITO)\b/;
/** What makes a row one of these, by its name. */
const MEATS: Record<string, RegExp> = {
  beef: /\b(?:BEEF|OXTAIL|VEAL)\b/, pork: /\b(?:PORK|HAM|BACON|SPAM|LARD|CHICHARON)\b/, chicken: /\bCHICKEN\b/, turkey: /\bTURKEY\b/, duck: /\bDUCK(?:LING)?\b/, lamb: /\bLAMB\b/, goat: /\bGOAT\b/, poultry: /\b(?:CHICKEN|TURKEY|DUCK(?:LING)?|HEN|QUAIL|GOOSE)\b/, fish: FISHES,
};
MEATS.meat = new RegExp(["beef", "pork", "chicken", "turkey", "duck", "lamb", "goat", "poultry"].map((name) => MEATS[name]?.source).concat("\\bMEAT").join("|"));
const SHELLFISH = /\b(?:shell ?fish|sea ?food|crustaceans?|shrimps?|prawns?|crabs?|lobsters?|clams?|oysters?|mussels?|scallops?|squids?|octopus|calamari|crawfish|abalone)\b/i;
/** Rows that say what's in them: another animal, or a thing with nothing else in it. A plain "HOTDOG" doesn't. */
const SAYS_WHAT = (l: Line) => PLAINLY_ITSELF.test(l.description) || /^(?:TOFU|EGGS?)\b/.test(l.description) || FISHES.test(l.description) || /\b(?:SHRIMP|SQUID|CRAB|OCTOPUS)\b/.test(l.description) || Object.values(MEATS).some((is) => is.test(l.description));
/**
 * "No beef, just chicken thigh": the thighs, and nothing that is beef or names it. A food that could hurt someone, a diet
 * and what's in a thing are for a person, and so is "no chicken, just chicken wings".
 */
function withJust(all: Line[], typed: string): Found | null {
  const said = justThis(typed);
  if (!said || HEALTH.test(typed) || /\bfree\b/i.test(typed) || SHELLFISH.test(said.no) || saysNo(said.yes) || ABOUT_THEM.test(typed.toLowerCase())) return null;
  const pages = bookOf(all);
  const meat = MEATS[single(said.no.toLowerCase())];
  const its = lookUp(all, pages, said.no, false);
  if (!meat && (!its?.exact || mayHurt(said.no) || thingsIn(said.no).some((w) => INGREDIENT.test(w)) || needOf(typed, pages)?.diet)) return null;
  const found = inPieces(all, said.yes);
  if (found.guess || found.kind === "service" || found.browse || rowsIn(found).length === 0) return null;
  const gone = new Set(its?.exact ? its.found : []);
  const named_ = `not ${said.no}`;
  const isPork = meat === MEATS.pork;
  const isOut = (l: Line) => gone.has(l) || !!meat?.test(l.description) || turnedOff(named_, rowPrints(l)) || (isPork && !isRaw(l) && !(PLAINLY_ITSELF.test(l.description) && !/^(?:CHICKEN|TURKEY|DUCK|BEEF)/.test(l.description)));
  const left = lessLines({ ...found, close: [] }, isOut);
  // Hot dogs and patties mostly don't print their meat, so the list can't promise there's no beef in them.
  if (rowsIn(left).length === 0 || (!!meat && rowsIn(left).some((l) => !SAYS_WHAT(l)))) return null;
  const parts = left.parts.filter((p, i) => p.lines.length > 0 || found.parts[i]?.lines.length === 0);
  return { ...left, kind: left.lines.length > 0 ? found.kind : left.kind, parts, close: [], no: true, leftOut: isPork ? [] : [said.no, ...left.leftOut], ...(isPork ? { byName: true as const } : {}) };
}
/** What the list says about two of their words for things. */
function lookups(all: Line[]) {
  const pages = bookOf(all);
  const linesOf = (piece: string) => { const its = lookUp(all, pages, hear(piece).core, false); return its?.exact ? its.found : []; };
  const listed = (piece: string) => linesOf(piece).length > 0 || (/[a-z] [a-z]/i.test(piece) && (thingsNamed(piece, pages) ?? []).length === 1);
  const same = (a: string, b: string) => { const [its, theirs] = [linesOf(a), linesOf(b)]; return theirs.length > 0 && theirs.every((l) => its.includes(l)); };
  const alike = (a: string, b: string) => same(a, b) || ((thingsNamed(a, pages) ?? []).length > 0 && linesOf(a).some((l) => linesOf(b).some((o) => l.places.some((p) => o.places.includes(p)))));
  const overlap = (a: string, b: string) => { const its = linesOf(a); return linesOf(b).some((l) => its.includes(l)); };
  return { linesOf, listed, same, alike, overlap };
}
/** Everything a search came up with. */
const rowsIn = (found: Found) => [...found.lines, ...found.close, ...found.parts.flatMap((p) => p.lines)];
/**
 * An order with a no in the middle of it. If reading it whole lost one of the items, each is looked up by itself with its
 * own no, and nothing's left out without a word. The last check still goes over every line with all of what they typed.
 */
function inPieces(all: Line[], typed: string): Found {
  const whole = counted(oneByOne(all, typed));
  if (whole.guess || whole.facts.length > 0 || whole.browse || typed.length > 600 || ABOUT_THEM.test(typed.toLowerCase()) || NO_SWAP.test(typed) || HANGS.test(typed.replace(/\bif none\b/gi, ""))) return whole;
  const pages = bookOf(all);
  const { linesOf, ...looks } = lookups(all);
  const pieces = piecesOf(typed, looks);
  // "The customers don't like forks": there's no item before the no, so it isn't a no inside one.
  if (!pieces || pieces.length > 8 || pieces.some((p) => p.no && linesOf(p.item).length === 0 && (thingsNamed(p.item, pages, true) ?? []).length === 0)) return whole;
  const each = pieces.map((piece) => ({ piece, found: counted(lessRefused(oneByOne(all, piece.typed), piece.typed)) }));
  // What could make someone ill is a question about the whole order.
  if (pieces.some((p, i) => p.no && rowsIn(each[i]?.found ?? NOTHING).length === 0 && refusals(notFrom(p.typed)?.rest ?? p.typed).refused.some((stems) => mayHurt(inFull(p.typed, stems) ?? stems.join(" "))))) return whole;
  const shown = new Set(rowsIn(lessRefused(whole, typed)));
  if (each.some(({ found }) => found.guess || found.kind === "service")) return whole;
  const lost = each.some(({ piece, found }) => { if (found.ask) return true; const its = rowsIn(found); return its.length > 0 ? !its.some((l) => shown.has(l)) : !whole.unclear && !whole.missed?.some((name) => piece.item.includes(name)) && !whole.parts.some((p) => p.typed.includes(piece.item)); });
  if (!lost) return whole;
  return { ...NOTHING, kind: "order", no: true, produce: each.some(({ found }) => found.produce), leftOut: [...new Set(each.flatMap(({ found }) => found.leftOut))], parts: each.flatMap(({ piece, found }) => (found.parts.filter((p) => p.kind !== "note").length > 1 ? found.parts : [asPart(piece, found)])) };
}
const asPart = ({ typed, item }: Piece, found: Found): OrderPart => ({
  typed,
  name: hear(item.replace(AMOUNT_FIRST, " ").replace(/^\s*of /i, "")).core || item,
  kind: found.lines.length + found.close.length === 0 ? (found.kind === "none" ? (found.produce ? "produce" : "none") : "unsure") : found.lines.length > 0 && found.kind === "all" ? "all" : "closest",
  lines: found.lines.length > 0 ? found.lines : found.close,
  missed: found.missed,
  gone: found.gone,
  cant: found.cant,
  ask: found.ask,
});
/** One item, read without what's said around it: where it isn't to be from, and how it should arrive. */
function oneByOne(all: Line[], typed: string): Found {
  if (ABOUT_THEM.test(typed.toLowerCase())) return readOne(all, typed);
  const less = unsaidCut(typed);
  if (less && !HEALTH.test(typed)) {
    const says = new RegExp(`\\b${single(less.cut.toLowerCase())}`, "i");
    const found = oneByOne(all, less.rest);
    const rows = rowsIn(found);
    if (!found.guess && found.parts.every((p) => p.lines.length > 0) && rows.length > 0 && !rows.some((l) => says.test(l.description))) return { ...found, close: found.lines.length > 0 ? [] : found.close, no: true, ask: { ...found.ask, cut: less.cut } };
  }
  const cheap = cheaper(typed);
  if (cheap) {
    const found = oneByOne(all, cheap);
    return found.guess || rowsIn(found).length === 0 || found.parts.length > 0 ? found : { ...found, close: found.lines.length > 0 ? [] : found.close, ask: { ...found.ask, price: true } };
  }
  const from = notFrom(typed);
  const state = condition(from?.rest ?? typed);
  const rest = state?.rest ?? from?.rest ?? typed;
  if (rest === typed || !/[a-z]{3}/i.test(rest)) return byWord(all, typed);
  const found = byWord(all, rest);
  if (found.guess || rowsIn(found).length === 0) return found;
  const is = (l: Line) => (from?.prints ?? []).some((country) => country.test(`${l.description} ${l.brand}`));
  const gone = rowsIn(found).some(is);
  const left = gone ? lessLines(found, is) : found;
  const unsaid = from && rowsIn(left).some((l) => !printsFrom(`${l.description} ${l.brand}`));
  return { ...left, kind: found.kind, close: left.lines.length > 0 ? [] : left.close, no: true, leftOut: gone && from ? [...left.leftOut, ...from.said] : left.leftOut, ask: { ...left.ask, ...(unsaid ? { from: true as const } : {}), ...(state ? { state: state.said.join(", ") } : {}) } };
}
/**
 * "Tortillas not corn", "foam trays not 3 compartment": the list prints that word on some of them, so those go and the
 * rest are shown. The rest may be the same and not say so, so where it's a food that's for a person to answer.
 */
function byWord(all: Line[], typed: string): Found {
  const found = readOne(all, typed);
  if (found.guess || !cameToNothing(found) || found.facts.length > 0) return found;
  const { item, no } = typed.match(/^\W*(?<item>[^,.;!?\n]+?),? (?:but )?not (?:the |any )?(?<no>[a-z\d][a-z\d -]*?)(?: (?:ones?|kinds?|types?))?(?: (?:please|pls|thanks))?[\s.!]*$/i)?.groups ?? {};
  if (!item || !no || saysNo(item) || thingsIn(no).some((w) => ALWAYS_ASK.test(w) || /^(?:msg|dairy|milk|sugar|salt|latex|powder|powdered|meat)$/.test(w))) return found;
  const its = readOne(all, item);
  if (its.kind !== "all" || its.parts.length > 0 || its.guess) return found;
  const word = `not ${no.replace(/\bcomp(?:artments?)?\b/gi, "comp")}`;
  const left = its.lines.filter((l) => !turnedOff(word, rowPrints(l).replace(/(\d) ?- ?COMP/g, "$1 COMP")));
  if (left.length === 0 || left.length === its.lines.length) return found;
  return { ...its, lines: left, close: [], no: true, leftOut: [no], ask: mayHurt(no) ? { word: no } : undefined };
}
function readOne(all: Line[], typed: string): Found {
  const other = standIn(typed, bookOf(all));
  const found = other && wantedIn(all, other.text);
  if (!found || found.guess || cameToNothing(found) || ![...found.lines, ...found.close, ...found.parts.flatMap((p) => p.lines)].every(other.fits)) return wantedIn(all, typed);
  return inTheirWords(found, other.back);
}
function wantedIn(all: Line[], typed: string): Found {
  const found = readWanted(all, typed);
  if (found.guess || !cameToNothing(found) || found.facts.length > 0) return found;
  const plain = saidPlainly(typed.trim().replace(/\s+/g, " "), bookOf(all));
  const again = plain && readWanted(all, plain.text);
  if (!again || again.guess || again.lines.length === 0) return found;
  return plain.loosely ? { ...again, kind: "closest" } : again;
}
function readWanted(all: Line[], typed: string): Found {
  const pages = bookOf(all);
  const asked = byName(all, pages, typed.trim().replace(/\s+/g, " ")) ? typed : withoutWho(typed, pages);
  const { found, not } = findTheirs(all, asked, pages);
  const read = notPrinted(all, plainMatch(all, ourWay(neverMissed(noBeatsYes(found, asked, not, pages)), asked), asked), overAll(typed, pages));
  // "No garbage bags, just trash bags" is one thing by two names: nothing's shown, so nothing was left out.
  if (read.kind === "unsure" && !read.gone && read.leftOut.length > 0 && read.lines.length + read.close.length + read.parts.length === 0) return { ...read, leftOut: [] };
  // "Not dinner napkins" was our way of putting "other than dinner napkins".
  return read.leftOut.some((text) => /^not? /.test(text) && !typed.includes(text)) ? { ...read, leftOut: read.leftOut.map((text) => (typed.includes(text) ? text : text.replace(/^not? /, ""))) } : read;
}
/** "Shrimp, squid and scallops all non breaded": the no at the end is about every one of them. */
const OVER_ALL = /^(?<list>[^.;!?\n]+?),?\s+(?:(?:all(?: of (?:it|them))?|both|each|every ?(?:thing|one))\s+(?:of (?:it|them)\s+)?(?<no>non|no|not|without|w\/o|minus)[ -](?<trait>[a-z][a-z '-]*?)|(?:(?:all|both|every ?thing)\s+)?\((?:(?:all|both|every ?thing) )?(?<no2>non|no|not|without|w\/o)[ -](?<trait2>[a-z][a-z '-]*?)\))[\s.!]*$/i;
const BODY_PART = /\b(?:bones?|skins?|shells?|heads?|tails?)\b/i;
function overAll(typed: string, pages: Book): { items: string[]; no: string } | null {
  const said = typed.replace(/(?:[\s,.!]*\b(?:please|pls|plz|thanks?(?: you)?|thx|ty)\b)+[\s.!]*$/i, "").match(OVER_ALL)?.groups;
  if (!said?.list || saysNo(said.list)) return null;
  const items = said.list.split(/\s*,\s*(?:(?:and|&) )?|\s+(?:and|&)\s+/i).map((item) => item.trim()).filter(Boolean);
  if (items.length < 2 || !items.some((item) => (thingsNamed(item, pages) ?? []).length === 1) || !items.every((item) => /^(?:\d{1,3} )?[a-z][a-z' -]*$/i.test(item))) return null;
  return { items, no: `${said.no ?? said.no2} ${said.trait ?? said.trait2}` };
}
/** A row that isn't printed as breaded isn't known to be without it. Foam and paper are printed where it matters. */
function notPrinted(all: Line[], found: Found, over: ReturnType<typeof overAll>): Found {
  if (!over || found.kind !== "order" || found.parts.length !== over.items.length || BODY_PART.test(over.no)) return found;
  const made = new RegExp(`\\b(?:${MATERIAL})\\b`, "i").test(over.no);
  return { ...found, parts: found.parts.map((p, i) => (p.lines.length > 0 && (!made || p.lines.length >= findOnce(all, over.items[i] ?? "").lines.length) ? { ...p, untold: over.no } : p)) };
}
/** The list prints these its own way: NO WRAP and PLASTIC WRAP straws, and pans that are FULL or 1/2. */
function ourWay(found: Found, asked: string): Found {
  const off: RegExp[] = [];
  if (/\bstraws?\b/i.test(asked) && /\bwrap(?:ped)?\b|\bunwrapped\b/i.test(asked)) off.push(/\b(?:(?:no|not|non|without)[ -](?:[a-z]+ )?wrap|unwrapped)/i.test(asked) ? /STRAW.*PLASTIC WRAP/ : /STRAW.*NO WRAP|^MUSHROOM/);
  if (/\bpans?\b/i.test(asked)) {
    if (/\b(?:no|not|without)\b[^,.;\n]*\bhalf\b/i.test(asked)) off.push(/\bPAN\b.*(?:\b1\/2 (?:SIZE|SMALL)|\bHALF\b)/);
    if (/\b(?:no|not|without)\b[^,.;\n]*\bfull\b/i.test(asked)) off.push(/\bPAN FULL\b/);
  }
  return off.length > 0 ? lessLines(found, (l) => off.some((is) => is.test(l.description))) : found;
}
/** "We don't see rice on our list" is never said over rows that print it. */
function neverMissed(found: Found): Found {
  const less = <T extends { missed?: string[]; lines: Line[] }>(a: T): T => {
    if (!a.missed) return a;
    const missed = a.missed.filter((said) => { const words = thingsIn(said); return words.length === 0 || !a.lines.some((l) => words.every((w) => new RegExp(`\\b${w}(?:e?s)?\\b`, "i").test(l.description))); });
    return missed.length === a.missed.length ? a : { ...a, missed: missed.length > 0 ? missed : undefined };
  };
  return { ...less(found), parts: found.parts.map(less) };
}
/** Cups and trays hold other things, and here they're the thing itself. */
const isOneThing = (piece: string, pages: Book) => (thingsNamed(piece, pages) ?? []).length === 1 || lookUp(pages.every, pages, hear(piece).core, false)?.exact === true;
/** Whether any item of an order is on the list. */
const namesAny = (text: string, pages: Book) => splitOrder(text).some((piece) => (thingsNamed(piece, pages) ?? []).length > 0);
/** "Heinz only: ketchup, mustard": the only is over every line of it. */
function onlyThose(all: Line[], asked: string, pages: Book): Found | null {
  const m = asked.match(/^\W*(?:only (?<a>[a-z][a-z' -]*?)|(?<b>[a-z][a-z' -]*?) only)\s*(?::|\s[-–—]\s)\s*(?<list>[^:?]+?)[\s.!]*$/i)?.groups;
  const which = m?.a ?? m?.b;
  if (!which || !m?.list || saysNo(asked) || /^(?:frozen|fresh|canned|dry|dried|raw|cooked|chilled)$/i.test(which)) return null;
  const words = plainText(which).toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const isBrand = (l: Line) => words.every((w) => new RegExp(`\\b${w}\\b`, "i").test(l.brand));
  const brand = pages.every.some(isBrand);
  const isIt = (l: Line) => (brand ? isBrand(l) : words.every((w) => new RegExp(`\\b${w}`, "i").test(l.description)));
  const pieces = m.list.split(/,|;|\n|\band\b|&/i).map((piece) => piece.trim()).filter((piece) => /[a-z]/i.test(piece));
  if (words.length === 0 || (!brand && !new RegExp(`^(?:${MATERIAL})$`, "i").test(which)) || pieces.length === 0 || !pieces.every((piece) => isOneThing(piece, pages))) return null;
  const parts = pieces.map((piece, i): OrderPart => {
    const lines = findOnce(all, piece).lines.filter(isIt);
    return { typed: i === 0 ? asked.slice(0, asked.indexOf(piece) + piece.length).trim() : piece, name: `${which.toLowerCase()} ${thingsNamed(piece, pages)?.[0] ?? piece}`, kind: lines.length > 0 ? "closest" : "none", lines };
  });
  if (!parts.some((p) => p.lines.length > 0)) return null;
  return parts.length === 1 ? { ...NOTHING, kind: "closest", lines: parts[0]?.lines ?? [] } : { ...NOTHING, kind: "order", parts };
}
/** Things people name that we have no line for, and words for how something is that no line prints. */
const NOT_OURS = /^(?:eggplants?|zucchini|asparagus|kombucha|caviar|quinoa|truffles?|foie gras|escargot|venison|bison|elk|goat|rabbit|quail|kale|arugula|avocados?|sushi|sashimi|tacos?|pizzas?|burgers?|sandwich(?:es)?|cakes?|cookies|donuts?|doughnuts?|beer|wine|vodka|whiskey|cigarettes?|batteries|toys|flowers|diapers|shampoo|gatorade|red bull|protein powder|granola|hummus|falafel|pierogi|gnocchi|haggis|jerky|popsicles?|edamame|tempeh|seitan)$/i;
const HOW_IT_IS = /^(?:(?:too|so|very|super|really|all) )?(?:mushy|scratchy|flimsy|rough|thin|thick|cheap|pricey|expensive|stale|old|chewy|tough|dry|soggy|bland|bitter|soft|sticky|fancy|smelly|crumbly|brittle|slimy|gritty|clumpy|leaky|floppy|itchy|see[- ]through|ugly|weird|huge|tiny|gross|freezer[- ]?burn(?:ed|t)|broken|bruised|gamey|rubbery|watery|lumpy)(?: ones?)?$/i;
/** "Napkins, no kombucha", "rice but not mushy", "oxtail or caviar": the first is theirs to see whatever comes of the second. */
function theOther(all: Line[], asked: string, pages: Book): Found | null {
  const [, want = "", how = "", other = ""] = asked.match(/^\W*([^,.;!?\n]+?)(?:\s*[,.;]\s*|\s+)(?:(?:but|and|just) )?(no|not|without|or) (?:any |the |the ones that are |ones that are )?([a-z][a-z -]*?)[\s.!]*$/i) ?? [];
  if (!want || saysNo(want) || (thingsNamed(want, pages) ?? []).length !== 1 || (thingsNamed(other, pages, true) ?? []).length > 0) return null;
  const listed = thingsIn(other).some((w) => pages.words.has(single(w)));
  const thing = NOT_OURS.test(other) && !listed;
  if (!thing && (/^or$/i.test(how) || !HOW_IT_IS.test(other))) return null;
  const found = findOnce(all, want);
  if (found.lines.length === 0 || found.guess || found.parts.length > 0) return null;
  const only = { ...found, kind: "closest" as const, close: [] };
  if (/^or$/i.test(how)) return { ...only, missed: [other] };
  return thing ? { ...only, no: true, leftOut: [`${how} ${other}`] } : { ...only, no: true, unclear: `${how} ${other}` };
}
function findTheirs(all: Line[], asked: string, pages: Book): { found: Found; not: string[] } {
  // "Hi" and "please" around it never change what they mean, so it's read without them first.
  const lead = asked.replace(/^\W*(?:(?:hi|hey|hello|hafa adai|please|pls|plz)\b[\s,.!]*)+/i, "");
  const bare = lead.replace(/(?:[\s,.!]*\b(?:thanks?|thank (?:you|u)|thx|salamat|please|pls|plz)\b(?: (?:so much|very much|a lot|in advance|po|guys|all))?)+[\s.!]*$/i, "");
  const plainly = !/[a-z]{3}/i.test(bare) ? [asked] : bare !== lead ? [bare, lead] : [lead];
  // "Napkins, no 5 in": the list doesn't say which those are.
  if (/\bno \d{1,3}[ -]?(?:in|inch|inches)\W*$/i.test(bare)) return { found: { ...NOTHING, kind: "unsure", no: true }, not: [] };
  const quarts = NO_QUARTS.exec(bare)?.[0];
  const unquarted = quarts ? bare.replace(quarts, "").replace(/^[\s,;.]+/, "") : "";
  if (quarts && namesAny(unquarted, pages)) {
    const read = findTheirs(all, unquarted, pages);
    const less = lessLines(read.found, (l) => /\bQ(?:UAR)?TS?\b/i.test(`${l.description} ${l.packSize}`));
    return { ...read, found: { ...less, no: true, leftOut: cameToNothing(less) || less.guess ? less.leftOut : [...less.leftOut, "quarts"] } };
  }
  const strict = bare.replace(NO_OTHERS, "");
  if (strict !== bare && /[a-z]{3}/i.test(strict) && namesAny(strict, pages)) {
    const read = findTheirs(all, strict, pages);
    // In a longer order it's a note of its own, and it's kept.
    const whole = findOnce(all, asked);
    if (read.found.parts.length === 0 || cameToNothing(whole) || whole.parts.every((p) => p.lines.length === 0)) return { ...read, found: { ...read.found, close: [], no: true } };
  }
  const tail = plainly.map((said) => noAtTheEnd(said, pages)).find((read) => read !== null) ?? null;
  if (tail === "nothing") return { found: { ...NOTHING, kind: "unsure", no: true }, not: [] };
  if (tail && "text" in tail) {
    const found = lessTheirs(all, tail, pages);
    return { found: { ...found, close: found.lines.length > 0 ? [] : found.close, facts: [], leftOut: [], no: true }, not: tail.not ?? [] };
  }
  if (tail) {
    const found = findOnce(all, tail.want);
    return { found: tail.out && !cameToNothing(found) ? { ...found, leftOut: [tail.out] } : found, not: [] };
  }
  // "Everything except rice".
  const but = (bare.match(/^\W*(?:besides|apart from|aside from|other than|except(?: for)?) (?:the )?([a-z][a-z ]*?),? what (?:else )?(?:(?:do|can|did|would) )?(?:you|u|ya|yall)(?: guys)? (?:have|got|sell|carry|recommend|offer)(?: (?:in stock|there|else))?[\s.!?]*$/i) ?? bare.match(/^\W*what (?:else )?(?:do )?(?:you|u|ya|yall)(?: guys)? (?:have|got|sell|carry|offer) (?:besides|apart from|aside from|other than|except(?: for)?) (?:the )?([a-z][a-z ]*?)[\s.!?]*$/i) ?? bare.match(/^\W*(?:(?:i|we|need|want|send|show|me|us) )*(?:everything|all of it|anything|the whole list)(?: (?:you (?:have|sell|carry|got)|on (?:the|your) list))? (?:except|but|besides|other than|minus)(?: (?:for|the))? ([a-z][a-z ]*?)[\s.!]*$/i))?.[1];
  if (but && mayHurt(but)) return { found: { ...NOTHING, kind: "unsure", no: true }, not: [] };
  const none = but && !mayHurt(but) && (thingsNamed(but, pages) ?? []).length === 1 ? lookUp(pages.every, pages, but, false) : null;
  if (but && none?.exact) return { found: { ...NOTHING, kind: "closest", no: true, lines: all.filter((l) => !none.found.includes(l)), leftOut: [but] }, not: [but] };
  const only = onlyThose(all, bare, pages);
  if (only) return { found: only, not: [] };
  const first = asAlone(all, findOnce(all, asked), asked);
  if (cameToNothing(first) && TO_PLACE.test(bare)) {
    const read = findTheirs(all, bare.replace(TO_PLACE, ""), pages);
    if (!cameToNothing(read.found)) return { ...read, found: { ...read.found, facts: first.facts, to: first.to } };
  }
  if (first.guess || cameToNothing(first)) {
    const other = theOther(all, bare, pages);
    if (other) return { found: other, not: [] };
  }
  // "We tried a different paper towels. Need rice" shows the rice, and the paper towels can't go without a word.
  const isThere = (name: string) => { const its = lookUp(pages.every, pages, name, false); return !its?.exact || its.found.length === 0 || its.found.some((l) => first.lines.includes(l) || first.close.includes(l)); };
  const quiet = first.kind === "closest" && first.parts.length === 0 && first.leftOut.length === 0 && !first.browse && !first.byName && (/[a-z]-proof\b/i.test(asked) || !(thingsNamed(asked, pages, true) ?? []).every(isThere));
  if (!first.guess && !cameToNothing(first) && !quiet) return { found: first, not: [] };
  let plain: TheirNo | null = null;
  let again: Found | null = null;
  for (const said of plainly) {
    plain = theirNo(sharedLast(said).reduce((text, { at, word }) => `${text.slice(0, at)} ${word}${text.slice(at)}`, said), pages);
    again = plain && withoutMixes(lessTheirs(all, plain, pages), said, pages, true);
    if (again && !cameToNothing(again)) break;
  }
  // They said no to something, so what's only near what they want stays off, as it does for "Y, no X".
  return plain && again && !cameToNothing(again) ? { found: { ...again, close: again.lines.length > 0 ? [] : again.close, facts: first.facts, to: first.to, leftOut: plain.kinds || again.leftOut.length > 0 ? plain.leftOut : [] }, not: plain.not ?? [] } : { found: quiet && first.lines.length > 0 ? { ...first, close: [] } : first, not: [] };
}
function findOnce(all: Line[], asked: string): Found {
  const pages = bookOf(all);
  const look = (typed: string) => itemByItem(all, typed) ?? withoutPork(all, typed) ?? withoutBacon(all, typed) ?? findAll(all, typed);
  if (byName(all, pages, asked.trim().replace(/\s+/g, " "))) return look(asked);
  // "Fruit platter: melon, pineapple": what it's for is no paper platter.
  const ask = unpleased(withoutHeading(asked));
  // "5 cases bacon 8 cases tilapia" is the same order with a comma in it.
  const each = /[,;\n&+]|\b(?:and|or|no|not|without)\b|[.!?]\s/i.test(ask) ? [] : byQuantity(ask, pages).filter((part) => /\S/.test(part));
  const typed = each.length > 1 && each.every((part) => /^\s*\d{1,3} ?(?:cs|cases?|bx|box(?:es)?|x) |\bx ?\d{1,3}\s*$/i.test(part)) ? each.map((part) => part.trim()).join(", ") : ask;
  const { words, again, wish } = reworded(typed, pages);
  const said = look(words.text);
  const own = words.changed ? { ...said, parts: said.parts.map((p) => ({ ...p, typed: words.typedFor(p.typed) })), leftOut: said.leftOut.map((text) => again?.beside.get(plainText(text).toLowerCase().trim()) ?? words.typedFor(text)) } : said;
  const mixed = withoutMixes(wished(leftOutKinds(own, again, pages), wish), typed, pages);
  // "No jasmine rice or calrose rice" asks for nothing, so there's nothing we couldn't find.
  // "Had jasmine rice, need rice": it's another rice they're after.
  const had = typed.match(/^\W*(?:(?:i|we) )?had ([^,.;\n]+)[,.;\n]+ ?(?:(?:i|we|so|just|now) )*(?:need|want)\b/i)?.[1] ?? (mixed.guess ? typed.match(/[,.;\n]\s*(?:(?:i|we|we're|were|already|all) )*(?:sorry|stocked up on),? (?:the )?([^,.;\n]+?)[\s.!]*$/i)?.[1] : undefined);
  const hadIs = had ? wholeIs("", had.toLowerCase(), pages) : null;
  const less = hadIs ? lessLines(mixed, hadIs) : mixed;
  // "Napkins, not today": the last of it is no thing to find, and what's before it waits.
  const later = (p: OrderPart | undefined) => !!p && /^(?:no|not)$/i.test(p.name);
  const other = less.parts.some(later) ? { ...less, parts: less.parts.map((p, i) => (later(p) ? { ...p, kind: "note" as const, lines: [] } : later(less.parts[i + 1]) ? { ...p, kind: "unsure" as const, lines: [] } : p)) } : less;
  const kept = other.kind === "none" && (/\b(?:to|for) (?:the|your|their) other \w+\W*$/i.test(typed) || (other.leftOut.length > 0 && /^\W*(?:(?:just|and|but|ok|so) )*(?:no|not|without|skip|except|nothing|don'?t|do not|never)\b/i.test(typed))) ? { ...other, kind: "unsure" as const, leftOut: [] } : other;
  return lastLook(withNumbers(whatIsUnclear(safeGloves(kept, typed), typed, pages), typed, pages), typed, pages);
}

/* ---------------------------------------------------------------- the same thing, said the way the list reads */

const CUT_WORD = "(?:boneless|skinless|headless|shelled|unpeeled|(?:head|shell|tail|skin|bone)[- ]?(?:on|off|in|less)|peeled(?: (?:and|&|n) deveined)?|(?:no|without) (?:any |the )?(?:heads?|shells?|tails?|skins?|bones?)(?:[- ]?(?:on|in))?)";
const CUTS_SAID = `${CUT_WORD}(?:(?: *(?:,|&|/|\\band\\b|\\bor\\b) *| +)${CUT_WORD})*`;
/** "Prefer boneless", "ideally skinless", "must be head off". */
const WISH = new RegExp(`(?:^|[,;:.\\n(–—]| - |\\b(?:but|and|we|i|we'?d|i'?d)\\b)\\s*(?:(?:but|and|we|i|we'?d|i'?d|would|really|please|also|just) )*(?:prefer(?:ably|red|ring)?|ideally|hopefully|rather have|would like|must be|should be|has to be|have to be|needs? to be|want(?: it| them)|make (?:it|them|sure (?:it'?s|they'?re)))(?: (?:it|them|the))? ${CUTS_SAID}(?: (?:please|if possible|if you (?:can|have it)|ones?))*(?=\\s*(?:$|[,;.\\n!?)]))`, "gi");
const CUT_CLAUSE = new RegExp(`(?:^|[,;:.\\n(–—]| - )\\s*(?:(?:but|and|also|please|with) )*(?:no|without) (?:any |the )?(?:heads?|shells?|tails?|skins?|bones?)(?:[- ]?(?:on|in))?(?: (?:please|if possible|at all))*(?=\\s*(?:$|[,;.\\n!?)]))`, "gi");
const COUNT = "\\d{1,3} ?[/-] ?\\d{1,3}(?![\\d/-]| ?(?:lbs?|oz|ct ?/|gal|kg|gm?|ml|#|cs\\b|cases?))(?: ?(?:ct|count)\\b)?";
const VENUE = "(?:(?:small|little|new|big|main|other|second|local|school|hotel|resort|church|family|office|fishing|dive|tour|snack|sports|food|mess|lunch|work|village|high|elementary|day) ?)*(?:kitchens?|restaurants?|restos?|stores?|shops?|boats?|ships?|schools?|hotels?|resorts?|cafes?|cafeterias?|canteens?|baker(?:y|ies)|bars?|trucks?|church|offices?|warehouses?|houses?|homes?|galley|halls?|daycares?|care|hospitals?|clinics?|clubs?|gyms?|camps?|barracks|base|markets?|marts?|stands?|carts?|deli|diner|bistro|buffet|catering|commissary|crew|staff|team|place|business)";
/** Where it's going comes out of an item. "Drop the rice at our store" needs it, and so does "deliver to my store in Dededo". */
const goingTo = (words: Reworded, at: number, m: RegExpExecArray) => {
  if (!/\bdrop\b[^,;\n]*$|\b(?:would|will|could|might|may) (?:send|put|land)\b[^,;\n]*$|^\W*(?:(?:hi|hello|can|could|you|u|do|please|pls|i|we|need|want|it|this|that|be|to) )*(?:deliver\w*|delivery|ship|send|bring|come)$/i.test(words.text.slice(0, at))) words.put(at, at + m[0].length, "");
};
const REWORDS: [said: RegExp, make: (words: Reworded, at: number, m: RegExpExecArray) => void][] = [
  // "Any soy sauce besides Kikkoman?"
  [/(?<=[a-z]{3}[^,;\n]* )(?:besides|apart from|aside from)(?= [a-z])/gi, (words, at, m) => words.put(at, at + m[0].length, "other than")],
  // "All beef franks" are beef franks.
  [/\ball[- ](?=(?:beef|pork|chicken|turkey|meat)\b)/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  // "Oxtail for our hotel kitchen", "rice for our store and restaurant": where it's going isn't what it is.
  [new RegExp(`(?<=[a-z\\d]{3}[^,;\\n]*) (?:for|to|at) (?!(?:the|your|their) other )(?:(?:the|our|my|a|an|their|your|his|her|this|that) )?${VENUE}(?:(?: ?(?:,|and|&|/|or) ?(?:for |the |our |my )*| )${VENUE})*(?: use)?(?![a-z' -]*[a-z])`, "gi"), goingTo],
  [new RegExp(`(?<=[a-z\\d]{3}[^,;\\n]*) (?:for|to|at) (?!(?:the|your|their) other )(?:(?:the|our|my|a|an|their|your|his|her|this|that) )?${VENUE}(?:(?: ?(?:and|&|/|or) ?(?:for |the |our |my )*| )${VENUE})*(?: use)?(?= (?:in|at|on|by|this|next|tomorrow|today|tonight|please|pls|asap|and|plus|no|not|without|every|here|near|before)\\b| *[,;.\\n!?)])`, "gi"), goingTo],
  // "Shrimp no tails 16/20": the count is the shrimp's, whichever side of the no it's on.
  [new RegExp(`(?<=[a-z\\d)][ ,]+)(?:(?:but|and|with) )?(?:no|not|without|w/o|minus) (?:(?:the|any|with) )*(?:(?:heads?|shells?|tails?|skins?|bones?)(?:[- ]?(?:on|off|in|less))?|headless|peeled)( +)(${COUNT})(?= *(?:$|[a-z,;.\\n!?)&]))`, "gi"), (words, at, m) => { const from = at + m[0].length - (m[2]?.length ?? 0); words.put(from - (m[1]?.length ?? 1), from, ""); const count = from - (m[1]?.length ?? 1); words.forward(count, count + (m[2]?.length ?? 0), at); words.put(at + (m[2]?.length ?? 0), at + (m[2]?.length ?? 0), " "); }],
  // "12oz cups with lids" is both.
  [/(?<=\bcups?\b(?: \d+ ?oz)?) (?:with|w\/?)(?= ?(?:matching |the |their )?lids?\b)/gi, (words, at) => words.put(at, at, ",")],
  // "Pork without bones for adobo": what it's for is no part of the no.
  [/(?<=\b(?:no|without|w\/o|minus) (?:(?:any|the) )?(?:heads?|shells?|tails?|skins?|bones?)(?:[- ]?on)?) for (?:(?:the|our|my|a|some) )?[a-z]+(?: (?!and\b|or\b|plus\b|with\b|no\b)[a-z]+){0,2}(?=\s*(?:$|[,;.\n!?]| and ))/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  // "Isn't there a jasmine rice?" asks for one.
  [/\bisn['’]?t there (?=(?:an?|any|some) )/gi, (words, at, m) => words.put(at, at + m[0].length, "is there ")],
  // "Hi mam" is ma'am, and nuoc mam is a fish sauce.
  [/(?<=^\s*(?:hi|hello|hey|yes|ok|good [a-z]+),? )mam\b/gi, (words, at, m) => words.put(at, at + m[0].length, "maam")],
  // Which truck it's on is no part of it.
  [/ (?:with|on|in|for) (?:the|our|your) next (?:truck|delivery|order|load|run|trip|drop|shipment)\b/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  // "Leche" is milk, and DULCE DE LECHE is a pudding.
  [/(?<!\b(?:de|con|al) )\b(?:leche|queso|huevos?|pollo|cerdo|puerco|pescado|camaron(?:es)?|mariscos?|cacahuates?|nueces)\b(?! (?:de|con|asad|flan|fresco))/gi, (words, at, m) => words.put(at, at + m[0].length, foodInEnglish(m[0]))],
  // "Do yall have", "can u send", "how much r ur napkins".
  [/\by['’]?all\b/gi, (words, at, m) => words.put(at, at + m[0].length, "you")],
  [/\bu\b(?![.&])(?= (?:guys|got|have|sell|carry|send|deliver|get|bring|do|can|stock|guy|ship|still|open|r|are)\b)|(?<=\b(?:do|can|could|would|will|did|r|are|have|thank|if|when|what|where|how|you) )u\b(?![.&])/gi, (words, at) => words.put(at, at + 1, "you")],
  [/(?<=\b(?:how much|what|where|when|how|why) )r\b|\br(?= (?:you|u|ya|there|the|your|ur|these|those)\b)/gi, (words, at) => words.put(at, at + 1, "are")],
  // "Can you send oxtail", "make that 2 cases": they need it.
  [/^\W*(?:can|could|will|would) you (?:please )?(?:send|bring|get|ship)(?: (?:me|us))? (?=[^,;\n]{3,60}$)(?!(?:it|this|that|them|those|back|over|somebody|someone|a pic\w*|pics?|photos?|the (?:list|menu|catalog))\b)(?!.*\b(?:to|back|away|elsewhere|instead|if|when)\b)/gi, (words, at, m) => words.put(at, at + m[0].length, "need ")],
  [/^\W*make (?:that|it) (?=\d)/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  // "We don't have a wholesale account yet, need 5 cs oxtail": the question goes with it, and it's no thing to find.
  [/(?<=^|[.!\n;,]\s*)(?:(?:hi|hello|hey)[ ,]+)?(?:(?:i|we) (?:don['’]?t|do not) have (?:a |an |any )?(?:wholesale |business )?account|(?:i|we)(?:['’]?(?:m|re)| am| are) (?:a )?new (?:customers?|here)|no account)(?: (?:with (?:you|yall)|yet|set up))*\s*(?:[,.;!\n]|\b(?:but|and|so)\b)+\s*(?=[^\n]*[a-z]{3})/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  // "Thanks! - Ben", and "Opening Jan 15.": who and when.
  [/(?<=[a-z\d.!?,\n)]\s*)[\s.!,]*(?:[Tt]hanks|THANKS|[Tt]hank you|[Tt]hx|[Tt]y|[Bb]est|[Rr]egards|[Cc]heers|[Ss]alamat)\b(?: so much| a lot| again)?[\s!.,]*(?:[-–—~] ?)?[A-Z][a-z]+(?: [A-Z][a-z]*\.?)?[\s.!]*$/g, (words, at, m) => words.put(at, at + m[0].length, "")],
  [/(?<=^|[.!\n,;]\s*)(?:(?:we(?:['’]re| are)?|i['’]?m) )?(?:re-?)?opening (?:up )?(?:on |in |this |next |around )?(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?: \d{1,2}(?:st|nd|rd|th)?)?|soon|(?:the )?\d{1,2}(?:st|nd|rd|th)|\d{1,2}\/\d{1,2}|month|week)\s*(?:[.!,;\n]+\s*|$)/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  // "Morning! do u carry", "sum trash bags", "4 my restaurant".
  [/^\s*(?:(?:good )?(?:morning|afternoon|evening)|gm|yo|sup)\b[\s,.!]+(?=(?:do|can|could|need|i|we|got|have|is|are|what|how|looking|pls|please)\b)/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  [/\bsum(?= [a-z]{3})(?! (?:total|of)\b)/gi, (words, at, m) => words.put(at, at + m[0].length, "some")],
  [/\bur(?= [a-z]{3})/gi, (words, at, m) => words.put(at, at + m[0].length, "your")],
  [/ 4(?= (?:my|our|the|a|an|tomorrow|today|tonight)\b)/gi, (words, at) => words.put(at + 1, at + 2, "for")],
  // "Absolutely no straws", "no straws this round": it's a no either way.
  [/\b(?:absolutely|definitely|positively|seriously|really|honestly|obviously) (?=(?:no|not|zero)\b)/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  [/(?<=\b(?:no|no more|skip|without) (?:the )?[a-z]+(?: [a-z]+)?) (?:this (?:round|time|week|month|order|trip)|right now|for now|at all|anymore)(?=\s*(?:$|[,.;!\n]))/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  // "Running low on fish sauce, can you send 3 bottles", "the usual ramen but 2 more cases": how many of what they just named.
  [/(?:[,.;]\s*|\s+but\s+)(?:(?:can|could) (?:you|u|i|we) (?:send|get|do|bring|have)(?: me| us)? |send(?: me| us)? |need |just )?(?:about |like |maybe )?\d{1,3} (?:more )?(?:btls?|bottles?|cases?|cs|boxes|bags?|pkts?|packs?|ctns?|cartons?|dets?)(?: more)?(?=[\s.!?]*$)/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  // "2 btl soy sauce", "3 pkt napkins": how it comes, cut short.
  // "12 bx napkins", "12 boxes napkins, 6 boxes forks": how many, and the box is no part of either.
  [/(?<=(?:^|[,;\n&+]|\band )\s*\d{1,3} ?)(?:bxs?\b\.?|boxes\b(?: of\b)?)(?= [a-z])/gi, (words, at, m) => words.put(at, at + m[0].length, "cases")],
  // "Rice, non jasmine".
  [/(?<=[a-z],? (?:but )?)non(?= (?!stick|slip|skid|woven|sterile|dairy|fat|toxic|gmo|alcohol)[a-z]{3,}[\s.!]*$)/gi, (words, at, m) => words.put(at, at + m[0].length, "no")],
  // "Napkins and not just forks" is both.
  [/\b(?:and|but) not (?:just|only)(?= [a-z])/gi, (words, at, m) => words.put(at, at + m[0].length, "and")],
  [/\bset aside(?= (?:about |another )?(?:\d|(?:a|an|one|two|three|four|five|six|some|a few)\b))/gi, (words, at, m) => words.put(at, at + m[0].length, "need")],
  // Theirs are the tall ones, and nothing on the list says kitchen.
  [/\bkitchen (?=(?:trash|garbage) ?bags?\b)/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  // "Mind sending over 3 cs napkins".
  [/\b(?:(?:would|do) )?(?:(?:you|u|yall|ya|guys) )*mind sending(?: over)?(?= )/gi, (words, at, m) => words.put(at, at + m[0].length, "send")],
  [/ ?\(\s*(?:qty|quantity)\s*[:.=]?\s*(\d{1,3})\s*\)/gi, (words, at, m) => words.put(at, at + m[0].length, ` x${m[1] ?? ""}`)],
  [/(?:^|(?<=[,;\n]\s*))(?:qty|quantity)\s*[:.=]?\s*(?=\d{1,3} [a-z])/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  // "Napkins qty: 12", "foam cups quantity 4 12 oz", "napkins ea 5".
  [/(?<=[a-z\d)] )(?:qty|quantity|ea)\s*[:.=]?\s*(?=\d{1,3}\b(?! ?(?:oz|lbs?|ct|gal|kg|ml)\b))/gi, (words, at, m) => words.put(at, at + m[0].length, "x")],
  // "Need 2 napkins" is how many. "Need 2 ply napkins" isn't.
  [/(?<=\b(?:need|send|bring|order|get|want)(?: (?:me|us|about|another))? )[1-9]\d? (?=[a-z]{3})(?!(?:ply|inch(?:es)?|ounces?|pounds?|gallons?|gal|liters?|litres?|ltrs?|count|pieces?|pcs|pks?|compartments?|comp|cases?|packs?|stars?|holes?|lbs?|kgs?|gms?|box(?:es)?|bags?|btls?|bottles?|cans?|ctns?|cartons?|trays?|doz(?:en)?|rolls?|tubs?|pails?|buckets?|jars?|sacks?|flats?|pallets?|more|or|to|and|of|day|days|week|weeks|spice|minute|way)\b)/gi, (words, at, m) => words.put(at, at + m[0].length, `${m[0].trim()} cases `)],
  // "Send 4 cs noodles" asks for what "need 4 cs noodles" does.
  [/(?<=^\W*(?:(?:please|pls|can|could|you|just|so|and) )*)(?:send|bring)(?: (?:me|us))?(?= \d{1,3} ?[a-z])/gi, (words, at, m) => words.put(at, at + m[0].length, "need")],
  // "3 x calamari, 6 x sugar". "10 x 2 lb" is a pack.
  [/(?<=(?:^|[,;\n]|\band)\s*)\d{1,2} ?x (?=[a-z]{3})/gi, (words, at, m) => words.put(at, at + m[0].length, `${m[0].replace(/\D/g, "")} cases `)],
  // "Napkins 2, straws 1". "Cups 8" may be the size.
  [/(?<=(?<!\b(?:cups|bowls|lids|plates|trays|containers|bags|pans))(?<=[a-z]{3}s)) [1-9](?=\s*(?:$|[,;\n]))/gi, (words, at, m) => { if (!/\d/.test(words.text.slice(0, at).split(/[,;\n]/).at(-1) ?? "")) words.put(at, at + m[0].length, ` ${m[0].trim()} cases`); }],
  // "2 napkins, 3 forks". "5 spice" is a powder.
  [/(?<=(?:^|[,;\n]|\band)\s*)[1-9] (?=[a-z]{3,}s\b)(?!(?:ounces|pounds|gallons|liters|litres|ltrs|pieces|pcs|pks|compartments|cases|packs|stars|holes|lbs|kgs|gms|boxes|bags|btls|bottles|cans|ctns|cartons|trays|rolls|tubs|pails|buckets|jars|sacks|flats|pallets|days|weeks|spices|minutes|ways|dozens?|inches|counts|cups|is|less|this)\b)/gi, (words, at, m) => words.put(at, at + m[0].length, `${m[0].trim()} cases `)],
  // "Shrimp 31/40 x6", "foam cups 12 oz x4".
  [/(?<=\d(?:\/\d{1,3}| ?(?:oz|lbs?|gal|ct|count))) x\d{1,3}(?=\s*(?:$|[,;\n]))/gi, (words, at, m) => { if (/[,;\n]/.test(words.text) || (words.text.match(/\bx ?\d{1,3}\b/gi) ?? []).length === 1) words.put(at, at + m[0].length, ` ${m[0].replace(/\D/g, "")} cases`); }],
  [/(?<=[a-z\d)] )x ?\d{1,3} (?=\d+(?:\.\d+)?[ -]?(?:oz|lbs?|gal|ml|kg)\b)/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  // "Half gallon", "½ gallon" and "1/2 gal" are one size, and never a gallon.
  [/(?<!\d[ -]?)(?<![\d/])(?:1\/2|½|half(?: a)?)[ -]?(?:gallons?|gal)\b\.?/gi, (words, at, m) => words.put(at, at + m[0].length, "64 oz")],
  // "Vinegar, no gallon jugs".
  [/(?<=\b(?:no|not|without|w\/o|skip) (?:(?:any|the|a|in) )*)(?:gallon|gal)s?(?: (?:jugs?|cartons?|bottles?|sizes?|packs?|containers?|ones?|cans?|jars?|tubs?|boxes))?(?=\s*(?:$|[,;.\n!?)]|\b(?:and|or|please|pls)\b))/gi, (words, at, m) => words.put(at, at + m[0].length, "1 gallon")],
  // "Napkins if you have it", "rice if available".
  [/(?<=[a-z\d)]),? (?:only )?if (?:(?:you|u|ya|yall)(?: guys)? (?:still )?(?:have|got|carry|sell)(?: (?:it|them|any|some|that|those))?(?: (?:in stock|left))?|(?:it['’]?s |they['’]?re |its )?(?:available|in stock))(?=\s*(?:$|[,;.\n!?)]|\b(?:please|pls|thanks?)\b))/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  // "Rice and vinegar" is two things, and rice vinegar is one.
  [/(?<=\brice) (?:and|&|n|\+)(?= vinegar\b)/gi, (words, at, m) => words.put(at, at + m[0].length, ",")],
  // "Foam cups 12z".
  [/(?<=\b\d{1,3}(?:\.\d+)?) ?z(?![a-z\d])/gi, (words, at, m) => words.put(at, at + m[0].length, " oz")],
  [/(?<=[a-z] )(?<!\ball of it\b[^,;.\n]*)cept(?= [a-z])/gi, (words, at, m) => words.put(at, at + m[0].length, "except")],
  // "Can you drop 5 cases napkins tomorrow": it's a delivery.
  [/(?<=\b(?:can|could|will|would|please|pls) (?:(?:you|u|yall|ya|guys|please|pls) )*)drop(?: off| by| us| me)*(?= (?:about |like |another )?(?:\d|(?:a|an|one|two|three|four|five|six|some|a few|a couple)\b)(?!.*\b(?:from|off) (?:my|our|the|this|that)\b).*\b(?:today|tonight|tomorrow|asap|this (?:week|morning|afternoon)|next week|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:by|at|before|around) \d)\b)/gi, (words, at, m) => words.put(at, at + m[0].length, "send")],
  [/(?<=(?:^|[\d\s,;])\d* ?)(?<![a-z])btls?\b\.?/gi, (words, at, m) => words.put(at, at + m[0].length, /s\.?$/i.test(m[0]) ? "bottles" : "bottle")],
  [/(?<=\d ?)(?:pkts?|dets?)\b\.?/gi, (words, at, m) => words.put(at, at + m[0].length, "cs")],
  [/(?<=[a-z]{3}[^,;\n]*) (?:pkts?|dets?)\b\.?|\b(?:pkts?|dets?)\b\.? (?:of )?(?=[a-z]{3})/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  // "Asap or no deal" is an order in a hurry.
  [/,? (?:or|else) (?:(?:it['’]?s |its )?no deal|nothing(?: else)?|forget (?:it|about it))(?=[\s.!]*$)/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  // "Not looking for a quote, just need to know if you sell oxtail": what the message isn't.
  [/(?:^|[,.;!\n]|\b(?:but|and)\b)\s*(?:(?:i|we|this|just|really|it)(?:['’]?(?:m|re|s)| am| are| is)? )*(?:not (?:(?:looking|asking|shopping|here) for|after|needing|requesting) (?:a |any |the )?(?:quotes?|prices?|pricing|estimates?)|(?:do not|don['’]?t) need (?:a |any |the )?(?:quotes?|prices?|pricing|estimates?)|no (?:quotes?|prices?|pricing) (?:needed|necessary|required)|not (?:ordering|buying|placing an order|ready to order)|not an order)(?: (?:yet|today|now|right now|just yet|or anything))*\s*(?=$|[,.;!?\n]|\b(?:but|just)\b)/gi, (words, at, m) => { if (QUESTION.test(words.text.replace(m[0], ""))) { const lead = at === 0 ? (words.text.slice(m[0].length).match(/^[\s,.;!]+/)?.[0].length ?? 0) : 0; words.put(at, at + m[0].length + lead, ""); } }],
  // "Grand opening friday need ice cream": what it's for.
  [/(?:\b(?:for|have|having) )?(?:\b(?:my|our|a|the) )?\b(?:grand|soft) (?:re-?)?opening\b(?:[ ,]+(?:is|on|this|next|for|party|day|event|today|tomorrow|tonight|weekend|week|coming(?: up)?|(?:mon|tues?|wed|thu|fri|sat|sun)[a-z]*|in|so|and)\b)*[\s,.:;!-]*(?=[^\n]*[a-z]{3})/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  [/\bhook (?:me|us) up (?:with|w)(?= )/gi, (words, at, m) => words.put(at, at + m[0].length, "send me")],
  [/\bby the (?:piece|case|pound|lb|box|each)(?: or (?:by )?(?:the )?(?:whole |full )?(?:case|box|piece|pound|lb))?(?: (?:for|of|on))?(?= )/gi, (words, at, m) => words.put(at, at + m[0].length, "")],
  [/(?<=[a-z]{3}) n (?=[a-z]{2}|\d)/gi, (words, at, m) => words.put(at, at + m[0].length, " and ")],
  [/(?<=[a-z]{3}) w (?=[a-z]{3})/gi, (words, at, m) => words.put(at, at + m[0].length, " with ")],
  [/\b(?:bacon,? (?:layout|lay[- ]?out|lay[- ]?flat|laid[- ]?out)|(?:layout|lay[- ]?out|lay[- ]?flat|laid[- ]?out) bacon)\b/gi, (words, at, m) => words.put(at, at + m[0].length, "sliced bacon")],
];

const listOf = (one: string, what: string) => new RegExp(`(?<![a-z] (?:with|in) )\\b(?<list>${one}(?:, ?${one})*),? ?(?:and|or|&|n) ${one} (?<what>${what})\\b`, "gi");
const FLAVORS = listOf("(?:apple|orange|cranberry|grape|grapefruit|pineapple|mango|guava|tomato|lemon|lime|peach|pear|cherry|strawberry|calamansi|prune|coconut)", "juices?");
const SORTS = listOf("(?:paper|plastic|foam|clear|small|medium|large|jumbo|dinner|cocktail|lunch|beverage|latex|vinyl|nitrile)", "napkins?|cups?|gloves?|plates?|containers?|trays?|lids?|bags?|straws?|bowls?");
/** Where that last word goes, the last place first. */
const sharedLast = (text: string) => [FLAVORS, SORTS].flatMap((said, i) => [...text.matchAll(said)].flatMap((m) => {
  const { list = "", what = "" } = m.groups ?? {};
  const from = m.index + m[0].indexOf(list);
  return /\b(?:no|not|without|except|minus|skip)\b[^.;\n]*$/i.test(text.slice(0, from)) ? [] : [...list.matchAll(/[a-z]+/gi)].map((one) => ({ at: from + one.index + one[0].length, word: i === 0 ? "juice" : what }));
})).sort((a, b) => b.at - a.at);
const QUESTION = /\b(?:sell|have|carry|stock|know if|wondering|looking for|got any)\b/i;
/** "Shrimp and squid, both frozen": it's said of every item before it, and is none of its own. */
const OF_THEM_ALL = /[\s,;:.(–—-]+(?:and |but |with )?(?:(?:both|all|everything|all (?:of )?(?:it|them|those|these|\d+|two|three|four|five)|both of (?:them|those|these))(?: (?:should|must|has to|have to|needs? to) be| (?:in|as|is|are))?|each) (?<how>frozen|fresh|canned|dry|dried|raw|cooked|sliced|whole|boneless|skinless|peeled|headless|large|medium|small|jumbo|in (?:cases|bulk|bags|boxes|cans)|bulk|by the case|cases?|(?<!\beach )cs)(?: (?:ones?|only))?(?:[\s,]+(?:please|pls|thanks|(?:for|by|on) )?(?:today|tomorrow|tonight|asap|please|pls|thanks|this week|next week|(?:mon|tues?|wed|thu|fri|sat|sun)[a-z]*))?[\s.!)]*$/i;

/** What they asked for in the words the list can be searched by, the kinds of it they said no to, and how they'd like it. */
function reworded(typed: string, pages: Book): { words: Reworded; again: Again | null; wish: string } {
  const words = new Reworded(typed);
  // Kosher salt is a salt.
  if (ABOUT_THEM.test(typed.toLowerCase().replace(/\bkosher (?=salt|pickle|dill)/g, ""))) return { words, again: null, wish: "" };
  for (const [said, make] of REWORDS) {
    // WHIP N TOP is a brand.
    if (said.source.includes(" n ") && (heldNames(typed, pages).some((name) => / n /.test(name)) || pages.every.some((l) => / N /.test(l.brand) && typed.toLowerCase().includes(l.brand.toLowerCase())))) continue;
    for (const m of [...words.text.matchAll(said)].reverse()) make(words, m.index, m);
  }
  // "A case each of apple, orange and cranberry juice", "paper, plastic and foam cups": the last word is every one's.
  for (const { at, word } of sharedLast(words.text)) words.put(at, at, ` ${word}`);
  const all = words.text.match(OF_THEM_ALL);
  if (all?.groups?.how && all.index && lookUp(pages.every, pages, hear(words.text).core, false)?.exact !== true) {
    const how = /^(?:in|by|cs|cases?|bulk)\b/i.test(all.groups.how) ? "" : `${all.groups.how.toLowerCase()} `;
    words.put(all.index, words.text.length, "");
    let at = words.text.length;
    if (how) for (const item of splitOrder(words.text).reverse()) {
      at = words.text.lastIndexOf(item, at);
      if (at < 0) break;
      const first = at + (item.match(/^\W*(?:(?:and|plus|need|want|send|get|order|i|we|me|us|do|you|have|some|any|the|of|can|\d+|cases?|cs|bags?|box(?:es)?|lbs?)\b\W*)*/i)?.[0].length ?? 0);
      // Napkins don't come frozen, and nobody means they should.
      const its = lookUp(pages.every, pages, hear(item).core, false)?.found ?? [];
      if (its.length > 0 && !(its.every((l) => l.id.startsWith("nonfood")) && /frozen|fresh|canned|raw|cooked|dry|dried/.test(how)) && !saysNo(item)) words.put(first, first, how);
    }
  }
  // Beside a plus, a dash takes away. The one printed in THAI MILK TEA - FREZFILL doesn't.
  if (/\+/.test(words.text) && / - /.test(words.text))
    for (const name of new Set(pages.every.map((l) => l.description.toLowerCase()).filter((name) => / - [a-z]/.test(name))))
      for (let at = words.text.toLowerCase().indexOf(name); at >= 0; at = words.text.toLowerCase().indexOf(name, at + 1))
        for (const dash of [...name.matchAll(/ - /g)].reverse()) words.put(at + dash.index, at + dash.index + 3, " ");
  // "Napkins forks and plates" is three things. "Hot dogs buns" would be one if any line printed both.
  for (const m of [...words.text.matchAll(/\b([a-z]{3,}s) ([a-z]{3,}s)(?= and [a-z]|, )/gi)].reverse()) {
    const [one, two] = [m[1], m[2]].map((w) => (w && thingsIn(w).length > 0 ? lookUp(pages.every, pages, hear(w).core, false) : null));
    const both = one?.found.filter((l) => two?.found.includes(l)).length ?? 0;
    if (one?.exact && two?.exact && both === 0 && !/\b(?:no|not|without|or)\b[^,;\n]*$/i.test(words.text.slice(0, m.index))) words.put(m.index + (m[1]?.length ?? 0), m.index + (m[1]?.length ?? 0), ",");
  }
  // "For our school lunch: milk, apples": what it's for, and then the list.
  const lead = words.text.match(/^([^,;:\n\d]{3,60}):(?=\s*[a-z\d])/i)?.[1];
  if (lead && !lookUp(pages.every, pages, hear(lead).core, false)?.exact && !saysNo(lead)) words.put(lead.length, lead.length + 1, ",");
  // "Need: rice, eggs. Don't need: milk": they have enough of it, so it's off the order, and it's no allergy.
  const enough: Again["refused"] = [];
  for (const m of [...words.text.matchAll(/(?:^|[.;\n!]\s*|,\s*)(?:do(?:n['’]?t| not) (?:need|want|send|include)|not needed|skip|leave out)\s*:\s*([^.;\n]+)/gi)].reverse()) {
    for (const said of (m[1] ?? "").split(/,|\band\b|\bor\b|&/)) if (thingsIn(said).length > 0) enough.push({ noun: "", kind: said.trim().toLowerCase(), said: `don’t need: ${said.trim()}` });
    words.put(m.index, m.index + m[0].length, "");
  }
  const brandTo = (text: string) => brandAt(text, pages)?.end ?? 0;
  const read = saidAgain(words, {
    brandTo,
    onlyHow: (w) => HOW.has(w) || FILLER.has(w) || CARTON.has(w) || isEveryday(w),
    linesFor: (text) => lookUp(pages.every, pages, hear(withoutMany(withoutDate(text).replace(HOW_MANY, " "))).core, false)?.found ?? [],
    numbersIn: (text) => (text.match(/(?<!\d)\d{5,6}(?!\d)/g) ?? []).flatMap((n) => numbered(pages.every, n)?.found ?? []).map((l) => l.description).join(" "),
    under: (wanted, phrase) => GROUPS.some(([group, inIt]) => wanted.some((w) => group.test(w)) && inIt.test(phrase)),
    onOne: (noun, kind) => wholeIs(noun, kind, pages) !== null,
    mayHurt: (w) => MAY_BE_ALLERGY.test(w),
  });
  const again: Again | null = enough.length > 0 ? { refused: [...enough, ...(read?.refused ?? [])], either: read?.either ?? [], beside: read?.beside ?? new Map() } : read;
  // "Prefer boneless, no skin please" is about every meat in the order.
  let wish = "";
  const out = [...words.text.matchAll(WISH)];
  if (out.length > 0 && /[a-z]{3}/i.test(words.text.replace(WISH, " ").replace(CUT_CLAUSE, " "))) {
    for (const said of [WISH, CUT_CLAUSE])
      for (const m of [...words.text.matchAll(said)].reverse()) {
        wish += ` ${m[0].replace(/^.*?\b(?=boneless|skinless|headless|shelled|unpeeled|peeled|head|shell|tail|skin|bone|no |without )/is, "").replace(/[,;:.()]/g, " ")}`;
        words.put(m.index, m.index + m[0].length, "");
      }
  }
  return { words, again, wish };
}

/** "Poultry except turkey", "seafood no salmon no squid": which of them. */
const GROUPS: [group: RegExp, inIt: RegExp][] = [
  [/^(?:poultry|bird)$/, /^(?:chickens?|turkeys?|ducks?|ducklings?|cornish(?: game)?(?: hens?)?|hens?)$/],
  [/^(?:seafood|shellfish)$/, /^(?:fish|salmon|tuna|tilapia|mackerel|milkfish|bangus|cod|squids?|calamari|octopus|tako|shrimps?|prawns?|crabs?|lobsters?|clams?|mussels?|oysters?|scallops?|eel|unagi|snapper|swai|mahi(?: mahi)?|sardines?|imitation crab|surimi)$/],
];
/** Whether a line prints a word, or something the word covers. */
const printsWord = (l: Line, w: string) => { const r = readLine(l); return r.words.has(w) || r.raw.has(w) || r.heads.has(w) || r.brand.has(w) || alsoCalled(l.description).includes(w) || new RegExp(`\\b${w.replace(/[^a-z\d]/g, "")}`, "i").test(l.description); };
const PART_SAID = /\b(heads?|shells?|tails?|skins?|rinds?|bones?)[- ]?(on|off|in|less)\b|\b(boneless|skinless|headless|peeled)\b/g;
/** The lines that are all of what was refused: "dinner" and "napkin", "skin-on" and "breast". Null when none is, or it can't be told. */
function wholeIs(noun: string, kind: string, pages: Book): Is | null {
  const names = noun.split(" ").filter(Boolean);
  const cuts = [...kind.matchAll(PART_SAID)].map(([cut]) => CUT_OUT.find(([said]) => said.test(cut))?.[1]).filter((cut) => cut !== undefined);
  const liquid = kind.match(/^in (?:the )?(?:[a-z]+ )?(water|oil|brine|syrup|juice|vinegar|sauce)$/)?.[1];
  const rest = liquid ? "" : kind.replace(PART_SAID, " ").replace(/\s+/g, " ").trim();
  const is = rest ? whichAre(rest, pages) : null;
  if (is === UNREAD || is === NOT_LISTED) return null;
  const also = SAME_AS.find(([said]) => said.test(rest))?.[1];
  const theirs: Is = (l) => names.every((w) => printsWord(l, w)) && cuts.every((cut) => cut.test(l.description)) && (!liquid || new RegExp(`\\bIN (?:[A-Z]+ )?${liquid.toUpperCase()}\\b`).test(l.description)) && (!is || is(l) || !!also?.test(l.description) || rest.split(" ").every((w) => new RegExp(`\\b${single(w).replace(/[^a-z\d]/g, "")}`, "i").test(`${l.brand} ${l.description}`)));
  if ((cuts.length > 0 || liquid || rest) && pages.every.some(theirs)) return theirs;
  // "Cooking oil, not peanut oil": there's peanut butter on the list and no peanut oil, so only a blend that doesn't say could be one.
  const known = rest.split(" ").every((w) => pages.words.get(single(w))?.food && !HOW.has(single(w)) && !VAGUE.has(single(w)) && !isEveryday(w));
  return rest && names.length > 0 && cuts.length === 0 && known ? (l) => names.every((w) => printsWord(l, w)) && /\b(?:BLEND|MIXED|ASSORTED)\b/.test(l.description) : null;
}

/** Takes the lines out of an answer, wherever they are in it, and says so when that leaves nothing. */
function lessLines(found: Found, is: Is): Found {
  const keep = (l: Line) => !is(l);
  const lines = found.lines.filter(keep);
  const fewer = lines.length < found.lines.length;
  return {
    ...found,
    no: true,
    lines,
    close: found.close.filter(keep),
    kind: !fewer ? found.kind : lines.length === 0 ? "unsure" : "closest",
    ...(fewer && lines.length === 0 && found.kind === "all" ? { gone: { name: "" } } : {}),
    parts: found.parts.map((p) => {
      const left = p.lines.filter(keep);
      if (left.length === p.lines.length) return p;
      return { ...p, lines: left, kind: left.length > 0 ? ("closest" as const) : ("unsure" as const), ...(left.length === 0 && p.kind === "all" ? { gone: { name: p.name } } : {}) };
    }),
  };
}

/** "Napkins, no dinner napkins": the kinds they don't want go, and one that can't be told holds back what it's a kind of. */
function leftOutKinds(found: Found, again: Again | null, pages: Book): Found {
  if (!again) return found;
  let left: Found = { ...found, no: true };
  // A mix of seafood isn't sure to have none of it.
  if (again.refused.some((r) => !r.noun && GROUPS[1]?.[1].test(r.kind))) left = lessLines(left, (l) => /MIX|SEAFOOD|SURIMI|IMI?T|SHUMAI|SHAOMAI|GYOZA|DUMPLING|BALL|PASTE/.test(l.description));
  const holds: { is: Is; said: string }[] = [];
  for (const { noun, kind, said } of again.refused) {
    const names = noun.split(" ").filter(Boolean);
    const is = names.length > 0 ? wholeIs(noun, kind, pages) : wholeIs("", kind, pages);
    if (!is) {
      if (names.length > 0) holds.push({ is: (l) => names.every((w) => printsWord(l, w)), said: said || again.refused.find((r) => r.said)?.said || kind });
      continue;
    }
    left = lessLines(left, is);
    const words = said || again.refused.find((r) => r.said)?.said || "";
    if (words && !left.leftOut.includes(words)) left = { ...left, leftOut: [...left.leftOut, words] };
  }
  for (const { noun, kind, said } of again.either) {
    const is = wholeIs(noun, kind, pages) ?? ((l: Line) => thingsIn(kind).every((w) => printsWord(l, w)));
    holds.push({ is, said });
  }
  const [first] = holds;
  if (!first) return left;
  const held = (lines: Line[]) => holds.some(({ is }) => lines.some(is));
  const unclear = { unclear: first.said, leftOut: [] };
  if (left.parts.length === 0) return held(left.lines) || held(left.close) ? { ...left, ...unclear, kind: "unsure", lines: [], close: [], missed: undefined, gone: undefined } : { ...left, unclear: first.said };
  return { ...left, ...unclear, parts: left.parts.map((p) => (held(p.lines) ? { ...p, kind: "unsure" as const, lines: [], missed: undefined, gone: undefined } : p)) };
}

/** "Prefer boneless, no skin": of every meat shown, the lines that print it, and never one that prints the other. */
function wished(found: Found, wish: string): Found {
  if (!wish) return found;
  const isnt = opposites(wish);
  const marks = asTyped(wish).match(/\b1[a-z]+\b/g) ?? [];
  const pick = (lines: Line[]): Line[] => {
    const has = (l: Line, mark: string) => readLine(l).marks.has(mark);
    if (!lines.some((l) => [...isnt, ...marks].some((mark) => has(l, mark)))) return lines;
    const left = lines.filter((l) => !isnt.some((mark) => has(l, mark)));
    const every = left.filter((l) => marks.every((mark) => has(l, mark)));
    return every.length > 0 ? every : left;
  };
  const lines = pick(found.lines);
  return { ...found, lines, close: pick(found.close), kind: lines.length < found.lines.length ? (lines.length > 0 ? "closest" : "unsure") : found.kind, parts: found.parts.map((p) => { const left = pick(p.lines); return left.length === p.lines.length ? p : { ...p, lines: left, kind: left.length > 0 ? ("closest" as const) : ("unsure" as const) }; }) };
}

const IN_A_MIX: [mix: RegExp, inIt: RegExp][] = [
  [/^FROZEN VEG .*\b(?:MIXED|ORIENTAL|ITALIAN|BLEND)\b|\bVEGETABLES? COCKTAIL|\bMIXED VEG|\bSTIR FRY/, /^(?:pea|snowpea|corn|carrot|broccoli|cauliflower|bean|greenbean|limabean|okra|spinach|edamame|soybean|pepper|onion|mushroom|zucchini|squash|celery|cabbage|sprout|chestnut|bamboo|potato|tomato|eggplant|asparagus|kale|leek|radish|turnip|beet|artichoke|garlic|ginger|taro|yam)$/],
  [/\bFRUIT (?:COCKTAIL|BLEND|MIX)|MIXED FRUIT|^FROZEN FRUIT.*(?:MIX|BLEND)|ASSORTED JAM/, /^(?:pineapple|peach|pear|grape|cherry|strawberry|blueberry|raspberry|blackberry|cranberry|berry|mango|papaya|apple|orange|banana|melon|watermelon|cantaloupe|honeydew|kiwi|guava|lychee|plum|apricot|coconut|citrus|lemon|lime|grapefruit|raisin)$/],
  [/\bNUTS? MIX|\bMIXED NUTS?|\bTRAIL MIX|ORIGINAL MIX COOKIES|ASSORTED/, /^(?:nut|peanut|almond|walnut|pecan|cashew|macadamia|hazelnut|pistachio|chestnut|raisin)$/],
];
/** "Frozen vegetables, no peas": MIXED VEGETABLES doesn't print what's in it, so nobody can say from here which have none. */
function withoutMixes(found: Found, typed: string, pages: Book, drop = false): Found {
  const shown = [...found.lines, ...found.close, ...found.parts.flatMap((p) => p.lines)];
  const mixed = IN_A_MIX.filter(([mix]) => shown.some((l) => mix.test(l.description)));
  if (mixed.length === 0) return found;
  const lower = typed.toLowerCase().replace(/[’‘`]/g, "'");
  const noes = saidNoes(lower, pages);
  const out = noes.map((n, i) => { const until = noes[i + 1]?.from ?? lower.length; const list = lower.slice(n.to, until).match(/^(?:,? *(?:or|nor|and|&|\/|,) *(?!\d)[a-z]+(?: [a-z]+)?(?= *(?:$|[,;.!?\n]| (?:or|nor|and|please))))*/)?.[0] ?? ""; const its = thingsIn(lower.slice(n.at, n.to)); return { said: typed.slice(n.at, n.to).trim(), words: IN_A_MIX.some(([, inIt]) => inIt.test(its.at(-1) ?? "")) ? [...its, ...thingsIn(list)] : [] }; });
  const hidden = (l: Line) => mixed.find(([mix]) => mix.test(l.description))?.[1];
  const about = (l: Line) => { const inIt = hidden(l); return inIt ? out.find((o) => o.words.some((w) => inIt.test(w))) : undefined; };
  const first = shown.map(about).find((o) => o);
  if (!first) return found;
  // With what they said no to already off, the mixes go with it, and every line left prints what it is.
  if (drop) { const left = lessLines(found, (l) => !!about(l)); return cameToNothing(left) ? { ...left, leftOut: [] } : left; }
  const at = typed.indexOf(first.said);
  const no = noes.find((n) => typed.slice(n.at, n.to).trim() === first.said);
  const unclear = at < 0 || !no ? first.said : typed.slice(no.from, no.to).replace(/^[\s,;:.(–—-]+|\s+$/g, "").replace(/^(?:and|but) /i, "");
  const holds = (lines: Line[]) => lines.some((l) => about(l));
  if (found.parts.length === 0) return { ...found, kind: "unsure", lines: [], close: [], missed: undefined, leftOut: [], no: true, unclear };
  return { ...found, no: true, unclear, leftOut: found.leftOut.filter((said) => !said.includes(first.said)), parts: found.parts.map((p) => (holds(p.lines) ? { ...p, kind: "unsure" as const, lines: [], missed: undefined } : p)) };
}

const LATEX = /LATEX|RUBBER/;
const OTHER_STUFF = /\b(nitrile?|nytrile|vinyl|vynil|plastic|poly(?:ethylene|vinyl)?|pvc|neoprene|cotton|cloth)\b/i;
/** Latex can hurt someone. Asked for another material, or for none of it, only a glove that prints as much is ever offered. */
function safeGloves(found: Found, typed: string): Found {
  const isGlove = (l: Line) => /GLOVE/.test(l.description);
  const shown = [...found.lines, ...found.close, ...found.parts.flatMap((p) => p.lines)];
  if (!shown.some(isGlove)) return found;
  const none = /\b(?:no|not|non|without|w\/o|minus|except|avoid|skip|never|don'?t (?:want|need|like|use)|other than|but|nothing with|anything but|besides)[ -](?:[a-z]+ ){0,2}?(?:latex|rubber)|\b(?:latex|rubber)[- ]?(?:free|less|allerg\w*)|allerg\w* (?:to|of) (?:latex|rubber)/i.test(typed.replace(/[’‘]/g, "'"));
  const kept = (lines: Line[], said: string): Line[] => {
    const other = said.match(OTHER_STUFF)?.[1]?.toUpperCase().slice(0, 4).replace("NYTR", "NITR").replace("VYNI", "VINY");
    if (!none && !other) return lines;
    return lines.filter((l) => !isGlove(l) || (!LATEX.test(l.description) && (other ? l.description.includes(other) : /LATEX[- ]FREE|NITRILE|VINYL/.test(l.description))));
  };
  const lines = kept(found.lines, typed);
  const less = lines.length < found.lines.length;
  const parts = found.parts.map((p) => {
    const left = kept(p.lines, p.typed);
    return left.length === p.lines.length ? p : { ...p, lines: left, missed: undefined, kind: left.length > 0 ? ("closest" as const) : none ? ("unsure" as const) : ("none" as const) };
  });
  return { ...found, lines, close: kept(found.close, typed), parts, ...(less && lines.length === 0 ? { kind: none ? ("unsure" as const) : ("none" as const), missed: undefined, gone: undefined } : {}), leftOut: none ? found.leftOut.filter((said) => !/latex|rubber/i.test(said)) : found.leftOut };
}

/** "No peanuts" may be an allergy, and gets the sentence for one. "No chicken wings" is which chicken. */
const hurts = (phrase: string) => { const [one, ...more] = thingsIn(phrase); return !!one && more.length === 0 && MAY_BE_ALLERGY.test(one); };

/** When nothing can be shown for one no, that no is named once, over all of it. */
function whatIsUnclear(found: Found, typed: string, pages: Book): Found {
  if (found.unclear || found.guess || found.kind !== "order" || found.gone || found.parts.some((p) => p.lines.length > 0 || p.cant || p.gone)) return found;
  const lower = typed.toLowerCase().replace(/[’‘`]/g, "'");
  if (lower.length !== typed.length || ABOUT_THEM.test(lower)) return found;
  const noes = saidNoes(lower, pages);
  const [only] = noes;
  if (!only || noes.length > 1 || hurts(lower.slice(only.at, only.to)) || !thingsIn(lower.slice(only.at, only.to)).some((w) => pages.words.has(w))) return found;
  // "The imitation stuff is a no from us" is said whole.
  const from = /^(?:from|for|on|with) /.test(lower.slice(only.at)) ? Math.max(0, ...[",", ";", "\n", ". "].map((mark) => lower.lastIndexOf(mark, only.from) + 1)) : only.from;
  return { ...found, unclear: typed.slice(from, only.to).replace(/^[\s,;:.(–—-]+|\s+$/g, "").replace(/^(?:and|but) /i, "") };
}

/** Nothing around it but how many, or asking for it. */
const ONLY_NUMBER = /^\W*(?:(?:(?:hi|hello|hey|please|pls|plz|also|and|then|just|need|want|send|order|add|get|give|bring|me|us|we|i|can|could|you|u|item|items|number|no|num|sku|code|of|for|the|x|cs|case|cases|box|boxes|bag|bags|ea|each|pcs?|ct)\b\.?|#|x?\d{1,3} ?x?(?= |$)|[:.()-])\s*)*(\d{3}[ -]?\d{3}|\d{5,6})(?:\s*(?:x|-|:|,|\()?\s*(?:\d{1,3} ?x?|x ?\d{1,3}|(?:cs|cases?|box(?:es)?|bags?|ea|each|pcs?|please|pls|plz|thanks|asap|today|tomorrow|too|also)\b)\)?)*\W*$/i;
/** "Shellfish" and "dairy" are more lines than print the word. */
const WIDER: [RegExp, RegExp][] = [
  [/^(?:shellfish|crustaceans?)$/, /SHRIMP|PRAWN|CRAB|LOBSTER|CLAM|MUSSEL|OYSTER|SCALLOP|SQUID|OCTOPUS/], [/^(?:sea ?food|fish)$/, /FISH|SHRIMP|PRAWN|CRAB|LOBSTER|CLAM|MUSSEL|OYSTER|SCALLOP|SQUID|OCTOPUS|TUNA|SALMON|MACKEREL|SARDINE|EEL|ANCHOV|BONITO|SURIMI/],
  [/^(?:dairy|milk)$/, /MILK|CHEESE|BUTTER|CREAM|YOGURT/], [/^(?:meat|animal)$/, /BEEF|PORK|CHICKEN|TURKEY|DUCK|LAMB|VEAL|HAM|BACON|SAUSAGE|FRANK/], [/^(?:poultry|bird)$/, /CHICKEN|TURKEY|DUCK|CORNISH/],
];
/** "Gluten free 961620" asks about it, as "is 961620 gluten free?" does. */
const CLAIMED = /\b(?:gluten|sugar|dairy|nut|peanut|egg|soy|msg|fat|lactose|shellfish|crustaceans?|sea ?food|fish|shrimp|crab|pork|beef|chicken|poultry|meat|milk|sodium|salt|wheat)[- ]?free\b|\b(?:halal|kosher|vegan|vegetarian|organic|gf)\b/g;
/** An item number by itself always brings up its line, whatever else is said. Only a no to that very line keeps it back. */
function withNumbers(found: Found, typed: string, pages: Book): Found {
  if (!/\d{3}[ -]?\d{2,3}/.test(typed)) return found;
  const lower = typed.toLowerCase().replace(/[’‘`]/g, "'");
  if (lower.length !== typed.length || ABOUT_THEM.test(lower.replace(CLAIMED, " "))) return found;
  const free = (lower.match(CLAIMED) ?? []).map((said) => said.replace(/[- ]?free$/, ""));
  // "928391, lamb free": whatever is free, a line that prints it isn't.
  for (const [, said = ""] of lower.matchAll(/\b([a-z]{3,})[- ]free\b/g)) if (pages.words.has(single(said))) free.push(single(said));
  const shown = new Set(found.guess ? [] : [...found.lines, ...found.parts.flatMap((p) => p.lines)]);
  const noes = saidNoes(lower, pages);
  const pieces = [...lower.matchAll(/(?:(?!\s\/\s|\s(?:and|plus|&)\s)[^,;\n])+/g)].map((m) => ({ at: m.index, text: m[0], number: joinNumber(m[0].replace(CLAIMED, " ")).match(ONLY_NUMBER)?.[1]?.replace(/\D/g, "") }));
  const theirs = new Map<string, Line[]>();
  for (const { at, text, number } of pieces) {
    // "No 961620" alone may be short for number. With more beside it, it's a no.
    if (!number || (pieces.length > 1 && /(?<!\b(?:items?|part|sku|code) )\bno (?=\d{5,6}|\d{3}[ -]\d{3})/.test(text))) continue;
    const before = lower.slice(0, at);
    // "Leave out 961620 and 941620", "not 961620, 941620".
    if (/\b(?:no|not|without|skip|except|minus|omit|cancel|remove|return(?:ing)?|leave out|don'?t (?:send|want|need|give)|do not (?:send|want|need|give)) (?:the |items? |numbers? |# ?)*(?:[\d\s,#&/-]|\band\b|\bor\b)*$/.test(before)) continue;
    const lines = (numbered(pages.every, number)?.found ?? []).filter((l) => l.itemNumber === number || Number(l.itemNumber) === Number(number));
    const refused = (l: Line) => free.some((w) => (WIDER.find(([said]) => said.test(w))?.[1] ?? new RegExp(`\\b${w}`, "i")).test(l.description)) || noes.some((n) => { const phrase = lower.slice(n.at, n.to).trim(); const wide = WIDER.find(([said]) => said.test(phrase))?.[1]; if (wide) return wide.test(l.description); const is = whichAre(phrase, pages); return thingsIn(phrase).length > 0 && (is !== UNREAD && is !== NOT_LISTED ? is(l) : false); });
    const left = lines.filter((l) => !shown.has(l) && !refused(l));
    if (left.length > 0) theirs.set(typed.slice(at, at + text.length).trim(), left);
  }
  if (theirs.size === 0) return found;
  const refusal = (c: Clause) => !!c.refusal || /^\W*(?:(?:and|but|please) )*(?:no|not|nor|without|minus|except|don'?t|do not|never|skip)\b/i.test(c.typed);
  const clauses = clausesOf(typed.trim(), pages).filter((c) => !refusal(c));
  const mine = (text: string) => [...theirs].find(([said]) => said === text.trim() || text.includes(said) || said.includes(text.trim()))?.[1];
  const things = clauses.filter((c) => !c.note || mine(c.typed));
  const diet = free.length > 0 || needOf(typed.trim(), pages)?.diet;
  const no = noes.find((n) => needOf(`no ${lower.slice(n.at, n.to).trim()}`, pages) !== null);
  const unclear = diet && no && !hurts(lower.slice(no.at, no.to)) ? typed.slice(no.from, no.to).replace(/^[\s,;:.(–—-]+|\s+$/g, "").replace(/^(?:and|but) /i, "") : undefined;
  if (things.length < 2) return { ...NOTHING, facts: found.facts, to: found.to, no: found.no, kind: diet ? "unsure" : "all", lines: [...theirs.values()].flat(), unclear };
  const parts = things.map((c): OrderPart => {
    const lines = mine(c.typed);
    if (lines) return { typed: c.typed, name: c.name, kind: "all", lines };
    const as = found.guess ? undefined : found.parts.find((p) => p.typed === c.typed);
    return as ?? { typed: c.typed, name: c.name, kind: "unsure", lines: [] };
  });
  return { ...found, guess: false, kind: "order", lines: [], close: [], missed: undefined, parts, unclear };
}

/** How many lines the last look has taken off a page. The checks read it, and it should stay at none. */
export const caught = { lines: 0, on: new Set<string>() };
/**
 * The last thing before a page is drawn. It knows nothing of how a line got there: it reads what was typed once more,
 * and a line that prints the whole of something after a no doesn't go on.
 */
function lastLook(found: Found, typed: string, pages: Book): Found {
  const lower = typed.toLowerCase().replace(/[’‘`]/g, "'");
  const phrases = saidNoes(lower, pages).map((n) => lower.slice(n.at, n.to).trim());
  if (phrases.length === 0) return found;
  const alone = found.parts.length === 0;
  const bans = phrases.flatMap((phrase): Is[] => {
    const cuts = [...phrase.matchAll(PART_SAID)].map(([cut]) => CUT_OUT.find(([said]) => said.test(cut))?.[1]).filter((cut) => cut !== undefined);
    const words = thingsIn(phrase.replace(PART_SAID, " "));
    if (words.length + cuts.length < 2 && !(alone && cuts.length > 0)) return [];
    if (/\d/.test(phrase) || words.length > 5) return [];
    const liquid = phrase.match(/\bin (?:the )?(?:[a-z]+ )?(water|oil|brine|syrup|juice|vinegar|sauce)\b/)?.[1];
    const each = words.filter((w) => w !== liquid).map((w) => new RegExp(`\\b${w.replace(/[^a-z]/g, "")}`, "i"));
    // NO SALT ADDED has no salt added. S-ON on a fish is its skin, and WHOLE on a chicken says nothing of a head.
    const says = (l: Line) => l.description.replace(/\b(?:NO|NON|W\/O|WITHOUT)[ -][A-Z]+(?: ADDED)?/g, " ");
    const hasIt = (l: Line, cut: RegExp) => (/^(?:FISH|SALMON)/.test(l.description) && /SHELL/.test(cut.source) ? false : cut.test(/^(?:CHICKEN|TURKEY|DUCK|PORK|HAM|BEEF)/.test(l.description) ? says(l).replace(/WHOLE/g, " ") : says(l)));
    return [(l) => each.every((word) => word.test(`${l.brand} ${says(l)}`)) && cuts.every((cut) => hasIt(l, cut)) && (!liquid || new RegExp(`\\bIN (?:[A-Z]+ )?${liquid}\\b`, "i").test(l.description))];
  });
  const is = (l: Line) => bans.some((ban) => ban(l));
  const wrong = [...found.lines, ...found.close, ...found.parts.flatMap((p) => p.lines)].filter(is).length;
  if (wrong === 0) return found;
  caught.lines += wrong;
  if (caught.on.size < 20) caught.on.add(typed.slice(0, 80));
  return lessLines(found, is);
}
/** An allergy, a faith or a diet is about all of it, wherever it's said. */
const ABOUT_THEM = /\b(?:allerg\w*|halal|haram|kosher|muslims?|islamic|jewish|adventists?|religio\w*|faith|church|ramadan|intoleran\w*|sensitiv\w*|celiac|coeliac|vegans?|vegetarians?|diet\w*|(?:can'?t|cannot|can not|don'?t|doesn'?t|won'?t|not allowed to) (?:eat|have|do)|safe|reaction|epi-?pen|anaphyl\w*|cross[- ]contam\w*|traces?)\b/;
/** "5 cases shrimp no tail, 2 cases oyster sauce no msg, 1 case toilet paper": the msg is about the oyster sauce, so the rest is looked up as if it weren't there. */
function itemByItem(all: Line[], typed: string): Found | null {
  const lower = typed.toLowerCase().replace(/[’‘`]/g, "'");
  if (!/[,;\n]| and /.test(lower) || !/\b(?:no|not|without|w\/o|non|free|less|minus)\b/.test(lower) || ABOUT_THEM.test(lower) || /\b(?:no|not|without|w\/o|minus) [^;\n\d]*\b(?:or|nor)\b/.test(lower)) return null;
  const pages = bookOf(all);
  if (!needOf(typed.trim().replace(/\s+/g, " "), pages)?.diet) return null;
  const clauses = clausesOf(typed.trim(), pages);
  const things = clauses.filter((c) => !c.note);
  if (things.length < 2) return null;
  const last = things.at(-1);
  const amount = (c: Clause) => /^\W*(?:x?\d{1,3}x? |(?:a|one|two|three|four|five|six) (?:cases?|cs|box|bags?)\b)/i.test(c.typed);
  /** "2 cs rice, 5 cs shumai no shrimp": every item has its amount, the no is inside the last, and none of the rest could be shrimp. */
  const onlyIts = (c: Clause) => {
    const word = c.typed.toLowerCase().match(/\b(?:no|not|without|w\/o|minus) (?:any )?([a-z]+)\W*$/)?.[1];
    if (!word || !things.every(amount)) return false;
    const wide = WIDER.find(([said]) => said.test(word))?.[1] ?? new RegExp(`\\b${single(word)}`, "i");
    return things.every((o) => { const its = o === c ? null : oneThing(pages.every, pages, hear(withoutMany(o.search)).core); return o === c || (!!its && whole(its) && its.found.every((l) => !wide.test(`${l.description} ${l.brand}`) && PLAINLY_ITSELF.test(l.description))); });
  };
  const own = new Set<Clause>();
  for (const c of clauses) {
    const need = needOf(c.typed, pages);
    if (!need?.diet) continue;
    // By itself, or in the last item without an amount of its own, it's about everything.
    const rest = need.rest.replace(HOW_MANY, " ").replace(/^\W*(?:no|not|without)\b/i, " ");
    // "Noodles without udon, soba and ramen" is which noodles, and no allergy.
    if (ONE_KIND.test(single(c.typed.match(/\b(?:no|not|without|w\/o|minus) ([a-z]+)\W*$/i)?.[1]?.toLowerCase() ?? "none"))) return null;
    if (c.note || c.refusal || /[,;\n]/.test(c.typed) || !oneThing(pages.every, pages, hear(rest).core)) return null;
    if (c === last && !onlyIts(c) && !(/\b(?:msg|sugar|sodium|salt|gluten|powder|latex)\b/i.test(c.typed) && /^\W*(?:\d|(?:a|one|two|three|four|five|six) (?:cases?|box|bags?)\b)/i.test(c.typed))) return null;
    own.add(c);
  }
  if (own.size === 0 || own.size === things.length) return null;
  const parts = clauses.map((c): OrderPart => {
    if (c.note) return { typed: c.typed, name: c.name, kind: "note", lines: [] };
    const found = findAll(all, own.has(c) || saysNo(c.typed) ? c.typed : c.search);
    const lines = [...found.lines, ...(found.lines.length > 0 ? [] : found.close)];
    return { typed: c.typed, name: own.has(c) ? hear(withoutMany(needOf(c.typed, pages)?.rest.replace(HOW_MANY, " ") ?? c.name)).core || c.name : c.name, kind: found.parts.length > 0 || found.guess ? "unsure" : found.kind === "none" && found.produce ? "produce" : found.kind === "service" || found.kind === "order" ? "unsure" : found.kind, lines: found.parts.length > 0 || found.guess ? [] : lines, missed: found.missed, gone: found.gone, cant: found.cant };
  });
  if (parts.every((p) => p.lines.length === 0)) return null;
  const service = serviceIn(typed);
  return { ...NOTHING, kind: "order", parts, facts: service?.facts ?? [], to: service?.to, no: true, produce: parts.some((p) => p.kind === "produce"), ...(service?.facts.length && service.day ? { day: service.day } : {}) };
}
/** One thing and nothing else in it, or nothing to eat. */
const PLAINLY_ITSELF = /^(?:RICE (?!BALL|BOWL|CAKE|CRACKER|MIX)|SUGAR|FLOUR|SPICE SALT|SALT|VINEGAR|OIL|WATER|EGG WHOLE|FROZEN VEG|CHICKEN (?!KARAAGE|NUGGET|PATT|FRIED|BROTH|POWDER)|TURKEY|DUCK|BEEF|PORK|LAMB|VEAL|FISH (?!BALL|CAKE|SAUCE)|SHRIMP (?:WHITE|B\/T)|PAPER|PLASTIC|FOAM|TOILET|GLOVE|TRASH|CAN LINER|BLEACH|ALUMINUM|CLEAR|DINNER NAPKIN|CUP|LID|STRAW|TISSUE|MILK|BUTTER|MARGARINE)/;
/** Every word on a line of plain raw meat or fish: what it is, its cut, how it's packed. Anything seasoned, breaded, basted, cooked, ground or mixed has another. */
const RAW_WORDS = new Set("CHICKEN TURKEY DUCK DUCKLING CORNISH GAME HEN BEEF VEAL LAMB FISH TILAPIA SALMON SHRIMP WHITE WHOLE BNLS SKLS BL SL SK SKN SKIN LESS BONELESS BONE BONES IN ON OFF B T I BREAST THIGH THIGHMEAT LEG LEGS QUARTERS DRUMSTICK WING WINGS PARTY SECTION TRAY PACK PK P BULK JUMBO SIZE CT CUT UP PC PCS PAWS FEET BACK TAIL TAILS NECK FRYER FRYERS STEWING WOG GIZZARDS LIVER RAW REGULAR ECO MEAT PORTION IQF IPW MOUNTAIRE OZ LB LBS KG GM HD FT CHOICE CHUCK ROUND RIBEYE STEER SIRLOIN STRIPLOIN TENDERLOIN SHORTRIBS SHORTLOIN SHORTRIB RIB RIBS ROLL NZ IW TOP BOTTOM BUTT BRISKET FLANK FLAP SHANK SHANKS SHOULDER CLOD KNUCKLE EYE TONGUE TRIPE TENDON HONEYCOMB OMASUM RACK RACKS FILLET S H L O D AND W".split(" "));
const isRaw = (l: Line) => /^(?:CHICKEN|TURKEY|DUCK|CORNISH|BEEF|VEAL|LAMB|FISH TILAPIA|FISH SALMON|SHRIMP)/.test(l.description) && l.places.some((p) => ["poultry", "beef", "seafood"].includes(p)) && (l.description.replace(/ -.*\d.*$|#\S+/g, " ").match(/[A-Z]+/g) ?? []).every((w) => RAW_WORDS.has(w));
const NO_PORK = /(?:[\s,;:.–—-]+(?:and |but |just )*|^)(?:no|not|without|w\/o|minus|except|skip the|leave out the|leave out) (?:any |the )?pork\b(?: at all)?(?=\s*(?:$|[,;.!\n]))(?!,[^.;\n\d]*\b(?:or|nor)\b)/gi;
/** "4 cases chicken wings and 2 cases turkey tail, no pork": plain raw meat of another kind has none, and nothing else can be told. */
function withoutPork(all: Line[], typed: string): Found | null {
  const lower = typed.toLowerCase().replace(/[’‘`]/g, "'");
  if ((lower.match(/\bpork\b/g) ?? []).length !== 1 || lower.length !== typed.length || (lower.match(NO_PORK) ?? []).length !== 1 || ABOUT_THEM.test(lower)) return null;
  const rest = typed.replace(NO_PORK, " ").trim();
  if (!/[a-z]{3}/i.test(rest) || saysNo(rest) || needOf(rest, bookOf(all))?.diet) return null;
  const found = findAll(all, rest);
  if (found.guess || found.kind === "service" || found.browse) return null;
  const lines = found.lines.filter(isRaw);
  const parts = found.parts.map((p) => { const raw = p.lines.filter(isRaw); return p.lines.length === 0 ? p : { ...p, missed: undefined, lines: raw, kind: raw.length > 0 ? ("closest" as const) : ("unsure" as const) }; });
  if (lines.length + parts.flatMap((p) => p.lines).length === 0) return null;
  return { ...found, kind: found.kind === "order" ? "order" : "closest", missed: undefined, lines, parts, close: [], leftOut: [], no: true, byName: true };
}
const NO_BACON = /^([a-z\d][a-z\d ]*?)(?:,? (?:but |and |with )?|, ?)(?:no|not|without|minus) (?:any )?bacon[\s.!]*$/i;
const HOW_ASKED = /^(?:(?:(?:i|we) )?(?:need|want) |looking for )?(?:(?:some|\d{1,3} ?(?:cs|cases?|x)?) )?(?:of )?/i;
/**
 * "Pork belly, no bacon": they've asked for pork by name, so it's no diet and no allergy, only the one cut they don't want.
 * It's read like this when that's the whole of it and every word is on the rows. Anything longer goes the careful way.
 */
function withoutBacon(all: Line[], typed: string): Found | null {
  const rest = typed.trim().match(NO_BACON)?.[1]?.replace(HOW_ASKED, "").toLowerCase();
  if (!rest || !/\bpork\b/.test(rest) || /\bbacon\b/.test(rest) || saysNo(rest)) return null;
  const found = findAll(all, rest);
  if (found.guess || found.kind !== "all" || found.parts.length > 0 || found.facts.length > 0) return null;
  const lines = found.lines.filter((l) => /^PORK (?!&)/.test(l.description) && l.places.includes("pork") && !/BACON/.test(l.description));
  const known = (w: string) => w.length > 2 && lines.some((l) => readLine(l).words.has(w) || readLine(l).words.has(single(w)));
  if (lines.length === 0 || !rest.split(/ +/).every(known)) return null;
  return { ...found, lines, close: [], missed: undefined, leftOut: ["bacon"], no: true };
}
function findAll(all: Line[], typed: string): Found {
  const { rest, noes, ...found } = search(all, typed);
  const last = noneLeft(lastCheck(settle(all, typed, found, rest), typed, rest ?? [], noes ?? [], bookOf(all)), typed, rest ?? [], noes ?? [], bookOf(all));
  const day = last.facts.length > 0 ? serviceIn(typed)?.day : undefined;
  return cantTell(day ? { ...last, day } : last, typed);
}
/** "Pork belly no skin", where no line prints that it has none: a line that doesn't say isn't close to it. */
function cantTell(found: Found, typed: string): Found {
  const without = (text: string): Found["cant"] => {
    const asked = asTyped(text);
    return /^\W*(?:is|are|does|do|can|which|what)\b/i.test(text) ? undefined : /\b1skinoff\b/.test(asked) ? "skin" : /\b(?:no|without|minus) (?:any |the )?bones?\b/i.test(text) ? "bones" : undefined;
  };
  const says = (l: Line, cant: "skin" | "bones") => readLine(l).marks.has(cant === "skin" ? "1skinoff" : "1boneless") || /\bFILLETS?\b|\bGROUND\b/.test(cant === "bones" ? l.description : "");
  const { parts } = found;
  if (parts.length === 0) {
    const cant = found.lines.length > 0 && !/\d{4}/.test(typed) ? without(typed) : undefined;
    return cant && !found.lines.some((l) => says(l, cant)) ? { ...found, kind: "unsure", lines: [], close: [], missed: undefined, leftOut: [], cant } : found;
  }
  return { ...found, parts: parts.map((p) => { const cant = p.lines.length > 0 && !/\d{4}/.test(p.typed) ? without(p.typed) : undefined; return cant && !p.lines.some((l) => says(l, cant)) ? { ...p, name: withoutMany(p.typed.replace(HOW_MANY, " ")).trim() || p.name, kind: "unsure" as const, lines: [], missed: undefined, cant } : p; }) };
}
/** Holds back what might mean something else, and anything a no wasn't read in. */
function settle(all: Line[], typed: string, found: Found, rest: string[] | undefined): Found {
  const no = found.no || saysNo(typed.replace(HOLDING, "save "), printedNo ?? []);
  // "Don't send this to accounting" never picks accounting.
  const read: Found = no ? { ...found, to: undefined, no, kind: found.kind === "none" ? "unsure" : found.kind, close: [] } : found;
  const shown = [...read.lines, ...read.close, ...read.parts.flatMap((p) => p.lines)];
  if (shown.length === 0) return read.kind === "none" && read.parts.length === 0 && TOGETHER.test(plainText(typed).replace(/'/g, "")) ? { ...read, kind: "unsure" } : read;
  const pages = bookOf(all);
  // Only a line that prints "powder free" is an answer to it.
  const without = rest ? withoutAny(typed, pages) : [];
  const claims = claimsIn(typed).claims;
  if (without.length > 0 && shown.some((l) => ![...claimsOn(l.description)].some((c) => claims.has(c)))) return { ...NOTHING, facts: read.facts, kind: "unsure", no: true };
  // "961620 but no shell": the number finds it, and it's the very thing they said no to.
  const isnt = /\d{4}/.test(typed) && read.parts.length === 0 ? opposites(typed) : [];
  if (isnt.length > 0 && shown.some((l) => isnt.some((mark) => readLine(l).marks.has(mark)))) return { ...NOTHING, facts: read.facts, kind: "unsure", no: true };
  if (!rest) return read;
  // A piece holds an item when a word of it is on a line that was found, past how it comes: "large", "cases".
  const holds = (part: string) => (part.toLowerCase().match(/[a-z\d]+/g) ?? []).map((w) => [w, single(w)]).some((w) => !w.some((x) => HOW.has(x) || FILLER.has(x) || isEveryday(x)) && shown.some((l) => w.some((x) => readLine(l).words.has(x) || readLine(l).raw.has(x) || readLine(l).brand.has(x) || l.itemNumber.endsWith(x))))
    // "Trash" and "bags" are everyday words, and trash bags are a thing.
    || (thingsNamed(part, pages, true) ?? []).some((name) => name.includes(" ") && shown.some((l) => name.split(" ").every((w) => readLine(l).words.has(single(w)) || readLine(l).words.has(w))));
  // A part with nothing under it can't show what they meant to leave out.
  const empty = new Set(read.parts.length > 0 ? rest.filter((part) => read.parts.some((p) => p.lines.length === 0 && (p.typed === part || needOf(p.typed, pages)?.rest === part || ruledOut(p.typed, pages).rest === part))) : []);
  // HORN OF PLENTY, EASY OFF and LEE CHEUNG WO are only brands.
  turned ??= [...new Set(pages.every.map((l) => l.brand.toLowerCase()))].filter((b) => /\b(?:plenty|enough|off|out|wo|no|not|less|free|go|back|over|stop|cut)\b/.test(b) && b.includes(" "));
  const clear = (part: string) => asTyped((turned ?? []).reduce((text, brand) => text.replaceAll(brand, " "), part.toLowerCase())).replace(/\b1[a-z]+\b/g, " ").replace(KNOWN_TOGETHER, " ");
  /** Whether it says something that turns the rest around, whatever its words are. */
  const turnsRound = (part: string) => unsureWords(`${clear(part)} .`, () => true, [clear(part)], () => true).length > 0;
  /** What to do with a sentence that may mean something else: only the pieces that read plainly by themselves can be shown when they ask, and never a line another piece is about. */
  const mayBe = (): Found => {
    const nothing: Found = { ...NOTHING, facts: read.facts, kind: "unsure", no: read.no };
    // One about a cut, or something being too heavy, could be a no to any row it matched.
    if (/(?<!\b(?:mop|shower|ox|turkey|pork|beef|fish|chicken|pig|pigs|taco|soup|egg|pastry|pasta|lobster|marrow|neck|back|hard|soft|tortilla|salmon|yellow|garlic|lettuce|cabbage) )\b(?:heads?|tails?|shells?|skins?|bones?)\b(?![- ]?(?:on|off|in|less)\b)|\btoo (?:[a-z]+)\b|\bbut (?:the|that|those|these)\b|\blast time\b/.test(typed.toLowerCase())) return nothing;
    const pieces = clausesOf(typed, pages).map((c) => c.typed);
    // "Oxtail? Really?" and "rice, hah" are about all of it, and so is "oxtail and forks can wait".
    if (pieces.some((piece) => !holds(piece) && turnsRound(piece)) || (turnsRound(typed) && !pieces.some(turnsRound)) || /^[^,.;\n]+ and [^,.;\n]+ (?:can|will have to|may have to) wait\b|\bhah[ .!?]*$/i.test(typed.trim())) return nothing;
    const plainly = partsToShow(pieces, holds, knows(pages, pieces.join(" "))).filter((piece) => !TOGETHER.test(plainText(piece).replace(/'/g, "")) && unsureWords(clear(piece), knows(pages, clear(piece)), [clear(piece)], holds).length === 0);
    if (plainly.length === 0) return nothing;
    // "Oxtail, actually make that milk" and "is oxtail worth it, I doubt it": a piece about the one before it could be about any of them.
    if (pieces.some((piece) => /\b(?:make|change|switch) (?:it|that|them|those)\b|\bactually\b/i.test(piece) || (!holds(piece) && unsureWords(clear(piece), knows(pages, clear(piece)), [clear(piece)], () => true).length > 0))) return nothing;
    const others = pieces.filter((piece) => !plainly.includes(piece) && holds(piece)).flatMap((piece) => { const its = lookUp(pages.every, pages, hear(withoutDate(piece)).core, false); return its ? its.found : []; });
    const again = search(all, plainly.join(", "));
    const keep = (l: Line) => !others.includes(l);
    const lines = again.lines.filter(keep);
    const close = again.close.filter(keep);
    const parts = again.parts.map((p) => ({ ...p, lines: p.lines.filter(keep) }));
    if (lines.length + close.length + parts.flatMap((p) => p.lines).length === 0) return nothing;
    delete again.rest;
    return { ...again, lines, close, parts, facts: read.facts, no: read.no, guess: true, kind: again.kind === "all" ? "closest" : again.kind };
  };
  if (TOGETHER.test(plainText(rest.join(", ")).replace(/'/g, ""))) return mayBe();
  // "2 cs oxtail, rethinking it", "rice? In this economy?"
  if (clausesOf(typed, pages).some((c) => !holds(c.typed) && turnsRound(c.typed))) return mayBe();
  // "Our school is doing a fun run, need 4 cases of paper towels": who they are names nothing on the list, and the rest says plainly what they need.
  const wanted = rest.filter((part) => !empty.has(part));
  const chat = empty.size > 0 && wanted.some((part) => ASKED_FOR.test(part.toLowerCase()));
  const nothing = new Set([...empty].map(clear));
  // "Trash bags" is known together, so it's gone from what's looked at, and "eliminate" is still about them.
  const was = new Map<string, string>();
  const plain = (chat ? wanted : rest).map((part) => part.replace(BEFORE_ASKING, (all, before: string) => (UNSETTLED.test(before) || saysNo(before) || lookUp(pages.every, pages, hear(before).core, false)?.exact ? all : all.slice(before.length)))).map((part) => { const left = clear(part); was.set(left, part); return left; }).filter((part) => /[a-z]/i.test(part));
  const strange = unsureWords(plain.join(", "), knows(pages, plain.join(" ")), plain, (part) => !nothing.has(part) && (holds(part) || ((was.get(part)?.toLowerCase() ?? "").split(/[^a-z]+/).every((w) => !UNLISTED.has(w)) && holds(was.get(part) ?? ""))));
  return strange.length > 0 ? mayBe() : read;
}
/** It says how many, or asks outright. */
const ASKED_FOR = /^\W*(?:\d|(?:a|one|two|three|four|five|six) (?:cases?|box|bag))|\b(?:need|want|looking for|do (?:you|u)(?: guys)? (?:have|carry|sell)|(?:can|could) (?:i|we|u|you)(?: guys| please)? (?:get|have|send|bring))\b/;
/** "My cook says we need more sesame seeds": what comes before the asking. */
const BEFORE_ASKING = /^(.{4,80}?)(?=\b(?:(?:we|i) (?:need|want)|(?:need|want) (?:\d|like|about|a |some|more)|looking for|do (?:you|u)(?: guys)? (?:have|carry|sell)|(?:can|could|may) (?:i|we|u|you)(?: guys| please)? (?:get|have|send|bring)|(?:just |please )?(?:drop off|send(?: (?:me|us))?|bring(?: (?:me|us))?) (?:\d|a |some)))/i;
/** Before the asking, these can still change what's asked: "after you send me", "why would I need". */
const UNSETTLED = /\b(?:why|who|whoever|how|after|when|whenever|before|since|because|if|unless|until|last|every time|never|nobody|no|not|dont|don't|stop|quit|hardly|barely|think|thought|thing|sick|tired|used to|instead|rather|regret|mistake|sorry|wish|hope|hate|bad|worst|complain\w*|refund|return|cancel\w*|less|least|doubt|than|too)\b/i;
/** Words that are plain by themselves and aren't together: "spare us the oxtail", "credit us for the rice", "the rice can wait". */
const TOGETHER = /\b(?:in this economy|not (?:feeling|really feeling|into|big on|in the mood for) (?=[a-z])|out of (?:room|space) for|cover(?:ed|ing)? up (?:the|our|my|any)|budget on|(?<!\w )can the (?:[a-z]+ ){1,6}orders?(?! (?:be|come|arrive|ship|go|get|still)\b)|last time (?:you|we|they|i|it)|(?:do|does|did) (?:we|i|it|she|he) look like|(?:its?|is|are|was) (?:garbage|trash|rubbish)(?! (?:bags?|cans?|liners?)\b)|(?:pulled|scrubbed|bump(?:ed)?|struck|wiped|erased?|taken) (?:[a-z]+ ){0,3}(?:from|off)|(?!(?:cheap|bigg|small|larg|few|oth|lat|soon|earli)er)[a-z]+er than|kidding|joking|(?:list|menu|order|truck) bar|(?:the|my|our|a) dogs?|already|expired|returns?|hated|clash\w*|demand|in the (?:bin|garbage|trash)|out of the (?:[a-z]+ ){0,3}business|can (?:stay|sit)|replacements? for|substitutes? for|alternatives? (?:to|for)|last thing (?:we|i|you|they|anyone|anybody)|take a hike|complain\w*|withh[eo]ld\w*|retir(?:ed?|ing)|(?:we|i|were|im|are|am|is|been) (?:cutting|fine|return)|spare (?:us|me)|credit (?:us|me)|(?:wrapped|fed|gave|give|given|giving) up|up with|out of (?:our|my) (?!country|kitchen|store)|can wait|contracts? (?:is|with)|with (?:another|a different) (?:company|supplier|vendor)|(?:tastes?|smells?|looks?|went|gone) (?:off|bad|old|funny|weird)|returns?(?: the| my| our| this| these)|(?:freezer|fridge|cooler|storage|shelf|shelves) (?:is|are) (?:packed|full))\b/;
/** Words that could turn a sentence around, but not in these. */
const KNOWN_TOGETHER = /^(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening))[ ,!]+(?:its|it's|it’s|this is|im|i'm) [a-z]+ (?:from|at|with|of)\b|^(?:yo|bruh|bro|sup)\b|^(?:(?:hi|hello|hey) )?(?:its|it.?s|this is|im|i.?m) (?:tony|ben|joe|john|mike|mark|dave|chris|jay|james|ken|kevin|ray|rob|ron|sam|tom|vince|frank|jesse|jose|juan|pedro|carlos|maria|mary|anna|ann|jen|jenny|joy|grace|liz|lisa|linda|tina|rose|rita|kim|lee|min|yuki|ken|kenji|mei|lin|leo|eric|alex|danny|eddie|george|paul|peter|steve|tess|dee|doris|jackie|marie|carmen|teresa)\b|\b(?:my|our) (?:lola|lolo|tita|tito|nana|nino|nina|saina|kuya)\b|^(?:i.?m|we.?re|i am|we are) (?:a|an|the) (?:[a-z]+ ){0,2}(?:chef|cook|caterer|baker|manager|owner|buyer|teacher|coach)\b|\b(?:the )?(?:spec|spec sheet|label|photos?|pictures?) (?:for|of) (?:the )?|\bclean(?:s|ing)? (?:[a-z]+ ){1,2}off\b|\b(?:beat|match) (?:this|that|the|their|my) price\b|\b(?:best|better|good|great) prices?\b|(?<=\bdo (?:you|u|yall|y.all|ya)(?: guys)? have [a-z ]{3,40}) yet\b|\bcare packages?\b|\b(?:any|a) chance (?:(?:i|we|you|u) (?:can|could|have|got|get|carry)|of getting)\b|\bforgot to (?:order|add|get|ask (?:for|about))\b|\bfollow(?:ing)? up on (?:my|our|the|an) order\b|\bcall (?:me|us) back about\b|\bput on (?:the |my |our )?(?=[a-z]+$)|^add(?:ing)? to (?:(?:my|our|the|last week.?s|yesterday.?s|today.?s) )?order\b|\b(?:swing|stop|come|drop) by (?=for\b|and (?:get|grab|pick))|(?<!\b(?:is|are|was|were|it|its|save|saved|saving) )\bfor (?:a|an|my|our|his|her) (?:(?!(?:old|last|other|former|closed|cancell?ed|no|not|never|less|dead|over|refund|return|credit|while|change|bit|reason|long|laugh|joke|loss)\b)[a-z]+ ){0,2}(?!(?:old|last|other|refund|return|credit|while|change|bit|reason|laugh|joke|loss|trash|bin|birds)\b)[a-z]+[.!?]*$|\bfor (?:(?:a|an|the|my|our|his|her|this|that) )?(?:(?!(?:old|last|other|former|closed|cancell?ed|no|not|never|less|dead|over)\b)[a-z]+ ){0,2}(?:party|fiesta|wedding|birthday|dinner|lunch|breakfast|brunch|menu|night|troops|soldiers|tournament|festival|picnic|banquet|shower|reunion|fundraiser|potluck|bbq|cookout|event|camp|game|church|school|team|crew|staff|snack bar|snack shack|food truck)\b|\b(?:uh+|um+|alot|a lot|wanna|gimme|lemme|let me (?:get|have|grab)|re-?order(?:ing)?|dishwashers?|poke)\b|\b(?:(?:set aside|drop off)(?= \d| a | some))|^(?:we|i) (?:sell|serve|make|run|own|cook)\b|\b(?:throw in|gonna|lol|haha|rn|(?:just|newly|recently) opened|(?:run|runn?ing|ran|getting) (?:super |very |really |so )?(?:low|short|out) (?:on|of)(?! (?:patience|reasons))|(?:you|u|ya)(?: guys)? still (?:have|carry|sell|stock|got|get)|we (?:sell|serve|make) (?=[a-z ]+ (?:and|so) (?:we )?(?:need|want))|(?:baby )?back ribs?|(?:less|low|lower|reduced) (?:sodium|salt|sugar|fat)|light (?:soy|sauce|meat|beer|syrup)|trash bags?|garbage bags?|(?:trash|garbage)(?: can)? liners?|to[- ]go|take[- ]?out|bone out|cut up|hard shells?|low mein|deep dish|upside down|point end|(?:un)?till? (?=(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|next)|(?:can|could|pls|please) (?:(?:you|u)(?: please)? )?hold (?=\d)|al purpose|(?:do|did) (?:you|u) still (?:have|carry|sell|stock|get))\b/gi;
function search(all: Line[], typed: string): Searched {
  const pages = bookOf(all);
  const reading = byName(all, pages, typed.trim().replace(/\s+/g, " ")) ? null : readNoes(typed, (before) => printsRegular(before, pages), (a, b, only) => together(a, b, only, pages), (phrase, around, also) => meansNo(phrase, around, also, pages), (phrase, around) => wantedToo(phrase, around, pages), (phrase) => namesIt(phrase, pages), (word) => withDash(pages).has(word), (text) => brandAt(text, pages)?.end ?? 0, justHow);
  const text = reading?.text ?? typed;
  if (reading?.unsure) return { ...NOTHING, kind: "unsure", no: true };
  const found = searchFor(all, text, reading?.noes ?? []);
  if (!reading) return found;
  // Every piece goes back to the buyer's own words.
  let from = 0;
  const own = (piece: string) => {
    let at = text.indexOf(piece, from);
    if (at < 0) at = text.indexOf(piece);
    if (at < 0) return piece;
    from = at + piece.length;
    return reading.typedFor(at, from) || piece;
  };
  const parts = found.parts.map((p) => ({ ...p, typed: own(p.typed) }));
  const unlisted = [...new Set(reading.noes.flatMap((n) => n.unlisted))];
  return { ...found, noes: reading.noes, ...(unlisted.length > 0 ? { unlisted } : {}), no: found.no || reading.noes.length > 0, parts, leftOut: [...found.leftOut.map((said) => (typed.includes(said) ? said : reading.typedFor(text.indexOf(said), text.indexOf(said) + said.length) || said)), ...(found.kind === "unsure" ? [] : reading.noes.map((n) => n.said).filter(Boolean))] };
}
/** What a refused phrase is, where that's sure: a brand, on the list or not, or some of the lines of a thing asked for beside it. */
/** One of a list of things that are all out: every line that names it, so none of them is left on the page. */
const CUT_OUT: [said: RegExp, printed: RegExp][] = [
  [/^(?:skins?|rinds?)(?:[- ]?on)?$/, /\bSKI?N(?:-| )ON\b|\bRIND-ON\b|S-ON\b|\bSKINS?\b(?!-OFF| ?OFF| ?LESS)/], [/^(?:heads?)(?:[- ]?on)?$/, /\bH(?:EAD)?S?-ON\b|\bHEADS?\b(?!-OFF| ?LESS)|\bWHOLE\b/],
  [/^bone(?:s|[- ]?in)?$/, /\bB\/I\b|BONE[- ]IN|\bBONES?\b(?!LESS)/], [/^bone[- ]?less$/, /BNLS|BONELESS|\bBL\//], [/^skin[- ]?(?:less|off)$/, /SKLS|SKIN ?LESS|SKI?N[- ]OFF|\/SL\b/],
  [/^shells?(?:[- ]?on)?$/, /\bS-ON\b|S\/ON\b|SHELL(?!-OFF| ?OFF)/], [/^tails?[- ]?on$/, /T-ON|TAIL[- ]ON/],
  [/^(?:lite|light)$/, /\bLITE\b|\bLIGHT\b|(?:LESS|LOW|REDUCED) SODIUM/], [/^regular$/, /\bREG(?:ULAR)?\b/],
];
/** "PORK HOCK REGULAR -CANADA" is a printed name, and "-kikkoman" is a no. */
let inDashes: { of: Line[]; words: Set<string> } | null = null;
function withDash(pages: Book): Set<string> {
  if (inDashes?.of !== pages.every) inDashes = { of: pages.every, words: new Set(pages.every.flatMap((l) => [...l.description.toLowerCase().matchAll(/ -([a-z][a-z0-9]*)/g)].map(([, word = ""]) => word))) };
  return inDashes.words;
}
function namesIt(typed: string, pages: Book): { is: Is } | "allergy" | null {
  const phrase = typed.trim().replace(/^(?:(?:the|any|a|an) )+/, "").replace(/(?: (?:brands?|kinds?|types?|ones?|stuff|please|pls))+$/, "");
  const cut = CUT_OUT.find(([said]) => said.test(phrase))?.[1] ?? SAME_AS.find(([said]) => said.test(phrase))?.[1];
  if (cut) return { is: (l) => cut.test(l.description) };
  const word = single(phrase);
  if (MAY_BE_ALLERGY.test(word)) return "allergy";
  if (!/[a-z]{3}/.test(phrase) || (ABOUT_THE_ORDER.test(phrase) && phrase !== "crushed")) return null;
  const found = whichAre(phrase, pages);
  return found === UNREAD || found === NOT_LISTED ? null : { is: (l) => found(l) || (word.length > 3 && !/ /.test(word) && new RegExp(`\\b${word}`, "i").test(`${l.brand} ${l.description}`)) };
}

/** "Ground", "foam": how a thing comes, and never a thing. */
const justHow = (phrase: string) => { const words = thingsIn(phrase); return words.length > 0 && words.every((w) => HOW.has(w) || saysHow(w)); };
function wantedToo(typed: string, around: string[], pages: Book): boolean {
  const linesOf = (part: string) => lookUp(pages.every, pages, hear(withoutMany(withoutDate(part).replace(HOW_MANY, " "))).core, false)?.found ?? [];
  const its = linesOf(typed);
  if (its.length === 0 || brandsOf(pages.every).whole.has(plainTokens(typed).map((t) => t.key).join(""))) return false;
  const beside = new Set(around.flatMap(linesOf));
  // RICE is a thing, and so is oxtail, which is printed as TAILS. FEET are some of the PORK FEET.
  // Straws, lids and trash bags are printed after PLASTIC, and what decides it is that none of them is one of the paper towels.
  const word = new RegExp(`\\b${single(withoutMany(typed).trim().split(" ")[0] ?? "")}`, "i");
  if (its.some((l) => beside.has(l))) return false;
  const goods = (lines: Line[]) => lines.length > 0 && lines.every((l) => l.id.startsWith("nonfood") || /^(?:PLASTIC|PAPER|FOAM|DISPOSABLE|LATEX|RUBBER|BAMBOO|WOODEN) /.test(l.description));
  return goods(its) || its.filter((l) => l.description.search(word) > 0).length * 2 <= its.length;
}

function meansNo(typed: string, around: string[], also: boolean | "or", pages: Book): { is: Is; unlisted?: string } | null {
  // A count that's printed: "16/20".
  if (/^\d+\/\d+$/.test(typed)) return pages.every.some((l) => new RegExp(`(?<![\\d/])${typed}(?![\\d/])`).test(l.description)) ? { is: NOT_LISTED } : null;
  const phrase = typed.trim().replace(/^(?:(?:the|any|a|an|by|from|made by|made with|brand|include|have|stuff from) )+/, "").replace(/(?: (?:brands?|kinds?|types?|ones?|stuff|variety|varieties|products?|at all|either|this time|please|pls))+$/, "");
  if (!phrase) return null;
  const { whole } = brandsOf(pages.every);
  const named = whole.get(plainTokens(typed.replace(/^(?:the|any) /, "")).map((t) => t.key).join(""));
  if (named && / /.test(typed.trim())) return { is: (l) => named.has(l) };
  const key = plainTokens(phrase).map((t) => t.key).join("");
  if (/^\d/.test(phrase) || NOT_THAT.test(phrase) || ABOUT_THE_ORDER.test(phrase)) return null;
  const byBrand = whole.get(key);
  if (byBrand && !MAY_BE_ALLERGY.test(single(phrase))) {
    // SUNFLOWER is a brand and an oil. Said no to, it's neither.
    const also = pages.words.has(single(phrase)) ? new RegExp(`\\b${single(phrase)}`, "i") : null;
    return { is: (l) => byBrand.has(l) || !!also?.test(l.description) };
  }
  if (UNLISTED.has(phrase.replace(/['’]/g, ""))) {
    const printed = pages.every.filter((l) => ` ${plainText(`${l.brand} ${l.description}`).replace(/['’]/g, "").replace(/[^a-z0-9&]+/g, " ")} `.includes(` ${phrase.replace(/['’]/g, "").replace(/[^a-z0-9&]+/g, " ")} `));
    return printed.length > 0 ? { is: (l) => printed.includes(l) } : { is: NOT_LISTED, unlisted: typedBrand(phrase) };
  }
  const rows = around.map((part) => lookUp(pages.every, pages, hear(withoutMany(withoutDate(part).replace(HOW_MANY, " "))).core, false)?.found ?? []).filter((lines) => lines.length > 0);
  const synonym = SAME_AS.find(([said]) => said.test(phrase))?.[1];
  const sauce = phrase.match(/^in (?:the |a )?([a-z]+)(?: (?:sauce|gravy|juice|paste))?$/)?.[1];
  let is: Is;
  if (synonym) is = (l) => synonym.test(l.description);
  else if (sauce) is = (l) => new RegExp(`\\b${single(sauce)}`, "i").test(l.description);
  else {
    // "No peanuts" may be an allergy. "Beef, no tripe" is which beef.
    if (needOf(`no ${phrase}`, pages) !== null) {
      const word = single(phrase);
      // "Seafood without shrimp" is every other seafood. A mix of them isn't sure to have none.
      const kind = SEAFOOD.find(([said]) => said.test(phrase))?.[1];
      if (kind && around.every((part) => /^(?:sea ?food|shellfish)$/.test(hear(withoutMany(part.replace(HOW_MANY, " "))).core))) return { is: (l) => kind.test(l.description) || /MIX|SEAFOOD|SURIMI|IMI?T|SHUMAI|SHAOMAI|GYOZA|DUMPLING|BALL|PASTE/.test(l.description) };
      const wide = around.some((part) => WIDE.test(hear(withoutMany(part.replace(HOW_MANY, " "))).core));
      // "Short ribs and tilapia, no salmon": there's none in either, and it's no allergy to name one fish.
      const oneKind = !/ /.test(phrase) && ONE_KIND.test(word);
      if (/ /.test(phrase) || MAY_BE_ALLERGY.test(word) || !(wide || oneKind)) return null;
    }
    const found = whichAre(phrase, pages);
    if (found === UNREAD || found === NOT_LISTED) return null;
    is = found;
  }
  if (!rows.some((lines) => lines.some(is))) return !also && rows.length > 0 && ONE_KIND.test(single(phrase)) ? { is } : null;
  // "Soy sauce, no Kikkoman, and rice": rice isn't some of the soy sauce, so it's something they want.
  if (also === true) {
    const its = lookUp(pages.every, pages, hear(phrase).core, false)?.found ?? [];
    if (its.length > 0 && !synonym && !rows.some((lines) => its.filter((l) => lines.includes(l)).length * 2 > its.length)) return null;
  }
  return { is };
}
const SAME_AS: [RegExp, RegExp][] = [
  [/^(?:all[- ]purpose|a\.?p\.?)(?: flour)?$/, /\bA\.P\.|\bALL[- ]PURPOSE/],
  [/^(?:black )?tigers?(?: shrimps?| prawns?)?$/, /\bB\/T\b|\bTIGER/],
  [/^whites?(?: shrimps?)?$/, /\bWHITE\b/],
  [/^sobas?$/, /SOBA/],
];
/** Kinds with kinds of their own under them. */
const WIDE = /^(?:beef|pork|chicken|poultry|fish|seafood|meat|cheeses?|noodles?|beans?|vegetables?|mushrooms?)$/;
/** A cut, or one kind of fish or meat. Said no to beside something else, it only means don't send any. */
const ONE_KIND = /^(?:salmon|tilapia|mackerel|tuna|sardine|milkfish|mahi|cod|snapper|swai|pampano|pomfret|croaker|atulai|tripe|tongue|oxtail|ribeye|brisket|sirloin|rib|shortrib|wing|thigh|breast|drumstick|leg|gizzard|paw|feet|hock|belly|ramen|udon|soba)$/;
const SEAFOOD: [RegExp, RegExp][] = [
  [/^(?:shrimps?|prawns?)$/, /SHRIMP|PRAWN|\bEBI\b/], [/^crabs?$/, /CRAB/], [/^lobsters?$/, /LOBSTER|CRAYFISH/], [/^clams?$/, /CLAM|HOKKIGAI/], [/^mussels?$/, /MUSSEL/], [/^oysters?$/, /OYSTER/],
  [/^squids?$|^calamari$/, /SQUID|CUTTLE/], [/^octopus(?:es)?$|^tako$/, /OCTOPUS/], [/^scallops?$/, /SCALLOP/],
];
/** What people can't eat, or won't. A no to one of these could be about every line, so it isn't read as which of them. */
const MAY_BE_ALLERGY = /^(?:pork|pig|hog|swine|beef|meat|chicken|poultry|turkey|lamb|fish|seafood|shellfish|shrimp|prawn|crab|lobster|clam|oyster|mussel|scallop|squid|octopus|egg|milk|dairy|cheese|butter|cream|nut|peanut|almond|cashew|walnut|pecan|soy|soya|tofu|wheat|flour|gluten|sesame|msg|sugar|salt|alcohol|wine|gelatin|lard|ham|bacon)$/;
/** What a misspelled no is most likely about, whether or not the list has it. */
const FOODS_REFUSED = "pork bacon beef chicken turkey shrimp prawn lobster oyster mussel scallop squid octopus seafood shellfish peanut almond cashew walnut pecan sesame wheat gluten dairy cheese butter sugar gelatin alcohol onion garlic".split(" ");
/** Brands people name for these things that aren't on this list, so it can be said that they're not. */
const UNLISTED = new Set("tyson,perdue,foster farms,pilgrims,pilgrims pride,sanderson,sanderson farms,koch,butterball,jennie-o,jennie o,hormel,spam,oscar mayer,ball park,hebrew national,nathans,johnsonville,jimmy dean,farmer john,farmland,smithfield,hillshire,hillshire farm,armour,sysco,us foods,costco,kirkland,great value,walmart,members mark,sams choice,trader joes,jif,skippy,smuckers,goya,del monte,dole,hunts,heinz,frenchs,hellmanns,best foods,kraft,velveeta,philadelphia,land o lakes,challenge,darigold,tillamook,sargento,daisy,chobani,yoplait,barilla,ronzoni,buitoni,prego,ragu,rao,raos,classico,mccormick,lawrys,mortons,morton,kosher salt diamond,tabasco,crystal,franks,franks redhot,cholula,tapatio,huy fong,sriracha huy fong,wesson,crisco,mazola,bertolli,pam,gold medal,king arthur,pillsbury,bisquick,betty crocker,duncan hines,dominos,domino,imperial,c&h,uncle bens,mahatma,calrose botan,botan,nishiki,kokuho,kokuho rose,tamanishiki,homai,dynasty,yamasa,aloha,aloha shoyu,san-j,datu puti,silver swan,mama sita,mama sitas,ufc,jufran,rufina,tiparos,squid brand,three crabs,red boat,maggi,knorr,nissin,maruchan,sapporo ichiban,nongshim,indomie,lucky me,mccain,ore-ida,ore ida,simplot,cavendish,starkist,chicken of the sea,bumble bee,ligo,mega,555,century,century tuna,king oscar,bush,bushs,campbells,swanson,progresso,nabisco,keebler,lays,doritos,pepperidge farm,sara lee,entenmanns,dixie,solo,chinet,hefty,glad,ziploc,reynolds,saran,scott,charmin,bounty,cottonelle,kleenex,angel soft,brawny,clorox,lysol,dawn,palmolive,ajax,joy,tide,gain,dreyers,haagen-dazs,haagen dazs,ben & jerrys,breyers,blue bunny,coke,pepsi,sprite,gatorade,folgers,maxwell house,starbucks,lipton,nestle,hersheys,ghirardelli,coffee-mate,coffee mate,carnation".split(","));
/** "tyson" as Tyson. */
const typedBrand = (name: string) => name.replace(/(?<![a-z'])[a-z]/g, (c) => c.toUpperCase());

/** "What do you sell", "menu", "the full list". */
const BROWSES =
  /^(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening))[ ,!.]*)?(?:(?:so |ok )?what(?:s| all| else| (?:kinds?|types?|sorts?) of (?:things|stuff|food|products|items)| (?:products|items|things|stuff|flavou?rs|brands|kinds|types|sizes|foods?))? (?:(?:do|can|could) (?:you|u|ya|yall|i|we)(?: (?:guys|all))? )?(?:sell|have|carry|offer|stock|supply|got|get|available|buy|order|distribute)(?: (?:here|there|from you|for sale|available|in stock))?|(?:(?:can|could|may) (?:i|we) )?(?:(?:show|see|view|browse|look at|send)(?: (?:me|us))? )?(?:(?:the|your|a|all|full|whole|entire|complete|product|item|price|food) )*(?:menu|catalog(?:ue)?|list|products?|items?|everything|inventory|all|stuff))[ ?.!]*$/;
/** "Something cheaper than", "a better one than". */
const OTHER_THAN = /^(.*?)\b(?:(?:something|anything|some|any|one|ones|a brand|brands|options?) )?(?:(?:a (?:bit|little|lot)|that(?:.?s| is)|much|way) )*(?:cheaper|less expensive|less pricey|lower(?: priced| price)?|better(?: priced)?|other|milder|different) than (?:the |our |my |your )?(.+?)[?.! ]*$/;
/** "Soy sauce, Kikkoman only": one thing, when both are on a line. With nothing at all for the second, none of the first is what they want. */
function together(a: string, b: string, only: string, pages: Book): "one" | "two" | "none" {
  const words = (text: string) => hear(withoutMany(text.replace(HOW_MANY, " "))).core;
  if (!words(a) || !words(b)) return "two";
  const both = lookUp(pages.every, pages, `${words(a)} ${words(b)}`, false);
  if (both && both.found.length > 0 && both.exact) return "one";
  const [other, thing] = [only === a ? b : a, only].map((text) => some(lookUp(pages.every, pages, words(text), false)));
  return other && !thing ? "none" : "two";
}
/** Whether a line prints REGULAR for the last thing typed: bacon, or pork hock. */
function printsRegular(before: string, pages: Book): boolean {
  const { words } = takeApart(hear(before.split(/[,;\n]/).filter((part) => /[a-z]{3}/.test(part)).at(-1) ?? "").core);
  return words.length > 0 && pages.every.some((l) => /\bREGULAR\b/.test(l.description) && words.every((w) => readLine(l).words.has(w)));
}
function searchFor(all: Line[], typed: string, noes: No[]): Searched {
  const text = typed.trim();
  const query = text.replace(/\s+/g, " ");
  const pages = bookOf(all);
  if (!query) return NOTHING;
  // "Rice -jasmine" is rice without it. PORK HOCK REGULAR -CANADA is a name.
  if (MINUS.test(withoutDashes(typed, pages)) && !dashed?.some((name) => name.includes(query.toLowerCase()))) return { ...NOTHING, kind: "unsure", no: true };
  const itself: Clause = { typed: query, search: query, name: query, out: [], note: false };
  if (byName(all, pages, query) || (shelved(query.toLowerCase()) && shelf(all, query.toLowerCase()))) return { ...NOTHING, ...answerOne(pages, itself, query, false) };

  if (BROWSES.test(query.toLowerCase().replace(/[’']/g, ""))) return { ...NOTHING, kind: "all", lines: all, browse: true };
  // "Something cheaper than Kikkoman" is the same thing from anyone else.
  const than = query.toLowerCase().match(OTHER_THAN);
  const brand = (than?.[2] ?? "").replace(/^(?:brand|the) | (?:brand|one|ones|kind)$/g, "");
  if (than && brand && brandsOf(pages.every).whole.has(plainTokens(brand).map((t) => t.key).join(""))) {
    const usual = oneThing(pages.every, pages, brand)?.found.map((l) => l.description.toLowerCase().replaceAll(brand, " ").match(/^[a-z ]+/)?.[0].trim() ?? "").find((name) => name);
    const thing = hear(than[1] ?? "").core || usual;
    if (thing) return { ...searchFor(all, `${thing}, no ${brand}`, noes), leftOut: [], no: true, rest: [thing] };
  }
  // What someone can't eat is read from all of it, before any of it comes apart.
  const need = needOf(query, pages);
  const service = serviceIn(query);
  const clauses = clausesOf(text, pages);
  withNoes(clauses, noes, text, typed.length - typed.trimStart().length, pages);
  // "Oxtail, no shrimp": what they can't have isn't something they're ordering.
  if (need?.diet && clauses.length > 1) for (const c of clauses) if (/^(?:(?:and|but|or) )?(?:no|not|nor|without|minus|never) /i.test(c.typed) && !/\d/.test(c.typed)) c.refusal = c.note = true;
  let things = clauses.filter((c) => !c.note);
  const leftOut = clauses.filter((c) => c.refusal).map((c) => c.typed.replace(/^(?:and|or|nor|but) /i, "").replace(/[\s,.;]*(?:please|pls|plz|thanks?|thank you)?[\s,.;!]*$/i, "") || c.typed);
  const rest = clauses.filter((c) => !c.refusal && !(clauses.length > 1 && SAYS_BYE.test(c.typed.toLowerCase().replace(/[.!,\s]+$/, ""))) && !(clauses.length > 1 && GREETS.test(c.typed.toLowerCase().replace(/[^a-z' ]/g, " ").trim()))).map((c) => { const need = needOf(c.typed, pages); return need ? need.rest : ruledOut(c.typed, pages).rest; });
  const answers: Pick<Found, "facts" | "to"> = { facts: things.length === 1 && things[0]?.search === query ? [] : (service?.facts ?? []), to: service?.to };

  // "Butter, need it without salt": the salt is about the butter, and the list can't be read that way.
  const apart = clauses.length > 1 && !need?.diet && clauses.some((c) => ((own) => own && !asksFor(own.rest))(needOf(c.search, pages)));
  const against = clauses.length > 1 && clauses.some((c) => !c.note && SAID_OF_IT.test(c.typed.toLowerCase()));
  const no = clauses.some((c) => c.out.length > 0 || c.maybeNot) || (need?.avoid.length ?? 0) > 0;
  if (apart || against || (unread(text, need, pages) && (things.length > 0 || no)) || clauses.some((c) => c.maybeNot && c.out.includes(UNREAD))) {
    const parts = clauses.filter((c) => !c.refusal).map((c): OrderPart => ({ typed: c.typed, name: c.name, kind: c.note ? "note" : "unsure", lines: [] }));
    return { ...NOTHING, ...answers, kind: things.length > 1 ? "order" : "unsure", parts: things.length > 1 ? parts : [], leftOut: things.length > 1 ? leftOut : [], no: true };
  }

  if (need?.diet) {
    const answer = (c: Clause): OrderPart => {
      const own = needOf(c.search, pages);
      const lines = own ? printing(all, pages, own) : [];
      const shown = lines.length > 0 ? lines : byItsNumber(c.typed, pages, need);
      return { typed: c.typed, name: c.name, kind: c.note ? "note" : lines.length > 0 ? "all" : "unsure", lines: shown };
    };
    if (things.length > 1) return { ...NOTHING, no, ...answers, kind: "order", parts: clauses.filter((c) => !c.refusal).map(answer), leftOut, rest };
    const lines = printing(all, pages, need, service ? (needOf(service.rest, pages)?.rest ?? need.rest) : need.rest);
    if (!lines[0]) return { ...NOTHING, no, ...answers, kind: "unsure", lines: byItsNumber(query, pages, need) };
    const left = leftOver(lines[0], (service?.rest ?? query).toLowerCase().replace(/\bor\b/g, " ")).filter((w) => !WANTING.has(w));
    return { ...NOTHING, no, ...answers, kind: left.length > 0 ? "closest" : "all", lines, rest };
  }

  // "Do you deliver to Dededo on Saturday" names nothing to look for. Neither does "on" or "free" by itself.
  if (!need?.diet && things.every((c) => namesNothing(serviceIn(c.typed)?.rest ?? c.search, pages, !!service?.facts.length))) {
    things = [];
    answers.facts = service?.facts ?? [];
  }
  const open = !/[\s?.!,;]$/.test(typed);
  const asWritten = (c: Clause) => open && query.toLowerCase().endsWith(hear(c.search).core);
  if (things.length > 1 && !/[,;\n]/.test(text)) {
    // "Pork and beans" is one thing.
    const one = answerOne(pages, itself, query, false);
    if (one.kind === "all") return { ...NOTHING, no, ...one, rest };
  }
  if (things.length === 1 && things[0]) {
    const row = oneThing(all, pages, hear(withoutDate(things[0].search)).core) ? null : inARow(things[0], pages);
    if (row) things = row;
  }
  // "Pouch" by itself is still a word on the list.
  if (things.length === 0 && /^[a-z]+$/i.test(query) && !NOT_A_THING.has(query.toLowerCase()) && pages.words.has(single(query.toLowerCase()))) things = clauses;
  if (things.length === 0) return answers.facts.length > 0 ? { ...NOTHING, no, ...answers, kind: "service" } : { ...NOTHING, no, kind: clauses.some((c) => (aboutIt(c.typed) && /\d/.test(c.typed)) || ERRAND.test(c.typed.toLowerCase().replace(/[^a-z' ]/g, " ").replace(/\s+/g, " ").trim())) ? "unsure" : "none" };
  if (things.length === 1 && things[0]) {
    const [thing] = things;
    const one = styled(pages, thing, thing.search === query ? query : (service?.rest ?? query), asWritten(thing));
    return { ...NOTHING, no, ...answers, ...one, leftOut: one.lines.length > 0 ? leftOut : [], rest };
  }
  const parts = (things.length > clauses.length ? things : clauses.filter((c) => !c.refusal)).map((c): OrderPart => {
    const { name } = c;
    if (c.note) return { typed: c.typed, name, kind: "note", lines: [] };
    const { kind, lines, close, produce, missed } = answerPart(pages, c, c === clauses.at(-1) && asWritten(c));
    const shown = lines.length > 0 ? lines : close;
    if (shown.length > 0) return { typed: c.typed, name, kind: lines.length > 0 ? kind : "closest", lines: shown, missed };
    // "Leave it at the back door" isn't something to find.
    const said = takeApart(name).all.every((w) => isEveryday(w) || FILLER.has(w));
    return { typed: c.typed, name, kind: produce ? "produce" : kind === "unsure" ? "unsure" : (said && name.includes(" ")) || (c.typed.search(TALK) >= 0 && !ASKING.test(c.typed.toLowerCase()) && !/^\W*\d/.test(c.typed)) ? "note" : "none", lines: [] };
  });
  return { ...NOTHING, no, ...answers, kind: "order", parts, leftOut, rest, produce: parts.some((p) => p.kind === "produce") };
}

/** Reads a line ahead of time, so the first search is as quick as the tenth. */
export function readAhead(line: Line) {
  readLine(line);
  shapeOf(line);
}

/** What the first search would otherwise set up all at once: the book of the list, our own words, and a first look. One at a time, with a breath between. */
export const FIRST_LOOKS: ((all: Line[]) => unknown)[] = [
  bookOf,
  (all) => knows(bookOf(all), "")("rice"),
  () => hear("need 2 cases of rice"),
  () => saysNo("need rice", printedNo ?? []),
  () => serviceIn("need rice"),
  (all) => needOf("need rice", bookOf(all)),
  (all) => ruledOut("need rice", bookOf(all)),
  (all) => clausesOf("need rice, oxtail", bookOf(all)),
  (all) => unsureWords("need rice, oxtail", knows(bookOf(all), ""), ["need rice"]),
  (all) => partsToShow(["need rice", "oxtail"], () => true, knows(bookOf(all), "")),
  (all) => readNoes("need rice", () => false, () => "none", () => null, () => false, () => null, () => false, (text) => brandAt(text, bookOf(all))?.end ?? 0, () => false),
  (all) => lookUp(all, bookOf(all), "rice", false),
  ...["rice", "need rice", "2 rice 1 oxtail"].map((typed) => (all: Line[]) => findLines(all, typed)),
];
