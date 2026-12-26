import { spellOut } from "./plain";
import {
  FORMS,
  PACK,
  PAIR,
  SHAPE,
  SIZE,
  joinUp,
  nameWords,
  num,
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
}

const count = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "item" : "items"}`;

/* ---------------------------------------------------------------- the search, taken apart */

/** One thing a line can meet or not, compared only with the field it belongs to. */
interface Part {
  says: string;
  weight: number;
  /** 2 when met, 1 when the case only adds up to it, 0 when not. */
  met: (r: Read, line: Line) => 0 | 1 | 2;
  /** For a trade mark, the word it's kept as. */
  mark?: string;
  kind: "how" | "count" | "size" | "pack" | "shape" | "number" | "code";
  size?: Size;
}
interface Asked {
  /** The words for the thing itself, and the ones about how it's prepared, in the order typed. */
  words: string[];
  /** Words after "in" or "with", which only say what the thing comes in. */
  within: string[];
  parts: Part[];
}

const FILLER = new Set("a an and of the for with x in n to or my some any please need want i".split(" "));
const yes = (is: boolean) => (is ? 2 : 0);

function sizePart(size: Size, says: string): Part {
  return {
    says,
    kind: "size",
    weight: 3,
    size,
    met: (r) => {
      if (r.each && sameSize(r.each, size)) return 2;
      if (r.sizes.some((s) => sameSize(s, size))) return 2;
      if (r.ranges.some(([a, b]) => a.unit === size.unit && a.n <= size.n && size.n <= b.n)) return 2;
      return r.each && r.packs > 1 && sameSize({ n: r.each.n * r.packs, unit: r.each.unit }, size) ? 1 : 0;
    },
  };
}

function takeApart(typed: string): Asked {
  const parts: Part[] = [];
  let t = ` ${joinUp(asTyped(typed)).replace(/\b(?:in|on) stock\b/g, "").replace(/\bchicken tender\b/g, "chicken 1tender")} `;
  const take = (find: RegExp, read: (...m: string[]) => Part | null) => {
    t = t.replace(find, (...m: string[]) => {
      const part = read(...m);
      if (!part) return m[0] ?? "";
      parts.push(part);
      return " ";
    });
  };
  const countPart = (pair: string): Part => ({
    says: pair,
    kind: "count",
    weight: 6,
    met: (r) => yes(r.counts.has(pair)),
  });

  // "1headon" and the rest: trade marks, already made into single words.
  take(/\b(1(?!tender)[a-z]+)\b/g, (_, mark = "") => ({
    says: spoken(mark),
    mark,
    kind: "how",
    weight: 4,
    met: (r) => yes(r.marks.has(mark)),
  }));
  take(/(?<=\s)#?0*(\d{4,})(?=\s)/g, (_, code = "") => ({
    says: code,
    kind: "code",
    weight: 9,
    met: (r) => yes(r.codes.has(code)),
  }));
  take(/(?<=\s)#(\d{1,2})(?=\s)(?: cans?)?/g, (_, n = "") => ({
    says: `#${n}`,
    kind: "pack",
    weight: 5,
    met: (_r, line) => yes(new RegExp(`#${n}(?!\\d)|/${n}#`).test(line.packSize)),
  }));
  take(SHAPE, (_, a = "", b = "", c) => {
    const shape = [a, b, typeof c === "string" ? c : ""].filter(Boolean).join("x");
    return { says: shape, kind: "shape", weight: 4, met: (r) => yes([...r.shapes].some((s) => s === shape || s.startsWith(`${shape}x`))) };
  });
  take(PACK, (_, a = "", b = "", u = "") => {
    const each = { n: num(b), unit: unitOf(u) };
    const pair = `${Number(a)}/${Number(b)}`;
    // "16/20 ct" is a count to the pound, and 3/8 inch is a cut. Everything else with a unit is a pack.
    if (each.unit === "in" || (each.unit === "ct" && num(a) < num(b) && num(b) <= 200)) return countPart(pair);
    return {
      says: `${a}/${b} ${each.unit}`,
      kind: "pack",
      weight: 5,
      met: (r) => yes(r.packs === num(a) && !!r.each && sameSize(r.each, each)),
    };
  });
  take(/\b(?:u ?[/-]? ?|under )(\d{1,2})\b(?! ?(?:lb|oz|kg))/g, (_, n = "") => countPart(`u/${Number(n)}`));
  take(/(?<![\d./a-z])(\d+)-(\d+) ?(lbs?|oz|gal|gm?|#)?(?![a-z\d-])/g, (_, a = "", b = "", u) => {
    if (typeof u !== "string" || !u) return countPart(`${Number(a)}/${Number(b)}`);
    const unit = unitOf(u);
    return {
      says: `${a}–${b} ${unit}`,
      kind: "size",
      weight: 3,
      met: (r) => yes(r.ranges.some(([x, y]) => x.unit === unit && x.n === num(a) && y.n === num(b))),
    };
  });
  take(SIZE, (_, n = "", u = "") => sizePart({ n: num(n), unit: unitOf(u) }, `${num(n)} ${unitOf(u) === "in" ? "inch" : unitOf(u) === "comp" ? "compartment" : unitOf(u)}`));
  take(PAIR, (_, a = "", b = "") => {
    const pair = `${Number(a)}/${Number(b)}`;
    // Shrimp and shellfish are sold by the count. A chicken wing isn't, so there "4/10" is the case as it's printed.
    if (!/\b(?:chicken|beef|pork|wings?|thighs?|breasts?|turkey|sauce|cheese|butter|sausage)\b/.test(t)) return countPart(pair);
    return {
      says: pair,
      kind: "pack",
      weight: 5,
      met: (r) => yes(r.counts.has(pair) || (r.packs === num(a) && r.each?.n === num(b))),
    };
  });
  if (/\b(?:shrimp|prawns?)\b/.test(t)) take(/(?<=\s)(\d{1,3}) (\d{1,3})(?=\s)/g, (_, a = "", b = "") => (num(a) < num(b) ? countPart(`${Number(a)}/${Number(b)}`) : null));
  take(/(?<=\s)(\d+(?:\.\d+)?)(?=\s)/g, (_, n = "") => {
    const whole = String(Number(n));
    return {
      says: n,
      kind: "number",
      weight: 3,
      met: (r) => yes(r.numbers.has(whole) || r.packs === Number(n) || r.each?.n === Number(n)),
    };
  });
  // "vinegar gallon"
  if (!parts.some((p) => p.kind === "size"))
    take(/\b(gallons?|gal|quarts?|dozen)\b/g, (_, u = "") => sizePart({ n: 1, unit: unitOf(u) }, `1 ${u.replace(/s$/, "")}`));

  const words = wordsIn(t)
    .map((w) => SHORT[w] ?? w)
    .filter((w) => !FILLER.has(w) && !/^(lb|oz|kg|gm|ct|pc|ltr|inch|count|pound|ounce|piece)$/.test(w));
  const left = words.filter((w) => !CARTON.has(w));
  for (const w of [...left]) {
    if (!w.startsWith("1") || w === "1tender") continue;
    left.splice(left.indexOf(w), 1);
    parts.push({ says: spoken(w), mark: w, kind: "how", weight: 4, met: (r) => yes(r.marks.has(w)) });
  }
  const after = t.match(/^ +\S.*? (?:in|with|w|for) (.+)$/)?.[1];
  return { words: left.length > 0 ? left : words, within: after ? wordsIn(after) : [], parts };
}

/* ---------------------------------------------------------------- the words of the list */

interface Word {
  lines: number;
  /** In the name of something to eat. */
  food: boolean;
  printed: boolean;
}
interface Book {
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
  return (book = { words, brands });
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
  if (by) return [by];
  if (typed.length < 4 || /\d/.test(typed) || isRealWord(typed)) return [];
  const near: { word: string; score: number }[] = [];
  const weigh = (word: string, { lines, food, printed }: Word) => {
    if (word.length < 4 || word[0] !== typed[0] || Math.abs(word.length - typed.length) > 2 || /\d/.test(word)) return;
    const allowed = printed && typed.length >= 7 && word[1] === typed[1] ? 2 : 1;
    const needed = slips(typed, word);
    if (needed <= allowed) near.push({ word, score: needed * 1000 - (food ? 400 : 0) - Math.min(lines, 300) });
  };
  for (const [word, known] of words) weigh(word, known);
  for (const word of brands) if (!words.has(word) && word.length > 4) weigh(word, { lines: 1, food: false, printed: true });
  return near.sort((a, b) => a.score - b.score).map((n) => n.word).slice(0, 6);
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
  if (!last || isWholeWord(word)) return null;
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
    // "Crab" and "Squid" are brands here too. A brand that's also a food only counts by itself.
    else if (meets(r.brand, term) && (!words.has(term.word) || terms.length === 1)) continue;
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
  [/^cleaning( supplies| products?)?$|^cleaners?$|^janitorial( supplies)?$/, "household", "cleaning"],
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

/* ---------------------------------------------------------------- the answer */

const quoted = (s: string) => `“${s}”`;
const join = (words: string[]) => words.map(spoken).join(" ");

/** What was asked for in the buyer's own words, without its numbers and without the words in `less`. */
function inTheirWords(typed: string, less: string[] = []): string {
  let t = ` ${asTyped(typed.toLowerCase())} `;
  for (const numbers of [PACK, SHAPE, SIZE, PAIR]) t = t.replace(numbers, " ");
  return t
    .replace(/#\d{1,2} cans?\b/g, " ")
    .replace(/#?\b\d[\d.,-]*(?=\s)/g, " ")
    .replace(/\bu ?[/-]? ?(?=\s)/g, " ")
    .split(/\s+/)
    .filter((w) => w && !less.includes(w) && !less.includes(single(w)) && !CARTON.has(w) && !/^(gallons?|quarts?|dozen)$/.test(w))
    .map(spoken)
    .join(" ")
    .replace(/^(a|an|the|of|for|with|and|in) |( a| an| the| of| for| with| and| in)+$/g, "");
}

function nothing(typed: string, tries: string[] = [], asides: Aside[] = [], more = ""): Found {
  return { found: [], says: `Nothing on the list for ${quoted(typed)}.${more ? ` ${more}` : ""}`, asides, exact: false, tries };
}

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

/** "No 40 lb case of chicken wings." */
function missing(unmet: Part[], thing: string): string {
  const before = unmet.filter((p) => p.kind !== "size" && p.kind !== "pack").map((p) => p.says);
  const size = unmet.find((p) => p.kind === "size" || p.kind === "pack");
  const name = [...before, thing].filter(Boolean).join(" ");
  if (!size) return `No ${name} on the list.`;
  const cased = size.kind === "pack" || /lb|kg/.test(size.says);
  return cased ? `No ${size.says} case of ${name}.` : `No ${size.says} ${name} on the list.`;
}

/** How far a line's count is from the one asked for. */
function countAway(r: Read, asked: string): number {
  const middle = (pair: string) => {
    const [a = "", b = ""] = pair.split("/");
    return a === "u" ? Number(b) : (Number(a) + Number(b)) / 2;
  };
  return Math.min(999, ...[...r.counts].map((c) => Math.abs(middle(c) - middle(asked))));
}

interface Question {
  /** What was typed, or what it was read as. */
  typed: string;
  terms: Term[];
  how: string[];
  parts: Part[];
  said: string[];
  within?: string[];
  /** A cut the list doesn't have, of an animal it does. */
  dropped?: string[];
}
function answer(all: Line[], { typed, terms, how, parts, said, within = [], dropped = [] }: Question): Found | null {
  const pages = bookOf(all);
  const before = terms.filter((term) => !within.includes(term.word)).length || terms.length;
  // A line that's only close to exactly this isn't this.
  const onlyClose = (r: Read) => r.near.some((n) => n.tokens.length === said.length && n.tokens.every((w, i) => w === said[i]));
  const things =
    terms.length > 0
      ? all.filter((line) => isThing(readLine(line), terms, pages, before) && !onlyClose(readLine(line)))
      : all;
  if (things.length === 0) return null;
  const every: Part[] = [
    ...how.map((w): Part => ({ says: asWritten(typed, w), kind: "how", weight: 4, met: (r) => yes(r.words.has(w) || r.marks.has(w)) })),
    ...parts,
  ];
  const rows = things.map((line) => {
    const r = readLine(line);
    const met = every.map((p) => p.met(r, line));
    return { line, met, score: met.reduce<number>((sum, m, i) => sum + (m * (every[i]?.weight ?? 0)) / 2, 0) };
  });
  const best = Math.max(...rows.map((r) => r.score));
  const full = every.reduce((sum, p) => sum + p.weight, 0);
  // With nothing named, only a whole answer is an answer.
  if (terms.length === 0 && (every.length === 0 || (best < full && !rows.some((r) => r.met.every((m) => m > 0))))) return null;
  const ordered = (lines: Line[], met: (0 | 1 | 2)[]) =>
    inOrder(lines, said.filter((w) => !HOW.has(w) || met[how.indexOf(w)] !== 0));
  const top = rows.filter((r) => r.score === best);
  const lead = ordered(top.map((r) => r.line), top[0]?.met ?? [])[0];
  const met = top.find((r) => r.line === lead)?.met ?? [];
  const alike = top.filter((r) => r.met.every((m, i) => m === met[i])).map((r) => r.line);
  let found = ordered(alike, met);
  // A count by itself is nearly always shrimp.
  if (terms.length === 0 && parts.some((p) => p.kind === "count")) {
    const shrimp = (l: Line) => (readLine(l).heads.has("shrimp") ? 0 : 1);
    found = [...found].sort((a, b) => shrimp(a) - shrimp(b));
  }

  const unmet = every.filter((_, i) => met[i] === 0);
  const addsUp = every.find((_, i) => met[i] === 1);
  const thing = inTheirWords(typed, [
    ...dropped,
    ...how.filter((_, i) => met[i] === 0),
    ...parts.filter((p, i) => p.mark && met[how.length + i] === 0).map((p) => p.mark ?? ""),
  ]);
  const asides: Aside[] = [];
  let says = "";
  if (unmet.length === 0 && !addsUp) {
    says =
      dropped.length > 0
        ? `No ${inTheirWords(typed)} on the list. The ${thing} we list: ${count(found.length)}.`
        : `${count(found.length)} for ${quoted(typed)}.`;
    const at = every.findIndex((p) => p.kind === "size");
    if (at >= 0 && every.length > 0) {
      const adds = rows.filter((r) => r.met.every((m, i) => (i === at ? m === 1 : m === 2))).map((r) => r.line);
      if (adds.length > 0) asides.push({ title: `Adds up to ${every[at]?.says ?? ""} a case`, lines: ordered(adds, met) });
    }
  } else if (unmet.length === 0 && addsUp) {
    says = thing ? `${missing([{ ...addsUp }], thing)} These add up to ${addsUp.says}: ${count(found.length)}.` : `Nothing packed ${addsUp.says}. These add up to it: ${count(found.length)}.`;
  } else {
    const asked = unmet.find((p) => p.kind === "count");
    if (asked) {
      found = found
        .map((line, i) => ({ line, i, away: countAway(readLine(line), asked.says) }))
        // Dried shrimp has no count to compare.
        .filter((row, _, list) => row.away < 999 || list.every((r) => r.away === 999))
        .sort((a, b) => a.away - b.away || a.i - b.i)
        .map((r) => r.line);
    }
    // There may be cooked shrimp, and 100/200 shrimp, and no shrimp that's both.
    const apart = rows.some((r) => unmet.every((p) => r.met[every.indexOf(p)] === 2));
    says = apart
      ? `Nothing on the list is all of ${quoted(typed)}. Without ${quoted(unmet.map((p) => p.says).join(" "))}: ${count(found.length)}.`
      : `${missing(unmet, thing)} The ${thing} we list${asked ? ", closest count first" : ""}: ${count(found.length)}.`;
  }
  return { found, says, asides, exact: unmet.length === 0 && !addsUp && dropped.length === 0, tries: [] };
}

/** Search the list. */
export function findLines(all: Line[], typed: string): Found {
  const query = typed.trim().replace(/\s+/g, " ");
  const whole = shelf(all, query.toLowerCase());
  if (whole) return { found: whole, says: `${count(whole.length)} for ${quoted(query)}.`, asides: [], exact: true, tries: [] };

  const pages = bookOf(all);
  const { words, within, parts } = takeApart(query);
  if (words.length === 0 && parts.length === 0) return { found: all, says: `${count(all.length)}.`, asides: [], exact: true, tries: [] };

  // An item number still being typed.
  const code = parts.find((p) => p.kind === "code");
  if (code && words.length === 0 && !all.some((l) => readLine(l).codes.has(code.says))) {
    const starts = all.filter((l) => l.itemNumber.replace(/^0+/, "").startsWith(code.says));
    if (starts.length === 0) return nothing(query);
    return { found: starts, says: `No item ${code.says}. Item numbers that start with it: ${count(starts.length)}.`, asides: [], exact: false, tries: [] };
  }

  const open = / $/.test(typed) ? -1 : words.length - 1;
  const read = (list: string[], text: string): Found | null => {
    const spelled = text !== query;
    // A bag of rice is rice. A trash bag is a bag.
    let held = list;
    if (list.length > 1 && list.some((w) => HOLDS.has(w))) {
      const without = list.filter((w) => !HOLDS.has(w));
      const terms = list.map((w) => termFor(pages, w, false));
      const real = terms.every((x): x is Term => !!x) && all.some((l) => isThing(readLine(l), terms, pages));
      if (without.length > 0 && !real) held = without;
    }
    const thingWords = held.filter((w) => !HOW.has(w));
    const named = thingWords.length > 0 ? thingWords : held;
    const how = thingWords.length > 0 ? held.filter((w) => HOW.has(w)) : [];
    const terms = named.map((w) => termFor(pages, w, w === list[open] && !spelled));
    let near = closeTo(all, held);
    // A tray can be the thing itself.
    if (near.lines.length === 0 && held !== list) near = closeTo(all, list);
    const close = (found: Line[]) => {
      const lines = near.lines.filter((l) => !found.includes(l));
      return lines.length > 0 ? [{ title: "Not the same, but close", lines }] : [];
    };
    if (terms.every((x): x is Term => !!x)) {
      const first = answer(all, { typed: text, terms, how, parts, said: held, within });
      // "Whole milk" isn't milk with a part missing: there's something closer to offer.
      if (first && !first.exact && parts.length === 0 && near.lines.length > 0) return nothing(query, [], close([]), near.says);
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
        const f = nothing(query, [], close([]));
        f.says = `Nothing on the list is just ${quoted(query)}.`;
        f.asides.push({ title: `With ${quoted(join(held))} in the name`, lines: inOrder(besides, held) });
        return f;
      }
    }
    if (near.lines.length > 0) return nothing(query, [], close([]), near.says);
    // A cut we don't list of an animal we do.
    const animal = named.filter((w) => ANIMALS.has(w));
    const cuts = named.filter((w) => CUTS.has(w) && !ANIMALS.has(w));
    if (animal.length > 0 && cuts.length > 0 && animal.length + cuts.length === named.length) {
      const kept = animal.map((w) => termFor(pages, w, false));
      if (kept.every((x): x is Term => !!x)) return answer(all, { typed: text, terms: kept, how: [], parts: [], said: animal, dropped: cuts });
    }
    return null;
  };

  const plain = read(words, query);
  if (plain) return plain;

  // Something here isn't a word on the list. Try what it might have been meant for.
  const guesses = words.map((w, i) => (termFor(pages, w, i === open) && !SLIPS[w] ? [w] : [...meant(pages, w), w]));
  if (guesses.some((g) => g.length > 1)) {
    let tried: string[][] = [[]];
    for (const g of guesses) tried = tried.flatMap((sofar) => g.map((w) => [...sofar, w])).slice(0, 24);
    for (const list of tried) {
      if (list.every((w, i) => w === words[i])) continue;
      const as = [join(list), ...parts.map((p) => p.says)].join(" ");
      const found = read(list, as);
      if (!found || (found.found.length === 0 && found.asides.length === 0)) continue;
      const start = `Nothing spelled ${quoted(query)}. Showing ${quoted(as)}`;
      found.says = found.exact ? `${start}: ${count(found.found.length)}.` : `${start}. ${found.says}`;
      found.exact = false;
      return found;
    }
  }

  const tries = words.filter((w) => {
    if (VAGUE.has(w) || HOW.has(w) || w.length < 4) return false;
    return all.some((l) => readLine(l).heads.has(w) && readLine(l).flat.includes(` ${w} `));
  });
  return nothing(query, words.length > 1 ? [...new Set(tries)].reverse().slice(0, 2).map(spoken) : []);
}

/** Reads a line ahead of time, so the first search is as quick as the tenth. */
export function readAhead(line: Line) {
  readLine(line);
  shapeOf(line);
}

