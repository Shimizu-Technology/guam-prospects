import { fold } from "../../kit/search";
import { BRANDS, type Brand, type Posted } from "./names";
import olderNames from "./older.json";

/*
 * What a typed name means, in the order a salesperson would answer it: a brand on the wall, a brand
 * Cosmos shows today without posting its products, a name from the old catalog, then a near spelling.
 * Products are matched on whole words, so "gum" is not "gummies" and "water" is not "Waterlily".
 */

export interface Answer {
  kind: "all" | "wall" | "item" | "principal" | "older" | "none";
  /** What's left standing on the wall. */
  brands: Brand[];
  /** Each brand's products, the ones asked for first. */
  posted: Map<string, Posted[]>;
  /** How many of those were asked for. Missing when the whole brand was. */
  asked: Map<string, number>;
  /** "item": the part of the text that brand hasn't posted. */
  wanted: string;
  /** Older catalog names that fit. */
  older: string[];
  /** The brand was reached through a spelling slip. */
  near: boolean;
  /** "none": a brand spelled much like it. An offer, never the answer. */
  guess?: Brand;
  /** The text as a name to print and ask about. */
  name: string;
}

const UNITS: Record<string, string> = { ounce: "oz", ounces: "oz", gallon: "gal", gallons: "gal", pound: "lb", pounds: "lb", lbs: "lb", count: "ct", liter: "l", litre: "l", gram: "g", grams: "g" };
const SIZE = /(\d+(?:\.\d+)?)\s*-?\s*(fl oz|oz|ounces?|gal(?:lons?)?|lbs?|pounds?|ct|count|ml|l|lit(?:er|re)|kg|g|grams?)\b\.?/gi;
/** Words that say how a thing is packed or bought, not what it is. */
const PACKING = new Set("a an and the of for with in or to by any some do you have carry got pack packs packet packets case cases box boxes carton bag bags bottle bottles can cans jar jars tub tubes tube roll rolls bulk wholesale size sizes large small big mini family product products brand brands item items bar bars".split(" "));
/** On their own these are something else entirely: a buyer who types "milk" doesn't want milk chocolate. */
const STAPLES = new Set("water sugar milk butter peanut cheese beef chicken tuna rice corn garlic onion salt ice coconut cream mix hot dog burger cookie fruit nut egg bacon fresh white black green original hand body day new grain bread".split(" "));

const single = (word: string) => {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(?:[sxz]|ch|sh)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
};
const split = (text: string) => fold(text).split(" ").filter(Boolean);
const wordsOf = (text: string) => split(text).map(single);
const run = (text: string) => fold(text).replace(/ /g, "");
const listed = (text: string) => text.split(",").map(run).filter(Boolean);

function sizesIn(text: string): string[] {
  return [...text.matchAll(SIZE)].map(([, amount = "", unit = ""]) => {
    const short = unit.toLowerCase().replace("fl ", "");
    return `${amount}${UNITS[short] ?? short}`;
  });
}
const withoutSizes = (text: string) => text.replace(SIZE, " ");

interface Card {
  brand: Brand;
  /** Whole names, run together: "bestfoods". */
  names: string[];
  /** Everything that counts as typing the name outright. */
  outright: Set<string>;
  makers: string[];
  /** Words that open part of the name, run on to its end: "bestfoods", "foods". */
  tails: string[];
  items: { item?: Posted; words: Set<string>; sizes: string[] }[];
}

const CARDS: Card[] = BRANDS.map((brand) => {
  const names = [run(brand.name), ...listed(brand.also)];
  const parts = split(brand.name);
  const shared = `${brand.name} ${brand.is}`;
  const items: (Posted | undefined)[] = brand.posted.length > 0 ? brand.posted : [undefined];
  return {
    brand,
    names,
    outright: new Set([...names, ...names.map((name) => name.replace(/s$/, "")), ...listed(brand.slips)]),
    makers: listed(brand.maker),
    tails: [...parts.map((_, i) => parts.slice(i).join("")), ...names],
    items: items.map((item) => ({ item, words: new Set(wordsOf(`${shared} ${item?.name ?? ""} ${item?.is ?? ""} ${item?.size ?? ""}`)), sizes: sizesIn(item?.size ?? "") })),
  };
});

/** The everyday words a half-typed one may be heading for: "sham", "deterg". */
const KINDS = [...new Set(BRANDS.flatMap((brand) => wordsOf(`${brand.is} ${brand.posted.map((item) => item.is).join(" ")}`)))].filter((word) => word.length > 3);

/** What an older name is, where the name doesn't say. */
const OLDER_KINDS: [start: string, is: string][] = [
  ["Best Foods Light", "mayo"],
  ["Best Foods Mayo", "mayo"],
  ["Best Foods Real", "mayo"],
  ["Ragu", "pasta sauce spaghetti"],
  ["Bertolli", "pasta sauce"],
  ["Progresso", "soup"],
  ["Q-tips", "cotton swabs"],
  ["Halls", "cough drops"],
  ["Lever 2000", "soap"],
  ["Lion Coffee", "coffee"],
  ["Mop & Glo", "floor cleaner"],
  ["Glass Plus", "glass cleaner"],
];
/** The archive files these under Betty Crocker, in "helpers". */
const HELPER = /^Betty Crocker (?!.*(?:Cookie|Brownie|Muffin|Cake|Gushers|Potato))/;
const OLDER = (olderNames as string[]).map((name) => {
  const parts = split(name);
  return {
    name,
    words: new Set(wordsOf(`${name} ${HELPER.test(name) ? "hamburger helper" : (OLDER_KINDS.find(([start]) => name.startsWith(start))?.[1] ?? "")}`)),
    tails: parts.map((_, i) => parts.slice(i).join("")),
    sizes: sizesIn(name),
  };
});

/** Older names that have every one of these words. With `typing`, the last may be only a beginning. */
function olderWith(words: string[], sizes: string[] = [], typing = false): string[] {
  const all = words.filter((word) => !PACKING.has(word)).map(single);
  if (all.length === 0 && sizes.length === 0) return [];
  if (sizes.length === 0 && all.every((word) => STAPLES.has(word))) return [];
  const fits = (start: boolean) =>
    OLDER.filter((older) => sizes.every((size) => older.sizes.includes(size)) && all.every((word, i) => older.words.has(word) || (start && i === all.length - 1 && word.length > 2 && [...older.words].some((w) => w.startsWith(word)))));
  if (!typing) {
    const whole = fits(false);
    if (whole.length > 0) return whole.map((older) => older.name);
  }
  const joined = words.join("");
  // "kitkat", "tictac"
  const named = joined.length > 3 ? OLDER.filter((older) => sizes.length === 0 && older.tails[0]?.startsWith(joined)) : [];
  if (named.length > 0 || !typing) return named.map((older) => older.name);
  const last = all[all.length - 1] ?? "";
  return [...STAPLES].some((word) => word.startsWith(last)) ? [] : fits(true).map((older) => older.name);
}

/** Everything the old catalog had under a brand on the wall. */
export function olderOf(brand: Brand): string[] {
  const names = brand.id === "skyflakes" ? ["mysanskyflakes"] : brand.id === "ferrero-rocher" ? ["ferrero"] : [run(brand.name)];
  return OLDER.filter((older) => older.tails.some((tail) => names.some((name) => tail.startsWith(name)))).map((older) => older.name);
}

/** Letters added, dropped, changed or swapped to turn one word into the other. */
function slips(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      let best = Math.min((last[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, (last[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, (before[j - 2] ?? 0) + 1);
      row.push(best);
    }
    before = last;
    last = row;
  }
  return last[b.length] ?? 0;
}

/** Brands whose whole name is one slip away, or two in a long name. `sure` leaves out short names, where one letter makes another brand. */
function nearTo(typed: string, sure: boolean): Card[] {
  if (typed.length < (sure ? 6 : 4) || /\d/.test(typed)) return [];
  const allowed = typed.length > 8 ? 2 : 1;
  return CARDS.filter((card) => card.names.some((name) => name.length > 3 && name[0] === typed[0] && slips(typed, name) <= allowed));
}

interface Named {
  card: Card;
  /** The words left over once the name is taken out. */
  rest: string[];
  near: boolean;
}

/** A brand's name somewhere in the text, longest run of words first. */
function namedIn(words: string[], test: (typed: string) => Card | undefined, near: boolean): Named | undefined {
  for (let length = Math.min(words.length, 5); length > 0; length -= 1) {
    for (let start = 0; start + length <= words.length; start += 1) {
      const card = test(words.slice(start, start + length).join(""));
      if (card) return { card, rest: [...words.slice(0, start), ...words.slice(start + length)], near };
    }
  }
  return undefined;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function find(typed: string): Answer {
  const text = typed.trim().replace(/\s+/g, " ");
  const sizes = sizesIn(text);
  const words = split(withoutSizes(text));
  const base: Answer = {
    kind: "all",
    brands: BRANDS,
    posted: new Map(BRANDS.map((brand) => [brand.id, brand.posted])),
    asked: new Map(),
    wanted: "",
    older: [],
    near: false,
    name: words.length === 1 && !STAPLES.has(single(words[0] ?? "")) ? capital(text) : text,
  };
  if (!fold(text)) return base;
  const none: Answer = { ...base, kind: "none", brands: [], posted: new Map() };

  const whole = (cards: Card[], near = false): Answer => {
    const [only] = cards;
    return { ...base, kind: "wall", near, brands: cards.map((card) => card.brand), older: cards.length === 1 && only ? olderOf(only.brand) : [] };
  };

  /* A brand, and what else was said about it. */
  const answerNamed = ({ card, rest, near }: Named): Answer => {
    const { brand } = card;
    const all = whole([card], near);
    // One or two letters are the next word on its way.
    const said = rest.filter((word, i) => !(i === rest.length - 1 && word.length < 3 && !/\d/.test(word)));
    const wants = said.map(single).filter((word) => !card.items.some(({ words: own }) => own.has(word)) || !card.names.includes(word));
    if (wants.length === 0 && sizes.length === 0) return all;
    const fits = card.items.filter(({ item, words: own, sizes: has }) => item && wants.every((word) => own.has(word)) && sizes.every((size) => has.some((s) => s === size || Math.round(parseFloat(s)) === parseFloat(size))));
    if (fits.length > 0) {
      const first = fits.flatMap(({ item }) => (item ? [item] : []));
      return { ...all, posted: new Map([[brand.id, [...first, ...brand.posted.filter((item) => !first.includes(item))]]]), asked: new Map([[brand.id, first.length]]) };
    }
    const real = wants.filter((word) => !PACKING.has(word) && !card.items.some(({ words: own }) => own.has(word)));
    if (real.length === 0 && sizes.length === 0) return all;
    return { ...all, kind: "item", wanted: [...sizeWords(text), ...said].join(" "), older: olderWith([...split(brand.name), ...real], sizes) };
  };

  const joined = words.join("");
  /** "kitkat" is written Kit Kat; "soup" is only a word. */
  const fromOlder = (older: string[]): Answer => {
    const named = older.find((name) => run(name).startsWith(joined))?.split(" ") ?? [];
    const length = named.findIndex((_, i) => run(named.slice(0, i + 1).join(" ")).length >= joined.length) + 1;
    return { ...none, kind: "older", older, name: length > 0 ? named.slice(0, length).join(" ") : text };
  };

  // 1. A brand on the wall, by its full name, or as much of it as is typed so far.
  const full = namedIn(words, (part) => CARDS.find((card) => card.outright.has(part)), false);
  if (full) {
    // "Ferrero rosher" is one name with a slip, not Ferrero and something called rosher.
    const slip = full.rest.length > 0 && nearTo(joined, true).includes(full.card);
    return slip ? whole([full.card], true) : answerNamed(full);
  }
  const starts = CARDS.filter((card) => joined && card.tails.some((tail) => tail.startsWith(joined)));
  if (starts.length > 0 && sizes.length === 0) return whole(starts);

  // Or its maker.
  const made = joined.length > 3 ? CARDS.filter((card) => card.makers.some((maker) => maker.startsWith(joined))) : [];
  if (made.length > 0) return whole(made);

  // 2. A brand Cosmos shows on its home page today without posting its products.
  if (words.some((word) => word.length > 4 && "diversey".startsWith(word.slice(0, 8)))) return { ...none, kind: "principal", name: "Diversey" };

  // Or what it is: every word has to be there, and at least one has to be more than "fresh" or "water".
  const meant = words.filter((word) => !PACKING.has(word) || words.length === 1 || words.every((w) => PACKING.has(w))).map(single);
  const kinds = (test: (own: Set<string>, word: string, last: boolean) => boolean): Answer | undefined => {
    if (meant.length === 0 || meant.every((word) => STAPLES.has(word))) return undefined;
    const hits = CARDS.flatMap((card) => {
      const fits = card.items.filter(({ words: own }) => meant.every((word, i) => test(own, word, i === meant.length - 1)));
      return fits.length > 0 ? [{ card, items: fits.flatMap(({ item }) => (item ? [item] : [])) }] : [];
    });
    const [only] = hits;
    if (!only) return undefined;
    if (hits.length === 1 && sizes.length > 0 && !only.card.items.some(({ sizes: has }) => sizes.every((size) => has.includes(size)))) {
      const { brand } = only.card;
      return { ...whole([only.card]), kind: "item", wanted: text, older: olderOf(brand).filter((name) => sizesIn(name).some((size) => sizes.includes(size))) };
    }
    return {
      ...whole(hits.map(({ card }) => card)),
      posted: new Map(hits.map(({ card, items }) => [card.brand.id, [...items, ...card.brand.posted.filter((item) => !items.includes(item))]])),
      asked: new Map(hits.map(({ card, items }) => [card.brand.id, items.length])),
      older: olderWith(words, sizes),
    };
  };
  // "Laundry soap" is detergent, though "soap" alone is not.
  if (meant.includes("laundry") && meant.every((word) => ["laundry", "soap", "powder", "liquid", "detergent"].includes(word))) {
    const omo = CARDS.find((card) => card.brand.id === "omo");
    if (omo) return whole([omo]);
  }
  const byKind = kinds((own, word) => own.has(word));
  if (byKind) return byKind;

  // 3. The older catalog.
  const older = olderWith(words, sizes);
  if (older.length > 0) return fromOlder(older);

  // A word still being typed: "sham".
  const byStart = kinds((own, word, last) => own.has(word) || (last && word.length > 2 && KINDS.some((kind) => kind.startsWith(word) && own.has(kind))));
  if (byStart) return byStart;
  const olderStart = olderWith(words, sizes, true);
  if (olderStart.length > 0) return fromOlder(olderStart);

  // 4. A near spelling. Sure of it: that brand. Not sure: say no, and offer it.
  const close = namedIn(words, (part) => nearTo(part, true)[0], true);
  if (close) return answerNamed(close);
  return { ...none, guess: nearTo(joined, false)[0]?.brand };
}

const sizeWords = (text: string) => [...text.matchAll(SIZE)].map(([size]) => size.trim());
