import { fold } from "../../kit/search";
import { BRANDS, type AisleId, type Brand, type Posted } from "./names";
import { OLDER } from "./older";
import { other, OTHERS, THINGS } from "./words";

/*
 * What a typed name means, in the order a salesperson would answer it: a brand on the wall, a brand
 * Cosmos shows without naming its products, a name from the old catalog, then the nearest spelling.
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
  /** "item": the part of the text that brand hasn't shown. */
  wanted: string;
  /** Full names from the older catalog that fit. */
  older: string[];
  /** Other names on the wall from the maker that was typed. */
  family: Brand[];
  /** What a misspelling was read as. Empty when it was read as typed. */
  read: string;
  /** "none": a brand spelled much like it. An offer, never the answer. */
  guess?: Brand;
  /** The text as a name to print. */
  name: string;
  /** What was asked for, without the "do you have". Goes in the message. */
  text: string;
}

const UNITS: Record<string, string> = { ounce: "oz", ounces: "oz", gallon: "gal", gallons: "gal", pound: "lb", pounds: "lb", lbs: "lb", count: "ct", liter: "l", litre: "l", gram: "g", grams: "g" };
const SIZE = /(\d+(?:\.\d+)?)\s*-?\s*(fl oz|oz|ounces?|gal(?:lons?)?|lbs?|pounds?|ct|count|ml|l|lit(?:er|re)|kg|g|grams?)\b\.?/gi;
/** Words that say how a thing is packed or bought, not what it is. */
const PACKING = new Set("a an and the of for with in or to by any some do you have carry got need pack packs packet packets case cases box boxes carton bag bags bottle bottles can cans jar jars tub tubes tube roll rolls bulk wholesale size sizes large small big mini family product products brand brands item items refill refills bar bars hotel restaurant cafe resort guest office school party halloween christmas holiday easter valentine valentines birthday guam travel trial sample samples breath sell get want looking please".split(" "));
/** On their own these are something else entirely: a buyer who types "milk" or "mango" doesn't want candy. */
const STAPLES = new Set(
  "water sugar milk butter peanut cheese beef chicken tuna rice corn garlic onion pepper honey salt ice coconut cream mix hot dog burger cookie fruit nut egg bacon fresh white black green original hand body day new grain bread chip noodle bleach tomato apple lime lemon mango pineapple strawberry jelly lychee plum passion cherry almond watermelon classic bear ".concat(
    // Off a label: they describe a thing without saying what it is.
    "straight smooth manageable gentle soothing nourishing deep moisture complete grand perfect twist trigger single sharing traditional tropical ultrafast standout blossom wild yellow label soft clean strong dark red blue pink cup spray surface room",
  ).split(" "),
);
/** The last word when it is short and still means something: "plug in". */
const SHORT = new Set(["in", "on", "up", "xl"]);
const SAME: [RegExp, string][] = [
  [/\blite\b/g, "light"],
  [/\bhair spray\b/g, "hairspray"],
  [/\banti bacterial\b/g, "antibacterial"],
  [/\bbody spray\b/g, "bodyspray"],
  [/\b(?:candy|chocolate) bars?\b/g, "candybar"],
  [/\broom spray\b/g, "air freshener"],
  [/\bmash potato(?:es)?\b/g, "mashed potatoes"],
  [/\bice tea\b/g, "iced tea"],
  [/\bmayo\b/g, "mayonnaise"],
  [/\bgal\b/g, "gallon"],
  [/\bplugin\b/g, "plug in"],
  // A drink, not milk chocolate.
  [/\bchocolate milk\b/g, "chocolatemilk"],
  [/\b(?:bar soaps?|soap bars?)\b/g, "barsoap"],
  // Mints are candy. Mint is a flavor of tea and gum as well.
  [/\bmints\b/g, "mintcandy"],
];
/** Undone before anyone reads it. */
const readable = (text: string) => text.replace("barsoap", "bar soap").replace("chocolatemilk", "chocolate milk").replace("mintcandy", "mints").replace("candybar", "candy bar");

const single = (word: string) => {
  if (word.length > 4 && word.endsWith("ies")) return word === "cookies" || word === "brownies" || word === "smoothies" ? word.slice(0, -1) : `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(?:[sxz]|ch|sh)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
};
const alike = (text: string) => SAME.reduce((all, [from, to]) => all.replace(from, to), fold(text));
const split = (text: string) => alike(text).split(" ").filter(Boolean);
const wordsOf = (text: string) => split(text).map(single);
const run = (text: string) => fold(text).replace(/ /g, "");
const listed = (text: string) => text.split(",").map(run).filter(Boolean);
const each = <T,>(items: T[]) => [...new Set(items)];

function sizesIn(text: string): string[] {
  return [...text.matchAll(SIZE)].map(([, amount = "", unit = ""]) => {
    const short = unit.toLowerCase().replace("fl ", "");
    return `${amount}${UNITS[short] ?? short}`;
  });
}
const sizeWords = (text: string) => [...text.matchAll(SIZE)].map(([size]) => size.trim());
const withoutSizes = (text: string) => text.replace(SIZE, " ");

/** "omo 65" is the 65.4 oz. */
const numbers = (size = "") => [...size.matchAll(/\d+(?:\.\d+)?/g)].flatMap(([amount]) => [String(Math.floor(Number(amount))), String(Math.round(Number(amount)))]);

interface Card {
  brand: Brand;
  /** Whole names, run together: "bestfoods". */
  names: string[];
  /** Everything that counts as typing the name outright. */
  outright: Set<string>;
  /** Known misspellings. They answer at once, and say what they were read as. */
  slips: Set<string>;
  makers: string[];
  /** Words that open part of the name, run on to its end: "bestfoods", "foods". */
  tails: string[];
  items: { item: Posted; words: Set<string>; sizes: string[] }[];
}

const CARDS: Card[] = BRANDS.map((brand) => {
  const names = [run(brand.name), ...listed(brand.also)];
  const parts = split(brand.name);
  return {
    brand,
    names,
    outright: new Set([...names, ...names.map((name) => name.replace(/s$/, ""))]),
    slips: new Set(listed(brand.slips)),
    makers: listed(brand.maker),
    tails: [...parts.map((_, i) => parts.slice(i).join("")), ...names],
    items: brand.posted.map((item) => ({ item, words: new Set([...wordsOf(`${brand.name} ${brand.is} ${item.name} ${item.is} ${item.size ?? ""}`), ...numbers(item.size)]), sizes: sizesIn(item.size ?? "") })),
  };
});
/** "Mayo jar" is the jar, when one of them says so on its name. */
function inThatPack<T extends { item: Posted }>(items: T[], words: string[]): T[] {
  const packs = words.map(single).filter((word) => ["jar", "tube", "bottle", "bar"].includes(word));
  const said = items.filter(({ item }) => packs.some((word) => fold(item.name).split(" ").includes(word)));
  return said.length > 0 ? said : items;
}
const cardOf = (id: string | undefined) => CARDS.find((card) => card.brand.id === id);

/** The everyday words a half-typed one may be heading for: "sham", "deterg". */
const KINDS = each(BRANDS.flatMap((brand) => wordsOf(`${brand.is} ${brand.posted.map((item) => item.is).join(" ")}`))).filter((word) => word.length > 3);

const PAST = OLDER.map((older) => ({
  ...older,
  start: run(older.asks[0] ?? ""),
  runs: older.asks.map(run),
  asks: older.asks.map((phrase) => wordsOf(phrase)),
  words: new Set([...wordsOf(older.name), ...older.asks.flatMap(wordsOf), run(older.asks[0] ?? "")]),
  sizes: sizesIn(older.name),
}));
type Past = (typeof PAST)[number];

/** Older names somebody asked for by brand or by kind. A flavor or an ingredient alone never counts. */
function pastFor(words: string[], sizes: string[]): Past[] {
  const said = words.filter((word) => !PACKING.has(word) || word === "bar").map(single);
  const plain = said.filter((word) => word !== "bar");
  const joined = words.join("");
  if (plain.length === 0) return sizes.length > 0 ? PAST.filter((past) => sizes.every((size) => past.sizes.includes(size))) : [];
  return PAST.filter((past) => {
    if (!sizes.every((size) => past.sizes.includes(size))) return false;
    if ((joined.length > 3 && past.start.startsWith(joined) && !THINGS.has(joined)) || past.runs.includes(joined)) return true;
    if (!plain.every((word) => past.words.has(word))) return false;
    return joined.startsWith(past.start) || past.asks.some((phrase) => phrase.every((word) => said.includes(word)));
  });
}
/** The same, for a word still being typed: "popc". */
function pastStarting(words: string[]): Past[] {
  const joined = words.map(single).join(" ");
  if (joined.length < 4 || words.some((word) => THINGS.has(word))) return [];
  return PAST.filter((past) => past.asks.some((phrase) => phrase.join(" ").startsWith(joined)));
}
/** Everything the old catalog had under a brand on the wall. */
export const olderOf = (brand: Brand) => PAST.filter((past) => past.under === brand.id).map(({ name }) => name);

/* ---------- spelling ---------- */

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
/** Roughly how it sounds: one letter for a double, soft c as s, hard c and q as k, y as i. */
const sound = (word: string) =>
  word
    .replace(/ph/g, "f")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/ck|[cq]/g, "k")
    .replace(/z/g, "s")
    .replace(/y/g, "i")
    .replace(/(.)\1+/g, "$1");
const bones = (word: string) => sound(word).replace(/[aeiou]/g, "");
const swapped = (a: string, b: string) => a.length === b.length && [...a].sort().join("") === [...b].sort().join("");

/** How far off a slip is, or undefined when it's too far to be sure. `known` is for words of a brand already named. */
function off(typed: string, word: string, known = false): number | undefined {
  const [a, b] = [typed.replace(/s$/, ""), word.replace(/s$/, "")];
  const short = Math.min(a.length, b.length);
  if (short < 4 || sound(a)[0] !== sound(b)[0] || /\d/.test(typed)) return undefined;
  const away = Math.min(slips(a, b), slips(sound(a), sound(b)) || 1);
  if (a === b) return 0;
  const sameBones = bones(a) === bones(b);
  if (short > 4 && away <= 2 && sound(a) === sound(b)) return 0.5;
  if (away === 1 && (short > 5 || (short > 4 && (sameBones || swapped(a, b))) || known)) return 1;
  if (away === 2 && (short > 7 || (short > 5 && (sameBones || known)))) return 2;
  return undefined;
}
function nearest(typed: string, words: Iterable<string>, known = false): string | undefined {
  let best: string | undefined;
  let least = 3;
  for (const word of words) {
    const away = off(typed, word, known);
    if (away !== undefined && away < least) [best, least] = [word, away];
  }
  return best;
}

/** Whole names first: "bestfods" is Best Foods. Then every word a brand, a product or the old catalog uses. */
const NAMES = new Map([...CARDS.flatMap((card) => card.names.map((name) => [name, card.brand.name] as const)), ...OLDER.map((older) => [run(older.asks[0] ?? ""), older.asks[0] ?? ""] as const)].filter(([name]) => name.length > 4));
const WORDS = each([
  ...BRANDS.flatMap((brand) => split(`${brand.name} ${brand.is} ${brand.posted.map((item) => `${item.name} ${item.is}`).join(" ")}`)),
  ...OLDER.flatMap((older) => split(older.asks.join(" "))),
  ...OLDER.flatMap((older) => split(older.name)),
  "gallon",
]).filter((word) => word.length > 3);
const KNOWN = new Set(WORDS.flatMap((word) => [word, single(word)]));
const real = (word: string) => KNOWN.has(word) || STAPLES.has(word) || PACKING.has(word) || SHORT.has(word) || KNOWN.has(single(word)) || THINGS.has(word) || THINGS.has(single(word)) || other(word) !== undefined;

function corrected(text: string): string | undefined {
  const words = split(text);
  const whole = words.join("");
  if (words.every((word) => real(word)) || OTHERS.has(whole)) return undefined;
  const name = nearest(whole, NAMES.keys());
  if (name) return NAMES.get(name);
  let changed = false;
  const fixed = words.map((word) => {
    if (word.length < 4 || real(word) || PACKING.has(word)) return word;
    const slip = CARDS.find((card) => card.slips.has(word));
    const better = slip ? slip.brand.name : nearest(word, NAMES.keys()) ? NAMES.get(nearest(word, NAMES.keys()) ?? "") : nearest(word, [...THINGS, ...WORDS]);
    if (better) changed = true;
    // "Crakers" is crackers, not one cracker.
    return better && word.endsWith("s") && KNOWN.has(`${better}s`) ? `${better}s` : (better ?? word);
  });
  return changed ? readable(fixed.join(" ")) : undefined;
}

/** A brand one letter away, too short to be sure of. */
function guessFor(typed: string): Brand | undefined {
  if (typed.length < 4 || THINGS.has(typed) || /\d/.test(typed)) return undefined;
  return CARDS.find((card) => card.names.some((name) => name.length > 3 && name[0] === typed[0] && slips(typed, name) === 1))?.brand;
}

/* ---------- names to print ---------- */

/** Names as they're written, ordinary words in lower case, and anything else in quotes, as typed. */
function printed(text: string): string {
  const whole = other(text);
  if (whole) return whole;
  const words = text.split(" ");
  const written = words.map((word) => other(word) ?? word);
  if (written.some((word, i) => word !== words[i] || other(word))) return written.join(" ");
  const unit = (word: string) => word in UNITS || Object.values(UNITS).includes(word) || /^\d/.test(word);
  return words.every((word) => real(run(word)) || unit(run(word))) ? text.toLowerCase() : `“${text}”`;
}

/* ---------- the answer ---------- */

interface Named {
  card: Card;
  /** The words left over once the name is taken out. */
  rest: string[];
  slipped: boolean;
}

/** A brand's name somewhere in the text, longest run of words first. */
function namedIn(words: string[]): Named | undefined {
  for (let length = Math.min(words.length, 5); length > 0; length -= 1) {
    for (let start = 0; start + length <= words.length; start += 1) {
      const part = words.slice(start, start + length).join("");
      const card = CARDS.find((c) => c.outright.has(part)) ?? CARDS.find((c) => c.slips.has(part));
      if (card) return { card, rest: [...words.slice(0, start), ...words.slice(start + length)], slipped: !card.outright.has(part) };
    }
  }
  return undefined;
}

/** Words for a whole aisle, or for most of it. */
const WHOLE_AISLE: [AisleId, string][] = [
  ["clean", "cleaning,cleaners,cleaning supplies,cleaning products,cleaning chemicals,cleaning and laundry,household,household cleaners,housekeeping,housekeeping supplies,janitorial,janitorial supplies"],
  ["care", "toiletries,personal care,personal care products,beauty,beauty products,hygiene,hygiene products,hair and skin,bath and body"],
  ["candy", "sweets,confectionery,confectionary,candy and gum,candies"],
  ["pantry", "grocery,groceries,pantry,pantry items,breakfast and pantry,dry goods"],
];
const AISLE_FOR = new Map(WHOLE_AISLE.flatMap(([aisle, words]) => words.split(",").map((word) => [run(word), aisle] as const)));

/** "Do you have rice?" is asking for rice. */
const ASKING = /^(?:(?:hi|hello)[, ]+)?(?:(?:do|can|does) (?:you|u|cosmos)(?: guys)? (?:have|carry|sell|get)|(?:i|we)(?:'m| am|'re| are)? (?:need|want|looking for)|(?:need|got|have|looking for)) (?:any |some )?(?=\S)/i;
const OURSELVES = new Set(["cosmos", "cosmosdistributing", "cosmosdistributingco", "cosmosguam"]);

export function find(typed: string): Answer {
  const text = typed
    .trim()
    .replace(/\s+/g, " ")
    .replace(ASKING, "")
    .replace(/[?!.]+$/, "");
  const first = look(OURSELVES.has(run(text)) ? "" : text);
  if (first.kind !== "none") return first;
  const fixed = corrected(text);
  const again = fixed && look(fixed);
  if (!again || again.kind === "none") return first;
  const [only] = again.brands;
  return { ...again, read: again.kind === "wall" && again.brands.length === 1 && only && again.asked.size === 0 ? only.name : again.read || fixed };
}

function look(text: string): Answer {
  const sizes = sizesIn(text);
  const words = split(withoutSizes(text));
  const base: Answer = {
    kind: "all",
    text,
    brands: BRANDS,
    posted: new Map(BRANDS.map((brand) => [brand.id, brand.posted])),
    asked: new Map(),
    wanted: "",
    older: [],
    family: [],
    read: "",
    name: printed(text),
  };
  if (!fold(text)) return base;
  const joined = words.join("");
  const wholeAisle = AISLE_FOR.get(run(text));
  const none: Answer = { ...base, kind: "none", brands: [], posted: new Map() };

  const whole = (cards: Card[]): Answer => {
    const [only] = cards;
    if (cards.length !== 1 || !only) return { ...base, kind: "wall", brands: cards.map((card) => card.brand) };
    const { brand } = only;
    return { ...base, kind: "wall", brands: [brand], older: olderOf(brand), family: CARDS.filter((card) => card !== only && card.makers.includes(run(brand.name))).map((card) => card.brand) };
  };
  const asked = (card: Card, items: Posted[]): Answer => {
    const { brand } = card;
    return { ...whole([card]), family: [], older: [], posted: new Map([[brand.id, [...items, ...brand.posted.filter((item) => !items.includes(item))]]]), asked: new Map([[brand.id, items.length]]) };
  };
  const fromPast = (past: Past[]): Answer => {
    const names = past.map(({ name }) => name);
    const card = cardOf(past[0]?.under);
    // Everything it matched belongs to one brand on the wall, so that brand stays standing.
    if (card && past.every(({ under }) => under === card.brand.id)) return { ...whole([card]), kind: "item", family: [], wanted: text, older: names };
    const start = past.find((one) => one.start === joined || one.start.startsWith(joined));
    return { ...none, kind: "older", older: names, name: start ? (OLDER.find(({ name }) => name === start.name)?.asks[0] ?? base.name) : base.name };
  };

  /* A brand, and what else was said about it. */
  const answerNamed = ({ card, rest, slipped }: Named): Answer => {
    const { brand } = card;
    const past = PAST.filter(({ under }) => under === brand.id);
    // One or two letters are the next word on its way, unless they already say something.
    const said = rest.filter((word, i) => !(i === rest.length - 1 && word.length < 3 && !/\d/.test(word) && !SHORT.has(word)));
    const own = new Set([...card.items.flatMap((item) => [...item.words]), ...past.flatMap((one) => [...one.words])]);
    let read = slipped ? brand.name : "";
    const meant = said.map((word) => {
      if (own.has(single(word)) || PACKING.has(word)) return word;
      const better = real(word) ? undefined : nearest(word, own, true);
      if (better) read = `${brand.name} ${better}`;
      return better ? better + (word.endsWith("s") && !better.endsWith("s") ? "s" : "") : word;
    });
    const wants = meant.filter((word) => !PACKING.has(word) || SHORT.has(word)).map(single);
    const exact = card.items.filter(({ item }) => run(item.name) === joined && item.name !== brand.name);
    if (exact.length === 1) return { ...asked(card, exact.map(({ item }) => item)), read };
    if (wants.length === 0 && sizes.length === 0) {
      const packed = inThatPack(card.items, rest);
      return packed.length < card.items.length || rest.some((word) => word.startsWith("bar")) ? { ...asked(card, packed.map(({ item }) => item)), read } : { ...whole([card]), read };
    }
    const fits = card.items.filter(({ words: has, sizes: s }) => wants.every((word) => has.has(word)) && sizes.every((size) => s.some((one) => one === size || Math.round(parseFloat(one)) === parseFloat(size))));
    // "Lipton tea" is all of Lipton. "Mentos mint" is the mint one.
    const general = wordsOf(brand.is);
    if (fits.length > 0 && sizes.length === 0 && wants.every((word) => general.includes(word))) return { ...whole([card]), read };
    const called = fits.filter(({ item }) => wants.every((word) => wordsOf(item.name).includes(word)));
    const best = called.length > 0 ? called : fits;
    if (best.length > 0) return { ...asked(card, best.map(({ item }) => item)), read };
    const older = past.filter((one) => wants.every((word) => one.words.has(word)) && sizes.every((size) => one.sizes.includes(size))).map(({ name }) => name);
    return { ...whole([card]), kind: "item", family: [], read, wanted: [...sizeWords(text), ...meant].join(" "), older };
  };

  /** An aisle or a maker was asked for as such, not a name half typed. */
  const all = (cards: Card[]): Answer => ({ ...whole(cards), asked: cards.length > 1 ? new Map(cards.map(({ brand }) => [brand.id, brand.posted.length])) : new Map() });
  if (wholeAisle) return all(CARDS.filter(({ brand }) => brand.aisle === wholeAisle));

  // Dove the chocolate is not Dove the soap, though they share a name.
  if (words.includes("dove") && words.includes("chocolate")) return fromPast(PAST.filter((past) => !past.under && past.name.startsWith("Dove") && words.every((word) => past.words.has(single(word)))));

  // 1. A brand on the wall, by its full name, or as much of it as is typed so far.
  const named = namedIn(words);
  if (named) {
    // "Ferrero rosher" is one name with a slip, not Ferrero and something called rosher.
    if (named.rest.length > 0 && named.card.names.some((name) => name !== joined && off(joined, name) !== undefined)) return { ...whole([named.card]), read: named.card.brand.name };
    return answerNamed(named);
  }
  const starts = CARDS.filter((card) => joined && card.tails.some((tail) => tail.startsWith(joined)));
  if (starts.length > 0 && sizes.length === 0 && !THINGS.has(joined)) return whole(starts);

  // Or its maker.
  const made = joined.length > 3 ? CARDS.filter((card) => card.makers.some((maker) => maker.startsWith(joined))) : [];
  if (made.length > 0) return { ...all(made), name: made[0]?.brand.maker.split(",").find((maker) => run(maker).startsWith(joined)) ?? base.name };

  // 2. A brand Cosmos shows on its home page without naming its products.
  if (words.some((word) => word.length > 4 && ("diversey".startsWith(word) || off(word, "diversey") !== undefined))) return { ...none, kind: "principal", name: "Diversey" };

  // Or what it is: every word has to be there, and at least one has to be more than "fresh" or "water".
  const meant = words.filter((word) => !PACKING.has(word)).map(single);
  const kinds = (test: (own: Set<string>, word: string, last: boolean) => boolean): Answer | undefined => {
    if (meant.length === 0 || meant.every((word) => STAPLES.has(word))) return undefined;
    // A breakfast bar is not cereal. A candy bar is candy.
    if (/^bars?$/.test(words.at(-1) ?? "") && !meant.some((word) => ["candy", "chocolate"].includes(word))) return undefined;
    const hits = CARDS.flatMap((card) => {
      const kind = card.items.filter(({ words: own }) => meant.every((word, i) => test(own, word, i === meant.length - 1)));
      const sized = kind.filter(({ sizes: has }) => sizes.every((size) => has.includes(size)));
      const items = inThatPack(sized.length > 0 ? sized : kind, words);
      return items.length > 0 ? [{ card, items }] : [];
    });
    const [only] = hits;
    if (!only) return undefined;
    if (hits.length === 1) {
      const { card } = only;
      const fits = only.items.filter(({ sizes: has }) => sizes.every((size) => has.includes(size)));
      const past = pastFor(words, sizes);
      if (sizes.length > 0 && fits.length === 0) return { ...whole([card]), kind: "item", family: [], wanted: text, older: past.map(({ name }) => name) };
      const answer = asked(card, (fits.length > 0 ? fits : only.items).map(({ item }) => item));
      return { ...answer, older: past.map(({ name }) => name) };
    }
    // Three brands of hand soap, and none of them known to come by the gallon.
    if (sizes.length > 0 && !hits.some(({ items }) => items.some(({ sizes: has }) => sizes.every((size) => has.includes(size))))) return undefined;
    return {
      ...whole(hits.map(({ card }) => card)),
      posted: new Map(hits.map(({ card, items }) => [card.brand.id, [...items.map(({ item }) => item), ...card.brand.posted.filter((item) => !items.some((one) => one.item === item))]])),
      asked: new Map(hits.map(({ card, items }) => [card.brand.id, items.length])),
      older: pastFor(words, sizes).map(({ name }) => name),
    };
  };
  // "Laundry soap" is detergent, though "soap" alone is not.
  if (meant.includes("laundry") && meant.every((word) => ["laundry", "soap", "powder", "liquid", "detergent"].includes(word))) {
    const omo = cardOf("omo");
    if (omo) return whole([omo]);
  }
  const byKind = kinds((own, word) => own.has(word));
  if (byKind) return byKind;

  // A product by its own name, even one made of everyday words: "mini burger", "green apple".
  if (words.length > 1) {
    const typedWords = words.map(single).join(" ");
    const exact = CARDS.flatMap((card) => card.items.filter(({ item }) => wordsOf(item.name).join(" ") === typedWords || ((words.length > 2 || !words.every((word) => STAPLES.has(single(word)))) && ` ${wordsOf(item.name).join(" ")} `.includes(` ${typedWords} `))).map(({ item }) => ({ card, item })));
    const [one] = exact;
    if (one && exact.every(({ card }) => card === one.card)) return asked(one.card, exact.map(({ item }) => item));
  }
  // "Green tea": Lipton makes the tea, so ask Lipton.
  const main = meant.filter((word) => !STAPLES.has(word));
  if (main.length > 0 && main.length < meant.length) {
    const makers = CARDS.filter((card) => card.items.some(({ words: own }) => main.every((word) => own.has(word))));
    const [one] = makers;
    if (one && main.every((word) => wordsOf(one.brand.is).includes(word)) && makers.length === 1 && pastFor(words, sizes).length === 0) return { ...whole([one]), kind: "item", family: [], wanted: text, older: [] };
  }

  // 3. The older catalog.
  const past = pastFor(words, sizes);
  if (past.length > 0) return fromPast(past);

  // A word still being typed: "sham".
  const byStart = kinds((own, word, last) => own.has(word) || (last && word.length > 2 && !THINGS.has(word) && KINDS.some((kind) => kind.startsWith(word) && own.has(kind))));
  if (byStart) return byStart;
  const pastStart = pastStarting(words);
  if (pastStart.length > 0) return fromPast(pastStart);

  // 4. Nothing. `find` tries the nearest spelling before this is said out loud.
  return { ...none, guess: guessFor(joined) };
}
