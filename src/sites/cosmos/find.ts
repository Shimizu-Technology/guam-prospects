import { fold } from "../../kit/search";
import { FILLER, hear } from "./hear";
import { BRANDS, type AisleId, type Brand, type Posted } from "./names";
import { OLDER } from "./older";
import { near, other, OTHERS, PLAIN, THINGS } from "./words";

/*
 * What a typed name means, in the order a salesperson would answer it: a brand on the wall, a brand
 * Cosmos shows without naming its products, a name from the old catalog, then the nearest spelling.
 * Products are matched on whole words, so "gum" is not "gummies" and "water" is not "Waterlily".
 */

export interface Answer {
  kind: "all" | "wall" | "item" | "principal" | "older" | "none" | "display";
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
  /** Something else on the wall they may have meant. An offer, never the answer. `name` is what to type for it. */
  offer?: { say: string; name: string };
  /** The text as a name to print. */
  name: string;
  /** What was asked for, without the "do you have". */
  text: string;
  /** The same, before any spelling was put right. */
  thing: string;
  /** Everything that was typed. */
  typed: string;
  /** It came with more than the name of a thing, so the message has to carry the sentence. */
  spoken: boolean;
  /** Several things in one request, each as a name to print. */
  pieces?: string[];
  /** A size nobody has listed: "1 gallon". */
  size?: string;
  /** "Gluten free", "halal". The packs drawn here can't say. */
  diet?: string;
  /** What's left names a thing, so it can be printed on a button. */
  sure: boolean;
  /** Asked of the company, not about a product. */
  business?: boolean;
}

const UNITS: Record<string, string> = { ounce: "oz", ounces: "oz", gallon: "gal", gallons: "gal", pound: "lb", pounds: "lb", lbs: "lb", count: "ct", liter: "l", litre: "l", gram: "g", grams: "g" };
const SIZE = /(\d+(?:\.\d+)?)\s*-?\s*(fl oz|oz|ounces?|gal(?:lons?)?|lbs?|pounds?|ct|count|ml|l|lit(?:er|re)|kg|g|grams?)\b\.?/gi;
/** Words that say how a thing is packed or bought, not what it is. */
const PACKING = new Set("a an and the of for with in or to by any some do you have carry got need pack packs packet packets case cases box boxes carton bag bags bottle bottles can cans jar jars tub tubs tubes tube roll rolls bulk wholesale size sizes large small big mini family product products brand brands item items refill refills bar bars hotel restaurant cafe resort guest office school party halloween christmas holiday easter valentine valentines birthday guam travel trial sample samples breath sell get want looking please".split(" "));
/** On their own these are something else entirely: a buyer who types "milk" or "mango" doesn't want candy. */
const FOODS = "water sugar milk butter peanut cheese beef chicken tuna rice corn garlic onion pepper honey salt ice coconut cream mix hot dog burger cookie fruit nut egg bacon day new grain bread chip noodle bleach tomato apple lime lemon mango pineapple strawberry jelly lychee plum passion cherry almond watermelon bear cup single".split(" ");
/** Off a label. They describe a thing without saying what it is, so they only find a product that prints them. */
const LABEL = "fresh white black green original hand body classic straight smooth manageable gentle soothing nourishing deep moisture complete grand perfect twist trigger sharing traditional tropical ultrafast standout blossom wild yellow label soft clean strong dark red blue pink spray surface room".split(" ");
const STAPLES = new Set([...FOODS, ...LABEL]);
/** The last word when it is short and still means something: "plug in". */
const SHORT = new Set(["in", "on", "up", "xl"]);
const SAME: [RegExp, string][] = [
  [/\bmayon+ais+e?\b/g, "mayonnaise"],
  [/\b(?:one|a) gal(?:lon)?\b/g, "1 gallon"],
  [/\btee?shirts?\b/g, "t shirt"],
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
/** "#10" is a can size, not ten of anything. */
const alike = (text: string) => SAME.reduce((all, [from, to]) => all.replace(from, to), fold(text.replace(/#\s*(\d+)/g, "no$1")));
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

/** "100 count" is the 100 bags. */
const countIn = (size = "") => /^(\d+) (?:bags|pack|packs|single packs)\b/.exec(size)?.slice(1).map((count) => `${count}ct`) ?? [];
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
    items: brand.posted.map((item) => ({ item, words: new Set([...wordsOf(`${brand.name} ${brand.is} ${item.name} ${item.is} ${item.size ?? ""}`), ...numbers(item.size)]), sizes: [...sizesIn(`${item.size ?? ""} ${item.is}`), ...countIn(item.size)] })),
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
export function slips(a: string, b: string): number {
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

/** What's left names a thing: every word is one somebody would use for a product, or a size. */
const sureOf = (text: string) => {
  const words = split(withoutSizes(text));
  return words.length < 6 && words.every((word) => /^(?:no)?\d/.test(word) || (word.length === 1 ? word === "x" : real(word)) || run(word) in UNITS);
};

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

/** What else on the wall they may have meant, when the text itself is no match. */
function offerFor(text: string): Answer["offer"] {
  const words = text.split(" ");
  const close = words.flatMap((word) => cardOf(near(word)) ?? [])[0];
  if (close) return { say: `Not the same, but close: ${close.brand.name}`, name: close.brand.name };
  const typed = run(text);
  if (typed.length < 4) return undefined;
  const say = (name: string) => ({ say: `Did you mean ${name}?`, name });
  if (!THINGS.has(typed) && !/\d/.test(typed)) {
    const like = CARDS.find((card) => card.names.some((name) => name.length > 3 && name[0] === typed[0] && slips(typed, name) === 1) || card.tails.some((tail) => tail.startsWith(typed)));
    if (like) return say(like.brand.name);
  }
  // "Watermelon" is a fruit first. It's also a flavor on the wall.
  const said = wordsOf(text).join(" ");
  const flavor = CARDS.flatMap((card) => (["candy", "pantry"].includes(card.brand.aisle) ? card.items.map(({ item }) => ({ card, item })) : [])).find(({ item }) => `${wordsOf(item.name).join(" ").replace(/^\d+ /, "")} `.startsWith(`${said} `));
  return flavor && say(`${flavor.card.brand.name} ${flavor.item.name.replace(/[“”]/g, "")}`);
}

/* ---------- names to print ---------- */

/** Every brand's name the way it's written. */
const WRITTEN = new Map([
  ["diversey", "Diversey"] as const,
  ...BRANDS.flatMap((brand) => [...brand.also.split(","), ...brand.maker.split(",")].filter(Boolean).map((name) => [run(name), name] as const)),
  ...OLDER.map((older) => [run(older.asks[0] ?? ""), older.asks[0] ?? ""] as const),
  ...CARDS.map((card) => [run(card.brand.name), card.brand.name] as const),
  ["dovechocolate", "Dove chocolate"] as const,
]);
for (const { names, brand } of CARDS) WRITTEN.set(names[0]?.replace(/s$/, "") ?? "", brand.name);

/** Brand names as they're written, and everything else as the buyer typed it. */
function printed(text: string): string {
  const whole = WRITTEN.get(run(text)) ?? other(text);
  if (whole) return whole;
  const words = text.split(" ");
  const out: string[] = [];
  for (let i = 0; i < words.length; ) {
    const size = [4, 3, 2, 1].find((length) => {
      const part = words.slice(i, i + length).join(" ");
      return i + length <= words.length && run(words[i] ?? "") !== "" && run(words[i + length - 1] ?? "") !== "" && (WRITTEN.has(run(part)) || (other(part) && !PLAIN.has(run(part))));
    });
    const part = words.slice(i, i + (size ?? 1)).join(" ");
    const end = /[,.;]$/.exec(part)?.[0] ?? "";
    out.push(size ? (WRITTEN.get(run(part)) ?? other(part) ?? part) + end : part);
    i += size ?? 1;
  }
  return out.join(" ");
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

/** The text with that name taken out, and everything else in the order it was typed. */
function withoutName(text: string, { brand, outright, slips: known }: Card): string {
  const words = text.split(" ");
  for (let length = Math.min(words.length, 5); length > 0; length -= 1) {
    for (let start = 0; start + length <= words.length; start += 1) {
      const part = split(words.slice(start, start + length).join(" ")).join("");
      if (outright.has(part) || known.has(part) || part === run(brand.name)) return [...words.slice(0, start), ...words.slice(start + length)].join(" ");
    }
  }
  return text;
}
/** Every brand on the wall that's named, in the order it was said, with the words around it. */
function allNamed(words: string[]): { card: Card; at: number }[] {
  const found: { card: Card; at: number }[] = [];
  for (let at = 0; at < words.length; ) {
    const hit = [5, 4, 3, 2, 1].flatMap((length) => {
      const part = words.slice(at, at + length).join("");
      const card = at + length <= words.length ? (CARDS.find((c) => c.outright.has(part)) ?? CARDS.find((c) => c.slips.has(part))) : undefined;
      return card ? [{ card, length }] : [];
    })[0];
    if (hit) found.push({ card: hit.card, at });
    at += hit?.length ?? 1;
  }
  return found;
}

/** Words for a whole aisle, or for most of it. */
const WHOLE_AISLE: [AisleId, string][] = [
  ["clean", "cleaning,cleaners,cleaning supplies,cleaning products,cleaning chemicals,cleaning and laundry,household,household cleaners,housekeeping,housekeeping supplies,janitorial,janitorial supplies"],
  ["care", "toiletries,personal care,personal care products,beauty,beauty products,hygiene,hygiene products,hair and skin,bath and body"],
  ["candy", "sweets,confectionery,confectionary,candy and gum,candies"],
  ["pantry", "grocery,groceries,pantry,pantry items,breakfast and pantry,dry goods"],
];
const AISLE_FOR = new Map(WHOLE_AISLE.flatMap(([aisle, words]) => words.split(",").map((word) => [run(word), aisle] as const)));

const OURSELVES = new Set(["cosmos", "cosmosdistributing", "cosmosdistributingco", "cosmosguam"]);

/** A name in its own right, so no word in it is small talk. */
const isName = (text: string) => {
  const key = run(text);
  return AISLE_FOR.has(key) || (WRITTEN.has(key) && !FILLER.has(key)) || (other(text) !== undefined && !FILLER.has(key) && !PLAIN.has(key)) || CARDS.some((card) => card.outright.has(key) || card.items.some(({ item }) => run(item.name) === key));
};
/** A brand is named, but the rest isn't a product anyone would recognize. */
const loose = (found: Answer) => found.kind === "item" && found.older.length === 0 && !found.sure;
const poor = (found: Answer) => found.kind === "none" || loose(found);

export function find(typed: string): Answer {
  const text = typed.trim().replace(/\s+/g, " ");
  if (OURSELVES.has(run(text))) return look("");
  const heard = hear(text, isName);
  const { thing, spoken, started, display, diet, business } = heard;
  const said = (found: Answer): Answer => ({ ...found, typed: text, thing: found.thing || thing, spoken, business });
  if (!fold(text) || started) return said(look(""));

  if (display) {
    const about = allNamed(split(thing)).map(({ card }) => card.brand);
    return said({ ...look(""), kind: "display", brands: each(about), name: each(about.map(({ name }) => name)).join(" and "), text: thing });
  }
  if (!thing) return said({ ...look("?"), kind: "none", brands: [], posted: new Map(), name: "", sure: false });
  if (diet) {
    const own = look(text.replace(/[?!.]+$/, ""));
    const plain = own.kind === "older" ? own : look(thing);
    const words = wordsOf(diet).filter((word) => word !== "free");
    // Only a name that says so itself counts: "Stride Sugar Free Spearmint".
    if (plain.older.length > 0 && plain.kind === "older" && plain.older.every((name) => words.every((word) => wordsOf(name).includes(word)))) return said(plain);
    const [named] = allNamed(split(thing));
    const base = { ...look("?"), name: printed(thing), text: thing, diet, sure: sureOf(thing.toLowerCase().replace(diet, " ")) };
    return said(named ? { ...base, kind: "item", brands: [named.card.brand], posted: new Map([[named.card.brand.id, named.card.brand.posted]]), sure: true } : { ...base, kind: "none", brands: [], posted: new Map() });
  }

  const first = answerFor(thing);
  if (!poor(first)) return { ...said({ ...first, sure: true }), spoken: spoken || (first.pieces !== undefined && !first.sure) };
  // Said some other way: keep the names, and drop the little words around them.
  const words = thing.split(" ");
  const kept = words.filter((word, i) => !FILLER.has(run(word)) || [4, 3, 2].some((length) => words.some((_, start) => start <= i && i < start + length && isName(words.slice(start, start + length).join(" ")))));
  const less = kept.join(" ").replace(/^[,.;:-]+|[,.;:?!-]+$/g, "");
  if (less !== thing) {
    if (!less) return { ...said({ ...first, name: "", sure: false }), spoken: true };
    const second = answerFor(less);
    if (!poor(second)) return { ...said({ ...second, thing: less, sure: true }), spoken: true };
    if (second.kind === "item" || (first.kind === "none" && !first.sure && second.sure)) return { ...said(settle({ ...second, thing: less })), spoken: true };
  }
  // "Crackers for soup", "kids cereal": what it's for doesn't change which food it is. For a shampoo it might.
  const food = thing.replace(/ (?:for|with) .+$| (?:gift|variety|party) (?:box|pack|bag)e?s?$/i, "").replace(/\b(?:kids?|children|childrens|kid’?'?s)\b/gi, "").trim();
  if (food && food !== thing) {
    const third = answerFor(food);
    if (third.kind === "wall" && third.brands.every(({ aisle }) => aisle === "candy" || aisle === "pantry")) return { ...said({ ...third, thing: food, sure: true }), spoken: true };
  }
  return said(settle(first));
}

/** Leftover words nobody would call a product are never printed. The brand is answered, and the message has the rest. */
function settle(found: Answer): Answer {
  if (!loose(found)) return found;
  const [brand] = found.brands;
  return brand ? { ...look(brand.name), text: found.text, thing: found.thing, read: "", sure: false } : found;
}

const COUNT = /(?:#\s*\d+(?: cans?)?|\b\d+[ -]?(?:packs?|pk|bags?|ct|count|pcs|pieces?|cups?)\b)/i;
/** One thing, or several. */
function answerFor(text: string): Answer {
  const named = each(allNamed(split(text)).map(({ card }) => card));
  const whole = named.length > 1 ? undefined : look(text);
  const unsure = !whole || poor(whole) || (whole.kind === "item" && whole.older.length === 0);
  if (whole && !unsure && whole.kind !== "older" && whole.kind !== "item") return whole;
  if (whole?.kind === "item" && whole.older.some((name) => run(name) === run(text))) return whole;
  const many = several(text);
  // "Shampoo and conditioner" is two things on the wall before it's one in the old catalog.
  if (many && (unsure || many.kind === "wall") && (whole?.kind !== "item" || unsure || many.older.length === 0)) return many;
  if (whole && !unsure) return whole;
  const first = whole ?? look(text);
  if (first.kind !== "none" && !loose(first)) return first;
  // "B-ready 5 pack" is B-ready, in a count nobody has listed.
  const count = COUNT.exec(text)?.[0];
  if (count && first.kind === "none") {
    const uncounted = look(text.replace(count, " ").replace(/\s+/g, " ").trim());
    if (uncounted.kind === "wall") return { ...uncounted, kind: uncounted.brands.length === 1 ? "item" : "wall", older: [], text, name: printed(text), wanted: printed(text), size: count, sure: true };
  }
  const fixed = corrected(text);
  const again = fixed && look(fixed);
  if (!again || poor(again)) return first;
  const [only] = again.brands;
  return { ...again, thing: text, read: again.kind === "wall" && again.brands.length === 1 && only && again.asked.size === 0 ? only.name : again.read || fixed };
}

/* ---------- several things in one breath ---------- */

/** Names with an "and" of their own: M&M's, Nutella & Go. */
const JOINED = each(
  [...BRANDS.flatMap((brand) => [brand.name, ...brand.also.split(","), ...brand.posted.map((item) => item.name)]), ...OLDER.map((older) => older.name), ...OTHERS.values()].flatMap((name) => [...name.matchAll(/(\S+)\s*(?:&|\band\b)\s*(\S+)/gi)].map(([, before = "", after = ""]) => `${run(before)} ${run(after)}`)),
).filter((pair) => !pair.startsWith("shampoo "));
function pieces(text: string): string[] {
  const kept = text.replace(/(\S+?)(\s*(?:&|\band\b)\s*)(\S+)/gi, (all, before: string, _: string, after: string) => (JOINED.some((pair) => pair === `${run(before)} ${run(after)}` || pair === `${run(before)} ${run(after)}s`) ? `${before}\uE000${after}` : all));
  const apart = kept.split(/\s*(?:,(?!\d)|;|\+|&|\/(?=\s?[a-z]{2})|(?<=\s|^)(?:and|plus|or|also)(?=\s|$))\s*/i).map((part) => part.replace(/\uE000/g, " & ").trim());
  const parts = apart.filter((part) => fold(part)).map((part) => hear(part, isName).thing || part);
  return parts.flatMap((part) => {
    // "Snickers skittles", with nothing between them.
    const words = part.split(" ");
    const starts = allNamed(words.map(run)).filter(({ card }, i, all) => all.findIndex((one) => one.card === card) === i).map(({ at }) => at);
    return starts.length > 1 ? starts.map((at, i) => words.slice(i === 0 ? 0 : at, starts[i + 1]).join(" ")) : [part];
  });
}
function several(text: string): Answer | undefined {
  const parts = pieces(text);
  if (parts.length < 2 || parts.length > 12) return undefined;
  const last = parts.at(-1)?.split(" ").at(-1) ?? "";
  let brand = "";
  const answers = parts.map((part) => {
    const alone = answerFor(part);
    const [named] = allNamed(split(part));
    if (named) brand = named.card.brand.name;
    // "Lipton mint and cardamom", "mango and lychee gummies".
    else if (brand && look(`${brand} ${part}`).asked.size > 0) return look(`${brand} ${part}`);
    if (!poor(alone)) return alone;
    const longer = part.includes(last) ? alone : look(`${part} ${last}`);
    return poor(longer) ? alone : longer;
  });
  const hits = answers.filter(({ kind }) => kind === "wall" || kind === "item" || kind === "older");
  if (hits.length === 0) return undefined;
  // "I run a hotel and" is no product, so it isn't printed as one. The message still has it.
  const chat = parts.map((part, i) => answers[i]?.kind === "none" && !answers[i]?.sure && part.split(" ").length > 2);
  if (hits.length === 1 && chat.filter(Boolean).length === parts.length - 1) return { ...hits[0]!, sure: false, pieces: [] };
  const brands = each(hits.flatMap((found) => found.brands));
  const posted = new Map<string, Posted[]>();
  const asked = new Map<string, number>();
  for (const { id, posted: items } of brands) {
    const mine = hits.filter((found) => found.brands.some((one) => one.id === id));
    const wanted = mine.some((found) => !found.asked.has(id)) ? items : each(mine.flatMap((found) => (found.posted.get(id) ?? []).slice(0, found.asked.get(id))));
    posted.set(id, [...wanted, ...items.filter((item) => !wanted.includes(item))]);
    asked.set(id, wanted.length);
  }
  const missing = parts.flatMap((part, i) => ((answers[i]?.kind === "none" || answers[i]?.kind === "principal") && !chat[i] ? [printed(part)] : []));
  const names = parts.flatMap((part, i) => (chat[i] ? [] : [printed(answers[i]?.read || part)]));
  return {
    ...look("?"),
    kind: brands.length === 0 ? "older" : brands.length === 1 && missing.length > 0 ? "item" : "wall",
    brands,
    posted,
    asked,
    wanted: missing.join(" and "),
    older: each(hits.flatMap(({ kind, older }) => (kind === "wall" ? [] : older))),
    name: listOf(names),
    text,
    pieces: names,
    sure: !chat.some(Boolean),
  };
}
export const listOf = (names: string[]) => (names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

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
    thing: "",
    typed: text,
    spoken: false,
    sure: sureOf(text),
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
    if (card && past.every(({ under }) => under === card.brand.id)) return { ...whole([card]), kind: "item", family: [], wanted: base.name, older: names };
    const start = past.find((one) => one.start === joined || one.start.startsWith(joined));
    return { ...none, kind: "older", older: names, name: start ? printed(OLDER.find(({ name }) => name === start.name)?.asks[0] ?? text) : base.name };
  };

  /** The same words as the name on the list, in any order. */
  const inFull = (name: string, said: string[]) => wordsOf(name).sort().join(" ") === said.map(single).sort().join(" ");
  /* A brand, and what else was said about it. */
  const answerNamed = ({ card, rest, slipped }: Named): Answer => {
    const { brand } = card;
    const past = PAST.filter(({ under }) => under === brand.id);
    const own = new Set([...card.items.flatMap((item) => [...item.words]), ...past.flatMap((one) => [...one.words])]);
    // One or two letters are the next word on its way, unless they already say something.
    const said = rest.filter((word, i) => !(i === rest.length - 1 && word.length < 3 && !/\d/.test(word) && !SHORT.has(word) && !own.has(word)));
    let read = slipped ? brand.name : "";
    const meant = said.map((word) => {
      if (own.has(single(word)) || PACKING.has(word)) return word;
      const better = real(word) ? undefined : nearest(word, own, true);
      if (better) read = `${brand.name} ${better}`;
      return better ? better + (word.endsWith("s") && !better.endsWith("s") ? "s" : "") : word;
    });
    const wants = meant.filter((word) => !PACKING.has(word) || SHORT.has(word)).map(single);
    const exact = card.items.filter(({ item }) => item.name !== brand.name && (run(item.name) === joined || inFull(item.name, rest)) && !card.items.some((one) => one.item.name.startsWith(`${item.name},`)));
    if (exact.length === 1 && sizes.length === 0) return { ...asked(card, exact.map(({ item }) => item)), read };
    const before = past.filter(({ name }) => run(name) === run(text) && run(name) !== run(brand.name));
    if (before.length === 1) return { ...whole([card]), kind: "item", family: [], wanted: base.name, older: before.map(({ name }) => name) };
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
    return { ...whole([card]), kind: "item", family: [], read, wanted: said.reduce((left, word, i) => (meant[i] === word ? left : left.replace(new RegExp(`\\b${word}\\b`, "i"), meant[i] ?? word)), withoutName(text, card)), older, size: older.length === 0 ? sizeWords(text).join(" ") : undefined, sure: sureOf(withoutName(text, card)) };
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
  // Surf is a detergent, not the start of "surface".
  if (OTHERS.has(joined) || other(text)) return { ...none, offer: offerFor(text) };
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
      if (sizes.length > 0 && fits.length === 0) return { ...whole([card]), kind: "item", family: [], wanted: base.name, older: past.map(({ name }) => name), size: past.length === 0 ? sizeWords(text).join(" ") : undefined };
      const answer = asked(card, (fits.length > 0 ? fits : only.items).map(({ item }) => item));
      return { ...answer, older: past.map(({ name }) => name) };
    }
    // Three brands of hand soap, and none of them known to come by the gallon.
    const sized = sizes.length === 0 || hits.some(({ items }) => items.some(({ sizes: has }) => sizes.every((size) => has.includes(size))));
    return {
      size: sized ? undefined : sizeWords(text).join(" "),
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
  // "Black tea bags" is one of them, though every box holds bags.
  const printedName = words.length > 1 && sizes.length === 0 && words.some((word) => PACKING.has(word)) ? CARDS.flatMap((card) => card.items.filter(({ item }) => inFull(item.name, words)).map(({ item }) => ({ card, item }))) : [];
  if (printedName.length === 1 && printedName[0]) return asked(printedName[0].card, [printedName[0].item]);
  const byKind = kinds((own, word) => own.has(word));
  if (byKind) return byKind;

  // A product by its own name, even one made of everyday words: "mini burger", "green apple".
  if (words.length > 1) {
    const typedWords = words.map(single).join(" ");
    const exact = CARDS.flatMap((card) => card.items.filter(({ item }) => wordsOf(item.name).join(" ") === typedWords || ((words.length > 2 || !words.every((word) => STAPLES.has(single(word)))) && ` ${wordsOf(item.name).join(" ")} `.includes(` ${typedWords} `))).map(({ item }) => ({ card, item })));
    const [one] = exact;
    if (one && exact.every(({ card }) => card === one.card)) return asked(one.card, exact.map(({ item }) => item));
  }
  // Words off a label: "ultrafast", "trigger spray". Only a product that prints all of them.
  if (sizes.length === 0 && meant.length > 0 && meant.every((word) => STAPLES.has(word)) && meant.some((word) => LABEL.includes(word))) {
    const hits = CARDS.flatMap((card) => {
      const items = card.items.map(({ item }) => item).filter((item) => meant.every((word) => wordsOf(item.name).includes(word)));
      return items.length > 0 ? [{ card, items }] : [];
    });
    const [only] = hits;
    if (only && hits.length === 1) return asked(only.card, only.items);
    if (only)
      return {
        ...whole(hits.map(({ card }) => card)),
        posted: new Map(hits.map(({ card, items }) => [card.brand.id, [...items, ...card.brand.posted.filter((item) => !items.includes(item))]])),
        asked: new Map(hits.map(({ card, items }) => [card.brand.id, items.length])),
      };
  }
  // "Green tea": Lipton makes the tea, so ask Lipton.
  const main = meant.filter((word) => !STAPLES.has(word));
  if (main.length > 0 && main.length < meant.length) {
    const makers = CARDS.filter((card) => card.items.some(({ words: own }) => main.every((word) => own.has(word))));
    const [one] = makers;
    if (one && main.every((word) => wordsOf(one.brand.is).includes(word)) && makers.length === 1 && pastFor(words, sizes).length === 0) return { ...whole([one]), kind: "item", family: [], wanted: base.name, older: [] };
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
  return { ...none, offer: offerFor(text) };
}
