import { dietRequest, putOff, RAN_OUT, saysNo, signature, spellNo } from "../../kit/diet";
import { refusals, ruledOut, turnsAway } from "../../kit/guard";
import { splitOrder, withoutHeading } from "../../kit/order";
import { partsToShow, unsureWords } from "../../kit/plain";
import { fold } from "../../kit/search";
import { BRANDS, fullName, says, type AisleId, type Brand, type Posted } from "./names";
import { samePack, START, type Found, type Kind } from "./found";
import { companyOf, makerOf, makerOfOlder } from "./makers";
import { OLDER } from "./older";
import { FILLER, near, other, OTHERS, PLAIN, PLAINLY, TALK, THINGS } from "./words";

/*
 * What a typed line matches. It reads the text once into names, sizes and words, cuts it into the things
 * asked for, and looks each one up. It never writes a sentence: a page gets the packs, the older names and
 * whether something was left over, and the message carries the buyer's own words.
 */

/* ---------- words ---------- */

const SAME: [RegExp, string][] = [
  [/\bmayon+ais+e?\b|\bmayo\b/g, "mayonnaise"],
  [/\blite\b/g, "light"],
  [/\bem\b/g, "them"],
  [/\bmulti-?grains?\b/g, "multi grain"],
  // Fabric conditioner isn't for hair, and dish soap isn't for hands.
  [/\bfab(?:ric)?[ -]?(?:con(?:d(?:itioners?)?)?|soft(?:e?ners?)?)\b|(?<!\b(?:water|stool|skin) )\bsofte?ners?\b/g, "fabricsoftener"],
  [/\bdish(?:es)?(?:[ -]?washing)?[ -]?(?:soaps?|liquids?|detergents?|wash(?:ing)?)\b|\bwashing[ -]up liquid\b/g, "dishsoap"],
  // What pancakes are called here.
  [/\bhot[ -]?cakes?\b/g, "pancake"],
  [/\bsoda (?=crackers?\b|biscuits?\b)/g, ""],
  // Still being typed, or half of it was spelled right the first time.
  [/\bdishsoap l(?:iq?|iqu|iqui)?$/g, "dishsoap"],
  [/\bdishsoap (?:liquids?|soaps?|detergents?)\b/g, "dishsoap"],
  [/\bfabric (?=fabricsoftener\b)/g, ""],
  [/\b(?:deos?|anti-?perspirants?|deodorants?)\b/g, "deodorant"],
  [/\blavator(?:y|ies)\b/g, "toilet"],
  [/\b(?:kids?|childrens?) shampoos?\b|\bshampoos? for (?:my |the |our )?(?:kids|children)\b/g, "kidshampoo"],
  [/\b(hand) ?(soap|wash)(?:e?s|ing)?\b/g, "$1 $2"],
  [/\bbodywash\b/g, "body wash"],
  [/\bfor (?:a |the |my |our )?(washing|laundry) machines?\b/g, "for $1"],
  [/\bhair spray\b/g, "hairspray"],
  [/\bmom (?:and|&|n) pop\b/g, "store"],
  [/\banti[ -]bacterial\b/g, "antibacterial"],
  [/\bbody[ -]?sprays?\b/g, "bodyspray"],
  [/\b(?:candy|chocolate) bars?\b/g, "candybar"],
  [/\broom sprays?\b/g, "air freshener"],
  [/\bmash(?:ed)? potato(?:es)?\b/g, "mashed potatoes"],
  [/\bice tea\b/g, "iced tea"],
  [/\bplug[ -]in\b/g, "plugin"],
  [/\blaundry (?:soap|liquid|detergent)\b/g, "detergent"],
  [/\b(?:laundry powder|powder(?:ed)? (?:laundry )?detergent|detergent powder)\b/g, "powdered detergent"],
  [/\btee?[ -]?shirts?\b/g, "tshirt"],
  [/\b(\d+) tea bags\b/g, "$1 bags tea"],
  // "Lipton 100s", "tea bags 100 ct": a count after the bags it counts.
  [/\b(?!(?:[1-9]0s|1[89]\d0s|20\d0s) (?:candy|music|theme|party|night|style))(\d{2,4})s\b/g, "$1 ct"],
  [/\btea bags?,? (\d{2,4}) ?(?:ct|counts?|pcs|pieces?|bags?|packs?|pk)\b/g, "$1 bags tea"],
  [/\bhot tea\b/g, "tea"],
  [/\bvending machines?\b/g, "store"],
  [/\bchoco?s?\b/g, "chocolate"],
  [/\bpb\b/g, "peanut butter"],
  // A new store, not the Grand Ferrero Rocher.
  [/\bgrand (?=(?:re-?)?open)/g, ""],
  // A drink, not milk chocolate.
  [/\bchocolate milk\b/g, "chocolatemilk"],
  [/\bbar soaps?\b|\bsoap bars?\b/g, "barsoap"],
  // Mints are candy. Mint is a flavor of tea and gum as well.
  [/\bmints\b/g, "mintcandy"],
  [/\bhalf (?:a )?gal(?:lon)?\b/g, "1/2 gallon"],
  [/(^|[^\d.\s-][\s]*|[^\d.\s-])\b(?:a |one )?gal(?:lon)?s?\b/g, "$1 1 gallon"],
];
const single = (word: string) => {
  if (word.length > 4 && word.endsWith("ies")) return word === "cookies" || word === "brownies" ? word.slice(0, -1) : `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(?:[sxz]|ch|sh)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
};
/** The catalog's own words are read once, not on every letter typed. */
function kept<T>(read: (text: string) => T): (text: string) => T {
  const known = new Map<string, T>();
  return (text) => {
    if (!known.has(text)) known.set(text, read(text));
    return known.get(text)!;
  };
}
export const run = kept((text) => fold(text).replace(/ /g, ""));
const each = <T,>(items: T[]) => [...new Set(items)];
const listed = (text: string) => text.split(",").map(run).filter(Boolean);

type Token = { is: "word"; text: string } | { is: "size"; text: string; loose: boolean } | { is: "and" } | { is: "stop"; text: string };
const UNITS: [RegExp, string][] = [
  [/^(?:fl ?)?(?:oz|ounces?)$/, "oz"],
  [/^gal/, "gal"],
  [/^(?:lb|pound)/, "lb"],
  [/^(?:ct|count|pcs|pieces?|(?:single )?packs?|pk|bags?)$/, "ct"],
  [/^kg$/, "kg"],
  [/^g/, "g"],
  [/^ml$/, "ml"],
  [/^l/, "l"],
];
const PARTS = /(?<![\w./])(\d+(?:[./]\d+)?|\d+ ?x ?\d+)[ -]?(fl\.? ?oz|oz|ounces?|gallons?|gal|lbs?|pounds?|ct|count|pcs|pieces?|(?:single )?packs?|pk|bags?|kg|grams?|g|ml|liters?|litres?|l)\b(\.?(?: of\b(?! ?\d))?)|# ?(\d+)(?: can)?|\d+[./]\d+|(&|\+|\band\b|(?<=[a-z] )n(?= [a-z]))|([,;:?!()\n/§]| - |\.(?=\s|$)|\bn?or\b|\bplus\b|\balso\b|\bbut\b)|[\p{L}\p{N}]+/gu;

/** Lowercase, no accents or apostrophes, "St." and "M.Y." without their dots. */
const plain = (text: string) =>
  SAME.reduce(
    (all, [from, to]) => all.replace(from, to),
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f'’‘`™®©]/g, "")
      .toLowerCase()
      .replace(/\b(st|mr|mrs|dr|jr|fl|oz|[a-z])\.(?=\s|[a-z]|$)/g, "$1 ")
      .replace(/\bm y san\b/g, "my san"),
  );
function tokens(text: string): Token[] {
  return [...plain(text).matchAll(PARTS)].map(([all, amount, unit, tail, can, and, stop]): Token => {
    if (amount && unit) {
      const to = UNITS.find(([from]) => from.test(unit))?.[1] ?? unit;
      return { is: "size", text: `${amount.replace(/ /g, "")}${to}`, loose: to === "ct" && /of/.test(tail ?? "") };
    }
    if (can) return { is: "size", text: `no${can}`, loose: false };
    if (and) return { is: "and" };
    if (stop) return { is: "stop", text: stop };
    return { is: "word", text: all };
  });
}
/** Stands where an order amount was. */
const AMOUNT = "§";
const COUNT = /^(?:\d+|\d+[./]\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|fifty|couple|dozen|half)$/;
const ORDERED = /^(?:cases?|cs|ctns?|cartons?|box(?:es)?|bx|pallets?|dozen|doz|dz|bundles?|bottles?|btls?|jars?|tubes?|tubs?|cans?)$/;
/** "3 cases of", "20 ctn", "2 boxes" and "x3" are how many, not which. Each one starts or ends a thing asked for. */
function amounts(list: Token[]): Token[] {
  const out: Token[] = [];
  for (let i = 0; i < list.length; i += 1) {
    // The number in "Lever 2000 can wait" is its name.
    const called = COUNT.test(word(list[i])) ? 1 : (nameAt(list, i)?.length ?? 1);
    if (called > 1) {
      out.push(...list.slice(i, i + called));
      i += called - 1;
      continue;
    }
    const from = i;
    while (COUNT.test(word(list[i])) || (i > from && word(list[i]) === "of" && COUNT.test(word(list[i + 1])))) i += 1;
    const unit = word(list[i]);
    const times = /^(?:\d+x|x\d+)$/.test(word(list[from]));
    if (!times && !(i > from && ORDERED.test(unit)) && !(i > from && word(list[i - 1]) === "dozen")) {
      i = from;
      out.push(list[from]!);
      continue;
    }
    if (times) i = from;
    else if (!ORDERED.test(unit)) i -= 1;
    if (word(list[i + 1]) === "of") i += 1;
    // "No 2 boxes" still rules out what comes next.
    if (!/^(?:no|not|without)$/.test(word(out[out.length - 1]))) out.push({ is: "stop", text: AMOUNT });
    if (/^(?:jar|tube|bottle)s?$/.test(unit)) out.push({ is: "word", text: unit });
  }
  return out;
}
const keyOf = (list: Token[]) => list.map((token) => (token.is === "and" ? "and" : token.is === "stop" ? "" : token.text)).join("");
const key = kept((text) => keyOf(tokens(text)));
const wordsIn = kept((text) => tokens(text).flatMap((token) => (token.is === "word" ? [single(token.text)] : [])));
const sizesIn = (text = "") => [...tokens(text).flatMap((token) => (token.is === "size" ? [token.text] : [])), ...[...text.matchAll(/of (\d+)$/g)].map(([, count]) => `${count}ct`)];

/* ---------- what there is to match ---------- */

interface Item {
  item: Posted;
  /** What it is and what it's called, without the brand. */
  words: Set<string>;
  /** Only what its name prints. */
  prints: Set<string>;
  sizes: string[];
}
interface Card {
  brand: Brand;
  own: Set<string>;
  general: Set<string>;
  items: Item[];
  /** The name from each of its words to its end: "bestfoods", "foods". */
  tails: string[];
}
const CARDS: Card[] = BRANDS.map((brand) => ({
  brand,
  own: new Set(wordsIn(`${brand.name}, ${brand.also}`)),
  general: new Set(wordsIn(brand.is)),
  items: brand.posted.map((item) => ({
    item,
    words: new Set(wordsIn(`${brand.is}, ${item.name === brand.name ? "" : item.name}, ${item.is}, ${item.kinds ?? ""}`)),
    prints: new Set(wordsIn(item.name)),
    sizes: [...sizesIn(item.size), ...sizesIn(item.is)],
  })),
  tails: [...fold(brand.name).split(" ").map((_, i, all) => all.slice(i).join("")), ...listed(brand.also)],
}));
const cardOf = (id: string) => CARDS.find((card) => card.brand.id === id)!;

const PAST = OLDER.map((older) => ({
  ...older,
  start: older.asks[0] ?? "",
  phrases: older.asks.map(wordsIn),
  words: new Set([...wordsIn(older.name), ...older.asks.flatMap(wordsIn)]),
  sizes: sizesIn(older.name),
}));
type Past = (typeof PAST)[number];

const AISLES_SAID: [AisleId, string][] = [
  ["clean", "cleaning supplies,cleaning products,cleaning chemicals,cleaning and laundry,household cleaners,housekeeping,housekeeping supplies,janitorial,janitorial supplies"],
  ["care", "toiletries,personal care,personal care products,beauty products,hygiene,hygiene products,hair and skin,bath and body"],
  ["candy", "sweets,confectionery,confectionary,candy and gum"],
  ["pantry", "groceries,pantry,pantry items,breakfast and pantry,dry goods"],
];
/** Small sizes for a guest room, which nobody has shown us. The closest are what they'd be made of. */
const AMENITIES = "amenities,amenity,hotel amenities,guest amenities,room amenities,guest room amenities,bathroom amenities,hotel toiletries,guest toiletries";
/** Shown on Cosmos's home page as a company it works with. Nothing here says which products come from which. */
const PRINCIPALS: [printed: string, typed: string][] = [
  ["Unilever", "Unilever,Uni Lever"],
  ["General Mills", "General Mills,General Mill,Gen Mills"],
  ["Reckitt", "Reckitt,Reckitts,Reckit,Reckitt Benckiser,Reckitt and Benckiser,RB"],
  ["Mondelēz", "Mondelez,Mondelez International,Mondalez,Mondolez"],
  // The Diversey logo there links to Sealed Air.
  ["Diversey", "Diversey,Sealed Air,Johnson Diversey"],
  ["Mars", "Mars Wrigley,Mars Wrigleys,Mars and Wrigley,Mars Incorporated,Mars Inc,Mars Company"],
];

/** On their own these are something else entirely: a buyer who types "milk" or "mango" doesn't want candy. */
const FOODS = new Set("water sugar milk butter peanut cheese beef chicken tuna rice corn garlic onion pepper honey salt ice coconut cream mix hot dog burger cookie fruit nut egg bacon bread chip noodle bleach tomato apple lime lemon mango pineapple strawberry jelly lychee plum passion cherry almond watermelon bear cup single linen hibiscus chamomile medley".split(" "));
/** Off a label. They describe a thing without saying what it is, so they only find a product that prints them. */
const LABEL = new Set("fresh white black green original hand body classic straight smooth manageable gentle soothing nourishing deep moisture complete grand perfect twist trigger sharing traditional tropical ultrafast standout blossom wild yellow label soft clean strong dark red blue pink spray surface arctic chill apollo keratin".split(" "));

/** `said` is there when a "no" named only part of a brand: "no Lysol spray". */
type Name = { card: Card; company?: string; items?: Item[]; slip?: boolean; own?: boolean; said?: string[] } | { past: Past[]; brand: boolean } | { aisle: AisleId; amenities?: boolean } | { principal: string } | { other: string };
const NAMES = new Map<string, Name>();
/** Brands with an "s" on the end. Nothing is ever spelled to one: "Skittles reeks" isn't "Skittleses". */
const MANIES = new Set<string>();
const add = (text: string, name: Name) => {
  const k = key(text);
  if (k && !NAMES.has(k)) NAMES.set(k, name);
};
for (const card of CARDS) {
  const { brand } = card;
  const company = companyOf(brand.id);
  for (const name of [brand.name, ...brand.also.split(",")]) {
    // "Mars candy" may be all of the company's. "Ferrero Rocher" is only the one.
    const it: Name = company && !/ Rocher$/.test(name) ? { card, company } : { card };
    add(name, it);
    add(name.replace(/[’']?s$/, ""), it);
  }
}
// "Starbursts" and "Dentyne’s" are the brand, before anything in the old catalog.
for (const card of CARDS) for (const name of [card.brand.name, ...card.brand.also.split(",")]) if (name) for (const end of /[sxz]$|[cs]h$/.test(name) ? ["s", "es"] : ["s"]) {
  const many = key(`${name}${end}`);
  if (!NAMES.has(many)) MANIES.add(many);
  add(many, NAMES.get(key(name)) ?? { card });
}
for (const card of CARDS) {
  const { brand } = card;
  for (const name of brand.slips.split(",")) add(name, { card, slip: true });
  for (const { item } of card.items) {
    if (item.name === brand.name) continue;
    const same = (test: (one: Posted) => boolean) => ({ card, items: card.items.filter((one) => test(one.item)) });
    const names = item.name.includes(brand.name) ? [item.name] : [`${brand.name} ${item.name}`, ...(item.name.includes("&") ? [item.name] : [])];
    for (const name of names) {
      if (item.size) add(`${name} ${item.size}`, same((one) => one === item));
      add(name, same((one) => one.name === item.name));
      add(name.split(" with ")[0]!, same((one) => one === item));
    }
  }
}
/** Every product's own name, for a search that is that name and nothing else. */
const WHOLE = new Map<string, { card: Card; item: Item }[]>();
for (const card of CARDS) {
  for (const item of card.items) {
    // "Cheerios" is the brand first, with both of its boxes.
    if (item.item.name === card.brand.name && card.items.length > 1) continue;
    for (const name of each([item.item.name, `${item.item.name} ${item.item.size ?? ""}`.trim()].map(key))) WHOLE.set(name, [...(WHOLE.get(name) ?? []), { card, item }]);
  }
}
/** "Milky Way", "B-ready" and "Fresh New Day air freshener" are names anywhere. "Mint" and "Hand soap" are kinds of thing. */
const IS = new Set(["candybar", "mintcandy", ...BRANDS.flatMap(({ is, posted }) => [is, ...posted.map((item) => item.is)]).flatMap(wordsIn)]);
const everyday = (text: string) => IS.has(text) || FOODS.has(text) || LABEL.has(text) || THINGS.has(text) || PLAINLY.has(text) || TALK.has(text) || /^\d/.test(text);
for (const card of CARDS) {
  for (const { item } of card.items) {
    const words = wordsIn(item.name);
    if (item.name !== card.brand.name && (words.length > 2 || words.some((text) => !everyday(text)))) add(item.name, { card, items: card.items.filter((one) => one.item.name === item.name), own: true });
  }
}
for (const past of PAST) {
  if (!past.under) add(past.start, { past: PAST.filter((one) => one.start === past.start), brand: true });
  // Suave's shampoo and its conditioner are two things here before they're one in the old catalog.
  if (past.name !== "Suave Shampoo & Conditioner") add(past.name, { past: PAST.filter((one) => one.name === past.name), brand: false });
}
for (const [aisle, said] of AISLES_SAID) for (const name of said.split(",")) add(name, { aisle });
for (const name of AMENITIES.split(",")) add(name, { aisle: "care", amenities: true });
for (const [printed, said] of PRINCIPALS) for (const name of said.split(",")) add(name, { principal: printed });
for (const name of OTHERS.values()) add(name, { other: name });
const LONGEST = Math.max(...[...OLDER, ...BRANDS.flatMap(({ name, posted }) => posted.map((item) => ({ name: `${name} ${item.name}` })))].map(({ name }) => tokens(name).length)) + 3;

/** Pairs with an "and" of their own: Smooth & Manageable, Almond & Shea. */
const PAIRS = new Set([...BRANDS.flatMap(({ posted }) => posted.map(({ name }) => name)), ...OLDER.map(({ name }) => name)].flatMap((name) => {
  const list = tokens(name);
  return list.flatMap((token, i) => (token.is === "and" && !/^Shampoo/i.test(name.slice(name.search(/shampoo &/i))) ? [`${word(list[i - 1])} ${word(list[i + 1])}`] : []));
}));
function word(token: Token | undefined) {
  return token?.is === "word" ? token.text : "";
}

/** They can sit in front of a candy or a tea without making it another food. */
const FLAVORS = new Set("strawberry cherry lemon lime orange grape watermelon mango pineapple coconut vanilla mint honey cinnamon apple banana berry caramel chocolate milk peanut sour sweet powdered".split(" "));
const FORMS = new Set(["jar", "tube", "bottle", "bar"]);
const talk = (text: string) => TALK.has(text) || TALK.has(single(text)) || /^\d+(?:\.\d+|st|nd|rd|th)?$/.test(text) || /^\d+x$/.test(text);

/** The longest name that starts here. After a "no", one doesn't run on past a comma unless it's printed with one: "no mint Mentos, strawberry please". */
function nameAt(list: Token[], i: number, no = false): { name: Name; length: number } | undefined {
  if (list[i]?.is !== "word") return undefined;
  for (let length = Math.min(LONGEST, list.length - i); length > 0; length -= 1) {
    const end = list[i + length - 1]!;
    // "Halls Plus" is a name.
    if ((end.is === "stop" && !(end.text === "plus" && length > 1)) || end.is === "and") continue;
    const said = keyOf(list.slice(i, i + length));
    const name = NAMES.get(said);
    // Joy, Post and Extra are ordinary words unless they're all that was typed.
    if (!name) continue;
    const stops = no ? list.slice(i, i + length).filter((token, at, all) => token.is === "stop" && token.text !== "plus" && !(token.text === "," && all[at + 1]?.is === "size")) : [];
    if (stops.length > 0 && !("card" in name && stops.every((stop) => stop.is === "stop" && stop.text === ",") && name.items?.some(({ item }) => item.name.split(",").length > stops.length))) continue;
    if (!("other" in name && PLAIN.has(said) && list.length > length)) return { name, length };
    // But "Dial soap" is Dial's.
    if (!TALK.has(said) && THINGS.has(word(list[i + length]))) return { name, length };
  }
  return undefined;
}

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
const sound = kept((text) => text.replace(/ph/g, "f").replace(/c(?=[eiy])/g, "s").replace(/ck|[cq]/g, "k").replace(/z/g, "s").replace(/x/g, "ks").replace(/y/g, "i").replace(/(.)\1+/g, "$1"));
const bones = kept((text) => sound(text).replace(/[aeiou]/g, ""));
const swapped = (a: string, b: string) => a.length === b.length && [...a].sort().join("") === [...b].sort().join("");
/** How far off a slip is, or undefined when it's too far to be sure. */
function off(typed: string, right: string): number | undefined {
  const [a, b] = [typed.replace(/s+$/, ""), right.replace(/s+$/, "")];
  const short = Math.min(a.length, b.length);
  if (short < 4 || sound(a)[0] !== sound(b)[0] || /\d/.test(typed)) return undefined;
  if (a === b) return 0;
  const away = Math.min(slips(a, b), slips(sound(a), sound(b)) || 1);
  const sameBones = bones(a) === bones(b);
  if (short > 4 && away <= 2 && sound(a) === sound(b)) return 0.5;
  if (away === 1 && (short > 5 || (short > 4 && (sameBones || swapped(a, b))))) return 1;
  if (away === 2 && (short > 7 || (short > 5 && sameBones))) return 2;
  return undefined;
}
function nearest(typed: string, among: Iterable<string>): string | undefined {
  let best: string | undefined;
  let least = 3;
  for (const one of among) {
    const away = off(typed, one);
    if (away !== undefined && away < least) [best, least] = [one, away];
  }
  return best;
}
const BRAND_KEYS = [...NAMES].filter(([k, name]) => k.length > 4 && !MANIES.has(k) && ("card" in name ? !name.items && !name.slip : "past" in name ? name.brand : "other" in name || "principal" in name)).map(([k]) => k);
/** Words that say what something is: "shampoo", "gum", "crackers". */
const KINDS = each(CARDS.flatMap(({ items, general }) => [...general, ...items.flatMap(({ item }) => wordsIn(item.is)), ...items.flatMap(({ item }) => wordsIn(item.name).slice(-2))])).filter((text) => text.length > 2 && !LABEL.has(text) && !FOODS.has(text));
const WORDS = each([...CARDS.flatMap(({ own, items }) => [...own, ...items.flatMap(({ words }) => [...words])]), ...PAST.flatMap(({ words }) => [...words])]).filter((text) => text.length > 2);
const KNOWN = new Set(WORDS);
/** What a product is called, before it's read as one word: "dishwashing liquid" is "dishsoap" by then. */
const CALLED = ["dishwashing", "washing", "cleaner", "cleaning", "deodorant", "antiperspirant", "detergent", "shampoo", "conditioner", "softener", "fabric", "lavatory", "laundry", "liquid", "toilet", "sanitizer", "mayonnaise", "chocolate", "disinfectant"];
const real = (text: string) => text.length < 4 || talk(text) || KNOWN.has(single(text)) || CALLED.includes(text) || THINGS.has(text) || THINGS.has(single(text)) || PLAINLY.has(text) || PLAINLY.has(single(text)) || other(text) !== undefined || NAMES.has(text) || /\d/.test(text);

/** Each word is looked up once, so a long order stays quick to type in. */
const nearestName = kept((text) => nearest(text, BRAND_KEYS));
const nearestWord = kept((text) => nearest(text, [...WORDS, ...CALLED, ...THINGS]));

/** The start of something here, so it's a word still being typed: "lipt", "sham", "popc". */
const begins = (text: string) => text.length > 2 && (CARDS.some(({ tails }) => tails.some((tail) => tail.startsWith(text))) || KINDS.some((kind) => kind.startsWith(text)) || PAST.some(({ asks }) => asks.some((phrase) => run(phrase).startsWith(text))));

/** One letter off what a product is called: "diswashing", "clener", "toiet". */
const calledFor = kept((text) => (text.length < 5 ? undefined : CALLED.find((one) => one[0] === text[0] && Math.abs(one.length - text.length) < 2 && slips(one, text) === 1)));

/** Names of two words or more, for a slip in one of them: "Sour Path Kids", "Cinnamon Tost Crunch". */
const PHRASES = [
  ...CARDS.flatMap(({ brand, items }) => [[brand.name, brand.name], ...brand.also.split(",").map((name) => [name, brand.name]), ...items.flatMap(({ item }) => (item.own ? [[item.name, item.name]] : []))]),
  ...each(PAST.filter(({ under }) => !under).map(({ start }) => start)).map((start) => [start, start]),
].flatMap(([name = "", say = ""]) => {
  const list = tokens(name);
  return list.length > 1 && list.every(({ is }) => is === "word") ? [{ list, say }] : [];
});
/** How far one word of a name is from the word typed for it. A word that means something else is only ever one letter off. */
function wordOff(typed: string, right: string): number | undefined {
  if (typed === right || single(typed) === single(right)) return 0;
  if (/\d/.test(typed + right) || typed[0] !== right[0]) return undefined;
  // "Bst Foods", "Air Wck": a letter short, and no word of its own.
  if (Math.min(typed.length, right.length) < 4) return swapped(typed, right) || (typed.length === 3 && right.length === 4 && !talk(typed) && !PLAINLY.has(typed) && !THINGS.has(typed) && slips(typed, right) === 1) ? 1 : undefined;
  const away = slips(typed, right);
  return away === 1 || (away === 2 && typed.length > 5 && !real(typed)) ? away : undefined;
}
function phraseAt(list: Token[], i: number): (typeof PHRASES)[number] | undefined {
  const near = PHRASES.flatMap((phrase) => {
    const off = phrase.list.map((right, at) => (list[i + at]?.is === "word" ? wordOff(word(list[i + at]), word(right)) : undefined));
    const known = off.filter((away) => away !== undefined);
    return known.length === off.length && known.includes(0) && known.some(Boolean) ? [{ phrase, away: known.reduce((all, one) => all + one, 0) }] : [];
  }).sort((a, b) => b.phrase.list.length - a.phrase.list.length || a.away - b.away);
  return near[0] && !(near[1] && near[1].phrase.say !== near[0].phrase.say && near[1].away === near[0].away) ? near[0].phrase : undefined;
}
/** Two words that print as one here, and one that prints as two: "ultra fast", "deepmoisture". */
const TWO = new Map(CARDS.flatMap(({ brand, items }) => [brand.name, ...items.map(({ item }) => item.name)]).flatMap((name) => fold(name).split(" ").flatMap((text, i, all) => (all[i + 1] && text.length > 2 ? [[text + all[i + 1]!, [text, all[i + 1]!]] as const] : []))));
const spaced = (list: Token[]): Token[] =>
  list.flatMap((token, i): Token[] => {
    const [text, after, before] = [word(token), word(list[i + 1]), word(list[i - 1])];
    if (!text) return [token];
    const joins = (a: string, b: string) => a.length > 2 && b.length > 2 && KNOWN.has(a + b) && !(KNOWN.has(single(a)) && KNOWN.has(single(b))) && !NAMES.has(a + b);
    if (after && joins(text, after)) return [{ is: "word", text: text + after }];
    if (before && joins(before, text)) return [];
    const two = real(text) ? undefined : TWO.get(text);
    return two && !nameAt(list, i) ? two.map((one) => ({ is: "word", text: one })) : [token];
  });

/** Words nobody knows, moved to the nearest name or product word. `as` is what they were read as. */
function spelled(list: Token[]): { list: Token[]; as: string[] } | undefined {
  let changed = false;
  const as: string[] = [];
  const out: Token[] = [];
  for (let i = 0; i < list.length; i += 1) {
    const whole = nameAt(list, i);
    const phrase = phraseAt(list, i);
    if (phrase && phrase.list.length > (whole?.length ?? 0)) {
      changed = true;
      as.push(phrase.say);
      out.push(...phrase.list);
      i += phrase.list.length - 1;
      continue;
    }
    if (whole) {
      out.push(...list.slice(i, i + whole.length));
      i += whole.length - 1;
      continue;
    }
    const text = word(list[i]);
    // "Melted" is a word, not a slip for malted.
    if (!text || real(text) || (/ed$/.test(text) && text.length < 9) || (i === list.length - 1 && begins(text))) {
      out.push(list[i]!);
      continue;
    }
    const called = calledFor(text);
    if (called) {
      changed = true;
      as.push(called);
      out.push({ is: "word", text: called });
      continue;
    }
    const before = word(out[out.length - 1]);
    const after = word(list[i + 1]);
    const tries: [string, number, number][] = [[text, 0, 0], ...(before && !talk(before) ? [[before + text, 1, 0] as [string, number, number]] : []), ...(after ? [[text + after, 0, 1] as [string, number, number]] : [])];
    const hit = tries.flatMap(([joined, back, on]) => {
      const to = nearestName(joined);
      return to ? [{ to, back, on }] : [];
    })[0];
    // Nearest to something Cosmos doesn't list, so it stays as it was typed.
    const target = hit && NAMES.get(hit.to);
    const named = target && !("other" in target) ? hit : undefined;
    const like = nearestWord(single(text));
    // Short words are too alike to guess at, unless they sound the same or only a vowel slipped: "cofee", but not "banner" for batter.
    const thing = like && (sound(like) === sound(single(text)) || swapped(like, single(text)) || (text.length > 5 && (text.length > 7 || bones(like) === bones(single(text))))) ? like : undefined;
    const closer = thing && (!hit || (!named && off(single(text), thing)! < off(text, hit.to)!)) ? thing : undefined;
    const better = named?.to ?? closer;
    if (!better || !(named || KNOWN.has(better) || CALLED.includes(better))) {
      out.push(list[i]!);
      continue;
    }
    changed = true;
    const name = named && NAMES.get(named.to);
    as.push(name && "card" in name ? name.card.brand.name : name && "past" in name ? name.past[0]!.start : name && "principal" in name ? name.principal : better);
    if (named?.back) out.pop();
    out.push({ is: "word", text: better });
    i += named?.on ?? 0;
  }
  // Read again from the start, so "choclate bar" is a chocolate bar.
  return changed ? { as, list: tokens(out.map((token) => (token.is === "and" ? "&" : token.is === "stop" ? token.text : token.text.replace(/^no(?=\d)/, "#"))).join(" ")) } : undefined;
}

/* ---------- one thing asked for ---------- */

interface Asked {
  name?: Name;
  words: string[];
  sizes: { text: string; loose: boolean }[];
  /** Named after a "no" in the same breath: "no candy like Dove". */
  after?: boolean;
  /** A number right after a name, which may be one of its sizes: "omo 65". */
  number?: string;
  /** In brackets, so it's about the thing before them: "OMO (the lavender one)". */
  inside?: boolean;
  /** What's left of a brand after a "no" to part of it: "no Lysol spray, just the hand soap". */
  within?: { card: Card; just: boolean };
}
interface Hit {
  /** `items` is missing when the whole brand was asked for. */
  brands: { card: Card; items?: Item[] }[];
  older: Past[];
  missed: boolean;
  /** The brand is only here for what the old catalog had under it. */
  past?: boolean;
  close?: boolean;
  principal?: string;
}
const NOTHING: Hit = { brands: [], older: [], missed: true };

/** The numbers in the sizes here, for "no 98" and "not the 100". */
const PRINTED_SIZES = new Set([...CARDS.flatMap(({ items }) => items), ...PAST].flatMap(({ sizes }) => sizes.flatMap((size) => { const number = parseFloat(size); return [String(number), String(Math.floor(number)), String(Math.round(number))]; })));
/** "No Skittles", "anything but gum": what comes right after one of these is what they don't want. */
const NOT = /(?:^| )(?:no|not|neither|without|except|excluding|besides|minus|never mind|skip|omit|omitting|avoid|avoiding|exclude|leave out|leaving out|leave off|hold|less|nothing (?:from|by)|instead of|other than|rather than|(?:any|every)thing but|all but|(?:dont|do not|not|no) (?:want|need|like|send|buy|use))(?: (?:for|any|more|the|your|a))*$/;
/** Stands where a listed name was. */
const NAMED = "item";
interface Cut {
  things: Asked[];
  /** Ruled out, by name or by word. `kept` are the brands asked for by name in the same breath. */
  out: { names: Name[]; words: string[][]; sizes: string[]; kept?: Set<Card>; mixed?: Set<Item> };
  /** The words that were neither a name nor part of a "no" that could be read. */
  rest: string;
  /** The same with a stand-in for each name, to see whether it reads as a plain search or order. */
  plainly: string;
}
/** Said around a name without changing what's meant: "or any Trix, please". */
const LIGHT = new Set("a an any the of your more either please pls thanks for us me our".split(" "));
/** Another "no" starts over: "no Trolli and no eFrutti", "soap no Dove, shampoo no Suave". */
const AGAIN = /^(?:no|not|nor|without|neither|except|excluding|minus|skip|instead)$/;
/** Whether a "no" carries past the comma at `at`: "no Skittles, Trix or Dove" does, "no Skittles, just Trix" and "no Skittles, 3 cases Trix" don't. */
function carries(list: Token[], at: number, named: boolean, asked: boolean): boolean {
  let first = true;
  for (let i = at + 1; i <= list.length; ) {
    const start = i;
    let name = false;
    while (i < list.length && list[i]!.is !== "stop" && list[i]!.is !== "and") {
      const whole = nameAt(list, i);
      const text = word(list[i]);
      if (!whole && (!text || AGAIN.test(text) || (talk(text) && !LIGHT.has(text) && !FORMS.has(single(text))))) return false;
      name ||= whole !== undefined && !("aisle" in whole.name);
      i += whole?.length ?? 1;
    }
    const end = list[i];
    if (i === start || (end?.is === "stop" && end.text === AMOUNT)) return false;
    if (first && ((named && name) || asked)) return true;
    first = false;
    if (end?.is !== "stop") return false;
    if (/^n?or$/.test(end.text)) return true;
    if (end.text !== ",") return false;
    i += 1;
  }
  return false;
}
/** "Lysol spray", "mint Mentos": the products of a brand those words name, when it isn't all of them. */
function partOf(name: Name, words: string[]): Name | undefined {
  if (!("card" in name) || words.length === 0) return undefined;
  const { card } = name;
  const said = [...words, ...(name.items ? wordsIn(name.items[0]!.item.name) : [])];
  if (words.every((text) => card.general.has(text))) return undefined;
  const items = card.items.filter((item) => said.every((text) => item.words.has(text) || item.prints.has(text) || card.general.has(text)));
  return items.length > 0 ? { card, items, said: said.filter((text) => !card.general.has(text)) } : undefined;
}
/** Cut into things: at a comma, an "and" that isn't part of a name, or wherever another name starts. */
function cut(list: Token[]): Cut {
  const things: Asked[] = [];
  const out: Cut["out"] = { names: [], words: [], sizes: [] };
  const rest: string[] = [];
  const read: string[] = [];
  let now: Asked = { words: [], sizes: [] };
  /** What was said since the last name or thing ruled out. */
  let lead = "";
  let ruling = false;
  let after = false;
  /** The last thing ruled out was a name, not a food or a kind. */
  let named = false;
  /** The brand a "no" took only a part of. */
  let within: Card | undefined;
  let inside = false;
  const next = () => {
    if (now.name || now.words.length > 0 || now.sizes.length > 0) things.push(now);
    now = { words: [], sizes: [] };
  };
  for (let i = 0; i < list.length; ) {
    const token = list[i]!;
    const no: boolean = ruling || NOT.test(lead);
    const whole = nameAt(list, i, no);
    const joined = token.is === "and" || (token.is === "stop" && /^(?:n?or|\/)$/.test(token.text));
    /** The "not" goes with what they don't want, not with what they do. */
    const drop = () => {
      const said = NOT.exec(lead)?.[0].trim().split(" ") ?? [];
      now.words.splice(Math.max(0, now.words.length - said.filter((text) => text !== "but").length));
      rest.splice(rest.length - said.length);
      read.splice(read.length - said.length);
      after = true;
    };
    if (whole) {
      i += whole.length;
      ruling = no;
      if (no) drop();
      lead = "";
      if (no) {
        named = true;
        const more: string[] = [];
        while (word(list[i + more.length]) && !AGAIN.test(word(list[i + more.length])) && (!talk(word(list[i + more.length])) || FORMS.has(single(word(list[i + more.length])))) && !nameAt(list, i + more.length)) more.push(single(word(list[i + more.length])));
        // "Instead of Lifebuoy bars": how that one comes, not every bar there is.
        const forms = more.length > 0 && more.every((text) => FORMS.has(text)) ? more.length : 0;
        let part: Name | undefined;
        while (!part && more.length > 0) {
          part = partOf(whole.name, more);
          if (!part) more.pop();
        }
        if (part) {
          i += more.length;
          if (!word(list[i]) || talk(word(list[i]))) within = "card" in part ? part.card : undefined;
        } else i += forms;
        out.names.push(part ?? whole.name);
        // "No Bueno White Kinder" says one name twice, and it's still only the Bueno White.
        const again = "card" in whole.name && whole.name.items ? nameAt(list, i, true) : undefined;
        if (again && "card" in again.name && !again.name.items && "card" in whole.name && again.name.card === whole.name.card) i += again.length;
        continue;
      }
      if (now.name) next();
      // Joined to the word before it, so the words to take back after a "no" can still be counted.
      read[Math.max(0, read.length - 1)] = `${read[read.length - 1] ?? ""} ${"other" in whole.name ? "product" : NAMED}`;
      now.name = whole.name;
      now.after = after;
      const number = word(list[i]);
      if (/^\d{2,}(?:\.\d+)?$/.test(number) && i === list.length - 1) now.number = number;
      continue;
    }
    i += 1;
    // "No Trident or pack": how it comes, when nothing follows it.
    const pack = ruling && /^(?:pack|bag|boxe?)s?$/.test(word(token)) && !word(list[i]);
    if (token.is === "word" && ruling && AGAIN.test(token.text)) ruling = false;
    else if (token.is === "word" && no && (!talk(token.text) || FORMS.has(single(token.text)) || pack)) {
      const words = [single(token.text)];
      while (word(list[i]) && !talk(word(list[i])) && !AGAIN.test(word(list[i])) && !nameAt(list, i)) words.push(single(word(list[i++])));
      // "No mint Mentos" is the mint ones, not every Mentos and everything with mint in it.
      const brand = nameAt(list, i, true);
      const part = brand && partOf(brand.name, words);
      if (part && "card" in part) {
        i += brand.length;
        within = part.card;
        out.names.push(part);
      } else out.words.push(words);
      drop();
      lead = "";
      ruling = true;
      named = Boolean(part);
      continue;
    }
    // "Not the 65.4 oz bottle", "no 98".
    if (no && (token.is === "size" || (token.is === "word" && PRINTED_SIZES.has(token.text)))) {
      out.sizes.push(token.text);
      while (/^(?:bottle|jar|tube|bar|box|boxe|pack|bag|case|size|one|kind)s?$/.test(word(list[i]))) i += 1;
      drop();
      lead = "";
      // "No 100 count Lipton" is still Lipton.
      ruling = !word(list[i]);
      named = false;
      continue;
    }
    const comma = token.is === "stop" && token.text === ",";
    if (!joined && !LIGHT.has(word(token)) && !(comma && ruling && carries(list, i - 1, named, things.some(({ name, words, sizes }) => name || sizes.length > 0 || words.some((text) => !talk(text))) || Boolean(now.name) || now.words.some((text) => !talk(text))))) ruling = false;
    if (token.is === "word") {
      now.words.push(token.text);
      lead += ` ${token.text}`;
      rest.push(token.text);
      read.push(token.text);
      continue;
    }
    // "Anything but gum" is one breath. A comma isn't.
    if (token.is === "stop") {
      if (token.text === "(" || token.text === ")") inside = token.text === "(";
      after = false;
      rest.push(token.text);
      read.push(token.text === AMOUNT || token.text === "but" ? "," : token.text);
      lead = token.text === "but" ? `${lead} but` : "";
    }
    if (token.is === "size") now.sizes.push(token);
    else if (token.is === "stop" || !PAIRS.has(`${word(list[i - 2])} ${word(list[i])}`)) next();
    if (inside) now.inside = true;
  }
  next();
  if (within) for (const thing of things) if (!thing.name) thing.within = { card: within, just: thing.words.some((text) => /^(?:just|only|instead)$/.test(text)) };
  out.kept = new Set(things.flatMap(({ name }) => (name && "card" in name ? [name.card] : [])));
  return { things, out, rest: rest.join(" "), plainly: read.join(" ") };
}
/** Aisles ruled out whole: "everything except candy". */
const aislesOut = ({ names, words }: Cut["out"]) => new Set<AisleId>([...names.flatMap((name) => ("aisle" in name ? [name.aisle] : [])), ...(words.some((one) => /^(?:candy|sweet)$/.test(one.join(" "))) ? ["candy" as const] : [])]);
/** "Mint" rules out peppermint too, and "chocolate" a candy bar, whatever its name prints. */
const RULES: [word: string, items: RegExp][] = [
  ["mint", /mint|arctic|trident original/i],
  ["bar", /\bbars?\b/i],
  // The Raffaello is the white one, though its name doesn't say so.
  ["white", /\bwhite\b|raffaello/i],
  ["chocolate", /chocolate|candybar|nutella|b-ready|cocoa/i],
];
const ruledBy = (words: string[][], { brand, items }: Card, item: Item) =>
  words.some((one) => {
    // "Without sugar" is just what "Sugar Free" says.
    if (one.every((text) => item.words.has(text) || spellsOut(item.item.name).includes(text) || (text !== "mint" && spellsOut(item.item.is).includes(text))) && !run(item.item.name).includes(`${one.join("")}free`)) return true;
    const more = one.length === 1 && RULES.find(([text]) => text === one[0])?.[1];
    return Boolean(more) && items.includes(item) && (more as RegExp).test(`${brand.name} ${item.item.name} ${item.item.is}`) && !(one[0] === "mint" && brand.id === "mentos");
  });
/** "Napkins": nothing here goes by it, so a "no" to it hides nothing. */
const nowhere = kept((said) => {
  const words = said.split(" ");
  return words.some((text) => text.length > 3 && THINGS.has(text) && !FLAVORS.has(text) && !KINDS.includes(text)) && ![...PAST, ...CARDS.flatMap(({ items }) => items)].some((one) => words.every((text) => one.words.has(text)));
});
/** A hit without anything they ruled out. */
function without(hit: Hit, out: Cut["out"]): Hit {
  const { names, words } = out;
  const aisles = aislesOut(out);
  const cards = new Set([...names.flatMap((name) => ("card" in name && !name.items ? [name.card] : [])), ...CARDS.filter(({ brand }) => aisles.has(brand.aisle))]);
  const past = new Set(names.flatMap((name) => ("past" in name ? name.past : [])));
  const more = furtherOut(out);
  const own = names.flatMap((name) => ("card" in name && name.items ? name.items.filter(({ item }) => item.own) : []));
  const brands = hit.brands.flatMap((one) => {
    const all = one.items ?? one.card.items;
    const rest = all.filter((item) => !banned(out, one.card, item));
    return rest.length === 0 ? [] : [rest.length === all.length ? one : { ...one, items: rest }];
  });
  // A kind or a flavor can hide in an older name, so none of those show beside a "no" to one.
  const older = hit.older.filter((one) => !theirs(out, makerOfOlder(one, one.start), one.under ? cardOf(one.under) : undefined) && !out.sizes.some((size) => sized(one, size)) && words.every((text) => nowhere(text.join(" ")) || run(one.name).includes(`${text.join("")}free`)) && !past.has(one) && !own.some(({ item }) => run(one.name).includes(run(item.name))) && !more.some(({ id, said }) => id === one.under && said.every((text) => spellsOut(one.name).includes(text))) && ![...cards].some(({ brand }) => brand.id === one.under || one.name.startsWith(brand.name)));
  return { ...hit, brands, older };
}

/** Whether a company they ruled out makes it. "No Unilever" is all of Unilever's. "No Mars" may be the bar or the company, so what they asked for by name stays. */
const theirs = ({ names, kept }: Cut["out"], maker: string | undefined, card?: Card) =>
  maker !== undefined &&
  names.some((name) => {
    if ("principal" in name) return name.principal === maker;
    if ("card" in name) return !name.items && companyOf(name.card.brand.id) === maker && !(card && kept?.has(card));
    return "past" in name && name.brand && maker === "Mars" && name.past[0]?.start === "Wrigley’s" && !(card && kept?.has(card)) && (!card || /^(?:skittles|starburst)$/.test(card.brand.id));
  });

/** Every word of a name, those read as one ("chocolate bar") on their own as well. */
const spellsOut = kept((name) => [...wordsIn(name), ...fold(name).split(" ").map(single)]);
/** "No Kinder Bueno" is no Bueno White either: what a refused product is called, under its brand, wherever it's part of another's name. */
const furtherOut = ({ names }: Cut["out"]) =>
  names
    .flatMap((name) => {
      if ("card" in name) return name.said ? [{ id: name.card.brand.id, said: name.said }] : (name.items ?? []).map(({ item }) => ({ id: name.card.brand.id, said: wordsIn(item.name) }));
      return "past" in name && !name.brand ? name.past.flatMap((past) => (past.under ? [{ id: past.under, said: wordsIn(past.name).filter((text) => !wordsIn(past.start).includes(text)) }] : [])) : [];
    })
    .map(({ id, said }) => ({ id, said: said.filter((text) => !cardOf(id).own.has(text)) }))
    .filter(({ said }) => said.length > 0);
/** Whether a product is one of the things ruled out. */
function banned(out: Cut["out"], card: Card, item: Item): boolean {
  if (aislesOut(out).has(card.brand.aisle) || theirs(out, makerOf(card.brand.id), card)) return true;
  if (out.names.some((name) => "card" in name && name.card === card && (!name.items || name.items.includes(item)))) return true;
  if (furtherOut(out).some(({ id, said }) => id === card.brand.id && said.every((text) => spellsOut(item.item.name).includes(text)))) return true;
  return out.mixed?.has(item) === true || out.sizes.some((size) => sized(item, size)) || ruledBy(out.words, card, item);
}
/** A size they gave, or only its number. */
const sized = ({ sizes }: { sizes: string[] }, size: string) => (/[a-z]$/.test(size) ? fitsSize({ sizes }, size) : sizes.some((one) => fitsSize({ sizes: [one] }, `${size}${one.replace(/^[\d.]+/, "")}`)));

const fitsSize = ({ sizes }: { sizes: string[] }, size: string) => sizes.some((one) => one === size || (one.replace(/^[\d.]+/, "") === size.replace(/^[\d.]+/, "") && [Math.round(parseFloat(one)), Math.floor(parseFloat(one))].includes(Number(size.replace(/[a-z]+$/, "")))));
/** "Mayo jar" is the jar, when one of them says so on its name. */
function inThatForm(items: Item[], asked: string[]): Item[] {
  const forms = asked.map(single).filter((text) => FORMS.has(text));
  const said = items.filter(({ prints, words }) => forms.some((form) => prints.has(form) || (form === "jar" && words.has(form))));
  return said.length > 0 ? said : items;
}

/** Older names somebody asked for by brand or by kind. A flavor or an ingredient alone never counts. */
function pastFor(words: string[], sizes: string[], among = PAST): Past[] {
  const said = words.map(single);
  const joined = words.join("");
  if (said.length === 0) return sizes.length > 0 ? among.filter((past) => sizes.every((size) => past.sizes.includes(size))) : [];
  return among.filter((past) => sizes.every((size) => past.sizes.includes(size)) && (run(past.start) === joined || (said.every((text) => past.words.has(text)) && past.phrases.some((phrase) => phrase.length > 0 && phrase.every((text) => said.includes(text))))));
}

function inBrand({ card, items: named }: { card: Card; items?: Item[] }, asked: Asked): Hit {
  const { brand, own, general } = card;
  const all = named ?? card.items;
  const has = [...general, ...card.items.flatMap(({ words }) => [...words])];
  // "Regular Cheerios" are the plain ones. A regular order isn't.
  const usual = has.includes("plain") ? asked.words.map((text, i) => (/^(?:regular|reg|normal|ordinary|original|classic)$/.test(text) && !has.includes(text) && !/^(?:order|customer|size|delivery|stop|supply|cases?)s?$/.test(asked.words[i + 1] ?? "") ? "plain" : text)) : asked.words;
  const wants = usual
    .filter((text) => !talk(text) || (LABEL.has(text) && has.includes(text)))
    .map(single)
    .filter((text) => !own.has(text) && !FORMS.has(text))
    // "Trident flavors" is all of them, not the Original Flavor.
    .filter((text) => text !== "flavor" || asked.words.includes("original"))
    // "Cinamon tost crunch" slips twice in one name, and "Hershey's choc" is still being typed.
    .filter((text) => real(text) || ![...own].some((one) => one[0] === text[0] && bones(one) === bones(text)))
    .map((text) => (has.includes(text) || THINGS.has(text) || PLAINLY.has(text) || (text.length > 3 && real(text)) ? text : (has.find((one) => one.startsWith(text)) ?? text)));
  const older = PAST.filter(({ under }) => under === brand.id);
  const whole: Hit = { brands: [{ card, items: named }], older: [], missed: false };
  // Dove the chocolate is not Dove the soap, though they share a name.
  if (brand.id === "dove" && wants.includes("chocolate")) {
    const chocolate = PAST.filter(({ name, under }) => !under && name.startsWith("Dove"));
    const fits = chocolate.filter(({ words }) => wants.every((text) => words.has(text)));
    return { brands: [], older: fits.length > 0 ? fits : chocolate, missed: fits.length === 0 };
  }
  const inText = (one: Item) => wants.every((text) => one.words.has(text));
  const sized = all.filter((one) => asked.sizes.every(({ text }) => fitsSize(one, text)));
  const sizes = sized.length === 0 ? asked.sizes.filter(({ loose }) => !loose) : asked.sizes;
  const inSize = (one: Item) => sizes.every(({ text }) => fitsSize(one, text)) && (!asked.number || one.sizes.some((size) => fitsSize({ sizes: [size] }, `${asked.number}${size.replace(/^[\d.]+/, "")}`)));
  const only = (items: Item[]): Hit["brands"] => {
    // "Lipton tea" is all of Lipton.
    if (!named && sizes.length === 0 && !asked.number && wants.every((text) => general.has(text)) && inThatForm(items, asked.words).length === items.length) return [{ card }];
    // "Tea" is on two of the boxes and in all of them.
    const telling = wants.filter((text) => !general.has(text));
    const printed = items.filter(({ prints }) => telling.length > 0 && telling.every((text) => prints.has(text)));
    const best = inThatForm(printed.length > 0 ? printed : items, asked.words);
    return [{ card, items: best }];
  };
  const fits = all.filter((one) => inText(one) && inSize(one));
  if (fits.length > 0) return { ...whole, brands: only(fits) };
  if (asked.number && all.some(inText)) return { ...whole, brands: only(all.filter(inText)) };
  const before = pastFor([...wants, ...asked.words.filter((text) => text === "bar")], sizes.map(({ text }) => text), older).concat(older.filter((past) => wants.length > 0 && wants.every((text) => past.words.has(text)) && sizes.every(({ text }) => past.sizes.includes(text))));
  if (before.length > 0) return { ...whole, older: each(before), past: true };
  const near = all.filter(inText);
  if (near.length > 0) return { ...whole, brands: only(near), missed: true };
  const count = (one: Item) => wants.filter((text) => one.words.has(text) && !general.has(text)).length;
  const most = Math.max(...all.map(count));
  return { ...whole, brands: [{ card, items: most > 0 ? all.filter((one) => count(one) === most) : named }], missed: true };
}

/** By what it is: every word has to be there, and at least one has to be more than "fresh" or "water". */
function byKind(words: string[], sizes: string[], alone: boolean): Hit | undefined {
  const said = words.map(single);
  const wants = said.filter((text) => !FORMS.has(text) || text === "bar");
  if (wants.length === 0 && sizes.length === 0) return undefined;
  if (wants.length > 0 && wants.every((text) => FOODS.has(text))) {
    // "Green apple" and "mini burger" are products' whole names. "Mango" is a fruit first.
    const called = ({ item }: Item) => wordsIn(item.name).filter((text) => !/^\d/.test(text)).join(" ") === wants.join(" ");
    const named = alone && wants.length > 1 ? CARDS.flatMap((card) => (card.items.some(called) ? [{ card, items: card.items.filter(called) }] : [])) : [];
    const past = PAST.filter(({ phrases }) => phrases.some((phrase) => phrase.join(" ") === wants.join(" ")));
    return named.length > 0 || past.length > 0 ? { brands: named, older: past, missed: false } : undefined;
  }
  const label = wants.length > 0 && wants.every((text) => FOODS.has(text) || LABEL.has(text));
  if (label && !alone) return undefined;
  const kinds = (test: (one: Item) => boolean) =>
    CARDS.flatMap((card) => {
      const items = card.items.filter((one) => test(one));
      return items.length > 0 ? [{ card, items: inThatForm(items, words) }] : [];
    });
  const has = (one: Item) => wants.every((text) => (label ? one.prints : one.words).has(text) || (text === "bar" && one.prints.has(text)));
  const whole = (hits: { card: Card; items: Item[] }[]) => hits.map(({ card, items }) => ({ card, items: items.length === card.items.length && items.length > 1 && hits.length === 1 ? undefined : items }));
  const older = pastFor(words, sizes);
  const fits = kinds((one) => has(one) && sizes.every((size) => fitsSize(one, size)));
  if (fits.length > 0) return { brands: whole(fits), older: label ? [] : older, missed: false };
  if (older.length > 0) {
    const under = each(older.map((past) => past.under));
    return { brands: under.length === 1 && under[0] ? [{ card: cardOf(under[0]) }] : [], older, missed: false, past: true };
  }
  const nearly = sizes.length > 0 && wants.length > 0 ? kinds(has) : [];
  return nearly.length > 0 ? { brands: whole(nearly), older: [], missed: true } : undefined;
}

const BEFORE = new Set("for with without in to at from by on near that which so when moves sells goes".split(" "));
function byWords(asked: Asked, alone: boolean, last: boolean): Hit {
  // "Cereal bowls" are cereal. A bowl by itself is only the toilet's when they say so.
  const served = /\b(?:bowls?|bowlpak)\b/.test(asked.words.join(" ")) && !/\b(?:toilet|clean\w*|scrub\w*|lime|stains?)\b/.test(asked.words.join(" "));
  if (served) {
    const words = asked.words.filter((text) => !/^(?:bowls?|bowlpak)$/.test(text));
    const hit = words.some((text) => !talk(text)) ? byWords({ ...asked, words }, false, false) : asked.words.includes("bowlpak") ? byKind(["cereal"], [], false) : undefined;
    return hit && hit !== NOTHING ? { ...hit, missed: true, close: true } : NOTHING;
  }
  const content = asked.words.filter((text) => !talk(text) || FORMS.has(single(text)) || text === "bar");
  const real = content.filter((text) => !FORMS.has(single(text)));
  const sizes = asked.sizes.filter(({ loose }) => !loose || real.length === 0).map(({ text }) => text);
  const full = byKind(content, sizes, alone) ?? (content.length !== real.length && single(content[content.length - 1] ?? "") !== "bar" ? byKind(real, sizes, alone) : undefined);
  if (full) return full;
  // A breakfast bar is not cereal.
  if (single(content[content.length - 1] ?? "") === "bar") return NOTHING;
  if (real.length === 0) return NOTHING;
  if (NAMES.has(real.join("")) || other(real.join(""))) return NOTHING;

  // "Crackers for soup": what it is comes before what it's for.
  const at = asked.words.findIndex((text, i) => BEFORE.has(text) && asked.words.slice(0, i).some((one) => real.includes(one)));
  if (at > 0) {
    const core = asked.words.slice(0, at).filter((text) => real.includes(text));
    const first = byKind(core, sizes, false) ?? closest(core, sizes);
    if (first) return { ...first, missed: true };
  }
  // "Dish liquid, lemon", "shampoo coconut": the kind came first.
  if (real.length > 1 && KINDS.includes(single(real[0]!)) && !FLAVORS.has(single(real[0]!)) && real.slice(1).every((text) => FLAVORS.has(single(text)) || /^(?:pink|blue|red|green|yellow|white|purple|black)$/.test(text))) {
    const turnedAround = closest([...real.slice(1), real[0]!], sizes);
    if (turnedAround) return turnedAround;
  }
  const some = closest(real, sizes);
  if (some) return some;
  // "Hand sanitizer gallon pump": theirs, but not known to come that way.
  const poured = real.filter((text) => !/^(?:pump|refill|sachet|pouch|pouche|packet|dispenser|cup|spray)s?$/.test(text));
  if (poured.length > 0 && poured.length < real.length) {
    const hit = byKind(poured, [], false);
    if (hit) return { ...hit, missed: true, close: true };
  }

  // The last word may only be half typed: "lipt", "hand so".
  const joined = real.join("");
  const end = real[real.length - 1]!;
  if (last && !THINGS.has(joined) && !PLAINLY.has(joined)) {
    const starting = CARDS.filter(({ tails }) => joined.length > 1 && tails.some((tail) => tail.startsWith(joined)));
    if (starting.length > 0) return { brands: starting.map((card) => ({ card })), older: [], missed: false };
    if (end.length > 2 && !THINGS.has(end) && !PLAINLY.has(end)) {
      for (const kind of KINDS.filter((one) => one.startsWith(end))) {
        const half = byKind([...real.slice(0, -1), kind], sizes, false);
        if (half) return half;
      }
      const past = joined.length > 3 ? PAST.filter(({ asks }) => asks.some((phrase) => run(phrase).startsWith(joined))) : [];
      if (past.length > 0) return { brands: [], older: past, missed: false };
    }
  }
  return NOTHING;
}

/** "Green tea": the last word is something here and the word before it isn't. Another product altogether ("dish soap") doesn't count. */
function closest(words: string[], sizes: string[]): Hit | undefined {
  const said = words.map(single);
  const head = said[said.length - 1];
  if (!head || said.length < 2 || !KINDS.includes(head) || FOODS.has(head)) return undefined;
  const extra = said.slice(0, -1);
  if (extra.some((text) => (THINGS.has(text) && !FLAVORS.has(text) && !KINDS.includes(text)) || (OTHERS.has(text) && !PLAIN.has(text)))) return undefined;
  const all = CARDS.flatMap((card) => card.items.filter(({ words: has }) => has.has(head)).map((one) => ({ card, one, count: extra.filter((text) => one.words.has(text)).length })));
  const most = Math.max(...all.map(({ count }) => count));
  const best = all.filter(({ count }) => count === most);
  if (best.length === 0) return undefined;
  const cards = each(best.map(({ card }) => card));
  void sizes;
  return { brands: cards.map((card) => ({ card, items: best.filter((hit) => hit.card === card).map(({ one }) => one) })), older: [], missed: true, close: true };
}

/** Only what a company they named makes. */
function madeBy(company: string, hit: Hit): Hit {
  const brands = hit.brands.filter(({ card }) => makerOf(card.brand.id) === company);
  const older = hit.older.filter((one) => makerOfOlder(one, one.start) === company);
  return brands.length + older.length > 0 ? { ...hit, brands, older } : NOTHING;
}

function look(asked: Asked, alone: boolean, last: boolean): Hit {
  const { name } = asked;
  if (!name) return byWords(asked, alone, last);
  if ("other" in name) return NOTHING;
  const content = asked.words.filter((text) => !talk(text));
  const company = "principal" in name ? name.principal : "card" in name ? name.company : undefined;
  const own = "card" in name ? inBrand(name, asked) : undefined;
  // "General Mills cereal" is every cereal of theirs here, and "Mars candy" is more than the Mars bar.
  if (company && content.some((text) => !FORMS.has(text)) && content.every((text) => KINDS.includes(single(text)) || CALLED.includes(text) || FORMS.has(single(text)))) {
    const all = madeBy(company, byWords({ words: asked.words, sizes: asked.sizes }, false, last));
    if (!own) return all;
    if ((own.missed || own.past) && !all.missed && !all.close && all.brands.length > 0) return all;
    return own.missed || own.past ? own : { ...own, brands: [...own.brands, ...all.brands.filter(({ card }) => !own.brands.some((one) => one.card === card))] };
  }
  if (company && own?.missed && content.length > 0) {
    // "Ferrero hazelnut spread" is Nutella.
    const all = byWords({ words: asked.words, sizes: asked.sizes }, false, last);
    const theirs = all.missed || all.close ? NOTHING : madeBy(company, all);
    if (theirs.brands.length > 0) return theirs;
  }
  if ("principal" in name) {
    const all = content.length > 0 ? byWords({ words: asked.words, sizes: asked.sizes }, false, last) : NOTHING;
    return !all.missed && !all.close ? madeBy(name.principal, all) : { ...NOTHING, principal: content.length === 0 ? name.principal : undefined };
  }
  if ("aisle" in name && content.length > 0) return byWords({ words: asked.words, sizes: asked.sizes }, false, last);
  if ("aisle" in name && name.amenities) return { brands: CARDS.flatMap((card) => (card.brand.aisle !== "care" ? [] : [{ card, items: card.items.filter(({ words }) => ["shampoo", "conditioner", "soap", "wash", "lotion", "barsoap"].some((text) => words.has(text)) && !words.has("kidshampoo")) }])).filter(({ items }) => items.length > 0), older: [], missed: true, close: true };
  if ("aisle" in name) return { brands: CARDS.filter(({ brand }) => brand.aisle === name.aisle).map((card) => ({ card })), older: [], missed: false };
  if ("card" in name) return inBrand(name, asked);
  const wants = content.map(single);
  const fits = name.past.filter((past) => wants.every((text) => past.words.has(text)) && asked.sizes.every(({ text, loose }) => loose || past.sizes.includes(text)));
  const under = each(name.past.map((past) => past.under));
  return { brands: under.length === 1 && under[0] ? [{ card: cardOf(under[0]) }] : [], older: fits.length > 0 ? fits : name.past, missed: fits.length === 0, past: true };
}

/** Which one of them: "small ones", "plain only". */
const WHICH = new Set("small smaller smallest big bigger biggest large larger largest mini medium regular reg normal plain sensitive scented unscented".split(" "));
const FLAVORED = new Set("mint strawberry apple watermelon mango lychee plum cherry cinnamon lavender cardamom peppermint spearmint rainbow vanilla pineapple".split(" "));
/** "M&M's, plain only", "OMO (the lavender one)": a short piece that names nothing of its own says which of the thing before it. */
function narrowed(things: Asked[]): Asked[] {
  const all: Asked[] = [];
  /** What the pieces are about, and whether it still stands there without one. */
  let about: Asked | undefined;
  let bare = false;
  for (const thing of things) {
    const said = thing.words.filter((text) => !talk(text) || WHICH.has(text)).map(single);
    const card = about?.name && "card" in about.name ? { card: about.name.card } : undefined;
    // "M&M's Peanut" is one of them already.
    if (bare && about) bare = !(about.name && "card" in about.name && about.name.items) && (thing.inside || about.words.every((text) => talk(text) || (card ? card.card.general.has(single(text)) : KINDS.includes(single(text)) && !FLAVORED.has(single(text)))));
    const kind = about && !about.name && about.words.some((text) => KINDS.includes(single(text)));
    const which = thing.words.some((text) => /^(?:only|just|ones?)$/.test(text));
    // "Mars (the milky way one)".
    if (bare && card && thing.name && "card" in thing.name && thing.name.card === card.card && thing.name.items && (thing.inside || which) && about!.words.every((text) => talk(text))) {
      all[all.length - 1] = { ...thing, words: [...about!.words, ...thing.words] };
      bare = false;
      continue;
    }
    const own = said.some((text) => ITSELF.has(text) || (THINGS.has(text) && !FLAVORED.has(text) && !FOODS.has(text) && !LABEL.has(text)));
    if (!about || !(card || kind) || thing.name || said.length === 0 || said.length > 3 || (own && !thing.inside && !(which && card && !inBrand(card, { ...thing, words: said }).missed))) {
      all.push(thing);
      if (thing.name || !thing.inside) [about, bare] = [thing, true];
      continue;
    }
    const whole = card?.card.items.some(({ item }) => wordsIn(item.name).join(" ") === said.join(" "));
    const alone = { ...thing, words: said };
    const fits = card ? !inBrand(card, alone).missed && !inBrand(card, alone).past : Boolean(byKind([...said, ...about.words.filter((text) => !talk(text))], [], false));
    const says = thing.inside || thing.words.some((text) => /^(?:only|just|ones?|kinds?|types?|flavou?r(?:s|ed)?|scent(?:s|ed)?)$/.test(text)) || said.every((text) => WHICH.has(text) || LABEL.has(text) || /^(?:lavender|cardamom)$/.test(text) || (SCENTS.has(text) && !FOODS.has(text)));
    if (!(says || whole || (fits && said.every((text) => FLAVORED.has(text))))) {
      all.push(thing);
      [about, bare] = [thing, true];
      continue;
    }
    // "Lipton, mint, cardamom": each piece is another of them. One that isn't there only says more about the last.
    const last = all[all.length - 1]!;
    if (bare || !fits) all[all.length - 1] = { ...last, words: card ? [...last.words, ...thing.words] : [...thing.words, ...last.words], sizes: [...last.sizes, ...thing.sizes] };
    else all.push({ ...thing, name: card, words: card ? thing.words : [...thing.words, ...about.words] });
    bare = false;
  }
  return all;
}
/** "Best Foods mayonnaise, only the jar", "tea bags, 100 count": a form or a size by itself belongs to what comes before it. */
function joined(things: Asked[]): Asked[] {
  return things.reduce<Asked[]>((all, thing, i) => {
    const before = all[all.length - 1];
    const plain = ({ name, words }: Asked) => !name && words.every((text) => talk(text));
    const narrows = (one: Asked | undefined) => one && plain(one) && (one.sizes.some(({ loose }) => !loose) || one.words.some((text) => FORMS.has(single(text))));
    const kind = before && !before.name && before.words.some((text) => KINDS.includes(single(text)));
    if (!before || !(kind || (before.name && "card" in before.name)) || before.sizes.length > 0 || before.words.some((text) => FORMS.has(single(text))) || !narrows(thing) || narrows(things[i + 1])) return [...all, thing];
    return [...all.slice(0, -1), { ...before, words: [...before.words, ...thing.words], sizes: thing.sizes }];
  }, []);
}
/** Words that name a product by themselves. "Hair" and "gel" only say more about one. */
const ITSELF = new Set("soap shampoo conditioner lotion scrub sanitizer detergent cleaner freshener bodyspray spray candy gum chocolate cereal tea cracker mayonnaise spread mintcandy gummy snack handwash wash jelly candybar barsoap disinfectant mix cup".split(" "));
/** "Soap shampoo lotion": three things with nothing between them. */
function apart(thing: Asked): Asked[] {
  const from = thing.words.findIndex((text) => !talk(text));
  const content = thing.words.slice(from).filter((text) => !talk(text));
  if (thing.name || content.length < 2 || thing.words.slice(from).some((text) => BEFORE.has(text)) || (byKind(content, [], false)?.brands.length ?? 0) > 0) return [thing];
  const parts: string[][] = [];
  let here = 0;
  for (let i = 0; i < content.length; ) {
    let length = Math.min(4, content.length - i);
    const isListed = (words: string[]) => ITSELF.has(single(words[words.length - 1]!)) && (byKind(words, [], false)?.brands.length ?? 0) > 0;
    while (length > 0 && !isListed(content.slice(i, i + length))) length -= 1;
    if (length > 0) here += 1;
    else if (!THINGS.has(content[i]!)) return [thing];
    parts.push(content.slice(i, i + Math.max(1, length)));
    i += Math.max(1, length);
  }
  return here < 2 ? [thing] : parts.map((words, i) => ({ words, sizes: i === parts.length - 1 ? thing.sizes : [] }));
}

/* ---------- the whole line ---------- */

const PRODUCTS = [...BRANDS.flatMap((brand) => [brand.name, ...brand.posted.flatMap((item) => [item.name, fullName(brand, item)])]), ...OLDER.map(({ name }) => name)];
const PRINTED = [...PRODUCTS, ...OTHERS.values()];
const EDIBLE = new Set(CARDS.filter(({ brand }) => brand.aisle === "candy" || brand.aisle === "pantry").flatMap(({ general, items }) => [...general, ...items.flatMap(({ item }) => wordsIn(item.is))]));
const SERVICE = /\b(?:hours?|open|clos(?:e|ed|ing)|deliver\w*|ship\w*|address|located?|location|directions?|warehouse|where are you|accounts?|credit|terms|invoices?|pay(?:ment)?|pick ?-?up|minimums?|jobs?|hiring|careers?|fax|e-?mail|phone|number|sales ?(?:rep|person|man|team)|catalog(?:ue)?|price ?list|returns?|refunds?|damaged|samples?|wholesale|order)\b/i;
/** A display to put up, not a display case or "no display". */
const DISPLAY = /\b(?:(?:(?:free[ -]?)?standing|floor|counter(?:[ -]?top)?|pallet|shelf|end[ -]?cap|shipper|promo(?:tional)?|store|in[ -]store|aisle|check ?out)[ -]+)*(?:displays?|end[ -]?caps?|gondolas?|floor[ -]?stands?)\b(?! ?(?:cases?|cabinets?|cool\w*|fridges?|freezers?|refrig\w*|size|only)\b)/i;
/** "Candy for the end cap" is candy. "A display for candy" is a display. */
const FOR_DISPLAY = /\b(?:for|on) (?:an? |the |our |my |your |new )*(?:[a-z-]+ ){0,2}(?:displays?|end[ -]?caps?|gondolas?)\b/i;
const NO_DISPLAY = /\b(?:no|not|non|without|never|dont|don[’']t|cancel|skip|except|instead of|nothing)\b[^.,;!?\n]{0,40}\b(?:displays?|end ?caps?|gondolas?)\b/i;
/** Nothing else will do, so nothing else is offered. */
/** "No substitutions" and "no display" rule out neither a brand nor a food. */
const NO_SWAP = /\b(?:no|not|without|never|dont|don[’']t|do not)\b[^.,;!?\n]{0,24}\b(?:subs?|substitut\w*|alternativ\w*|replac\w*|equivalents?|swaps?|other brands?|another brand)\b/giu;
const NEVER = "(?:(?:please|pls) )?(?:do not|don[’']?t|never|not to|can[’']?t|cannot|(?:do|does) not want (?:you |u )?to|don[’']?t want (?:you |u )?to)(?: ever| please| you| u)?";
const TO_SWAP = "(?:sub(?:stitute|bing|stituting)?|swap(?:ping)?|switch(?:ing)?|replac(?:e|ing)|exchang(?:e|ing)|chang(?:e|ing)|trad(?:e|ing))(?: out| in)?";
const TILL = "(?=[ ]*(?:[.,;:!?)\\n]|$| (?:please|pls|thanks|thank|tnx|thx)\\b| (?:and|but|just) (?:send|need|just|only|keep)\\b))";
/** A run of words in one part of a line. The period in "St. Ives" doesn't end it. */
const RUN = "(?:\\b(?:St|M\\.Y)\\.|(?!\\b(?:St|M\\.Y)\\.)[^.,;:!?\\n])";
/** "Do not substitute OMO with Persil": they want the first and never the second. "Substitute with Persil" is the second alone. */
const DONT_SWAP = new RegExp(`\\b${NEVER} (${TO_SWAP})(?: (${RUN}*?))? (with|for|by|to) (${RUN}+?)${TILL}`, "gi");
/** "No substitutions such as Persil", "no alternatives like Dentyne", "no substitution of Persil for OMO". */
const NO_SUCH = new RegExp(`\\b(?:no|without|not any|never any|don[’']?t (?:want|send|need)(?: any)?|do not (?:want|send|need|accept)(?: any)?)(?: other)? (?:subs?|substitut\\w*|alternat\\w*|replacements?|swaps?|equivalents?|knock ?offs?)(?: brands?| products?| items?)?,? (such as|like|with|using|including|especially|e\\.?g\\.?|for example|of|from) (${RUN}+?)(?: (?:for|in place of|instead of) (${RUN}+?))?${TILL}`, "gi");
const SUCH_FOR = new RegExp(`\\b((?:no|without|not any|don[’']?t (?:want|send)(?: any)?) (?:subs?|substitut\\w*|alternat\\w*|replacements?|swaps?|equivalents?)) (?:for|to|of) (${RUN}+?),? ((?:such as|like|including|especially) ${RUN}+?)(?= *(?:[.,;:!?\\n]|$))`, "gi");
/** Not one thing here: "anything else", "another brand". */
const ELSE = /^(?:(?:an|any|some) ?(?:thing|other|different)|another|other|others|different|a different|generics?|(?:a )?(?:store|house|off) brand|something|whatever)\b/i;
/** "Too much Dove, Lifebuoy": the next name may be more of the same list, so the no stays open for it. */
const goesOn = (after: string) => /^ *,/.test(after) && goodsOnly((new RegExp(`^[ ,]+(${RUN}+)`).exec(after)?.[1] ?? "").trim());
const noTo = (what: string, after: string) => (goesOn(after) ? ` , no ${what}` : ` , no ${what} , `);
function unswapped(text: string): string {
  const named = (part: string) => tokens(part).flatMap((_, i, list) => nameAt(list, i)?.name ?? []);
  return text
    // "No substitutes for OMO like Persil": what it's for comes first.
    .replace(SUCH_FOR, "$1 $3 for $2")
    .replace(DONT_SWAP, (all, verb: string, first: string | undefined, by: string, second: string, at: number, whole: string) => {
      const rest = `${whole.slice(0, at)} , ${whole.slice(at + all.length)}`;
      const [one, two] = [(first ?? "").replace(/^(?:the|my|our|any|this|that|it|them|out|anything|items?|order) ?/i, "").trim(), second.trim()];
      const here = (part: string) => named(part).some((name) => named(rest).includes(name));
      if (ELSE.test(two)) return one ? (goodsOnly(one) ? ` , ${one} , ` : all) : " , ";
      if (!goodsOnly(two) || (one && !goodsOnly(one))) return all;
      // "Substitute Persil for OMO" is said both ways round, so the one they ordered elsewhere is the one they want.
      if (/^sub/i.test(verb) && /^for$/i.test(by)) return !one ? all : here(two) && !here(one) ? ` , no ${one} , ` : here(one) && !here(two) ? ` , no ${two} , ` : all;
      return `${one && !here(one) ? ` , ${one}` : ""}${noTo(two, whole.slice(at + all.length))}`;
    })
    .replace(NO_SUCH, (all, how: string, other: string, wanted: string | undefined, at: number, whole: string) => (ELSE.test(other) ? " , " : !goodsOnly(other) || (/^(?:of|from)$/i.test(how) && !wanted) ? all : `${wanted && goodsOnly(wanted) ? ` , ${wanted}` : ""}${noTo(other, wanted ? "" : whole.slice(at + all.length))}`));
}
/** Still there after that, with something listed in it: which of the two they mean isn't clear. */
const swapLeft = (text: string) => [...text.matchAll(new RegExp(`\\b${NEVER} ${TO_SWAP}\\b(${RUN}*)`, "gi"))].some(([, after = ""]) => asks(after));
/** More ways to turn something down, on top of the kit's. */
const STOP =
  /\b(?:stop|cancel|remove|replace|swap(?! meet| my (?:delivery|order|pick))|take a hike|fasting|trade(?! shows?\b)|discontinued?|fed up|ax|axe (?=[^.,;]* from\b)|axe the|(?:got|gets|getting) the axe?|scratch|scrap|(?:drop|cut|ditch|lose) (?:the|all|any)|get rid of|pass on|off the (?:table|list|menu)|off[ -]limits|no longer|done with|tired of|sick of|enough of|(?:already|we|i|ive|i[’']ve|we[’']ve) (?:have |got )?(?:plenty|enough)|keep .{2,40} away|away from|leave (?!out\b|off\b|it\b|at\b|them\b|a\b|by\b)|zero|(?<!t )(?<!not )(?<!never )forget|hold off|save for|(?:hard|big|firm|definite|flat) no|so last (?:year|season)|allergic to sell\w*|(?:dogs?|cats?|birds?|rats?) (?:can|could|may|will) (?:eat|have)|chang(?:e|ed|ing) (?:my|our|his|her|their|the) minds?|for (?:the )?(?:others|someone else|somebody else|everyone else)|looks? like (?:we|i) (?:need|want)|(?:is|does|do|did|are|would|will) (?:any ?(?:one|body)|people|customers|folks|kids) (?:even |actually |really |still |ever )?(?:buy|eat|use|want|like|need|drink|touch|ask)\w*|even (?:move|sell|work|matter)s?|just (?:sit|gather|collect)s?|sit(?:s|ting)? (?:there|around|on the shel\w+)|coming out (?:of )?(?:our|my)|up to (?:our|my) (?:ears|necks?|eyeballs|eyes)|burned (?:on|by)|(?:really|honestly|seriously|even) think|stays? (?:on|put|home|there|where|away|behind)|way (?:around|out of|past)|to (?:block|avoid|ban|hide|escape))\b/iu;
const THUMBS_DOWN = /[👎🚫❌🙅🤮🤢✖]|なし|無し|抜き|以外|不要|要らない|いらない|いりません|嫌い|やめ|ダメ|だめ|없이|없는|말고|빼고|안 |싫|不想|不买|不買|别|別|除了/u;
/** A line that starts with an X and no number: a tick, a count left off, or a line crossed out. */
const CROSSED = /(?:^|[\n,;])[ \t]*(?:[-*•] *)?(?:\[ *x *\]|\( *x *\)|x|[✗✘×☒])[ \t]+(?!(?:large|small|tra|mas)\b)\p{L}/iu;
/** "Unwanted: 2 cs Dove", "Damaged: 2 Lysol": what's under that heading is going back, or came already. */
const GOING_BACK = /(?:^|[\n.;])\s*(?:unwanted|over ?stock(?:ed|s)?|surplus|damaged|defective|received|returns?|returned|returning|rejected|refused|expired|recalled|cancel(?:l?ed|lations?)?|not (?:needed|wanted|ordered)|did(?:n[’']?t| not) order|wrong (?:items?|order)|left ?overs?)(?: (?:items?|goods|products?|stock|cases))?\s*(?::|[-–—]\s|\n)/i;
const FOREIGN = /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u;
/** Asking politely, in Japanese, Korean and Chinese. Anything else in another script may be a "no". */
const POLITE = /お願い(?:します|いたします)?|おねがいします|ください|下さい|ありますか|あります|ある|在庫|注文|したい|欲しい|ほしい|です|ですか|こんにちは|ありがとう(?:ございます)?|[がはのをとも個箱本袋か]|주세요|있나요|있어요|주문|안녕하세요|감사합니다|박스|你好|谢谢|謝謝|请问|請問|有|吗|嗎|我要|想要|我想买|箱/gu;
const NO_OTHER = /\b(?:no|not|without|dont|don[’']t|never)\b[^.;!?\n]{0,24}\b(?:sub|subs|substitut\w*|alternativ\w*|replac\w*|equivalents?|swaps?|other brands?|another brand)\b|\bonly\b/i;
/** Kinds and flavors a shopper leaves out without a label in mind: "Mentos, not Mint", "everything except candy". */
const SHOPPED = new Set("original classic jar bottle tube bar squeeze spray mint peppermint spearmint strawberry apple watermelon mango pineapple lychee plum cherry cinnamon lavender cardamom sour candy sweet chocolate gum gummy gummi mintcandy candybar cereal tea cracker biscuit snack pancake mayonnaise mayo spread".split(" "));
/** "No 16 to 20", "no 12 x 1 lb": a count or a case size turned down that no pack here prints. */
const NO_COUNT = /\b(?:no|not|without|except)(?: the| any)? \d+ ?(?:-|–|to|\/|x| ) ?\d+\b/i;
/** What can be in a product or left out of it. Only a name that prints the claim answers it. */
const INSIDE =
  "sugars?|sweeteners?|asukal|azucar|fragrances?|perfumes?|parfum|scents?|smells?|odou?rs?|caffeine|bleach|chlorine|ammonia|dyes?|colou?rants?|(?:artificial |food )?(?:colou?r(?:s|ing)?(?! pref| matter| choice)|flavou?rs|flavou?rings?)|sul(?:f|ph)ates?|sls|sles|parabens?|silicones?|phosph?ates?|phthalates?|triclosan|formaldehyde|alcohol|aluminum|talc|preservatives?|additives?|chemicals?|msg|salt|sodium|fat|trans fat|cholesterol|carbs?|calories?|aspartame|corn syrup|palm oil|gmos?|lactose|toxins?|petroleum|mineral oil|plastics?";
const CLAIMS: [asks: RegExp, prints: RegExp][] = [
  [/\b(?:un|non-?|fragrance-?)scented\b|\bfragrance ?less\b|\bodou?rless\b/i, /unscented|fragrance free/i],
  [/\bdecaf\w*\b|\b(?:un|non-?)caffeinated\b/i, /decaf/i],
  [/\bsugar ?less\b|\bunsweetened\b|\bsugar[ -]?free\b/i, /sugar free|unsweetened/i],
  [/\bsensitive\b/i, /sensitive/i],
  [/\b(?:diabetic\w*|(?:un|non-?)flavou?red|hypo-?allergenic|non-?toxic|bio-?degradable|cruelty[ -]?free|non-?gmo|unsalted|dermatologist\w*|phosphate-?free)\b/i, /$^/],
];
const LACKS = new RegExp(`\\b(?:no|not|non|without|zero|0|minus|less|low(?:er)?|reduced|never|nothing with|instead of|rather than|other than|hate|can[’']?t|won[’']?t|free (?:of|from)|(?:does|do|is|are|has|have)(?:n[’']?t| not)|dont|don[’']t|hold|skip|avoid|avoiding|allergic to|sensitive to|except|walang|wala|sin|munga|ayaw)[ -](?!forget)(?:[a-z’'-]+ ){0,3}?(?:${INSIDE})\\b|\\b(?:${INSIDE})[ -]?(?:free|less)\\b|\\b(?:${INSIDE}) (?:is |are )?(?:not|a no|bad|bother\\w*)\\b`, "i");
/** Whole names that hold one of those words: "Sugar Cookies", "Mildew Remover with Bleach Trigger". */
const HOLDS = PRODUCTS.filter((name) => new RegExp(`\\b(?:${INSIDE})\\b`, "i").test(name)).flatMap((name) => [name, ...(/ free\b/i.test(name) ? [] : [name.replace(/^(?:Betty Crocker|Lysol|Dove) /, "")])]);
const CARRIES = [...HOLDS, ...PRODUCTS.filter((name) => CLAIMS.some(([asks]) => asks.test(name)))];
/** Something that shouldn't be in it: which printed name would say so, and the rest of the line. */
function claimed(line: string): { prints: RegExp; rest: string } | undefined {
  const bare = CARRIES.reduce((text, name) => text.replace(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), " , "), line);
  const claim = CLAIMS.find(([asks]) => asks.test(bare));
  if (claim) return { prints: claim[1], rest: line.replace(claim[0], " ") };
  const lacks = LACKS.exec(bare);
  if (!lacks) return undefined;
  return { prints: /sugar|sweet|asukal|azucar/i.test(lacks[0]) ? /sugar free|unsweetened/i : /$^/, rest: bare.replace(lacks[0], " ") };
}
/** Fruits and scents, which can be inside something whose name doesn't say so. */
const FLAVOR = new Set("lemon lime orange grape banana berry coconut strawberry apple watermelon mango pineapple lychee plum cherry cinnamon lavender cardamom".split(" "));
/** Bags and boxes of more than one fruit, none of them on the name. "No pineapple" leaves these out. */
const ASSORTED = /^(?:Skittles|Starburst|Trix|Trolli|eFrutti|Mentos: Rainbow)\b/;
/** Gum that doesn't say what it tastes of. */
const UNSAID = /^(?:Trident: Original|Dentyne: Ice Arctic)\b/;
/** What may hold a flavor they don't want without saying so. In an order the "no" may be about another line, so a brand named beside a different one stays. */
const mayHold = (all: Asked[]) => {
  const cards = new Set(all.flatMap(({ name }) => (name && "card" in name ? [name.card] : [])));
  const assorted = (card: Card, { item }: Item) => ASSORTED.test(`${card.brand.name}: ${item.name}`);
  const about = [...cards].some((card) => !card.items.every((item) => assorted(card, item)));
  return new Set(
    CARDS.flatMap((card) => {
      const whole = card.items.every((item) => assorted(card, item));
      if (whole && cards.has(card) && about) return [];
      return card.items.filter((item) => assorted(card, item) || (!cards.has(card) && UNSAID.test(`${card.brand.name}: ${item.item.name}`)));
    }),
  );
};
/** "Mentos alternative", "something like Mentos": anything but Mentos. */
const ALTERNATIVE =
  /\b(?:alternat\w*|replace\w*|replacing|substitut\w*|equivalents?|dupes?|knock ?-?offs?|copy-?cats?|competit\w*|rivals?|imitations?|generics?|(?:off|store|house)[ -]brand|(?:similar|comparable|compared|close|closest|akin|equal) to|same as (?!last|before|usual|always|(?:my|our|the) (?:last|usual|previous)|previous|yesterday)|in place of|(?:cheaper|better) than|(?:something|anything|stuff|things?|ones?|products?|items?|brands?|others?|else|cand(?:y|ies)|gum|gumm(?:y|ies)|mints?|chocolates?|tea|cereal|snacks?|crackers?|spread|mayo|mayonnaise|soap|shampoo|conditioner|lotion|detergent|cleaner|spray) like)\b|[a-z]-(?:type|style|like|ish)\b/i;
/** "Lipton or similar", "substitutes ok": still Lipton. */
const EITHER = /\b(?:or|and)\s+(?:an?\s+|any\s+|the\s+)?(?:similar|equivalents?|equal|alternatives?|alternates?|substitutes?|replacements?|generics?)\b(?!\s+(?:to|for|of)\b)|\b(?:substitut\w*|alternatives?|replacements?)\s+(?:is |are )?(?:ok|okay|fine|allowed|accepted|welcome)\b/gi;
/** "Anything but Mentos", "everything except candy". */
const HANDOVER = /\b(?:deliver\w*|pick ?-?up|drop ?-?off|ship(?:ped|ping)?)\b/i;
/** "What do you sell", "menu", "full list": the wall is the answer. */
const BROWSE = /\bwhat(?:s|[’']s| is| are| all| else| other)?\b(?!.*\b(?:cost|price|time|hours?)\b).*\b(?:sell|have|carry|stock|got|offer|supply|distribute|available|flavou?rs?|in stock)\b|\b(?:menu|catalog(?:ue)?|lineup|inventory|everything)\b|\b(?:full|whole|entire|complete|product|brand|item) (?:list|range|selection|lineup)\b|\b(?:list|all) (?:of )?(?:the |your )?(?:brands|products|items|names)\b|^ *(?:brands|products|items|list|selection) *$/i;
const LISTING = new Set("menu catalog catalogue list flavor flavour inventory selection range lineup full whole entire complete everything product brand item".split(" "));
/** A limit: only what's named, and nothing beside it. "Do you only have" isn't one. */
const ONLY = /\bonly\b(?! (?:have|has|carry|sell|stock|got|come|if|when)\b)(?<!\bif only)|\bjust the\b|\bnothing else\b|\bexclusively\b|\bstrictly\b/i;
const EVERYTHING = /\b(?:every|any)(?:thing| ?(?:brand|name|pack|product|item))s?\b|\ball\b/i;
const NEED = /allerg|intoleran|sensitiv|free|diet|halal|kosher|vegan/i;
/** What a food to leave out goes by on these names. */
const GOES_BY = new Map([
  ["nut", ["nut", "peanut", "hazelnut", "almond"]],
  ["tree nut", ["hazelnut", "almond"]],
  ["dairy", ["milk", "butter"]],
]);
const NO_SERVICE =
  /\b(?:no need (?:for|to)|(?:(?:i|we) )?(?:dont|don[’']t|do not) (?:need|want)(?: to)?|no|not|without|skip|minus)\s+(?:an? |any |the |your )?(?:home |same[- ]day |free |special )?(?:deliver(?:y|ies|ed)?|pick ?-?up|shipping|shipped|rush|hurry|(?:further )?delays?|receipts?|invoices?|calls?|calling)(?= *(?:[.,;!?\n]|$|and\b|just\b|but\b|for\b|to\b|please\b|pls\b|needed\b|required\b|necessary\b|thanks\b|today\b|this\b))(?: (?:needed|required|necessary|please|pls))?|\b(?:delivery|pick ?-?up|shipping)(?: is|[’']s)? ?(?:not|isn[’']?t) (?:needed|required|necessary)\b/gi;
/** Something listed is named in it, by brand or by kind. */
const asks = (text: string) => tokens(text).some((token, i, list) => nameAt(list, i) || KINDS.includes(single(word(token))));
const starts = (text: string) => nameAt(tokens(text), 0) !== undefined || KINDS.includes(single(word(tokens(text)[0])));
/** "Keep the Lysol out", "leave Dove out" and "Tide-free", put the way the rest is read. */
/** Nothing in it but names, kinds and the small words between them. */
const goodsOnly = (text: string) => {
  const list = tokens(text);
  if (!starts(text)) return false;
  for (let i = 0; i < list.length; ) {
    const whole = nameAt(list, i);
    const said = word(list[i]);
    if (!whole && said && !KNOWN.has(single(said)) && !LIGHT.has(said) && !FORMS.has(single(said))) return false;
    i += whole?.length ?? 1;
  }
  return true;
};
const NEXT = "(?= *(?:[.,;:!?\\n]|$)| (?:and |but |then |so )?(?:(?:we |i )?(?:just |only )?(?:need|want|keep|add|send|get|bring|give|double|triple)|please|pls|thanks|thank)\\b| (?:but|so|then)\\b)";
const SOME = "((?:\\bSt\\.|[^.,;:!?\\n]){2,60}?)";
const REMOVE = new RegExp(`\\b(?:remove|delete|cancel|scratch|nix|get rid of|(?:take|drop|pull|cut|strike|cross|kick|leave)(?= [^.,;:!?\\n]* (?:off|out|from)\\b)(?! (?:off|out)\\b)) (?:the |my |our |all |any )*${SOME}(?: (?:off|out))?(?: (?:of|from|off|on) (?:my|the|our|this|that|it)(?: [\\w-]+){0,2}?)?${NEXT}`, "gi");
const STOCKED = new RegExp(`\\b(?:(?:we|i|they)(?:[’']?ve)? )?(?:already (?:have|got|has)|(?:have|got) already) (?:some |enough |plenty of |plenty |the |our )*${SOME}(?: in stock| here| left)?${NEXT}`, "gi");
/** "We're good on Dove", "too much Dove here", "hold off on Dove", "zero Dove". */
const ENOUGH = new RegExp(`\\b(?:(?:(?:we|i)(?:[’']?re|[’']?m| are| am|[’']?ve| have)? )?(?:all |already |pretty )?(?:(?:good|set|covered|overstocked|stocked up|maxed out) on|too (?:much|many)|not (?:a )?(?:big )?fans? of|stop(?:ped)? (?:selling|carrying|sending|shipping|stocking))|(?:don[’']?t|do not) bother with|hold off on|hold(?! (?:off|on|up|it|that|this)\\b)(?![^.,;:!?\\n]*\\b(?:for (?:me|us|pick)|until|till)\\b)|lose the|zero|never(?: (?:use|buy|order|sell|need|want|carry|stock))?|(?:please )?drop(?! (?:off|by|ship|\\d))|returning|sending back|no longer (?:need|want|use|carry|sell|buy|order|stock)|(?:nobody|no[ -]?one|none of (?:our|my|the) [\\w-]+) (?:(?:here|ever|really|even) )*(?:buys?|bought|wants?|likes?|eats?|uses?|drinks?|orders?|needs?|touch(?:es)?|asks for)|(?:our |my |the )?(?:customers|people|kids|guests|shoppers) (?:hate|don[’']?t like|won[’']?t buy)) (?:the |my |our |all |any |more )*${SOME}(?: here| left| now| for now| right now| already| on hand| at the moment| anymore| these days| (?:until|till?|[’']til) [^.,;:!?\\n]{2,30}?)?${NEXT}`, "gi");
/** "Dove is a no", "Dove: 0", "Dove didn't sell". */
const REFUSED = new RegExp(`(?<=^|[,.;:!?\\n(] *|\\b(?:and|but) )(?:the |our )?${SOME}(?: (?:is|are) (?:a |an )?(?:hard |definite |firm |absolute )?no(?:[ -]go)?(?: (?:for )?this (?:week|time|order|round|month)| (?:for )?(?:now|today))?| (?:didn[’']?t|did not|doesn[’']?t|does not|never) (?:sell|move)(?: well)?| (?:was|is|got|has been|were) discontinued(?: on our (?:end|side))?|,?(?: is| are|[’']s)? (?:no longer|not) (?:needed|required|wanted|necessary)(?: anymore| now| this (?:time|week|order))?|(?: is| are|[’']s)? (?:(?:way |far |just |a bit |a little )?too (?:expensive|pricey|costly|slow|sweet|strong|big|small|much|high)|out of the question(?! marks?)|not an option|not acceptable|unacceptable)|(?: ?[:=–-] ?| x ?)(?:0|zero)| 0(?: ?(?:cs|cases?|box(?:es)?|packs?))?)(?= *(?:[,.;!?)\\n]|$)| (?:and|but|so)\\b)`, "gi");
/** "Swap Dove for Lifebuoy". */
const SWAPPED = new RegExp(`\\b(?:(?:swap|switch|trade|change)(?: out| from)?|replace) (?:the |my |our )*${SOME} (?:for|to|with) (?=(.{3,}))`, "gi");
/** What follows one of those is wanted when it says so: "add Lifebuoy", "Lifebuoy stays", "3 Lifebuoy", "Lifebuoy please". A bare name after the comma could still be more of the list. */
const ASKED_FOR = /( , no [^,]+ , )[ ,.;:!?-]*(?:(?:and|but|so|then|just) )*(?:(?:please )?(add|double|triple|keep|send|bring|get|order|give (?:us|me)|go ahead with|always|preferably|use|they (?:want|like|love)|we[’']ll (?:take|do)) )?(?:the |my |our )*((?:\bSt\.|[^,.;:!?\n])+?)( stays?| is (?:a |an )?(?:yes|fine|ok|okay|good|go)| instead| this time| please| pls| only)?(?= *(?:[,.;:!?\n]|$))/i;
/** "No mint flavor", "not the lavender scented ones": the word after a flavor changes nothing about the "no". */
const kindly = (text: string) =>
  text.replace(/^\s*(strawberry|mint|watermelon|green apple|apple|mango|lychee|plum|passion fruit|pineapple) flavou?r(?:s|ed)?\s*$/i, "$1 candy").replace(/\b((?:pepper|spear)?mint|strawberry|watermelon|apple|mango|lychee|plum|pineapple|lavender|cinnamon) flavou?r(?:s|ed)? (?=\p{L})/giu, "$1 ")
  .replace(/^[^]*$/, (all) => unkind(all));
const ENDS = new RegExp(`\\b(?:${BRANDS.flatMap(({ posted }) => posted.map(({ name }) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("|")})$`, "i");
const unkind = (text: string) =>
  /\b(?:no|not|nor|w\/ ?o|without|except\w*|but|minus|hold|skip|omit|avoid|never|nothing|none|remove|leave|out|off|other than|rather than|instead|don[’']?t|hate|stop|drop|less|excl\w*|cancel)\b/i.test(text)
    ? text.replace(/([\p{L}’']+)([ -])(?:flavou?r(?:s|ed|ings?)?|scent(?:s|ed)?|smells?|fragrances?|kinds?|types?|variet(?:y|ies)|versions?|(?:flavou?red |scented )?ones?)\b(?! (?:cases?|cs|box(?:es)?|packs?|bags?|bottles?)\b)/giu, (all, before: string, _between: string, at: number, whole: string) => {
        const said = wordsIn(before)[0] ?? "";
        if (FORMS.has(single(said)) || ENDS.test(`${whole.slice(0, at)}${before}`)) return before;
        return said && !talk(said) && (KNOWN.has(said) || FLAVORS.has(said) || SCENTS.has(said) || KINDS.includes(said) || slipped(said)) && !/^(?:scent|fragrance)$/.test(said) ? before : all;
      })
    : text;
/** "We have no more Lysol, please send two cases" asks for it. */
const ranOut = (text: string) => {
  const names: string[] = [];
  // The kit counts words, and "Hershey's" or "St. Ives" is more than one to it.
  const short = text.replace(MARKED, (name) => (names.length < 26 ? `cz${String.fromCharCode(96 + names.push(name))}` : name));
  const read = short.replace(new RegExp(RAN_OUT.source, "gi"), (all) => ` ${all.replace(/^.*\bno (?:more )?|\b(?:is|are|were|was) (?:all |completely |totally )?out$| left$/gi, "")} `);
  return read === short ? text : read.replace(/\bcz([a-z])\b/g, (all, at: string) => names[at.charCodeAt(0) - 97] ?? all);
};
const MARKED = new RegExp(`\\b(?:${BRANDS.map(({ name }) => name).filter((name) => /[^a-z]/i.test(name)).map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[’']/g, "[’']?")).join("|")})(?![\\p{L}’'])`, "giu");
const LONGER = MARKED;
/** "Lipton only. Dove next month": not on this order. The kit counts words, so it's asked with one word for each name. */
function later(text: string): string {
  const names: string[] = [];
  const short = text.replace(LONGER, (name) => (names.length < 26 ? `cz${String.fromCharCode(96 + names.push(name))}` : name));
  const full = (part: string) => part.replace(/\bcz([a-z])\b/g, (all, at: string) => names[at.charCodeAt(0) - 97] ?? all);
  return full(
    putOff(short).reduce((all, put) => {
      const at = all.toLowerCase().indexOf(put);
      const what = put.replace(/^(?:the|maybe|we can do|ill do|well do) /, "").replace(/ (?:later(?: on)?|(?:some )?(?:other|another) (?:time|day)|next \w+)(?: (?:maybe|instead|please|pls|thanks?))?$/, "");
      return at < 0 || !goodsOnly(full(what)) ? all : `${all.slice(0, at)} , no ${what} , ${all.slice(at + put.length)}`;
    }, short),
  );
}
/** "Dove is the one I don't want", "Dove I don't need", "Dove isn't what I want": then what they do want. */
const NOT_THAT = new RegExp(
  `(?<=^|[.,;:!?\\n] *)(${RUN}{2,60}?),? (?:(?:is|are|was|were)(?: just| really)? (?:the (?:one|ones|brand|item|thing|stuff)|something|what|one)(?: that| thing)? (?:i|we)(?: really| just)? (?:don[’']?t|do not|didn[’']?t|never)(?: really| even)? (?:want|need|like|order|use|sell)(?:ed)?|(?:i|we)(?: really| just)? (?:don[’']?t|do not)(?: really| even)? (?:want|need|like|use|sell)|(?:isn[’']?t|is not|aren[’']?t|are not|wasn[’']?t|was not)(?: really| exactly)? (?:what|the (?:one|ones|brand|item|thing)(?: that)?|something|one)(?: that)? (?:i|we)(?:[’']?re| am| are)? (?:want|need|like|order|ordered|asked for|after|looking for|use)(?:ed)?)(?= *(?:[.,;:!?\\n]|$))`,
  "gi",
);
/** What's said about every name before it: "Lysol, Cheerios and Rexona are a no go", "Dove, Suave didn't sell". */
const OF_ALL = /^(.*?[^\s,])\s*(?=\s(?:(?:both|all) )?(?:are|arent|aren[’']t|were|werent|weren[’']t|didnt|didn[’']t|dont|don[’']t|wont|won[’']t|havent|haven[’']t|never|cant|can[’']t|have|both|all|no longer needed|not (?:needed|required|wanted|necessary))\b)/i;
/** Those names are joined by "and" then, so a "no" after the last is about each of them. */
const asOne = (text: string) =>
  text
    .replace(/\bSt\.(?= ?I)/gi, "St")
    .split(/([.;!?\n]+)/)
    .map((said) =>
      said.replace(OF_ALL, (names: string) => {
        const parts = names.split(/(\s*,\s*(?:(?:and|or|&)\s+)?|\s+(?:and|or|&)\s+|\s+[&/]\s+|(?<=\w\w)[&/](?=\w\w))/);
        for (let i = parts.length - 1; i > 0 && goodsOnly(parts[i]!.trim()) && goodsOnly(parts[i - 2]!.trim()); i -= 2) parts[i - 1] = " and ";
        return parts.join("");
      }),
    )
    .join("");
/** "Mint, strawberry and green apple Mentos": the brand at the end is each one's, when it comes in all of them. */
const shared = (text: string) =>
  text.replace(/((?:[\p{L}’'-]+ ){0,8}?)((?:[\p{L}’'-]+(?: [\p{L}’'-]+)?(?:, (?:and |or )?| and | or | & ))+)([\p{L}’'-]+(?: [\p{L}’'-]+)?) (?=([^,.;!?\n]+))/giu, (all, before: string, first: string, last: string, after: string) => {
    const name = nameAt(tokens(after), 0)?.name;
    if (!name || !("card" in name) || name.items || /\b(?:no|not|nor|without|except|but|minus|skip|hold|cancel|drop|other|than)\b/i.test(all)) return all;
    const { card } = name;
    const comes = (one: string) => {
      const words = wordsIn(one);
      return words.length > 0 && words.every((text) => FLAVORS.has(single(text)) || FLAVORED.has(single(text)) || /^(?:green|passion|fruit)$/.test(text)) && !inBrand({ card }, { words, sizes: [] }).missed;
    };
    const parts = first.split(/(, (?:and |or )?| and | or | & )/i);
    // Back from the brand, for as long as each piece is one of its own: "2 cs mint, strawberry Mentos".
    let from = parts.length - 1;
    let lead = "";
    while (comes(last) && from >= 2 && lead === "") {
      const words = parts[from - 2]!.split(" ");
      const at = words.findIndex((_, i) => comes(words.slice(i).join(" ")));
      if (at < 0) break;
      if (at > 0) lead = `${words.slice(0, at).join(" ")} `;
      parts[from - 2] = words.slice(at).join(" ");
      from -= 2;
    }
    if (from === parts.length - 1) return all;
    const mine = parts.slice(from).filter((_, i) => i % 2 === 0 && parts[from + i]).map((one) => `${card.brand.name} ${one}, `);
    return `${before}${parts.slice(0, from).join("")}${lead}${mine.join("")}${last} `;
  });
/** "Dove(no) Lipton(yes)", "Dove=no Lipton=yes": put the way "Dove: no, Lipton: yes" is. */
const answers = (text: string) => (/[=(] *(?:yes|yeah|yep|ok|okay)\b/i.test(text) || /= *(?:no|nope|nah)\b/i.test(text) ? text.replace(/ *(?:=|\() *(yes|yeah|yep|ok|okay|no|nope|nah)\b *\)? *,?(?=\s|[\p{L}\d.;]|$)/giu, ": $1, ").replace(/, *$/, "") : text);
const MANY = "\\d+ ?(?:x|cs|ctns?|cases?|cartons?|box(?:es)?|bx|packs?|pks?|bags?|pcs|pieces?|dozen|doz)?\\b\\.?";
const uncounted = (one: string) => nameAt(tokens(one), 0)?.length === tokens(one).length ? one.trim() : one.replace(new RegExp(`^(?:(?:the|some|any|our|my|a|an|usual) )*(?:${MANY}(?: ?of)? )?(?:(?:the|our|my) )*`, "i"), "").replace(new RegExp(` (?:x ?)?${MANY}$`, "i"), "").trim();
const pieces = (text: string) => text.split(/\s*,\s*(?:(?:and|or|&) )?|\s+(?:and|or|&|\+)\s+/i).map(uncounted).filter(Boolean);
/** Names, kinds and amounts of them, and nothing else. */
const onlyGoods = (text: string) => { const all = pieces(text); return all.length > 0 && all.every(goodsOnly); };
const noneOf = (text: string) => ` , ${pieces(text).map((one) => `no ${one}`).join(", ")} , `;
const TIMES = "(?:time|week|month|order|delivery|year|round)";
const LAST_TIME = new RegExp(`(^|[.;!?\\n] *)(?:(?:hi|hello|hey|so|we|i)\\b[ ,]*)*(?:(?:got|had|ordered|took|did) )?(?:last ${TIMES}[ ,:]+(?:(?:we|i|it was|was)\\b )?(?:(?:got|had|ordered|took|did|was) )?([^.;!?\\n]{2,80}?)|([^.;!?\\n]{2,80}?) last ${TIMES})[ ,.;:–—-]+(?:and |but |so )*(?:this ${TIMES}\\b[ ,:]*(?:(?:we|i)(?:[’']?d| would)? )?(?:(?:just |only )?(?:need|want|like|do|send|get|give (?:us|me)) )?([^.;!?\\n]{2,80}?)|([^.;!?\\n]{2,80}?) this ${TIMES})(?= *(?:[.;!?\\n]|$)| (?:please|pls|thanks)\\b)`, "i");
const NOW_FIRST = new RegExp(`(^|[.;!?\\n] *)this ${TIMES}[ ,:]+([^.;!?\\n]{2,80}?)[ ,.;:–—-]+(?:and |but |not )?last ${TIMES}[ ,:]+(?:(?:we|i|it was|was)\\b )?(?:(?:got|had|ordered|took|did|was) )?([^.;!?\\n]{2,80}?)(?= *(?:[.;!?\\n]|$))`, "i");
/** "Besides M&M's we also need Snickers" is both. */
const BESIDES = /^((?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening)|please|pls|so|and)\b[ ,.!]*)*)(?:besides|beside|aside from|apart from|other than|in addition to|on top of) ([^.;:!?\n]{2,60}?)(?: ?, ?| (?=(?:we|i|can|could|please|pls|also|need|want|send|get|add|give)\b))([^.;!?\n]*\b(?:also|too|as well)\b.*)$/is;
const HAVE_IT = "if (?:(?:(?:you|u|ya|they)(?:[’']?ve)? )?(?:(?:have|got|carry|stock|still have) (?:it|them|any|some|that|those)|(?:have|got|carry) (?:it|them|any) in stock)|(?:(?:it|that)(?:[’']?s| is)?|(?:they|those)(?:[’']?re| are)?)? ?(?:available|in stock|in|there)|possible)";
const IF_NOT = "(?:if not|otherwise|or else|else|if none|if you don[’']?t|failing that)";
/** "Snickers if you have it, if not Twix". */
const SECOND = new RegExp(`(?: ,?${HAVE_IT}[ ,.;]*(?:and |but |or )*(?:${IF_NOT}\\b[ ,]*(?:then )?)|[ ,.;]+(?:and |but |or )*${IF_NOT}\\b[ ,]*(?:then )?)(?:(?:just |please |pls )*(?:send|give|get|bring|do)(?: us| me)? |(?:i|we)(?:[’']?ll| will)? (?:take|want|need|have|do) )?(?=([^.;!?\\n]{2,60}))`, "gi");
/** "Twix if no Snickers". */
const IF_NONE = new RegExp(`([^.,;:!?\\n]{2,60}?),? if (?:(?:you|u|ya|they|there|its|it|cosmos)(?:[’']?s|[’']?re| is| are)? )?(?:(?:do|does)(?:n[’']?t| not) have|(?:have|got|has) no|(?:have )?none of|(?:are |run |ran )?out of|no)(?: any| the| more)* ([^.,;:!?\\n]{2,40}?)(?: left| in stock)?(?= *(?:[.,;!?\\n]|$)| (?:please|pls|thanks)\\b)`, "gi");
const NOT_WITH = /\b(?:do not|don[’']?t) (?:include|send|put|add|bring|pack)(?: us| me)? ([^.,;:!?\n]{2,60}?) with (?:my|our|the|this) (?=([^.,;:!?\n]{2,60}))/gi;
const MISTAKE = /^((?:(?:hi|hello|hey|hafa adai|sorry|so)\b[ ,.!]*)*)(?:(?:(?:you|u)(?: guys)? (?:sent|gave|delivered|brought)(?: us| me)?)|(?:(?:we|i) )?(?:got|received|were sent|was sent)) ([^.,;:!?\n]{2,60}?)[ ,.;]+(?:but |and )?(?:(?:we|i) )?(?:had |actually |really )*(?:wanted|ordered|asked for|needed|meant)(?: to order)? ([^.;!?\n]{2,80}?)(?= *(?:[.;!?\n]|$))/i;
const CAN_WAIT = /(^|[.,;!?\n] *|\b(?:and|but) )([^.,;:!?\n]{2,60}?) can wait(?: (?:until|till?|for|[’']til) [^.,;:!?\n]{2,30}| for now| this time| though)?(?= *(?:[.,;!?\n]|$)| (?:and|but|so)\b)/gi;
/** "Candy if no chocolate" is about what's in it. "Cheerios if no Cinnamon Toast Crunch" isn't. */
const holdsFood = (text: string) => { const list = tokens(text); const whole = nameAt(list, 0); return !(whole?.length === list.length && !("aisle" in whole.name)) && wordsIn(text).some((one) => FOODS.has(one) || FLAVORS.has(one)); };
const ENDING = "(?= *(?:[.,;:!?\\n]|$)| (?:please|pls|thanks|thank you|and|but)\\b)";
const NOT_ASKED = "(?<!\\b(?:not|never|no|dont|don[’']t|cant|can[’']t|cannot|wont|won[’']t|without|nobody|you|u|they|do|did)\\b[^.,;:!?\\n]*)";
const TRADE = "(?:swap|sub|substitute|switch|trade|change)";
/** What a thing comes in. */
const PACKED = "(?:jars?|bottles?|tubes?|cans?|tins?|bags?|box(?:es)?|cartons?|packets?|sachets?|pouch(?:es)?|tubs?|jugs?)";
/** "Dove and OMO, no bags" is about the shopping. */
const NOT_PACKED = new RegExp(`(?!(?<=, *)no bags)\\b(?:no|not|without|minus|except|skip)(?: the| any| in)* (?:glass |plastic |squeeze |spray )?${PACKED}\\b`, "i");
const SAYS_PACK = /\b(?:jar|bottle|tube|bar|stick|spray|bags|single pack|pack)\b/i;
/** "Swap Dove in for the Axe", "swap in Dove for Axe". */
const SWAP_IN = new RegExp(`${NOT_ASKED}\\b${TRADE} (?:in ([^.,;:!?\\n]{2,60}?) (?:for|instead of|in place of)|([^.,;:!?\\n]{2,60}?) in (?:for|instead of|in place of)) ([^.,;:!?\\n]{2,60}?)${ENDING}`, "gi");
/** "Substitute Lipton with Nutella". */
const SWAP_WITH = new RegExp(`${NOT_ASKED}\\b(?:${TRADE}|replace)(?: out)? ([^.,;:!?\\n]{2,60}?) with ([^.,;:!?\\n]{2,60}?)${ENDING}`, "gi");
/** "Mentos, but please do not include mint". */
const LEAVE_OUT = new RegExp(`[ ,;:–—-]*\\b(?:(?:but|and|just|also|please|pls) )*(?:do not|don[’']?t|not to) (?:include|add|send|put(?: in)?|bring|give|pack|ship)(?: us| me)?(?: any| the)? ([^.,;:!?\\n]{2,40}?)${ENDING}`, "gi");
/** "We don't have any more Lysol, can we get 3 cases". */
const NONE_LEFT = /(?<!\b(?:want to|wanna|ever|never|afford to|let us|(?:can|don|let)[’']?t|cannot) )\b(?:(?:we|i)(?:[’']?re| are)? )?(?:(?:do not|don[’']?t|didn[’']?t) have (?:any(?: more)?|more)|have no(?: more)?|got no(?: more)?|(?:(?:all|now) )?(?<!\brun )out of|ran out of|run out of) ([^.,;:!?\n]{2,40}?)(?: left)?[ ,.;!–—-]+(?:and |so )?(?=((?:can|could|please|pls|need|send|get|we|i|want|may)\b[^\n]*))/gi;
const SELLERS = "(?:you|u|ya|y[’']?all|they|cosmos)(?: guys)?";
const HAVE_NOT = `(?:have no|got no|(?:do not|don[’']?t|doesn[’']?t) (?:have|carry|sell|stock|got)(?: any)?)`;
/** "Why is there no Nutella", "you have no Snickers?": a question about something they want. */
const WHY_NONE = new RegExp(`^((?:(?:hi|hello|hey|hafa adai|so)\\b[ ,.!]*)*)(?:(?:why|how come)(?: (?:is|are) there| there(?:[’']?s| is| are)?|(?: do)? ${SELLERS} have| ${SELLERS} got)? (?:no|none of)|(?:why|how come) (?:${SELLERS} ${HAVE_NOT}|(?:do not|don[’']?t|doesn[’']?t) ${SELLERS} (?:have|carry|sell|stock)(?: any)?)|${SELLERS} ${HAVE_NOT}(?=[^?]*\\?))(?: more)? ([^.,;:!?\\n]{2,40}?)(?: anymore| left| in stock| right now| today| this (?:week|time)| here| on (?:the|your) (?:site|list|page))* *[?.!]*$`, "i");
/** "No candy, just Skittles": the second is one of the first. */
const JUST = /(^|[.;!?\n] *|, *)(?:no|not) ([^.,;:!?\n]{2,40}?),? (?:but )?(?:just|only) (?:the )?([^.;:!?\n]{2,60}?)(?= *(?:[.;!?\n]|$)| (?:please|pls|thanks)\b)/i;
/** "Candy with the exception of Mentos", "all the cereals but skip the Trix". */
const EXCEPTING = new RegExp(`[ ,;]*\\b(?:with(?: the)? (?:sole |only )?exceptions? of|aside from|apart from|save for|except for|(?:but|and) (?:please |pls |just |also )*(?:skip|omit|exclude|leave out|leave off|remove|drop|hold|minus|without|except|not?)(?! (?:for|on|off|it|them|that|this)\\b)) (?:the |any )?(?=([^.;:!?\\n]{2,60}))`, "gi");
/** The rows a few plain words bring back, to tell whether one kind of thing holds another. */
const rowsOf = kept((text) => {
  const { kind, brands, posted, asked, older } = readAll(text);
  return /^(?:match|close|older)$/.test(kind) ? new Set([...brands.flatMap(({ id }) => (kind === "older" && !asked.has(id) ? [] : (posted.get(id) ?? []).slice(0, asked.get(id)).map(({ name, size }) => `${id} ${name} ${size}`))), ...older]) : new Set<string>();
});
/** Puts JUST as what they want, when the second really is one of the first. */
const justOne = (all: string, start: string, what: string, want: string, at: number) => {
  const [every, some] = [new Set(pieces(what).flatMap((one) => [...rowsOf(one)])), pieces(want).map(rowsOf)];
  // "No Lysol spray, just the hand soap" is still about Lysol.
  const brand = (text: string) => { const name = nameAt(tokens(text), 0)?.name; return Boolean(name && "card" in name); };
  if (pieces(what).some(brand) && !pieces(want).every(brand)) return all;
  if (every.size === 0 || some.some((rows) => rows.size === 0) || saysNo(want)) return all;
  const wanted = new Set(some.flatMap((rows) => [...rows]));
  const shared = [...wanted].filter((row) => every.has(row)).length;
  // "No mayo, just mayonnaise" says one thing twice. "No tea, just Lipton" names whose.
  const same = wanted.size === every.size && !(pieces(want).every(brand) && !pieces(what).some(brand));
  return shared === 0 || (shared === wanted.size && !same) ? `${start}${at === 0 && start === "" ? "only" : "need"} ${want}` : all;
};
/** The brands in a few plain words, when there's nothing in them but names. */
const namesIn = (text: string) => { const all = pieces(text).map((one) => nameAt(tokens(one), 0)?.name); return onlyGoods(text) && all.every((name) => name && "card" in name) ? all.flatMap((name) => (name && "card" in name ? [name.card.brand.id] : [])) : []; };
const AWAY = "(?:no|not (?:today|now|needed|this (?:time|week|month|round|order)|for (?:now|us)))";
/** "Kinder no, Snickers", "Kinder not today, 2 cs Snickers". Not "Skittles, Kinder not needed, 2 cs Snickers", which may be about both. */
const NAME_NO = new RegExp(`(?<=^|[.;!?\\n] *)([^ .,;:!?\\n][^.,;:!?\\n]{1,39}?) ${AWAY} *([.,;!?\\n]|(?:and|but)\\b) *(?=\\S)`, "gi");
/** "Snickers no Kinder 28 oz", "10 Snickers no Kinder 5 SkyFlakes": what follows the name is about the rest. */
const NO_THEN = /(\bno (?:the |any )?)([^.,;:!?\n\d]{2,40}?) (\d[^.,;:!?\n]*)$/i;
/** "Snickers, not the Kinder ones, those are too big". */
const WHY_NOT = /(\b(?:no|not|without|skip)\b[^.,;!?\n]{2,40}?)(?: ones?)?,? +(?:those|these|they|that|it)(?:[’']?(?:s|re)| is| are| was| were)? (?:way |just |a bit |much )*too [a-z]+(?= *(?:[.;!?\n]|$))/gi;
const DONT_CANCEL = /\b(?:(?:please|pls) )?(?:do not|don[’']?t) (?:cancel|skip|drop|remove|forget|leave (?:out|off)|scratch) (?:the |my |our )?([^.,;:!?\n]{2,40}?)(?= *(?:[.,;!?\n]|$)| (?:please|pls)\b)/gi;
/** What an order says about last time, a second choice or something that can wait, put as what they want now. */
/** "M.Y. Sans" is SkyFlakes twice over, and "sans" is no "without" there. */
const printedName = (text: string) => text.replace(/\bSt\.(?= ?I)/gi, "St").replace(/\b(m\.? ?y\.? san)[’']?s\b/gi, "$1");

const ELSEWHAT = "(?:others?|another|different|else|new|alternatives?|alternates?|options?|instead)";
const ANY_ELSE = new RegExp(`\\b${ELSEWHAT}\\b`, "i");
const CLAUSE = "(?:^|[,.;:!\\n–—-]\\s*|\\s(?=(?:(?:but|and|since|because|as|cause) )?(?:we|i|already)\\b))(?:(?:but|and|so|since|because|as|cause) )?";
const HAS_X = "(?:(?:we|i)(?:[’']?ve|[’']?re| are)? )?(?:(?:already|currently|still|just) )*(?:have|got|use|using|carry|stock|sell|buy)(?: already)? ([^.,;:!?\\n]{2,40}?)(?: (?:already|now|in stock|on hand|here|covered))*";
/** "Mayo, we have jars, need other options": they have those, so it's the rest they're after. */
const HAVE_ELSE = new RegExp(`${CLAUSE}${HAS_X}(?:\\s*[,.;:!\\n–—-]+\\s*(?:(?:but|and|so) )?|\\s+(?=(?:what|any|need|anything)\\b)|\\s+(?:(?:but|so) |and (?=(?:we|i|need|want|looking|any|what)\\b)))(?=\\S)`, "i");
/** "Need other options for mayo, we already have jars", the other way round. */
const ELSE_HAVE = new RegExp(`${CLAUSE}${HAS_X}[ .!]*$`, "i");
/** "We can't use Dove": not a question of stock, so it's a "no". */
const CANT_USE = /(^|[.,;!?\n] *|\b(?:but|and|so|since|because) )(?:(?:we|i|they|our (?:store|shop|hotel|guests?|customers?|staff|restaurant|kitchen))(?: really| just)? )?(?:(?:can[’']?t|cannot|can not|(?:not|aren[’']?t|isn[’']?t) (?:able|allowed) to|unable to) (?:really |ever )?(?:use|have|sell|carry|take|accept|stock)|(?:don[’']?t|do not|won[’']?t|will not) (?:really |ever )?use) (?:any |the )?([^.,;:!?\n]{2,40}?)(?: (?:products?|stuff|items?|brand|here|anymore|any more|at all|right now|in our \w+))*(?= *(?:[.,;!?\n]|$))/gi;
/** "Dove isn't allowed", "bars don't work for us", "no longer using Dove". */
const NOT_ALLOWED = /(^|[.,;!?\n] *|\b(?:but|and|so|since|because) )(?:the )?([^.,;:!?\n]{2,40}?) (?:(?:is|are) not|isn[’']?t|aren[’']?t) (?:allowed|permitted|an option)(?: here| in our \w+)?(?= *(?:[.,;!?\n]|$))/gi;
const DOESNT_WORK = /(^|[.,;!?\n] *|\b(?:but|and|so|since|because) )(?:the )?([^.,;:!?\n]{2,40}?) (?:(?:does|do|will) not|(?:doesn|don|won)[’']?t) work(?: for (?:us|me|our \w+)| here)?(?= *(?:[.,;!?\n]|$))/gi;
const NO_LONGER = /(^|[.,;!?\n] *|\b(?:but|and|so|since|because) )(?:(?:we|i)(?:[’']?re|[’']?m| are| am)? )?no longer (?:us(?:e|ing)|sell(?:ing)?|carry(?:ing)?|want(?:ing)?) (?:any |the )?([^.,;:!?\n]{2,40}?)(?= *(?:[.,;!?\n]|$))/gi;
const PREFERRED = /(^|[.,;!?\n] *|\b(?:and|but) )([^.,;:!?\n]{2,40}?) (?:is |are |would be |strongly |highly )*(?:preferred|prefered|preferable|preferably|if possible)(?= *(?:[.,;!?\n]|$)| (?:please|pls)\b)/i;
const PREFER = /(^|[.,;!?\n] *|\b(?:and|but) |\s)(?:(?:i|we)(?:[’']?d| would)? )?(?:prefer(?:ably|red|ring)?|ideally)(?: the)? ([^.,;:!?\n]{2,40}?)(?= *(?:[.,;!?\n]|$)| (?:please|pls)\b)/i;
/** What most of a brand's packs are, when somebody else here has it too. */
const KIND_OF = kept((id) => ["soap", "shampoo", "deodorant", "body wash", "lotion", "scrub", "petroleum jelly", "body spray", "conditioner", "detergent", "fabric softener", "dish soap", "air freshener", "cleaner", "cereal", "crackers", "tea", "gum", "gummies", "candy"].find((kind) => { const cards = byWords({ words: wordsIn(kind), sizes: [] }, false, true).brands.map(({ card }) => card.brand.id); return cards.includes(id) && cards.length > 1; }) ?? "");
const someOf = (text: string) => text.replace(/^(?:(?:the|some|your|our|all|those|these|enough|plenty of|lots of) )+/i, "");
const goodsOrKind = (text: string) => !/\d/.test(text) && pieces(text).length > 0 && pieces(text).every((one) => goodsOnly(one) || wordsIn(one).every((word) => FLAVORS.has(word) || FLAVORED.has(word) || FORMS.has(word) || KNOWN.has(word)));
/** The same words without the "other", which would only be read as part of a name. */
const noOther = (text: string) => text.replace(new RegExp(`\\b(?:${ELSEWHAT} )+(?:options?|flavou?rs?|sizes?|kinds?|types?|things?|ones?|products?|items?|choices?|brands?|scents?|variet(?:y|ies)|stuff|packs?|packaging|formats?|containers?)\\b`, "gi"), " ").replace(new RegExp(ANY_ELSE, "gi"), " ").replace(/\b(?:any|some)thing\b/gi, " ").replace(/\b(?:what(?:[’']?s| is| are)?|is|are) +(?:there|available)\b(?: (?:for|in))?/gi, " ").replace(/[^\S\n]+/g, " ").trim();
/** What they have or can't use, as a "no" beside what they're after. With nothing else named, that's the rest of its kind. */
function restOf(what: string, others: string): string | undefined {
  const all = pieces(what);
  const names = all.map((one) => nameAt(tokens(one), 0));
  const no = all.map((one) => `no ${one}`).join(", ");
  const [first] = names;
  if (first && names.length === 1 && "card" in first.name && !first.name.items && first.length < tokens(what).length) {
    // "We have Dove bars, anything else": the rest of Dove.
    const more = tokens(what).slice(first.length).map((token) => word(token)).join(" ");
    const [inside] = tokens(others).flatMap((_, i, list) => nameAt(list, i)?.name ?? []);
    const theirs = byWords({ words: wordsIn(others), sizes: [] }, false, true).brands;
    // Nobody else has mayonnaise, so it's the rest of Best Foods as well.
    if (!asks(others) || inside === first.name || (!inside && theirs.length === 1 && theirs[0]!.card === first.name.card)) return `${first.name.card.brand.name}, no ${more}`;
  }
  // "We have mayo jars, anything else": mayonnaise some other way.
  const [, kind = "", form = ""] = /^(.+) (\S+)$/.exec(what) ?? [];
  if (!first && all.length === 1 && !asks(others) && asks(kind) && FORMS.has(single(run(form)))) return `${kind}, no ${form}`;
  if (asks(others)) return `${others.replace(/[ ,.;:–—-]+$/, "")}, ${no}`;
  const kinds = each(names.flatMap((name) => (name && "card" in name.name ? [KIND_OF(name.name.card.brand.id)] : [""])));
  return kinds.length > 0 && kinds.every(Boolean) ? `${kinds.join(", ")}, ${no}` : undefined;
}
/** Ways of saying "no" or "rather" without the word, put plainly before anything reads them, the last check included. */
function restated(typed: string): string {
  let text = typed;
  if (ANY_ELSE.test(text) || /\banything\b/i.test(text)) {
    const have = HAVE_ELSE.exec(text);
    const after = have && ANY_ELSE.test(text.slice(have.index + have[0].length)) ? have : undefined;
    const before = after ? undefined : ELSE_HAVE.exec(text);
    const hit = after ?? (before && ANY_ELSE.test(text.slice(0, before.index)) && /\b(?:we|i|already)\b/i.test(before[0]) ? before : undefined);
    const what = someOf(hit?.[1] ?? "").trim();
    // "We sell Skittles, any other flavors" is after more Skittles.
    const itsOwn = hit && namesIn(what).length > 0 && /\b(?:other|different|another|new|more) (?:sizes?|flavou?rs?|scents?|packs?|kinds?|types?|variet(?:y|ies))\b/i.test(text);
    if (hit && what && !itsOwn && goodsOrKind(what) && !/\b(?:you|u|ya|they|cosmos|not|never|to)\s*$/i.test(text.slice(0, hit.index))) {
      const [head, rest] = [text.slice(0, hit.index), noOther(text.slice(hit.index + hit[0].length))];
      const said = after ? restOf(what, asks(rest) && !asks(head) ? rest : asks(head) ? `${head}` : "") : restOf(what, noOther(head));
      if (said) text = after && asks(head) && asks(rest) ? `${said}, ${rest}` : said;
    }
  }
  // "Is there no more Skittles?" asks for them, and "drop the Dove to 2 cases" still wants two.
  text = text.replace(/(?<!\b(?:why|how come) )\b(?:is|are) there no (?:more )?(?=[^\s,.;!?])/gi, "need ").replace(/\b(?:drop|cut|lower|reduce|change|bring)(?: down)? (?:the |my |our )?([^,;.!?\n]{2,40}?) (?:down )?to (?=\d)/gi, (all, what: string) => (goodsOnly(what) || other(what) !== undefined ? `need ${what} ` : all));
  const before = text;
  const cant = (all: string, start: string, what: string, at: number, whole: string) => {
    if (!(onlyGoods(what) || goodsOrKind(what)) || (/\d/.test(what) && namesIn(what).length === 0)) return all;
    const [head, rest] = [whole.slice(0, at), noOther(whole.slice(at + all.length))];
    if (asks(`${head} , ${rest}`)) return ` , no ${pieces(what).join(", no ")} ,`;
    const said = onlyGoods(what) ? restOf(what, "") : undefined;
    return said ? `${start}${said}` : all;
  };
  for (const way of [CANT_USE, NOT_ALLOWED, DOESNT_WORK, NO_LONGER]) text = text.replace(way, cant);
  if (text !== before) text = noOther(text);
  if (/\b(?:no|not|without|except|minus|skip)\b/i.test(text))
    for (const liked of [PREFERRED, PREFER]) {
      const hit = liked.exec(text);
      const others = hit && `${text.slice(0, hit.index)}${text.slice(hit.index + hit[0].length)}`.replace(/^[ ,.;]+/, "");
      const diet = others ? dietRequest(others, { names: PRODUCTS, isFood: (one) => EDIBLE.has(one) }) : undefined;
      // "Candy without peanuts, Snickers preferred" is still one for Cosmos.
      if (diet && (diet.kind !== "avoid" || !diet.foods.every((food) => wordsIn(food).every((one) => SHOPPED.has(one))))) return text;
      if (hit && others && namesIn(hit[2]!).length > 0) return `need ${hit[2]!.trim()}, ${others}`;
    }
  return text;
}
function wanted(whole: string): string {
  // "Soap except Dove or any other bar soap": the kit carries the "no" past the "or". It also reads "out of space for Axe", "my other guy brings the Axe" and "(x Axe)".
  const said = /\bor any|\bout of (?:[a-z]+ )?(?:space|room) for\b|\b(?:my|our) other [a-z]+\b|\(x /i.test(whole) ? spellNo(whole.toLowerCase().replace(/\(x (?=m ?&|st\b)/g, "(no ")) : whole;
  const typed = restated(printedName(said));
  const last = LAST_TIME.exec(typed);
  const before = last?.[2] ?? last?.[3] ?? "";
  const now = last?.[4] ?? last?.[5] ?? "";
  const same = /\b(?:same|again|repeat|more|another|usual)\b/i.test(typed);
  const both = pieces(now).map(key);
  return (last && !same && onlyGoods(before) && asks(now) ? `${typed.slice(0, last.index)}${last[1]}${now}${noneOf(before).split(",").filter((one) => !both.includes(key(one.replace(/^ *no /, "")))).join(",")}${typed.slice(last.index + last[0].length)}` : typed)
    .replace(DONT_CANCEL, (all, what: string) => (namesIn(what).length > 0 ? `need ${what}` : all))
    .replace(WHY_NOT, "$1")
    .replace(NAME_NO, (all, what: string, end: string, at: number, whole: string) => {
      // "Lysol no, spray" may be "Lysol, no spray", so the next thing has to be a brand.
      const rest = whole.slice(at + all.length);
      if (new RegExp(`^[^.;!?\\n]* ${AWAY} *(?:[.,;!?\\n]|$)`, "i").test(rest)) return all;
      const [next = ""] = rest.replace(/^(?:(?:and|but|just|only|we|i|need|want|send|get|please|pls)\b *)*/i, "").split(/[.,;!?\n]| (?:no|not|without)\b/);
      return namesIn(what).length > 0 && namesIn(next).length > 0 ? `no ${what}${/\w/.test(end) ? "," : end} need ` : all;
    })
    .replace(NO_THEN, (all, no: string, what: string, rest: string, at: number, whole: string) => {
      const [out, before] = [namesIn(what), namesIn(whole.slice(0, at).replace(/[ ,]+$/, ""))];
      if (out.length === 0 || before.length === 0 || before.some((id) => out.includes(id))) return all;
      return namesIn(rest).length > 0 ? `${no}${what}, need ${rest}` : new RegExp(`^${MANY}$`, "i").test(rest) || /^\d[\d.]* ?-?(?:fl )?(?:oz|ounces?|g|grams?|kg|lbs?|ml|l|ct|count|pk|packs?|pcs?)$/i.test(rest) ? `${no}${what}` : all;
    })
    // "We run a mini mart": who's asking, and no Mini Burger.
    .replace(/\bmini[ -]?marts?\b/gi, "store")
    // "We don't have time to call", "don't have a PO yet".
    .replace(/(?:^|[ ,.;]*\b)(?:(?:sorry|we|i|but|and|so)[ ,]+)*(?:do not|don[’']?t|didn[’']?t|haven[’']?t|have not) (?:have |got |had )?(?:the |any |much |a lot of )?time(?: (?:to|for) [^,.;!?\n]{2,30}| (?:today|now|right now))?(?= *(?:[,.;!?\n]|$))/gi, " , ")
    .replace(/(?:^|[ ,.;]*\b)(?:(?:sorry|we|i|but|and|so)[ ,]+)*(?:do not|don[’']?t|haven[’']?t|have not|no) (?:have |got |gotten )?(?:a |an |the |any |our |my )?(?:p\.?o\.?|purchase order|po number|po #|account(?: number)?|quote)(?: number)?(?: (?:yet|ready|right now|now))*(?= *(?:[,.;!?\n]|$))/gi, " , ")
    .replace(/\bquoting (?=\d|(?:a |some )?(?:case|box))/gi, "quote ")
    .replace(/\bfresh (?=(?:[a-z]+ ){0,2}gumm(?:y|ies)\b)/gi, "")
    // "Rather not have Dove", "Dove -bar".
    .replace(/\b(?:(?:i|we)(?:[’']?d| would)? |would )?(?:prefer|rather) not (?:(?:to )?(?:have|get|take|use|buy|order|see|do) )?(?:any |the )?/gi, "no ")
    .replace(/(?<=\S) [-–—−](?=([\p{L}][^.,;:!?\n]{1,30}))/gu, (all, after: string, at: number, whole: string) => { const [first = ""] = wordsIn(after); return asks(whole.slice(0, at)) && (starts(after) || FLAVORS.has(first) || FORMS.has(first) || KNOWN.has(first)) ? ", no " : all; })
    .replace(new RegExp(`\\b(no|not|without|minus|except) (?:the |any |for )?kid(?:s|[’']s|s[’'])?(?: ones?| stuff| line| kinds?| types?)?${ENDING}`, "gi"), "$1 kids shampoo")
    // "Mayonnaise, not in jars".
    .replace(new RegExp(`\\b(?:not|nothing|never|none) (?:(?:that )?comes? )?in (?:a |the |any )?(?=(?:glass |plastic |squeeze )?${PACKED}\\b)`, "gi"), "no ")
    // "Not caffeinated" is what "no caffeine" says.
    .replace(/\b(no|not|non|isn[’']?t|aren[’']?t)(?: too| very| so)? (caffeinated|salted|sweetened|scented|perfumed|flavou?red)\b/gi, (_, no: string, how: string) => `${no} ${{ c: "caffeine", s: /^sa/i.test(how) ? "salt" : /^sw/i.test(how) ? "sugar" : "scent", p: "perfume", f: "flavoring" }[how[0]!.toLowerCase()]}`)
    .replace(WHY_NONE, (all, hello: string, what: string) => (onlyGoods(what) ? `${hello}${what}?` : all))
    .replace(SWAP_IN, (all, one: string | undefined, two: string | undefined, what: string) => (starts(uncounted(one ?? two ?? "")) && onlyGoods(what) ? ` , need ${one ?? two}${noneOf(what)}` : all))
    .replace(SWAP_WITH, (all, what: string, want: string) => (starts(uncounted(want)) && onlyGoods(what) ? ` , need ${want}${noneOf(what)}` : all))
    .replace(NONE_LEFT, (all, what: string, rest: string) => (onlyGoods(what) && !asks(rest) && !wordsIn(rest).some((text) => !talk(text) && (THINGS.has(text) || FOODS.has(text))) && /\d|\b(?:more|some|again|another|re-?stock|re-?order|send|get|order|need)\b/i.test(rest) && !/\b(?:no|not|never|\w+n[’']t|dont)\b/i.test(rest) ? `need ${what}, ` : all))
    .replace(LEAVE_OUT, (all, what: string, at: number, whole: string) => ((onlyGoods(what) || wordsIn(what).every((text) => FLAVORS.has(single(text)) || FLAVORED.has(single(text)) || FORMS.has(single(text)) || KNOWN.has(single(text)))) && asks(`${whole.slice(0, at)} , ${whole.slice(at + all.length)}`) ? `${at > 0 ? ", " : ""}no ${what}` : all))
    .replace(EXCEPTING, (all, after: string, at: number, whole: string) => (starts(after) && asks(whole.slice(0, at)) && !saysNo(whole.slice(0, at)) && !/\b(?:need|want|send|add)\b/i.test(after) ? " except " : /^[ ,;]*(?:with|aside|apart|save)/i.test(all) && at === 0 && starts(after) ? "except " : all))
    .replace(JUST, justOne)
    .replace(new RegExp(`\\b(?:(?:we|i)(?:[’']?re| are|[’']?m| am) )?(?:returning|sending back) ([^.,;:!?\\n]{2,60}?)(?= *[.,;!\\n])`, "gi"), (all, what: string, at: number, whole: string) => (onlyGoods(what) && asks(`${whole.slice(0, at)} , ${whole.slice(at + all.length)}`) ? noneOf(what) : all))
    // "Lysol no spray and OMO no lavender": the next brand starts a line of its own when it has a "no" of its own.
    .replace(/(\b(?:no|not|without|minus|except) [^.,;:!?\n]{2,30}?) and (?=([^.,;:!?\n]{2,30}?) (?:no|not|without|minus|except|only)\b)/gi, (all, before: string, after: string) => { const whole = nameAt(tokens(uncounted(after)), 0); return whole && "card" in whole.name && !nameAt(tokens(before.replace(/^\S+ /, "")), 0) ? `${before}, need ` : all; })
    // "Dove please, don't be late", "Dove, never frozen".
    .replace(/[ ,.;]*\b(?:and |but )?(?:please )?(?:do not|don[’']?t) be (?:too )?(?:late|long)\b/gi, " , ")
    .replace(/[ ,.;]*\b(?:fresh,? )?(?:never|not) (?:been )?frozen\b/gi, " , ")
    .replace(/\b(need|want|get|send|give me|gimme|like) sum (?=\S)/gi, "$1 some ")
    .replace(/\b4 (?:da|the) (?=weekend|week|party|fiesta|store|shop|bar|kids)/gi, "for the ")
    .replace(BESIDES, (all, hello: string, what: string, rest: string) => (onlyGoods(what) && asks(rest) && /\b(?:need|want|like|send|get|give|order|add|bring|take|use|have some|have a)\b/i.test(rest) && !/\b(?:what|which|too (?:much|many)|enough|plenty|out of|stop|hold|skip|cancel|drop|remove|already|still|got|any\w*|else|no|not|never|without|except|(?:do|ca|wo|did|does|is|are)n[’']?t)\b/i.test(rest) ? `${hello}${what}, ${rest.replace(/,? \b(?:also|too|as well)\b/gi, "").replace(/^also /i, "")}` : all))
    .replace(SECOND, (all, after: string, at: number, whole: string) => (asks(whole.slice(0, at)) && starts(uncounted(after)) ? ", need " : all))
    .replace(IF_NONE, (all, want: string, none: string) => (onlyGoods(want.replace(/^ *(?:or|then|and|but) /i, "")) && onlyGoods(none) && !pieces(none).some(holdsFood) ? `${want}, need ${none}` : all))
    .replace(NOT_WITH, (all, what: string, mine: string) => (onlyGoods(what) && starts(uncounted(mine)) ? ` , no ${what} , need ` : all))
    // "Twix 4 / Snickers 4 / M&M's 0".
    .replace(/^[^\n]*\s\/\s[^\n]*$/gm, (line) => { const all = line.split(/\s+\/\s+/); return /\d/.test(line) && all.every((one) => goodsOnly(uncounted(one))) ? all.join(", ") : line; })
    // "Got Dove, wanted Lipton", "you sent Dove, we ordered Lipton".
    .replace(MISTAKE, (all, hello: string, what: string, want: string) => (onlyGoods(what) && starts(uncounted(want)) ? `${hello}need ${want}${noneOf(what)}` : all))
    // "We don't want to run out of Dove", "not a huge order, just 2 cs Dove".
    .replace(/\b(?:(?:we|i) )?(?:(?:do not|don[’']?t|never) (?:ever )?(?:want to|wanna)|(?:can[’']?t|cannot)(?: afford to)?|(?:please |pls )?(?:do not|don[’']?t|never) let (?:us|me)) run out of (?=(?:the |our )?([^.,;:!?\n]{2,60}))/gi, (all, what: string) => (starts(uncounted(what)) ? "need " : all))
    .replace(/[ ,.;]*\b(?:it[’']?s |this is )?not (?:a |an )?(?:very |too |super |that |so )?(?:huge|big|large|major)(?: of an?)? order\b[ ,.;]*(?:just |but )?/gi, " , ")
    .replace(/\b(?:do not|don[’']?t|didn[’']?t|did not) have (?:any )?(?:more )?(?!(?:\w+ )?(?:rooms?|space|shelf|money|budget|use|need|time)\b)(?=([^.,;:!?\n]{2,40}?) left\b)/gi, (all, what: string) => (onlyGoods(what) ? "have no " : all))
    // "No problem if you're out of Dove, 2 cs Lipton is fine".
    .replace(/\b(?:no (?:problem|worries|big deal|biggie)|(?:it[’']?s )?(?:ok|okay|fine)) if (?:(?:you|u|ya|they|cosmos|it)(?:[’']?re|[’']?s| are| is)? )?(?:all )?out(?: of)? ([^.,;:!?\n]{2,40})/gi, (all, what: string) => (onlyGoods(what) ? noneOf(what) : all))
    .replace(/\banother ([\p{L}’'-]+(?: [\p{L}’'-]+)?) (?=(?:than|then) )/giu, "other $1 ")
    // "Anything but strawberry candy" is candy, and none of it strawberry.
    .replace(/\b(?:any(?:thing)?|every(?:thing)?|all) (?:but|except)(?: for)? (?:the )?([\p{L}]+) ([\p{L}]+)(?= *(?:[.,;!?\n]|$)| (?:please|pls|thanks)\b)/giu, (all, flavor: string, kind: string) => ((FLAVORS.has(single(flavor)) || FLAVORED.has(single(flavor)) || flavor === "chocolate") && KINDS.includes(single(kind)) && !FLAVORS.has(single(kind)) ? `${kind} except ${flavor}` : all))
    // "Air freshener, any scent but lavender".
    .replace(/[ ,;:–-]*\b(?:in )?(?:any|all|every)(?: of)?(?: the)?(?: other)? (?:scents?|flavou?rs?|kinds?|types?|smells?|fragrances?|variet(?:y|ies)) (?:but|except|besides|other than|(?:just |but )?not)(?: for)? (?:the )?(?=\S)/gi, " except ")
    .replace(new RegExp(`(?<=\\b${MANY}) (?:ea|each)\\b\\.?(?= *(?:[,.;!?\\n]|$))`, "gi"), "")
    // "Dove no Suave plus Lipton".
    .replace(/\b(no|not|without|except|minus) ([^.,;:!?\n]{2,40}?),? plus (?=([^.;!?\n]{2,60}))/gi, (all, no: string, what: string, after: string) => (onlyGoods(what) && starts(uncounted(after)) ? `${no} ${what}, need ` : all))
    // "Hold off on Dove, Axe til Friday" is both of them.
    .replace(/\bhold off on ([^.;:!?\n]{2,60}?) (?:until|till?|[’']til) [^.,;:!?\n]{2,30}/gi, (all, what: string) => (onlyGoods(what) ? noneOf(what) : all))
    // "This week Dove. Last week Axe".
    .replace(NOW_FIRST, (all, start: string, now: string, before: string) => (!same && onlyGoods(before) && asks(now) ? `${start}${now}${noneOf(before)}` : all))
    // "OMO 0", and nothing else.
    .replace(/^ *([^,;\n]{2,60}?)(?: ?[:=–-] ?| x ?| )(?:0|zero)(?: ?(?:cs|cases?|box(?:es)?|packs?))?(?: (?:please|pls|thanks))?[ .!]*$/i, (all, what: string) => (onlyGoods(what) ? `no ${what}` : all))
    // "2 cs Dove, 0 Lipton".
    .replace(/(^|[,;\n] *)0 ([^.,;:!?\n]{2,40})(?= *(?:[,;\n]|$))/g, (all, start: string, what: string, at: number, whole: string) => (goodsOnly(uncounted(what)) && asks(`${whole.slice(0, at)} , ${whole.slice(at + all.length)}`) ? `${start}no ${uncounted(what)}` : all))
    .replace(/\b(?:all|every)(?: of)?(?: (?:the|your))? ([^.,;:!?\n]{2,40}?) but (?:not|no) (?=(.{3,}))/gi, (all, what: string, after: string) => (onlyGoods(what) && starts(uncounted(after)) ? `${what} except ` : all))
    // "Suave shampoo 3 cs, TRESemmé can wait". "Lipton, Dove can wait" may be about both.
    .replace(CAN_WAIT, (all, start: string, what: string, at: number, whole: string) => {
      const said = whole.slice(0, at);
      const beside = said.split(/[,.;!?\n]/).pop()!;
      return onlyGoods(what) && asks(`${said} , ${whole.slice(at + all.length)}`) && (!asks(said) || /\d|\b(?:need|want|send|get|give|order)\b/i.test(beside) || /[.;!?\n]/.test(start)) ? `${start.trim() === "," ? " " : start}${noneOf(what)}` : all;
    });
}
/** The ways an order says what to leave out, put as a plain "no" before anything else reads it. */
function leftOut(typed: string): string {
  const text = later(kindly(unswapped(asOne(ranOut(shared(answers(wanted(typed))))))));
  const others = (all: string, at: number, whole: string) => `${whole.slice(0, at)} , ${whole.slice(at + all.length)}`;
  const refuse = (all: string, what: string, at: number, whole: string) => (goodsOnly(what) && asks(others(all, at, whole)) ? noTo(what, whole.slice(at + all.length)) : all);
  const answered = (all: string, what: string, at: number, whole: string) => (goodsOnly(what) && asks(others(all, at, whole)) ? ` , no ${what} , ` : all);
  const line = text
    .replace(/\bw\/ ?o(?:ut)?\b/gi, "without")
    .replace(/\bno (?:thanks?|thank you) (?:on|to|for) (?:the |any )?([^.,;!?\n]{2,40})/gi, answered)
    .replace(/\b(all|every|any)((?: [\p{L}’'-]+){1,4}?) but (?=(.{3,}))/giu, (all, every: string, kind: string, after: string) => (starts(after) && (asks(kind) || /\b(?:brand|name|item|product|thing)s?\b/i.test(kind)) ? `${every}${kind} except ` : all))
    .replace(/\b(gum\b[^.;\n]*\b(?:no|not|except|without|but)) (?:the )?(?:5|five)(?= *(?:[.,;!?\n]|$)| (?:please|pls|thanks)\b)/gi, "$1 5 gum")
    // "Cereal, not the ones with chocolate", "candy, nothing from Mars".
    .replace(/[ ,;:-]*\b(?:but |and |just )*(?:not|no|nothing|none of) (?:(?:the|any|those) )?(?:(?:ones?|kinds?|types?|brands?|stuff|things?) )?(?:with|from|by|(?:that|which) (?:have|has|contains?|are|is|come from|say)|made (?:by|with)|containing) (?:any |the )?(?=(.{3,}))/gi, (all, after: string, at: number, whole: string) => (asks(whole.slice(0, at)) && (starts(after) || FLAVORS.has(single(word(tokens(after)[0]))) || FOODS.has(single(word(tokens(after)[0])))) ? " except " : all))
    .replace(/\bnothing (?:else )?(?:but|except|besides|other than) (?=(.*))/gi, (all, after: string) => (starts(after) ? "only " : all))
    .replace(/\b(?:definitely|absolutely|certainly|really|seriously|positively) (?=(?:no|not|without)\b)/gi, "")
    // "Trix + Dove - Nutella": once there's a plus, a dash takes away.
    .replace(/(\+[^.;!?\n]*?) [-–—] ?(?=(.{3,}))/g, (all, before: string, after: string) => (starts(after) ? `${before} , no ` : all))
    .replace(/\bother ([\p{L}’'-]+(?: [\p{L}’'-]+)?) (?:than|then) (?=(.{3,}))/giu, (all, kind: string, after: string) => (asks(kind) && starts(after) ? `${kind} , no ` : all))
    // "Dove (skip), Lipton".
    .replace(/([^,;:.!?\n()]+?) *\( *(?:(?:please|pls) )?(?:skip|hold|cancel(?:led)?|remove|delete|drop|pass|none|no|out|not needed|not (?:today|now|this (?:time|week|order)))(?: (?:this|that|it|for now|today|please|pls)(?: one)?)* *\)/gi, (all, what: string) => (goodsOnly(what) ? ` , no ${what.trim()} , ` : all))
    .replace(NOT_THAT, answered)
    // "Dove (not bars) and Lipton": the brackets are about Dove, and end there.
    .replace(/([^,;:.!?\n()]+?) *\( *(?:but )?(?:no|not|without|minus|except)(?: the| any)? ([^()]{2,40}?)(?: ones?| kinds?)? *\)/gi, (all, before: string, not: string) => {
      const list = tokens(before);
      const at = list.findIndex((_, i) => nameAt(list, i));
      const name = at < 0 ? undefined : nameAt(list, at)!.name;
      if ((!name && !KINDS.some((kind) => wordsIn(before).map(single).includes(kind))) || (name && "other" in name)) return `${before} , `;
      return name && "card" in name && partOf(name, wordsIn(not).map(single)) ? `${before}, no ${not} ${name.card.brand.name} , ` : all;
    })
    .replace(/\bin place of (?=(.{3,}))/gi, (all, after: string, at: number, whole: string) => (starts(after) && asks(whole.slice(0, at)) ? "instead of " : all))
    .replace(SWAPPED, (all, what: string, after: string) => (goodsOnly(what) && starts(after.replace(/^(?:the|some|more|\d+(?: \w+)?(?: of)?) /i, "")) ? ` , no ${what} , need ` : all))
    .replace(ENOUGH, refuse)
    .replace(REFUSED, answered)
    .replace(REMOVE, refuse)
    .replace(STOCKED, (all, what: string, at: number, whole: string) => {
      const rest = others(all, at, whole);
      const have = new Set(tokens(what).flatMap((_, i, list) => nameAt(list, i)?.name ?? []));
      const again = tokens(rest).some((_, i, list) => have.has(nameAt(list, i)?.name as Name));
      return goodsOnly(what) && asks(rest) && !again && !/\b(?:more|another|again|re-?stock|re-?order|refill|too|also)\b/i.test(rest) ? ` , no ${what} , ` : all;
    });
  // "No Dove, keep the Lipton": beside a "no", a thing to keep, double, add or send is wanted.
  const kept =
    line === text && !/\b(?:no|not|skip|hold|cancel|without|minus|drop|nix)\b/i.test(line)
      ? line
      : line.replace(/(?<!\b(?:no|not|never|to|dont|don[’']t|cant|can[’']t|wont|won[’']t|stop|without|and|or|you|u) )(?<!\b(?:not|never|dont|don[’']t|no need to)\b[^.,;!?\n]*)\b(?:keep|double|triple|add|(?:give|send|bring)(?: us| me)?) (?:the |my |our |just |only )*(?=(.{3,}))|(?<=\band )(?<!\b(?:not|never|dont|don[’']t|no need to)\b[^.,;!?\n]*)(?:keep|double|triple|add|(?:give|send|bring)(?: us| me)?) (?:the |my |our |just |only )*(?=(.{3,}))/gi, (all, one: string | undefined, two: string | undefined) => {
          const after = one ?? two ?? "";
          return starts(after) && !/^[^,.;!?\n]*\b(?:out|off|away)\b/i.test(after) ? " , need " : all;
        });
  return yesOrNo(kept.replace(ASKED_FOR, (all, no: string, before: string | undefined, what: string, after: string | undefined) => ((before || after || /^\d/.test(what)) && starts(what.replace(/^\d+(?: (?:cs|cases?|box(?:es)?|packs?|bags?|pcs|dozen))?(?: of)? /i, "")) ? `${no}need ${what}` : all)));
}
/** "Dove: no Lipton: yes": each answer goes with the name in front of it. */
const ANSWERS = /[^\s,;:.\n] *(?:[:–-] *(?:no|nope|nah) [^,;.:\n]+?[:–-] *(?:yes|yeah|yep|ok|okay|no|nope|nah)|(?:no|nope|nah) [^,;.:\n]+? (?:yes|yeah|yep))\b[ .!]*(?:$|[,;.\n]|and\b|but\b|[\p{L}])/iu;
/** "Skittles yes, Starburst no", "yes to Skittles, no to Starburst": what they want, then what they don't. Every part that names something has to say which. */
function yesOrNo(typed: string): string {
  const line = typed.replace(/^(?:\s*(?:hi|hello|hey|hafa adai|buenas|good (?:morning|afternoon|evening)|please|pls|thanks|thank you)\b[ ,.!]*)+/i, "").replace(/\b(yes|no) (?:to|on) ([^,;.\n]+?)(?= *(?:[,;.\n]|$|(?:and|but) (?:yes|no)\b))/gi, (all, said: string, what: string) => (starts(what) ? `${what} ${said}` : all));
  if (!/[^\s,;:.\n] *[:–-]? *\b(?:no|nope|nah)\b(?: thanks?| thank you| please| pls)* *(?:[,;.!\n]|$|(?:and|but)\b)/i.test(line) && !ANSWERS.test(line)) return typed;
  const parts = line
    // "Skittles yes Starburst no", "Trix no but Cheerios yes": each answer ends its part.
    .replace(/\b(yes|yeah|yep|ok|okay|no|nope|nah) (?:and |but )?(?=(.*))/gi, (all, said: string, after: string, at: number) => (at > 0 && starts(after) && !(/^n/i.test(said) && /(?:^|[,;.\n])\s*$/.test(line.slice(0, at))) ? `${said}, ` : all))
    .split(/[,;\n]|(?<!\bst)\.(?=\s|$)/i);
  const wanted: string[] = [];
  const not: string[] = [];
  let answered = false;
  for (const part of parts) {
    const [, what = "", said = ""] = /^\s*(?:and |but )?(.*?)[\s:–-]+(yes|yeah|yep|ok|okay|no|nope|nah)(?: thanks?| thank you| please| pls)*[ !]*$/i.exec(part) ?? [];
    if (what && goodsOnly(what)) {
      answered = true;
      (/^n/i.test(said) ? not : wanted).push(what);
    } else if (asks(part) && !/^\s*(?:\d|(?:we |i )?(?:need|want|send)\b)/i.test(part)) return typed;
    else wanted.push(part.trim());
  }
  return answered ? [...wanted.filter(Boolean), ...not.map((what) => `no ${what}`)].join(", ") : typed;
}
/** The rest of an order names something: one of ours, or "send 4 rice". */
const elsewhere = (text: string) => tokens(text).some((_, i, list) => nameAt(list, i)) || (text.toLowerCase().match(/[a-z’'-]{3,}/g) ?? []).some((said) => !talk(said) && !PLAINLY.has(said) && !FORMS.has(single(said)));
const turned = (text: string) =>
  // "Gum no 5 hi": a greeting on the end says nothing about the gum.
  leftOut(text.replace(/\b(?:tnx|thnx|tnks|tks|thanx)\b/gi, "thanks").replace(/(?<=\S)[ ,.!]+(?:hi|hello|hey)[ .!]*$/i, ""))
    .replace(/\b(?:maraming |daghang )?salamat(?: po| kaayo)?\b/gi, "thanks")
    .replace(/\bswap meets?\b/gi, "market")
    // "Dove and OMO, no bags" is how to pack it, where no tea was named.
    .replace(/[ ,.;]*\b(?:no|without|skip the|hold the) (?:plastic |paper |shopping |carry )?bags?\b(?= *(?:[,.;!?\n]|$)| (?:needed|necessary|required|please|pls|thanks)\b)(?: (?:needed|necessary|required))?/gi, (all, _at: number, whole: string) => (/\b(?:tea|lipton)\b/i.test(whole) ? all : " , "))
    // "3 cs Lysol. Call Mike."
    .replace(/(?<=[.,;!\n] *)(?:[Pp]lease |[Pp]ls )?(?:[Cc]all|[Tt]ext|[Aa]sk for|[Ss]ee|[Cc]ontact|[Aa]ttn:?) ([A-Z][a-z]{1,11})(?= *[.!]* *$)/g, (all, who: string) => { const named = nameAt(tokens(who), 0)?.name; return named && "card" in named ? all : " "; })
    // "Shipper for candy" is the kind that comes filled. "Who's your shipper for Guam" isn't.
    .replace(/\bshippers? (?=for (?:the |our |my |some )?(.{3,}))/gi, (all, after: string) => (starts(after) ? "shipper display " : all))
    .replace(/\bno[ -](?:fee|cost|charge)[ -](?=deliver|shipping|pick)/gi, "")
    .replace(/\b(?:can|could) (?:you|u|ya|yall) (?:please |pls )?send(?: me| us| over)?\b/gi, "need")
    .replace(/\b(?:can|could|will|would) (?:you|u|ya|yall) (?:please |pls )?drop (?:off )?(?=\d+ .*\b(?:today|tomorrow|tmrw|tonight|asap|\w+day|(?:mon|tues?|wed|thurs?|fri|sat|sun)|by|at|this (?:week|morning|afternoon)|next week)\b)(?!.*\b(?:from|off|out|instead|add|down|change|replace|swap|keep|only|order|invoice)\b)/gi, "need ")
    .replace(/\b(?:double|triple) (?:that|it|this|up|the order|my order|our order)\b/gi, " more ")
    // In the Philippines a comfort room is the bathroom.
    .replace(/\bcomfort (?:inn|suites?)\b/gi, "hotel")
    .replace(/\bcomfort (?:rooms?|stations?)\b/gi, "bathroom")
    .replace(/\bcomfort foods?\b/gi, "food")
    .replace(/\b(?:in|into|out of|from|direct) (?:the |direct )?sunlight\b/gi, " ")
    .replace(/\bno (?:problem|worries|rush|hurry)\b/gi, " , ")
    .replace(/\b(oh henry)!/gi, "$1")
    // The usual slips in a "no".
    .replace(/\b(other|rather) then\b/gi, "$1 than")
    .replace(/\b(?:cept|exept|excpet|exsept|ecxept|exepct|excep|acept|accept(?= for))\b/gi, "except")
    .replace(/\b(?:witout|withou|wihtout|wthout|withot|whitout|widout)\b/gi, "without")
    .replace(/\binst(?:ed|aed|ad|ead) off?\b/gi, "instead of")
    .replace(/\bbeside (?=(?:the |any )?(.*))/gi, (all, after: string) => (nameAt(tokens(after), 0) ? "besides " : all))
    .replace(/\b(?:any|all) but\b/gi, "except")
    // "Dove for housekeeping", "Axe, whichever scent sells": who it's for and any scent at all, once they've said what.
    .replace(/\b(?:for|from|in|at|to) (?:(?!(?:and|or|for|from|in|at|to)\b)[\p{L}’'-]+ ){0,5}?(?:and |or |\/ ?)?(?:[\p{L}’'-]+ )?(?:housekeeping|janitorial|pantry)\b(?! (?:supplies|products|items|goods|brands?|names?))(?: (?:dept|department|team|staff|crew|room|area)\b)?|\b(?:housekeeping|janitorial)\b(?! (?:supplies|products|items))(?: (?:dept|department|team|staff|crew)\b)?|\b(?:which|whichever|whatever|any) scents?\b/giu, (all, at: number, whole: string) => ((/scents?$/i.test(all) || !asks(all.replace(/\brooms?\b|(?:housekeeping|janitorial|pantry)\b.*/gi, ""))) && asks(whole.slice(0, at) + whole.slice(at + all.length)) ? " for us" : all))
    // Every hair brand, though one of them has a "Hair Care shampoo".
    .replace(/(?<!vaseline )\bhair ?care\b(?: products?| items?| brands?)?(?! shampoo)/gi, "hair products")
    // "If you don't have Skittles, Starburst is fine", "if no jar then squeeze": either one.
    .replace(/\bif (?:(?:you|u|ya|they|we|there|its|it|cosmos)(?:[’']?s|[’']?re| is| are)? )?(?:(?:do|does)(?:n[’']?t| not) have|(?:have|got|has) no|have none of|are out of|run out of|ran out of|out of|no)(?: any| the| more)* ((?:\bSt\.|[^.,;!?\n]){3,30}?)(?: left| in stock)?(?: ?,(?: then)?| then|(?: ?,)? (?:you|u) can (?:sub(?:stitute)?(?: in)?|send|swap in|give (?:me|us))) (?!no\b|not\b|dont\b|don[’']t\b|skip\b|forget\b|cancel\b|never\b)/gi, (all, what: string) => (starts(what) || /^(?:jar|bottle|tube|bar|squeeze|spray|box|pack|bag)s?$/i.test(what) || sizesIn(what).length > 0 ? `${what}, ` : all))
    // "Not Snickers, Mars", "instead of Dove, Lifebuoy": the second one is what they want. A list with an "or" in it isn't that.
    .replace(/^(?:(?:hi|hello|hey|hafa adai|please|pls)[ ,!]+)?(not|no|instead of|rather than) ((?:\bSt\.|[^.,;:!?\n]){3,30}?) ?[,.;:-]+ *([^,;\n]{3,60})$/i, (all, no: string, out: string, want: string) => (/^no$/i.test(no) && !/\binstead\W*$/i.test(want)) || /\b(?:n?or|no|not|without|either|and)\b/i.test(`${out} ${want.replace(/ and .*/i, "")}`) || !starts(out) || !starts(want) ? all : `${want.replace(/\binstead\b/i, "").trim()}, not ${out}`)
    // How it gets there isn't which pack.
    .replace(NO_SERVICE, " , ")
    // "We have no soap left, send Dove": they're out of it, so it's what they need.
    .replace(/\b(?:(?:we|i)(?:[’']ve| have| got|[’']ve got| have got)? )?(?:no|zero) ((?:\bSt\.|[^.,;!?\n]){2,30}?) left\b/gi, (_, what: string, _at: number, all: string) => (elsewhere(all.replace(/\b(?:no|zero) (?:\bSt\.|[^.,;!?\n]){2,30}? left\b/gi, " ")) ? " , " : what))
    .replace(/\bmin\.? (?=orders?\b|qty\b|quantit|purchase)/gi, "minimum ")
    .replace(/\b(orders?|qty|quantity|purchase) min\b/gi, "$1 minimum")
    .replace(/\bfood[ -]service\b/gi, "foodservice")
    .replace(/\bbowl ?pa(?:k|c|ck)s?\b/gi, "bowlpak")
    .replace(/\bw\/ ?/gi, "with ")
    .replace(/\bno\. ?(?=\d)/gi, "#")
    // A price they'd pay isn't an amount.
    .replace(/[$@] ?\d+(?:\.\d+)?/g, " price ")
    .replace(/\b(?:keep|leave)\s+(?:out\s+)?((?:[^.,;\n]|\.(?=\S)|\bSt\.){2,40}?)\s+(?:out|off)\b/gi, "without $1")
    .replace(/((?:[\p{L}\p{N}’'&.-]+ ){0,3}[\p{L}\p{N}’'&.-]+)[ -]free\b/giu, (all, before: string) => {
      const list = before.split(" ");
      const from = list.findIndex((_, i) => NAMES.has(key(list.slice(i).join(" "))));
      return from < 0 ? all : `${list.slice(0, from).join(" ")} without ${list.slice(from).join(" ")}`;
    });

/** Only something that could be bought: not a hotel, a name or a thank-you. An amount in front of it says so too. */
function goods(part: string, typed: string): boolean {
  if (!part) return false;
  if (nameAt(tokens(part), 0)) return true;
  if (wordsIn(part).some((text) => !talk(text) && !BEFORE.has(text) && (THINGS.has(text) || FOODS.has(text) || KINDS.includes(text))) || other(part) !== undefined || key(part).length > 0 && OTHERS.has(key(part))) return true;
  const at = typed.toLowerCase().indexOf(part.toLowerCase());
  const before = amounts(tokens(typed.slice(0, Math.max(0, at))));
  const last = before[before.length - 1];
  return at > 0 && last?.is === "stop" && last.text === AMOUNT;
}
/** Parts of a pasted order, as they were typed, that found nothing. */
function unmatched(typed: string, empty: Asked[]): string[] {
  const parts = splitOrder(typed, { names: PRODUCTS }).flatMap((part) => part.split(/\s+or\s+/i)).map((part) => ({ part, words: new Set(wordsIn(part)) }));
  return each(
    empty.map(({ name, words }) => {
      const typedWords = words.filter((text) => !talk(text) && !/^(?:no|not|without|with|w|o)$/.test(text));
      const said = typedWords.map(single);
      const called = !name ? "" : "principal" in name ? name.principal : "other" in name ? name.other : "card" in name ? name.card.brand.name : "";
      const names = wordsIn(called);
      const all = [...names, ...said];
      // Their own spelling, as long as the part holds nothing else.
      const last = words[words.length - 1] ?? "";
      const own = [called, ...typedWords, ...(!name && typedWords.length > 0 && /^(?:bag|roll|can|cup|box|stick|liner)s?$/.test(last) && !typedWords.includes(last) ? [last] : [])].filter(Boolean).join(" ");
      const whole = parts.find(({ words: has }) => all.length > 0 && all.every((text) => has.has(text)) && [...has].every((text) => all.includes(text) || talk(text)));
      const ours = whole && trimmed(whole.part);
      return ours && fold(ours).length >= fold(own).length ? ours : own;
    }),
  ).filter((part) => goods(part, typed));
}
/** Without the small words and the amount at either end: "2 cases of eggs please" is "eggs". */
function trimmed(part: string): string {
  const list = part.trim().split(/\s+/);
  const small = (text = "") => talk(run(text)) || ORDERED.test(run(text)) || run(text) === "";
  while (list.length > 0 && small(list[0])) list.shift();
  while (list.length > 0 && small(list[list.length - 1])) list.pop();
  return list.join(" ").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N})]+$/gu, "");
}

/** Words that can turn a sentence around, so they're never just part of a product's name. */
const TURNS = new Set("go back less hold stay over was off out drop skip stop cut pass leave lose end left dead gone trash garbage waste rescue".split(" "));
const OURS = new Set([...[...WORDS, ...KINDS, ...THINGS, ...FOODS, ...LABEL, ...FLAVORS, ...FORMS, ...EDIBLE, ...AISLES_SAID.flatMap(([, said]) => wordsIn(said))].map(single), NAMED, "chocolatemilk", "tshirt"]);
/** What people say around these packs: where they go, how they come, what else a brand makes. */
const AROUND = new Set(
  ("bowlpak bowls crepe crepes convenience redoing aisle aisles locker lockers treaters treater coworker coworkers opened came brought crazy thru cosmos receipt receipts rep reps visit visits walk safe she he pinata pinatas yesterday obsessed request requests driving sari isang ang lang ba pa tita tito kuya ate lola lolo manang nong yo lol haha cleanup table tables theme themed fast faster fastest doing treat treats grader graders chance cashier cashiers flyer flyers load loading loader ride rides name carrying service share restocking stocking assortment carries distribute distributes distributed providing provides handle handles trick treat giveaway giveaways basket baskets sachet sachets program programs rental rentals " +
    "something anywhere everywhere lookin travel oven date dates expiration expiry gift gifts damaged theater theaters theatre theatres concession concessions rack racks gas station stations serve clothes washing unscented scented scent scents fragrance bed sugarless lip lips pump pumps sensitive jellybean jellybeans surprise joy fire kewpie apricot " +
    "fun register registers checkout counter drain gain surf breeze comet dawn cascade bounty scott puffs dixie solo hefty glad crest dial ivory safeguard monster rockstar fiji arizona corona tang dole pam quaker kettle ritz hostess planters orbit eclipse champion alaska carnation energizer goldfish milo schick").split(" "),
);
const BRIEF = new Set("ban bans nix nah nope can meh ick ew bad sad mad old kill dump trim".split(" "));
const ours = (text: string) => !TURNS.has(text) && (OURS.has(single(text)) || AROUND.has(text));
/** "Tost" for toast, inside a name: the same letters but for a vowel. */
const slipped = kept((text) => text.length > 3 && !talk(text) && !PLAINLY.has(text) && bones(text).length > 2 && CARDS.some(({ own }) => [...own].some((one) => one[0] === text[0] && bones(one) === bones(text) && Math.abs(one.length - text.length) < 3)));
/** The last word may still be on its way: "lipton b", "hersheys choc". */
const coming = kept((text) => !BRIEF.has(text) && !TURNS.has(text) && !talk(text) && !PLAINLY.has(text) && [...OURS, ...TALK].some((one) => one.startsWith(text)));
/** A verb or a "no" after "for" makes it more than who it's for. */
const SAID_OF = /\b(?:who|that|cares|is|isnt|are|arent|was|were|has|hasnt|have|had|got|get|gets|can|cant|will|wont|do|dont|does|did|didnt|went|go|goes|no|not|none|nobody|noone|never|nothing|now|good|life|once|trash|garbage|dump|dumpster|birds|dogs|bin|sake|hate|kill|item)\b/;
/** Something asked for, in so many words. */
const WANTS = /\b(?:need|needs|want|wants|like|looking|order|send|bring|deliver|get|add|have|carry|sell|stock|price|quote|please|pls|how (?:much|many)|can (?:you|u|we|i)|could (?:you|we|i))\b|^ ?,/;
/** "Our navy ship pulls in Thursday, can you load Trident?": what they say first about themselves, as long as what follows does the asking. */
function opened(line: string): string {
  const parts = line.split(/(?<=[,.;?!\n])|\b(?=and (?:we |i )?(?:need|want)\b)/);
  const at = parts.findIndex((part) => part.split(/\W+/).some((text) => text === NAMED || KNOWN.has(single(text))));
  if (at < 1 || !WANTS.test(parts[at]!) || parts.slice(0, at).some((part) => part.trim().split(/\s+/).length < 3 || /\b(?:no|not|never|nobody|none|without|stop|\w+nt)\b/.test(part))) return line;
  return parts.slice(at).join("");
}
/** Whether what's left, once a "no" has been read, says more than a search or an order would. Then what it matched may be the very thing they don't want. */
function strange(plainly: string, also: (text: string) => boolean = () => false): boolean {
  const line = opened(plainly)
    .replace(/\b(?:call|text|email|message|write|get) (?:me|us) back\b|\bget back to (?:me|us)\b/g, "contact us")
    .replace(/\bover (?=the (?:long )?(?:weekend|holidays?|summer|phone|counter|week|break))|\b(?<=send )over\b/g, "")
    .replace(/\b(?:pay|cost u) less\b/g, "store")
    .replace(/\bswing by\b/g, "come")
    .replace(/\bmoves? (?=fast|quick|best)|\b(?:pick (?:it |them )?up|come|get) [^,.;?!]*\bmyself\b|\b(?:like|love|want) to put\b|\bsa(?:ys|id) (?=(?:you|u|yall|cosmos) (?:carry|sell|have|stock|supply)\b)/g, (all) => (/pick|come|get/.test(all) ? all.replace("myself", "") : /put/.test(all) ? "want" : ""))
    .replace(/\b(?:go|goes|going|went) (?:(?:absolutely )?crazy|nuts|wild) (?=for|over|about)|\b(?:checking|checkin) (?:on|in)\b|\bno (?:problem|worries|rush|hurry)\b/g, "")
    .replace(/^((?:hi|hello|hey|hafa adai|good \w+)\b[ ,!]*(?:there )?)(?:its|this is|my name is|im|i am) [a-z]+/g, "$1")
    .replace(/\bnext (?:door|drop)\b|\bdrop off\b|\bright (?=now)|\bputting (?:together|in)\b|\bstill a thing\b|\b(?:go|goes) (?:through|thru) (?=it|them|a lot|fast|quick)/g, "")
    .replace(/\b(i|we) saw\b/g, "$1 found")
    .replace(/\bswears? by\b/g, "love")
    // Signed: "Dove please. Ben".
    .replace(/\b(thanks|thank you|please|pls|regards|maase)(?: *[.,!\n§–—~-])+ *(?!item\b)[a-z]{2,10}[ .]*$/, "$1")
    .replace(/\bfollowing up\b/g, "asking")
    .replace(/\b(does [^,.;?!]*) work (?=in|for|with|on)/g, "$1 ")
    .replace(/\b(do (?:you|u|ya|yall|they)|are you) still\b/g, "$1")
    .replace(/\bstill (?=available|sold|around|made|carry|sell|in stock)/g, "")
    .replace(/\bcan(?:t|not) (?=find|get)/g, "")
    .replace(/\b(?:trash|garbage|waste) (?=(?:bag|can|liner|bin)s?\b)|\bgo (?=fresh)|\b(?:can|could|will) (?:you|u|cosmos|we) put\b/g, "")
    // Who or where it's for can be anybody: "for the barracks store", "for rental cars". Unless more is said about it.
    .replace(/(?<=\b[a-z]+ )for ((?:[a-z]+ ?){1,5})(?=$| ?[,.;:?!\n§])/g, (all, whom: string) => (SAID_OF.test(whom) ? all : "for us "));
  const end = /[a-z]+$/.exec(line)?.[0];
  // Only as it's typed: the spelling help has already been over it, and "strike" isn't a slip for "stripe".
  const said = new Set(line.match(/[a-z]+/g));
  return unsureWords(line, (text) => said.has(text) && (ours(text) || slipped(text) || also(text) || (text === end && coming(text))), splitOrder(line, {}), (part) => wordsIn(part).some((text) => text === NAMED || (KNOWN.has(text) && !talk(text)))).length > 0;
}

/** One last look before anything is drawn: nothing they ruled out is a row, a picture, a count or what the message is about. */
function swept(found: Found, out: Cut["out"]): Found {
  if (out.names.length + out.words.length + out.sizes.length === 0 || found.brands.length + found.older.length === 0) return found;
  const posted = new Map(found.posted);
  const asked = new Map(found.asked);
  const brands = found.brands.filter((brand) => {
    const card = cardOf(brand.id);
    const allowedItems = new Set(card.items.filter((item) => !banned(out, card, item)).map(({ item }) => item));
    const items = posted.get(brand.id) ?? brand.posted;
    const count = asked.get(brand.id);
    if (count !== undefined) asked.set(brand.id, items.slice(0, count).filter((item) => allowedItems.has(item)).length);
    posted.set(brand.id, items.filter((item) => allowedItems.has(item)));
    return posted.get(brand.id)!.length > 0 && asked.get(brand.id) !== 0;
  });
  const names = (list: string[]) => without({ brands: [], older: PAST.filter(({ name }) => list.includes(name)), missed: false }, out).older.map(({ name }) => name);
  const older = names(found.older);
  if (brands.length + older.length === 0) return { ...found, kind: "unsure", brands, older, more: [], also: [], offer: undefined, called: undefined, named: false };
  return { ...found, brands, posted, asked, older, more: names(found.more) };
}
/** "Axe Dark Temptation", "Suave ocean breeze": a brand and a flavor or scent it isn't listed with. Nothing in it can turn the brand down. */
const SCENTS = new Set("dark light ocean sea sky spring summer winter cool rose lily jasmine cucumber aloe coconut vanilla berry berries tropical citrus sunset midnight anarchy phoenix temptation essence rush fever excite musk sandalwood mountain rain breeze garden blossom floral flower flowers powder ice iced frost fire wild gold silver pink purple yellow white black blue green red sensitive smoothie smoothies punch passionfruit kiwi peach pear guava grapefruit melon blueberry raspberry blackberry pomegranate tangerine tamarind yuzu matcha chai ginger hibiscus peppermint spearmint wintergreen bubblemint caramel almond hazelnut pretzel crispy crunchy dream".split(" "));
function flavored(line: string): boolean {
  const list = tokens(line);
  const whole = nameAt(list, 0);
  const more = whole ? list.slice(whole.length) : [];
  if (!whole || !("card" in whole.name) || more.length === 0 || more.length > 4 || !more.every(({ is }) => is === "word")) return false;
  const words = more.flatMap((token) => (token.is === "word" ? [token.text] : []));
  const scent = (text: string) => SCENTS.has(text) || FLAVORS.has(single(text)) || LABEL.has(text) || FOODS.has(single(text));
  return scent(words[0]!) && words.every((text) => !TURNS.has(text) && (scent(text) || KNOWN.has(single(text)) || THINGS.has(text)));
}
const known = (text: string) => ours(text) || slipped(text) || asks(text);
/** What "Show what we matched" lists: only the parts of the order that read plainly, less anything named in the parts that don't. */
function sure(raw: string, typed: string, out: Cut["out"] | undefined): Found | undefined {
  const parts = splitOrder(raw, { names: PRODUCTS });
  const clear = partsToShow(parts, asks, known);
  const doubtful = parts.filter((part) => asks(part) && !clear.includes(part));
  // "The Skittles has to go" is one part, and as doubtful alone as it was in the order. So is "Dove, I doubt it".
  if (clear.length === 0 || doubtful.length === 0 || strange(reading(parts.filter((part) => !doubtful.includes(part)).join(", ")).plainly ?? "")) return undefined;
  const no: Cut["out"] = { names: [...(out?.names ?? [])], words: [...(out?.words ?? [])], sizes: [...(out?.sizes ?? [])] };
  for (const part of doubtful) {
    const typedList = tokens(turned(part));
    for (const list of [typedList, spelled(typedList)?.list ?? []])
      for (let i = 0; i < list.length; i += 1) {
        const whole = nameAt(list, i);
        const text = single(word(list[i]));
        if (whole) no.names.push(whole.name);
        else if (text && (KINDS.includes(text) || FLAVORS.has(text))) no.words.push([text]);
        i += (whole?.length ?? 1) - 1;
      }
  }
  const { plainly, out: own, ...some } = reading(clear.join(", "));
  if (!plainly || !/^(?:match|close|older)$/.test(some.kind)) return undefined;
  const found = swept(own ? swept(some, own) : some, no);
  // What they named in the parts left out is said, so nothing drops out without a word.
  const held = each(doubtful.flatMap((part) => tokens(turned(part)).flatMap((_, i, list) => { const name = nameAt(list, i)?.name; return name && "card" in name && !found.brands.includes(name.card.brand) ? [name.card.brand.name] : []; })));
  return found.kind === "unsure" ? undefined : { ...found, typed, left: true, ruled: true, also: [], held, offer: undefined };
}
/** What people put around a thing they don't want: "none of that Oreo", "Oreo scratch that", "wala Oreo", "Oreo isn't selling". */
const AROUND_NO = new Set("no not none nope nah n y x ≠ wala walang ayaw huwag cut forget skip scratch drop cancel nix nvm never mind nevermind pause delete take taking off out leave hold skip isnt arent wasnt sell sells selling moving buys hates hate love wont work works overstocked stocked enough already sent returning return space room bad good pass over instead strike remove lose ditch without except minus".split(" "));
const UNIT = new RegExp(`${ORDERED.source}|^(?:packs?|pks?|pcs|pieces?|ct|count|oz|lbs?|x)$`);
/** The kit puts each word its own way, "fry" for fries, so a typed word is asked about by itself. */
const kitWord = kept((text) => refusals(`no ${text}`).refused[0]?.join(" ") ?? "");
/** Other makers' names that are everyday words in an order. */
const LOOSE = new Set(["always", "off", "kind", "secret", "finish", "post", "extra", "depend", "solo"]);
/** A whole thing they turned down, its words as the kit puts them: a name nobody here has, one of the brands, or a word nobody here knows. */
type Stranger = { words: string[]; is: "other" | "word" } | { words: string[]; is: "brand"; name: string; here: (found: Found) => boolean };
function strangers(typed: string): Stranger[] {
  return refusals(typed).refused.flatMap((words): Stranger[] => {
    const phrase = words.join(" ");
    const list = tokens(phrase);
    const whole = nameAt(list, 0);
    if (whole && whole.length === list.length && !("other" in whole.name)) {
      const { name } = whole;
      if ("card" in name && !name.items && !name.company && !name.slip) {
        const { brand } = name.card;
        return [{ words, is: "brand", name: brand.name, here: (found) => found.brands.includes(brand) || found.older.some((older) => PAST.some((past) => past.name === older && past.under === brand.id)) }];
      }
      if ("past" in name && name.brand) return [{ words, is: "brand", name: phrase.replace(/(?<![\p{L}’'])\p{L}/gu, (letter) => letter.toUpperCase()), here: (found) => found.older.some((older) => name.past.some((past) => past.name === older)) }];
      return [];
    }
    if (whole && !("other" in whole.name)) return [];
    if (LOOSE.has(phrase)) return [];
    // The kit takes the "s" off Takis.
    if (whole?.length === list.length || other(phrase) !== undefined || other(`${phrase}s`) !== undefined) return [{ words, is: "other" }];
    return words.length > 0 && !spelled(list) && words.every((one) => !KNOWN.has(one) && !KINDS.includes(one) && !THINGS.has(one) && !FOODS.has(one) && !FLAVORS.has(one) && !FORMS.has(one) && !LABEL.has(one) && !PLAINLY.has(one) && !talk(one) && !UNIT.test(one) && !NEED.test(one) && !/\d/.test(one)) ? [{ words, is: "word" }] : [];
  });
}
/** Their words without the things nobody here has, and without the "no" that went with them. */
function lessStrangers(typed: string): { rest: string; names: string[]; brands: ((found: Found) => boolean)[] } | undefined {
  // "Oreo no good last time" is what the kit reads as "no good".
  const text = typed.replace(/\b(no good) (?:the )?last (?:time|week|month|order|year)\b/gi, "$1");
  const out = strangers(theirWords(text).replace(/\bm ?& ?m(?:[’']?s)?\b/gi, "mms"));
  if (out.length === 0 || /\bif\b|\b(?:no|not|never|don[’']?t|\w+n[’']t)\b[^,;.!?\n]*\b(?:sub|subs|substitut\w*|swap\w*|replac\w*|switch\w*)\b/i.test(text)) return undefined;
  const words = [...text.matchAll(/\bSt\.(?= ?Ives)|[\p{L}\p{N}&’'-]+|[^\s\p{L}\p{N}]/gu)].map((m) => ({ text: m[0], at: m.index, end: m.index + m[0].length, run: run(m[0]) || m[0] }));
  const stop = (i: number) => !words[i] || /^[^\p{L}\p{N}≠✗✘]$/u.test(words[i].text) || text.slice(words[i].end - words[i].text.length - 1, words[i].at).includes("\n");
  const amount = (i: number) => Boolean(words[i]) && (/^\d/.test(words[i]!.run) || UNIT.test(words[i]!.run)) && words[i]!.run !== "x";
  const joins = (i: number) => /^(?:and|or|&|n)$/.test(words[i]?.run ?? "") && !stop(i);
  const wished = (i: number) => {
    for (let j = i; words[j] && !(stop(j) && words[j]!.text !== "&"); j += 1) if (/^\d/.test(words[j]!.text) || UNIT.test(words[j]!.run) || /^(?:needs?|wants?|send|get|give|gimme|add|bring|love|loves|prefer|just|only|instead)$/.test(words[j]!.run)) return true;
    return false;
  };
  // A name by itself, with nothing to say it's wanted.
  const bareFrom = (i: number, step: 1 | -1) => {
    const said: string[] = [];
    for (let j = i; words[j] && !stop(j); j += step) said.push(words[j]!.run);
    // "No Lysol, Nutella or Lipton hi": a kind word asks for nothing.
    for (let k = said.length - 1; k >= 0; k -= 1) if (/^(?:hi|hello|hey|hafa|adai|thanks?|thx|ty|you|u|so|much|very|good|morning|afternoon|evening|sir|maam|mam|boss|po|si|yuos|maase|today|tomorrow|cheers|bye|ok|okay|again|there|everyone|team|guys)$/.test(said[k]!)) said.splice(k, 1);
    const list = tokens((step > 0 ? said : said.reverse()).join(" "));
    // "Best Foods" is a name, though "best" is only talk.
    return said.length > 0 && (nameAt(list, 0)?.length === list.length || !said.some((one) => /^\d/.test(one) || UNIT.test(one) || NEED.test(one) || AROUND_NO.has(one) || (talk(one) && !asks(one) && !/^(?:and|or)$/.test(one)) || /^(?:lang|po|nalang|pls|plz|please|only|just|add|instead|prefer|preferably|preferred)$/.test(one)));
  };
  const cuts: [number, number][] = [];
  const groups: { from: number; to: number; lead: boolean; tail: string[]; brand: boolean }[] = [];
  const names: string[] = [];
  const brands: ((found: Found) => boolean)[] = [];
  for (let i = 0; i < words.length; i += 1) {
    const one = out.find((it) => { const all = it.words.join(" "); let got = ""; for (let j = i; j < words.length && got.length < all.length; j += 1) got = `${got} ${kitWord(words[j]!.text)}`.trim(); return got === all; });
    if (!one || !kitWord(words[i]!.text)) continue;
    let to = i;
    for (let got = kitWord(words[i]!.text); got !== one.words.join(" "); ) got = `${got} ${kitWord(words[(to += 1)]!.text)}`.trim();
    // The kit hears "Lever 2000" as "Lever" when more follows.
    if (one.is === "brand" && words[to + 1] && !stop(to + 1)) {
      const longer = tokens(text.slice(words[i]!.at, words[to + 1]!.end));
      if (nameAt(longer, 0)?.length === longer.length) to += 1;
    }
    const said = text.slice(words[i]!.at, words[to]!.end);
    let from = i;
    while (from > 0 && !stop(from - 1) && amount(from - 1)) from -= 1;
    let turned = false;
    while (from > 0 && !stop(from - 1) && !amount(from - 1) && !joins(from - 1) && (AROUND_NO.has(words[from - 1]!.run) || talk(words[from - 1]!.run))) {
      from -= 1;
      turned ||= AROUND_NO.has(words[from]!.run);
    }
    // Its own size, unless something else follows that it's for.
    const by = words.slice(from, i).map((word) => word.run);
    let after = to + 1;
    while (!stop(after) && amount(after)) after += 1;
    if (stop(after)) to = after - 1;
    while (!stop(to + 1) && !amount(to + 1) && !(joins(to + 1) && words[to + 1]!.run !== "n") && (AROUND_NO.has(words[to + 1]!.run) || talk(words[to + 1]!.run))) to += 1;
    // "Reese's no pb", "cereal, no marshmallow": a word nobody here knows may be about what they asked for, unless it comes first as a thing of its own.
    if (one.is === "word" && (asks(text.slice(0, words[from]!.at)) || (to === i + one.words.length - 1 && by.every((word) => /^(?:no|not|without|minus|except|x|≠)$/.test(word))))) return undefined;
    // "Snickers for store 1, no Snickers for store 2" still wants some.
    if (one.is === "brand" && brands.includes(one.here)) return undefined;
    if (one.is === "brand") brands.push(one.here);
    groups.push({ from, to, lead: turned, tail: words.slice(i + one.words.length, to + 1).map((word) => word.run).filter((word) => AROUND_NO.has(word)), brand: one.is === "brand" });
    cuts.push([words[from]!.at, words[to]!.end]);
    names.push(one.is === "brand" ? one.name : (other(said) ?? said));
    i = to;
  }
  if (cuts.length === 0) return undefined;
  // "Remove Axe, Dove" and "Snickers, Trix and Kinder are off the table" may be a "no" to all of them. "Skittles, Oreo no" is only the Oreo.
  const between = (i: number) => /^(?:[,&+/]|and|or|n)$/.test(words[i]?.text.toLowerCase() ?? "");
  for (let at = 0; at < groups.length; at += 1) {
    const first = groups[at]!;
    let last = first;
    while (last.tail.length === 0 && groups[at + 1] && words.slice(last.to + 1, groups[at + 1]!.from).every((_, k) => between(last.to + 1 + k)) && !groups[at + 1]!.lead) last = groups[(at += 1)]!;
    const single = first === last && !first.brand && words[first.from - 1]?.text === "," && last.tail.length > 0 && last.tail.every((word) => /^(?:no|n|x)$/.test(word));
    // "No Lever 2000 and eFrutti for now": what's joined on needs a wish or an amount of its own.
    const join = words[last.to + 1]?.text === "," ? last.to + 2 : last.to + 1;
    if (first.lead && last.tail.length === 0 && /^(?:n?or|and|&|n)$/i.test(words[join]?.text ?? "") && !wished(join + 1)) return undefined;
    if (last.tail.length === 0 && between(last.to + 1) && bareFrom(last.to + (between(last.to + 2) ? 3 : 2), 1)) return undefined;
    if (!first.lead && !single && between(first.from - 1) && bareFrom(first.from - (between(first.from - 2) ? 3 : 2), -1)) return undefined;
  }
  const rest = cuts.reduceRight((all, [from, to]) => `${all.slice(0, from)} , ${all.slice(to)}`, text).replace(/[ ,]*\b(?:and |but )?not (?:that|those|them|it)(?: (?:one|stuff))?\b(?= *(?:[.,;!?\n]|$))/gi, "").replace(/ instead(?= *(?:[.,;!?\n]|$))/gi, "").replace(/\((?:[ ,])*\)/g, " ").replace(/^[ ,.;:-]+/, "").trim();
  return asks(rest) || content(rest) ? { rest, names: each(names), brands } : undefined;
}
/** A "no" to something nobody here has never holds the rest of an order, and nobody is told it isn't here: they didn't ask for it. */
function inOrder(whole: string): Found {
  const found = readOrder(whole);
  const told = [...found.also, ...found.unlisted].map(fold);
  const less = lessStrangers(whole);
  // "Best Foods x Kit Kat" mustn't show the Kit Kats.
  if (!less || (!/^(?:unsure|guess)$/.test(found.kind) && !less.brands.some((here) => here(found)) && !less.names.some((name) => told.some((one) => one.includes(fold(name)))))) return found;
  const again = readOrder(less.rest);
  if (/^(?:unsure|guess|all)$/.test(again.kind) || less.brands.some((here) => here(again))) return found;
  const plain = !again.left || Boolean(again.without);
  // "No Kinder, those are too sweet" asks for nothing.
  if (again.kind === "none" && again.unlisted.length === 0) return found;
  return { ...again, typed: found.typed, left: true, ruled: true, offer: undefined, ...(plain && { without: each([...(again.without ?? []), ...less.names]) }) };
}
const TURNED = /\b(?:no|not|without|minus|except|skip|forget|cut|drop|cancel|hold|dont|don[’']t|\w+n[’']t|stop)\b/i;
const PLENTY = /^(?:because |since |as |cuz |bc )?(?:we|i)(?:[’']ve| have| already have| still have| got| still got)(?: got)? (?:plenty|enough|lots|a lot|a ton|tons|too many|loads)\b/i;
/** Why they don't want it: "our customers hate it", "because of the price", "we have plenty of the bars". That holds nothing. An allergy does, and so does a wish. */
function lessReason(text: string): string {
  const reason = (said: string) => !NEED.test(said) && !/\b(?:sick|reaction|pregnan\w*|celiac|need|needs|want|wants|send|give|get|add|order|rather|prefer|instead|love|loves|like)\b/i.test(said.replace(/\b(?:don[’']?t|doesn[’']?t|didn[’']?t|not|nobody|no one) (?:\w+ )?(?:like|love|want|need|order|get)s?\b/gi, "")) && (PLENTY.test(said) || !asks(said));
  return text
    .replace(/[ ,]*\b((?:because|cuz|coz|cause|bc|since)\b[^,;.!?\n]*)/gi, (all, said: string, at: number, whole: string) => (TURNED.test(whole.slice(0, at)) && reason(said.replace(/^(?:because|cuz|coz|cause|bc|since)(?: of)? /i, "")) ? "" : all))
    .replace(/[ ]*[,.;–—-] *((?:(?:our|my|the|most|these|those) )?(?:customers?|guests?|kids?|people|boss|chef|wife|husband|staff|they|we|i|nobody|no one|everyone|it|its|it[’']s|theyre|they[’']re|those|these|that)\b[^,;.!?\n]*)/gi, (all, said: string, at: number, whole: string) => (TURNED.test(whole.slice(0, at)) && / /.test(said) && reason(said) ? "" : all));
}
/** The kit ends a sentence at "St." and takes "tnx" for part of a name. */
function tidy(text: string): string {
  return text.replace(/\bSt\. ?(?=Ives\b)/gi, "St ").replace(/\b(?:tnx|thnx|thnks|tks|tanx)\b| (?:hi|hello|ty|salamat(?: po)?)(?=[.!\s]*$)/gi, (all) => (all.startsWith(" ") ? " thanks" : "thanks"));
}
/** What stands after a "no" and its comma: "Dove, no Axe, Lysol". One thing is wanted. Two, or a flavor by itself, could be either, so the page asks once. */
function afterNo(text: string): { base: string; yes: string; no: string; want: string; not: string; one: boolean } | undefined {
  const [, head = "", no = "", tail = ""] = /^([^;!?\n]*?[\p{L}\d)’'.]),? +(not? +(?:any )?[^,;.!?\n&]+?), *([^;.!?\n]+?)(?:,? (?:please|pls|plz|thanks|thank you))?[.!?\s]*$/iu.exec(text) ?? [];
  if (!tail || /^(?:and|then|plus|also)\b/i.test(tail) || /\b(?:or|nor|and)\b/i.test(no) || /\b(?:or|nor)\b/i.test(tail) || TURNED.test(head) || TURNED.test(tail) || /\b(?:but|and|just|please)$/i.test(head) || !asks(head)) return undefined;
  const parts = tail.split(/ *(?:,|&|\+|\band\b) */i).filter(Boolean);
  const whole = (part: string) => { const list = tokens(part); const name = list.length > 0 ? nameAt(list, 0) : undefined; return name?.length === list.length ? name.name : undefined; };
  const thing = (part: string) => Boolean(whole(part)) || other(part) !== undefined || (wordsIn(part).length === 1 && KINDS.includes(single(fold(part))));
  const sort = (part: string) => { const list = wordsIn(part); return list.length === 1 && (FLAVORS.has(list[0]!) || LABEL.has(list[0]!) || FORMS.has(list[0]!)); };
  // "Kinder not for now, Snickers and Dove" turns down what stands before it.
  const turned = no.replace(/^not? +(?:any )?/i, "");
  if (!thing(turned) && !sort(turned) && !asks(turned)) return undefined;
  if (parts.length === 0 || !parts.every((part) => thing(part) || sort(part))) return undefined;
  const base = `${head}, ${no}`;
  const printed = parts.map((part) => { const name = whole(part); return name && "card" in name && !name.items ? name.card.brand.name : (other(part) ?? part); });
  const list = (names: string[], last: string) => (names.length < 2 ? names[0]! : `${names.slice(0, -1).join(", ")} ${last} ${names[names.length - 1]}`);
  const want = list(printed, "and");
  const things = parts.every(thing) && !parts.every(sort);
  const had = parts.length === 1 && things ? readOrder(head) : undefined;
  // "Candy, no Snickers, Skittles": Skittles were in the candy already, so it reads as another "no".
  const one = Boolean(had) && !readOrder(parts[0]!).brands.some((brand) => had!.brands.includes(brand));
  return { base, one, want, not: list(printed, "or"), yes: things ? `${base}, also ${want}` : `${want} ${head}, ${no}`, no: `${base}${parts.map((part) => `, no ${part}`).join("")}` };
}
/** Reads an order past its reasons, and past what could go either way. */
function answered(whole: string): Found {
  // "Skittles x, Trix 2 cs"
  const crossed = whole.replace(/(^|[,;\n] *)([^,;:\n]{2,40}?) x(?= *(?:[,;\n]|$))/gi, (all, start: string, what: string) => (goodsOnly(what) || other(what) !== undefined ? `${start}no ${what}` : all));
  const why = lessReason(crossed);
  const text = inDigits(tidy(why));
  const after = afterNo(text);
  // While it's asked, none of it shows.
  const found = inOrder(after ? (after.one ? after.yes : after.no) : text);
  if (why === whole && !after) return { ...found, typed: whole.trim() };
  const said: Found = { ...found, typed: whole.trim(), left: true };
  return after && !after.one && found.brands.length + found.older.length > 0 ? { ...said, without: inOrder(after.base).without, choice: { want: after.want, not: after.not, yes: after.yes, no: after.no } } : said;
}
function readOrder(whole: string): Found {
  // "2 cs Lipton -Joe": who signed it says nothing about the order, and its dash takes nothing away.
  const signed = signature(whole);
  const raw = signed && !asks(signed) ? whole.slice(0, whole.length - signed.length) : whole;
  const { plainly, out, ...read } = { ...reading(raw), typed: whole.trim() };
  const found = out ? swept(read, out) : read;
  if (!plainly || found.kind === "all" || found.kind === "unsure") return found;
  // "Bump Lever 2000 to next year and send Skittles now": the kit counts words, so it's asked with one word for each name.
  if (found.kind !== "diet" && putOff(later(raw).replace(LONGER, NAMED)).length > 0) return { ...START, kind: "unsure", brands: [], posted: new Map(), left: true, ruled: true, typed: found.typed };
  // "If there's no nuts in it, Skittles is fine": only if.
  if (found.kind === "diet" && /\bif\b[^.;!?]*\b(?:no|not|without|\w+n[’']?t)\b/i.test(raw)) return { ...found, brands: [], posted: new Map(), asked: new Map(), also: [] };
  if (found.missed && flavored(raw)) return { ...found, also: [] };
  if (!FOREIGN.test(raw.replace(POLITE, "")) && !strange(plainly, found.kind === "diet" ? (text) => NEED.test(text) || /^contain/.test(text) : undefined)) return found;
  const nothing: Found = { ...found, brands: [], posted: new Map(), asked: new Map(), older: [], more: [], also: [], offer: undefined, called: undefined, named: false, left: true };
  if (found.kind === "diet") return nothing;
  if (found.brands.length + found.older.length > 0) return { ...nothing, kind: "guess", missed: false, read: false, unlisted: [], ruled: true, guess: sure(raw, found.typed, out) };
  return { ...found, offer: undefined };
}
/** Everything a product goes by, from each of its words to the end, run together: "raffaello", "beautybar". */
const FROM = CARDS.flatMap((card) => [
  ...card.tails.map((tail) => ({ card, item: undefined, tail })),
  ...card.items.flatMap((item) => [item.item.name, fullName(card.brand, item.item)].flatMap((name) => fold(name).split(" ").map((_, i, all) => ({ card, item, tail: run(all.slice(i).join(" ")) })))),
]);
/** The packs whose name starts the way this does, or has a word that does. The whole brand when it's the brand's. */
function starting(typed: string): Hit["brands"] {
  const start = run(typed);
  if (!start || /[^\p{L}\p{N}\s&.,:’'“”()/-]/u.test(typed)) return [];
  const hits = FROM.filter(({ tail }) => tail.startsWith(start));
  return each(hits.map(({ card }) => card)).map((card) => {
    const mine = hits.filter((hit) => hit.card === card);
    return mine.some(({ item }) => !item) ? { card } : { card, items: card.items.filter((item) => mine.some((hit) => hit.item === item)) };
  });
}
const begun = (found: Found, brands: Hit["brands"], kind: Kind): Found => ({ ...found, kind, ...standing([{ brands, older: [], missed: false }], { names: [], words: [], sizes: [] }), missed: false, left: false, named: brands.length === 1 && !brands[0]!.items, also: [], unlisted: [], offer: undefined });
/** Nothing here by that name, and it isn't a question for Cosmos either. */
const missing = ({ kind, typed, browse }: Found) => kind === "none" || (kind === "all" && typed !== "" && !browse);
/** "Dove, no bottles": most names don't say what they come in, so that's Cosmos's to answer. */
function packed(found: Found): Found {
  if (!/^(?:match|close)$/.test(found.kind) || !NOT_PACKED.test(wanted(found.typed))) return found;
  const rows = found.brands.flatMap(({ id }) => (found.posted.get(id) ?? []).slice(0, found.asked.get(id)));
  return rows.every(({ name, size = "" }) => SAYS_PACK.test(`${name} ${size}`)) ? found : { ...found, left: true, unpacked: true };
}
/** "Skittles" is some of "candy". "Dove" is none of "Axe", and there the "no" has to stay. */
const sameThing = (what: string, want: string) => { const every = new Set(pieces(what).flatMap((one) => [...rowsOf(one)])); return pieces(want).some((one) => [...rowsOf(one)].some((row) => every.has(row))); };
/** What the last check reads: their words, with "no candy, just Skittles" put as what they'd take. */
const theirWords = (typed: string) => restated(printedName(tidy(typed))).replace(JUST, (...at: Parameters<typeof justOne>) => (sameThing(at[2], at[3]) ? justOne(...at) : at[0]));
const DIGITS: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, sixteen: 16, eighteen: 18, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100 };
const NUMBER = Object.keys(DIGITS).join("|");
const MEASURE = "(bags?|packs?|pks?|ct|count|oz|ounces?|lbs?|pounds?|g|grams?)";
/** "Eight pack only" is "8 pack only". */
const inDigits = (typed: string) => (/\bonly\b/i.test(typed) ? typed.replace(new RegExp(`\\b(?:a |one )?(${NUMBER})(?:[ -](one|${NUMBER}))?(?=[ -]?${MEASURE}\\b)`, "gi"), (_, a: string, b?: string) => String(DIGITS[a.toLowerCase()]! + (b ? (b.toLowerCase() === "one" ? 1 : DIGITS[b.toLowerCase()]!) : 0))) : typed);
const unitOf = (unit: string) => (/^(?:oz|ou)/i.test(unit) ? "oz" : /^g/i.test(unit) ? "g" : /^(?:lb|po)/i.test(unit) ? "lb" : "each");
/** "Lipton, 25 bags only" rules out the 100. Rows that don't print a size stay. */
function otherSize(typed: string): ((row: string) => boolean) | undefined {
  const text = inDigits(typed);
  const [, a, b, c, d] = new RegExp(`\\b(\\d+(?:\\.\\d+)?)[ -]?${MEASURE}\\b[^,;.!?\\n]{0,30}? only\\b|\\bonly (?:the |a )?(\\d+(?:\\.\\d+)?)[ -]?${MEASURE}\\b`, "i").exec(text) ?? [];
  const [size, unit] = [a ?? c, b ?? d];
  // "Two packs only" is how many they want.
  if (!size || !unit || /^packs$/i.test(unit) || text.split(/[,;\n]/).filter(asks).length > 1) return undefined;
  return (row) => {
    const says = [...row.matchAll(/(\d+(?:\.\d+)?) ?(bags?|packs?|ct|count|oz|g|lb)\b|\bof (\d+)\b/gi)].filter((one) => (one[2] ? unitOf(one[2]) : "each") === unitOf(unit)).map((one) => Number(one[1] ?? one[3]));
    return says.length > 0 && !says.includes(Number(size));
  };
}
/**
 * The last step before anything shows. Whatever was read above, no row stays that says something they turned down.
 * It only takes away. With nothing left, their words go to Cosmos.
 */
function lastCheck(found: Found, typing = false): Found {
  const text = theirWords(found.typed);
  const other = otherSize(found.typed);
  if (found.typed === "" || (!other && refusals(text).refused.length === 0)) return found;
  const out = (row: string) => ruledOut(text, row, typing) || Boolean(other?.(row));
  // Air Wick comes in five scents under one name. "OMO (not lavender) and Air Wick" leaves the other four.
  const left = (card: Brand, item: Posted): Posted[] => {
    const rows = says(card, item);
    const kinds = item.kinds?.split(", ").filter((_, i) => !out(rows[i]!));
    return rows.every(out) ? [] : kinds && kinds.length < rows.length ? [{ ...item, kinds: kinds.join(", ") }] : [item];
  };
  const [posted, asked] = [new Map(found.posted), new Map(found.asked)];
  const brands = found.brands.filter((brand) => {
    const items = found.posted.get(brand.id) ?? brand.posted;
    const rest = items.flatMap((item) => left(brand, item));
    if (rest.length === items.length && rest.every((item, i) => item === items[i])) return true;
    const wanted = items.slice(0, found.asked.get(brand.id)).flatMap((item) => left(brand, item));
    posted.set(brand.id, rest);
    if (rest.length < items.length) asked.set(brand.id, wanted.length);
    return wanted.length > 0;
  });
  const kept = (name: string) => !out(`${BRANDS.find(({ id }) => OLDER.some((one) => one.name === name && one.under === id))?.name ?? ""} ${name}`);
  const [older, more] = [found.older.filter(kept), found.more.filter(kept)];
  const guess = found.guess && lastCheck(found.guess, typing);
  const offered = found.offer && BRANDS.find(({ id }) => id === found.offer!.id);
  const offer = offered?.posted.every((item) => says(offered, item).every(out)) ? undefined : found.offer;
  const same = brands.every(({ id }) => posted.get(id) === found.posted.get(id)) && brands.length === found.brands.length && older.length === found.older.length;
  const rest: Found = { ...found, more, offer, guess: guess?.kind === "unsure" ? undefined : guess };
  if (same) return rest;
  if (brands.length + older.length === 0) return { ...START, kind: found.kind === "diet" ? "diet" : "unsure", brands: [], posted: new Map(), left: true, ruled: true, typed: found.typed };
  // A brand they named that's gone for some other word on it is named as not matched.
  const lost = found.brands.filter((brand) => !brands.includes(brand) && fold(found.typed).includes(fold(brand.name)) && !out(brand.name)).map(({ name }) => name);
  return { ...rest, without: undefined, kind: found.kind === "all" ? "match" : brands.length === 0 && found.kind !== "diet" ? "older" : found.kind, brands, posted, asked, older, left: true, ruled: true, named: false, called: undefined, ...(lost.length > 0 && { lost: each([...(found.lost ?? []), ...lost]) }) };
}
/** Whether the words now in the message turn down what they tapped, or have gone on to something else. `rows` is everything it says. */
export function refuses(typed: string, rows: string[]): boolean {
  const text = theirWords(typed);
  if (rows.length === 0) return false;
  if (rows.every((row) => ruledOut(text, row))) return true;
  const tapped = BRANDS.find(({ name }) => rows.every((row) => row.startsWith(name)));
  const named = tokens(text).flatMap((_, i, list) => { const name = nameAt(list, i)?.name; return name && "card" in name ? [name.card.brand] : []; });
  if (tapped && named.includes(tapped)) return false;
  // "Actually I want something else", or "4 cases of Lipton" beside Dove.
  return rows.every((row) => turnsAway(text, row)) || (tapped !== undefined && named.some(({ name }) => !ruledOut(text, name)));
}
export const find = (typed: string): Found => lastCheck(settled(typed));
function settled(typed: string): Found {
  const found = packed(answered(typed));
  // "Snick", "sky": the start of a name here, and nothing else by itself.
  const one = found.typed.toLowerCase();
  const half = !/^(?:[ai]|\d+)$/.test(one) && missing(found) && found.unlisted.length === 0 && !found.offer && !THINGS.has(one) && !FOODS.has(one);
  // So is "keratin smo", or "Best Foods re".
  const brands = half || (found.kind === "guess" && /\s/.test(one) && !PLAINLY.has(/\S*$/.exec(one)![0])) ? starting(one) : [];
  if (brands.length > 0) return begun(found, brands, "match");
  // "Rice", "paper towels": a thing by its plain name, and nobody here has it.
  return found.kind === "none" && found.unlisted.length === 0 && !found.ruled && content(found.typed) ? { ...found, unlisted: [trimmed(found.typed)] } : found;
}
/**
 * The same while a word is still being typed. The start of any name here is a match, and nothing says it wasn't found:
 * that waits until they stop. A "no" takes its packs away at once all the same.
 */
export const soFar = (typed: string): Found => lastCheck(midway(typed), true);
function midway(typed: string): Found {
  const found = answered(typed);
  const brands = starting(found.typed);
  // "Dove no" is as far as "Dove Nourishing Hand Sanitizer" has got. A "no" with something after it starts no name here.
  if (brands.length > 0) {
    if (missing(found) || /^(?:guess|unsure|diet)$/.test(found.kind)) return begun(found, brands, "match");
    const shown = (id: string) => (found.brands.some((one) => one.id === id) ? (found.posted.get(id) ?? []).slice(0, found.asked.get(id)) : []);
    if (brands.some(({ card, items }) => (items ?? card.items).some(({ item }) => !shown(card.brand.id).includes(item)))) {
      const both = found.brands.map((brand) => ({ card: cardOf(brand.id), items: found.asked.has(brand.id) ? cardOf(brand.id).items.filter(({ item }) => shown(brand.id).includes(item)) : undefined }));
      return { ...begun(found, [...brands, ...both], "match"), older: found.older };
    }
  }
  // "2 cs Dove and snick": the last word is on its way, and the rest stands.
  const [, before = "", last = ""] = /^(.*[\s,])([\p{L}’'&-]{2,})$/su.exec(found.typed) ?? [];
  if (last && (missing(found) || found.kind === "guess" || found.also.length > 0) && !talk(last.toLowerCase()) && !BRIEF.has(last.toLowerCase()) && !TURNS.has(last.toLowerCase())) {
    const [only, ...more] = starting(last);
    const whole = only && more.length === 0 ? answered(`${before}${only.items ? fullName(only.card.brand, only.items[0]!.item) : only.card.brand.name}`) : undefined;
    if (whole && !whole.ruled && whole.kind === "match" && whole.also.length === 0) return { ...whole, typed: found.typed, left: true };
  }
  const quiet: Found = { ...found, choice: undefined, also: [], lost: undefined, none: undefined, offer: undefined };
  return missing(found) || found.kind === "guess" || found.kind === "unsure" ? { ...quiet, unlisted: [], guess: undefined, pending: true } : quiet;
}
type Read = Found & { plainly?: string; out?: Cut["out"] };
/** "Conditioner only: Dove, TRESemmé" lists those two, and says which of them has none posted. */
function reading(raw: string): Read {
  const list = onlyList(raw);
  if (!list) return read(raw);
  const found = { ...read(list.line), typed: raw.trim() };
  // "Candy only: gum, chocolate": Nutella is chocolate, and it isn't candy.
  if (list.within && found.kind === "match") {
    const brands = found.brands.filter(({ id }) => list.within!.has(cardOf(id)));
    return brands.length > 0 ? { ...found, brands } : found;
  }
  if (!list.cards || !/^(?:match|close|older)$/.test(found.kind)) return found;
  const { cards, kind } = list;
  const named = cards.filter((card) => !found.out || card.items.some((item) => !banned(found.out!, card, item)));
  const [posted, asked] = [new Map(found.posted), new Map(found.asked)];
  const has = (card: Card) => {
    const hit = inBrand({ card }, { words: kind, sizes: [] });
    return !hit.missed && !hit.past;
  };
  const none = named.filter((card) => !has(card));
  for (const card of none) {
    asked.delete(card.brand.id);
    posted.set(card.brand.id, card.items.filter((item) => !found.out || !banned(found.out, card, item)).map(({ item }) => item));
  }
  return { ...found, kind: "match", older: found.older.filter((name) => named.some(({ brand }) => name.startsWith(brand.name) || PAST.some((past) => past.name === name && past.under === brand.id))), brands: named.map(({ brand }) => brand), posted, asked, left: true, missed: found.missed || none.length > 0, more: [], ...(none.length > 0 && { none: { brands: none.map(({ brand }) => brand.name), what: kind.join(" ") } }) };
}
const OPENS = "(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening)|please|pls|(?:we |i )?(?:need|want)|(?:can|could) (?:you|u) (?:send|get)(?: us| me)?|send(?: us| me)?|looking for|order|\\d+ ?(?:cs|cases?|box(?:es)?|packs?|bags?)(?: of)?)\\b[ ,.!:]*)*";
const FIRST = new RegExp(`^${OPENS}([^,.;:!?\\n]{2,40}?) only\\b *(?:from |by |in )?(?:[:,–—-] *|\\n\\s*| )(.+)$`, "is");
const LEADS = new RegExp(`^${OPENS}(?:only|just) (?:the )?([^,.;:!?\\n]{2,40}?)(?: *[:,–—\\n]\\s*| - | from | by )(.+)$`, "is");
const BARE = new RegExp(`^${OPENS}(?:only|just) (?:the )?(.+)$`, "is");
const LAST = new RegExp(`^${OPENS}(.+?)(?:,| *[-–—:]|\\n)\\s*(?:and )?(?:([^,.;:!?\\n]{2,40}?) only|(?:only|just) (?:the )?([^,.;:!?\\n]{2,40}?))$`, "is");
interface OnlyList { line: string; cards?: Card[]; within?: Set<Card>; kind: string[] }
/** An "only" before or after a list is about every line of it, so each line is read with what the "only" names. */
function onlyList(raw: string): OnlyList | undefined {
  if (!/\b(?:only|just)\b/i.test(raw)) return undefined;
  const text = raw.trim().replace(/\bSt\.(?= ?I)/gi, "St");
  const whole = onlyIn(text);
  if (whole) return whole;
  // "2 cs OMO. Conditioner only: Dove, TRESemmé. Thanks": the rest of the order stands beside it.
  const parts = text.split(/(?<=[.;!?\n])\s+|(?<=,)\s+(?=[^,.;!?\n]+ only *:)/);
  for (const [i, part] of parts.length > 1 ? parts.entries() : []) {
    const list = /\b(?:only|just)\b/i.test(part) ? onlyIn(part.replace(/[.;,!?\s]+$/, "")) : undefined;
    if (!list || !(list.cards || list.within)) continue;
    const others = parts.filter((_, at) => at !== i).join(" ");
    const line = [...parts.slice(0, i), `${list.line}.`, ...parts.slice(i + 1)].join(" ");
    return asks(others) ? { line, kind: [] } : { ...list, line };
  }
  return undefined;
}
function onlyIn(raw: string): OnlyList | undefined {
  const text = raw.replace(/(?:[\s,.!]*\b(?:please|pls|thanks|thank you|thx|tnx)\b)+[\s.!]*$/i, "").replace(/[\s.!]+$/, "");
  const scope = (said: string): { card?: Card; kind?: string[] } | undefined => {
    const list = tokens(said);
    const whole = nameAt(list, 0);
    if (whole?.length === list.length && "card" in whole.name) return whole.name.items ? undefined : { card: whole.name.card };
    const words = list.map(word);
    return list.length > 0 && words.every((one) => KNOWN.has(single(one))) && (!whole || "aisle" in whole.name) && (byKind(words, [], false)?.brands.length || whole?.length === list.length) ? { kind: words } : undefined;
  };
  const tries: [said: string, list: string, last?: boolean][] = [];
  const add = (match: RegExpExecArray | null, last = false) => match && tries.push(last ? [match[2] ?? match[3] ?? "", match[1]!, true] : [match[1]!, match[2]!]);
  add(FIRST.exec(text));
  add(LEADS.exec(text));
  // "Only conditioner Dove, TRESemmé".
  const bare = BARE.exec(text)?.[1]?.split(" ") ?? [];
  for (let n = 3; n > 0; n -= 1) if (bare.length > n && /[,;\n/&+]|\b(?:and|or|plus)\b/i.test(bare.slice(n).join(" ")) && nameAt(tokens(bare.slice(n).join(" ")), 0)) tries.push([bare.slice(0, n).join(" "), bare.slice(n).join(" ")]);
  add(LAST.exec(text), true);
  for (const [said, all, last] of tries) {
    const about = scope(said.trim());
    if (!about) continue;
    const lines = all
      .replace(/\bm and m/gi, "m&m")
      .replace(/,? +(?:but )?(?=(?:no|not|without|except)\b)/gi, ", ")
      .split(/\s*[,;\n]\s*(?:(?:and|or|&) )?|\s+(?:and|or|&|\+|plus)\s+|(?<=\w\w)\/(?=\w\w)|\s\/\s/i)
      .map((one) => one.replace(/^[\s*•–—-]+/, "").trim())
      .filter(Boolean);
    const not = lines.filter((one) => /^(?:no|not|without|except)\b/i.test(one));
    const wanted = lines.filter((one) => !not.includes(one));
    const plain = wanted.map((one) => /^((?:\d+ ?(?:x |cs |cases? |box(?:es)? |packs? |bags? )?(?:of )?)?)(.*?)$/i.exec(one)!.slice(1) as [string, string]);
    if (plain.length === 0 || !plain.every(([, one]) => goodsOnly(one) || (about.card && wordsIn(one).every((text) => FLAVORS.has(single(text)) || FLAVORED.has(single(text)))))) continue;
    const cards = plain.map(([, one]) => nameAt(tokens(one), 0)?.name).map((name) => (name && "card" in name ? name.card : undefined));
    const rest = not.length > 0 ? `, ${not.join(", ")}` : "";
    const has = (one: string, words: string[]) => words.every((text) => wordsIn(one).map(single).includes(single(text)));
    if (about.card) {
      const { card } = about;
      if (cards.some((one) => one && one !== card) || (last && !plain.some(([, one], i) => cards[i] || !inBrand({ card }, { words: wordsIn(one), sizes: [] }).missed))) continue;
      return { line: `only ${plain.map(([many, one], i) => `${many}${cards[i] ? "" : `${card.brand.name} `}${one}`).join(", ")}${rest}`, kind: [] };
    }
    const kind = about.kind!;
    if (last ? !cards.every(Boolean) : false) continue;
    // "Candy only: gum, chocolate" is those two kinds of it.
    if (!cards.some(Boolean)) {
      const all = read(said).brands;
      const within = plain.flatMap(([, one]) => {
        const { brands } = read(one);
        const both = brands.filter((brand) => all.includes(brand));
        return (both.length > 0 ? both : brands).map(({ id }) => cardOf(id));
      });
      return { line: `only ${wanted.join(", ")}${rest}`, kind: [], within: new Set(within) };
    }
    return { line: `only ${plain.map(([many, one], i) => `${many}${one}${cards[i] && !has(one, kind) ? ` ${said.trim()}` : ""}`).join(", ")}${rest}`, kind, cards: cards.every(Boolean) ? each(cards as Card[]) : undefined };
  }
  return undefined;
}
/** How a thing is, which no name here says. "Lysol but not fancy" is still Lysol. */
const HOW = "fancy|fancier|expensive|pricey|cheap|cheapo|spicy|spicier|heavy|bulky|greasy|oily|sticky|stale|old|expired|dented|damaged|crushed|melted|broken|opened|used|imported|local|organic|natural|artificial|frozen|cold|hot|warm|strong|harsh|messy|ugly|boring|basic|generic|loud|bright|dark|shiny|slippery|soggy|soft|hard|chewy|crunchy|crispy|dry|wet|thick|thin|rich|bitter|salty|bland|premium|luxury|seasonal|giant|huge|tiny";
const NOT_HOW = new RegExp(`,? ?\\b(?:but|and|just)? ?(?:not|nothing) (?:the |too |so |very |super |really |overly |all )*(${HOW})(?: ones?| kinds?| stuff| types?)?(?= *(?:[,.;!?\\n]|$)| (?:please|pls|thanks)\\b)`, "i");
const GENDER = "(?:(wom[ae]n|lad(?:y|ies)|girls?|females?)|(m[ae]n|guys?|gents?|boys?|males?))(?:[’']?s)?";
/** "Dove men, not the women one". */
const NOT_GENDER = new RegExp(`,? ?\\b(?:but |and )?(?:not|no|nothing|never|without|except|instead of|rather than) (?:(?:the|any|for|from) )*${GENDER}(?: (?:ones?|versions?|kinds?|types?|scents?|stuff|line))?(?= *(?:[,.;!?\\n]|$)| (?:please|pls|thanks)\\b)`, "i");
function read(whole: string): Read {
  const not = NOT_GENDER.exec(whole);
  const theirs = not && new RegExp(`\\b${GENDER}(?![\\p{L}’'])`, "iu").exec(whole.slice(0, not.index));
  if (not && theirs && Boolean(theirs[1]) !== Boolean(not[1])) {
    const rest = `${whole.slice(0, not.index)}${whole.slice(not.index + not[0].length)}`;
    const said = readAll(rest);
    // "Soap men, not the women one": no soap says so.
    const found = said.kind === "none" ? readAll(rest.replace(new RegExp(` ?(?:for )?\\b${GENDER}(?![\\p{L}’'])`, "iu"), "")) : said;
    const typed = whole.trim();
    if (!/^(?:match|close|older)$/.test(found.kind)) return { ...found, typed };
    const [who, other] = theirs[1] ? ["women’s", /\b(?:men|boys)[’']?s?\b/i] : ["men’s", /\b(?:women|girls|ladies)[’']?s?\b/i];
    const own = new RegExp(`\\b${who.replace("’", "[’']?")}\\b`, "i");
    const names = found.brands.filter(({ posted }) => !posted.some(({ name }) => own.test(name))).map(({ name }) => name);
    return { ...found, typed, left: true, ruled: true, older: found.older.filter((name) => !other.test(name)), more: found.more.filter((name) => !other.test(name)), ...(names.length > 0 && names.length < 4 ? { none: { brands: names, what: `${who} items` } } : { untold: `for ${who.replace("’s", "")}` }) };
  }
  // "Deodorant for men": only older names print it, and what Cosmos has now comes first.
  const his = /\b(?:deodorants?|anti-?perspirants?)\b/i.test(whole) ? new RegExp(` ?(?:for )?\\b${GENDER}(?![\\p{L}’'])`, "iu").exec(whole) : null;
  if (his?.[2]) {
    const found = readAll(whole);
    const now = found.kind === "older" ? readAll(`${whole.slice(0, his.index)} ${whole.slice(his.index + his[0].length)}`) : found;
    if (now === found || now.kind !== "match") return found;
    const axe = found.ruled || now.brands.some(({ id }) => id === "axe") ? undefined : cardOf("axe").brand;
    return { ...now, kind: "close", typed: whole.trim(), brands: [...(axe ? [axe] : []), ...now.brands], asked: new Map([...now.asked, ...(axe ? [["axe", 1] as const] : [])]), older: found.older, more: [], left: true, untold: "for men" };
  }
  const how = NOT_HOW.exec(whole);
  const said = how?.[1]?.toLowerCase();
  if (!how || !said || OURS.has(single(said)) || !asks(whole.slice(0, how.index))) return readAll(whole);
  const found = readAll(`${whole.slice(0, how.index)}${whole.slice(how.index + how[0].length)}`);
  return /^(?:match|close)$/.test(found.kind) ? { ...found, typed: whole.trim(), left: true, ruled: true, untold: said } : { ...found, typed: whole.trim() };
}
function readAll(raw: string): Read {
  const typed = raw.trim();
  // Only this copy is tidied for reading. What they typed is kept as it is.
  const line = turned(withoutHeading(typed).replace(/[^\S\n]+/g, " ").replace(/ ?\n\s*/g, "\n"));
  const base: Found = { kind: "all", brands: BRANDS, posted: new Map(BRANDS.map((brand) => [brand.id, brand.posted])), asked: new Map(), older: [], more: [], missed: false, left: false, ruled: false, named: false, sized: false, also: [], unlisted: [], read: false, typed };
  if (!run(typed)) return typed ? { ...base, kind: "none", brands: [], missed: true } : base;

  // The name of a product, and nothing else, is that product.
  const exact = THUMBS_DOWN.test(typed) || FOREIGN.test(typed) ? undefined : WHOLE.get(key(line));
  if (exact) {
    const usual = look({ words: wordsOf(line), sizes: [] }, true, true);
    const has = (one: { card: Card; item: Item }) => usual.brands.some(({ card, items }) => card === one.card && (!items || items.includes(one.item)));
    // "Hand wash" is what several of them are called. "Rainbow" is only one.
    if (exact.some(({ item }) => key(item.item.name) !== key(line)) || !exact.every(has) || !exact.every(({ item }) => wordsIn(item.item.name).every(everyday))) return exactly(base, exact, usual.missed ? [] : usual.older);
  }

  // What's left out of it, or in it, is read before any name: "fragrance" says what Air Wick is, not what a soap has.
  const lacking = claimed(line);
  if (lacking) {
    const said = wordsIn(lacking.rest).filter((text) => !talk(text) && !ORDERED.test(text));
    const past = PAST.filter((one) => lacking.prints.test(one.name) && said.every((text) => one.words.has(text)));
    return past.length > 0 ? { ...base, kind: "older", brands: [], older: past.map(({ name }) => name), left: true } : { ...base, kind: "diet", brands: [], left: true };
  }

  const diet = dietRequest(line, { names: PRODUCTS, isFood: (text) => EDIBLE.has(text) });
  let list = spaced(amounts(tokens(line)));
  const leaves = diet && !(diet.kind === "avoid" && !NEED.test(typed) && ofTheirs(list, diet.foods)) && (diet.kind !== "avoid" || NEED.test(typed) || !diet.foods.every((food) => wordsIn(food).every((text) => SHOPPED.has(text))));
  if (diet && leaves) return checked(base, diet, cut(spelled(list)?.list ?? list), line);
  const unsure: Found = { ...base, kind: "unsure", brands: [], left: true, ruled: true, which: true };
  // "x snickers" may be a line they crossed out.
  if (CROSSED.test(typed) || GOING_BACK.test(typed) || swapLeft(line)) return { ...unsure, which: false };

  const display = DISPLAY.test(line) && !NO_DISPLAY.test(line);
  const either = line.replace(EITHER, " ");
  const plainly = either.replace(NO_SWAP, " , ").replace(NO_DISPLAY, " , ");
  if (display || plainly !== line) list = spaced(amounts(tokens(display ? plainly.replace(DISPLAY, " , ") : plainly)));
  const mended = spelled(list);
  const better = mended?.list;
  const { things: all, out, rest, plainly: sentence } = cut(better ?? list);
  const unread = out.words.some((words) => !words.every((text) => KNOWN.has(text) || THINGS.has(text) || THINGS.has(`${text}s`) || THINGS.has(text.replace(/y$/, "ies")) || FLAVORS.has(text) || other(text) !== undefined));
  const ruled = out.names.length + out.words.length + out.sizes.length > 0 || plainly !== either;
  // "Candy and soap, dump the Skittles": a word nobody here knows beside a name, when their kind of thing was asked for as well.
  const odd = (text: string) => !talk(text) && !KNOWN.has(text) && !FORMS.has(text) && !THINGS.has(text) && !PLAINLY.has(text) && text.length > 1 && !/\d/.test(text);
  const doubted = all.some(({ name, words }) => name && "card" in name && words.map(single).some(odd) && all.some((one) => (one.name !== name || one.words.some((text) => /^(?:other|else|different|instead)$/.test(text))) && one.words.map(single).some((text) => name.card.general.has(text) || name.card.items.some((item) => wordsIn(item.item.is).includes(text) && !FOODS.has(text) && !FORMS.has(text)))));
  // A "no" that can't be read lists nothing: showing the thing they ruled out is the worst answer there is.
  if (unread || doubted || NO_COUNT.test(line) || saysNo(rest) || STOP.test(line) || THUMBS_DOWN.test(line) || (!ruled && saysNo(line, PRINTED))) return unsure;
  const refused = out.words.some((words) => words.some((text) => FLAVOR.has(text)));
  // "Mentos (no strawberry)" was put as one of theirs, and the Rainbow may hold it all the same.
  const theirOwn = out.names.flatMap((name) => ("card" in name && name.items?.some(({ item }) => wordsIn(item.name).some((text) => FLAVOR.has(text))) ? [name.card] : []));
  if (refused || theirOwn.length > 0) out.mixed = new Set([...mayHold(all)].filter((item) => refused || theirOwn.some(({ items }) => items.length > 1 && items.includes(item))));
  const handover = HANDOVER.test(typed) ? (/pick ?-?up/i.test(typed) ? (/deliver|drop ?-?off|ship/i.test(typed) ? "both" : "pickup") : "delivery") : undefined;
  const left = ruled || Boolean(handover) || either !== line || all.some(({ name, words }) => words.some((text) => talk(text) && !FILLER.has(text) && !FORMS.has(single(text)) && !(/^(?:by|from)$/.test(text) && name && ("principal" in name || ("card" in name && name.company)))));
  let things = joined(narrowed(all)).filter(({ name, words, sizes }) => name || sizes.some(({ loose }) => !loose) || words.some((text) => !talk(text)));
  if (ALTERNATIVE.test(plainly)) {
    // "Alternative to Tide" can still be told that Tide isn't here. For anything listed, the answer would be the one thing they don't want.
    const named = things.filter(({ name }) => name);
    if (named.length === 0 || !named.every(({ name }) => "other" in name!)) return unsure;
    things = named.map((thing) => ({ ...thing, words: [] }));
  }
  if (!ruled && things.every(({ name, words, sizes }) => !name && sizes.length === 0 && words.every((text) => talk(text) || LISTING.has(single(text)))) && BROWSE.test(line)) return { ...base, left: true, browse: true };
  things = things.flatMap(apart);
  // "General Mills Trix": who makes it says nothing more about it.
  things = things.filter(({ name, words }) => !(name && "principal" in name && words.every(talk) && things.some((one) => one.name && "card" in one.name && makerOf(one.name.card.brand.id) === name.principal)));
  // "Family size", "yellow label": words off a pack, in the order it prints them.
  const phrase = ` ${wordsIn(line).join(" ")} `;
  const prints = (): Found | undefined => {
    if (ruled || phrase.split(" ").length < 4 || wordsIn(line).every((text) => FOODS.has(text))) return undefined;
    const hits = CARDS.flatMap((card) => card.items.filter(({ item }) => ` ${wordsIn(item.name).join(" ")} `.includes(phrase)).map((item) => ({ card, item })));
    return hits.length > 0 ? { ...exactly(base, hits), named: false, called: undefined } : undefined;
  };
  if (things.length === 0) {
    // "Anything but Mentos" is all the others. "No Mentos" alone asks for nothing.
    if (out.words.every((words) => /^(?:candy|sweet)$/.test(words.join(" "))) && !out.names.some((name) => "past" in name) && out.names.length + out.words.length > 0 && EVERYTHING.test(line)) {
      const others = standing([without({ brands: CARDS.map((card) => ({ card })), older: [], missed: false }, out)], out);
      if (others.brands.length > 0) return { ...base, kind: "match", ...others, left, ruled, plainly: sentence, out };
    }
    if (ruled) return { ...unsure, which: false };
    if (BROWSE.test(line) && !out.words.length) return { ...base, left: true, browse: true };
    const named = prints();
    if (named) return named;
    // One letter so far, or the first words of a question.
    const start = run(typed);
    const starting = /^[a-z]+$/i.test(typed) ? CARDS.filter(({ tails }) => tails[0]?.startsWith(start)) : [];
    if (starting.length > 0 && !talk(typed.toLowerCase())) return { ...base, kind: "match", brands: starting.map(({ brand }) => brand) };
    return display ? { ...base, kind: "display", brands: [] } : SERVICE.test(typed) ? { ...base, kind: "service", brands: [] } : { ...base, left: true };
  }

  const hits: Hit[] = [];
  things.forEach((thing, i) => {
    const last = i === things.length - 1;
    const before = things[i - 1];
    const content = thing.words.filter((text) => !talk(text));
    // "Suave shampoo and conditioner", "Lipton mint and cardamom": the brand still holds for the next word.
    if (!thing.name && before?.name && "card" in before.name && before.words.some((text) => !talk(text)) && (hits[i - 1]?.brands.length ?? 0) > 0 && content.length < 3) {
      const same = inBrand({ card: before.name.card }, thing);
      if (!same.missed && content.length > 0) {
        things[i] = { ...thing, name: { card: before.name.card } };
        return hits.push(same);
      }
    }
    let hit = look(thing, things.length === 1, last);
    if (thing.within && !thing.name && content.length > 0 && (thing.within.just || hit === NOTHING)) {
      const rest = inBrand({ card: thing.within.card }, thing);
      if (!rest.missed && !rest.past) hit = rest;
    }
    // "Mango and lychee gummies": the last word belongs to both.
    const after = things[i + 1];
    const shared = after && !after.name ? after.words[after.words.length - 1] : undefined;
    if (hit === NOTHING && !thing.name && content.length === 1 && shared && KINDS.includes(single(shared)) && !after!.words.slice(0, -1).includes(content[0]!)) {
      const both = FLAVORS.has(single(content[0]!)) || FOODS.has(single(content[0]!)) ? byKind([content[0]!, shared], [], false) : undefined;
      if (both && !both.missed) hit = both;
    }
    return hits.push(hit);
  });
  const empty = things.filter((_, i) => hits[i]!.brands.length === 0 && hits[i]!.older.length === 0);
  // "Mentos, no 16 or 24 oz": no pack of theirs says so, and leaving that unsaid would look like an answer.
  const sold = hits.flatMap(({ brands: cards, older: past }) => [...cards.flatMap(({ card }) => card.items), ...past]);
  if (sold.length > 0 && out.sizes.some((size) => !sold.some((one) => sized(one, size)))) return unsure;
  if (ruled) hits.forEach((hit, i) => (hits[i] = without(hit, out)));
  // "Kinder but not white": every word had its place, so the answer can say what was done.
  const done = ruled && !better && plainly === line && !display && things.length > 0 && hits.every((hit) => !hit.missed && !hit.close && hit.brands.length + hit.older.length > 0) && all.every(({ words }) => words.every((text) => !talk(text) || FILLER.has(text) || FORMS.has(single(text)) || /^(?:but|so|also|only|just|kindly)$/.test(text)));
  const said = done ? saidOut(typed, out) : undefined;
  const range = empty.some(({ name, words }) => !name && inRange(words));

  const { brands, posted, asked } = standing(hits, out);
  // Cinnamon and cardamom are spices as much as flavors, and a cereal or a mix can hold them without a word on its name.
  if (out.words.some((words) => words.some((text) => /^(?:cinnamon|cardamom)$/.test(text))) && !all.some(({ name }) => name && "card" in name) && brands.some(({ aisle, id }) => aisle === "pantry" && id !== "lipton")) return unsure;
  // "No spray, Axe and Air Wick": a brand they named that a word like that would take away whole. Which of the two they mean isn't ours to say.
  const gone = out.words.length + out.sizes.length > 0 ? things.flatMap(({ name }) => (name && "card" in name && !brands.includes(name.card.brand) && !out.names.some((one) => "card" in one && one.card === name.card) ? [name.card.brand.name] : [])) : [];
  if (gone.length > 0 && brands.length === 0) return unsure;
  // "Lysol no spray and OMO": more of the "no", or the next thing on the list. It isn't shown, and that's said. In "candy except gum and Mentos" it's more of the "no".
  const next = new Set([...line.matchAll(/\b(?:no|not|without|minus|except) ([^.,;:!?\n]{2,30}?) and (?=([^.,;:!?\n]{2,40}))/gi)].flatMap(([, no = "", after = ""]) => { const name = nameAt(tokens(uncounted(after)), 0)?.name; return name && "card" in name && !nameAt(tokens(no), 0) && !(KINDS.includes(single(word(tokens(uncounted(no)).at(-1)))) && !/bars?$/i.test(no) && brands.some(({ aisle }) => aisle === name.card.brand.aisle)) ? [name.card.brand.name] : []; }));
  const lost = each([...gone, ...out.names.flatMap((name) => ("card" in name && next.has(name.card.brand.name) && !brands.includes(name.card.brand) ? [name.card.brand.name] : []))]);
  const same = OLDER.filter(({ name }) => key(name) === key(line)).map(({ name }) => name);
  const older = each([...same, ...hits.flatMap((hit) => hit.older.map(({ name }) => name))]);
  const missed = hits.some((hit) => hit.missed);
  const [only] = things;
  const called = things.length === 1 && only?.name && "card" in only.name && only.name.own ? only.name.items?.[0]?.item.name : undefined;
  const found: Found & { plainly: string; out: Cut["out"] } = {
    ...base,
    plainly: sentence,
    out,
    brands,
    posted,
    asked,
    older,
    missed,
    ...(missed && { short: hits.flatMap((hit) => (hit.missed || hit.close ? hit.brands.map(({ card }) => card.brand.id) : [])) }),
    left: left || missed || display,
    ruled,
    ...(display && { display }),
    ...(handover && { handover }),
    ...(lost.length > 0 && { lost }),
    named: things.length === 1 && Boolean(only?.name ? "card" in only.name || "past" in only.name : /^\S+$/.test(typed) && brands.length === 1 && CARDS.some(({ brand, tails }) => brand === brands[0] && tails.some((tail) => tail.startsWith(run(typed))))),
    called,
    sized: things.some(({ sizes, number }) => sizes.length > 0 || number !== undefined),
    also: hits.length > empty.length ? unmatched(line, range ? empty.filter(({ name, words }) => name || !inRange(words)) : empty) : [],
    ...(range && { range }),
    ...(said && { without: said }),
    unlisted: empty.length === things.length ? each(things.flatMap(({ name }) => (name && "other" in name ? [name.other] : []))) : [],
    read: Boolean(better) || things.some(({ name }) => name && "card" in name && name.slip),
    ...(things.length > 1 && { readPart: true }),
    readAs: each([...(mended?.as ?? []), ...things.flatMap(({ name }) => (name && "card" in name && name.slip ? [name.card.brand.name] : []))]),
  };
  if (found.unlisted.length < things.length) found.unlisted = [];
  // "Cereal, not the ones with chocolate": the names are all there is to go by.
  const inside = out.words.length === 1 && out.words[0]!.length === 1 ? out.words[0]![0]! : "";
  if (inside === "chocolate" && brands.length > 0 && !all.some(({ name }) => name && "card" in name) && brands.every(({ id, aisle, name }) => (aisle === "candy" || aisle === "pantry") && !(posted.get(id) ?? []).slice(0, asked.get(id)).some((item) => /choc|cocoa/i.test(`${name} ${item.name}`)))) found.unsaid = inside;
  if (display && brands.length === 0) return { ...found, kind: "display", older: [] };
  // "Floor display for candy": the display is the question, and candy is what goes on it.
  if (display && !FOR_DISPLAY.test(line) && things.every(({ name }) => !name || "aisle" in name)) {
    const subject = trimmed(line.replace(DISPLAY, " , ").split(",").map((part) => trimmed(part)).find((part) => asks(part)) ?? "").toLowerCase();
    return { ...found, kind: "display", brands: [], posted: new Map(), asked: new Map(), older: [], also: [], ...(goodsOnly(subject) && subject.length < 30 && { subject }) };
  }
  const direct = hits.filter((hit) => hit.brands.length > 0 && !hit.past);
  if (brands.length === 0 && older.length === 0) {
    const named = prints();
    if (named) return named;
    found.missed = false;
    if (things.length === 1 && hits[0]?.principal) return { ...found, kind: "principal", called: hits[0].principal };
    if (SERVICE.test(typed) && !things.some(({ name, words }) => name || words.some((text) => THINGS.has(text) || THINGS.has(single(text)) || other(text) !== undefined))) return { ...found, kind: "service" };
    if (ruled && found.unlisted.length === 0) return unsure;
    return { ...found, kind: "none", offer: things.length === 1 && !ruled && !NO_OTHER.test(typed) ? offerFor(typed, only!) : undefined };
  }
  const kind: Kind = direct.length === 0 && older.length > 0 ? "older" : hits.every((hit) => hit.close || (hit.brands.length === 0 && hit.older.length === 0)) ? "close" : "match";
  // "Jar only" is the jar: nothing else of theirs, and no older name beside something they have now.
  if (ONLY.test(line)) {
    for (const [id, count] of asked) posted.set(id, posted.get(id)!.slice(0, count));
    // "Cheerios only" is the box by that name, though both are under it.
    for (const { id } of brands) {
      const same = asked.has(id) ? [] : posted.get(id)!.filter((item) => run(line).includes(run(item.name)));
      if (same.length > 0) posted.set(id, same);
    }
    if (kind === "older") for (const { id } of brands) if (!asked.has(id)) posted.set(id, []);
    return { ...found, kind, older: kind === "older" ? older : [], more: [] };
  }
  const more = brands.length === 1 && kind !== "older" ? allowed(brands[0]!, out).filter((name) => !older.includes(name)) : [];
  return { ...found, kind, more };
}
/** Cosmos's About page says it carries canned goods and drinks (f2), and none are named anywhere. */
const RANGE = /^(?:(?:canned|tinned)(?: (?:good|food|drink|beverage|item|product|stuff))?|(?:(?:soft|cold|energy|sport|bottled) )?(?:drink|beverage))$/;
const inRange = (words: string[]) => RANGE.test(words.map(single).filter((text) => !talk(text) || /^(?:good|item|product|stuff)$/.test(text)).join(" ").replace(/ (?:item|product|stuff)$/, ""));
/** What they left out, in their own words. Missing when we can't say it back plainly. */
function saidOut(typed: string, { names, words, sizes }: Cut["out"]): string[] | undefined {
  const own = (typed.toLowerCase().match(/[\p{L}\p{N}’'&-]+/gu) ?? []);
  const theirs = (text: string) => own.find((one) => single(run(one)) === text || run(one) === text);
  const phrase = (list: string[]) => { const all = list.map(theirs); return all.every(Boolean) ? all.join(" ") : undefined; };
  const all = [
    ...names.map((name) => {
      if ("card" in name && name.said) { const rest = phrase(name.said); return rest && `${name.card.brand.name} ${rest}`; }
      if ("card" in name) return name.own ? name.items?.[0]?.item.name : name.items ? undefined : name.card.brand.name;
      return "past" in name ? (name.brand ? name.past[0]?.start : name.past[0]?.name) : "principal" in name ? name.principal : "other" in name ? name.other : undefined;
    }),
    ...words.map(phrase),
  ];
  return sizes.length > 0 || all.length === 0 || !all.every(Boolean) ? undefined : each(all as string[]);
}
/** One to three words that name a thing to buy. */
const content = (typed: string) => {
  const words = trimmed(typed).split(" ");
  return words.length < 4 && !saysNo(typed) && words.every((text) => /^[\p{L}’'-]{2,}$/u.test(text)) && (words.length === 1 || goods(trimmed(typed), typed));
};
const wordsOf = (line: string) => tokens(line).flatMap((token) => (token.is === "word" ? [token.text] : []));

/** A brand's older names, less any that were ruled out. */
const allowed = (brand: Brand, out: Cut["out"]) => without({ brands: [], older: PAST.filter(({ under }) => under === brand.id), missed: false }, out).older.map(({ name }) => name);

/** The packs left standing, each with the products asked for first and none that were ruled out. */
function standing(hits: Hit[], out: Cut["out"]): Pick<Found, "brands" | "posted" | "asked"> {
  const posted = new Map(BRANDS.map((brand) => [brand.id, brand.posted]));
  const asked = new Map<string, number>();
  const cards = each(hits.flatMap(({ brands }) => brands.map(({ card }) => card)));
  for (const card of cards) {
    const { brand } = card;
    const mine = hits.flatMap(({ brands }) => brands.filter((one) => one.card === card));
    const rest = card.items.filter((item) => !banned(out, card, item)).map(({ item }) => item);
    posted.set(brand.id, rest);
    if (mine.some(({ items }) => !items)) continue;
    const wanted = each(mine.flatMap(({ items }) => items!.map(({ item }) => item)));
    if (wanted.length === brand.posted.length && cards.length === 1 && brand.posted.length > 1) continue;
    const others = rest.filter((item) => !wanted.includes(item));
    const again = (item: Posted) => wanted.some((one) => samePack(one, item));
    posted.set(brand.id, [...wanted, ...others.filter(again), ...others.filter((item) => !again(item))]);
    asked.set(brand.id, wanted.length);
  }
  return { brands: cards.map(({ brand }) => brand), posted, asked };
}

/** These products and nothing left over. */
function exactly(base: Found, hits: { card: Card; item: Item }[], older: Past[] = []): Found {
  const cards = each(hits.map(({ card }) => card));
  const names = each(hits.map(({ item }) => item.item.name));
  const [name] = names;
  return {
    ...base,
    kind: "match",
    older: older.map((past) => past.name),
    ...standing([{ brands: cards.map((card) => ({ card, items: hits.filter((hit) => hit.card === card).map(({ item }) => item) })), older: [], missed: false }], { names: [], words: [], sizes: [] }),
    // "Strawberry" is one of theirs, and it's a fruit first. The row waits for a tap.
    named: names.length === 1 && cards.length === 1 && NAMES.has(key(name!)),
    called: names.length === 1 && cards.length === 1 && NAMES.has(key(name!)) ? name : undefined,
    sized: hits.length === 1 && hits[0]!.item.item.size !== undefined && !NAMES.has(key(base.typed)),
  };
}

/** "M&M's peanut, no plain": plain is the other one of theirs, so it's no question about what's inside. */
function ofTheirs(list: Token[], foods: string[]): boolean {
  const names = list.flatMap((_, i) => nameAt(list, i)?.name ?? []);
  const cards = each(names.flatMap((name) => ("card" in name ? [name.card] : [])));
  const [card] = cards;
  const not = foods.flatMap(wordsIn);
  // "Cream Silk is a no go": a brand's own name, though cream is a food.
  if (not.length > 0 && not.every((text) => cards.some(({ own }) => own.has(text)))) return true;
  // "Kellogg's, everything except Corn Flakes": a cereal by name, and no question about corn.
  const others = names.flatMap((name) => ("other" in name ? wordsIn(name.other) : []));
  if (not.length > 0 && not.every((text) => others.includes(text))) return true;
  // "2 cs Lysol, no chicken": nothing to do with what's in it.
  if (cards.length > 0 && cards.every(({ brand }) => brand.aisle === "care" || brand.aisle === "clean") && not.length > 0 && not.every((text) => THINGS.has(text) && !FLAVORS.has(text) && !cards.some(({ items }) => items.some(({ words }) => words.has(text))))) return true;
  // "Cheerios, Nutella and no peanut M&M's": the one that prints it, right in front of its brand.
  if (not.length > 0 && list.some((token, i) => {
    if (!/^(?:no|not|without|except|minus|skip)$/.test(word(token))) return false;
    let at = i + 1;
    while (/^(?:the|any|more)$/.test(word(list[at]))) at += 1;
    const from = at;
    while (word(list[at]) && !nameAt(list, at)) at += 1;
    const said = list.slice(from, at).map((one) => single(word(one)));
    const brand = nameAt(list, at)?.name;
    return said.length > 0 && not.every((text) => said.includes(text)) && brand !== undefined && partOf(brand, said) !== undefined;
  })) return true;
  if (!card || cards.length > 1 || foods.length === 0) return false;
  const said = [...list.map((token) => single(word(token))), ...names.flatMap((name) => ("card" in name && name.items ? name.items.flatMap(({ item }) => wordsIn(item.name)) : []))];
  const own = (text: string) => card.items.filter((item) => item.words.has(text)).length;
  const some = (text: string) => own(text) > 0 && own(text) < card.items.length;
  return not.every(some) && said.some((text) => some(text) && !not.includes(text));
}
/** A food to leave out, or a diet. The warning comes first, and the brands they named still stand. */
function checked(base: Found, diet: { kind: string; foods: string[] }, { things, out, rest, plainly }: Cut, line: string): Found & { plainly: string } {
  const unclear = diet.kind === "avoid" && (saysNo(rest) || STOP.test(line));
  // "Allergic to Nutella" isn't a request for Nutella, and "my wife is allergic, Nutella" may not be one.
  const sore = /\b(?:allerg\w*|intoleran\w*|sensitiv\w*|react\w*) to ([^,;.\n]*)/i.exec(line)?.[1];
  const whose = /\ballerg/i.test(line) && diet.foods.length === 0;
  if (unclear || whose || (sore && cut(tokens(sore)).things.some(({ name }) => name))) return { ...base, plainly, kind: "diet", brands: [], left: true };
  const words = diet.kind === "contents" ? [] : diet.foods.flatMap((food) => GOES_BY.get(food) ?? [food]).map((food) => wordsIn(food));
  const no = { sizes: out.sizes, names: diet.kind === "contents" ? [] : out.names, words: words.filter((one) => one.length > 0) };
  const hits = things.map((thing): Hit => (thing.name && "card" in thing.name && !thing.after ? without({ ...inBrand(thing.name, { ...thing, words: [] }), older: [] }, no) : NOTHING));
  const { brands, posted, asked } = standing(hits, no);
  const empty = things.filter((thing, i) => hits[i]!.brands.length === 0 && (thing.name || thing.words.some((text) => !talk(text) && !words.flat().includes(single(text)))));
  return { ...base, plainly, kind: "diet", brands, posted, asked, left: true, also: brands.length > 0 && things.length > 1 ? unmatched(line, empty) : [] };
}

/** What else is here that they may have meant, when the text itself is no match. */
function offerFor(typed: string, { name, words }: Asked): Found["offer"] {
  const said = words.filter((text) => !talk(text)).map(single);
  const close = near(name && "other" in name ? name.other : typed);
  if (close) return { say: `Cosmos has shown ${close.is}`, id: close.id };
  if (name) return undefined;
  // "Watermelon" is a fruit first. It's also a flavor here.
  const flavor = said.length > 0 && CARDS.filter(({ brand }) => brand.aisle === "candy" || brand.aisle === "pantry").flatMap((card) => card.items.map(({ item }) => ({ card, item }))).find(({ item }) => `${wordsIn(item.name).filter((text) => !/^\d/.test(text)).join(" ")} `.startsWith(`${said.join(" ")} `));
  return flavor ? { say: `Did you mean ${fullName(flavor.card.brand, flavor.item).replace(/[“”]/g, "")}?`, id: flavor.card.brand.id } : undefined;
}
