import { searchItems } from "../../kit/search";
import { alsoCalled, searchText } from "./plain";
import type { CatalogItem, PlaceId } from "./sort";
import { asTyped } from "./trade";
import { DESCRIBING, isRealWord } from "./words";

export interface Line extends CatalogItem {
  places: PlaceId[];
}

/**
 * How well a search went: every word matched, a misspelled word was read as another, only some of
 * the words matched, or none did. The page says which, so a near miss is never passed off as a match.
 */
export type Match = "all" | "spelling" | "part" | "none";
export interface Found {
  found: Line[];
  match: Match;
  /** With "spelling", what the search was read as. */
  as: string;
}

/** What the kit's search reads for each line, worked out the first time it's wanted. */
const texts = new Map<string, string>();
export function textOf(line: Line): string {
  let text = texts.get(line.id);
  if (text === undefined) texts.set(line.id, (text = searchText(line, line.places.join(" "))));
  return text;
}

const FILLER = new Set(["a", "an", "and", "of", "the", "for", "with", "x", "in", "n"]);
const UNITS: Record<string, string> = {
  gallon: "gal",
  gallons: "gal",
  pound: "lb",
  pounds: "lb",
  lbs: "lb",
  ounce: "oz",
  ounces: "oz",
  count: "ct",
  liter: "ltr",
  liters: "ltr",
};
const tokensOf = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’.]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
/** Shorthand a buyer writes on an order sheet. */
const SHORT: Record<string, string> = {
  chix: "chicken",
  chkn: "chicken",
  chk: "chicken",
  chick: "chicken",
  bf: "beef",
  pk: "pork",
  frz: "frozen",
  frzn: "frozen",
  brst: "breast",
  shrmp: "shrimp",
  veggies: "veg",
  veggie: "veg",
  cheez: "cheese",
  mozz: "mozzarella",
  parm: "parmesan",
  pwdr: "powder",
  alum: "aluminum",
};

/** Slips so common they're worth knowing by heart, where the letters alone would be too far off. */
const SLIPS: Record<string, string> = {
  vinager: "vinegar",
  vineger: "vinegar",
  viniger: "vinegar",
  ketsup: "ketchup",
  tomatoe: "tomato",
  potatoe: "potato",
  calimari: "calamari",
  parmesean: "parmesan",
  mozarela: "mozzarella",
  mozerella: "mozzarella",
  worchester: "worcestershire",
  worcester: "worcestershire",
  brocoli: "broccoli",
  brocolli: "broccoli",
  sirracha: "sriracha",
  shrip: "shrimp",
  chikin: "chicken",
  chiken: "chicken",
  beaf: "beef",
  porc: "pork",
  sardins: "sardine",
  tumeric: "turmeric",
  letuce: "lettuce",
  napkens: "napkin",
  margerine: "margarine",
  spagetti: "spaghetti",
  spagheti: "spaghetti",
  macoroni: "macaroni",
  mayonase: "mayonnaise",
  cinammon: "cinnamon",
  chopstix: "chopstick",
};

function single(w: string): string {
  if (/^(cook|brown|p|smooth|vegg)ies$/.test(w)) return w.slice(0, -1);
  if (w.length > 4 && w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && /(?:[sxz]|ch|sh|o)es$/.test(w)) return w.slice(0, -2);
  return w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
}
const same = (token: string, word: string) => token === word || single(token) === single(word);
const starts = (token: string, word: string) => same(token, word) || (word.length > 2 && token.startsWith(word));

/** Words that say what sort of thing follows: "SPICE GARLIC", "SAUCE OYSTER". What follows is nearly the thing. */
const SORT = new Set(
  "sauce wrapper dressing juice drink extract cheese starch paste vinegar oil nuts mix otis spunkmeyer".split(" ")
);
/** Words that only describe what follows: "PLASTIC STRAW", "FROZEN VEG CORN", "GROUND BEEF". What follows is the thing. */
const DESCRIBES = new Set(
  (
    "spice bamboo drinking noodle plastic paper foam frozen veg fish food black white red green hot sweet korean asian oriental dried fried mini golden steamed roasted ground canned soft soy sea ice bathroom hand " +
    "roasting disposable liquid frying dinner snow rock king shredded rubber latex clear dish whole sausage tissue"
  ).split(" ")
);

interface Shape {
  /** The word the line opens with, then what the thing is, then the rest of its name, then everything else. */
  first: string[];
  near: string[];
  also: string[];
  name: string[];
  rest: string[];
  brand: string[];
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

const MADE =
  /SOFTENING|SHAKER|SEASON ALL|TENDERQUICK|(?<=^SEA SALT )(?:BASIL|GARLIC)|BATTERED|BREADED|STUFFED|FILTER|STIRRER|CREAMER|PASTRY|(?<=^CORNED BEEF )HASH|MARINATED|SOUP FLAVOR|W\/SOUP|SALA DRINK|W\/PARSLEY|(?<=^FROZEN EGG )NOODLE|(?<=^MACARONI & )CHEESE|(?<=^MILKFISH )BALL|(?<=^COCONUT )GEL|(?<=^MILK )COCONUT|(?<=^WATER )CHESTNUT|(?<=^PINEAPPLE )SAUCE|SHUMAI|DUMPLING|USU YAKI|ICE BAR|AKAI KITSUNE|MIDORI TANUKI|DONBEI|(?<=^OLIVE )OIL|(?<=^RED BEAN )PASTE|(?<=^BLACK BEAN )(?:PASTE|GARLIC)|KOREAN(?= BBQ)|^NOODLE KING|(?<=ONION )PANCAKE|(?<=CREAM )OF|^NOODLE(?= CREAM)|(?<=^MISO )(?:RAMEN|SOUP)|(?<=^CINNAMON )ROLLS|HOLDER|MEATBALL|SKINS\b|FURIKAKE|CHIP|SENBEI|CRACKER|SPICY|HONEY|\bP\.?C\b|(?<=^CUP )(?:NOODLE|VANILLA)|(?<=^SPAGHETTI )(?:SAUCE|RING|ABC|PASTA SHELL)|(?<=^KIMCHI )(?:SAUCE|BASE)|(?<=JELLY )FISH/g;
const OUNCES: Record<string, number> = {
  lb: 16,
  oz: 1,
  kg: 35.3,
  gal: 128,
  ltr: 33.8,
  l: 33.8,
  ml: 0.034,
  gm: 0.035,
  g: 0.035,
  qt: 32,
};
const SACKS = /^(RICE|FLOUR|BAKERS FLOUR|SUGAR|OIL|SHORTENING|LIQUID FRYING|SOY SAUCE|VINEGAR WHITE|SPICE SALT)/;
function ouncesIn(pack: string): number {
  const m = pack.toLowerCase().match(/^[\d,]+\/(\d+(?:\.\d+)?) ?(lb|oz|kg|gal|ltr|l|ml|gm|g|qt)/);
  return m?.[1] && m[2] ? Number(m[1]) * (OUNCES[m[2]] ?? 0) : 0;
}

const shapes = new Map<string, Shape>();
function shapeOf(line: Line): Shape {
  const known = shapes.get(line.id);
  if (known) return known;
  const d = line.description;
  const cut = d.search(/\bWITH\b|\bW\/|\bFOR\b|\bIN\b|&|\bFLAVOR|\bFLV\b|,|\(/);
  const name = tokensOf(cut > 3 ? d.slice(0, cut) : d);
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
  const shape = {
    first,
    near,
    also: tokensOf(alsoCalled(d)),
    name,
    rest: tokensOf(d),
    brand: tokensOf(line.brand),
    made: tokensOf(`${(d.match(MADE) ?? []).join(" ")}${line.brand === "CHEF BOYARDEE" ? " boyardee" : ""}`),
    says: ` ${name.filter((w, k) => k >= first.length || !DESCRIBES.has(w)).join(" ")} `,
    known: ` ${tokensOf(alsoCalled(d)).join(" ")} `,
    sort: name.slice(0, 2).join(" "),
    bulk: SACKS.test(d) ? ouncesIn(line.packSize) : 0,
  };
  shapes.set(line.id, shape);
  return shape;
}

/** How much a line is the thing asked for, rather than something made with it. */
function closeness({ first, near, also, name, rest, made, says, known }: Shape, words: string[]): number {
  const aside = made.length > 0 && !made.some((m) => words.some((w) => m.startsWith(single(w))));
  let score = aside ? -3.5 : 0;
  // "Tomato sauce" is TOMATO SAUCE before it is tomatoes in sauce.
  if (words.length > 1 && !aside) {
    const phrase = ` ${words.join(" ")}`;
    // SAUCE BBQ, WRAPPER LUMPIA: the sort of thing is printed first.
    if (says.startsWith(` ${[words.at(-1), ...words.slice(0, -1)].join(" ")}`)) score += 2;
    if (says.startsWith(phrase)) score += 5;
    else if (known.includes(phrase)) score += 1;
    else if (says.includes(phrase)) score += 1;
  }
  for (const w of words) {
    if (first.some((t) => same(t, w))) score += 8;
    else if (near.some((t) => same(t, w)) || also.some((t) => same(t, w))) score += 6;
    else if (first.some((t) => starts(t, w))) score += 5;
    else if (name.some((t) => same(t, w))) score += 4;
    else if (name.some((t) => starts(t, w)) || also.some((t) => starts(t, w))) score += 3;
    else if (rest.some((t) => starts(t, w))) score += 2;
    else score += 1;
  }
  return score;
}

/** The thing itself first, then a brand's main product, then the bigger sacks and tins, then the kit's order. */
function thingFirst(lines: Line[], words: string[]): Line[] {
  const byBrand = new Map<string, number>();
  const rows = lines.map((line, order) => {
    const shape = shapeOf(line);
    const brand = words.some((w) => shape.brand.some((b) => same(b, w)));
    if (brand) byBrand.set(shape.sort, (byBrand.get(shape.sort) ?? 0) + 1);
    return { line, order, shape, brand, score: closeness(shape, words) };
  });
  const usual = (row: (typeof rows)[number]) => (row.brand ? (byBrand.get(row.shape.sort) ?? 0) : 0);
  // A brand by itself: its own name printed in one description shouldn't outrank its other lines.
  const onlyBrand =
    words.length === 1 &&
    byBrand.size > 0 &&
    rows.every((r) => r.brand) &&
    !rows.some((r) => words.some((w) => r.shape.also.includes(w)));
  return rows
    .sort(
      (a, b) =>
        (onlyBrand ? 0 : b.score - a.score) || usual(b) - usual(a) || b.shape.bulk - a.shape.bulk || a.order - b.order
    )
    .map((r) => r.line);
}

interface Read {
  tokens: string[];
  singles: string[];
  /** Its tokens run together, for sizes and names typed as one word. */
  joined: string;
}
const reads = new Map<string, Read>();
function readOf(line: Line): Read {
  let read = reads.get(line.id);
  if (!read) {
    const tokens = tokensOf(textOf(line));
    reads.set(line.id, (read = { tokens, singles: tokens.map(single), joined: tokens.join("") }));
  }
  return read;
}

/** Longer words that only start like the one typed. */
const NOT_THIS: Record<string, RegExp> = {
  chip: /^chipotle/,
  bun: /^bung/,
  bar: /^bar(?!s$)/,
  rib: /^rib(?!s$)/,
  pie: /^piec/,
  leg: /^legu/,
  cod: /^code/,
  ink: /^ink./,
  bone: /^boneless/,
  tart: /^tart(?!s$)/,
  kit: /^kit(?!s$)/,
  tin: /^tin./,
  tie: /^tie./,
  soap: /^soap./,
};

/** The kit's own rules for a whole-word match, for telling a match from a guess. */
function has(line: Line, word: string): boolean {
  const w = UNITS[word] ?? word;
  const { tokens, singles, joined } = readOf(line);
  if (/^\d/.test(w)) return joined.includes(w);
  if (w === "ribs") return tokens.some((t) => t.endsWith(w));
  const not = NOT_THIS[w];
  const one = single(w);
  if (tokens.some((t, i) => t === w || singles[i] === one || (t.startsWith(w) && !not?.test(t)))) return true;
  // Two words typed as one: "cornstarch". Only worth reading closely if the letters are there at all.
  return (
    w.length > 3 &&
    !not &&
    joined.includes(w) &&
    tokens.some((t, i) => (t + (tokens[i + 1] ?? "") + (tokens[i + 2] ?? "")).startsWith(w))
  );
}

/** The lines with a word, kept for the last few hundred words typed. */
const holding = new Map<string, Set<Line>>();
function linesHolding(all: Line[], word: string): Set<Line> {
  let lines = holding.get(word);
  if (!lines) {
    if (holding.size > 400) holding.clear();
    holding.set(word, (lines = new Set(all.filter((line) => has(line, word)))));
  }
  return lines;
}
const known = (all: Line[], word: string) => linesHolding(all, word).size > 0;

/** Every line that has every word, in a buyer's order. The kit matches and ranks them; its guesses are left out. */
function linesWith(all: Line[], words: string[]): Line[] {
  const every = (some: string[]) => {
    const sets = some.map((w) => linesHolding(all, w));
    return sets.some((s) => s.size === 0) ? [] : all.filter((line) => sets.every((s) => s.has(line)));
  };
  const fits = new Set(every(words));
  // Two words that are printed as one: "corn starch", "tooth pick".
  for (let i = 1; i < words.length; i += 1)
    for (const line of every([
      ...words.slice(0, i - 1),
      (words[i - 1] ?? "") + (words[i] ?? ""),
      ...words.slice(i + 1),
    ]))
      fits.add(line);
  if (fits.size === 0) return [];
  return thingFirst(searchItems([...fits], words.join(" "), textOf), words);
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

interface Word {
  /** Printed on the list, rather than another name we know for something on it. */
  printed: boolean;
  food: boolean;
  lines: number;
}
let spelled: Map<string, Word> | null = null;
/** Every word a misspelling could have meant. Goods nobody eats only count by what they are, so "patis" can't reach plaster of Paris. */
function spellings(all: Line[]): Map<string, Word> {
  if (spelled) return spelled;
  const map = new Map<string, Word>();
  const add = (word: string, printed: boolean, food: boolean) => {
    if (word.length < 4 || /\d/.test(word)) return;
    const known = map.get(word);
    if (known) {
      known.lines += 1;
      known.printed ||= printed;
      known.food ||= food;
    } else map.set(word, { printed, food, lines: 1 });
  };
  for (const line of all) {
    const eaten =
      !/^(PLASTER|SALT WATER)/.test(line.description) &&
      !line.places.some((p) => p === "nonfood" || p === "household" || p === "personal");
    const shape = shapeOf(line);
    for (const w of eaten ? [...shape.rest, ...shape.brand] : shape.first) add(w, true, eaten);
    for (const w of shape.also) add(w, false, eaten);
  }
  return (spelled = map);
}

/**
 * The word a misspelling most likely meant, or nothing. One slip, or two in a long word that is
 * printed on the list. A real word that isn't on the list is never a misspelling.
 */
function meant(all: Line[], word: string): string | null {
  if (word.length < 4 || /\d/.test(word) || isRealWord(word)) return null;
  let best: { word: string; score: number } | null = null;
  for (const [target, { printed, food, lines }] of spellings(all)) {
    if (target[0] !== word[0] || Math.abs(target.length - word.length) > 2) continue;
    const allowed = printed && word.length >= 8 && target[1] === word[1] ? 2 : 1;
    const needed = slips(word, target);
    if (needed > allowed) continue;
    const score = needed * 1000 - (food ? 400 : 0) - Math.min(lines, 300);
    if (!best || score < best.score) best = { word: target, score };
  }
  return best?.word ?? null;
}

/** The lines for the word that names a thing, when no line has every word. */
function closest(all: Line[], words: string[]): Line[] {
  const there = words.filter((w) => known(all, w));
  const things = there.filter((w) => !/\d/.test(w) && !DESCRIBING.has(w) && !DESCRIBING.has(single(w)));
  if (things.length === 0) return [];
  if (there.length < words.length) {
    const found = linesWith(all, there);
    if (found.length > 0) return found;
  }
  // The last word is usually the thing: "teriyaki sauce", "hamburger buns".
  const last = [...things].reverse();
  const tries = [things, ...last.flatMap((a, i) => last.slice(i + 1).map((b) => [b, a])), ...last.map((w) => [w])];
  for (const [i, some] of tries.entries()) {
    if (i === 0 && some.length === words.length) continue;
    const found = linesWith(all, some);
    if (some.length > 1 && found.length > 0) return found;
    const named = found.filter((line) => closeness(shapeOf(line), some) >= 6);
    if (named.length > 0) return named;
  }
  return linesWith(all, last.slice(0, 1));
}

/** A plural finds what the singular finds. */
function singular(all: Line[], w: string): string {
  // "Ribs" are ribs. A "rib" can be a ribeye.
  if (/\d/.test(w) || w.length < 4 || w === "ribs") return w;
  if (!w.endsWith("ies")) return single(w);
  const short = w.slice(0, -1);
  return all.some((line) => readOf(line).tokens.includes(short)) ? short : w;
}

/** Reads a line ahead of time, so the first search is as quick as the tenth. */
export function readAhead(line: Line) {
  readOf(line);
  shapeOf(line);
}

/** Search the list. The kit finds the lines; this puts them in a buyer's order and says how good the match is. */
export function findLines(all: Line[], typed: string): Found {
  const words = tokensOf(asTyped(typed))
    .filter((w) => !FILLER.has(w))
    .map((w) => singular(all, SHORT[w] ?? w));
  if (words.length === 0) return { found: searchItems(all, typed, textOf), match: "all", as: "" };
  const slipped = words.some((w) => SLIPS[w]);
  const exact = slipped ? [] : linesWith(all, words);
  if (exact.length > 0) return { found: exact, match: "all", as: "" };

  const read = words.map((w) => SLIPS[w] ?? (known(all, w) ? w : (meant(all, w) ?? w)));
  if (read.some((w, i) => w !== words[i])) {
    const found = linesWith(all, read);
    if (found.length > 0) return { found, match: "spelling", as: read.join(" ") };
  }
  const found = closest(all, read);
  return { found, match: read.some((w) => known(all, w)) ? "part" : "none", as: "" };
}
