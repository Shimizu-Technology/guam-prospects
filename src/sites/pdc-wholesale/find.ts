import { fold, searchItems } from "../../kit/search";
import { cutBase, cutLink, kindOf, readVerb, type Verb } from "./cutting";
import { fullName, type Item } from "./data";
import { readRequest, type Request } from "./request";
import { hasSize } from "./sizes";
import {
  ALSO, CHANGES, DESCRIBES, DIET_CLASH, DIET_PROOF, DISHES, FLAVOR_STEMS, FLAVORED, folded, IN_NAME_ONLY, LAST_RESORT, LEADS, MIGHT_BE, NEAREST, NOT_LISTED, plainMs, REAL_WORDS, SHELF_WORDS, stem,
} from "./words";

/** What's printed for an item: brand, name, pack. */
export const printed = (item: Item) => `${item.brand} ${item.name} ${item.pack}`.trim();

const texts = new Map<number, string>();
function textOf(item: Item): string {
  const known = texts.get(item.id);
  if (known) return known;
  // "(Non Driscolls)" says whose they aren't
  const own = plainMs(`${item.brand} ${item.name.replace(/\(Non [^)]*\)/i, "")}`);
  const name = fold(own);
  const also = ALSO.filter(([shelf, match]) => shelf.test(item.category) && match.test(name)).map(([, , words]) => words);
  const text = [own, SHELF_WORDS[item.category] ?? "", ...also].join(" ");
  texts.set(item.id, text);
  return text;
}
const stemsOf = new Map<number, Set<string>>();
function has(item: Item, word: string): boolean {
  let stems = stemsOf.get(item.id);
  if (!stems) stemsOf.set(item.id, (stems = new Set(fold(textOf(item)).split(" ").map(stem))));
  return stems.has(stem(word));
}
let vocabulary: Set<string> | undefined;
const vocab = (items: Item[]) => (vocabulary ??= new Set(items.flatMap((item) => fold(textOf(item)).split(" "))));

/** Brands PDC names on its site that have no items in the printed catalog. Pet food is one of its six categories. */
const NAMED_BRANDS = [
  { name: "Milk-Bone", match: /^(milk ?bones?|dog (food|treats?|biscuits?))\b/ },
  { name: "Meow Mix", match: /^(meow( ?mix)?|cat food)\b/ },
  { name: "Milk-Bone and Meow Mix", match: /^(pets?|pet (foods?|treats?))$/ },
  { name: "Suntory BOSS Coffee", match: /^(suntory|boss( ?coffee)?$)/ },
];
export const namedBrand = (query: string) => {
  const { words } = readRequest(query);
  return NAMED_BRANDS.find(({ match }) => match.test(words))?.name;
};

/** Why an item is shown but not counted. In the order they're shown. */
export type Why = "confirm" | "total" | "size" | "volume" | "diet" | "close" | "dish" | "name";
const ORDER: Why[] = ["confirm", "total", "size", "volume", "diet", "close", "dish", "name"];
export interface Near {
  why: Why;
  list: Item[];
}
export interface Found {
  request: Request;
  /** The thing that was asked for. Only these are counted. */
  list: Item[];
  /** Related, each kind under its own heading. */
  near: Near[];
  /** The matches come from a guess at the spelling, or from the first letters of a word still being typed. */
  guess?: "spelling" | "start";
  /** Where the matches can be cut to order, and what each is called on that form. No name: too many to choose for the buyer. */
  cut?: { base: string; to: string }[];
  /** The search named the work ("chopped romaine"), which is a service and not an item. */
  asked?: { what: string; kind: "meat" | "vegetables" };
}
type Match = Pick<Found, "list" | "near" | "guess">;
const NOTHING: Match = { list: [], near: [] };
const apart = (why: Why, list: Item[]): Near[] => (list.length > 0 ? [{ why, list }] : []);

/** Up to four to choose from. Past that ("lettuce"), the form asks which. */
function cuts(list: Item[], verb: Verb | undefined, words: string, size?: string): Found["cut"] {
  if (!list.slice(0, 3).some(cutBase) || list.filter((item) => cutBase(item)).length * 3 < list.length) return undefined;
  const all = [...new Set(list.flatMap((item) => cutBase(item) ?? []))];
  const whole = all.filter((base) => !base.startsWith("Ground"));
  // Ground meat is only the place to start when that's what they're after.
  const bases = verb?.meat.includes("grind") || (whole.length === 0 && !verb) ? all : whole;
  const [first] = bases;
  if (!first) return undefined;
  const kind = kindOf(first);
  // Nobody grinds a vegetable to order.
  if (verb?.meat.includes("grind") && kind === "vegetables") return undefined;
  const more = { words: verb || size ? words : "", size, of: verb?.rest };
  return bases.length <= 4 ? bases.map((base) => ({ base, to: cutLink(base, verb, kind, more) })) : [{ base: "", to: cutLink("", verb, kind, more) }];
}

/** What's in the catalog for this, best first. */
export function findItems(items: Item[], query: string): Found {
  const request = readRequest(query);
  const nothing: Found = { request, ...NOTHING };
  if (!query.trim()) return { ...nothing, list: items };
  if (request.topic) return nothing;
  // "Ribeye, romaine" is two things. "Peas and carrots" is one, when the catalog has it.
  const parts = request.text.split(/\s*[,;]\s*(?:and\s+)?/).filter(Boolean);
  if (parts.length > 1) return together(items, request, parts);
  const found = findOne(items, request);
  const both = request.text.split(/\s+(?:and|&|\+|or)\s+/i).filter(Boolean);
  return both.length > 1 && found.list.length === 0 ? (together(items, request, both, true) ?? found) : found;
}

function together(items: Item[], request: Request, parts: string[]): Found;
function together(items: Item[], request: Request, parts: string[], all: true): Found | undefined;
function together(items: Item[], request: Request, parts: string[], all?: true): Found | undefined {
  const each = parts.map((part) => findOne(items, readRequest(part)));
  if (all && !each.every(({ list }) => list.length > 0)) return undefined;
  // One of each first, so neither thing is buried under the other.
  const list = [...new Set([...each.flatMap((one) => one.list.slice(0, 3)), ...each.flatMap((one) => one.list)])];
  const near = ORDER.flatMap((why) => apart(why, [...new Set(each.flatMap((one) => one.near.filter((group) => group.why === why && why !== "name").flatMap((group) => group.list)))].filter((item) => !list.includes(item))));
  return { request, list, near };
}

/** An item's whole name, as printed, always finds that item, whatever else the words might mean. */
function findOne(items: Item[], request: Request): Found {
  const found = findByRules(items, request);
  const named = items.filter((item) => folded(fullName(item)) === folded(request.text) && !found.list.includes(item));
  return named.length > 0 ? { ...found, list: [...named, ...found.list], near: found.near.flatMap(({ why, list }) => apart(why, list.filter((item) => !named.includes(item)))), guess: undefined } : found;
}

function findByRules(items: Item[], request: Request): Found {
  const { words, sizes, diet, text } = request;
  const nothing: Found = { request, ...NOTHING };
  if (NOT_LISTED.test(words) || namedBrand(text)) return nothing;
  if (!words) {
    // Only a size, or only a diet
    // "5+ cases" or "pallet": the offers at that volume, nearest first
    const offers = items.filter((item) => atVolume(item, request.amount)).sort((a, b) => (b.volume?.cases ?? 0) - (a.volume?.cases ?? 0));
    if (offers.length > 0) return { ...nothing, list: offers };
    if (sizes.length === 0 && !diet) return nothing;
    const start = diet ? items.filter((item) => proves(item, diet)) : items;
    const sized = bySize({ list: start, near: [] }, request);
    return { request, ...sized, near: sized.near.filter(({ why }) => why === "total" || why === "confirm") };
  }
  const plants = diet && /^(vegan|plant|dairy|lactose)/.test(diet) && /^milk$/.test(words);
  const verb = readVerb(words);
  // "Burger blend" is ground beef, made to order.
  if (verb && /^((custom|burger|hamburger|beef|meat|house) )*(blend|grind)$/.test(words)) {
    return { ...nothing, ...lookUp(items, "ground beef"), cut: [{ base: "Ground beef", to: cutLink("Ground beef", verb, "meat", { words: text }) }], asked: { what: "ground beef", kind: "meat" } };
  }
  let match = lookUp(items, plants ? "plant milk" : words);
  let asked: Found["asked"];
  let cut: Found["cut"];
  // "Ground beef" and "sliced cheese" are items. "Chopped romaine" is romaine, and some work.
  if (verb?.rest && (match.guess || match.list.length === 0)) {
    const plain = lookUp(items, verb.rest);
    cut = cuts(plain.list, verb, text, sizes.map(({ typed }) => typed).join(", ") || undefined);
    if (cut) {
      match = plain;
      asked = { what: verb.rest, kind: cut[0]?.to.includes("kind=vegetables") ? "vegetables" : "meat" };
    } else if (plain.list.length > 0 && !plain.guess) match = { list: [], near: apart("close", plain.list) };
    else if (match.guess) match = NOTHING;
  }
  match = byState(match, request);
  match = byDiet(match, request);
  if (!asked) {
    const before = match.list;
    match = bySize(match, request);
    const [group] = match.near;
    // "Ribeye 10 oz" is a cut to make, not a pack to find.
    const portion = match.list.length === 0 && group?.why === "size" && sizes.some(({ unit }) => unit && /^(oz|ounce|in|inch)$/.test(unit));
    if (portion && (cut = cuts(before, verb, text, sizes.map(({ typed }) => typed).join(", ")))) asked = { what: words, kind: cut[0]?.to.includes("kind=vegetables") ? "vegetables" : "meat" };
  }
  match = byVolume(match, request);
  const near = ORDER.flatMap((why) => {
    const seen = new Set(ORDER.slice(0, ORDER.indexOf(why)).flatMap((one) => match.near.filter((group) => group.why === one).flatMap((group) => group.list)));
    return apart(why, [...new Set(match.near.filter((group) => group.why === why).flatMap((group) => group.list))].filter((item) => !match.list.includes(item) && !seen.has(item)));
  });
  const maybe = near[0] && /confirm|size|total/.test(near[0].why) ? near[0].list : [];
  return { request, list: match.list, near, guess: match.guess, cut: cut ?? (match.guess ? undefined : cuts(match.list.length > 0 ? match.list : maybe, verb, text)), asked };
}

/* ---- Conditions: fresh or frozen, diet, size, how many ---- */

/** Does the listing say so itself? Undefined when it doesn't say. */
function inState(item: Item, state: NonNullable<Request["state"]>): boolean | undefined {
  const produce = /^(vegetables|fruit|air-flown|flowers|bananas)$/.test(item.category);
  const frozen = /\bfrozen\b|\biqf\b/i.test(item.name) || /^(frozen-veg|frozen-meals|ice-cream)$/.test(item.category);
  const chilled = /\bchill(ed)?\b/i.test(item.name);
  if (state === "frozen") return frozen ? true : produce || chilled || item.category === "philippine" ? false : undefined;
  if (frozen) return false;
  if (state === "chilled") return chilled ? true : undefined;
  return produce || item.category === "philippine" || /\bfresh\b/i.test(item.name) ? true : undefined;
}
function byState(match: Match, { state, words, text }: Request): Match {
  if (!state || match.list.length === 0) return match;
  const is = (want?: boolean) => match.list.filter((item) => inState(item, state) === want);
  if (words === "produce" && folded(text) === state) return { list: is(true), near: [] };
  return { ...match, list: is(true), near: [...apart("confirm", is(undefined)), ...apart("close", is(false)), ...match.near] };
}

export const proves = (item: Item, diet: string) => DIET_PROOF.some(([need, says]) => need.test(diet) && says.test(printed(item)));
/** A wrong answer here could hurt someone. Only a listing that says it itself counts, and one that plainly isn't it stays out. */
function byDiet(match: Match, { diet }: Request): Match {
  if (!diet) return match;
  const clash = (item: Item) => !proves(item, diet) && DIET_CLASH.some(([need, shelf, name]) => need.test(diet) && shelf.test(item.category) && name.test(printed(item).toLowerCase()));
  const left = match.list.filter((item) => !proves(item, diet) && !clash(item));
  const near = match.near.flatMap(({ why, list }) => apart(why === "confirm" ? "diet" : why, list.filter((item) => !clash(item) && (why !== "name" || proves(item, diet)))));
  return { ...match, list: match.list.filter((item) => proves(item, diet)), near: [...apart("diet", left), ...near] };
}

function bySize(match: Match, request: Request): Match {
  const { sizes } = request;
  const [front] = sizes;
  // "88 orange" is a count the catalog prints. "12 buns" is how many they want.
  if (front?.maybe) {
    const counted = match.list.filter((item) => /^\d+([–-]\d+)? ct$/.test(item.pack) && hasSize(item.pack, front));
    if (counted.length > 0) delete request.amount;
    else sizes.shift();
  }
  if (sizes.length === 0) return match;
  const fit = (item: Item) => {
    const how = sizes.map((size) => (size.whole && hasSize(printed(item), size) === "total" ? "each" : hasSize(printed(item), size)));
    return how.includes(undefined) ? undefined : how.includes("total") ? "total" : sizes.some(({ ratio }) => ratio) ? "ratio" : "each";
  };
  const is = (how?: string) => match.list.filter((item) => fit(item) === how);
  const [each, total, ratio] = [is("each"), is("total"), is("ratio")];
  const any = each.length + total.length + ratio.length > 0;
  // A size the catalog doesn't print shouldn't hide the item, and shouldn't pass for a match either.
  return {
    ...match,
    list: each,
    near: [...apart("confirm", ratio), ...apart("total", total), ...(any ? [] : apart("size", match.list)), ...(any ? match.near.flatMap(({ why, list }) => apart(why, list.filter(fit))) : match.near)],
  };
}

/** Is this one of the bigger orders the catalog lists for the item? */
export const atVolume = (item: Item, amount: Request["amount"]) =>
  Boolean(amount && !amount.less && item.volume && ((amount.unit === "pallet" && item.volume.pallet) || (amount.unit === "case" && item.volume.cases && (amount.n ?? 0) >= item.volume.cases)));
function byVolume(match: Match, { amount }: Request): Match {
  const offers = match.list.filter((item) => atVolume(item, amount));
  if (offers.length === 0) return match;
  return { ...match, list: offers, near: [...apart("volume", match.list.filter((item) => !offers.includes(item))), ...match.near] };
}

/* ---- Names ---- */

function lookUp(items: Item[], words: string): Match {
  const dish = DISHES[words];
  if (dish) return { list: [], near: apart("dish", [...new Set(dish.flatMap((part) => byName(items, part).list.slice(0, 1)))]) };
  const nearest = NEAREST.find(([match]) => match.test(words));
  if (nearest) return { list: [], near: apart("close", [...new Set(nearest[1].flatMap((instead) => byName(items, instead).list))]) };

  const direct = byName(items, words);
  const might = MIGHT_BE.find(([match]) => match.test(words));
  if (might) {
    const maybe = byName(items, words.replace(might[0], might[1])).list;
    const [list, near] = direct.guess ? [[], []] : [direct.list, direct.near];
    if (maybe.length > 0) return { list, near: [...apart("confirm", maybe.filter((item) => !list.includes(item))), ...near] };
  }
  if (!direct.guess && direct.list.length + direct.near.length > 0) return direct;

  // "Hass avocado", "usda choice ribeye": the listing doesn't carry the extra word, so the plain item is shown to confirm.
  const all = words.split(" ");
  const extra = all.filter((word) => DESCRIBES.has(word) || CHANGES.has(word));
  if (extra.length > 0 && extra.length < all.length) {
    let keep = all.filter((word) => !extra.includes(word));
    let base = byName(items, keep.join(" "));
    for (const word of extra) {
      const more = byName(items, all.filter((one) => keep.includes(one) || one === word).join(" "));
      if (!more.guess && more.list.length > 0) [keep, base] = [all.filter((one) => keep.includes(one) || one === word), more];
    }
    if (base.list.length > 0 && base.guess !== "start") return { list: [], near: apart(extra.some((word) => CHANGES.has(word) && !keep.includes(word)) ? "close" : "confirm", base.list) };
  }
  if (direct.guess) return direct;
  // "Heinz ketchup": not that one, but ketchup is worth showing.
  const noun = [all.slice(-2), all.slice(-1)].map((end) => end.join(" ")).find((end) => end !== words && LAST_RESORT.test(end));
  if (noun) return { list: [], near: apart("close", byName(items, noun).list) };
  return NOTHING;
}

const FILLER = /^(a|an|and|or|of|the|for|with|x|in|my|our|per)$/;
function byName(items: Item[], query: string): Match {
  if (NOT_LISTED.test(query)) return NOTHING;
  const known = vocab(items);
  let typed = folded(query).split(" ").filter((word) => word && !FILLER.test(word));
  // "Rib eye" is "ribeye", and "butter nut" is "butternut"
  for (let i = 0; i + 1 < typed.length; i += 1) {
    const [a = "", b = ""] = [typed[i], typed[i + 1]];
    if ((known.has(a + b) || known.has(`${a}${b}s`)) && !items.some((item) => ` ${fold(textOf(item))} `.includes(` ${a} ${b} `))) typed = [...typed.slice(0, i), a + b, ...typed.slice(i + 2)];
  }
  if (typed.length === 0) return NOTHING;
  const words = typed.join(" ");
  const whole = (list: string[]) => items.filter((item) => list.every((word) => has(item, word)));

  // "Ham" is ham, not hamachi.
  const exact = whole(typed);
  if (exact.length > 0) return sort(exact, words);
  // "Lapulapu" and "coldbrew": the same letters without the space
  if (typed.length === 1 && words.length > 5) {
    const run = items.filter((item) => {
      const tokens = fold(textOf(item)).split(" ");
      return tokens.some((_, i) => [tokens.slice(i, i + 2), tokens.slice(i, i + 3)].some((pair) => stem(pair.join("")) === stem(words)));
    });
    if (run.length > 0) return sort(run, words);
  }
  // The start of a word counts until it's finished.
  const last = typed[typed.length - 1] ?? "";
  if (last.length > 1 && !REAL_WORDS.has(last)) {
    const starts = items.filter((item) => typed.slice(0, -1).every((word) => has(item, word)) && fold(textOf(item)).split(" ").some((token) => token.startsWith(last)));
    if (starts.length > 0) return { list: searchItems(starts, words, textOf).filter((item) => starts.includes(item)).concat(starts).filter((item, i, all) => all.indexOf(item) === i), near: [], guess: "start" };
  }
  const meant = typed.map((word) => (items.some((item) => has(item, word)) ? word : slipFor(word, known)));
  if (meant.includes("")) return NOTHING;
  const fixed = whole(meant);
  return fixed.length > 0 ? { ...sort(fixed, meant.join(" ")), guess: "spelling" } : NOTHING;
}

/** The sounds that carry a word: "brocolli" and "broccoli" share them, "bawang" and "batang" don't. */
const bones = (word: string) => word.replace(/ph/g, "f").replace(/c(?=[ei])/g, "s").replace(/ck|c|q/g, "k").replace(/z/g, "s").replace(/(?<=\w)[aeiouy]/g, "").replace(/(.)\1+/g, "$1");
/** A listed word this is plainly a slip for, or nothing. A guess that lands on another food is worse than none. */
function slipFor(typed: string, known: Set<string>): string {
  if (typed.length < 4 || /\d/.test(typed) || REAL_WORDS.has(typed) || REAL_WORDS.has(typed.replace(/s$/, ""))) return "";
  const mine = bones(typed);
  let best = "";
  let top = 0;
  for (const word of known) {
    if (word.length < 4 || word[0] !== typed[0] || Math.abs(word.length - typed.length) > 2) continue;
    const score = shared(typed, word) / Math.max(typed.length, word.length);
    const theirs = bones(word);
    const oneOff = Math.min(typed.length, word.length) >= 6 && Math.abs(mine.length - theirs.length) === 1 && shared(mine, theirs) === Math.min(mine.length, theirs.length);
    const swapped = typed.length >= 5 && mine.length === theirs.length && [...mine].sort().join("") === [...theirs].sort().join("");
    if (score > top && (score >= 0.8 ? mine === theirs || oneOff || swapped : score >= 0.7 && typed.length >= 6 && mine === theirs)) [best, top] = [word, score];
  }
  return best;
}
/** Letters two words share, in order. */
function shared(a: string, b: string): number {
  let row = Array<number>(b.length + 1).fill(0);
  for (const letter of a) {
    const next = [0];
    for (let j = 1; j <= b.length; j += 1) next.push(letter === b[j - 1] ? (row[j - 1] ?? 0) + 1 : Math.max(row[j] ?? 0, next[j - 1] ?? 0));
    row = next;
  }
  return row[b.length] ?? 0;
}

/** What they asked for, best first, and apart from it whatever only has the word in its name. */
function sort(found: Item[], words: string): Match {
  const order = searchItems(found, words, textOf);
  const all = order.length === found.length ? order : found;
  const lead = LEADS.find(([match]) => match.test(words));
  const name = (item: Item) => fold(`${item.brand} ${item.name}`);
  const onlyFlavors = !/^mints$|ice cream/.test(words) && words.split(" ").every((word) => FLAVOR_STEMS.has(stem(word)));
  const nameOnly = (item: Item) =>
    (onlyFlavors && FLAVORED.has(item.category) && !/nuggets/i.test(item.name)) || IN_NAME_ONLY.some(([query, shelf, match]) => query.test(words) && shelf.test(item.category) && match.test(name(item)));
  const rank = (item: Item) => (lead && lead[1].test(item.category) && lead[2].test(name(item)) ? 0 : FLAVORED.has(item.category) && !/chocolate/.test(words) ? 2 : 1);
  const list = all.filter((item) => !nameOnly(item)).map((item) => ({ item, at: rank(item) })).sort((a, b) => a.at - b.at).map((row) => row.item);
  return { list, near: apart("name", all.filter(nameOnly)) };
}
