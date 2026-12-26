import { FOR_THE_OFFICE, hear } from "./hear";
import { allSay, needsIn, type Need } from "./needs";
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
import { ANIMALS, CARTON, CUTS, HOLDS, HOW, SHORT, SLIPS, VAGUE, isRealWord, isWholeWord } from "./words";

export type { Line } from "./read";

/** Lines that aren't what was asked for, under a heading that says so. */
export interface Aside {
  title: string;
  /** What to know about these before asking for one. */
  note?: string;
  lines: Line[];
}
/**
 * How a search went. `found` only ever holds the thing that was asked for. `says` is the whole answer in
 * words, including any part of the search the list can't meet.
 */
export interface Found {
  found: Line[];
  says: string;
  asides: Aside[];
  /** Everything typed was met. */
  exact: boolean;
  /** Words from the search that are on the list by themselves. */
  tries: string[];
  /** What was asked for, without the question around it. */
  thing: string;
  /** It came as a sentence, which goes in the message as it is. */
  sentence: boolean;
  /** Claims asked for: gluten free, halal. They go with every question. */
  needs: Need[];
  /** Found under another spelling, so asking for the spelling typed comes last. */
  respelled: boolean;
  /** More than one thing was asked for, each under its own heading. */
  several: boolean;
  /** A question about something other than what's on the list. */
  office: boolean;
  /** Fresh fruit or vegetables, which they carry chilled and don't print on the list. */
  produce: boolean;
}
const FOUND: Found = {
  found: [],
  says: "",
  asides: [],
  exact: true,
  tries: [],
  thing: "",
  sentence: false,
  needs: [],
  respelled: false,
  several: false,
  office: false,
  produce: false,
};

const count = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "item" : "items"}`;

/* ---------------------------------------------------------------- the search, taken apart */

/** One thing a line can meet or not, compared only with the field it belongs to. */
interface Part {
  says: string;
  weight: number;
  /** 2 when met, 1 when the whole case adds up to it, 0 when not. */
  met: (r: Read, line: Line) => 0 | 1 | 2;
  /** For a trade mark, the word it's kept as. */
  mark?: string;
  kind: "how" | "count" | "size" | "pack" | "number" | "code";
  size?: Size;
  /** What none of the lines do, for a list and for one line: ["comes in 5 oz", "doesn’t come in 5 oz"]. */
  not?: [none: string, one: string];
}
interface Asked {
  /** The words for the thing itself, and the ones about how it's prepared, in the order typed. */
  words: string[];
  /** Words after "in" or "with", which only say what the thing comes in. */
  within: string[];
  parts: Part[];
}

const FILLER = new Set("a an and of the for with x in n to or my some any please need want i we do you have is are there that this it s".split(" "));
const yes = (is: boolean) => (is ? 2 : 0);
const PIECES = /^(?:ct|pk|roll|doz)$/;

const UNIT_SAYS: Record<string, string> = { in: "inch", ct: "count", pk: "pack", comp: "compartment", l: "liter", doz: "dozen" };
const amount = ({ n, unit }: Size) => `${n.toLocaleString("en-US")} ${UNIT_SAYS[unit] ?? unit}${unit === "roll" && n !== 1 ? "s" : ""}`;

function sizePart(size: Size): Part {
  const says = amount(size);
  return {
    says,
    kind: "size",
    weight: 3,
    size,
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
const countPart = (pair: string): Part => ({
  says: pair.replace("u/", "U/"),
  kind: "count",
  weight: 6,
  met: (r) => yes(r.counts.has(pair)),
  not: [`is ${pair.replace("u/", "under ")}`, `isn’t ${pair.replace("u/", "under ")}`],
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
  const pair = nums.length === 2 && !can ? `${Number(nums[0])}/${Number(nums[1])}` : "";
  const shape = nums.join("x");
  const last = Number((nums[nums.length - 1] ?? "").replace("#", ""));
  const packs = nums.slice(0, -1).reduce((all, n) => all * Number(n), 1);
  // "4/10#" is ten pounds on an order sheet, and "6/10#" is a #10 can on a tin.
  const each = can ? (/#\d/.test(run) ? null : { n: last, unit: "lb" }) : unit ? { n: last, unit } : null;
  const isX = /x|×|\*|by/.test(run);
  const says = `${run.replace(/ ?(?:x|×|\*|by) ?/g, " × ").replace(/ ?\/ ?/g, "/")}${unit ? ` ${UNIT_SAYS[unit] ?? unit}` : ""}`;
  // 16/20 climbs, and nobody packs shrimp sixteen to a case. That's a count.
  const climbs = !isX && pair !== "" && Number(nums[0]) <= last && last <= 400 && (!unit || unit === "ct");
  return {
    says,
    kind: climbs ? "count" : "pack",
    weight: climbs ? 6 : 5,
    met: (r) => {
      if (r.packed.has(unit ? `${key}${unit}` : key)) return 2;
      if (each && r.each && r.packs === packs && sameSize(r.each, each, r.fluid)) return 2;
      if (pair && (!unit || unit === "ct" || unit === "in") && r.counts.has(pair)) return 2;
      if ((!unit || unit === "in" || unit === "ft") && [...r.shapes].some((s) => s === shape || s.startsWith(`${shape}x`))) return 2;
      return 0;
    },
    not: climbs ? [`is ${says}`, `isn’t ${says}`] : [`is packed ${says}`, `isn’t packed ${says}`],
  };
}

function takeApart(typed: string): Asked {
  const parts: Part[] = [];
  let t = ` ${joinUp(asTyped(typed))
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/(?<=\/\d+)p(?=\/\d)/g, "")
    .replace(/\bchicken tender\b/g, "chicken 1tender")} `;
  const take = (find: RegExp, read: (...m: string[]) => Part | null) => {
    t = t.replace(find, (...m: string[]) => {
      const part = read(...m);
      if (!part) return m[0] ?? "";
      parts.push(part);
      return " ";
    });
  };
  const mark = (word: string): Part => ({
    says: spoken(word),
    mark: word,
    kind: "how",
    weight: 4,
    met: (r) => yes(r.marks.has(word)),
    not: [`is marked ${spoken(word)}`, `isn’t marked ${spoken(word)}`],
  });

  // "1headon" and the rest: trade marks, already made into single words.
  take(/\b(1(?!tender)[a-z]+)\b/g, (_, word = "") => (spoken(word) === word ? null : mark(word)));
  take(/(?<=\s)#?(\d{4,})(?=\s)(?! (?:ct|count|pcs?|pieces?|[a-z]))/g, (_, code = "") => ({
    says: code,
    kind: "code",
    weight: 9,
    met: (r) => yes(r.codes.has(code) || r.packs * (r.each?.unit === "ct" ? r.each.n : 0) === Number(code)),
    not: [`has ${code} on it`, `doesn’t have ${code} on it`],
  }));
  take(/(?<=\s)(?:#|no\.? ?|number )(\d{1,2})(?=\s)(?: cans?\b| tins?\b)?/g, (_, n = "") => ({
    says: `#${n}`,
    kind: "pack",
    weight: 5,
    met: (r, line) => yes(new RegExp(`#${n}(?!\\d)|/${n}#`).test(line.packSize) || new RegExp(`#${n}(?!\\d)`).test(line.description)),
    not: [`comes in #${n}`, `doesn’t come in #${n}`],
  }));
  take(RUN, (_, run = "", unit) => runPart(run, typeof unit === "string" ? unit : ""));
  take(/(?<=\s)(?:u ?[/-]? ?|under )(\d{1,2})\b(?! ?(?:lb|oz|kg))/g, (_, n = "") => countPart(`u/${Number(n)}`));
  take(/(?<![\d./a-z])(\d+)-(\d+) ?(lbs?|oz|gal|gm?|#)?(?![a-z\d-])/g, (_, a = "", b = "", u) => {
    if (typeof u !== "string" || !u) return countPart(`${Number(a)}/${Number(b)}`);
    const unit = unitOf(u);
    const says = `${a}–${b} ${unit}`;
    return {
      says,
      kind: "size",
      weight: 3,
      met: (r) => yes(r.ranges.some(([x, y]) => x.unit === unit && x.n === num(a) && y.n === num(b))),
      not: [`is ${says}`, `isn’t ${says}`],
    };
  });
  take(SIZE, (_, n = "", u = "") => sizePart({ n: num(n), unit: unitOf(u) }));
  if (/\b(?:shrimp|prawns?)\b/.test(t) || parts.some((p) => p.mark === "1tiger"))
    take(/(?<=\s)(\d{1,3}) (\d{1,3})(?=\s)/g, (_, a = "", b = "") => (num(a) < num(b) ? countPart(`${Number(a)}/${Number(b)}`) : null));
  // "1000 clear cups" is how many. "sugar 50" is the pack.
  take(/(?<=\s)(\d+(?:\.\d+)?)(?=\s+([a-z])?)/g, (_, n = "", word) => {
    const many = Number(n);
    const counted = typeof word === "string" && word !== "";
    const says = many.toLocaleString("en-US");
    return {
      says: counted ? `${says} count` : says,
      kind: "number",
      weight: 3,
      met: (r) => {
        const pieces = PIECES.test(r.each?.unit ?? "");
        if (r.numbers.has(String(many)) || (pieces && r.each?.n === many) || (!counted && (r.each?.n === many || r.packs === many))) return 2;
        if (pieces && r.each && r.each.n * r.packs === many) return 1;
        return counted && r.packs === many ? 2 : 0;
      },
      not: counted ? [`comes ${says} to a pack or case`, `doesn’t come ${says} to a pack or case`] : [`is marked ${says}`, `isn’t marked ${says}`],
    };
  });
  // "vinegar gallon"
  if (!parts.some((p) => p.kind === "size")) take(/\b(gallons?|gal|quarts?|dozen|kilos?|kg)\b/g, (_, u = "") => sizePart({ n: 1, unit: unitOf(u) }));

  const words = wordsIn(t)
    .map((w) => SHORT[w] ?? w)
    .filter((w) => !FILLER.has(w) && !/^(lb|oz|kg|gm|ct|pc|ltr|inch|count|pound|ounce|piece|pk)$/.test(w));
  const left = words.filter((w) => !CARTON.has(w));
  for (const w of [...left]) {
    if (!w.startsWith("1") || w === "1tender") continue;
    left.splice(left.indexOf(w), 1);
    parts.push(mark(w));
  }
  const after = t.match(/^ +\S.*? (?:in|with|w|for) (.+)$/)?.[1];
  return { words: left.length > 0 ? left : parts.length > 0 ? [] : words, within: after ? wordsIn(after) : [], parts };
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
  if (!by && (typed.length < 4 || /\d/.test(typed) || isRealWord(typed))) return [];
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
    const brand = words.some((w) => r.brand.has(w));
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
  [/^(nuts?|dried goods)$/, "dry", "dried"],
];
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
          common: words.length === 1 && listed(words[0] ?? ""),
        };
      }
  return null;
}

/* ---------------------------------------------------------------- the answer */

const quoted = (s: string) => `“${s}”`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const join = (words: string[]) => words.map(spoken).join(" ");
const CLOSE = "Not the same, but close";

/** Lines for something else that a kitchen might take instead, nearest first. */
function closeTo(all: Line[], words: string[]): { lines: Line[]; says: string } {
  let says = "";
  const rows = inOrder(all.filter((line) => readLine(line).near.length > 0), words).flatMap((line) => {
    const r = readLine(line);
    const near = r.near.find(
      ({ tokens }) =>
        tokens.length > 0 &&
        tokens.every((t) => words.includes(t)) &&
        words.every((w) => tokens.includes(w) || r.words.has(w) || HOW.has(w))
    );
    if (near?.says) says = near.says;
    return near ? [{ line, rank: near.rank }] : [];
  });
  return { lines: rows.sort((a, b) => a.rank - b.rank).map((row) => row.line), says };
}

/** "Smoked", not the "smoke" it's kept as. */
const asWritten = (typed: string, word: string) =>
  typed
    .toLowerCase()
    .split(/[^a-z]+/)
    .find((w) => single(w) === word) ?? spoken(word);

/** "None of these 8 items comes in 5 oz." Whole sentences, never made from the words typed. */
function noneOf(n: number, unmet: Part[]): string {
  const [none, one] = [0, 1].map((i) => unmet.map((p) => p.not?.[i] ?? (i ? `doesn’t come in ${p.says}` : `comes in ${p.says}`)));
  return n === 1 ? `This one ${(one ?? []).join(" and ")}.` : `None of these ${n.toLocaleString("en-US")} items ${(none ?? []).join(" or ")}.`;
}
const NUMBER = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
/** "Two 40 lb cases." */
function casesOf(lines: Line[], says: string): string {
  const kind = lines.every((l) => l.uom === "CS") ? "case" : "pack";
  const n = lines.length;
  return n > 10 ? `${count(n)} in ${says} ${kind}s.` : `${NUMBER[n]} ${says} ${kind}${n === 1 ? "" : "s"}.`;
}

/** How far a line's count is from the one asked for. */
function countAway(r: Read, asked: string): number {
  const middle = (pair: string) => {
    const [a = "", b = ""] = pair.toLowerCase().split("/");
    return a === "u" ? Number(b) - 1 : (Number(a) + Number(b)) / 2;
  };
  return Math.min(999, ...[...r.counts].map((c) => Math.abs(middle(c) - middle(asked))));
}

/** An answer before it's put in the buyer's words. No `says` means every part was met. */
interface Reply {
  found: Line[];
  says: string;
  asides: Aside[];
  exact: boolean;
}

interface Question {
  typed: string;
  terms: Term[];
  how: string[];
  parts: Part[];
  said: string[];
  within?: string[];
  /** A cut the list doesn't have, of an animal it does. */
  dropped?: string[];
  /** Every one of the lines is the thing already: a brand by itself. */
  given?: boolean;
}
function answer(all: Line[], pages: Book, { typed, terms, how, parts, said, within = [], dropped = [], given = false }: Question): Reply | null {
  const before = terms.filter((term) => !within.includes(term.word)).length || terms.length;
  // A line that's only close to exactly this isn't this.
  const onlyClose = (r: Read) => r.near.some((n) => n.tokens.length === said.length && n.tokens.every((w, i) => w === said[i]));
  const things =
    terms.length > 0
      ? all.filter((line) => isThing(readLine(line), terms, pages, before) && !onlyClose(readLine(line)))
      : all;
  if (things.length === 0) return null;
  const lacks = (w: string): Part["not"] => [`says ${quoted(asWritten(typed, w))}`, `doesn’t say ${quoted(asWritten(typed, w))}`];
  const every: Part[] = [
    ...how.map((w): Part => ({ says: asWritten(typed, w), kind: "how", weight: 4, met: (r) => yes(r.words.has(w) || r.marks.has(w)), not: lacks(w) })),
    ...parts,
  ];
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

  const unmet = every.filter((_, i) => met[i] === 0);
  for (const cut of dropped) unmet.push({ says: cut, kind: "how", weight: 0, met: () => 0, not: lacks(cut) });
  const addsUp = every.find((_, i) => met[i] === 1);
  const asides: Aside[] = [];
  if (unmet.length === 0) {
    if (addsUp) return { found, says: casesOf(found, addsUp.says), asides, exact: true };
    const at = every.findIndex((p) => p.kind === "size" || p.kind === "number");
    if (at >= 0) {
      const adds = rows.filter((r) => r.met.every((m, i) => (i === at ? m === 1 : m === 2))).map((r) => r.line);
      if (adds.length > 0) asides.push({ title: `Adds up to ${every[at]?.says ?? ""} a case`, lines: ordered(adds, met) });
    }
    return { found, says: "", asides, exact: true };
  }
  const asked = unmet.find((p) => p.kind === "count");
  if (asked && found.some((l) => countAway(readLine(l), asked.says) < 999))
    found = found
      .map((line, i) => ({ line, i, away: countAway(readLine(line), asked.says) }))
      // Dried shrimp has no count to compare.
      .filter((row) => row.away < 999)
      .sort((a, b) => a.away - b.away || a.i - b.i)
      .map((r) => r.line);
  else if (asked) return { found, says: noneOf(found.length, unmet), asides, exact: false };
  return { found, says: `${noneOf(found.length, unmet)}${asked && found.length > 1 ? " The closest counts come first." : ""}`, asides, exact: false };
}

const inName = (l: Line, words: string[]) => {
  const r = readLine(l);
  return words.every((w) => r.raw.has(w) || r.words.has(w) || r.marks.has(w));
};
/** Packed the way that was asked for, with the words in the name, though it may be something else. */
function inTheName(all: Line[], words: string[], parts: Part[], but: Line[] = []) {
  const lines = all.filter((l) => inName(l, words) && parts.every((p) => p.met(readLine(l), l) > 0) && !but.includes(l));
  return { lines: inOrder(lines, words), what: `${parts.map((p) => p.says).join(", ")}, with ${quoted(join(words))} in the name` };
}

/** One reading of some words, spelled as they are. */
function read(all: Line[], pages: Book, text: string, open: boolean, given = false): Reply | null {
  const { words: list, within, parts } = takeApart(text);
  if (list.length === 0 && parts.length === 0) return given ? { found: all, says: "", asides: [], exact: true } : null;
  if (list.length === 0) {
    const reply = answer(all, pages, { typed: text, terms: [], how: [], parts, said: [], given });
    // "U15" is a count, and only shrimp is counted that way.
    return reply ?? (!given && parts.length === 1 && parts[0]?.says.startsWith("U/") ? read(all, pages, `${text} shrimp`, false) : null);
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
    const all3 = answer(all, pages, { typed: text, terms: [], how: held, parts, said: held });
    if (all3) return all3;
  }
  const named = thingWords.length > 0 ? thingWords : held;
  const how = thingWords.length > 0 ? held.filter((w) => HOW.has(w)) : [];
  const terms = named.map((w) => termFor(pages, w, open && w === list[list.length - 1]));
  let near = closeTo(all, held);
  // A tray can be the thing itself.
  if (near.lines.length === 0 && held !== list) near = closeTo(all, list);
  const close = (found: Line[]): Aside[] => {
    const lines = near.lines.filter((l) => !found.includes(l));
    return lines.length > 0 ? [{ title: CLOSE, lines }] : [];
  };
  const none = (asides: Aside[]): Reply => ({ found: [], says: near.says, asides, exact: false });
  if (terms.every((x): x is Term => !!x)) {
    const first = answer(all, pages, { typed: text, terms, how, parts, said: held, within });
    // "Whole milk" isn't milk with a part missing: there's something closer to offer.
    if (first && !first.exact && parts.length === 0 && near.lines.length > 0) return none(close([]));
    // "Shrimp 10/33 ct" is a pack of shrimp shumai. The pack is printed, and so is the word, and it says which.
    if (parts.length > 0) {
      const { lines, what } = inTheName(all, held, parts, first?.found);
      if (lines.length > 0) {
        const packed = parts.some((p) => p.kind === "pack" || p.kind === "count");
        if (!first || (packed && !first.exact))
          return { found: lines, says: `${count(lines.length)}: ${what}.`, asides: first ? [{ title: "Other packs", lines: first.found }] : [], exact: true };
        {
          const more = lines.filter((l) => !first.asides.some((a) => a.lines.includes(l)));
          if (more.length > 0) first.asides.push({ title: capital(what), lines: more });
        }
      }
    }
    if (first) {
      const word = terms[0];
      first.asides.push(...close(first.found));
      if (terms.length === 1 && word && !word.begun && how.length === 0 && parts.length === 0) {
        const also = all.filter((l) => {
          const r = readLine(l);
          return r.flat.includes(` ${word.word} `) && !r.heads.has(word.word) && !near.lines.includes(l) && !first.found.includes(l);
        });
        if (also.length > 0) first.asides.push({ title: `With ${quoted(spoken(word.word))} in the name`, lines: inOrder(also, [word.word]) });
      }
      return first;
    }
    // Everything typed is in the name, side by side, but the line is something else.
    const phrase = ` ${held.join(" ")} `;
    const besides = all.filter((l) => readLine(l).flat.includes(phrase) && !near.lines.includes(l));
    if (besides.length > 0 && parts.length === 0) {
      const f = none(close([]));
      f.says ||= `${besides.length === 1 ? "This one only has" : "These only have"} it in the name.`;
      f.asides.push({ title: `With ${quoted(join(held))} in the name`, lines: inOrder(besides, held) });
      return f;
    }
  }
  if (near.lines.length > 0) return none(close([]));
  // A cut we don't list of an animal we do.
  const animal = named.filter((w) => ANIMALS.has(w));
  const cuts = named.filter((w) => CUTS.has(w) && !ANIMALS.has(w));
  if (animal.length > 0 && cuts.length > 0 && animal.length + cuts.length === named.length) {
    const kept = animal.map((w) => termFor(pages, w, false));
    if (kept.every((x): x is Term => !!x)) return answer(all, pages, { typed: text, terms: kept, how: [], parts: [], said: animal, dropped: cuts });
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
  // "Spare ribs" are ribs, not ribs by Spare Time.
  if (partly && rest && plain && plain.found.length > 0) return plain;
  if (!rest || takeApart(rest).words.length + takeApart(rest).parts.length === 0) {
    const theirs = inOrder(lines, takeApart(text).words);
    if (!plain?.exact || plain.found.length === 0) return { found: theirs, says: "", asides: [], exact: true };
    if (common && plain.found.some((l) => !lines.includes(l) && inName(l, takeApart(text).words))) {
      const others = theirs.filter((l) => !plain.found.includes(l));
      if (others.length > 0) plain.asides.unshift({ title: `${lines[0]?.brand} brand`, lines: others });
      return plain;
    }
    // Best Foods makes mayonnaise. A food tray isn't one of theirs.
    const typedAll = wordsIn(plainText(text));
    const others = typedAll.length < plainTokens(text).length ? [] : plain.found.filter((l) => !lines.includes(l) && inName(l, typedAll));
    return { found: [...theirs, ...others], says: "", asides: others.length > 0 ? plain.asides : [], exact: true };
  }
  if (common && plain?.exact && plain.found.length > 0) return plain;
  const theirs = read(lines, pages, rest, open, true);
  if (theirs && !theirs.exact && theirs.found.length > 0) {
    // "Franks 5/4 lb" is hot dogs, though Frank's is a brand of sauce.
    const { words, parts } = takeApart(text);
    const { lines: named, what } = parts.length > 0 ? inTheName(all, words, parts) : { lines: [], what: "" };
    if (named.length > 0) return { found: named, says: `${count(named.length)}: ${what}.`, asides: [{ title: `${lines[0]?.brand} brand`, lines: theirs.found }], exact: true };
  }
  if (theirs && theirs.found.length > 0) return theirs;
  // "French fries" are fries, though French's makes mustard.
  if (plain && plain.found.length > 0 && plain.exact && takeApart(text).words.length > takeApart(rest).words.length) return plain;
  // "Dragon drinking" is their DRINKING WATER: everything typed is there, if not as the name of the thing.
  const { words, parts } = takeApart(rest);
  const having = lines.filter((l) => inName(l, words) && parts.every((p) => p.met(readLine(l), l) > 0));
  if (having.length > 0) return { found: inOrder(having, words), says: "", asides: [], exact: true };
  if (common) return null;
  // "Tabasco in small bottles": it's theirs, and the list doesn't say small.
  if (words.length > 0 && words.every((w) => HOW.has(w) || HOLDS.has(w))) return answer(lines, pages, { typed: text, terms: [], how: words.filter((w) => HOW.has(w)), parts, said: [], given: true });
  // They list the brand, and they list the thing, but not that brand of it.
  const others = read(all, pages, rest, open);
  return {
    found: [],
    says: "",
    asides: [
      ...(others && others.exact && others.found.length > 0 ? [{ title: CLOSE, note: "These are other brands.", lines: others.found }] : (others?.asides ?? []).slice(0, 1)),
      { title: `More from ${lines[0]?.brand}`, lines: inOrder(lines, []) },
    ],
    exact: false,
  };
}

const asPrinted = (s: string) => plainText(s).replace(/[^a-z0-9]+/g, " ").trim();
let printedNames: Map<string, Line[]> | null = null;
/** A name typed just as it's printed, with or without the brand or the pack after it. */
function byName(all: Line[], { every }: Book, text: string): Line[] | null {
  if (!printedNames) {
    printedNames = new Map();
    for (const line of every) {
      const key = asPrinted(line.description);
      printedNames.set(key, [...(printedNames.get(key) ?? []), line]);
    }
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
  const named = byName(all, pages, text);
  if (named) return { found: named, says: "", asides: [], exact: true };
  const whole = shelf(all, text.toLowerCase());
  if (whole) return { found: whole, says: "", asides: [], exact: true };
  return branded(all, pages, text, open) ?? read(all, pages, text, open);
}

const some = (reply: Reply | null): reply is Reply => !!reply && (reply.found.length > 0 || reply.asides.length > 0);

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

type Answered = Pick<Found, "found" | "says" | "asides" | "exact"> & Partial<Found>;

/** The answer for one thing. `shown` is how it's quoted back. */
function lookUp(all: Line[], pages: Book, core: string, shown: string, open: boolean): Answered | null {
  const put = (reply: Reply): Answered => ({
    ...reply,
    says: reply.says && reply.found.length > 0 ? reply.says : reply.found.length > 0 ? `${count(reply.found.length)} for ${quoted(shown)}.` : `Nothing on the list matches ${quoted(shown)}.${reply.says ? ` ${reply.says}` : ""}`,
  });
  const plain = look(all, pages, core, open);
  if (some(plain)) return put(plain);
  for (const text of otherSpacings(pages, core, all)) {
    const reply = look(all, pages, text, false);
    if (reply && reply.found.length > 0) return put(reply);
  }
  // "Soda" is only there in BAKING SODA.
  const words = wordsIn(plainText(core)).filter((w) => !FILLER.has(w) && !CARTON.has(w));
  const phrase = ` ${words.join(" ")} `;
  const besides = words.length > 0 && !/\d/.test(core) ? all.filter((l) => ` ${wordsIn(plainText(l.description)).join(" ")} `.includes(phrase)) : [];
  if (besides.length > 0)
    return {
      found: [],
      says: `Nothing on the list matches ${quoted(shown)}. ${besides.length === 1 ? "This one only has" : "These only have"} it in the name.`,
      asides: [{ title: `With ${quoted(words.join(" "))} in the name`, lines: inOrder(besides, words) }],
      exact: false,
    };
  for (const text of otherSpellings(pages, core, open)) {
    const reply = look(all, pages, text, false);
    if (!some(reply)) continue;
    const lead = reply.found.length === 0 ? `Nothing on the list matches ${quoted(text)}.` : reply.says || `${count(reply.found.length)} for ${quoted(text)}.`;
    return { ...reply, says: `${lead} Nothing is spelled ${quoted(shown)}.`, exact: false, respelled: reply.found.length > 0 };
  }
  return null;
}

/* ---------------------------------------------------------------- item numbers */

let byNumber: Map<string, Line> | null = null;
let byValue: Map<number, Line[]> | null = null;
const NUMBERED = /^(?:(?:item|items|product|code|sku|number|numbers|num|no|nos|and|or)\b[\s.:]*|[#\s,;&])*/;
/** One or more item numbers, exactly as they're printed, zeros and all. */
function numbered(all: Line[], typed: string, shown: string, late = false): Answered | null {
  byNumber ??= new Map(all.map((l) => [l.itemNumber, l]));
  if (!byValue) {
    byValue = new Map();
    for (const l of all) byValue.set(Number(l.itemNumber), [...(byValue.get(Number(l.itemNumber)) ?? []), l]);
  }
  const core = hear(typed).core.replace(/(?<![\d-])(\d{3})[ -](\d{3})(?![\d-])/, "$1$2");
  const digits = core.match(/(?<![\d./x-])\d+(?![\d./x-]| ?(?:lb|oz|ct|count|gal|g|ml|kg)\b)/g) ?? [];
  const exact = [...new Set(digits)].flatMap((n) => (n.length > 4 ? (byNumber?.get(n) ?? []) : []));
  if (exact.length > 0) {
    // 71020 and 071020 are two different things.
    const twins = exact.flatMap((l) => byValue?.get(Number(l.itemNumber)) ?? []).filter((l) => !exact.includes(l));
    return {
      found: exact,
      says: `${count(exact.length)} for ${quoted(shown)}.`,
      asides: twins.length > 0 ? [{ title: CLOSE, note: "The same number with a different zero in front. It’s another item.", lines: twins }] : [],
      exact: true,
    };
  }
  const only = core.replace(NUMBERED, "");
  if (!/^\d{2,}$/.test(only)) return null;
  const same = byValue.get(Number(only)) ?? [];
  const inName = all.filter((l) => readLine(l).codes.has(only));
  if (inName.length > 0 && only.length > 3)
    return { found: inName, says: `${count(inName.length)} with ${only} printed in the name.`, asides: same.length > 0 ? [{ title: CLOSE, note: "The same number with zeros in front.", lines: same }] : [], exact: true };
  const named = /[a-z#]/.test(core);
  if (same.length > 0 && (named || only.length > 2))
    return { found: same, says: `Item ${same.map((l) => l.itemNumber).join(" and ")}. We print it with zeros in front.`, asides: [], exact: true };
  if (only.length < 4 && !named && !late) return null;
  const starts = all.filter((l) => l.itemNumber.startsWith(only) || l.itemNumber.replace(/^0+/, "").startsWith(only));
  if (starts.length === 0 || only.length > 5) return { found: [], says: `No item number ${only} on the list.`, asides: [], exact: false };
  return { found: starts, says: `No item ${only}. ${count(starts.length)} start${starts.length === 1 ? "s" : ""} with it.`, asides: [], exact: false };
}

/* ---------------------------------------------------------------- what someone can and can't eat */

function claimed(all: Line[], pages: Book, needs: Need[], core: string, shown: string, open: boolean): Answered {
  const says = allSay(needs);
  const has = (l: Line) => needs.every((n) => n.printed.test(l.description));
  const printed = all.filter(has);
  const sayIt = (n: number) => `${count(n)} ${n === 1 ? "says" : "say"} ${says}.`;
  const { words, parts } = takeApart(core);
  if (words.every((w) => CARTON.has(w)) && parts.length === 0)
    return printed.length > 0
      ? { found: printed, says: sayIt(printed.length), asides: [], exact: true }
      : { found: [], says: `Nothing on the list says ${says}. Ask us.`, asides: [], exact: false };
  const right = printed.length > 0 ? lookUp(printed, pages, core, shown, open) : null;
  if (right && right.found.length > 0)
    return { ...right, says: right.exact ? sayIt(right.found.length) : `${sayIt(right.found.length)} ${right.says}`, asides: [] };

  const other = lookUp(all, pages, core, shown, open);
  const lines = (other?.found.length ? other.found : (other?.asides.find((a) => a.title === CLOSE)?.lines ?? [])).filter(
    (l) => !has(l) && !needs.some((n) => n.never?.test(l.description))
  );
  const asides: Aside[] = [];
  const placed = new Set<Line>();
  if (needs.length === 1)
    for (const nearly of needs[0]?.nearly ?? []) {
      const some = lines.filter((l) => !placed.has(l) && nearly.printed.test(l.description));
      some.forEach((l) => placed.add(l));
      if (some.length > 0) asides.push({ title: `These say ${quoted(nearly.says)}`, note: `That’s how it’s printed. It isn’t the same as ${says}.`, lines: some });
    }
  const rest = lines.filter((l) => !placed.has(l));
  if (rest.length > 0) asides.push({ title: CLOSE, note: `The list doesn’t say whether these are ${allSay(needs, "or")}. Ask us first.`, lines: rest });
  if (printed.length > 0) asides.push({ title: `These do say ${says}`, lines: printed });
  return {
    found: [],
    says: printed.length > 0 ? `Nothing that matches says ${says}. Ask us.` : `Nothing on the list says ${says}. Ask us.`,
    asides,
    exact: false,
  };
}

/* ---------------------------------------------------------------- the search */

const SEPARATE = /\s*(?:[,;+\n]|\band\b|&|\bplus\b|\balso\b|\bor\b)\s*/;
/** "Rice, oxtail and calamari": each found by itself, or none of them are. */
function eachOf(all: Line[], pages: Book, core: string): Answered | null {
  const things: string[] = [];
  for (const part of core.split(SEPARATE)) {
    const thing = hear(part).core;
    if (!thing) continue;
    // "Jasmine rice, 25 lb" is one thing and its size.
    if (things.length > 0 && takeApart(thing).words.length === 0) things.push(`${things.pop() ?? ""} ${thing}`);
    else things.push(thing);
  }
  if (things.length < 2 || things.length > 8) return null;
  const answers = things.map((t) => ({ t, reply: lookUp(all, pages, t, t, false) }));
  if (!answers.some(({ reply }) => reply && reply.found.length > 0 && !reply.respelled)) return null;
  const missed = answers.filter(({ reply }) => !reply || reply.found.length === 0).map(({ t }) => quoted(t));
  return {
    found: [],
    says: missed.length > 0 ? `You asked for ${things.length} things. Nothing on the list matches ${missed.join(" or ")}.` : `You asked for ${things.length} things. Each has its own part below.`,
    asides: answers.flatMap(({ t, reply }) =>
      reply && reply.found.length > 0 ? [{ title: capital(t), note: reply.says, lines: reply.found }] : []
    ),
    exact: false,
    several: true,
  };
}

const CHILLED =
  /\b(?:produce|fruits?|vegetables?|veggies|berries|greens|herbs|lettuce|romaine|cabbages?|kale|spinach|celery|carrots?|cucumbers?|tomato(?:es)?|onions?|scallions?|leeks?|garlic|ginger|potato(?:es)?|bell ?peppers?|peppers?|jalapenos?|broccoli|cauliflower|zucchini|squash|eggplants?|radish|daikon|bok ?choy|asparagus|mushrooms?|beansprouts?|bean sprouts?|cilantro|parsley|basil|mint|avocados?|apples?|bananas?|oranges?|lemons?|limes?|grapes?|melons?|watermelons?|cantaloupes?|honeydew|papayas?|mango(?:es)?|pineapples?|strawberr(?:y|ies)|blueberr(?:y|ies)|raspberr(?:y|ies)|pears?|peach(?:es)?|plums?|kiwis?|dragon ?fruit)\b/;
/** Asked for as fresh, or something that's only ever sold fresh and isn't on the list. */
function isProduce(core: string, found: boolean): boolean {
  if (/\b(?:fresh|chilled)\b/.test(core)) return CHILLED.test(core) && !/\b(?:juice|paste|sauce|powder|frozen|canned)\b/.test(core);
  const word = core.replace(/s$/, "");
  return !found && CHILLED.test(core) && core.split(" ").length < 3 && !/\b(?:juice|jam|jelly|pie|sauce|chips?|powder|oil|candy|cake|syrup|dried|canned|frozen)\b/.test(word);
}

/** Search the list. */
export function findLines(all: Line[], typed: string): Found {
  const query = typed.trim().replace(/\s+/g, " ");
  const pages = bookOf(all);
  const { needs, rest } = needsIn(query);
  const heard = hear(rest);
  const { core } = heard;
  const claims = needs.map((n) => n.says).join(" ");
  const sentence = heard.sentence || (needs.length > 0 && hear(query).sentence);
  const thing = sentence ? [claims, core].filter(Boolean).join(" ") : query;
  const open = !/[\s?.!]$/.test(typed) && rest.endsWith(core);
  const done = (a: Answered): Found => ({ ...FOUND, thing, sentence, needs, ...a, produce: isProduce(core, a.found.length > 0) });

  const named = byName(all, pages, query);
  if (named) {
    // "Coconut cream" is one line's whole name, and what three others are.
    const more = needs.length > 0 ? null : (branded(all, pages, core, false) ?? read(all, pages, core, false));
    const found = [...named, ...(more?.exact ? more.found.filter((l) => !named.includes(l)) : [])];
    return done({ found, says: `${count(found.length)} for ${quoted(query)}.`, asides: more?.exact ? more.asides : [], exact: true, needs: [] });
  }
  const number = needs.length === 0 && numbered(all, query, sentence ? core : query);
  if (number) return done(number);
  if (needs.length > 0) return done(claimed(all, pages, needs, core, thing, open));
  const apart = takeApart(core);
  // Nothing named yet: "do you have" is still being typed. "---" isn't anything.
  if (apart.words.length === 0 && apart.parts.length === 0 && !brandIn(all, core, pages))
    return core ? done({ found: [], says: `Nothing on the list matches ${quoted(query)}.`, asides: [], exact: false }) : done({ found: all, says: `${count(all.length)}.`, asides: [], exact: true });

  let one = lookUp(all, pages, core, sentence ? core : query, open);
  // "Imitation crab for california rolls": what it's for doesn't change what it is.
  const meantFor = one || SEPARATE.test(core) ? "" : (core.match(/^(.+?) (?:for|with|to (?:make|use|put|go)) \S/)?.[1] ?? "");
  if (meantFor) one = lookUp(all, pages, meantFor, meantFor, false);
  if (one && (one.found.length === 0 || !one.exact || one.respelled) && SEPARATE.test(core)) {
    const several = eachOf(all, pages, core);
    if (several) return done(several);
  }
  if (one) {
    if (heard.packs) one.found = [...one.found].sort((a, b) => Number(readLine(b).packs === heard.packs) - Number(readLine(a).packs === heard.packs));
    return done(one);
  }
  const several = eachOf(all, pages, core) ?? (heard.full !== core ? eachOf(all, pages, heard.full) : null);
  if (several) return done(several);
  const started = /^\d{3}$/.test(core) && numbered(all, query, query, true);
  if (started) return done(started);
  if (FOR_THE_OFFICE.test(query.toLowerCase())) return done({ found: [], says: "The list can’t answer that. Call us, or ask here.", asides: [], exact: false, office: true });

  const { words } = apart;
  const tries = words.filter((w) => {
    if (VAGUE.has(w) || HOW.has(w) || w.length < 4) return false;
    return all.some((l) => readLine(l).heads.has(w) && readLine(l).flat.includes(` ${w} `));
  });
  return done({
    found: [],
    says: `Nothing on the list matches ${quoted(thing)}.`,
    asides: [],
    exact: false,
    tries: words.length > 1 ? [...new Set(tries)].reverse().slice(0, 2).map(spoken) : [],
  });
}

/** Reads a line ahead of time, so the first search is as quick as the tenth. */
export function readAhead(line: Line) {
  readLine(line);
  shapeOf(line);
}
