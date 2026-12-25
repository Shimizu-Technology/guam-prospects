import { searchItems } from "../../kit/search";
import { alsoCalled, searchText } from "./plain";
import type { CatalogItem, PlaceId } from "./sort";
import { asTyped } from "./trade";

export interface Line extends CatalogItem {
  places: PlaceId[];
}

/**
 * How well a search went: every word matched, only a corrected spelling did, only some of the
 * words did, or nothing did. The page says which, so a near miss is never passed off as a match.
 */
export type Match = "all" | "spelling" | "part" | "none";
export interface Found {
  found: Line[];
  match: Match;
  /** With "part", the words that did match. */
  matched: string;
}

/** What the kit's search reads for each line, worked out the first time it's wanted. */
const texts = new Map<string, string>();
export function textOf(line: Line): string {
  let text = texts.get(line.id);
  if (text === undefined) texts.set(line.id, (text = searchText(line, line.places.join(" "))));
  return text;
}

const FILLER = new Set(["a", "an", "and", "of", "the", "for", "with", "x", "in", "n"]);
const UNITS: Record<string, string> = { gallon: "gal", gallons: "gal", pound: "lb", pounds: "lb", lbs: "lb", ounce: "oz", ounces: "oz", count: "ct", liter: "ltr", liters: "ltr" };
/**
 * Real words for things that aren't on the list. The kit would read some as a misspelling of
 * something that is ("achote" as "a choice"), which is worse than saying no.
 */
const NOT_A_SLIP = new Set(
  ("achote achiote annatto arugula avocadoes basil beets brisket cabbage cantaloupe cauliflower celery chard chop cilantro clorox couscous cucumber eggplant flounder granola grouper " +
    "halibut hummus kale leek lentil lettuce mint oatmeal okra papaya parsnip plantain pollock prosciutto quail radish romaine scallop sherbet sole sorbet squash tempeh tilapia trout venison " +
    "waffle zucchini").split(" "),
);

const tokensOf = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’.]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

function single(w: string): string {
  if (w.length > 4 && w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && /(?:[sxz]|ch|sh|o)es$/.test(w)) return w.slice(0, -2);
  return w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
}
const same = (token: string, word: string) => token === word || single(token) === single(word);
const starts = (token: string, word: string) => same(token, word) || (word.length > 2 && token.startsWith(word));

/** Words that say what sort of thing follows: "SPICE GARLIC", "SAUCE OYSTER". What follows is nearly the thing. */
const SORT = new Set("spice sauce dressing juice drink extract cheese starch paste vinegar oil nuts mix otis spunkmeyer".split(" "));
/** Words that only describe what follows: "PLASTIC STRAW", "FROZEN VEG CORN", "GROUND BEEF". What follows is the thing. */
const DESCRIBES = new Set(
  ("noodle plastic paper foam frozen veg fish food black white red green hot sweet korean asian oriental dried fried mini golden steamed roasted ground canned soft soy sea ice bathroom hand " +
    "roasting disposable liquid frying dinner snow rock king shredded rubber latex clear dish whole sausage tissue").split(" "),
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
  /** Lines of the same sort share this, so a brand's main product can lead. */
  sort: string;
  /** Ounces in one pack, for goods bought by the sack or the tin. */
  bulk: number;
}

const MADE = /BATTERED|BREADED|STUFFED|FILTER|STIRRER|CREAMER|PASTRY|HOLDER|MEATBALL|SKINS\b|FURIKAKE|CHIP|SENBEI|CRACKER|SPICY|HONEY|\bP\.?C\b|(?<=^CUP )(?:NOODLE|VANILLA)|(?<=^SPAGHETTI )(?:SAUCE|RING|ABC|PASTA SHELL)|(?<=^KIMCHI )(?:SAUCE|BASE)|(?<=JELLY )FISH/g;
const OUNCES: Record<string, number> = { lb: 16, oz: 1, kg: 35.3, gal: 128, ltr: 33.8, l: 33.8, ml: 0.034, gm: 0.035, g: 0.035, qt: 32 };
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
    made: tokensOf((d.match(MADE) ?? []).join(" ")),
    sort: name.slice(0, 2).join(" "),
    bulk: SACKS.test(d) ? ouncesIn(line.packSize) : 0,
  };
  shapes.set(line.id, shape);
  return shape;
}

/** How much a line is the thing asked for, rather than something made with it. */
function closeness({ first, near, also, name, rest, made }: Shape, words: string[]): number {
  let score = 0;
  for (const w of words) {
    if (first.some((t) => same(t, w))) score += 8;
    else if (near.some((t) => same(t, w)) || also.some((t) => same(t, w))) score += 6;
    else if (first.some((t) => starts(t, w))) score += 5;
    else if (name.some((t) => same(t, w))) score += 4;
    else if (name.some((t) => starts(t, w)) || also.some((t) => starts(t, w))) score += 3;
    else if (rest.some((t) => starts(t, w))) score += 2;
    else score += 1;
  }
  return made.length > 0 && !made.some((m) => words.some((w) => m.startsWith(single(w)))) ? score - 3.5 : score;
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
  const onlyBrand = words.length === 1 && byBrand.size > 0 && rows.every((r) => r.brand);
  return rows.sort((a, b) => (onlyBrand ? 0 : b.score - a.score) || usual(b) - usual(a) || b.shape.bulk - a.shape.bulk || a.order - b.order).map((r) => r.line);
}

const tokens = new Map<string, string[]>();
function tokensIn(line: Line): string[] {
  let list = tokens.get(line.id);
  if (!list) tokens.set(line.id, (list = tokensOf(textOf(line))));
  return list;
}

/** The kit's own rules for a whole-word match, for telling a match from a corrected spelling. */
function has(line: Line, word: string): boolean {
  const w = UNITS[word] ?? word;
  const list = tokensIn(line);
  if (/^\d/.test(w) && list.join("").includes(w)) return true;
  return list.some((t, i) => t === w || single(t) === single(w) || t.startsWith(w) || (w.length > 2 && (t + (list[i + 1] ?? "") + (list[i + 2] ?? "")).startsWith(w)));
}

/** Search the list. The kit finds the lines; this puts them in a buyer's order and says how good the match is. */
export function findLines(all: Line[], typed: string): Found {
  const query = asTyped(typed);
  const words = tokensOf(query).filter((w) => !FILLER.has(w));
  if (words.length === 0) return { found: searchItems(all, typed, textOf), match: "all", matched: "" };
  const kit = searchItems(all, query, textOf);
  const top = kit[0];
  const every = top && (words.every((w) => has(top, w)) || words.some((w, i) => i > 0 && has(top, (words[i - 1] ?? "") + w) && words.every((o, j) => j === i || j === i - 1 || has(top, o))));
  if (every) return { found: thingFirst(kit, words), match: "all", matched: "" };

  const known = words.filter((w) => all.some((line) => has(line, w)));
  const unknown = words.filter((w) => !known.includes(w));
  if (kit.length > 0 && unknown.length > 0 && !unknown.some((w) => NOT_A_SLIP.has(single(w)))) return { found: thingFirst(kit, words), match: "spelling", matched: "" };

  // Only some of the words are on any one line. Show the lines for the word that names a thing.
  let best: { word: string; found: Line[]; score: number } | null = null;
  for (const word of known) {
    if (/\d/.test(word)) continue;
    const found = thingFirst(searchItems(all, word, textOf), [word]).filter((line) => closeness(shapeOf(line), [word]) >= 6);
    const lead = found[0];
    const score = lead ? closeness(shapeOf(lead), [word]) : 0;
    if (found.length > 0 && (!best || score > best.score)) best = { word, found, score };
  }
  return best ? { found: best.found, match: "part", matched: best.word } : { found: [], match: "none", matched: "" };
}
