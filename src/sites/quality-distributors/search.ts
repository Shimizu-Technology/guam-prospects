import { dietRequest, FIRST_NAMES, foodInEnglish, putOff, saysNo, signature, type DietRequest } from "../../kit/diet";
import { ruledOut, turnsAway } from "../../kit/guard";
import { splitOrder, withoutHeading } from "../../kit/order";
import { partsToShow, unsureWords } from "../../kit/plain";
import { fold } from "../../kit/search";
import { EVERYDAY } from "./everyday";
import { FOODS, HOLDS, MARKED_PC, PAPER_LINE, holdOf, inHold, many, said, type Food, type Hold, type HoldId } from "./data";
import {
  ABOUT_OURS, AMOUNT, ANIMALS, ANY_OF, ASIDE, ASK_INSIDE, ASKING, ASKING_IF, BEFORE_A_FOOD, BONELESS, BRANDS, BROWSING, BUSINESS, CONTEXT, CUTS, DATE, EITHER_WAY, ENDING, ENDS_ASKING, FOR_A_DIET, FROM_ANIMAL, GREETING, HINTS, HINT_BRANDS, INSIDE, KITCHEN, LEAVE_OUT, LARD, LOT_FIRST, MADE, MADE_OF_MORE, MEATS, MIGHT_HAVE_MEAT, NEVER_A_CHOICE, NEEDS, NEED_NOISE, NOISE, NOT_ALWAYS_BRANDS, NO_LOT, NOT_THE_SAME, NOT_WITHOUT, OF_ANY, ONE_NAME, OWN, PACK, PACKS_LAST, PACK_SAID, PIECES, PLAIN_BAKES, POLITE_FIRST, SAME_WORDS, SAYS_NOTHING, SHAPES, SIZES,
  STARTS_LIKE_ONE, STOCK, THANKS, TOO_PLAIN, UNWANTED, VAGUE, VARIETIES, WONT_EAT, type Hint,
} from "./guide";

/**
 * A match is a food the orders name, by that name or another word for exactly the same thing.
 * Anything looser is a suggestion, and the page says so. Words are only ever tidied to find foods:
 * `typed` is the buyer's own, and it's what the message carries.
 */
export interface Found {
  /**
   * match: we've supplied it. start: half a word typed so far. near: listed, but not with all they said about it.
   * closest: something like it. dish: what could go in it. hold: nothing close, but we know which shelves.
   * need: a food to leave out, halal, organic and so on, which the orders don't record. question: not about finding a food.
   * paper, supplies and none have nothing to show.
   */
  kind: "match" | "start" | "near" | "closest" | "dish" | "hold" | "need" | "question" | "paper" | "supplies" | "none";
  /** Exactly what they typed. */
  typed: string;
  /** A whole question or request, not only a name. */
  sentence: boolean;
  /** Every word they typed was understood. */
  whole?: boolean;
  foods: Food[];
  hold?: Hold;
  /** They named more than one thing, so every message carries the whole of what they typed. */
  many?: boolean;
  /** Paper products are part of it. No order lists them, so they're never among the foods. */
  paper?: boolean;
  /** What they said "no" to. out: read, and left out. ingredients: an allergy, a diet or a faith. unsure: we can't tell what, so nothing is listed. */
  no?: "out" | "ingredients" | "unsure";
  /** They ruled out how the one food they named was ordered: "chicken nuggets as breaded". */
  listedAs?: string;
  /** "No shellfish, just shrimp": the food they want, and the kind they turned down, which it is. */
  bothWays?: [string, string];
  /** Brands they named, as they'd write them. The orders don't print any. */
  brands?: string[];
  /** The one pack they'd like, as typed: "2 x 10 lb". */
  pack?: string;
  /** What's been left out, by name. */
  out?: string[];
  /** We only went by the names. What's inside the others isn't for a list to say. */
  byName?: boolean;
  /** A food we know, that no order line names. */
  unlisted?: boolean;
  /** The sentence isn't one we can be sure of, so nothing is listed. */
  closed?: boolean;
  /** What of it they plainly asked for, if anything. Nothing of it shows until they ask to see it. */
  guess?: Found;
  /** Every one of them, when `foods` is only the first few. */
  all?: Food[];
  /** What's left to look for, once what they ruled out is gone. */
  rest?: string;
  /** The words of each thing they ruled out. */
  ruled?: string[][];
  /** Kinds of what they ruled out that they asked for by name: the ground beef in "no beef, just ground beef". */
  spared?: Food[];
  /** The parts of an order we couldn't read, beside the ones listed. */
  unsure?: string[];
  /** Something they said about a food in an order that the order lines never do: "unsalted". */
  unsaid?: string;
  /** Each food they asked for, in the order and the words they typed it, and what it found. `every` is true when nothing else was asked. */
  wanted?: { name: string; foods: Food[] }[];
  every?: boolean;
  /** What they asked for that's all in a hold they said no to. `every` when it's all we list of it, by the name they used. */
  held?: { names: string[]; holds: string[]; every: boolean }[];
  /** "Ribs, no bacon, shrimp and eggs": the shrimp and eggs could go with either, so the page asks. */
  either?: { names: string; yes: string; no: string };
  /** The way of it they'd still take, for a food that was ordered both ways: wings came breaded and unbreaded. By food. */
  ways?: Record<string, string>;
  /** "No 10 lb bags of rice, 25 lb only": the pack they do want, as typed. */
  packs?: string[];
  /** "2 cases wings, scratch the wings, get thighs instead": is it still two cases? */
  swap?: string;
  /** Things in a whole order that found nothing. */
  others?: string[];
  /** What we publish that answers a question. list: they asked what there is, and the page shows all of it. */
  answer?: "place" | "call" | "hours" | "list";
}

const single = (word: string) =>
  word.length < 4 || word.endsWith("ss") || word === "sweets"
    ? word
    : word.length > 4 && /ies?$/.test(word)
      ? word.replace(/ies?$/, "y")
      : /(?:o|ch|sh|x|ss)es$/.test(word)
        ? word.slice(0, -2)
        : word.replace(/s$/, "");

const FILLER = new Set(["a", "an", "the", "of", "and", "or", "n", "with", "for", "in"]);
/** One spelling for everything: "apple sauce", "Filets", "ckn brst" and "1000 Island" as the lists have them. */
const tidy = (text: string) => SAME_WORDS.reduce((now, [from, to]) => now.replace(from, to), fold(text));
const tokensOf = (text: string): string[] =>
  tidy(text)
    .split(" ")
    .filter((word) => word && !FILLER.has(word))
    .map(single);

const KINDS: Record<string, string[]> = { Beef: ["beef", "meat"], Pork: ["pork", "meat"], "Chicken and turkey": ["poultry", "meat"], Seafood: ["seafood"], Bakery: ["bakery"] };
const namesOf = (text: string) => text.split(", ").filter(Boolean).map(tokensOf);

const ENTRIES = FOODS.filter((food) => food.hold !== "paper").map((food) => ({
  food,
  phrases: [tokensOf(food.name), ...namesOf(food.aka), ...(food.group ? (KINDS[food.group] ?? []) : []).map((word) => [word])],
  /** One set of words for each order line. */
  lines: (food.says ?? "").split(";").map((line) => new Set(tokensOf(line))),
}));
const GUIDE = HINTS.flatMap((hint) => hint.ask.split(", ").map((text) => ({ hint, words: tokensOf(text) }))).map((one) => ({ ...one, text: one.words.join(" ") }));
const FOOD_WORDS = new Set(ENTRIES.flatMap(({ phrases, lines }) => [...phrases.flat(), ...lines.flatMap((line) => [...line])]));
const WORDS = new Set([...FOOD_WORDS, ...GUIDE.flatMap(({ words }) => words), ...SIZES, ...NOT_THE_SAME, ...SHAPES, ...ASIDE, ...NOISE]);

const CONTAINERS = new Set("sack bag box case tray flat tub pail crate carton pallet bucket jug bin".split(" "));

/** Same words in any order, or the same letters with the spaces elsewhere. */
const same = (asked: string[], phrase: string[], extra?: Set<string>) =>
  asked.join("") === phrase.join("") || (asked.includes(phrase[0]!) && phrase.every((word) => asked.includes(word)) && asked.every((word) => phrase.includes(word) || extra?.has(word)));

/** Every food this names, the ones called exactly that first. Everything said about it has to be in one order line. */
function named(asked: string[]): Food[] {
  if (asked.length === 0) return [];
  // One search looks the same few words up many times over.
  const key = asked.join(" ");
  const before = LOOKED.get(key);
  if (before) return before;
  if (LOOKED.size > 2000) LOOKED.clear();
  const foods = lookThrough(asked);
  LOOKED.set(key, foods);
  return foods;
}
const LOOKED = new Map<string, Food[]>();
function lookThrough(asked: string[]): Food[] {
  return ENTRIES.flatMap(({ food, phrases, lines }) => {
    const at = phrases.findIndex((phrase) => lines.some((line) => same(asked, phrase, line)));
    return at < 0 ? [] : [{ food, rank: at === 0 ? 0 : 1 }];
  })
    .sort((a, b) => a.rank - b.rank)
    .map(({ food }) => food);
}

/** A loose match shows its first few, and the page offers the rest. Once something's ruled out, all that's left is shown. */
const FEW = 4;
let limit = FEW;
let shortened = false;
function few(foods: Food[]): Food[] {
  if (foods.length <= limit) return foods;
  shortened = true;
  return foods.slice(0, limit);
}

/** The food a longer name ends with: "teriyaki chicken" is chicken, and so is "chicken pieces". */
function headed(asked: string[]): Food[] {
  const last = asked.at(-1) ?? "";
  for (const words of SHAPES.has(last) ? [asked.slice(0, -1), asked] : [asked]) {
    for (let i = 0; i < words.length; i += 1) {
      const rest = words.slice(i);
      const foods = i > 0 && rest.length === 1 && VAGUE.has(rest[0]!) ? [] : named(rest);
      if (foods.length > 0) return few(foods);
    }
  }
  return [];
}

/** Foods named anywhere in a longer question, longest name first. */
function mentioned(asked: string[], vague = false): Food[] {
  for (let size = Math.min(4, asked.length); size > 0; size -= 1) {
    const all = asked.slice(0, asked.length - size + 1).map((_, i) => asked.slice(i, i + size));
    // "Boneless chicken breasts" are breasts, though it's the thighs that were ordered boneless.
    for (const part of [...all.filter((words) => !words.some((word) => ASIDE.has(word))), ...all.filter((words) => words.some((word) => ASIDE.has(word)))]) {
      const foods = size === 1 && !vague && VAGUE.has(part[0]!) ? [] : named(part);
      if (foods.length > 0) return few(foods);
    }
  }
  return [];
}

/** Foods whose own printed name is in there somewhere, when that name is more than one word. */
function printed(full: string[]): Food[] {
  // Impossible beef patties aren't beef patties, though imitation maple syrup is a name of ours.
  const text = ` ${full.map((word, i) => (/^(?:impossible|beyond|fake|mock|imitation)$/.test(full[i - 1] ?? "") && word !== "maple" ? `(${word})` : word)).join(" ")} `;
  return ENTRIES.filter(({ phrases }) => phrases[0]!.length > 1 && text.includes(` ${phrases[0]!.join(" ")} `)).map(({ food }) => food);
}

function guided(asked: string[], flavors: boolean): Hint | undefined {
  const text = ` ${asked.join(" ")} `;
  return GUIDE.filter(({ words }) => asked.includes(words[0]!) || words.length !== asked.length)
    .map(({ hint, words, text: name }) => ({ hint, size: words.length, whole: same(asked, words), ends: text.endsWith(` ${name} `), has: text.includes(` ${name} `) }))
    .filter(({ hint, whole, has }) => whole || (has && (flavors || !hint.flavor)))
    .sort((a, b) => Number(b.whole) - Number(a.whole) || Number(b.ends) - Number(a.ends) || b.size - a.size)[0]?.hint;
}

/** Letters added, dropped, changed or swapped with a neighbor. */
function slips(a: string, b: string): number {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const up = rows[i - 1]!;
      let best = Math.min(up[j]! + 1, row[j - 1]! + 1, up[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, rows[i - 2]![j - 2]! + 1);
      row.push(best);
    }
    rows.push(row);
  }
  return rows[a.length]![b.length]!;
}

/** The words it was probably meant to be, all as likely. Real foods we know of are never bent into others. */
function spelled(word: string, loose = false): string[] {
  if (WORDS.has(word) || CONTAINERS.has(word) || (!loose && EVERYDAY.has(word)) || word.length < 4 || /\d/.test(word)) return [word];
  let best = [word];
  let fewest = word.length >= 7 ? 3 : 2;
  const letters = (text: string) => [...text].sort().join("");
  for (const known of [...FOOD_WORDS, ...WORDS]) {
    if (known[0] !== word[0] || known.length < 4 || Math.abs(known.length - word.length) > fewest) continue;
    // Four letters are too few to change one: "frog" isn't anything else. Dropped or swapped is fine.
    if (word.length < 5 && letters(known) !== letters(word) && (known.length <= word.length || !FOOD_WORDS.has(known))) continue;
    const count = slips(word, known);
    if (count < fewest) [best, fewest] = [[known], count];
    else if (count === fewest && best[0] !== word && !best.includes(known)) best.push(known);
  }
  return best;
}

/** The spelling put right. "Frech toast" could be fresh or French, and only one of those is on the list. */
function mended(words: string[]): string[] {
  const ways = words.reduce<string[][]>((all, word) => all.flatMap((way) => spelled(word).map((one) => [...way, one])).slice(0, 24), [[]]);
  const right = ways.find((way) => named(way).length > 0);
  if (right) return right;
  // "Check" is a word of its own, but "check steak" is chuck steak.
  const loose = words.length < 2 ? [] : words.reduce<string[][]>((all, word) => all.flatMap((way) => spelled(word, true).map((one) => [...way, one])).slice(0, 24), [[]]);
  const whole = loose.find(isName);
  if (whole) return whole;
  // "Spair ribs" only looks like something once it's one word.
  for (let i = 0; i + 1 < words.length; i += 1) {
    if (isName([words[i]!])) continue;
    for (const one of spelled(words[i]! + words[i + 1]!)) {
      const way = [...words.slice(0, i), one, ...words.slice(i + 2)];
      if (named(way).length > 0) return way;
    }
  }
  return ways[0]!;
}

type Answer = Pick<Found, "kind" | "foods" | "hold" | "paper" | "unlisted">;
const byId = (ids = "") => (ids ? ids.split(" ") : []).flatMap((id) => FOODS.find((food) => food.id === id) ?? []);

const PROTEINS: Record<string, string> = { chicken: "Chicken and turkey", turkey: "Chicken and turkey", beef: "Beef", pork: "Pork", shrimp: "Seafood", prawn: "Seafood", fish: "Seafood", seafood: "Seafood" };
/** "Chicken kelaguen" has no use for shrimp. */
function forDish(foods: Food[], asked: string[]): Food[] {
  const word = asked.find((one) => one in PROTEINS);
  if (!word) return foods;
  const groups = new Set(Object.values(PROTEINS));
  const kept = foods.filter((food) => !groups.has(food.group ?? "") || (food.group === PROTEINS[word] && tokensOf(food.name).includes(word)));
  const own = kept.some((food) => groups.has(food.group ?? "")) ? [] : named([word]).slice(0, 3);
  return [...own, ...kept];
}

function answer(hint: Hint, asked: string[]): Answer {
  const foods = hint.dish ? forDish(byId(hint.foods), asked) : byId(hint.foods);
  const hold = hint.hold && holdOf(hint.hold);
  if (hint.supplies) return { kind: "supplies", foods: [] };
  if (hold?.id === "paper") return { kind: "paper", foods: [], hold };
  if (foods.length > 0) return { kind: hint.dish ? "dish" : "closest", foods, hold: hold ?? (hint.dish ? undefined : holdOf(foods[0]!.hold)) };
  return { kind: hold ? "hold" : "none", foods: [], hold, unlisted: !hint.cut };
}
const show = (kind: "near" | "closest", foods: Food[]): Answer => ({ kind, foods, hold: holdOf(foods[0]!.hold) });

const isName = (asked: string[]) => ENTRIES.some(({ phrases }) => phrases.some((phrase) => phrase.join("") === asked.join("")));
function lookUp(asked: string[], exactly = false): Answer | undefined {
  // "Just pork loin" is the loin, and no other cut.
  if (asked.length > 2 && /^(?:just|only)$/.test(asked[0]!) && isName(asked.slice(1))) return lookUp(asked.slice(1), exactly);
  const listedAs = GUIDE.find(({ text }) => text === asked.join(" "));
  if (listedAs && !isName(asked)) return answer(listedAs.hint, asked);
  const foods = named(asked);
  if (foods.length > 0) return { kind: "match", foods };
  if (exactly) return undefined;
  // The food is listed, only not with everything they said about it.
  const bare = asked.filter((word) => !ASIDE.has(word));
  const plain = bare.length < asked.length && !asked.some((word) => NOT_THE_SAME.has(word)) ? named(bare) : [];
  const says = (food: Food) => tokensOf(food.name).filter((word) => asked.includes(word)).length;
  if (plain.length > 0) return show("near", few([...plain].sort((a, b) => says(b) - says(a))));
  // "Kids menu nuggets" are nuggets.
  const said = guided(asked, false);
  const hint = said?.supplies && asked.length > 2 && mentioned(asked).length > 0 && GUIDE.some(({ hint, text }) => hint === said && EVERYDAY.has(text) && asked.includes(text)) ? undefined : said?.supplies && !GUIDE.some(({ hint, words }) => hint.supplies && asked.slice(-words.length).join(" ") === words.join(" ")) && headed(asked).length > 0 ? undefined : said;
  if (hint?.supplies || (hint && answer(hint, asked).kind === "paper")) return answer(hint, asked);
  if (asked.some((word) => NOT_THE_SAME.has(word))) return { kind: "none", foods: [] };
  const plainer = SHAPES.has(bare.at(-1) ?? "") ? named(bare.slice(0, -1)) : [];
  if (plainer.length > 0) return show("closest", few(plainer));
  // "Just crab legs" is crab legs, though "legs" alone would be chicken.
  const longest = hint && [4, 3, 2].map((size) => asked.filter((word) => !/^(?:just|only|please|pls)$/.test(word)).slice(-size)).find((words) => words.length < asked.length && isName(words));
  if (longest && !GUIDE.some((one) => one.hint === hint && one.words.length >= longest.length && ` ${asked.join(" ")} `.includes(` ${one.text} `))) return show("closest", few(named(longest)));
  if (hint) return answer(hint, asked);
  const near = headed(asked);
  if (near.length > 0) return show("closest", near);
  const flavor = said && !hint ? undefined : guided(asked, true);
  // "Yogurt strawberry" is a yogurt.
  const first = bare.length > 1 ? named(bare.slice(0, -1)) : [];
  if (flavor) return first.length > 0 ? show("closest", few(first)) : answer(flavor, asked);
  return first.length > 0 && !WORDS.has(bare.at(-1)!) ? show("closest", few(first)) : undefined;
}

/** "Pork and beans" is one thing, so its "and" comes out before a list is split at every other one. */
const JOINED = [...HINTS.map((hint) => hint.ask), ...FOODS.flatMap((food) => [food.name, food.aka])]
  .flatMap((text) => text.toLowerCase().split(", "))
  .filter((name) => / and /.test(name))
  .map((name) => name.replace(/s$/, "").split(" and "))
  .map(([before, after]) => new RegExp(`\\b(${before!.replace(/s$/, "")}s?)\\s*(?:\\band\\b|\\bn\\b|[&+])\\s*(?=${after}(?:e?s)?\\b)`, "gi"));
/** In a list of these, "at" is "and". */
const TAGALOG = /\b(?:itlog|manok|baboy|baka|isda|bigas|karne|gatas|hipon|sugpo|asukal|asin|kape|keso|liempo|giniling|tinapa|kanin)\b/i;
/** Whole names with an "and" in them, for the kit's reader of orders. */
const WITH_AND = [...HINTS.map((hint) => hint.ask), ...FOODS.flatMap((food) => [food.name, food.aka])].flatMap((text) => text.split(", ")).filter((name) => / and /i.test(name));
/** Our own names with an "and" inside: a "no" to one is one "no". */
const OWN_AND = FOODS.map((food) => food.name.toLowerCase()).filter((name) => name.includes(" and "));
/** What was typed, at every new amount, comma, slash, "and" and "or". Slashes in "80/20" and "b/s" stay. */
const partsOf = (text: string): string[] => {
  const before = CUT.get(text);
  if (before) return before;
  if (CUT.size > 200) CUT.clear();
  const parts = splitOrder(text, { names: WITH_AND }).flatMap(partsWithin);
  CUT.set(text, parts);
  return parts;
};
const CUT = new Map<string, string[]>();
const partsWithin = (text: string): string[] =>
  JOINED.reduce((now, one) => now.replace(one, "$1 "), (TAGALOG.test(text) ? text.replace(/ at /gi, " and ") : text).replace(/\band\/or\b/gi, "and").replace(/\s(?:x\s?\d+|\d+\s?x)(?=\s)/gi, ",")).split(/,(?!\d)|[;&+\n]|(?<=[a-z]{3})\/(?=[a-z]{3})|\s(?:and|or|n|plus|also|yan)\s|(?<=[a-z]{3}|\d|\))(?<!\b(?:lbs|pcs|pkg|pkgs|doz|gal|ctn|ctns|box|bxs|excl|incl|exc|approx|mrs|no \d+))[.!]\s+(?=\S)/i);

/** "Eggs and egg rolls" is two things, and both are shown. */
function several(thing: string): Answer | undefined {
  const parts = partsOf(thing)
    .map((part) => coreOf(fold(part).replace(PACK, "").replace(AMOUNT, " ").trim()).asked)
    .filter((part) => part.length > 0);
  if (parts.length < 2) return undefined;
  return together(parts.map((part) => (repeats(part) ? undefined : (lookUp(part) ?? respelled(part))) ?? listed(part) ?? passing(part)));
}
/** "Wings whichever is cheaper" still names wings. */
function passing(part: string[]): Answer | undefined {
  const foods = part.some((word) => NOT_THE_SAME.has(word)) ? [] : mentioned(part);
  return foods.length > 0 ? show("closest", foods) : undefined;
}
function together(each: (Answer | undefined)[]): Answer | undefined {
  const foods = [...new Set(each.flatMap((part) => part?.foods ?? []))];
  const paper = each.some((part) => part?.kind === "paper" || part?.paper);
  if (foods.length === 0 && paper) return { kind: "paper", foods, hold: holdOf("paper") };
  if (each.some((part) => part?.kind === "supplies") && foods.length === 0) return { kind: "supplies", foods: [] };
  if (foods.length === 0) return undefined;
  const all = each.every((part) => part?.kind === "match");
  return { ...(all ? { kind: "match", foods } : show("closest", foods)), ...(paper ? { paper } : {}) };
}

const repeats = (words: string[]) => new Set(words).size < words.length;
/** "Milk eggs butter": nothing but names, one after another. */
function namesIn(asked: string[]): string[][] {
  const names: string[][] = [];
  for (let i = 0; i < asked.length; ) {
    const size = [4, 3, 2, 1].find((count) => {
      const part = asked.slice(i, i + count);
      // "Turkey chops" isn't two foods, but "wings thighs drumsticks" is three.
      if (part.length < count || (count === 1 && i > 0 && CUTS.has(part[0]!) && !(PIECES.has(part[0]!) && PIECES.has(asked[i - 1]!)))) return false;
      return isName(part) || GUIDE.some(({ hint, text: name }) => !hint.flavor && !hint.dish && name === part.join(" "));
    });
    if (!size) return [];
    names.push(asked.slice(i, i + size));
    i += size;
  }
  // A beef burrito is a burrito.
  return names.length > 2 || (names.length === 2 && (repeats(asked) || !MADE.has(asked.at(-1)!))) ? names : [];
}
/** Two names side by side could still be one thing, "butter cookies", so they're only close. */
function listed(asked: string[]): Answer | undefined {
  const names = namesIn(asked);
  if (names.length === 0) return undefined;
  const hit = together(names.map((name) => lookUp(name, true)));
  return hit && hit.kind === "match" && names.length === 2 && !repeats(asked) ? show("closest", hit.foods) : hit;
}
/** Do they ask about more than one thing? Then no single food can stand for the message. A word we don't know could be another. */
function severalIn(text: string): boolean {
  const cores = partsOf(text).map((part) => coreOf(part).asked);
  const names = cores.filter((asked) => mentioned(asked).length > 0 || guided(asked, true));
  const others = cores.filter((asked) => !names.includes(asked) && asked.some((word) => !WORDS.has(word) && !EVERYDAY.has(word) && !SAYS_NOTHING.has(word)));
  // "Chicken wings with rice" is two things, and "lasagna with meat" is one.
  const sides = text.split(/\swith\s/i);
  if (sides.length > 1 && sides.every((side) => mentioned(coreOf(side).asked).length > 0) && !isName(coreOf(text).asked)) return true;
  return names.length + others.length > 1 || cores.some((asked) => namesIn(asked).length > 2 || (repeats(asked) && mentioned(asked).length > 0));
}

/** Foods with a one-word name, one letter away from a word we don't know. "Jam" is a word, so it's never ham. */
function oneOff(word: string): Food[] {
  if (/[^a-z]/.test(word) || word.length < 2 || WORDS.has(word) || WORDS.has(single(word)) || EVERYDAY.has(word)) return [];
  return FOODS.filter((food) => slips(word, fold(food.name)) === 1);
}

/** "Ketchup packets" is ketchup. */
function unpacked(asked: string[]): Answer | undefined {
  const last = asked.at(-1)!;
  if (asked.length < 2 || !PACKS_LAST.has(last)) return undefined;
  const rest = asked.slice(0, -1);
  // "Pineapple can" is canned pineapple.
  const canned = last === "can" || last === "tin" ? named([...tokensOf("canned"), ...rest]) : [];
  return canned.length > 0 ? { kind: "match", foods: canned } : lookUp(rest, true);
}

/** What's typed so far, when it could still become one of our foods. */
function started(asked: string[], known = false): Answer | undefined {
  const last = asked.at(-1) ?? "";
  if (last.length < 2 || (WORDS.has(last) && !known)) return undefined;
  const fits = (phrase: string[]) => asked.slice(0, -1).every((word) => phrase.includes(word)) && phrase.some((word) => word.startsWith(last));
  // "But" can still become butter. "This" isn't on its way to thighs.
  const real = asked.length === 1 && (EVERYDAY.has(last) || EVERYDAY.has(`${last}s`));
  const foods = ENTRIES.filter(({ phrases }) => (real ? phrases[0]![0]!.startsWith(last) : phrases.some(fits))).map(({ food }) => food);
  if (foods.length > 0) return { kind: "start", foods };
  const hint = known || real ? undefined : GUIDE.find(({ words }) => words.join(" ").startsWith(asked.join(" ")))?.hint;
  return hint && answer(hint, asked);
}

/** The words that name the food, without sizes, grades and packs. */
function coreOf(text: string): { full: string[]; core: string[]; asked: string[] } {
  const full = tokensOf(text);
  const core = full.filter((word) => !SIZES.has(word) && !/\d/.test(word));
  // "Good" says nothing on its own, but canned goods is a name.
  const asked = named(core).length > 0 ? core : core.filter((word) => !NOISE.has(word));
  // "50lb sack rice": what it comes in is never the food.
  const loose = asked.length > 1 && named(asked).length === 0 && !GUIDE.some(({ text: name }) => name === asked.join(" ")) ? asked.filter((word, i) => i === asked.length - 1 || !CONTAINERS.has(word)) : asked;
  return { full, core, asked: loose.length > 0 ? loose : core };
}

/** "Bone-in" or "unbreaded" and no food: whatever one order line prints all of. */
function printedAs(asked: string[]): Food[] {
  if (asked.every((word) => TOO_PLAIN.has(word))) return [];
  return ENTRIES.filter(({ phrases, lines }) => lines.some((line) => asked.every((word) => line.has(word))) || (asked.every((word) => ASIDE.has(word) && phrases[0]!.includes(word)))).map(({ food }) => food);
}

/** The same words with the spelling put right, when that finds something. */
function respelled(asked: string[]): Answer | undefined {
  const fixed = mended(asked);
  if (fixed.join(" ") === asked.join(" ")) return undefined;
  const hit = lookUp(fixed);
  return hit && hit.kind !== "none" ? hit : undefined;
}

/** The best reading, with any food that's only a letter away beside it. */
function search(thing: string): Answer | undefined {
  const hit = read(thing);
  const near = oneOff(fold(thing)).filter((food) => !hit?.foods.includes(food));
  if (near.length === 0) return hit;
  const others = hit?.foods ?? [];
  return show("closest", hit?.kind === "match" || hit?.kind === "start" ? [...others, ...near] : [...near, ...others]);
}

/** "1% milk" is the milk they'd mean, but no order prints a percentage. */
function read(thing: string): Answer | undefined {
  const hit = readAs(thing);
  return hit?.kind === "match" && /\d ?(?:%|percent)/i.test(thing) && hit.foods.every((food) => food.name.toLowerCase().includes("milk")) ? show("closest", hit.foods.slice(0, 1)) : hit;
}

/** What the words lead to, best reading first: exactly as typed, then spelled right, then anything looser. */
function readAs(thing: string): Answer | undefined {
  // Low-fat and reduced-fat milks are in the orders. The percentage isn't, so that's only close.
  const text = /^[12] ?%$/.test(thing) ? "reduced fat milk" : /\bmilk\b/i.test(thing) ? thing.replace(/\b[12] ?(?:%|percent)/gi, " reduced fat ") : thing;
  const { full, core, asked } = coreOf(fold(text).replace(PACK, ""));
  const canned: Answer = { kind: "match", foods: byId("canned") };
  // "#10 can" is a can and nothing else.
  if (full.length > 1 && full.every((word) => SIZES.has(word) || /\d|^(?:can|tin)$/.test(word)) && full.some((word) => /^(?:can|tin)$/.test(word))) return canned;
  if (asked.every((word) => NOISE.has(word)) || (asked.length === 1 && full.length > 1 && PACKS_LAST.has(asked[0]!))) return undefined;

  // "Pork chops and pork loin" is two foods, though a pork chop is from the loin.
  const twice = repeats(asked) ? listed(asked) : undefined;
  const exact = several(text) ?? (twice?.kind === "match" ? twice : undefined) ?? lookUp(full, true) ?? twice ?? lookUp(asked, true) ?? unpacked(asked);
  if (exact) return exact;
  const like = printedAs(asked);
  if (like.length > 0) return { kind: "match", foods: like };
  // "Chick" is most of chicken before it's a misspelling of chuck.
  const soon = started(asked);
  if (soon?.kind === "start") return soon;
  const whole = mended(core);
  const fixed = named(whole).length > 0 ? whole : mended(asked);
  const right = fixed.join(" ") === asked.join(" ") ? undefined : (lookUp(fixed, true) ?? unpacked(fixed));
  const list = right ?? listed(asked) ?? listed(fixed);
  if (list) return list;
  const loose = soon ?? lookUp(asked);
  if (loose && asked.every((word) => WORDS.has(word))) return loose;
  return respelled(asked) ?? loose ?? started(asked, true);
}

/** What they typed, one key to a word, so words taken off the front or back of one come off the other. */
function split(typed: string): { raw: string[]; keys: string } {
  const raw = typed.split(/\s+/).filter(Boolean);
  return { raw, keys: raw.map((word) => fold(word).replace(/ /g, "_") || "_").join(" ") };
}
const count = (text: string) => text.split(" ").filter(Boolean).length;

/** "Do you have 21/25 shrimp?" is a question about 21/25 shrimp. */
function heard(typed: string): { thing: string; asking: boolean } {
  const { raw, keys } = split(typed);
  let from = 0;
  let to = raw.length;
  let left = keys;
  // "We're opening a cafe and need coffee": the asking starts at a later clause.
  for (let i = 1; i < raw.length - 1 && !ASKING.test(`${left} `); i += 1) {
    if (!/[,.;:!?]$/.test(raw[i - 1]!) && !/^(?:and|so|but|then)$/i.test(raw[i - 1]!)) continue;
    const rest = keys.split(" ").slice(i).join(" ");
    if (ASKING.test(`${rest} `)) [from, left] = [i, rest];
  }
  const start = from;
  const front = ASKING.exec(`${left} `)?.[0] ?? (ENDS_ASKING.test(left) ? ASKING_IF.exec(left)?.[0] : undefined) ?? ANY_OF.exec(left)?.[0];
  if (front && count(front) < raw.length) {
    from = start + count(front);
    left = keys.split(" ").slice(from).join(" ");
  }
  for (let end = ENDING.exec(left); end && end.index > 0; end = ENDING.exec(left)) {
    left = left.slice(0, end.index);
    to = from + count(left);
  }
  const thing = raw.slice(from, to).join(" ").replace(/[?!.,;:]+$/, "");
  const undated = thing.replace(DATE, "").replace(/^[\s,]+|[\s,]+$/g, "");
  return { thing: undated || thing || typed, asking: front !== undefined };
}

const OWNED = new Set([...OWN].map(single));
const isOurs = (name: string) => FOODS.some((food) => fold(food.name) === fold(name));
const isFood = (word: string) => OWNED.has(single(word));
/** Our own names that would read as a "no": "fat free milk" is one of the milks. */
const NAMES = FOODS.flatMap((food) => [food.name, ...food.aka.split(", ").filter(Boolean)]).filter((name) => saysNo(name) || dietRequest(name, { isFood }));

/** "Do you have enough wings", "to keep out back": a question and a place, and neither is a no. */
const asked = (text: string) => text.replace(/\b(do|will|would|did) (you|u|yall|you guys) have (?:enough|plenty(?: of)?)\b/gi, "$1 $2 have").replace(/\bout (?=back|front)|\b(?:is|are|was) out (?=sick|today|this week|of town|of the office)/gi, "");

/** Words that can turn a sentence around, so a name or an order line having them proves nothing. */
const TURNS = new Set("go back less hold stay stays over was off down out cut cutting take return drop left".split(" "));
/** Ours, as they're written: "skinless", "ribs", "manok". */
const OURS = new Set([...WORDS, ...[...FOODS.flatMap((food) => [food.name, food.aka, food.says ?? ""]), ...HINTS.map((hint) => hint.ask), "buffalo tiger idaho russet gulf pacific atlantic alaskan angus wagyu choco norte na trying percent center eggo spair scampi aged porkchop porkchops stir"].flatMap((text) => fold(text).split(" "))].filter((word) => !TURNS.has(word)));
/** "Tail off", "over 100 people", "any left" and "is it ok to order" turn nothing around. */
const CHATTY =
  /\bby any chance\b|\b(?:been )?trying to find\b|\bon[- ]island\b(?: forever)?|\bany chance (?:of|you|u)\b|\bwhen (?:you|u) (?:get|have) a (?:chance|minute|sec)\b|\blet me know\b|\bswing by\b|\bhook (?:me|us|it) up with\b|\bcame(?: in| on|$)|\b(?:is|are|its|it['’]s) (?:\w+ )?working\b|\bor is (?:that|it) too (?:small|little|much|late|early)\b|\bchecking (?:on|in)\b|\bfollowing up (?:on|about)\b|\bhappen to (?=have|carry|sell|stock)|\bsorry to bother(?: you)?\b|\b(?:its|it['’]s|this is) \w+ (?:from|at|with)\b|\brunning an?\b|\b(?:gonna|going to) (?=need|want|order)|^(?:hey |hi )?yo\b|\brn$|\bwhen (?:you|u)['’]?ll\b|\bsnack shack\b|\bhungry (?=teen|kids|people|crew|guests|boys|girls)|\bmam\b|\b(?:lol|lmao|(?:ha){2,}h?|(?:he){2,}|omg|btw|fyi|ppl)\b/gi;
const HARMLESS =
  /\b(?:skin|tail|cap|head|shell|lip|bone)[ -]?(?:on|off|in)\b|\b(?:over|down) (?=\d)|(?<=\d )(?:down|over)\b|\bbaby back\b|\bspare(?=[ -]?ribs?\b)|\bno more than (?=\d)|\bright now\b|\b(?:whichever|whatever)(?: is|['’]?s)? (?:cheaper|cheapest|cheap|fresher|best|available)\b|\bis it ok(?:ay)? to\b|\bis there a limit on\b|\b(?:we are |we['’]?re )?running low on\b|\bwe go through\b|(?<=\bdo (?:you|u|yall|you guys) )still\b|(?<=\b(?:any|(?:you|u|yall)(?: guys)?(?: still)? (?:have|got))\b[^,.;]{1,30})\bleft\b|\bis (?:fine|good|ok|okay)$|^\W*but\b|\bbut\W*$|\bbut (?=double|just|need|we need|unbreaded)|\bto[- ]go (?=box|cont|cup|bag|tray)|\btake[- ]?out (?=box|cont|cup|bag|tray)|\bout of(?=.*\bdo you have\b)|(?<=\bsupply )that\b|\bthat (?=lasts|comes)|\balready (?=cooked|sliced|cut|breaded|baked|made)/gi;
/** Asking and counting in Japanese. */
const JAPANESE = /ありますか|ありませんか|あります|ください|下さい|お願いします|お願い|欲しいです|欲しい|ほしい|いくらですか|いくら|ですか|です|在庫|値段|価格|注文|冷凍|冷蔵|ケース|パック|キロ|ポンド|今週|来週|明日|今日|まで|[箱個本袋枚缶とをがはのに、。]/g;
/** Verbs and the like. A real word is never taken for one of ours with a slip in it: "breaking" isn't breading. */
const isReal = (word: string) => [word, word.replace(/(?:ing|ed)$/, ""), word.replace(/(?:ing|ed)$/, "e"), word.replace(/(.)\1(?:ing|ed)$/, "$1")].some((one) => one.length > 1 && EVERYDAY.has(one));
const isOurWord = (word: string) => OURS.has(word) || (!isReal(word) && WORDS.has(single(word)) && !TURNS.has(word));
/** Words in it that a plain search or order wouldn't have. A slip we can put right isn't one. */
function strange(text: string): string[] {
  const verbs: string[] = [];
  const clean = asked(text)
    .replace(/\bb\/s\b/gi, "boneless skinless")
    .replace(/\bp ?(?:&|and|n) ?d\b/gi, "peeled deveined")
    .replace(CHATTY, " ")
    .replace(HARMLESS, " ")
    .replace(/[a-z]+/gi, (word) => {
      const low = word.toLowerCase();
      if (OURS.has(low)) return word;
      if (isReal(low)) {
        verbs.push(...unsureWords(low, () => false));
        return word;
      }
      const known = tokensOf(low);
      return known.length > 0 && known.every((one) => OURS.has(one)) ? known.join(" ") : (spelled(single(low)).find((one) => FOOD_WORDS.has(one) && slips(single(low), one) === 1) ?? word);
    });
  // Whatever they say stays, stays away. And Japanese we can't read beside a food could say anything.
  verbs.push(...(clean.match(/\bstays?\b/gi) ?? []), ...(clean.replace(JAPANESE, "").match(/[\u3040-\u30ff\u3400-\u9fff]+/g) ?? []));
  if (verbs.length > 0) return verbs;
  return unsureWords(clean, isOurWord, splitOrder(clean, { names: WITH_AND }), (part) => mentioned(coreOf(part).asked, true).length > 0);
}

/** "We need", "do you carry", "please send": what comes next is what they're after. */
const WANTS =
  /\b(?:needs?|wants?|(?:wanna|want to|like to|trying to|hoping to|love to) (?:try|get|order|buy|have|grab)|(?:please|pls|just|and|also|can (?:you|u|yall)) (?:send|bring|add|quote|do|get)|send|gimme|(?:give|get|bring|send) (?:me|us)|orders? (?:of|for)|(?:looking|asking|searching) for|(?:you|u|ya|yall)(?: guys)?(?: all| still)? (?:have|got|carry|sell|stock|do)|prices? (?:on|for|of)|specials on|get (?:more|some))\s+(?:enough )?/gi;
/** Said first, any of these turns "need" around: "nobody needs", "the last thing I need", "if I wanted". */
const DOUBT = /\b(?:no|not|nobody|never|no one|none|last|why|who|stop|quit|don['’]?t|doesn['’]?t|didn['’]?t|hardly|rarely|used|thought|wish|if|until|without|longer|instead|supposed|pretend|keep|keeps|wrong|mistake|less|sick|tired|hates?|to have)\b/i;
/**
 * Do they plainly ask for every food they name? "Our fryer's finally fixed so send nuggets" does, whatever else it says.
 * A food named any other way beside words we don't know, "the ham has to go", still isn't guessed at.
 */
function plainlyAsked(text: string): boolean {
  let asks = false;
  for (const clause of asked(text).split(/[,.;!?]+(?!\d)|\s(?:so|because|cause|cuz|since)\s/i)) {
    const names = (part: string) => mentioned(coreOf(part).asked, true).length > 0 || Boolean(guided(coreOf(part).asked, false)?.foods);
    const odd = strange(clause).length > 0;
    const want = [...clause.matchAll(WANTS)].find((one) => names(clause.slice(one.index + one[0].length)));
    if (!names(clause)) {
      // "Send ham. Actually, bin it": it could be the ham.
      if (odd && /\b(?:it|that|them|those)\b/i.test(clause)) return false;
      continue;
    }
    // The rest of a list: "need rice, flour and sugar".
    if (!want && asks && !odd) continue;
    if (!want) return false;
    asks = true;
    if (!odd) continue;
    const before = clause.slice(0, want.index);
    // What it's for can be anything: "okra for gumbo".
    const after = clause.slice(want.index + want[0].length).replace(/\s(?:for|at)\s.*$/i, "");
    if (names(before) || DOUBT.test(before) || !names(after) || strange(want[0] + after).length > 0) return false;
  }
  return asks;
}

/** "The last thing I need is ham": every word is an ordinary one, and it's still a no. */
const TURNED = /\b(?:bin|toss|dump|chuck|trash|junk|scrap|kill|nuke|void) (?:both|all|it|them|those|that|the lot|everything)\b|\bsend (?:\S+ ){1,4}back\b|\boff (?:my|our|the) (?:invoice|bill|order|account)\b|\b(?:last thing|nobody|no one|never(?! frozen)|why would|stop|pretend|(?:do|did) (?:you|u) have to)\b/i;

/** A search as we read it. When it could mean something else, nothing is listed and they can ask to see what we'd have shown. */
export function find(query: string): Found {
  try {
    return lookFor(query);
  } catch {
    // Whatever went wrong in here, the page stays up with their words in the box, and they can ask as usual.
    return { kind: "none", typed: query.trim(), sentence: true, foods: [] };
  }
}
/** The same with nothing caught, so the checks hear about it. */
export const lookFor = (query: string): Found => changedTo(query) ?? anotherPack(query) ?? eitherWay(query) ?? inHolds(query) ?? asTheyAsked(query);
function asTheyAsked(query: string): Found {
  const found = plainlyLeftOut(ordered(query));
  // None of our orders say a food was smoked, or that it wasn't.
  return found.foods.length > 0 && !found.unsaid && howsOut(query).smoked ? { ...found, unsaid: "smoked" } : found;
}
/** Nothing on the page is ever named as left out. */
function plainlyLeftOut(found: Found): Found {
  if (!found.out || found.foods.length === 0) return found;
  const out = found.out.filter((name) => !found.foods.some((food) => tokensOf(name).every((word) => tokensOf(food.name).includes(word)) || ENTRIES.some((entry) => entry.food === food && entry.phrases.some((phrase) => phrase.join(" ") === tokensOf(name).join(" ")))));
  return out.length === found.out.length ? found : { ...found, ...(out.length > 0 ? { out } : { out: undefined, no: undefined }) };
}
function ordered(query: string): Found {
  const found = inTheirOrder(query, guardedBy(query, readAll(query)));
  if (found.foods.length > 0 || found.no !== "unsure" || found.closed || found.listedAs) return found;
  // "Chicken, nothing cooked": the food was plain enough, so it's looked up by itself and then held to the rest.
  const { said: isSaid, left } = howsOut(query);
  if (!isSaid || saysNo(left, NAMES) || UNWANTED.test(left) || !partsOf(left).some(isOne)) return found;
  const read = readAll(left);
  if (read.foods.length === 0 || read.no) return found;
  const shown = guardedBy(query, { ...read, kind: read.kind === "match" ? "closest" : read.kind, whole: false });
  return { ...inTheirOrder(left, shown), typed: found.typed, sentence: found.sentence };
}

/** How a food comes, as the order lines and names print it, and the ways people write it. */
const HOWS: Record<string, RegExp> = {
  breaded: /^bread(?:ed|ing)$/, cooked: /^(?:pre[- ]?|fully )?cooked$/, raw: /^(?:raw|uncooked)$/, smoked: /^smoked$/, boneless: /^boneless$/, "bone-in": /^bone[- ]?in$/, sliced: /^(?:pre[- ]?)?sliced$/, diced: /^(?:pre[- ]?)?diced$/, canned: /^(?:canned|tinned)$/,
};
const OTHER_WAY: Record<string, string> = { breaded: "unbreaded", cooked: "raw", raw: "cooked" };
const A_HOW = "(?:breaded|breading|(?:pre[- ]?|fully )?cooked|raw|uncooked|smoked|boneless|bone[- ]?in|(?:pre[- ]?)?sliced|(?:pre[- ]?)?diced|canned|tinned)";
const A_NO = "(?:(?:is|are|was|were)(?:n['’]?t| not)|ain['’]?t|not|no|non|nothing|none|never|without|w/o|skip|minus|except|avoid|anything but|exclude|omit|hold|(?:do ?n['’]?t|do not) (?:want|need|like|send)(?: it)?)";
const NO_HOW = new RegExp(`(?<![\\w-])${A_NO}(?: (?:been|be|any|the|a|of|your|that|thats|that['’]s|is|are|in|which|anything))*[ -]+(${A_HOW}(?:(?:(?:, ?${A_HOW})*,? (?:or|nor) (?:any )?|(?:,? and |, ?)(?:no |not )|/)${A_HOW})*)(?![\\w-])([^,;.:!?()\\n]*)`, "gi");
/** Where the food after it stops: "no breaded chicken for the kids". */
const HOW_ENDS = /\s(?:and|but|for|please|pls|plz|with|just|only|instead|this|thanks|thx|we|i|need|want|send|by|on)\b.*|\d.*/i;
interface HowsOut { said: boolean; smoked: boolean; left: string; outFor: (food: Food) => string | undefined; wayOf: (food: Food) => string | undefined }
const HOWS_SAID = new Map<string, HowsOut>();
const LINES_OF = new Map<string, { hows: string[]; line: string }[]>();
/** Each order line of a food, as the ways it says it came. What's in the name is true of all of them. */
function linesOf(food: Food): { hows: string[]; line: string }[] {
  const known = LINES_OF.get(food.id);
  if (known) return known;
  const isIn = (how: string, text: string) => new RegExp(`(?<![\\w-])${how.replace("-", "[- ]?")}(?![\\w-])`, "i").test(text) || (how === "bone-in" && WITH_BONES.has(food.id));
  const lines = (food.says ?? "").split(";").map((line) => ({ hows: Object.keys(HOWS).filter((how) => isIn(how, `${food.name} ${line}`)), line }));
  LINES_OF.set(food.id, lines);
  return lines;
}
/**
 * "Chicken, no breaded chicken": how a food is prepared is a fact about it, whatever word comes after it.
 * With a food after it, it's said of that food. With none, or only "cuts" or "ones", it's said of what came before, and with nothing before it, of everything.
 * A food that came both ways is still there for the way they'd take.
 */
function howsOut(text: string): HowsOut {
  const known = HOWS_SAID.get(text);
  if (known) return known;
  // "No breaded shrimp left, send 4", "nuggets, or if no canned beans": no more than what the search takes for a "no" is one here.
  const typed = NO_HOW.test(askedPlainly(text)) ? runningOut(noThanks(spelledOut(text))).replace(/=(?=yes|no\b)/gi, " ").replace(/\b(no|yes) (?=[^,;.\n]+ yes\b)/gi, "$1, ") : "";
  NO_HOW.lastIndex = 0;
  const parts: { about: Food[]; hows: string[] }[] = [];
  const before = limit;
  limit = Infinity;
  let left = "";
  let at = 0;
  for (const { 0: all, 1: list = "", 2: after = "", index } of typed.matchAll(NO_HOW)) {
    const hows = Object.keys(HOWS).filter((how) => list.split(/,? (?:or|and|nor) |, ?|\//i).some((one) => HOWS[how]!.test(one.replace(/^(?:no|not|any) /i, "").trim().toLowerCase())));
    const foods = (words: string) => things(words).flatMap(({ hit }) => hit.foods);
    const theirs = foods(after.replace(HOW_ENDS, ""));
    const stop = HOW_ENDS.exec(after)?.[0] ?? "";
    left += typed.slice(at, index);
    at = index + all.length - stop.length;
    parts.push({ about: theirs.length > 0 ? theirs : foods(typed.slice(0, index)), hows });
  }
  limit = before;
  const refused = (food: Food) => parts.filter(({ about }) => about.length === 0 || about.includes(food)).flatMap(({ hows }) => hows);
  const read: HowsOut = {
    said: parts.length > 0,
    smoked: parts.some(({ hows }) => hows.includes("smoked")),
    left: `${left}${typed.slice(at)}`.replace(/[\s,;]+$/, "").trim(),
    outFor: (food) => {
      const no = parts.length > 0 ? refused(food) : [];
      const lines = linesOf(food);
      return no.length > 0 && lines.every(({ hows }) => no.some((how) => hows.includes(how))) ? no.find((how) => lines[0]!.hows.includes(how)) : undefined;
    },
    wayOf: (food) => {
      const no = parts.length > 0 ? refused(food) : [];
      const lines = linesOf(food);
      const left = lines.filter(({ hows }) => !no.some((how) => hows.includes(how)));
      if (left.length === 0 || left.length === lines.length) return undefined;
      return no.map((how) => OTHER_WAY[how]).find((way) => way && left.every(({ line }) => new RegExp(`(?<![\\w-])${way}(?![\\w-])`).test(line)));
    },
  };
  if (HOWS_SAID.size > 50) HOWS_SAID.clear();
  HOWS_SAID.set(text, read);
  return read;
}
/** "No braded cuts", "no bonless ones": a slip in what they're refusing is put right before anything else reads it. */
const PLAIN_HOWS = "breaded breading cooked precooked uncooked smoked boneless sliced diced canned tinned".split(" ");
/** Words of their own, a letter or two away from one of those. */
const OTHER_HOWS = new Set("spiced soaked blended coated crooked candied brewed breathing corked beaded brined".split(" "));
const REFUSED_WORDS = new RegExp(`(?<![\\w-])(${A_NO} )([^,;.:!?()\\n]+)`, "gi");
export const refusedPlainly = (typed: string): string =>
  typed.replace(REFUSED_WORDS, (_, no: string, words: string) => no + words.replace(/(?<![\w'’-])[a-z]{4,11}(?![\w'’-])/gi, (word) => {
    const now = word.toLowerCase();
    if (OTHER_HOWS.has(now) || WORDS.has(now) || WORDS.has(single(now)) || EVERYDAY.has(now) || isReal(now) || FOOD_WORDS.has(spelled(single(now))[0]!) && !PLAIN_HOWS.includes(spelled(now)[0]!)) return word;
    const far = PLAIN_HOWS.map((how) => [slips(now, how), how] as const).filter(([count, how]) => how[0] === now[0] && count <= (now.length > 5 ? 2 : 1)).sort(([a], [b]) => a - b);
    return far.length > 0 && far[0]![0] !== far[1]?.[0] ? far[0]![1] : word;
  })).replace(new RegExp(`\\bnothing (?:(?:that|which)(?:['’]s| is) )?(?=${A_HOW}(?![\\w-]))`, "gi"), "not ");

const PACK_OF = "(\\d[\\d./]*[ -]?(?:lbs?|pounds?|#|oz|ounces?|kg|gal(?:lons?)?|ct)(?![a-z])\\.?)";
const PACKED_IN = "((?: ?(?:bags?|sacks?|cases?|box(?:es)?|packs?|jugs?|tubs?|cans?))?)";
const OTHER_PACK = new RegExp(`(?<![\\w-])(?:no|not|skip|without) (?:the |any )?${PACK_OF}${PACKED_IN} (?:of )?([a-z][a-z -]*?)[,;.]? (?:but |and |just |only |need |want |we |i |please |pls )*${PACK_OF}${PACKED_IN}(?: (?:of )?([a-z][a-z -]*?))??(?: (?:only|please|pls|instead|is fine|thanks|ones?))*(?=\\s*(?:$|[,;.!?\\n]))[,;.]?`, "i");
/** "No 10 lb bags of rice, 25 lb only" still wants rice, and only we can say what size it comes in. */
function anotherPack(query: string): Found | undefined {
  const said = OTHER_PACK.exec(query);
  if (!said) return undefined;
  const [all, , box = "", food = "", pack = "", other = "", again = ""] = said;
  if (!isOne(food) || partsOf(food).length !== 1 || (again && tokensOf(again).join(" ") !== tokensOf(food).join(" "))) return undefined;
  const inside = (other || box).trim();
  const packs = [`${pack.trim().replace(/[ -]?(?:lbs?|pounds?|#)\.?$/i, " lb").replace("-", " ")} ${inside ? `${inside} of ` : ""}${food.toLowerCase()}`];
  const rest = `${query.slice(0, said.index)} ${query.slice(said.index + all.length)}`.replace(/^[\s,;.]+|[\s,;]+$/g, "");
  const base = { typed: query.trim(), sentence: isSentence(query) };
  const found = partsOf(rest).some(isOne) ? lookFor(rest) : undefined;
  // "Actually no rice, just eggs": with the rice off the order, its pack isn't worth asking about.
  const its = things(food).flatMap(({ hit }) => hit.foods);
  if (found && its.length > 0 && its.every((one) => isRefused(one, rest))) return { ...found, ...base };
  const isIt = (one: Food) => things(food).some(({ hit }) => hit.foods.includes(one));
  if (found && found.foods.length > 0 && !found.foods.some(isIt) && found.foods.every((one) => !rulesOut(one, query))) return { ...found, ...base, many: true, whole: false, kind: found.kind === "match" ? "closest" : found.kind, packs };
  const foods = found ? [] : things(food).flatMap(({ hit }) => hit.foods).filter((one) => !rulesOut(one, query));
  return { ...base, kind: foods.length > 0 ? "closest" : "need", foods, packs, ...(foods.length > 0 ? { wanted: [{ name: food.toLowerCase(), foods }], every: true } : {}) };
}

const COUNTED = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const A_COUNT = /^(?:(?:please|pls|need|want|we need|i need|send|get|order|just|only) )*(\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten)[ -]?(cs|cases?|bags?|box(?:es)?|lbs?|pounds?|#)\.? ?(?:of )?(?:the |some )?(?=[a-z])/i;
const SAID_FIRST = "(?:(?:actually|oh|wait|sorry|no|and|but|then|just|so|please|pls|can|could|we|i|you|let['’]?s|['’]ll|we['’]ll|i['’]ll|i['’]d|we['’]d|like|rather|would|to)[, ]+)*";
const PUT_ANOTHER = "(?:(?:get|send|give|bring|order|add|need|want|take|have|do|use|go with|(?:make|do) (?:it|that|them|those)|(?:change|switch|swap) (?:it |that |them |those )?(?:to|for))(?: (?:me|us))? )";
const INSTEAD = new RegExp(`(?:[,;.!–—\\n]|\\s-\\s)\\s*${SAID_FIRST}(?:instead,? ${SAID_FIRST}${PUT_ANOTHER}([^;.!?\\n]+)|${PUT_ANOTHER}?((?:(?!\\binstead\\b)[^,;.!?\\n])+?),? instead(?! of)\\b)`, "i");
const SCRATCH_IT = /[,;.!–—\n-]+\s*(?:(?:actually|oh|wait|sorry|no wait|and|but|please|pls)[, ]+)*(?:scratch|cancel|drop|skip|forget|remove|nix|delete|no) (?:the |those |that |them |my )?([a-z][a-z' -]*?)\s*$/i;
interface Changed { gone: { words: string[]; name: string; foods: Food[]; count?: string }[]; before: string; next: string; after: string; scratched: boolean }
const CHANGED = new Map<string, Changed | null>();
/** "2 cases wings, get thighs instead": what's off the order, and what goes in its place. "If you're out, send thighs instead" still wants the wings. */
function changedIn(query: string): Changed | null {
  const known = CHANGED.get(query);
  if (known !== undefined) return known;
  const read = (): Changed | null => {
    const typed = askedPlainly(query);
    const said = INSTEAD.exec(typed);
    if (!said) return null;
    const next = (said[1] ?? said[2] ?? "").replace(/^(?:the|some) /i, "").replace(new RegExp(`(?:[\\s,]*\\b${POLITE})+\\s*$`, "i"), "").trim();
    let before = typed.slice(0, said.index);
    if (!next || /\b(?:if|unless|otherwise|or|not|don['’]?t|no)\b/i.test(next) || /\b(?:if|unless|otherwise|instead|in case)\b/i.test(before)) return null;
    // Scratched by name, it's only that one, and the rest of the order stands.
    const cross = SCRATCH_IT.exec(before);
    if (cross && !partsOf(cross[1]!).some(isOne)) return null;
    if (cross) before = before.slice(0, cross.index);
    // What they'd said no to before that is a "no" still.
    const parts = before.split(/[,;.!?\n]+/).filter((part) => !saysNo(asked(part), NAMES) && !UNWANTED.test(part));
    const pack = OTHER_PACK.exec(before);
    const each = (pack ? [...parts, pack[3]!] : parts).flatMap((part) => {
      const [all = "", count, unit = ""] = A_COUNT.exec(part.trim()) ?? [];
      const found = things(part);
      return found.filter(({ hit }) => hit.foods.length > 0).map(({ words, hit }) => ({ words, name: nameIn(part, words), foods: hit.foods, ...(all && found.length === 1 ? { count: `${count} ${unit}` } : {}) }));
    });
    const crossed = cross ? things(cross[1]!).flatMap(({ hit }) => hit.foods) : [];
    const gone = cross ? each.filter(({ foods }) => foods.some((food) => crossed.includes(food))) : each;
    // With more on the order than what was scratched, the search leaves that one out by itself.
    if (gone.length === 0 || (cross && each.length > gone.length)) return null;
    return { gone, before, next, after: typed.slice(said.index + said[0].length), scratched: Boolean(cross) };
  };
  const now = limit;
  limit = Infinity;
  const changed = /\binstead\b/i.test(query) ? read() : null;
  limit = now;
  if (CHANGED.size > 50) CHANGED.clear();
  CHANGED.set(query, changed);
  return changed;
}
/** What was swapped for something else, unless it's the very thing they swapped it for: "2 cases chicken, get wings instead". */
function isReplaced(food: Food, text: string): boolean {
  const changed = changedIn(text);
  if (!changed || !changed.gone.some(({ foods }) => foods.includes(food))) return false;
  const next = things(changed.next).flatMap(({ hit }) => hit.foods);
  return !next.includes(food) || !next.every((one) => changed.gone.some(({ foods }) => foods.includes(one))) || changed.gone.some(({ foods }) => foods.length === next.length);
}
const howMany = (count: string, unit: string) => {
  const many = /^an?$/i.test(count) ? 1 : /^\d+$/.test(count) ? Number(count) : COUNTED.findIndex((one) => one.toLowerCase() === count.toLowerCase());
  const each = /^c/i.test(unit) ? "case" : /^ba/i.test(unit) ? "bag" : /^bo/i.test(unit) ? "box" : "lb";
  return `${(each !== "lb" && COUNTED[many]) || many} ${each === "lb" || many === 1 ? each : each === "box" ? "boxes" : `${each}s`}`;
};
/** "2 cases wings, get thighs instead": the thighs, never the wings, and whether it's still two cases is theirs to say. */
function changedTo(query: string): Found | undefined {
  const changed = changedIn(query);
  if (!changed) return undefined;
  const { gone, before, next, after } = changed;
  const [all = "", count = "", unit = ""] = A_COUNT.exec(next) ?? [];
  const name = next.slice(all.length).replace(CONTEXT_AFTER, "").trim();
  const more = partsOf(after).filter(isOne);
  const nos = before.split(/[,;.!?\n]+/).filter((part) => (saysNo(asked(part), NAMES) || UNWANTED.test(part)) && !OTHER_PACK.test(before));
  const open = asTheyAsked([...nos.map((one) => `${one.trim()}; `), [name, ...more].join(", ")].join(""));
  const stays = (food: Food) => !rulesOut(food, query);
  const foods = open.foods.filter(stays);
  const base = { ...open, typed: query.trim(), sentence: isSentence(query), foods, all: open.all?.filter(stays), guess: undefined, packs: undefined };
  const one = partsOf(name).length === 1 && !/\d/.test(name);
  const old = gone.length === 1 ? gone[0]!.count?.split(" ") : undefined;
  const names = [...new Set(gone.map((each) => each.name))];
  const said = name.toLowerCase();
  const swap =
    gone.length > 1 && !changed.scratched ? `${said.charAt(0).toUpperCase()}${said.slice(1)} instead of ${names.map((each) => `the ${each}`).join(", ")} or ${names.length > 2 ? "all of them" : "both"}?`
    : one && count ? `${howMany(count, unit)} of ${said} instead?`
    : one && old ? `${howMany(old[0]!, old[1]!)} of ${said} instead?`
    : undefined;
  if (foods.length === 0) return { ...base, kind: open.kind === "match" || open.foods.length > 0 ? "need" : open.kind, no: open.foods.length > 0 ? "unsure" : open.no, out: undefined, wanted: undefined, every: false, ...(open.foods.length > 0 ? {} : { swap }) };
  return { ...base, kind: foods.length < open.foods.length || more.length > 0 ? "closest" : open.kind, many: open.many || more.length > 0, whole: false, ...(swap ? { swap } : { no: "out" as const, out: [...new Set([...names, ...(open.out ?? [])])] }) };
}
const CONTEXT_AFTER = /,? (?:for|by|before|until|on) (?:the |this |next )?(?:\d|today|tomorrow|tonight|week|mon|tue|wed|thu|fri|sat|sun|morning|lunch|dinner|monday)[^,;]*$/i;

const A_HOLD = "(?:(?:pre[- ]?)?froze(?:n)?|chilled|refrigerated|dry(?: goods?| foods?| storage)?|shelf[- ]stable)";
const HOLDS_OF = `(${A_HOLD}(?:(?:,? (?:or|and|nor) |, ?|/)(?:no |not )?${A_HOLD})*)`;
const HOLD_NOUN = "(?: (?:stuff|items?|foods?|goods?|ones?|kinds?|types?|hold|section|things?|products?|please|pls|plz|thanks|thx|tnx|ty|salamat|thank you))*";
/** Where a word for a hold stops being about the food after it: "no frozen beef" is one kind of beef, and "beef, no frozen" is all of it. */
const HOLD_ENDS = "\\)?(?=\\s*(?:$|[,;.!?\\n)]|\\d|(?:and(?! (?:raw|cooked|boneless|breaded|smoked|sliced|nonfat|fresh)\\b)|but|for|this|plus|also|just|only|need|we|i|with)\\b))";
const NO_HOLD = new RegExp(
  `(?:\\s*[,;(\\u2013\\u2014-]\\s*|\\s+|^)(?:(?:but|and|please|pls|as long as|if) )*(?:(?:that|which|it|they)(?:['’]?s|['’]?re)? )?(?:(?:is|are|was|were)(?:n['’]?t| not)|ain['’]?t|not|no|non|nothing|none|never|without|w/o|skip|minus|except|avoid|anything but|(?:i |we )?(?:do ?n['’]?t|do not) (?:want|need|like|send)(?: it)?)(?: (?:been|be|any|the|a|from|anything|of|your|previously|that|was|is|in|which))*[ -]+${HOLDS_OF}${HOLD_NOUN}${HOLD_ENDS}` +
    `|(?:\\s*[,;(\\u2013\\u2014-]\\s*|\\s+|^)(?:only|just)(?: the| your)? ${HOLDS_OF}${HOLD_NOUN}${HOLD_ENDS}|(?:\\s*[,;(\\u2013\\u2014-]\\s*|\\s+|^)${HOLDS_OF}(?: (?:stuff|items?|foods?|goods?|ones?))? only${HOLD_NOUN}${HOLD_ENDS}`,
  "gi",
);
const isHoldOf = (text: string): HoldId[] => [...(/froze/i.test(text) ? ["frozen" as const] : []), ...(/chilled|refrig/i.test(text) ? ["chilled" as const] : []), ...(/dry|shelf/i.test(text) ? ["dry" as const] : [])];
interface HoldsOut { left: string; said: boolean; outFor: (food: Food) => boolean }
const HOLDS_SAID = new Map<string, HoldsOut>();
/**
 * "Beef, no frozen": the hold is something every row prints, so none of that hold's beef is shown.
 * It's said of what came before it. "Beef no frozen, 3 cs waffles" still wants the waffles, and with nothing before it, it's said of everything.
 */
function holdsOut(text: string): HoldsOut {
  const known = HOLDS_SAID.get(text);
  if (known) return known;
  const typed = askedPlainly(text).replace(/\b(?:frz|fz|fzn|frzn|froz)\b/gi, "frozen").replace(/\bunfrozen\b/gi, "not frozen");
  const parts: { before: Food[]; out: HoldId[] }[] = [];
  let left = "";
  let at = 0;
  for (const found of typed.matchAll(NO_HOLD)) {
    const [all, no, just, only] = found;
    const named = isHoldOf(no ?? just ?? only ?? "");
    // "Milk, no dry" is about the dry milk, and that's a food of its own.
    const out = no !== undefined ? named : HOLDS.map(({ id }) => id).filter((id) => id !== "paper" && !named.includes(id));
    const before = typed.slice(at, found.index);
    parts.push({ before: things(before).flatMap(({ hit }) => hit.foods), out });
    left += `${before}${/^\s*[,;.]/.test(typed.slice(found.index + all.length)) || !typed.slice(found.index + all.length).trim() ? "" : ";"}`;
    at = found.index + all.length;
  }
  const after = parts.length > 0 ? things(typed.slice(at)).flatMap(({ hit }) => hit.foods) : [];
  left += typed.slice(at);
  // However else they put it, the kit may still hear a "no" to the hold.
  const heard = parts.length > 0 ? [] : HOLDS.filter(({ id, name }) => id !== "paper" && new RegExp(id, "i").test(typed) && (id !== "dry" || /\bdry (?:goods|foods?)\b/i.test(typed)) && ruledOut(typed, name)).map(({ id }) => id);
  const outFor = (food: Food) => {
    if (heard.includes(food.hold)) return true;
    const about = parts.filter(({ before }) => before.length === 0 || before.includes(food));
    const named = about.length > 0 || after.includes(food) || parts.some(({ before }) => before.includes(food));
    return (named ? about : parts).some(({ out }) => out.includes(food.hold));
  };
  const read = { left: left.replace(/^[\s,;.]+/, "").replace(/[\s,;.!]+(?:thanks|thank you|thx|tnx|ty|please|pls)[\s.!]*$/i, ""), said: parts.length > 0, outFor };
  if (HOLDS_SAID.size > 50) HOLDS_SAID.clear();
  HOLDS_SAID.set(text, read);
  return read;
}
/** What else we list that answers to the name, when what comes up first is all in a hold they don't want. */
const ELSEWHERE: Record<string, string> = { vegetable: "green-beans okra", fruit: "canned-pineapple raisins", dessert: "cookies candy", meat: "ham", pork: "ham", seafood: "light-tuna", fish: "light-tuna" };
/** The search without the hold they don't want, and in plain words, which of their foods are only in it. */
function inHolds(query: string): Found | undefined {
  const { left, said: isSaid } = holdsOut(query);
  if (!isSaid) return undefined;
  if (BROWSING.test(fold(left))) return { ...asTheyAsked(left), typed: query.trim(), sentence: isSentence(query) };
  // "Milk, no dry": the search leaves out the dry milk by name.
  if (!partsOf(left).some(isOne) || (/\bdry(?! (?:goods?|foods?|storage|milk))\b/i.test(query) && /\bmilk\b/i.test(left))) return undefined;
  const open = asTheyAsked(left);
  if (open.foods.length === 0) return open.kind === "need" || open.kind === "question" ? { ...open, typed: query.trim(), sentence: isSentence(query) } : undefined;
  const stays = (food: Food) => !rulesOut(food, query);
  limit = Infinity;
  const each = things(spelledOut(left)).filter(({ hit }) => hit.foods.some((food) => open.foods.includes(food)));
  limit = FEW;
  // "Snacks" and "vegetables" are more than one food's name.
  const all = each.length > 0 ? each : [{ words: coreOf(left).asked, hit: { kind: open.kind, foods: open.all ?? open.foods } }];
  const more = all.flatMap(({ words, hit }) => (hit.foods.some(stays) ? [] : byId(ELSEWHERE[words.join(" ")]).filter(stays)));
  const foods = [...new Set([...(open.all ?? open.foods).filter(stays), ...more])];
  const held = new Map<string, { names: string[]; holds: string[]; every: boolean }>();
  for (const { words, hit } of all) {
    if (hit.foods.some((food) => foods.includes(food)) || byId(ELSEWHERE[words.join(" ")]).some(stays)) continue;
    const holds = [...new Set(hit.foods.map((food) => holdOf(food.hold).name))];
    const every = hit.kind === "match";
    const one = held.get(`${holds.join()}${every}`) ?? { names: [], holds, every };
    for (const name of every ? [nameIn(spelledOut(left), words)] : hit.foods.map((food) => said(food.name))) if (!one.names.includes(name)) one.names.push(name);
    held.set(`${holds.join()}${every}`, one);
  }
  const some = foods.length > 0;
  return {
    ...open, typed: query.trim(), sentence: isSentence(query), foods, hold: some ? holdOf(foods[0]!.hold) : undefined, all: undefined, whole: false, held: held.size > 0 ? [...held.values()] : undefined, guess: undefined,
    kind: !some ? "need" : more.length > 0 || open.kind === "match" ? "closest" : open.kind,
    ...(some ? { wanted: open.wanted?.filter((one) => one.foods.some((food) => foods.includes(food))), every: open.every && more.length === 0 } : { no: undefined, out: undefined, wanted: undefined, every: false }),
  };
}

/** "Ribs, no bacon, shrimp and eggs": are the shrimp and eggs wanted, or more of the "no"? The page shows the ribs and asks. */
function eitherWay(query: string): Found | undefined {
  const said = AFTER_ONE_NO.exec(query.replace(/[^\S\n]{2,}/g, " "));
  if (!said) return undefined;
  const [, wanted = "", no = "", rest = ""] = said;
  const each = partsOf(rest);
  if (each.length < 2 || /\b(?:n?or|also|plus|too|instead|but|need|want|send|give|get|add|just|only|yes)\b/i.test(rest) || !areOnes(rest) || !areOnes(no) || partsOf(no).length !== 1 || !partsOf(wanted).some(isOne)) return undefined;
  const names = each.flatMap((part) => things(part).map(({ words }) => nameIn(part, words)));
  const found = lookFor(`${wanted}, no ${no}`);
  if (names.length < 2 || found.foods.length === 0) return undefined;
  return { ...found, typed: query.trim(), sentence: isSentence(query), whole: false, many: true, kind: found.kind === "match" ? "closest" : found.kind, either: { names: listOf([...new Set(names)]), yes: `${wanted}, ${each.map((one) => one.trim()).join(", ")}, no ${no}`, no: `${wanted}, no ${no}, ${list(rest).join(" or ")}` } };
}
const AFTER_ONE_NO = /^\s*([^;:!?\n]*[a-z][^;:!?\n]*?),? (?:but )?(?:no|skip|not|without|minus|hold) (?:the |any )?([^,;.:!?\n\d]+?), ?((?:and |& ?)?[^;.:!?\n\d]+?)(?:,? (?:please|pls|plz|thanks|thx|thank you))*[\s.!?]*$/i;
/** Once they've said which, the same order read that way. Their own words are still what we're sent. */
export function settled(found: Found, want: boolean): Found {
  if (!found.either) return found;
  const read = find(want ? found.either.yes : found.either.no);
  // The button they chose says it, beside the other one, so it isn't said again as left out.
  return { ...read, typed: found.typed, sentence: found.sentence, many: true, either: found.either, ...(want ? {} : { out: found.out }) };
}

/** What they typed first comes first, under the names they gave it. */
function inTheirOrder(query: string, found: Found): Found {
  if (found.foods.length === 0 || !["match", "near", "closest"].includes(found.kind)) return found;
  // What it's all for isn't one of the foods: "doing breakfast for 200: eggs, waffles".
  const plain = spelledOut(query).replace(/^[^:\n]{4,80}:(?=[^\n]*,)/, (lead) => (HOW_MANY.test(lead) || partsOf(lead).filter(isOne).length === 1 ? " " : lead));
  const no = refused.ruled ?? [];
  const isNo = (words: string[]) => no.some((one) => one.join(" ") === words.join(" ")) && !(refused.spared ?? []).some((food) => tokensOf(food.name).join(" ") === words.join(" "));
  // "No breaded chicken wings" is one thing they don't want, however many names are in it.
  const bare = (words: string[]) => words.filter((word) => !ASIDE.has(word)).join(" ");
  const allNo = (part: string) => /^\s*(?:and |but )?(?:no|not|without) /i.test(part) && no.some((one) => bare(one) !== "" && bare(one) === bare(ruledWords(part.replace(/^\s*(?:and |but )?(?:no|not|without) /i, ""))));
  const asked = partsOf(plain).filter((part) => !allNo(part)).flatMap((part) => {
    const all = things(part);
    const left = extra(part, all.flatMap(({ words }) => words));
    // The same food twenty times over is named once.
    const names = new Map<string, string>();
    return all.map(({ words, hit }) => {
      const key = words.join(" ");
      const name = names.get(key) ?? said(key.length < 3 && hit.foods.length === 1 ? hit.foods[0]!.name : nameIn(part, words));
      names.set(key, name);
      return { words, hit, name, left };
    });
  }).filter(({ words }) => !isNo(words));
  const shows = asked.filter(({ hit }) => hit.foods.some((food) => found.foods.includes(food)));
  if (shows.length === 0) return found;
  const at = (food: Food) => {
    const first = shows.findIndex(({ hit }) => hit.foods.includes(food));
    return first < 0 ? shows.length : first;
  };
  // One we added ourselves stays behind the food it came up with.
  const sorted = (foods: Food[]) => {
    let last = 0;
    return foods.map((food) => [(last = at(food) < shows.length ? at(food) : last), food] as const).sort(([a], [b]) => a - b).map(([, food]) => food);
  };
  const every = shows.length === asked.length && shows.every(({ words, hit, left }) => (hit.kind === "match" || (hit.foods.length === 1 && words.every((word) => tokensOf(hit.foods[0]!.name).includes(word)))) && !left) && found.foods.every((food) => at(food) < shows.length) && !found.others && !found.unsure && !found.unsaid && !found.unlisted;
  // "Chicken breast, no skin-on breast" is one food, said twice.
  const once = shows.filter(({ words }, i) => shows.findIndex((one) => one.words.join(" ") === words.join(" ")) === i);
  const again = (one: (typeof shows)[number], i: number) =>
    once.some((other, j) => j !== i && one.words.every((word) => other.words.includes(word)) && (one.words.length < other.words.length || j < i) && one.hit.foods.every((food) => !found.foods.includes(food) || other.hit.foods.includes(food)));
  const wanted = once.filter((one, i) => !again(one, i)).map(({ name, hit }) => ({ name, foods: hit.foods }));
  return { ...found, foods: sorted(found.foods), ...(found.all ? { all: sorted(found.all) } : {}), wanted, every };
}
/** "10 cs chkn thighs" is "chicken thighs": as we'd write it when it's a name of ours, and as they did when it isn't. */
function nameIn(part: string, words: string[]): string {
  const same = (text: string) => tokensOf(text).join(" ") === words.join(" ");
  const ours = FOODS.find((food) => same(food.name));
  if (ours) return said(ours.name);
  const typed = part.split(/[^\p{L}\d'’-]+/u).filter(Boolean);
  for (let i = 0; i + words.length <= typed.length; i += 1) {
    const name = typed.slice(i, i + words.length).join(" ");
    if (same(name) && name.toLowerCase().split(" ").every((word) => WORDS.has(single(word)) || GUIDE.some((one) => one.words.includes(single(word))))) return said(name.toLowerCase());
  }
  return words.join(" ");
}
const SMALL = new Set("no not nope skip without minus hold except yes yep ok okay good fine now later instead just only also too add keep get grab send bring need want take give have do deliver delivery please for from this next until month week today tomorrow asap the my our out of question actually make that it in stock any some tail thi you u yall guy got carry sell can could we i me us hi hello there".split(" "));
/** Is there more to it than the food, its size and how it's cut? "Salmon sushi", "smoked salmon". */
const extra = (part: string, words: string[]) => {
  const named = new Set(words);
  return coreOf(fold(part).replace(PACK, "").replace(AMOUNT, " ").trim()).asked.some((word) => !named.has(word) && !SMALL.has(word) && !ASIDE.has(word) && !SAYS_NOTHING.has(word));
};

/**
 * The kit's last check: the food's name, its kind, or another one-word name for it is something they said no to.
 * Longer names can be only one sort of it: "no skim milk" still leaves milk, and "no pork loin" the pork chops.
 * "No seafood, just shrimp" asks for the shrimp by name, and the kit can't know that it's seafood.
 */
export function rulesOut(food: Food, text: string): boolean {
  if (food.hold === "paper") return false;
  const { said: holds, outFor } = holdsOut(text);
  if (outFor(food) || howsOut(text).outFor(food) || isReplaced(food, text)) return true;
  const kind = food.group && !food.group.includes(" ") ? food.group : "";
  // "Rice=no", and "w/o chicken: rice 2", where the rice is wanted.
  const typed = runningOut(askedPlainly(text)).replace(/=(?=yes|no\b)/gi, " ").replace(/^(\s*(?:w\/o|without|with no|no|not|minus|except(?: for)?|excluding|exclude|skip|hold|omit|leave out|cancel|drop)(?: the)? )([^:;,.\n]+):/i, (all, no: string, food: string) => (isOne(food) ? `${no}${food};` : all));
  // "No frozen beef": the row says beef, and its hold says frozen.
  const { name: hold } = holdOf(food.hold);
  if (!holds && [food.name, kind].some((name) => name !== "" && !ruledOut(typed, name) && ruledOut(typed, `${name} ${hold}`))) return true;
  return [food.name, kind, ...(food.aka ?? "").split(", ").filter((name) => !name.includes(" "))].some((name) => name !== "" && ruledOut(typed, name)) && !(reading(text).spared ?? []).includes(food);
}
/** Whatever was read above, nothing they said no to goes on the page. With nothing left, their words are there to ask with. */
function guardedBy(text: string, found: Found): Found {
  const stays = (food: Food) => !rulesOut(food, text);
  const { wayOf } = howsOut(text);
  const each = (found.all ?? found.foods).flatMap((food) => (wayOf(food) ? [[food.id, wayOf(food)!] as const] : []));
  const ways = each.length > 0 ? { ways: Object.fromEntries(each) } : {};
  if ([...found.foods, ...(found.all ?? []), ...(found.guess?.foods ?? [])].every(stays)) return { ...found, ...ways };
  const foods = found.foods.filter(stays);
  const guess = found.guess && guardedBy(text, found.guess);
  return {
    ...found, ...ways, foods, all: found.all?.filter(stays), whole: false, guess: guess && guess.foods.length > 0 ? guess : undefined,
    ...(foods.length > 0 ? { kind: found.kind === "match" ? "closest" : found.kind } : found.foods.length > 0 ? { kind: "need", no: "unsure", listedAs: allCameAs(text, found.foods) } : {}),
  };
}
/** Every one of them only came the way they don't want it, and the orders say so. */
function allCameAs(text: string, foods: Food[]): string | undefined {
  const { outFor } = howsOut(text);
  const [how, ...more] = new Set(foods.map(outFor));
  if (!how || more.length > 0) return undefined;
  const names = new Set(foods.map((food) => said(food.name).replace(new RegExp(`\\b${how} `, "i"), "")));
  return names.size < 4 ? `${listOf([...names])} as ${how}` : undefined;
}
export function readAll(query: string): Found {
  const found = checkedOver(query);
  if (found.foods.length > 0 || found.no !== "unsure") return found;
  // "Cheese, but not smelly": our orders never say which are, so the cheese is as close as we can get.
  const [, food = "", how = ""] = /^\s*([a-z][a-z -]*?),? but not (?:too |so |the |those |very )*([a-z]+)(?: ones?| kinds?| types?)?[\s.!?]*$/i.exec(query) ?? [];
  if (!how || !isOne(food) || isKnown(ruledWords(how)) || ASIDE.has(single(how.toLowerCase())) || NEEDS.test(how.toLowerCase()) || dietRequest(`no ${how}`, { names: [], isFood: () => false })?.kind === "contents") return found;
  const near = checkedOver(food);
  const { brands } = branded(how);
  if (brands.length > 0 && near.foods.length > 0 && !near.no) return { ...near, typed: found.typed, sentence: found.sentence, kind: "closest", whole: false, brands };
  return near.foods.length > 0 && !near.no ? { ...near, typed: found.typed, sentence: found.sentence, kind: "closest", whole: false, unsaid: how.toLowerCase() } : found;
}
function checkedOver(query: string): Found {
  const found = lookedFor(query);
  // A "no" beats a "yes": whatever any part of it rules out isn't on the page, wherever else they typed it.
  const { ruled = [], spared = [] } = refused;
  const no = ruled.filter((words) => words.some((word) => !ASIDE.has(word)));
  const noBones = NO_BONES.test(query);
  const stays = (food: Food) => (!noBones || !WITH_BONES.has(food.id)) && (spared.includes(food) || !no.some((words) => isRuled(food, words)));
  const checked = (one: Found): Found => {
    if ([...one.foods, ...(one.all ?? [])].every(stays)) return one;
    const foods = one.foods.filter(stays);
    return { ...one, foods, all: one.all?.filter(stays), kind: foods.length > 0 ? one.kind : "need", no: foods.length > 0 ? one.no : "unsure", whole: false };
  };
  const read = checked(found);
  // Most of our orders were frozen, so it's as close as we can say.
  const last = /[a-z],? never (?:been )?frozen\b/i.test(query) && read.kind === "match" ? { ...read, kind: "closest" as const, whole: false } : read;
  const guess = found.guess && checked(found.guess);
  const unsure = last.unsure ?? unknownIn(query, last);
  return { ...last, ...(unsure ? { unsure } : {}), ...(guess ? { guess: guess.foods.length > 0 ? guess : undefined } : {}), ...(found.others ? { others: notShown(found) } : {}) };
}
/** "Chicken breast and some glorpz": a word nobody knows, asked for the way a food is. */
function unknownIn(query: string, { foods, kind, others = [], brands }: Found): string[] | undefined {
  if (foods.length === 0 || kind === "question" || brands) return undefined;
  const words = [...query.matchAll(/(?:^|[,;\n]|\b(?:and|plus|also|need|want))\s*(?:some|any|a few|a little) ([a-z]{4,})(?=\s*(?:$|[,.;!?\n]|(?:for|by|on|please|pls|and|thanks)\b))/gi)]
    .map(([, word = ""]) => word)
    .filter((word) => !isReal(word.toLowerCase()) && !isReal(single(word.toLowerCase())) && !isKnown([single(word.toLowerCase())]) && !WORDS.has(single(word.toLowerCase())) && !SAYS_NOTHING.has(word.toLowerCase()) && !respelled([single(word.toLowerCase())]) && !others.some((one) => one.toLowerCase().includes(word.toLowerCase())));
  return words.length > 0 ? [...new Set(words)] : undefined;
}
function notShown(found: Found): string[] | undefined {
  // What's on the page isn't also "in your question", and nor is what they took off it.
  const item = (one: string) => !refused.ruled?.some((words) => words.join(" ") === tokensOf(one).join(" ")) && FOODS.some((food) => food.name.toLowerCase() === one.toLowerCase() && !found.foods.includes(food));
  const others = found.others?.filter((one) => !found.brands?.some((brand) => one.toLowerCase().startsWith(brand.toLowerCase()))).filter((one) => item(one) || !found.foods.some((food) => tokensOf(one).length > 0 && (tokensOf(one).every((word) => tokensOf(food.name).includes(word)) || ENTRIES.some((entry) => entry.food === food && entry.phrases.some((phrase) => phrase.length > 1 && phrase.join(" ") === tokensOf(one).join(" "))))));
  return others && others.length > 0 ? others : undefined;
}
function lookedFor(query: string): Found {
  [limit, shortened] = [FEW, false];
  const found = sameAnimal(guarded(query));
  if (!shortened || found.foods.length === 0) return found;
  limit = Infinity;
  const all = sameAnimal(guarded(query)).foods;
  limit = FEW;
  // A button to see one or two more isn't worth the tap.
  return all.length <= found.foods.length ? found : all.length < 7 ? { ...found, foods: all } : { ...found, all };
}

const animalOf = (food: Food) => /chicken|turkey|crab/i.exec(food.name)?.[0].toLowerCase() ?? (food.group === "Beef" || food.id === "corned-beef" ? "beef" : food.group === "Pork" || food.id === "ham" ? "pork" : undefined);
const A_THING = "(burger patt(?:y|ies)|bacon|ham|sausages?(?: links?)?|hot ?dogs?|franks?(?:furters?)?|wieners?|links?|jerky|patt(?:y|ies)|burgers?|sliders?|meat ?balls?|meat ?loaf|nuggets?|ribs?|wings?|chops?|steaks?|cutlets?|legs?|drumsticks?|thighs?|quarters?|breasts?)\\b";
const HOW_MADE = "(?:(?:smoked|breakfast|link|italian|polish|cooked|frozen|spicy|raw|lean|thick|cut|baby|back|spare|short|all|100%|pure|burger|hamburger|corn) )*";
const OF_ONE = [
  new RegExp(`(?<!\\b(?:corned|no|not|or|and|without) )\\b((?:${ANIMALS})(?:(?: ?[,/&] ?| or | and | )(?:${ANIMALS}))*) (?:base )?${HOW_MADE}${A_THING}`, "g"),
  new RegExp(`\\b${A_THING}(?: made)?(?: (?:of|from|with|in) | ?\\( ?| ?- ?)${HOW_MADE}((?:${ANIMALS}))\\b`, "g"),
];
/** They said which animal, so the same thing from another one isn't offered: "beef bacon", "turkey patties". One they also ask for by itself stays. */
function sameAnimal(found: Found): Found {
  if (found.foods.length === 0) return found;
  // "Chicken nuggets didn't sell, ground beef please" isn't about nuggets any more.
  const signed = spelledOut(found.typed);
  const said = noAfter(noThanks(signed));
  let rest = (said === signed ? said : said.replace(/\bno the [^;]*/g, "")).toLowerCase().replace(/(^|\s)-(?=[a-z])/g, "$1no ").replace(/[-\u2010-\u2015]/g, " ").replace(/\s+/g, " ");
  const pairs: { said: string; from: string[]; thing: string; same: RegExp }[] = [];
  OF_ONE.forEach((one, i) => {
    rest = rest.replace(one, (said: string, first: string, second: string) => {
      const [from, thing] = i === 0 ? [first, second] : [second, first];
      const same = OF_ANY.find(([names]) => names.test(thing))?.[1];
      if (same) pairs.push({ said, from: from.match(new RegExp(ANIMALS, "g")) ?? [], thing, same });
      return ";";
    });
  });
  const other = (food: Food) => pairs.some(({ from, same }) => same.test(food.name) && !from.includes(animalOf(food) ?? from[0]!));
  /** "Beef bacon": no order has it, and a beef rib is nothing like it. */
  const never = pairs.filter(({ said, from, thing, same }) => CURED.test(thing) && !FOODS.some((food) => same.test(food.name) && from.includes(animalOf(food) ?? "")) && !isHinted(said));
  if (never.length === 0 && !found.foods.some(other)) return found;
  const alone = /[a-z]{3}/.test(rest) ? reading(rest).foods : [];
  const asked = (food: Food) => pairs.some(({ from, same }) => same.test(food.name) && from.includes(animalOf(food) ?? ""));
  const cutOf = (food: Food) => never.some(({ from }) => from.includes(animalOf(food) ?? ""));
  const mixed = (food: Food) => (other(food) || cutOf(food)) && !asked(food) && !alone.includes(food);
  const foods = found.foods.filter((food) => !mixed(food));
  const guess = found.guess && sameAnimal(found.guess);
  if (never.length > 0) {
    const names = never.map(({ said }) => said.trim());
    if (foods.length === 0) return { ...found, kind: "none", foods, unlisted: true, whole: false, hold: undefined, all: undefined, guess: undefined };
    return { ...found, kind: found.kind === "match" ? "closest" : found.kind, whole: false, foods, others: [...new Set([...(found.others ?? []).filter((one) => !names.some((name) => name.includes(one.toLowerCase()))), ...names])], ...(guess ? { guess } : {}) };
  }
  if (foods.length === found.foods.length) return found;
  const instead = foods.length > 0 ? foods : pairs.flatMap(({ from }) => from.flatMap((one) => (FROM_ANIMAL[one] ?? "").split(" "))).flatMap((id) => FOODS.filter((food) => food.id === id));
  // "Chicken ham rice eggs" could be four things or three.
  const unclear = pairs.filter(({ from, same }) => found.foods.some((food) => mixed(food) && same.test(food.name) && !from.includes(animalOf(food)!))).map(({ said }) => said);
  return { ...found, kind: found.kind === "match" ? "closest" : found.kind, whole: false, foods: instead, ...(partsOf(rest).filter(isOne).length > 0 ? { unsure: [...(found.unsure ?? []), ...unclear] } : {}), ...(guess ? { guess } : {}) };
}
const CURED = /^(?:bacon|ham|sausage|links?|jerky)/;
const isHinted = (text: string) => GUIDE.some(({ words, text: name }) => words.length > 1 && ` ${tokensOf(text).join(" ")} `.includes(` ${name} `));

/** Does this part of an order name something of ours? */
const isOne = (part: string) => mentioned(coreOf(part).asked, true).length > 0 || guided(coreOf(part).asked, false) !== undefined;
/** What they plainly asked for in a sentence we can't be sure of. Anything beside a word that may turn it away stays away. */
function guessed(whole: string, found: Found): Found | undefined {
  const parts = splitOrder(whole.replace(/\bt[ -]?bone/gi, "t-bone"), { names: WITH_AND });
  const kept = partsToShow(parts, isOne, isOurWord).filter((part) => strange(part).length === 0 && !TURNED.test(part));
  if (kept.length === 0 || kept.length === parts.length) return undefined;
  const held = parts.filter((part) => !kept.includes(part)).flatMap((part) => [...things(part).flatMap(({ hit }) => hit.foods), ...mentioned(coreOf(part).asked, true)]);
  const guess = reading(kept.join("; "));
  const foods = guess.no ? [] : guess.foods.filter((food) => !held.includes(food));
  if (foods.length === 0) return undefined;
  return { ...guess, rest: undefined, ruled: undefined, foods, kind: guess.kind === "match" ? "closest" : guess.kind, whole: false, typed: found.typed, sentence: found.sentence, many: found.many };
}

const sentences = (text: string) => text.split(/;|[.!?]+(?=\s|$)/).filter((one) => /[a-z]/i.test(one));
/** "No shrimp. Lobster. Just milk.": the lobster could go with either, so it's neither left out nor listed. */
function betweenNoAndJust(text: string): string[][] {
  const all = sentences(text);
  const asks = (one: string) => /\d|\b(?:just|only|need|want|send|give|get|add|yes|instead|please|pls|have|got|quote|order)\b/i.test(one);
  const found: string[][] = [];
  let bare = false;
  all.forEach((one, i) => {
    if (UNWANTED.test(one)) bare = true;
    else if (asks(one) || !isOne(one)) bare = false;
    // A new line or a semicolon ends a "no". A period might not: "no pork. beef and chicken".
    else if (bare && (new RegExp(`[.!?]\\s+${one.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(text) || all.slice(i + 1).some((later) => /\b(?:just|only)\b/i.test(later)))) found.push(...things(one).map(({ words }) => words));
  });
  return found;
}

/** "Looking to restock our kitchen — 4 cases wings": what it's for comes first, and the order after it. */
const withoutLead = (text: string) =>
  text.replace(/^([^;:–—\n]{4,80}?)(?:\s[-–—]+\s|\s*[:–—]\s*)(?=\d+ ?(?:x |cs|cases?|box|bags?|lbs?|#|kg|dozen|dz|sacks?|gal|packs?)|(?=[^\n]*,))/i, (say, lead: string, at: number, whole: string) =>
    // "Need for hotel breakfast: bacon, eggs": a list that starts with a word has to be foods all the way.
    (!/^\d/.test(whole.slice(at + say.length)) && !(/:\s*$/.test(say) && whole.slice(at + say.length).split(",").every((part) => isOne(part)))) || HOW_MANY.test(lead) || mentioned(coreOf(lead).asked, true).length > 0 || saysNo(lead) || UNWANTED.test(lead) || TURNED.test(lead) || strange(lead).length > 0 || BUSINESS.some(({ about }) => about.test(fold(lead))) ? say : "",
  );

/** What they asked for before a list we can't be sure of. Nothing in that list is part of it. */
function beside(rest: string, ruled: string[][], { typed, sentence }: Pick<Found, "typed" | "sentence">): Found | undefined {
  if (!rest || strange(rest).length > 0 || TURNED.test(rest)) return undefined;
  const { foods, no, ...guess } = reading(rest);
  const clear = no || !["match", "near", "closest"].includes(guess.kind) ? [] : foods.filter((food) => !isLeftOut(food, ruled, "", null));
  return clear.length > 0 ? { ...guess, rest: undefined, ruled: undefined, foods: clear, kind: "closest", whole: false, typed, sentence } : undefined;
}

const sentencesOf = (parts: string[]) => parts.flatMap((part) => part.split(/(?<=[a-z]{2})(?<!\b(?:lbs?|cs|oz|pcs|gal|ct|no|dr|mr|mrs|ms|st))[.!?]\s+(?=\S)/i));
/**
 * "Our chef vetoed the shrimp, 2 cases rice": one part can't be read, and another is plainly an order for something else.
 * That one is listed and the other is named, so a wording we've never met doesn't blank the whole order.
 */
function clearOnes(found: Found): Found | undefined {
  const { typed } = found;
  if ([...typed].some((one) => CROSS.includes(one))) return undefined;
  const parts = sentencesOf(splitOrder(plainOf(typed).replace(/\bt[ -]?bone/gi, "t-bone"), { names: WITH_AND }));
  const asks = (part: string) => HOW_MANY.test(part) && isOne(part) && strange(part).length === 0 && !TURNED.test(part) && !UNWANTED.test(part) && !saysNo(asked(part), NAMES);
  const kept = partsToShow(parts, isOne, isOurWord, typed).filter(asks);
  const held = parts.filter((part) => !kept.includes(part));
  // Whatever "it" is, it has to be something in its own part. "2 cases rice, forget it" is about the rice.
  const itself = (part: string) => isOne(part) && !/^\W*(?:it|that|them|those|these|both|all|everything)\b|\b(?:both|all|everything|whole|rest|order|either|also|same|neither|nor)\b|\btoo\W*$/i.test(part);
  if (kept.length === 0 || held.length === 0 || !held.every(itself)) return undefined;
  const { foods, no, ...read } = reading(kept.join("; "));
  const names = held.flatMap((part) => [...things(part).flatMap(({ hit }) => hit.foods), ...mentioned(coreOf(part).asked, true), ...allIn(part)]);
  const words = held.flatMap((part) => things(part).map((one) => one.words));
  const clear = no ? [] : foods.filter((food) => !names.includes(food) && !words.some((one) => isRuled(food, one) || isInside(food, one)));
  if (clear.length === 0 || clear.length < foods.length) return undefined;
  return { ...read, foods: clear, kind: read.kind === "dish" ? "dish" : "closest", whole: false, many: true, rest: undefined, ruled: undefined, typed, sentence: found.sentence, unsure: held.map((part) => part.trim().replace(/^(?:and|but)\s+/i, "").replace(/[\s.,;:!?]+$/, "")) };
}

function guarded(query: string): Found {
  const found = held(query);
  return (found.no === "unsure" && found.foods.length === 0 && !found.listedAs && clearOnes(found)) || found;
}
/** What the whole of it ruled out, kept for the last look at the page. */
let refused: Pick<Found, "ruled" | "spared"> = {};
function held(query: string): Found {
  const { rest, ...read } = reading(query);
  refused = { ruled: read.ruled, spared: read.spared };
  const found: Found = { ...read, ruled: undefined };
  if (found.kind === "start" || found.no === "ingredients" || !(found.foods.length > 0 || found.hold) || (!TURNED.test(rest ?? found.typed) && (strange(rest ?? found.typed).length === 0 || plainlyAsked(rest ?? found.typed)))) return found;
  // Hours, delivery and the like go to the sales team either way.
  if (found.kind === "question") return { ...found, foods: [], hold: undefined };
  if (found.foods.length === 0 && found.kind !== "paper") return { ...found, hold: undefined };
  const guess = guessed(rest ?? found.typed, found);
  // An amount of its own, or a place before the part we can't read, and nobody could think it was turned away.
  if (guess && !TURNED.test(rest ?? found.typed)) {
    const parts = splitOrder(rest ?? found.typed, { names: WITH_AND });
    const odd = (part: string) => strange(part).length > 0;
    const first = parts.findIndex(odd);
    const clear = parts.filter((part, i) => !odd(part) && (i < first || HOW_MANY.test(part)) && isOne(part));
    const held = parts.filter((part) => !clear.includes(part));
    if (clear.length > 0 && !held.some((part) => /\b(?:it|them|that|those|these|both|all|everything|whole|rest|order)\b/i.test(part))) {
      const read = reading(clear.join("; "));
      const foods = read.foods.filter((food) => guess.foods.includes(food));
      if (!read.no && foods.length > 0) {
        const say = (part: string) => part.replace(/^[\s\d.,;:x×#-]*(?:(?:cs|cases?|bg|bags?|box(?:es)?|lbs?|sacks?|dozen|gal\w*|packs?|ct) )?(?:of )?/i, "").replace(/[\s.,;:!?]+$/, "");
        return { ...read, foods, kind: read.kind === "dish" ? "dish" : "closest", whole: false, many: true, rest: undefined, ruled: undefined, typed: found.typed, sentence: found.sentence, unsure: held.map(say).filter(Boolean) };
      }
    }
  }
  return { kind: "need", no: "unsure", typed: found.typed, sentence: found.sentence, foods: [], closed: true, guess };
}

/** "Shrimp boil", "pig roast": what they're having. A pork roast or a chicken bake is a food too, so those need more said about them. */
const A_FEAST = "(boil|cookout|cook[ -]out|feast|(?<!\\b(?:french|steak|curly|waffle|home|potato|stir|straight cut) )fry|(?<=\\b(?:pig|hog|lamb|goat) )roast|(?<=\\b(?:clam|lobster|fish|crab) )bake)";
const HAVING = "(?:have|having|has|got|doing|hosting|throwing|holding|planning|catering|for|at|before|after|during)";
const FEASTS = [
  new RegExp(`((?:\\b[a-z]+ )?\\b[a-z]+) ${A_FEAST}\\b(?! (?:seasoning|spices?|mix|kit|bags?|sauce|powder|packs?)\\b)`, "gi"),
  new RegExp(`(?<=\\b${HAVING} (?:an?|our|the|my|this|their)(?: (?:big|annual|yearly|church|family|company|staff|office|village|beach|birthday|school|small|huge))* )((?:[a-z]+ )?[a-z]+) (roast|bake|bbq|barbecue|barbeque|bar-?b-?q|grill)\\b(?! (?:seasoning|sauce|ribs?|mix|kit|chips?|rub)\\b)`, "gi"),
  /(?<=(?:^|[.;!?\n]\s*))((?:[a-z]+ )?[a-z]+) (bbq|barbecue|barbeque|bar-?b-?q)(?= (?:is )?(?:coming up|(?:this|next|on|for) |(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|tonight))/gi,
  /((?:[a-z]+ )?[a-z]+) (roast|bake)(?= (?:is )?coming up)/gi,
];
/** "Taco Tuesday", "wing night". "Wings Friday" is wings, wanted by Friday. */
FEASTS.push(/\b(taco|pizza) ((?:mon|tues|wednes|thurs|fri|satur|sun)days?|nights?)\b/gi, /\b(fish|steak|burger|wings?|lobster|shrimp|crab|pasta) (nights?)\b/gi);
/** "I run a chicken shop": who's asking, and no more an order for chicken than a chicken cookout is. */
FEASTS.push(/(?<=\b(?:an?|our|my) )((?:[a-z]+ )?[a-z]+) (shop|joint|truck|stand|house|place|restaurant|grill|cart)\b/gi);
const namesFood = (text: string) => mentioned(coreOf(text).asked, true).length > 0 || Boolean(guided(coreOf(text).asked, false)?.foods);
/** With something else on the order, what the party's called isn't part of it. By itself, it's the food they're having. */
function feasts(text: string): string {
  return FEASTS.reduce((now, feast) => now.replace(feast, (say, food: string, _kind: string, at: number) => {
    const words = food.split(" ");
    if (/^(?:taco|pizza)$/i.test(food)) return "party";
    const from = [0, 1].find((i) => i < words.length && (words.length < 2 || i > 0 || (WORDS.has(single(words[0]!.toLowerCase())) && !SAYS_NOTHING.has(words[0]!.toLowerCase()))) && namesFood(words.slice(i).join(" ")));
    if (from === undefined || saysNo(`${now.slice(0, at)}${words.slice(0, from).join(" ")} shrimp`)) return say;
    const before = words.slice(0, from).map((word) => `${word} `).join("");
    const others = `${now.slice(0, at)} ; ${now.slice(at + say.length)}`;
    return before + (partsOf(others).some(isOne) ? "party" : words.slice(from).join(" "));
  }), text.replace(/\bclam ?bake\b/gi, "clam bake"))
    // "Crab boil saturday need crab legs"
    .replace(/(\bparty\b[^,.;:!?\n]{0,40}?) (?=(?:(?:we|i|so|and|please|pls) )*(?:need|want|looking for|send|quote|(?:can|could) (?:we|i|you|u)|do (?:you|u))\b)/gi, (say, party: string) => (/\bparty\b/i.test(text) ? say : `${party}; `));
}

/** "Rice: no yogurt: yes", "rice (no) yogurt (yes)", "rice no yogurt yes": each answer belongs to the food before it. */
function eachAnswered(said: string): string {
  // "Hi, chicken yes, pork no, tnx": the courtesies say nothing about either.
  const bare = said.replace(/^\s*(?:hi|hello|hey|good (?:morning|afternoon|evening)|h[aå]fa adai)(?: there| guys| all)?\s*[,.!]*\s+/i, "").replace(new RegExp(`(?:[\\s,.]*\\b${POLITE})+[\\s.!]*$`, "i"), "");
  const read = answered(bare);
  return read === bare ? said : read;
}
function answered(typed: string): string {
  const MARKED = /([a-z]\s*(?:[:=(]|\s[-–—]\s)\s*)(no|yes)\b(\s*\))?[\s,;.]*(?=([a-z\d]?))/gi;
  const marks = [...typed.matchAll(MARKED)];
  if (marks.length > 1 && marks.some(([, , one]) => /no/i.test(one!)))
    return typed.replace(/([a-z][^:=(,;.\n–—]*?)\s*(?:[:=(]|\s[-–—]\s)\s*(no|yes)\b(?:\s*\))?[\s,;.]*/gi, (_say, food: string, one: string) => (/no/i.test(one) ? `no the ${food}; ` : `${food}; `));
  const plainly = /^\W*(?!no\b|yes\b)(?:(?:(?!no\b|yes\b)[a-z'’&-]+\s+){1,4}(?:no|yes)\b[\s,.!]*){2,}$/i.test(typed) && /\bno\b/i.test(typed) && /\byes\b/i.test(typed);
  return plainly ? typed.replace(/([a-z][a-z'’& -]*?)\s+(no|yes)\b[\s,.!]*/gi, (_say, food: string, one: string) => (/no/i.test(one) ? `no the ${food}; ` : `${food}; `)) : typed;
}
const list = (items: string) => items.split(/\s*(?:[,;\n&]|(?<!\bhalf )\band\b(?! sour\b))\s*/i).map((one) => one.trim()).filter(Boolean);
const HAVE_ENOUGH = /(^|[.;!?\n]\s*)(?:(?:our|my|the|items?|list of) )*(?:un(?:wanted|used|sold|needed)|over(?:stock(?:ed)?|sent|shipped|supply)|excess|surplus|leftovers?|return(?:s|ed|ing)?|refunds?|credits?|damaged?|damages|broken|spoil(?:ed|age)|expired|recall(?:ed|s)?|received|(?:on )?pause(?:d|s)?|postponed?|wrong|waste|donat(?:ed|ions?)|discontinued|disposal|(?:already )?(?:have|got)(?: on hand| in stock)?|on hand|(?:already )?(?:have|got) (?:enough|plenty|too much|too many)|too (?:much|many)|(?:dont|don['’]t|do not) (?:need|want|send))(?: (?:items?|goods|list|stock|product|this week|today|now))*\s*(?::|\s[-–—]\s)\s*([^.;!?\n]+)(?!\?)(?=[.;!\n]|$)[.;!\n]*\s*/gi;
const WHICH_ONE = /\b(?:do ?n['’]?t|do not|never|please not) (?:ever )?(?:swap|switch|replace|trade|change) [^.;!?\n]*? (?:for|with|to) \w|\b(?:got|received|sent|gave|delivered|came|shipped|arrived|brought|given)\b[^.;!?\n]* instead of \w/i;
/** Foods people name that no order of ours has. */
const NOT_OURS = new Set("dragonfruit dragon fruit lychee longan rambutan durian jackfruit guava papaya mango pineapple banana apple grape kiwi peach pear plum melon watermelon cantaloupe avocado kimchi tofu tempeh seaweed nori miso natto edamame wasabi sushi mochi boba tapioca kale spinach arugula eggplant zucchini asparagus artichoke broccoli cauliflower cabbage bok choy daikon taro yam cassava breadfruit plantain bagel croissant pretzel donut doughnut hummus falafel couscous quinoa ".trim().split(" "));
/** A "no" to it changes nothing here. Pineapple comes canned and apples as fruit, so a "no" to those does. */
const HOLDS_MORE = /\b(?:produce|canned (?:goods?|foods?|stuff|items?|fruits?|vegetables?|veggies)|cans?|pastr(?:y|ies)|cand(?:y|ies)|fruits?|vegetables?|veggies?|veg)\b/i;
const isElsewhere = (food: string) => tokensOf(food).length > 0 && tokensOf(food).every((word) => NOT_OURS.has(word) && !FOOD_WORDS.has(word) && !GUIDE.some(({ hint, words }) => hint.foods && words.includes(word)));
const FOR_NOW = "(?: (?:for )?(?:this (?:time|week|month|order)|today|now|right now|tonight))?";
const THEN_SEND = "(?:(?:and|but|so|then|just|please|pls|we|i|we['’]re|i['’]m|can|could|you|u) )*(?:looking for|(?:in )?need(?: of)?|want|get|send|give|make it|do|add|order|bring|quote|after)(?: (?:me|us))?(?: (?:the|some))?";
const LAST_TIME = "(?:last (?:time|week|month|order)|yesterday|previously)";
const THIS_TIME = "(?:this (?:time|week|month|order)|now|today)";
const AMOUNTS = /\b\d+ ?(?:x|cs|cases?|bags?|box(?:es)?|lbs?|packs?|sacks?)?\b(?: of\b)?/gi;
const ASKS_FOR = "(?:(?:(?:can|could|may) (?:we|i|you)|we|i|please|pls|just|id|i['’]d|we['’]d|need|want|like|get|have|send|give|us|me|do) )*";
/** One thing off the order and another on it: "eggs instead of milk", "swap milk for eggs", "no milk, eggs instead", "minus milk: 2 cs eggs", "get rid of the milk". */
function swapped(typed: string): string {
  /** "Chicken. No chicken wings" is about the chicken itself, and "milk. No eggs" is about two things. */
  const apart = (wanted: string, food: string) => {
    const no = (joinedNames(food) ?? []).map(ruledWords);
    return no.length > 0 && no.every(isName) && !partsOf(wanted).some((part) => /\b(?:all|any|every|everything|anything|no|not)\b/i.test(part) || named(coreOf(part).asked).some((one) => no.some((words) => isRuled(one, words))));
  };
  const off = (say: string, named: string, wanted: string) => {
    const food = named.replace(new RegExp(`(?:[\\s,]*\\b${POLITE})+[\\s.!]*$`, "i"), "").replace(AMOUNTS, " ").replace(/\s+/g, " ").trim();
    const no = joinedNames(food)?.every((name) => isName(ruledWords(name))) && (!wanted || partsOf(wanted).some(isOne)) ? refusing(food) : undefined;
    return no ? `${no} ${wanted.replace(new RegExp(`(?:[\\s,]*\\b${POLITE})+[\\s.!]*$`, "i"), "")}` : say;
  };
  /** The first name goes when the second is on it. */
  const inFor = (say: string, wanted: string, food: string) => off(say, food, wanted);
  return eachAnswered(typed)
    // "Swap milk in for the eggs", "sub in milk for eggs", "substitute milk for eggs": the milk is what they want.
    .replace(/(?<=^|[.;,!\n]\s*|\b(?:please|pls|you|we|just|to) )(?:swap|sub|switch|trade|substitute|put)(?:ing)? (?:the |some )?([^,.;:!?\n]+?) in for (?:the |my |our )?([^,.;:!?\n]+)/gi, inFor)
    .replace(/(?<=^|[.;,!\n]\s*|\b(?:please|pls|you|we|just|to) )(?:swap|sub|switch|trade|substitute|put)(?:ing)? in (?:the |some )?([^,.;:!?\n]+?) for (?:the |my |our )?([^,.;:!?\n]+)/gi, inFor)
    .replace(/(?<=^|[.;,!\n]\s*|\b(?:please|pls|you|we|just|to) )(?:sub|substitute) (?!out\b)(?:the |some )?([^,.;:!?\n]+?) for (?:the |my |our )?([^,.;:!?\n]+)/gi, inFor)
    .replace(/(?<=^|[.;,!\n]\s*|\b(?:please|pls|you|we|just|to) )substitute (?:out )?(?:the |my |our )?([^,.;:!?\n]+?) (?:with|by) (?:the |some )?([^.;:!?\n]+)/gi, (say, food: string, wanted: string) => off(say, food, wanted))
    .replace(/^\s*not (?:the |any )?([^,.;:!?\n]+?),? but (?:the |some )?([^.;:!?\n]+)/i, (say, food: string, wanted: string) => off(say, food, wanted))
    .replace(/\s*[,.;]\s*(?:but |and )?(?:no|skip the|skip|hold the|without) ([a-z ]+?)(?=[\s.!]*$)/i, (say, food: string, _at: number, all: string) => (isElsewhere(food) && !(HOLDS_MORE.test(all) && partsOf(all).filter(isOne).length < 2) ? "" : say))
    // "2 cs wings, scratch the wings, get thighs instead"
    .replace(new RegExp(`([,.;!]\\s*)(?:(?:actually|and|but|no|oh|wait) )*(?:scratch|cancel|drop|skip|forget|remove|nix|lose|ditch) (?:the |that |my |our |those )?([^,.;:!?\\n\\d]+?)\\s*(?:[,.;]\\s*|(?= and ))${THEN_SEND} ([^,.;:!?\\n]+?)(?: instead)?(?=[\\s.!]*$)`, "i"), (say, _: string, food: string, wanted: string) => (off(say, food, wanted) === say ? say : `; ${off(say, food, wanted)}`))
    // "Already have eggs. Looking for milk", "returning 2 cs eggs, need milk", "eggs are a no this week, 3 cs milk", "got eggs, wanted milk"
    .replace(new RegExp(`^\\s*(?:(?:we|i)(?:['’]ve|['’]re| are)? )?(?:(?:already|still) (?:have|got|stocked(?: up)? on|good on|set on)|(?:returning|sending back)) (?:the |some |enough |plenty of )?([^,.;:!?\\n]+?)\\s*[,.;]\\s*${THEN_SEND} ([^.;:!?\\n]+)`, "i"), (say, food: string, wanted: string) => off(say, food.replace(AMOUNTS, " ").trim(), wanted))
    .replace(new RegExp(`^\\s*(?:the )?([^,.;:!?\\n\\d]+?) (?:(?:is|are) (?:a )?(?:no|pass|skip)|not)${FOR_NOW.slice(0, -1)}\\s*[,.;]\\s*(?:${THEN_SEND} )?([^?\\n]+)$`, "i"), (say, food: string, wanted: string) => off(say, food, wanted))
    .replace(/^\s*(?:(?:we|i) )?(?:got|received|(?:you|u) (?:sent|gave us|brought)) (?:the |some )?([^,.;:!?\n]+?)\s*[,.;]?\s+(?:but |and )?(?:(?:we|i) )?(?:wanted|ordered|needed|asked for) (?:the |some )?([^.;:!?\n]+)/i, (say, food: string, wanted: string) => off(say, food.replace(AMOUNTS, " ").trim(), wanted))
    // "No dragonfruits, just rice and milk": we've never had any, so the rest is the whole order.
    .replace(/^\s*no ([a-z ]+?)\s*[,.;]? (?:just|only) (?=\S)/i, (say, food: string) => (isElsewhere(food) ? "" : say))
    // "Unwanted: 2 cs shrimp", "Overstock: rice, eggs. Need milk": a list of what they don't want more of.
    .replace(HAVE_ENOUGH, (say, start: string, items: string) => {
      const each = list(items.replace(AMOUNTS, " "));
      return each.some(isOne) ? `${start}${each.map((one) => `no the ${one}`).join("; ")}; ` : say;
    })
    // "Last week 2 cs eggs, this week 3 cs milk", "eggs last time, milk this time", "we got eggs last week so this week only milk"
    .replace(new RegExp(`^\\s*(?:on )?${LAST_TIME}(?: (?:was|we (?:got|had|ordered|bought|took)|i (?:got|had|ordered|bought)|it was))?\\s*:?\\s+([^.;:!?\\n]+?)\\s*[,.;]?\\s*(?:(?:and|but|so) )*${THIS_TIME}\\s*[:,]?\\s+([^.;:!?\\n]+)`, "i"), (say, food: string, wanted: string) => off(say, food.replace(AMOUNTS, " ").trim(), wanted.replace(new RegExp(`^${ASKS_FOR}(?:only |just )?`, "i"), "")))
    .replace(new RegExp(`^\\s*(?:we |i )?(?:(?:got|had|ordered|bought|took) )?([^,.;:!?\\n]+?) ${LAST_TIME}\\s*[,.;]?\\s*(?:(?:and|but|so) )*(?:${THIS_TIME} )([^,.;:!?\\n]+)`, "i"), (say, food: string, wanted: string) => off(say, food.replace(AMOUNTS, " ").trim(), wanted.replace(new RegExp(`^${ASKS_FOR}(?:only |just )?`, "i"), "")))
    .replace(new RegExp(`^\\s*([^,.;:!?\\n]+?) ${LAST_TIME}\\s*[,.;]?\\s*(?:(?:and|but|so) )*([^,.;:!?\\n]+?) ${THIS_TIME}(?=[\\s.!]*$)`, "i"), (say, food: string, wanted: string) => off(say, food.replace(AMOUNTS, " ").trim(), wanted))
    .replace(new RegExp(`^\\s*${THIS_TIME} ([^,.;:!?\\n]+?)\\s*[,.;]\\s*(?:(?:and|but|not) )*${LAST_TIME}(?: was)? ([^,.;:!?\\n]+)`, "i"), (say, wanted: string, food: string) => off(say, food.replace(AMOUNTS, " ").trim(), wanted))
    // "The customers don't like eggs, send milk", "nobody buys eggs, send milk"
    .replace(/^\s*(?:(?:the|my|our) )?(?:(?:customers?|guests?|kids|people|clients?|folks|staff|regulars) (?:do ?n['’]?t|do not|does ?n['’]?t|never|wo ?n['’]?t) (?:really )?(?:like|buy|want|order|eat)|(?:nobody|no one|no-one) (?:ever |here |really )?(?:buys|likes|wants|orders|eats)) ([^,.;:!?\n\d]+?)\s*[,.;]\s*(?:so |but |please )*([^.;:!?\n]+)/i, (say, food: string, wanted: string) => off(say, food, wanted.replace(new RegExp(`^${ASKS_FOR}`, "i"), "")))
    // "Eggs, no longer needed. 5 cs milk", "5 cs milk, eggs next week"
    .replace(/^\s*([^,.;:!?\n\d]+?),? (?:(?:is|are) )?(?:no longer|not) (?:needed|wanted|required)(?: anymore| any more| this week| now)?\s*[,.;]\s*([^?\n]+)$/i, (say, food: string, wanted: string) => off(say, food, wanted))
    .replace(/^\s*([^?\n]*?[a-z])\s*[,.;]\s*(?:(?:and|but) )*([^,.;:!?\n\d]+?) (?:next (?:week|month|time|order)|later|another time)(?=[\s.!]*$)/i, (say, wanted: string, food: string) => off(say, food, wanted))
    // "Do not include eggs with my milk", "no eggs or rice just milk", "milk. skip the eggs", "milk exclude eggs"
    .replace(/^\s*(?:please |pls )?(?:do ?n['’]?t|do not) (?:include|add|put|send|pack) (?:the |any )?([^,.;:!?\n\d]+?) (?:with|in|on|to) (?:my|the|our) (?!order\b|list\b|box\b|delivery\b)([^.;:!?\n]+)/i, (say, food: string, wanted: string) => off(say, food, wanted))
    .replace(/^\s*no ([^,.;:!?\n\d]+? (?:or|and|nor) [^,.;:!?\n\d]+?)\s*[,.;]? (?:just|only) (?:the )?([^.;:!?\n]+)/i, (say, food: string, wanted: string) => (apart(wanted, food) ? off(say, food, wanted) : say))
    .replace(/^([^?\n]*?[a-z][^?\n]*?[.;!])\s*(?:please |pls )*(?:no|skip|leave out|omit|without|exclude) (?:the |any )?([^,.;:!?\n\d]+?)(?=[\s.!]*$)/i, (say, wanted: string, food: string) => (apart(wanted, food) ? off(say, food, wanted.replace(new RegExp(`^${ASKS_FOR}`, "i"), "")) : say))
    .replace(/^\s*(?!canned goods)([^.;:!?\n]+?),? except (?:the |any )?([^,.;:!?\n\d]+?)(?=[\s.!]*$)/i, (say, wanted: string, food: string) => (apart(wanted, food) ? off(say, food, wanted) : say))
    .replace(/^\s*instead of ([^,.;:!?\n\d]+?)(?:,| (?=(?:can|could|may|we|i|please|pls|give|send|get|need|want|do|just)\b))\s*([^.;:!?\n]+)/i, (say, food: string, wanted: string) => off(say, food, wanted.replace(new RegExp(`^${ASKS_FOR}`, "i"), "")))
    .replace(/^([^.;:!?\n]+?),? instead of ([^,.;:!?\n\d]+?)(?=[\s.!?]*$)/i, (say, wanted: string, food: string) => off(say, food, wanted))
    .replace(/(?<=^|[.;,!\n]\s*|\b(?:please|pls|you|we|just|to) )(?:swap|switch|replace|trade|change|sub(?= out| [^,.;:!?\n]+ with)) (?:out )?(?:the |my |our )?([^,.;:!?\n]+?) (?:for|with|to) (?:the |some )?([^.;:!?\n]+)/gi, (say, food: string, wanted: string) => off(say, food, wanted))
    .replace(/^\s*([^,.;:!?\n\d]+?)(?: is| are|['’]s)? (?:just |way |a bit |getting |all )*too (?:expensive|pricey|costly|dear|high|much|sweet|salty|spicy|big|small|heavy)\s*[,.;]\s*([^,.;:!?\n]+?) instead(?=(?: (?:please|pls|thanks))?[\s.!?]*$)/i, (say, food: string, wanted: string) => off(say, food, wanted))
    .replace(/^\s*([^,.;:!?\n\d]+?) (?:next (?:week|month|time|order)|later|another time)\s*[,.;]\s*(?:(?:and|but|just) )*([^,.;:!?\n]+?) (?:now|today|this week|asap|right away|first)(?=[\s.!]*$)/i, (say, food: string, wanted: string) => off(say, food, wanted))
    .replace(/^\s*([^,.;:!?\n]+?) (?:now|today|this week|asap|right away|first)\s*[,.;]\s*(?:(?:and|but) )*([^,.;:!?\n\d]+?) (?:next (?:week|month|time|order)|later|another time)(?=[\s.!]*$)/i, (say, wanted: string, food: string) => off(say, food, wanted))
    .replace(/^\s*(?:we|i) (?:never|don['’]?t|do not|no longer) (?:really |ever )?(?:use|buy|order|carry|stock|sell) ([^,.;:!?\n\d]+?)\s*[,.;]\s*([^\n]+)$/i, (say, food: string, wanted: string) => off(say, food, wanted))
    .replace(/^\s*no (?:the |more )?([^,.;:!?\n\d]+?)\s*[,.;]\s*([^,.;:!?\n]+?) instead(?=(?: (?:please|pls|thanks))?[\s.!?]*$)/i, (say, food: string, wanted: string) => off(say, food, wanted))
    .replace(/(^|[.;!\n]\s*)(?:minus|skip|hold|without|w\/o|leave out|except) (?:the )?([^,.;:!?\n\d]+?)\s*:\s*(?=[^.;!?\n]*\d)([^.;!?\n]+)/gi, (say, start: string, food: string, wanted: string) => (off(say, food, wanted) === say ? say : `${start}${off(say, food, wanted)}`))
    .replace(/(?:\b(?:and|but|so|please|pls|we|to|can you|need to|want to) )*\b(?:get|getting) rid of (?:the |our |my )?([^,.;:!?\n\d]+?)(?=\s*(?:$|[,.;!\n]|please|pls))/gi, (say, food: string) => off(say, food, ""));
}
/** One word for all of them, in front or behind: "beef only: ribs, patties", "a case each of chocolate and dry milk", "no breaded: shrimp, cod". */
function withEach(typed: string): string {
  return typed
    .replace(new RegExp(`^\\W*(?:only )?((?:${ANIMALS})) only\\s*[:–—-]\\s*([\\s\\S]+)$`, "i"), (say, kind: string, items: string) => (UNWANTED.test(items) ? say : list(items).map((one) => (one.toLowerCase().includes(kind.toLowerCase()) ? one : `${kind} ${one}`)).join(", ")))
    .replace(/^\W*no (breaded|cooked|smoked|raw|boneless|sliced|diced)\s*:\s*([\s\S]+)$/i, (say, how: string, items: string) => (UNWANTED.test(items) ? say : `${items}. ${list(items).map((one) => `no the ${how} ${one}`).join("; ")}${/^breaded$/i.test(how) && /\bfish|cod|haddock|pollock/i.test(items) ? "; no the breaded fish portions" : ""}`))
    .replace(/(?<=\beach (?:of )?)([a-z][^.;:!?\n\d]*?(?:,| and ) ?[^.;:!?\n\d]*?) ([a-z]+)(?=[\s.!?]*$)/i, (say, items: string, last: string) => {
      const each = list(items);
      return each.length > 1 && each.every((one) => isName(tokensOf(`${one} ${last}`))) ? each.map((one) => `${one} ${last}`).join(", ") : say;
    })
    // "No 4 oz patties, just 3 oz": the same thing in another size.
    .replace(/^\W*no ((?:\d+\/\d+|\d[\d.]* ?(?:oz|lbs?|ct|in|inch|kg|g)))\.? ([a-z][a-z ]*?)[,;.]? (?:just|only) (?:the )?(\d+\/\d+|\d[\d.]* ?(?:oz|lbs?|ct|in|inch|kg|g))\.?(?: ones?)?(?=[\s.!]*$)/i, (say, _no: string, food: string, size: string) => (isOne(food) ? `${size} ${food}` : say))
    // "Milk, not the ones with chocolate"
    .replace(/^([a-z][a-z -]*?),? (?:but )?(?:not|no) (?:the )?(?:ones?|kinds?|types?) (?:with|that (?:have|has|are|is)|in) (?:the |an? |any )?([a-z]+)(?=[\s.!]*$)/i, (say, food: string, what: string) => {
      const [word = ""] = tokensOf(what);
      const out = named(coreOf(food).asked).filter((one) => tokensOf(one.name).some((part) => part === word || (word === "bone" && /bone/.test(part)) || (/^bread(?:ing|ed)?$/i.test(what) && part === "breaded")));
      return out.length > 0 ? `${food}; ${out.map((one) => `no the ${one.name.toLowerCase()}`).join("; ")}` : say;
    });
}

/** Is every food named in it one of ours, with nothing said about it yet? */
const areOnes = (text: string) => partsOf(text).length > 0 && partsOf(text).every(isOne) && !saysNo(text) && !UNWANTED.test(text);
/** Asked with a "no" in it that turns nothing down. The kit's last check hears these the plain way too. */
const askedPlainly = (typed: string): string =>
  refusedPlainly(typed)
    // "10-pound bags", "10 pounds", "10-lb"
    .replace(/(\d) ?-? ?pounds?\b\.?|(\d)-lbs?\b\.?/gi, "$1$2 lb")
    .replace(/[^\S\n]{2,}/g, " ")
    // "Not frozen yet", "no freezer burn", "frozen or chilled": none of it is a "no" to a hold.
    .replace(/,?\s*\b(?:(?:that|which) )?(?:is |are |['’]s )?not (?:yet (?:frozen|chilled)|(?:frozen|chilled) yet)\b/gi, "")
    .replace(/[,;]?\s*\b(?:(?:and|with|but|please) )*(?:no|not|without|w\/o|zero) freezer[- ]?burn(?:t|ed|s)?\b/gi, "")
    .replace(/(?<!\b(?:no|not|non|never|nothing|without|want|only|just)(?: \w+)?),?\s+(?:either )?(?:frozen|chilled|fresh) or (?:not|frozen|chilled|fresh)\b(?: (?:is |are )?(?:both |all )?(?:fine|ok|okay|good))?(?=\s*(?:$|[,;.!?\n]))/gi, "")
    // "Bacon x / eggs ok"
    .replace(/(?<=[a-z] )x \/ (?=[a-z])/gi, "x, ")
    // "Ribeye or no?", "is there no more milk?"
    .replace(/^\s*(?:(?:do |have )?(?:you|u|yall)(?: guys)? (?:have |got |carry |sell )?)?([^,;.:!?\n\d]+?),? or (?:no|not|nah)[\s?.!]*$/i, (say, food: string) => (areOnes(food) ? `do you have ${food}?` : say))
    .replace(/^\s*(?:is|are) there no (?:more )?([^,;.:!?\n]+?)(?: (?:left|today|this week|now|anymore))?[\s?.!]*$/i, (say, food: string) => (areOnes(food) ? `do you have ${food}?` : say))
    // "Why is there no rice?", "you don't have any rice?" ask for the rice.
    .replace(/^\s*(?:why|how come)(?: is| are)?(?: there| (?:do |don['’]?t )?(?:you|u|yall|we)(?: guys)?(?: have| carry| got| see)?)?(?: is| are)? (?:no|not any|any) (?:more )?([^,.;:!?\n]+?)(?: (?:this week|today|now|left|anymore|here|on (?:the|your) (?:list|site)))?[\s?!.]*$/i, (say, food: string) => (isOne(food) ? `do you have ${food}?` : say))
    .replace(/^\s*(?:so )?(?:you|u|yall)(?: guys)? (?:(?:have|got|carry|sell) no|(?:do ?n['’]?t|do not) (?:have|carry|sell|got)(?: any)?) (?:more )?([^,.;:!?\n]+?)\s*\?+\s*$/i, (say, food: string) => (isOne(food) ? `do you have ${food}?` : say))
    .replace(/^\s*(?:we|i) (?:do ?n['’]?t|do not) have (?:any|enough|much) (?:more )?([^,.;:!?\n]+?) left(?: for [^,.;:!?\n]+)?[\s.!]*$/i, (say, food: string) => (isOne(food) ? `need ${food}` : say))
    // "Don't forget the eggs"
    .replace(/\b(?:and |but |also |please |pls )*(?:do ?n['’]?t|do not|never) forget(?: about)? (?:the |my |our )?(?=([^,;.:!?\n]+))/gi, (say, food: string) => (areOnes(food) ? "need " : say));
/** Short ways of saying a plain thing, put the plain way before anything else reads them. */
function saidPlainly(typed: string): string {
  const no = (say: string, food: string, before = "", after = "") => {
    const out = refusing(food.trim());
    return out ? `${before}${out}${after}` : say;
  };
  return askedPlainly(typed)
    // "Hello, substitute ham for bacon"
    .replace(/^\s*(?:hi|hello|hey)(?: there)?[\s,!.–—-]+(?=(?:substitute|swap|sub|switch|replace|trade)\b)/i, "")
    // "~~cod~~ halibut"
    .replace(/~~([^~\n]+)~~[,;]?/g, (say, food: string) => no(say, food))
    // "eggs y bacon y ham n"
    .replace(/^[^\n]+$/gm, (line) => (/ [yn][,;.]?\s*$/i.test(line) && / n\b/i.test(line) && line.match(/ [yn]\b/gi)!.length > 1 ? line.replace(/\s*([^,;\n]+?) ([yn])\b[,;.]?/gi, (say, food: string, yes: string) => (areOnes(food) ? (/y/i.test(yes) ? ` ${food};` : no(say, food, " ")) : say)) : line))
    // "Chicken (nuggets are a pass)"
    .replace(/ ?\(([a-z][^()\n\d]*?) (?:(?:is|are) )?(?:a )?(?:no|no go|no good|not good|pass|skip|over)\)/gi, (say, food: string) => no(say, food, "; "))
    // "Shrimp no good, need cod", "halibut from now on, cod is over"
    .replace(/(^|[,;.\n]\s*)([a-z][^,;.:!?\n\d]*?) (?:(?:is|are) )?(?:no good|no go|not good|(?:is|are) over)(?=\s*(?:[,;.!\n]|$))[,;.!]?/gi, (say, before: string, food: string) => no(say, food, before.replace(/,/, ";")))
    // "Eggs and bacon, ham we have"
    .replace(/[,;.]\s*([a-z][^,;.:!?\n\d]*?) (?:we|i) (?:already |still )?have(?: (?:plenty|enough|already|lots))?(?=[\s.!]*$)/i, (say, food: string) => no(say, food, "; "))
    // "Overstocked on sausage"
    .replace(/(^|[,;.!\n]\s*)(?:(?:and|but|so) )?(?:(?:we|i)(?: a|['’]?)(?:re|m) )?(?:way |really |all )?(?:over ?-?stocked|stocked up|loaded up|maxed out) (?:on|with) (?:the )?([^,;.:!?\n\d]+?)(?=\s*(?:[,;.!\n]|$))/gi, (say, before: string, food: string) => no(say, food, before.replace(/,/, ";")))
    // "10 bacon 5 ham 0 sausage", "sausage 0"
    .replace(/(^|[,;\s])(?:0|zero) ?(?:x |cs |cases? |bags? |boxe?s? |lbs? )?(?:of )?([a-z][a-z' -]*?)(?=\s*(?:[,;.\n]|$|\d))/gi, (say, before: string, food: string) => no(say, food, `${before.trim()}; `))
    // "eggs10 bacon5"
    .replace(/\b([a-z]{3,})(\d{1,3})(?=\s|[,;.]|$)/gi, (say, food: string, amount: string) => (isOne(food) ? `${food} ${amount}` : say))
    // "This wk"
    .replace(/\b(this|next|last) wk\b/gi, "$1 week")
    // "Cod or if none pollock"
    .replace(/^\s*([^,;.:!?\n]+?)[,;]? (?:or |and )?if (?:none|no|not|there['’]?s none|you have none|(?:you['’]?re |you are )?out),? (?:then )?([^,;.:!?\n]+?)(?=[\s.!?]*$)/i, (say, one: string, two: string) => (areOnes(one) && areOnes(two) ? `${one}, ${two}` : say))
    // "No shirmp, cod pls"
    .replace(/^\s*no (?:the |more )?([^,;.:!?\n\d]+?), ([^,;.:!?\n]+?),? (?:please|pls|plz)[\s.!]*$/i, (say, food: string, wanted: string) => (partsOf(wanted).length === 1 && areOnes(wanted) ? no(say, food, "", ` need ${wanted}`) : say))
    // "Crab legs vs shrimp"
    .replace(/^\s*([^,;.:!?\n]+?) (?:vs\.?|versus) ([^,;:!?\n]+?)(?=[\s.?!]*$)/i, (say, one: string, two: string) => (areOnes(one) && areOnes(two) ? `${one}, ${two}` : say))
    // "Beef rib, no shrimp, eggs": one thing after the "no" is wanted.
    .replace(AFTER_ONE_NO, (say, wanted: string, food: string, one: string) => (partsOf(one).length === 1 && areOnes(one) && areOnes(food) && partsOf(food).length === 1 && partsOf(wanted).some(isOne) ? no(say, food, `${wanted}; `, ` ${one}`) : say))
    // "Fresh eggs only"
    .replace(/^\s*(fresh eggs?) only[\s.!]*$|^\s*(?:just|only) (fresh eggs?)[\s.!]*$/i, (_, one?: string, two?: string) => one ?? two ?? "");
}

/** "U got ribeyes", "do yall have eggs", "r ur eggs fresh". A pack size keeps its "U/10". */
const spelledOut = (typed: string) =>
  // "-Joe" and "(Joe @ Proa)" at the end are who's writing.
  withEach(saidPlainly(typed.slice(0, typed.length - signature(typed).length)))
    // "Rice no / eggs yes" is a list too.
    .replace(/(?<=\b(?:yes|no)) *[/|] *(?=[a-z])|(?<=[a-z]) *[/|] *(?=[a-z][^,/|\n]*? (?:yes|no) *(?:[/|]|$))/gi, ", ")
    // "Call me at the store": "me at" isn't meat.
    .replace(/(?<=\b(?:call|text|email|phone|reach|contact|ring|message|meet) (?:me|us)(?: back)?) at (?:the |my |our )?(?:store|shop|restaurant|office|kitchen|warehouse|bar|cafe|hotel|school|work|home|front|back|door)\b/gi, "")
    .replace(/^\s*(?:just|only) (?=canned goods\b)/i, "")
    // "No worries if out of stock, looking for salmon", "Never ordered from you before — can I get eggs?": manners, then a plain order.
    .replace(/(^|[,.;!—–-]\s*)(?:(?:it['’]?s |that['’]?s )?(?:no (?:worries|problem|biggie|big deal)|totally fine|fine|ok|okay|all good)) if (?:(?:it|they|that|you|u|any|some)(?:['’]?s|['’]?re| is| are)? )?(?:all |sold )?out(?: of (?:stock|it|them|some|any))?(?=\s*(?:[,.;!—–-]|$))[\s,.;!—–-]*/gi, "$1")
    .replace(/^(\s*(?:(?:hi|hello|hey|hafa adai)(?: there| guys)?[\s,.!—–-]*)?)(?:(?:we|i)(?:['’]?ve| have)? )?never (?:ordered|bought|shopped|purchased)(?: anything)?(?: (?:from|with) (?:you|u|yall)(?: guys| all)?| here)?(?: before| yet)?\s*(?:[,.;!—–-]|\bbut\b|\bso\b)[\s,.;!—–-]*/i, "$1")
    // "Besides eggs we also need milk", "eggs if you have it, if not milk", "milk if no eggs": both are worth showing.
    .replace(/^\W*(?:(?:hi|hello|hey|so|and),? )*besides (?:the |our )?([^,.;:!?\n]+?),? (?:(?:we|i)(?:['’]d)? (?:also |still )?(?:need|want|like|would like|will need|take)|(?:can|could) (?:we|i|you) (?:also )?(?:get|have|send)|(?:please |pls )?(?:also )?send)(?: us| me)? ([^.;:!?\n]+?)(?: too| also| as well)?(?=[\s.!?]*$)/i, (say, one: string, two: string) => (isOne(one) && partsOf(two).some(isOne) ? `${one}, ${two}` : say))
    .replace(/^\s*([^,.;:!?\n]+?)(?: if (?:you|u) (?:have|got|do)(?: (?:it|them|any|some))?| if (?:available|possible|in stock))\s*[,.;]?\s*(?:(?:if not|otherwise|or else|else)[, ]+|or )(?:then )?([^,.;:!?\n]+?)(?: instead)?(?=[\s.!?]*$)/i, (say, one: string, two: string) => (isOne(one) && isOne(two) ? `${one}, ${two}` : say))
    .replace(/^\s*([^,.;:!?\n]+?),? if (?:there['’]?s |there is |there are |you have |u have |you['’]?re |you are )?(?:no|out of) (?:more )?([^,.;:!?\n]+?)(?: left)?(?=[\s.!?]*$)/i, (say, one: string, two: string) => (isOne(one) && isOne(two) ? `${two}, ${one}` : say))
    // "Any other cheese than cream cheese"
    .replace(/\b(?:(?:any|some|an)? ?other|another) ([^,.;:!?\n]+?) than (?=[a-z])/gi, (say, kind: string) => (isOne(kind) ? `${kind} other than ` : say))
    .replace(/(?<=[a-z] )(?:exclude|excluding) (?=[a-z])/gi, "except ")
    .replace(/½/g, "1/2")
    // "20z" is 20 oz.
    .replace(/\b(\d{1,2})z\b/gi, "$1 oz")
    // "No boneless cuts" is about the boneless, and there's no eight-cut in it.
    .replace(/\b((?:no|not|without|non|nothing|any|only|just)(?: the| any)? (?:boneless|bone[- ]?in|(?:un)?breaded|skinless|skin[- ]on|(?:pre[- ]?|fully )?cooked|smoked|raw|frozen|fresh|sliced|diced|peeled|marinated|seasoned)) (?:cuts?|pieces?|ones?|kinds?|items?|parts?|stuff|types?)\b/gi, "$1")
    // "Don't be late", "fresh, never frozen": how they want it, in their own words.
    .replace(/[\s,.;]*\b(?:and |but )?(?:please )?(?:do ?n['’]?t|do not) (?:be (?:late|long)|take too long|keep us waiting)\b/gi, "")
    .replace(/(?<=[a-z]),?\s*\bnever (?:been )?frozen\b/gi, "")
    // "Need sum rice n eggs 4 da weekend"
    .replace(/\bsum (?=[a-z])/gi, "some ")
    .replace(/\b4 (?=(?:da|the|my|our|this|friday|saturday|sunday|monday|tomorrow)\b)/gi, "for ")
    .replace(/\bda (?=[a-z])/gi, "the ")
    .replace(/^\s*anything but ([a-z]+(?: and [a-z]+)?) ([a-z]+)(?=[\s.!?]*$)/i, (say, how: string, kind: string) => (isOne(kind) && isName(ruledWords(`${how} ${kind}`)) ? `${kind}, no ${how} ${kind}` : say))
    // "Ask for Joe"
    .replace(new RegExp(`[\\s,;.–—-]*\\b(?:and )?(?:ask|asking|look) for (?:${FIRST_NAMES})\\b(?: (?:at|in|from) (?:the |our )?[a-z]+)?`, "gi"), "")
    // "Invoice to Joe's Diner"
    .replace(/(?<=[a-z\d]\s*[.;,!\n]\s*)(?:please |pls )?(?:invoice|bill|charge)(?: (?:it|this|us))? to (?!(?:no|not)\b)[^.;,!?\n]{2,40}(?=[.;,!\n]|$)/gi, "")
    // "No labels" is how to pack it.
    .replace(/,? *\b(?:and |but )?(?:no|without) (?:any |the |extra )?(?:labels?|bar ?codes?|stickers?|price tags?|tags?|twine|shrink ?wrap|liners?)(?: (?:please|pls|thanks|needed))?(?=\s*(?:$|[,.;!\n]))/gi, "")
    .replace(/\b['’]?cept\b/gi, "except")
    // "Canned goods qty: 12"
    .replace(/(?<=[a-z])\s*[,:]?\s*\b(?:qty|quantity)\s*[:.]?\s*(?=\d)/gi, " ")
    .replace(/\by['’]?all\b|\bya['’]ll\b/gi, "you")
    .replace(/(?<![\w./&-])r (?=(?:u|ur|you|your|the|there|these|those|any|yall)\b)/gi, "are ")
    .replace(/(?<![\w./&-])ur(?![\w./&-])/gi, "your")
    .replace(/(?<![\w./&-])u(?![\w./&-]|\.\w| ?\d)/gi, "you");

/** "Eggs and milk": each of the things joined together, when every one of them is a food we'd know. */
function joinedNames(list: string): string[] | undefined {
  const each = partsOf(list.replace(/^\s*(?:the|our|all|any|both) /i, "")).map((one) => one.trim().replace(/^(?:the|our|any) /i, "")).filter(Boolean);
  return each.length > 0 && each.every((one) => isKnown(ruledWords(one)) && !saysNo(one)) ? each : undefined;
}
/** They've run out, or they'd like it dropped at their door. None of it is a "no", though it reads like one: "no eggs left, send 4". */
function runningOut(typed: string): string {
  const theirs = (food: string, order: string) => isKnown(ruledWords(food)) && !partsOf(order).some(isOne);
  return typed
    // "Can you drop 5 cases eggs tomorrow"
    .replace(/\b(?:can|could|will|would) (?:you|u|yall) (?:please |pls )?drop (?:off )?(?=\d+ [^.;!?\n]*\b(?:today|tomorrow|tmrw|tonight|asap|(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*|by \w+|at \w+|this \w+|next \w+)\b)(?![^\n]*\b(?:from|off|out|instead|add|down|change|replace|swap|keep|only|order|invoice)\b)/gi, "need ")
    // "No eggs left, send 4", "no eggs on the shelf, need 3 cases"
    .replace(/\bno (?:more )?([a-z][a-z' -]*?) (?:left|(?:in|at|on|behind) (?:the|our|my) (?:[a-z-]+ )?(?:cooler|fridge|bar|walk[- ]?in|freezer|stock ?room|store ?room|back|pantry|kitchen|store|shop|shelf|shelves|counter|case|chiller|house|restaurant))\s*[,.;!]\s*(?=((?:(?:so|and|we|i|please|pls|can|could|you|u) )*(?:need|send|get|want|order|bring)\b[^.;!?\n]*))/gi, (say, food: string, order: string) => (theirs(food, order) ? `${food}, ` : say))
    // "Eggs and milk are sold out here, send 2 cs": it's their shelf that's empty.
    .replace(/(^|[.;!\n]\s*)([a-z][^.;:!?\n]*?) (?:is|are) (?:all |both |completely |totally )?(?:sold out|gone|out of stock)(?: (?:here|now|again|already|today|on (?:our|my) (?:shelf|shelves|end|side)|(?:at|in) (?:our|my|the) (?:store|shop|place|restaurant)))*\s*[,.;!]\s*(?=([^.;!?\n]+))/gi, (say, start: string, list: string, order: string) => {
      const names = joinedNames(list);
      return names && /\b(?:need|send|get|want|order|bring)\b/i.test(order) && !partsOf(order).some(isOne) ? `${start}${names.join(", ")}, ` : say;
    });
}
/** Each food in it as a "no" of its own, or nothing when one of them isn't a food we'd know. */
function refusing(list: string, start = ""): string | undefined {
  const names = joinedNames(list);
  return names && `${start}${names.map((name) => `no the ${name}`).join("; ")};`;
}
const NOT_WANTED = "(?:do(?:es)?n['’]?t|do(?:es)? not|did ?n['’]?t|did not|never|no longer|wo(?:uld)?n['’]?t|will not) (?:really |even |actually )?(?:want|need|like|ask for|order|asked for|ordered)";
const MINE = "(?:i|we|they|my \\w+|our \\w+)";
/** The name first and the "no" after it: "shrimp is the one I don't want", "eggs and milk are off the list", "bacon (skip)". */
const NO_AFTER: readonly RegExp[] = [
  new RegExp(`(?:is|are|was|were|['’]s) (?:the |an? )?(?:one|ones|thing|things|item|items|part)? ?(?:that |which )?${MINE} ${NOT_WANTED}`, "i"),
  new RegExp(`(?:that |which )?${MINE} ${NOT_WANTED}(?! (?:to|it|them)\\b)`, "i"),
  new RegExp(`(?:is|are|was|were)(?:n['’]?t| not) (?:exactly |really )?(?:what|the ones?|something|things?|one of the things) (?:that |which )?${MINE}(?:['’]?(?:re|m)| are| am)? (?:want(?:ed)?|need(?:ed)?|like|asked for|order(?:ed)?|after|looking for)`, "i"),
  /(?:is|are) (?:all |both |now )?(?:off (?:of )?(?:the|our|my) (?:list|menu|table|order)|(?:a |an )?(?:(?:hard|big|firm|total|absolute) )?no[ -]?go)/i,
  /(?:(?:just |really )?(?:did ?n['’]?t|did not|do ?n['’]?t|do not|does ?n['’]?t|are ?n['’]?t|is ?n['’]?t|wo ?n['’]?t) (?:sell(?:ing)?|move|moving))(?: (?:well|here|at all|for us))?/i,
].map((no) => new RegExp(`(^|[.;!?\\n]\\s*|,\\s*(?:and |but |so )?)([a-z][^.;:!?\\n]*?),? (?:${no.source})(?: (?:please|thanks|this (?:time|week|month)|right now|anymore|any more|today))?\\s*(?:$|[.,;!\\n]\\s*|(?= (?:but|and|so)\\b))`, "gi"));
const BUT_NOT = /^([^.;:!?\n\d]+? or [^.;:!?\n\d]+?),? but (?:not|no) (?:the |any )?([^.,;:!?\n]+?)(?=[\s.!?]*$)/i;
/** "Tortillas w/o cheese", "5 cs tortillas (NOT cheese)", "2 cs tortillas, no cheese, and 2 cs eggs". */
const WITHOUT = /^([^.;:!?\n]+?) w\/o(?:ut)? (?:the |any )?([^.;:!?\n,\d]+?)(?=[\s.!]*$)/i;
const NOT_ME = /([^.;:!?\n]+?) ?\((?:not|no) (?:the |any )?([^()\d]+?)\)\s*,?/gi;
const NO_ON_IT = /(\d ?(?:x|cs|cases?|bags?|box(?:es)?|lbs?|sacks?)\b[^.;!?\n]*?), no (?:the |any )?([^,.;!?\n\d]+?), (?:and )?(?=\d)/gi;
const ONE_OUT = [BUT_NOT, WITHOUT, NOT_ME, NO_ON_IT].map((one) => new RegExp(one.source, "i"));
const SKIPPED = "(?:skip|no|none|cancel(?:led)?|out|not (?:needed|now|this (?:time|week)|wanted)|no need|no thanks|pass|0)";
/** Read before the "please" comes off, since that's what says the milk is wanted. */
const noThanks = (typed: string) =>
  swapped(typed)
    // "No thanks on eggs, milk please"
    .replace(/(^|[.;!\n]\s*)no,? (?:thanks|thank (?:you|u)|thx|ty) (?:on|to|for|with) ([^,.;:!?\n]+?)\s*[,.;]\s*(?=[^.;!?\n]*\b(?:please|pls|need|want|send|just|only|instead|\d+)\b)/gi, (say, start: string, list: string) => {
      const names = joinedNames(list);
      return names ? `${start}${names.map((name) => `no the ${name}`).join("; ")}; ` : say;
    });
/** "Scratch the eggs", "not a fan of eggs", "loaded with eggs". */
const SCRATCHED =
  /(^|[,.;!\n]\s*|\b(?:and|but|so|then|actually) )(?:(?:please|pls|just|actually|we['’]?re|i['’]?m|we are|i am|let['’]?s) )*(?:scratch|drop(?! ?off)|cancel|remove|delete|cross off|take off|nix|ditch|hold(?: off on)?|not (?:really |exactly )?(?:a )?(?:big |huge )?fans? of|(?:already |still |all )?loaded (?:up )?(?:with|on)) (?:the |that |my |our )?([a-z][^,.;:!?\n]*?)(?=(?: (?:please|pls|thanks|from (?:the|my|our|that) (?:order|list)))*\s*(?:$|[,.;!\n]|(?:so|but|and) (?:just|only|keep|double|triple)\b|(?:keep|double|triple)\b))/gi;
const NTH: Record<string, number> = { first: 0, "1st": 0, former: 0, second: 1, "2nd": 1, third: 2, "3rd": 2, last: -1, latter: -1 };
function noAfter(typed: string): string {
  let text = typed
    // "Eggs and milk, just the second one"
    .replace(/^([^.;:!?\n]+?)\s*[,.;:!?–—-]+\s*(?:(?:actually|but|we|i|need|want|send|please|make it) )*(?:just|only) (?:the )?(first|1st|former|second|2nd|third|3rd|last|latter)(?: (?:one|item))?(?=[\s.!]*$)/i, (say, list: string, which: string) => {
      const names = joinedNames(list.replace(/\b\d+ ?(?:x|cs|cases?|bags?|box(?:es)?|lbs?) (?:of )?/gi, ""));
      const one = names?.at(NTH[which.toLowerCase()]!);
      return names && names.length > 1 && one ? `just ${one}; ${names.filter((name) => name !== one).map((name) => `no the ${name}`).join("; ")}` : say;
    })
    // "Scratch the eggs", "not a fan of eggs": off the order, and nothing they can't eat.
    .replace(SCRATCHED, (say, start: string, list: string) => {
      const names = joinedNames(list);
      return names?.every((name) => isName(ruledWords(name))) ? `${start}${names.map((name) => `no the ${name}`).join("; ")}` : say;
    });
  // "Cancel the eggs, keep the milk"
  if (text !== typed) text = text.replace(/\s*[,.;]?\s*\b(?:(?:and|but|so|just|please) )*(?:keep|double|triple) (?:up (?:on )?)?(?:the |our |my )?(?=([a-z][^,.;!?\n]*))/gi, (say, food: string) => (isOne(food) ? "; " : say));
  text = [WITHOUT, NOT_ME, NO_ON_IT].reduce((now, one) => now.replace(one, (say, before: string, food: string) => (joinedNames(food)?.every((name) => isName(ruledWords(name))) && partsOf(before).some(isOne) && !isName([...coreOf(partsOf(before).at(-1)!).asked, ...tokensOf(food)]) ? `${before}; ${refusing(food)} ` : say)), text);
  text = NO_AFTER.reduce((now, one) => now.replace(one, (say, start: string, list: string) => {
    // "Rice, shrimp I don't need": the rice is its own item. "Rice, shrimp and eggs are off the list" isn't.
    const joined = /(?:\b(?:and|or|n)\b|[&+])/i.test(list);
    const cut = joined ? -1 : list.lastIndexOf(",");
    const names = joinedNames(cut < 0 ? list : list.slice(cut + 1));
    return names ? `${start}${cut < 0 ? "" : `${list.slice(0, cut)}; `}${names.map((name) => `no the ${name}`).join("; ")}; ` : say;
  }), text);
  // "Bacon (skip), eggs": it's about the one before it, and any joined to that one.
  text = text.replace(new RegExp(`(^|[,.;\\n]\\s*)([^,.;:!?\\n()]+?) ?\\((?:${SKIPPED})(?: (?:it|this|that|one))?\\)\\s*(?:$|[,.;!]\\s*|(?=\\n)|(?:and|&|plus) )`, "gi"), (say, start: string, list: string) => {
    const names = joinedNames(list.replace(/^\s*(?:and |plus |& )?(?:\d+ ?(?:x|cs|cases?|bags?|box(?:es)?|lbs?)? )?/i, ""));
    return names ? `${start}${names.map((name) => `no the ${name}`).join("; ")}; ` : say;
  });
  // "Eggs, milk and rice are out"
  text = text.replace(/^([^.;:!?\n\d]+?) are (?:all )?out[\s.!]*$/i, (say, list: string) => {
    const names = joinedNames(list);
    return names && names.length > 1 ? names.map((name) => `no the ${name}`).join("; ") : say;
  });
  // "Eggs or bacon but not ham"
  text = text.replace(BUT_NOT, (say, list: string, food: string) => (joinedNames(list) && joinedNames(food) ? `${list}; no the ${food}` : say));
  // "Eggs + bacon - ham"
  if (/\S ?\+ ?\S/.test(text)) text = text.replace(/\s[-–—]\s+([a-z][a-z' -]*?)(?=\s*(?:$|[,.;+!\n]|\s[-–—]\s))/gi, (say, food: string) => (isKnown(ruledWords(food)) ? `; no the ${food}` : say));
  // "Any beef but brisket", "beef other than brisket"
  return text.replace(/\b(?:any|all)(?: of)?(?: the| your)? (?:kinds? of |other )?([^,.;:!?\n]+?) but (?:the |not )?(?!no\b|just\b|only\b|if\b|we\b|i\b)([^,.;:!?\n]+?)(?=\s*(?:$|[,.;!?\n]|please|pls|thanks))/gi, (say, kind: string, food: string) => (isOne(kind) && isKnown(ruledWords(food)) ? `${kind}, no the ${food}` : say));
}

/** Not a "no" to look for, and not a food to list: what they've put off, what it's all for, and what mustn't stand in for it. */
function setAside(typed: string): string {
  let text = feasts(noAfter(runningOut(typed)).replace(/\bpot luck\b/gi, "potluck"));
  // "Fruit platter: melon". A list of what they can't have isn't a heading.
  const bare = withoutHeading(text);
  const heading = text.slice(0, text.length - bare.length);
  if (heading && !UNWANTED.test(heading) && !/\b(?:allerg\w*|intoleran\w*|86|eighty|ban|banned|forbidden|refus\w*|return\w*|recall\w*|bad|wrong|stay|stop\w*|quit|less|nope|nah|hates?|dislikes?|unwanted|exclu\w*|omit\w*|cancel\w*|remov\w*|reject\w*|drop\w*|delet\w*|declin\w*|discontinu\w*|paus\w*|skip\w*|cut|kill|past|old|last|previous)\b/i.test(heading)) text = bare;
  // "86 list: shrimp, bacon"
  text = text.replace(/^\W*(?:(?:our|the|my) )?(?:86(?:['’]?d)?|eighty[ -]six|banned|ban|forbidden|skip(?:ped)?|avoid|excluded?|cancell?ed|removed?|rejected|dropped|deleted|declined|discontinued|paused|returned|recalled|no[ -](?:buy|go|order)|(?:do not|don['’]?t) (?:buy|order|send|want|need))(?: (?:list|items?|foods?|stuff))?\s*:\s*([^.;\n]*)/i, (_, items: string) => {
    const list = items.replace(/ for (?:me|us)\s*$/i, "");
    return refusing(list) ?? (partsOf(list).some(isOne) ? partsOf(list).map((one) => `no the ${one.trim()}`).join("; ") : `no: ${list}`);
  });
  // "Rice only. Bacon next month"
  for (const put of putOff(text)) {
    const food = put.replace(/^(?:the |maybe |we can do |i['’]?ll do |we['’]?ll do )+/, "").replace(/\s+(?:later(?: on)?|(?:some )?(?:other|another) (?:time|day)|next (?:month|week|year|time|order))(?:\s.*)?$/, "");
    const at = text.toLowerCase().lastIndexOf(put);
    if (at >= 0 && isOne(food)) text = `${text.slice(0, at)}no the ${food}${text.slice(at + put.length)}`;
  }
  return text
    // "2 cs eggs. Tell your driver to use the back gate"
    .replace(/(?<=\d[^.;!\n]*[a-z][.;!\n])\s*(?:(?:please|pls|and) )*(?:tell|ask|have) (?:your|the) (?:driver|delivery (?:guy|man|person|driver)|guys?) (?:to )?([^.;!\n]*)/gi, (say, what: string) => (isOne(what) || saysNo(what) ? say : ""))
    // "We don't have an account yet, need 5 cs rice": the rice is the order.
    .replace(/(^|[.;!\n]\s*)(?:we|i) (?:don['’]?t|do not|haven['’]?t) (?:have|got|opened|set up|got) (?:an? |our |any )?(?:(?:wholesale|business|company|credit|store) )?accounts?(?: (?:yet|with (?:you|you guys)|set up|here))*\s*[,.;:–—-]+\s*(?:(?:but|and|so) )?(?=([^.;!?\n]+))/gi, (say, start: string, order: string) => (HOW_MANY.test(order) && isOne(order.replace(SEND_US, "")) ? start : say))
    // "Doing tacos so tortillas, ground beef and cheese"
    .replace(/(^|[.;\n]\s*)(?:(?:we|i)(?:['’]?(?:re|m)| are| am)? )?(?:doing|having|hosting|throwing|planning|making) ([^,.;\n]{2,40}?),? so (?=([^.;\n]+))/gi, (say, start: string, what: string, rest: string) => (isOne(rest) && !saysNo(what) ? start : say))
    // "Shrimp - not this week", "shrimp no longer needed", "shrimp got cut from our menu"
    .replace(/(^|[,.;\n]\s*)(?:the |our )?([a-z][a-z' ]*?)(?:\s+[-–—]+\s*(?:not (?:this (?:week|month|time|round|order|year)|today|now|yet|for us)|(?:cancel|skip|drop|scratch)(?: (?:that|it))?|pass|never ?mind|nope|nah)|(?: is| are)? no longer (?:needed|wanted|required)|(?: got| was| were| is| are)? (?:cut from|taken off|dropped from) (?:our|the|my) menu)(?: (?:please|pls|thanks|for (?:me|us)))*(?=\s*(?:$|[,.;!\n]))/gi, (say, start: string, food: string) => `${refusing(food, start) ?? say}`)
    // "Shrimp? Hard no", "shrimp: absolutely not"
    .replace(/(^|[,.;\n]\s*)(?:the |our )?([a-z][a-z' ]*?)\s*(?:\?|:|\s[-–—]+)\s*(?:[a-z']+ ){0,3}?(?:no|not|nope|nah|never|pass)(?: (?:way|thanks|thank you|chance|sir|from (?:us|me)|for (?:us|me)|can do|(?:this|next) \w+|today|again))*(?=\s*(?:$|[,.;!\n]))/gi, (say, start: string, food: string) => `${refusing(food, start) ?? say}`)
    // "We're phasing out shrimp", "strike the shrimp", "we won't be needing shrimp"
    .replace(/(^|[,.;\n]\s*|\b(?:and|but|so) )(?:(?:please|pls|just|we|i|we['’]?re|we are|we['’]?ll|let['’]?s|our \w+|the \w+|my \w+) )*(?:strike|phas(?:e|ing) out|sit(?:ting)? out|(?:take|taking) a rain ?check on|rain ?check on|veto(?:ed)?|(?:switched|moved|moving|switching) away from|(?:wo|do)n['’]?t be needing|will not be needing|no longer (?:need|want|use|carry|serve)(?:ing)?|not in the market for|(?:did|do)n['’]?t ask for|not do(?:ing)?) (?:the |any |more )*([a-z][a-z' -]*?)(?: (?:(?:this|for) (?:week|month|time|round|order|now)|for (?:me|us)))*(?=\s*(?:$|[,.;!\n]))/gi, (say, start: string, food: string) => `${refusing(food, start) ?? say}`)
    // "My order was short 2 cases of yogurt, can you send them"
    .replace(/\b(?:my|our|the|last|your) (?:last |\w+day['’]?s? )?(?:order|delivery|invoice) (?:was|came|came in|is) (?:short|missing)(?: by| on)? (?=([^,.;\n]+))/gi, (say, food: string) => (isOne(food) ? "" : say))
    // "Hold bacon until next month, rice 4 cases now"
    .replace(/\bhold (?:the |my |our )?([a-z][a-z' -]*?) (?:until|till|til) [^,.;\n]+[,.;\n]\s*(?=(.+))/gi, (say, food: string, rest: string) => (isKnown(ruledWords(food)) && isOne(rest) ? `no the ${food}; ` : say))
    // "Shrimp out of the question, rice ok"
    .replace(/(^|[,.;\n]\s*|\b(?:and|but) )(?:the )?([^,.;:!?\n]+?)(?: is| are|['’]s)? (?:out of the question|off limits)\s*(?:[,.;]|\b(?:but|and)\b|$)\s*/gi, (say, start: string, food: string) => (isOne(food) ? `${start}no the ${food}; ` : say))
    // "Rice, no substitutions such as pasta"
    .replace(/\b(?:no|without) (?:any )?(?:subs?|substitut\w*|alternativ\w*|replacements?|swaps?)(?: or (?:subs?|substitut\w*|alternativ\w*|replacements?|swaps?))? (?:such as|like|with|using|including|eg|e\.g\.) (?:the |any )?(?=[a-z])/gi, "no ")
    // "Do not substitute rice with pasta"
    .replace(/\b(?:please )?(?:do not|don['’]?t|never|no) (?:(?:substitut(?:e|ing)|sub|subbing) ([^,.;:!?\n]+?) with|(?:swap|swapping|switch|switching|replac(?:e|ing)) ([^,.;:!?\n]+?) (?:with|for|to)) ([^,.;:!?\n]+)/gi, (say, one: string | undefined, two: string | undefined, other: string) => (isOne((one ?? two)!) && isOne(other) ? `${one ?? two}, no the ${other}` : say))
    // "We have no more eggs, send two cases" of them.
    .replace(/\b(?:(?:we|i)(?:['’]ve)? )?(?:have|got|there(?:['’]?s| is| are)) no more ([a-z][a-z' -]*?)\s*[,.;!]\s*(?=([^.;!?\n]+))/gi, (say, food: string, rest: string) => (isKnown(ruledWords(food)) && /\b(?:need|send|get|want|order|bring)\b/i.test(rest) && !partsOf(rest).some(isOne) ? `${food}, ` : say))
    // "No beef except ground beef"
    .replace(/\bno (?:the |any |other )?([^,.;:!?\n]+?),? (?:except(?: for)?|other than|besides|apart from|aside from|but) (?!not\b|no\b|just\b|only\b)([^,.;:!?\n]+)/gi, (say, food: string, other: string) => (isKnown(ruledWords(food)) && isOne(other) && !/\b(?:need|want|send|get|give|add|like|have|please)\b/i.test(other) ? `no the ${food}; just ${other}` : say))
    .replace(/([^,.;:!?\n]+?)\s*[,.;]? (?:and |but )?no other (?=([a-z][a-z' -]*))/gi, (say, one: string, food: string) => (isOne(one) && !/\b(?:just|only|no|not)\b/i.test(one) && isKnown(ruledWords(food.split(/ (?:and|or|please|pls|thanks) ?/)[0]!)) ? `just ${one.trim()}; no the ` : say))
    .replace(/\bno other (?=([a-z][a-z' -]*))/gi, (say, food: string) => (isKnown(ruledWords(food.split(/ (?:and|or|please|pls|thanks) ?/)[0]!)) ? "no the " : say))
    // "No turkey bacon, just bacon"
    .replace(/\bno (?:the |any )?([a-z]+) ([a-z ]+?)s?\s*[,;.]? (?:just|only) (?:the |some )?(?:(?:regular|plain|normal|real) )?(\2s?)(?=\s*(?:$|[,.;!?]|please|pls|thanks))/gi, (say, kind: string, _food: string, food: string) => (isOne(food) && !isKnown(ruledWords(`${kind} ${food}`)) ? food : say))
    // "What's good for a potluck, maybe lasagna or enchiladas?"
    .replace(/^(?:(?:hi|hey|hello)[\s,!.]+)?(?:wh?at(?:['’]?s| is| are| would be)?|any(?:thing)?|got any(?:thing)?|which is) (?:good|best|nice|easy|popular|recommended|ideas?|suggestions?|do (?:you|u) (?:recommend|suggest))\b[^,;:?.!\n–—]*(?:[,;:?.!–—-]+\s*|\s+)(?:(?:maybe|perhaps|like|thinking(?: of| about)?|possibly|i was thinking|we were thinking|something like|such as)\s+)+(?=(.+))/i, (say, foods: string) => (partsOf(foods.replace(/[?.!\s]+$/, "")).every(isOne) ? "" : say));
}

/** "No beef, just ground beef": what comes after "just" is what they want, though it's one kind of what they've turned down. */
function sparedIn(text: string, ruled: string[][], all?: string, typed = ""): Food[] {
  // "Breaded shrimp and rice, scratch the shrimp" means the breaded ones. With shrimp on the order as well, it's only that.
  const scratched = [...typed.matchAll(SCRATCHED)].filter(([say]) => !/\b(?:fans?|loaded)\b/i.test(say)).flatMap(([, , list]) => joinedNames(list!) ?? []).map((name) => ruledWords(name).join(" "));
  const listed = partsOf(typed.replace(SCRATCHED, ";")).map((part) => ruledWords(part.replace(SEND_US, "").replace(/^[\W\d]*(?:(?:cs|cases?|bags?|box(?:es)?|lbs?) )?(?:of )?(?=[a-z])/i, "")).join(" "));
  // "Cancel the eggs, keep the liquid eggs"
  const kept = typed.split(/\b(?:keep|double|triple)\b/i).slice(1).flatMap(partsOf).map((part) => ruledWords(part.replace(/^\W*(?:up |on |the |our |my )+/i, "")).join(" "));
  const apart = (words: string[], asked: string[]) =>
    (scratched.includes(words.join(" ")) && kept.includes(asked.join(" ")) && asked.length > words.length) ||
    all === undefined || (asked.some((word) => !words.includes(word) && !new RegExp(`^(?:${ANIMALS}|canned|and)$`).test(word)) && (!scratched.includes(words.join(" ")) || listed.includes(words.join(" "))));
  return (all === undefined ? justThose(text) : partsOf(all)).map((part) => part.replace(/^\W*(?:what|which) (.+?) (?:do|have) (?:you|u) (?:have|got|carry|sell)\W*$/i, "$1")).flatMap((part) => {
    const { asked } = coreOf(fold(all === undefined ? part : part.replace(SEND_US, "")).replace(PACK, "").replace(AMOUNT, " ").replace(new RegExp(`\\b${POLITE}\\b`, "g"), " ").trim());
    const hit = asked.length > 0 ? lookUp(asked, true) : undefined;
    const kindOf = (words: string[]) => !sameThing(words, asked) && apart(words, asked) && !asked.every((word) => word === "and" || words.includes(word)) && hit!.foods.every((food) => isRuled(food, words) || isInside(food, words) || (words.join(" ") === "pork" && food.id === "ham"));
    return hit?.kind === "match" && ruled.some(kindOf) ? hit.foods : [];
  });
}
/** "Send 2 cs" in front of a food. */
const SEND_US = /^\W*(?:(?:please|pls|just|and|but|so|we|i|can|could|you|u) )*(?:add|send|need|want|get|give|bring|order|quote|take)(?: (?:me|us))?(?: (?:some|the|more))? (?:\d+ ?(?:x|cs|cases?|bags?|box(?:es)?|lbs?|packs?)? )?(?:of )?/i;
/** Each thing they say they want "just" or "only". */
function justThose(text: string): string[] {
  const asks = [...text.matchAll(/\b(?:just|only)\s+([^,.;:!?]+)|([^,.;:!?]+?)\s+only\b/gi)].map(([, after, before]) => (after ?? before)!.split(/\b(?:no|not|without)\b/i)[0]!);
  return asks.flatMap((ask) => partsOf(ask));
}

const POLITE = "(?:please|pls|plz|kindly|thanks|thank you|thx|tnx|ty|salamat)";
const SAYS_NO = "(?:not|no|without|w\\/o|except(?: for)?|skip|omit|exclude|excluding|remove|leave out|hold the|minus|walang)";
/** The same order in the plainest shape: a "no" in brackets, two lists under headings, "rice yes, shrimp nope". */
function putStraight(text: string): string {
  return text
    // "Coke (not diet) and milk": the "no" ends where the brackets do.
    .replace(new RegExp(`\\s*\\(\\s*(${SAYS_NO}\\b[^()]*)\\)\\s*,?(?:\\s*(?:and|&|plus)\\b)?\\s*`, "gi"), ", $1; ")
    // A courtesy inside a "no" says nothing about it.
    .replace(new RegExp(`\\b(?:please|pls|plz|kindly)\\s+(?=(?:${SAYS_NO}|leave|don['’]?t|do not|hold|cut|drop|cancel|scratch|take|keep|86|never|avoid)\\b)`, "gi"), "")
    .replace(new RegExp(`\\b(${SAYS_NO}|don['’]?t send|do not send)\\s+(?:please|pls|plz)\\s+`, "gi"), "$1 ")
    .replace(new RegExp(`(\\b${SAYS_NO}\\b[^.;,!?\\n]*?),?\\s+${POLITE}(?=\\s*[,;.\\n])`, "gi"), "$1")
    .replace(/\benough (?:with|of) (?:the |that )?(?=[a-z])/gi, "no ")
    // "Magkano po ang isang sakong bigas"
    .replace(/\bmagkano\b(?: (?:po|naman|ba))+/gi, "magkano")
    .replace(/\bpa-?quote\b(?: (?:po|naman|ba|ang|ng))*/gi, "quote")
    // "We have shrimp coming from Sysco": they're set for that one.
    .replace(/(^|[,.;\n]\s*)(?:we|i)(?:['’]ve)? (?:already )?(?:have|got|get) (?:some |the |our )?(?!an? )([a-z][a-z' -]*?) (?:coming|on order|on the way|arriving)\b[^,.;\n]*(?=$|[,.;\n])/gi, (say, start: string, food: string) => (isOne(food) ? `${start}no the ${food}` : say))
    // "No thank you to the shrimp"
    .replace(/\bno,? (?:thanks|thank (?:you|u)|thx|tnx|ty) (?:to|on|for|with) (?:the |any |your |that )?(?=[a-z])/gi, "no ")
    .replace(/\bisang (sako|kahon|kaso)(?:ng)?\b/gi, (_, pack: string) => `1 ${pack === "sako" ? "sack" : pack === "kahon" ? "box" : "case"}`)
    .replace(/\bmaybe (?:some |a few )?(?=[a-z])/gi, "")
    // "Need rice asap 10 bags": the bags are the rice's.
    .replace(/(?<=[a-z]) (?:asap|please|pls) (?=\d+ ?(?:cs|cases?|bags?|box(?:es)?|sacks?|lbs?|trays?|packs?)\s*(?:$|[,.;!\n]))/gi, " ")
    // "Eggs x 2 trays"
    .replace(/(?<=[a-z])\s+x\s?(?=\d+ ?(?:trays?|flats?|cs|cases?|box(?:es)?|bags?|sacks?|cartons?|packs?|tubs?|pails?|dozen)\b)/gi, " ")
    .replace(/(?<=[a-z])\s+(\d+)\s?x\s(?=(?:trays?|flats?|cases?|box(?:es)?|bags?|sacks?|cartons?)\b)/gi, " $1 ")
    // "Wings x 3", "3 x wings", "shrimp x large"
    .replace(/(?<=[a-z])\s+x\s+(?=\d+\s*(?:$|[,.;!?\n])|(?:large|jumbo|small)\b)/gi, " ")
    .replace(/(^|[,;\n]\s*)(\d+)\s+x\s+(?=[a-z])/gi, "$1$2 ")
    // "Rice yes, shrimp nope"
    .replace(/^(?=.*\b(?:yes|yep|yeah|yup)\b)(?:(?!(?:yes|yep|yeah|yup|no|nope|nah)\b)[^\s,;.:?!](?:(?![ ,:-](?:yes|yep|yeah|yup|no|nope|nah)\b)[^,;.:?!\n])*[ ,:-]+(?:yes|yep|yeah|yup|no|nope|nah)\b\s*(?:[,;.!]|\band\b|\bbut\b|$)\s*)+$/i, (say) =>
      [...say.matchAll(/([^,;.:?!\n]+?)[ ,:-]+(yes|yep|yeah|yup|no|nope|nah)\b\s*(?:[,;.!]|\band\b|\bbut\b|$)\s*/gi)].map(([, food, mark]) => (/^n/i.test(mark!) ? `no the ${food!.trim()}` : food!.trim())).join("; "))
    .replace(/(^|[,;.]\s*)(?:yes|yep|yeah),?\s+(?!to\b)(?=[a-z])/gi, "$1")
    // "Need: bacon, eggs. Don't need: rice, ham"
    .replace(/\b(?:(?:we |i )?(?:don['’]?t|do not) (?:need|want|send)|no need|not needed|not wanted|exclud(?:e|ing)|leave out|except|skip|no|not)\s*:\s*([\s\S]+?)(?=[;.\n]?\s*\b(?:need|want|yes|send|order)\s*:|\.(?:\s|$)|\n\s*\n|$)/gi, (say, list: string) => {
      const each = list.split(/[,;\n/&]|\s(?:and|or)\s/i).map((one) => one.trim()).filter(Boolean);
      return each.length > 0 && each.every((one) => isKnown(ruledWords(one.replace(/^(?:the|any) /i, "")))) ? `${each.map((one) => `no the ${one}`).join("; ")}; ` : say;
    })
    .replace(/(^|[.;\n]\s*)(?:need|want|yes|send|order)\s*:\s*/gi, "$1")
    // "Bacon is out, ham is in"
    .replace(/(^|[,.;]\s*)([^,.;:!?\n]+?) (?:is|are) out[,;.]?\s*(?:and |but )?([^,.;:!?\n]+?) (?:is|are) in(?=\s*(?:$|[,.;!]))/gi, "$1no the $2; just $3")
    .replace(/(^|[,.;]\s*)([^,.;:!?\n]+?) (?:is|are) in[,;.]?\s*(?:and |but )?([^,.;:!?\n]+?) (?:is|are) out(?=\s*(?:$|[,.;!]))/gi, "$1$2; no the $3")
    // "No huevos" is eggs. The words we have ourselves stay as they are.
    .replace(/[a-zñ]{3,}(?! norte\b)/gi, (word) => (OURS.has(word.toLowerCase()) || OURS.has(single(word.toLowerCase())) || (!saysNo(text) && (WORDS.has(single(word.toLowerCase())) || !tidy(text).split(" ").includes(fold(word)))) ? word : foodInEnglish(word).replace(/^(?:egg|peanut|nut)$/, (name) => (name !== word.toLowerCase() && /s$/i.test(word) ? `${name}s` : name))))
    // "No breaded shrimp only cooked"
    .replace(new RegExp(`(?<=\\b${SAYS_NO}\\b[^,.;:!?\\n]*[a-z]) (?=(?:only|just) (?:${[...ASIDE].filter((word) => word.length > 3).join("|")})\\s*(?:$|[,.;!?]))`, "gi"), "; ");
}

/** "No breaded or raw shrimp" is no breaded shrimp and no raw shrimp, whichever comes first. */
function eachKind(text: string): string {
  return text.replace(new RegExp(`\\b(${SAYS_NO}|(?:don['’]?t|do not) (?:want|need|send|add|include))\\s+((?:any |the )?)([^,;.:!?/&]+?(?:(?:\\s*[,/&]\\s*(?:(?:or|and|nor) )?|\\s(?:or|and|nor)\\s)[^,;.:!?/&]+?)+)(?=\\s*(?:$|[;.:!?(–—]|\\s-\\s|,?\\s(?:only|just|but|for|with|in|on)\\b))`, "gi"), (say, no: string, any: string, list: string) => {
    const each = list.split(/\s*[,/&]\s*(?:(?:or|and|nor)\s+)?|\s(?:or|and|nor)\s/i).map((one) => one.trim().replace(/^(?:any|the) /i, ""));
    // Up to the first one that names a food: what comes after it is another matter.
    const tells = (words: string[], food: string[]) => words.length > 0 && !isName(tokensOf(words.join(" "))) && (words.every((word) => ruledWords(word).every((one) => ASIDE.has(one))) || (!isKnown(ruledWords(words.join(" "))) && ENTRIES.some(({ food: one }) => isRuled(one, ruledWords([...words, ...food].join(" "))))));
    const plain = (one: string) => ruledWords(one).length > 0 && ruledWords(one).every((word) => ASIDE.has(word));
    // "Shrimp, not breaded or raw": each is a "no" of its own.
    if (each.length > 1 && each.every(plain)) return each.map((one) => `${no} ${one}`).join(", ");
    for (let at = 1; at < each.length; at += 1) {
      if (plain(each[at]!)) continue;
      const words = each[at]!.split(/\s+/);
      const from = [1, 2, 0].find((size) => size < words.length && isKnown(ruledWords(words.slice(size).join(" "))) && (size === 0 || tells(words.slice(0, size), words.slice(size))));
      if (from === undefined) continue;
      // "Frozen or ground beef": the last is a food by its own name, and frozen is said of the beef.
      const own = from === 0 && words.length > 1 && each.slice(0, at).every(plain);
      const food = own ? words.slice(-1) : words.slice(from);
      if ((from === 0 && !own) || !each.slice(0, at).every((one) => tells(one.split(/\s+/), food))) return say;
      const kinds = [...each.slice(0, at).map((one) => `${one} ${food.join(" ")}`), each[at]!].map((one) => `${any}${one}`);
      const cut = list.indexOf(each[at]!, each.slice(0, at).join("").length) + each[at]!.length;
      return `${no} ${kinds.join(" or ")}${list.slice(cut)};`;
    }
    return say;
  });
}

/** What they typed, less the "hi" and the "thanks". After a "no", "Chicken please" as its own sentence is how we know they want it. */
function plainOf(raw: string): string {
  const hello = raw.replace(GREETING, "").replace(POLITE_FIRST, "");
  const text = /[\p{L}\d]/u.test(hello) ? hello.replace(GREETING, "") : raw;
  const last = /[.;!?\n](?!\d)\s*[^.;!?\n]*$/.exec(text.replace(/[\s.!?]+$/, ""));
  if (last && /\S/.test(text.slice(0, last.index)) && saysNo(text.slice(0, last.index)) && mentioned(coreOf(last[0]).asked, true).length > 0) return text;
  // "Milk and cookies no, thanks" is still a no to both.
  const short = text.replace(new RegExp(`(?<=[a-z] )(no|nope),?\\s+${POLITE}(?:[\\s,.!]+${POLITE})*[\\s.!]*$`, "i"), "$1").replace(THANKS, "$1");
  return /[\p{L}\d]/u.test(short) ? short : raw;
}

function reading(query: string): Found {
  const raw = query.trim();
  // A new line ends whatever was being said: "no shrimp", then "rice" under it, still wants rice.
  const written = spelledOut(raw);
  const ticked = unmarked(plainOf(noThanks(written)));
  // "Don't swap rice for eggs", "you sent rice instead of eggs": which of them they want isn't ours to guess.
  if (WHICH_ONE.test(written)) return { typed: raw, sentence: isSentence(raw), kind: "need", no: "unsure", foods: [] };
  // A cross or a tick that could belong to either of two things.
  if (ticked === undefined) return { typed: raw, sentence: isSentence(raw), kind: "need", no: "unsure", foods: [] };
  const whole = weekly(withoutLead(putStraight(setAside(ticked))).replace(/\bdis week\b/gi, "this week"))
    // "No shrimp or", and under it "lobster", is still the one "no".
    .replace(/(\b(?:n?or|and)|&)[^\S\n]*\n\s*|[^\S\n]*\n\s*(?=n?or\b)/gi, (_, joins: string | undefined) => `${joins ?? ""} `)
    .replace(/([,;:.?!]?)[^\S\n]*\n\s*/g, (_, end: string) => `${end || ";"} `)
    .replace(/\s+/g, " ")
    .replace(/\bp ?(?:&|and|n) ?d\b/gi, "peeled deveined")
    .replace(/\bt[ -]?bone/gi, "t-bone")
    .replace(/\bshell[ -]fish/gi, "shellfish")
    .replace(/\b1\/2 ?(?:&|and|n|\+) ?1\/2(?!\d)/gi, "half and half")
    // "No crab meat" is the crab, and "no meat" is every meat.
    .replace(/\b(no|not|without|skip|except|and|or|nor)( any| the)? (crab|lobster|shrimp) ?meat\b/gi, "$1$2 $3")
    // The percentage isn't in the orders, and low fat is.
    .replace(/\b(no|not|without|skip|except) [12] ?(?:%|percent)(?: milk)?(?=\W|$)/gi, "$1 low fat milk")
    // "Soy or oyster sauce" is two sauces, and "beef or chicken broth" two broths.
    .replace(/\b(soy|soya|fish|oyster|hoisin)(,? (?:or|and|&) |\/)(?=(?:soy|soya|fish|oyster|hoisin) sauce\b)/gi, "$1 sauce$2")
    .replace(/\b(chicken|beef|pork|turkey|fish|vegetable|veggie|mushroom)(,? (?:or|and|&) |\/)(?=(?:chicken|beef|pork|turkey|fish|vegetable|veggie|mushroom) (broth|stock|bouillon|gravy|base|soup)\b)/gi, "$1 $3$2")
    // "Eggs waffles" is two foods, though "egg waffles" would be one.
    .replace(/\b(?!chips)([a-z]{3,}s) (?=(?:burritos?|enchiladas?|lasagnas?|sandwich(?:es)?|tortillas?|cookies|candy|pastries|muffins|waffles)\b)/gi, (say, food: string) => (FOOD_WORDS.has(single(food.toLowerCase())) && single(food.toLowerCase()) !== food.toLowerCase() ? `${food}, ` : say))
    // "Chicken nothighs"
    .replace(/\bno([a-z]{3,})\b/gi, (word, food: string) => (!WORDS.has(single(word.toLowerCase())) && !EVERYDAY.has(word.toLowerCase()) && FOOD_WORDS.has(single(food.toLowerCase())) ? `no ${food}` : word));
  const { marked, brands } = branded(eachKind(whole));
  // Beside another brand, Impossible is one more that our orders never name.
  const plants = brands.length > 0 ? [...raw.matchAll(/\b(impossible|beyond)(?= (?:beef|burgers?|meat(?:balls?)?|sausages?|chicken|pork|patt(?:y|ies)|nuggets?)\b)/gi)] : [];
  for (const { 0: name, index } of plants) brands.splice(brands.filter((one) => raw.indexOf(one) >= 0 && raw.indexOf(one) < index).length, 0, name[0]!.toUpperCase() + name.slice(1).toLowerCase());
  const packs = raw.match(PACK_SAID) ?? [];
  const about = brands.length > 0 ? { brands, ...(packs.length === 1 ? { pack: packs[0]! } : {}) } : {};
  const putPlainly = (text: string) =>
    LEAVE_OUT.reduce((now, [say, no]) => now.replace(say, no), stockedUp(text)).replace(/;[\s.;,]*[.;,]/g, ";").replace(TOO, "$1no the $2").replace(/^(.+?)[- ]free$/i, (all, name: string) => (isOurs(name) || name === A_BRAND ? `no ${name}` : all)).replace(NO_LOT, "$1 the ");
  // Which brand it is was never written down, so with one ruled out nothing here is safe to show.
  if (brands.length > 0 && without(putPlainly(marked)).out.some((words) => words.includes(A_BRAND) || HINTED.some((brand) => brand.every((word) => words.includes(word))))) {
    return { typed: raw, sentence: isSentence(whole), kind: "need", no: "unsure", foods: [] };
  }
  const typed = unbranded(marked);
  if (brands.length > 0 && !typed) return { typed: raw, sentence: false, kind: "none", foods: [], ...about };
  const plain = putPlainly(typed);
  // "Cage free" and "no salt added" are needs, and those are read further on.
  const { out, names, freed, either, unclear, ...left } = without(OWN_AND.reduce((now, name) => now.replace(new RegExp(`(\\b(?:no|not|without|except|or|nor) (?:the |any )?)${name}\\b`, "gi"), (_, no: string) => no + name.replace(/ and /g, " ")), aimed(plain).replace(new RegExp(NEEDS, "gi"), " ")));
  // "Any milk in this week?" asks what's in, not what's in the milk.
  let rest = left.rest;
  const [asTyped, asRead] = [typed.replace(/\bno rush\b/gi, ""), plain].map((text) => dietRequest(text.replace(/\b(dark|white|red|breast|thigh|leg|wing|drumstick|rib|shank|crab|lobster) meat\b/gi, "$1").replace(/\bin (this|next) week\b/gi, "$1 week").replace(/ in (?:the|my|our|this) order\b/gi, ""), { names: NAMES, isFood }));
  const diet = asTyped ?? asRead ?? null;
  const base: Pick<Found, "typed" | "sentence" | "brands" | "pack" | "ruled"> = { typed: raw, sentence: isSentence(typed), ...about };
  // "Bacon is the one I don't want", "peanut butter (skip)": a line off the order, and nothing they can't eat.
  const offOrder = noThanks(written) !== written || noAfter(ticked) !== ticked;
  const strict = diet && (diet.kind !== "avoid" || FOR_A_DIET.test(typed) || (diet.foods.some((word) => NEVER_A_CHOICE.has(single(word))) && !(offOrder && out.length > 0 && out.every((words) => isName(words)))));
  // "We don't eat pork. Need chicken thighs": no allergy and no faith, so the rest is listed and the page says how far that goes.
  const mixed = offOrder && (swapped(written) !== written || ONE_OUT.some((one) => one.test(ticked))) && out.flat().some((word) => !isFood(word) || /^(?:cheese|milk|egg|butter|flour|sugar)$/.test(word)) && MADE_OF_MORE.test(rest);
  const byName = mixed || (!strict && diet !== null && (WONT_EAT.test(typed) || diet.foods.some((word) => ASK_INSIDE.has(single(word)))));
  if (strict) {
    return { ...base, ruled: diet.kind === "contents" ? undefined : diet.foods.map(tokensOf), kind: "need", no: "ingredients", foods: diet.kind === "contents" ? askedAbout(plain, diet) : [] };
  }
  if (out.length > 0) limit = Infinity;
  const found = asOrdered(look(typed, rest || typed), rest, typed);
  if (found.listedAs && !unclear) return { ...base, ...found, typed: raw };
  // "Cheese, but not cream cheese" leaves out the one, not every cheese.
  const banned = (offOrder ? [] : (diet?.foods ?? [])).map(tokensOf).filter((words) => !out.some((longer) => longer.length > words.length && words.every((word) => longer.includes(word))));
  // "No pork, chicken only" wants the chicken, and so does "no pork" with chicken on the next line.
  const clauses = sentences(plain).map((text) => ({ words: tokensOf(text), no: UNWANTED.test(text) || saysNo(asked(text), NAMES) }));
  const wants = (words: string[]) =>
    out.length > 0 &&
    ((!out.some((one) => one.join(" ") === words.join(" ")) && freed.some((text) => words.every((word) => tokensOf(text).includes(word)))) || new RegExp(`\\b${words.join("s? ")}(?:e?s)? (?:only|instead|(?:is|are) (?:fine|good|ok|okay))\\b`, "i").test(plain) ||
      (clauses.length > 1 && !clauses.some((one) => one.no && words.every((word) => one.words.includes(word)))));
  const ruled = [...out, ...banned.filter((words) => !wants(words))].filter((words) => words.length > 0);
  // "Only cooked", with the food itself ruled out, leaves nothing to look for.
  if (out.length > 0 && rest && coreOf(rest).asked.every((word) => ASIDE.has(word) || word === "only" || word === "just")) rest = "";
  const more = either || EITHER_WAY.test(typed) || saysNo(asked(rest), NAMES);
  if (ruled.length === 0 && !more) {
    const all = complete(rest, found);
    return { ...all, ...about, kind: all.kind === "match" && brands.length > 0 ? "closest" : all.kind, typed: raw, whole: brands.length === 0 && all === found && (found.whole ?? understood(typed, found)), many: severalIn(rest), others: unplaced(rest, all), rest: UNWANTED.test(plain.replace(BONELESS, "").replace(new RegExp(NEEDS, "gi"), "")) ? typed : rest };
  }
  base.ruled = ruled;
  const between = betweenNoAndJust(plain);
  if (between.length > 0) return { ...base, kind: "need", no: "unsure", foods: [], closed: true, guess: beside(rest, [...ruled, ...between], base) };
  if (unclear) return { ...base, kind: "need", no: "unsure", foods: [], closed: true, guess: beside(rest, ruled, base) };
  // A "no" nobody here can read lists nothing at all.
  const known = (words: string[]) => isKnown(words) || inGuide(words) || words.every((word) => ASIDE.has(word) || SIZES.has(word)) || BUSINESS.some(({ about }) => about.test(words.join(" ")));
  const read = !more && (out.every(known) || !saysNo(asked(typed), NAMES)) && (!diet || out.length > 0);
  if (!read) return { ...base, kind: found.kind === "question" && BUSINESS.some(({ about }) => about.test(fold(typed))) ? "question" : "need", no: "unsure", foods: [], answer: found.answer };
  const spared = sparedIn(plain, ruled, offOrder ? rest : undefined, ticked);
  // "No shrimp, just prawns" turns down what it asks for.
  if (partsOf(rest).some((part) => /\b(?:just|only|instead|but|swap|sub|substitute|switch|replace|trade|change)\b/i.test(raw) && out.some((words) => sameThing(words, coreOf(part.replace(SEND_US, "").replace(/\b(?:just|only|instead|but)\b/gi, " ")).asked)))) return { ...base, kind: "need", no: "unsure", foods: [] };
  // "Pollock or chicken but not chicken thighs" asks for the chicken by its own name.
  const byItself = (food: Food) => offOrder && partsOf(rest).some((part) => coreOf(part.replace(SEND_US, "")).asked.join(" ") === tokensOf(food.name).join(" ")) && !ruled.some((words) => isRuled(food, words));
  const near = rest ? complete(rest, found, ruled).foods : [];
  const allowed = near.filter((food) => spared.includes(food) || byItself(food) || !isLeftOut(food, ruled, rest, offOrder ? null : diet));
  // "Turkey other than turkey breast": there's a breast in a whole one, and it's still another item.
  const wanted = allowed.length === 0 && /\b(?:other than|besides|apart from|aside from|any [^,.;]+ but)\b/i.test(raw) ? near.filter((food) => !ruled.some((words) => isRuled(food, words))) : allowed;
  // "Sausage, ham. Actually scratch the ham", "butter ❌ sausage ✅": that's a line off the order, not something they can't have.
  const kept = tokensOf(rest);
  const crossedOff = /\b(?:cancel|scratch|remove|drop|delete|cross off|take off)\b/i.test(raw) || offOrder || ([...raw].some((one) => CROSS.includes(one)) && ticked.includes("no the ")) || (out.length > 0 && out.every((words) => words.every((word) => kept.includes(word))));
  // "No pork, just egg rolls": nobody can say from here what's in those.
  const doubts = crossedOff ? [] : (diet?.foods ?? []).filter((word) => !isFood(word));
  const foods = wanted.filter((food) => spared.includes(food) || !doubts.some((word) => MADE_OF_MORE.test(food.name) && (LARD.test(word) ? !PLAIN_BAKES.lard.test(food.name) : /^cheeses?$/i.test(word) ? !PLAIN_BAKES.cheese.test(food.name) : !MEATS.test(word) || MIGHT_HAVE_MEAT.test(food.name))));
  // "2 cases chicken, no thighs, just breasts" is only the breasts.
  const justOne = /\b(?:just|only)\s+(?:the |some )?([a-z -]+?)(?: please| thanks| thank you)?[\s.!]*$/i.exec(rest)?.[1];
  const those = justOne ? foods.filter((food) => named(coreOf(justOne).asked).includes(food)) : [];
  for (const word of justOne ? kept.filter((one) => !coreOf(justOne).asked.includes(one)) : []) {
    const wide = named([word]);
    const within = those.filter((food) => wide.includes(food));
    if (within.length > 0 && foods.every((food) => wide.includes(food) || those.includes(food))) {
      foods.splice(0, foods.length, ...within);
      break;
    }
  }
  // They're still part of the order, so they're named beside the rest.
  const others = [...(unplaced(rest, { ...found, foods: wanted }, ruled) ?? []), ...wanted.filter((food) => !foods.includes(food) && isItself(food, kept)).map((food) => said(food.name))];
  // "No beef, just burgers, 2 cs rice": the burgers were beef, so they're named.
  for (const part of foods.length > 0 ? justThose(plain) : []) {
    const { asked } = coreOf(part);
    if (!isOne(part) || ruled.some((words) => words.join(" ") === asked.join(" ")) || others.includes(part.trim()) || lookUp(asked)?.foods.some((food) => foods.includes(food)) || mentioned(asked, true).some((food) => foods.includes(food))) continue;
    others.push(part.trim().replace(/ (?:please|pls|thanks)$/i, "").toLowerCase());
  }
  // How it's cut, kept or flavored isn't a food we've left out: "wings, no skin".
  const asides = ruled.every((words) => words.every((word) => ASIDE.has(word) || SIZES.has(word)));
  const isFoodOut = !asides && ruled.some((words) => isCut(words) || ENTRIES.some(({ food }) => isRuled(food, words)));
  // "Not a single ham": "single" isn't what they're refusing, so the whole of it is looked at again.
  const looked = ruled.some((words) => isKnown(words) || inGuide(words)) || ruled.flat().every((word) => ASIDE.has(word)) ? rest : typed;
  const asks = found.kind === "question" && !(isFoodOut && !BUSINESS.some(({ about }) => about.test(typed.toLowerCase())));
  if (asks || found.kind === "need") return { ...found, ...base, foods, many: severalIn(rest), rest: looked };
  if (found.kind === "paper" || found.kind === "supplies") return { ...found, ...base, rest: looked };
  // "No beef, just steak": every steak we list is beef, so it's one or the other.
  const only = /\b(?:just|only)\s+([^,.;:!?]+)|([^,.;:!?]+?)\s+only\b/i.exec(rest)?.slice(1).find(Boolean);
  if (only && foods.length === 0 && wanted.length === 0 && (search(only)?.foods.length ?? 0) > 0) return { ...base, kind: "need", no: "unsure", foods, closed: true };
  const no = foods.length > 0 ? (isFoodOut ? "out" : undefined) : wanted.length > 0 || asides ? "unsure" : "out";
  // "Nuggets, not breaded": the orders do say, so the page can too.
  const [one, two] = found.foods;
  const way = asides && foods.length === 0 && one && !two ? ruled.flat().find((word) => ENTRIES.find(({ food }) => food === one)?.lines.every((line) => line.has(word))) : undefined;
  if (way) return { ...base, kind: "need", no, foods, listedAs: `${said(one!.name)} as ${way === "bonein" ? "bone-in" : way}` };
  const upper = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);
  const parts = names.length === 1 && isBroad(names[0]![1]) ? partsOf(rest).flatMap((part) => things(part).map(({ words, hit }) => ({ words, hit, name: nameIn(part, words) }))).filter(({ words, hit }) => hit.foods.length > 0 && words.join() !== names[0]![1].join()) : [];
  // "Fish, no seafood": what they asked for is one kind of what they don't want.
  const within = parts.filter(({ words, hit }) => (words.join() === "fish" && names[0]![1].join() === "seafood") || (no === "out" && !hit.foods.some((food) => foods.includes(food)) && hit.foods.every((food) => isRuled(food, names[0]![1]))));
  if (within.length === 1 && partsOf(rest).filter(isOne).length === 1 && !byName) return { ...base, kind: "need", no: "unsure", foods: [], bothWays: [upper(within[0]!.name), names[0]![0].toLowerCase()] };
  others.push(...within.map(({ name }) => name).filter((name) => !others.includes(name)));
  // Not "left out beef" over the ground beef they asked for.
  if (spared.some((food) => foods.includes(food)) && ruled.every((words) => spared.some((food) => isRuled(food, words) || (!offOrder && isInside(food, words)) || (food.id === "ham" && words.join(" ") === "pork"))) && !byName) {
    // "Eggs (skip), liquid eggs": nobody's told we've left out eggs, over eggs, and it isn't lost either.
    if (offOrder) others.push(...names.map(([name]) => name).filter((name) => !others.includes(name)));
    const bare = rest.replace(/\b(?:just|only|please)\b/gi, " ").replace(/\s+/g, " ").trim();
    const again = look(bare, bare);
    const exact = again.kind === "match" && again.foods.length === foods.length && foods.every((food) => again.foods.includes(food));
    return { ...base, spared, kind: exact ? "match" : "closest", whole: exact && brands.length === 0 && understood(bare, again), foods, many: severalIn(rest), others: others.length > 0 ? others : undefined, paper: found.paper, rest: looked };
  }
  // "No shellfish, just shrimp"
  const both = byName ? foods.flatMap((food) => names.filter(([, words]) => ENTRIES.find((entry) => entry.food === food)!.phrases.some((phrase, i) => i > 0 && phrase.join(" ") === words.join(" "))).map(([name]) => [food.name, name.toLowerCase()] as [string, string]))[0] : undefined;
  if (both) return { ...base, kind: "need", no: "unsure", foods: [], bothWays: both };
  if (byName && foods.length === 0) return { ...base, kind: "need", no: "ingredients", foods };
  const scratched = offOrder || /\b(?:cancel|scratch|remove|drop|delete|cross off|take off)\b/i.test(raw);
  // Every last thing they ruled out is named, or none is.
  const gone = [...new Set(names.flatMap(([name, words]) => (isFoodName(words) ? [OWN_AND.find((one) => one.replace(/ and /g, " ") === name.toLowerCase()) ?? name] : found.foods.filter((food) => isRuled(food, words)).map((food) => said(food.name)))))];
  // "Eggs, no eggs", "pineapple, nothing canned": nobody's told we've left out what they also asked for.
  if (no === "out" && foods.length === 0 && !scratched && partsOf(rest).some((part) => things(part).some(({ words, hit }) => hit.foods.length > 0 && gone.some((name) => words.every((word) => tokensOf(name).includes(word)) || tokensOf(name).every((word) => words.includes(word)))))) return { ...base, kind: "need", no: "unsure", foods };
  const all = no === "out" && ruled.every((words) => out.some((one) => one.join(" ") === words.join(" "))) && names.length === out.filter((words) => !words.every((word) => ASIDE.has(word))).length && names.every(([, words]) => isFoodName(words) || found.foods.some((food) => isRuled(food, words))) && gone.length > 0 && gone.length < 4;
  return { ...base, ...(spared.length > 0 ? { spared } : {}), kind: foods.length > 0 ? "closest" : "need", no, foods, many: severalIn(rest), others: others.length > 0 ? others : undefined, paper: found.paper, rest: looked, unsaid: found.unsaid ?? (/\bbutterfl/i.test(ruled.flat().join(" ")) ? /\bbutterfl\w*/i.exec(raw)?.[0].toLowerCase() : undefined), ...(all ? { out: gone } : {}), ...(byName ? { byName } : {}) };
}

const CROSS = "❌✖✕✗✘🚫⛔👎🙅";
const MARK = new RegExp(`((?:[${CROSS}✅✔✓☑👍](?:\\ufe0f|\\u200d|♂|♀|\\p{Emoji_Modifier})*\\s*)+)`, "u");
/**
 * "Shrimp ❌ cod ✅": a cross is a "no" and a tick a "yes" for the food it sits beside, and the first one says which side that is.
 * Nothing comes back when a mark could belong to either of two foods.
 */
function unmarked(text: string): string | undefined {
  const isNo = (mark: string) => [...mark].some((one) => CROSS.includes(one));
  const isYes = (mark: string) => /[✅✔✓☑👍]/u.test(mark);
  if (!isNo(text)) return text.replace(new RegExp(MARK, "gu"), " ");
  const lines: string[] = [];
  for (const line of text.split("\n")) {
    if (!isNo(line)) {
      lines.push(line.replace(new RegExp(MARK, "gu"), " "));
      continue;
    }
    // Words and marks, turn about.
    const bits = line.split(MARK);
    if (!/[\p{L}\d]/u.test(bits[0]!)) bits.shift();
    if (!/[\p{L}\d]/u.test(bits.at(-1)!)) bits.pop();
    const isMark = (bit: string) => MARK.test(bit) && !/[\p{L}\d]/u.test(bit);
    const marks = bits.filter(isMark);
    if (marks.length === 0 || marks.length === bits.length || marks.some((mark) => isNo(mark) && isYes(mark))) return undefined;
    const [first, last] = [isMark(bits[0]!), isMark(bits.at(-1)!)];
    if (first && last) return undefined;
    const ends = (bit = "") => /[,;.]\s*$/.test(bit);
    const starts = (bit = "") => /^\s*[,;.]/.test(bit);
    const at = bits.flatMap((bit, i) => (isMark(bit) ? [i] : []));
    const follows = at.every((i) => !ends(bits[i - 1]) && (last || starts(bits[i + 1])));
    const leads = at.every((i) => !starts(bits[i + 1]) && (first || ends(bits[i - 1])));
    if (follows === leads) return undefined;
    const said: string[] = [];
    const crossed: string[] = [];
    for (const [i, bit] of bits.entries()) {
      if (isMark(bit)) continue;
      const words = bit.replace(/^[\s,;.]+|[\s,;.]+$/g, "");
      const mark = bits[follows ? i + 1 : i - 1];
      if (!mark || !isNo(mark)) {
        // "No shrimp ✅" could be either.
        if (mark && saysNo(words, NAMES)) return undefined;
        said.push(words);
        continue;
      }
      if (saysNo(words, NAMES)) {
        said.push(words);
        continue;
      }
      // After "rice, eggs, shrimp" a cross is beside the shrimp. Before them, it's a "no" to the lot.
      const cut = follows ? Math.max(...[",", ";", "."].map((one) => words.lastIndexOf(one))) + 1 : 0;
      const [others, one] = [words.slice(0, cut).replace(/[\s,;.]+$/, ""), words.slice(cut).trim()];
      const parts = follows ? [one] : one.split(/[,;]/);
      if (parts.some((part) => things(part).length > 1 || partsOf(part).length > 1 || (!isOne(part) && count(part) > 3))) return undefined;
      if (others) said.push(others);
      crossed.push(...parts);
    }
    // "Head on shrimp ❌ peeled shrimp ✅": it isn't shrimp they've turned down.
    const wanted = tokensOf(said.join(" "));
    if (crossed.some((part) => tokensOf(part).every((word) => ASIDE.has(word) || wanted.includes(word)))) return undefined;
    said.push(...crossed.map((part) => `no the ${part.trim()}`));
    lines.push(said.filter(Boolean).join("; "));
  }
  return lines.join("\n");
}

const WHEN = "(?:this week|next week|today|now|right now|currently|tomorrow|lately|at the moment)";
const WHATS_IN = new RegExp(
  `^((?:(?:hi|hey|hello|hafa adai|good (?:morning|afternoon|evening)|so|ok)[\\s,!.]*)*)wh?at(?:['’]?s| is| are)? (?:(?:coming |fresh |new |all )?in (?:stock )?(?:${WHEN} (?:for|in|on|by way of)|for)|(?:available|new|fresh|good|coming in) ${WHEN} (?:for|in|on)|(?:do |did )?(?:you|u|yall)(?: guys| all)? (?:have|got|carry|sell)(?: in stock| in)?(?: ${WHEN})? (?:for|in the way of|in)) (?:the |your |any )?(.+?)(?: ${WHEN})?[?.!\\s]*$`,
  "i",
);
/** "What's in this week for beef?" is "do you have beef this week?" */
const WHICH_IS_IN = new RegExp(`^wh?at (?:kinds? of |types? of |sort of )?(.+?) (?:is|are|do you have|you got|have you got|did you get) (?:in|available|in stock)(?: ${WHEN})?[?.!\\s]*$`, "i");
const weekly = (text: string): string => text.replace(WHICH_IS_IN, (say, foods: string) => (partsOf(foods).every(isOne) ? `do you have ${foods} this week?` : say)).replace(WHATS_IN, (say, hello: string, foods: string) => (partsOf(foods).every(isOne) ? `${hello}do you have ${foods} this week?` : say));

/** "All your beef", "every seafood you have": the word asks for the lot, and the list already is. */
const everyOne = (text: string): string => {
  const all = text.replace(/\b(?:all|every|each|everything)(?: single)?(?: (?:kinds?|types?|sorts?))?(?: of)?(?: (?:the|your|ur|our))?(?: (?:kinds?|types?|sorts?) of)?\s+(?=([a-z]+))/gi, (say, next: string) => {
    const word = single(next.toLowerCase());
    return FOOD_WORDS.has(word) || ASIDE.has(word) || GUIDE.some((one) => one.words[0] === word) ? "" : say;
  });
  return all === text ? text : all.replace(/(?:,? (?:that )?(?:you|u|yall)(?: guys| all)?(?: still| currently)? (?:have|got|carry|sell|stock))\s*(?=[?.!]*$)/i, "");
};

/** "We have enough rice, need flour": they've told us what they don't need. Only when it's a food they have. */
const stockedUp = (text: string): string =>
  text
    // "Omit butter, milk and eggs" is all three.
    .replace(/\b((?:omit|exclude|remove|avoid|leave out|(?:don['’]?t|do not) (?:send|want|need|add|include)(?: us| me)?) )([^.;:!?\d]*,[^.;:!?\d]*?),? and (?=([^,.;:!?\d]+?)(?: please| thanks| thank you)?\s*(?:$|[.;!?]))/gi, (say, no: string, list: string, last: string) => ([...list.split(","), last].every((one) => isKnown(ruledWords(one.trim().replace(/^(?:the|any) /i, "")))) ? `${no}${list} or ` : say))
    // "Manok lang" is just chicken.
    .replace(/(^|[,.;:!?])\s*(?:(?:and|but|at|pero)\s+)?([^,.;:!?]+?),?\s+(?:na ?)?(?:lang|lamang)(?: (?:po|muna|please|pls|sir|maam|boss|kuya|ate|salamat))*\s*(?=$|[,.;:!?])/gi, (_, start: string, foods: string) => `${start && start !== "," ? start : start ? ";" : ""} just ${foods.replace(/ at /gi, " and ")}`)
    // "Hold bacon, need eggs". To hold two cases of it, or until Friday, is to put it by.
    .replace(/(^(?:please |pls )?|[,.;!?]\s*)hold ([a-z][a-z' -]*?)(?:\s*[,.;]\s*|\s+(?:and|but) (?=need|want|send|get|give|just|only)|\s*$)(?!\s*(?:we |i )?(?:need|want) (?:it|them|that|those)\b)/gi, (say, start: string, food: string) =>
      isKnown(ruledWords(food.replace(/^(?:the|any|all|my|our) /i, ""))) && (start.trim() !== "" || say.length < text.length) ? `${start}no the ${food}; ` : say,
    )
    .replace(/\b(?:we|i)(?:['’]?(?:re|m)| are| am) off (?:the )?([a-z]+(?: [a-z]+)?)/gi, (say, food: string) => (isOne(food) ? `no ${food}` : say))
    .replace(
      /(^|[,.;!?]\s*|\b(?:so|and|but|since|because)\s+)(?:(?:we|i)(?:['’]?ve)?\s+)?((?:(?:already|still|have|got|enough|plenty(?: of)?|lots of|tons of|a lot of)\s+)+)(?:the |our )?([^,.;!?]+?)(?: already| left| on hand| in stock| for now| this week)*(?:\s*[,.;]\s*|\s+)(?:(?:and|so|but|just|only|now|we|i|please|pls)\s+)*(?=((?:(?:need|want|get|send|give|add|(?:could|can) use)\b|(?<=\b(?:just|only)\s+)\S)[^.;!?]*))/gi,
      (say, start: string, _has: string, foods: string, next: string) => (isOne(next) && foods.split(/\s(?:and|or|&)\s/i).every((one) => isKnown(ruledWords(one))) ? `${start}no the ${foods}; ` : say),
    );

/** Stands in for a brand while the rest is read, so its own words are never taken for a food. */
const A_BRAND = "qdbrand";
const loose = (names: string) => names.replace(/s(?=\b)/g, "['’]?s").replace(/ \?/g, "[ '’-]*").replace(/ (?!'’)/g, "[ -]+");
const WITH_FOODS_IN = new RegExp(`\\b(?:${loose(BRANDS)})\\b(?:['’]s\\b)?`, "gi");
const SHELVED = new RegExp(`(?<![a-z])(?:${loose(HINT_BRANDS)})(?![a-z])`, "gi");
const HINTED = HINT_BRANDS.replace(/\(\?=.*?\)| ?\?|\?/g, (one) => (one.startsWith(" ") ? " " : "")).split("|").map(tokensOf);
/** A name the kit knows as a brand. It says nothing about which words those are, but it only takes them beside an item. */
function isBrand(word: string): boolean {
  const low = word.toLowerCase().replace(/['’]/g, "");
  if (low.length < 3 || KITCHEN.has(low) || VARIETIES.has(low) || NOT_ALWAYS_BRANDS.has(low) || WORDS.has(low) || WORDS.has(single(low)) || EVERYDAY.has(low)) return false;
  const before = MAKERS.get(low);
  if (before !== undefined) return before;
  if (MAKERS.size > 2000) MAKERS.clear();
  const is = unsureWords(`${low} item`, () => false).includes(low) && unsureWords(`${low} item`, (one) => one === "item").length === 0;
  MAKERS.set(low, is);
  return is;
}
const MAKERS = new Map<string, boolean>();
/** The brands in it, and the same words with each one marked. Those with shelves of their own stay, since "Coke" does find soda. */
function branded(text: string): { marked: string; brands: string[] } {
  const at: [number, string][] = [];
  const note = (name: string, where: number) => {
    at.push([where, name]);
    return name;
  };
  // Same length as what it stands for, so the places still line up.
  const hide = (name: string) => A_BRAND.padEnd(name.length, "\u200b");
  const named = text.replace(WITH_FOODS_IN, (name, ...args) => hide(note(name, args.at(-2) as number)));
  named.replace(SHELVED, (name, ...args) => note(name, args.at(-2) as number));
  // "Minute Maid orange juice", "2 cs Krusteaz waffles": capitals in front of a food we know are somebody's name.
  const proper = named.replace(/(?<=^|[\s,;(])[A-Z][a-z]+(?:['’]s)?(?: [A-Z][a-z]+(?:['’]s)?)*(?= ([a-z]+))/g, (run, food: string, from: number) => {
    const first = from === 0 || /[.!?:;\n]\s*$/.test(named.slice(0, from));
    const words = run.split(" ");
    let where = from;
    // A sentence starts with a capital too: "Need Krusteaz waffles", "Skip Krusteaz waffles".
    while (words.length > 0 && (SAYS_NOTHING.has(words[0]!.toLowerCase()) || saysNo(`${words[0]} shrimp`) || LEAVE_OUT.some(([say]) => `${words[0]} shrimp`.search(say) >= 0))) where += words.shift()!.length + 1;
    const unknown = words.some((word) => !VARIETIES.has(word.toLowerCase()) && !EVERYDAY.has(word.toLowerCase()) && !WORDS.has(single(fold(word))) && !OURS.has(word.toLowerCase()));
    const greeted = /\b(?:hi|hello|hey|dear|thanks|sir|maam|chef|its|it['’]s|i['’]?m|this is)\s*$/i.test(named.slice(0, where));
    if (!unknown || greeted || !(FOOD_WORDS.has(single(food)) || GUIDE.some((one) => one.words[0] === single(food))) || (first && where === from && words.length < 2)) return run;
    const name = words.join(" ");
    return run.slice(0, where - from) + hide(note(name, where));
  });
  const marked = proper.replace(/[a-z][a-z'’]+(?: [a-z][a-z'’]+)*/gi, (run, from: number) => {
    let where = from;
    let last: [number, string] | undefined;
    return run
      .split(" ")
      .map((word, i, words) => {
        const start = where;
        where += word.length + 1;
        const next = single((words[i + 1] ?? "").toLowerCase());
        // Cavendish is a banana, and somebody's fries.
        if (word.startsWith(A_BRAND) || !isBrand(word) || (/^cavendish$/i.test(word) && next === "banana") || (BEFORE_A_FOOD.has(word.toLowerCase()) && !FOOD_WORDS.has(next) && !ASIDE.has(next))) {
          last = undefined;
          return word;
        }
        // "Huy Fong" is one name.
        if (last) last[1] += ` ${word}`;
        else at.push((last = [start, word]));
        return A_BRAND;
      })
      .join(" ");
  });
  const brands = at.sort((a, b) => a[0] - b[0]).map(([, name]) => name.replace(/(^|[\s-])(?!(?:of|the|and)\b)([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase()));
  return { marked: marked.replace(/\u200b/g, ""), brands: [...new Set(brands)] };
}
/** "Wings from Tyson or Perdue" is wings. */
const unbranded = (text: string) => text.replace(new RegExp(`(?:\\b(?:by|from|any|brand) )?\\b${A_BRAND}(?:['’]?s)?\\b(?:\\s*(?:,|/|&|or|and)?\\s*${A_BRAND}\\b)*(?: brand\\b)?`, "gi"), " ").replace(/\(\s*\)/g, " ").replace(/\s+/g, " ").replace(/\s+(?=[,.;!?])/g, "").replace(/^[\s,.;:!?-]+|[\s,;:-]+$/g, "");

/** Asked for without breading, what the orders print as breaded goes. When that's all there is, the page says so. */
function asOrdered(first: Found, text: string, typed: string): Found {
  if (!tidy(text).split(" ").includes("unbreaded")) return first;
  // "Unbreaded fish" is every fish that isn't breaded, not only the first few.
  const bare = text.replace(/\b(?:un|non)[ -]?breaded\b/gi, " ").replace(/\s+/g, " ").replace(/^[\s,]+|(?:[\s,]|\b(?:but|and|only|just)\b)+$/gi, "");
  const found = /[a-z]{3}/i.test(bare) ? look(typed, bare) : first;
  const foods = found.foods.filter((food) => {
    const lines = ENTRIES.find((entry) => entry.food === food)?.lines ?? [];
    return !lines.some((line) => line.has("breaded")) && !/^breaded/i.test(food.name) || lines.some((line) => line.has("unbreaded"));
  });
  if (foods.length === 0 && found.foods.length === 0) return found;
  if (foods.length === found.foods.length && foods.every((food) => ENTRIES.some((entry) => entry.food === food && entry.lines.some((line) => line.has("unbreaded"))))) return found;
  if (foods.length > 0) return { ...found, kind: found.kind === "question" ? "question" : "closest", foods };
  const names = found.foods.map((food) => said(food.name).replace(/^breaded /, ""));
  return { ...found, kind: "need", no: "unsure", foods, hold: undefined, ...(names.length < 4 ? { listedAs: `${listOf(names)} as breaded` } : {}) };
}
const listOf = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** Is it one they named themselves? "Shellfish" names no one of them. */
const isNamed = (food: Food, kept: string[]) => ENTRIES.find((entry) => entry.food === food)?.phrases.some((phrase) => !GENERAL.has(phrase.join(" ")) && phrase.every((word) => kept.includes(word))) ?? false;
/** "Chicken" is eight foods, so it's no name for the nuggets. */
const isItself = (food: Food, kept: string[]) => ENTRIES.find((entry) => entry.food === food)?.phrases.some((phrase) => phrase.every((word) => kept.includes(word)) && named(phrase).length < 2) ?? false;
const isBroad = (words: string[]) => words.length === 1 && (GENERAL.has(words[0]!) || words[0] === "chicken" || words[0] === "turkey");
const GENERAL = new Set([...Object.values(KINDS).flat(), "shellfish", "dairy", "snack", "drink", "beverage", "fish"]);

/** Every single thing it names, longest name first, wherever it stands: "burger patties buns fries and foil" is four. */
function things(text: string): { words: string[]; hit: Answer }[] {
  return partsOf(text).flatMap((part) => {
    const { asked } = coreOf(fold(part).replace(PACK, "").replace(AMOUNT, " ").trim());
    const all: { words: string[]; hit: Answer }[] = [];
    for (let i = 0, after = false; i < asked.length; ) {
      const size = [4, 3, 2, 1].find((count) => {
        const words = asked.slice(i, i + count);
        // "Eggs for our bakery" is only eggs.
        if (count === 1 && (words[0] === "bakery" || words[0] === "snack")) return false;
        if (words.length < count || (count === 1 && ((after && CUTS.has(words[0]!) && !PIECES.has(words[0]!)) || (VAGUE.has(words[0]!) && asked.some((word) => word !== words[0] && !SAYS_NOTHING.has(word)))))) return false;
        return isName(words) || GUIDE.some(({ hint, text: name }) => (!hint.flavor || count > 1) && !hint.dish && name === words.join(" ") && !(hint.supplies && count === 1 && EVERYDAY.has(name)));
      });
      after = size !== undefined;
      // Fake crab isn't crab.
      if (size && (!NOT_THE_SAME.has(asked[i - 1] ?? "") || asked.slice(i, i + size).some((word) => NOT_THE_SAME.has(word)))) all.push({ words: asked.slice(i, i + size), hit: lookUp(asked.slice(i, i + size), true)! });
      i += size ?? 1;
    }
    return all;
  });
}
/** With a whole order in one breath, whatever the first look passed over goes in beside the rest. */
function complete(text: string, found: Found, ruled: string[][] = []): Found {
  if (found.foods.length === 0 || !["match", "near", "closest", "question"].includes(found.kind)) return found;
  const all = things(text).filter(({ words }) => !ruled.some((no) => no.join(" ") === words.join(" ")));
  if (all.length < 2 || (all.length === 2 && partsOf(text).length < 2)) return found;
  const paper = found.paper || all.some(({ hit }) => hit.kind === "paper") || undefined;
  const missed = all.flatMap(({ hit }) => (hit.foods.length > 0 && !hit.foods.some((food) => found.foods.includes(food)) ? few(hit.foods) : []));
  return missed.length > 0 || paper !== found.paper ? { ...found, kind: found.kind === "question" ? "question" : "closest", foods: [...new Set([...found.foods, ...missed])], paper } : found;
}

/** Asked whether a food contains another, the food they ask about is shown and the other never is. */
function askedAbout(text: string, { foods }: DietRequest): Food[] {
  const banned = foods.map(single);
  const asked = coreOf(text).asked.filter((word) => !banned.includes(word));
  return mentioned(asked, true).filter((food) => !tokensOf(food.name).some((word) => banned.includes(word)));
}

/** Is this one they've ruled out, or offered in its place when it shouldn't be? */
function isLeftOut(food: Food, ruled: string[][], rest: string, diet: DietRequest | null): boolean {
  if (ruled.some((words) => isRuled(food, words))) return true;
  if (!isItself(food, tokensOf(rest)) && ruled.some((words) => isInside(food, words))) return true;
  // The tile stands for a mix of things, and what they don't want can be one of them: "canned goods, no beans".
  if (A_MIX.has(food.id) && ruled.some((words) => GUIDE.some(({ hint, words: name }) => hint.foods?.split(" ").includes(food.id) && words.every((word) => name.includes(word))))) return true;
  const named = isNamed(food, tokensOf(rest));
  // "No noodles" is no pasta, though "rice, no brown rice" is still rice.
  if (!named && ruled.some((words) => guided(words, true)?.foods === food.id)) return true;
  if (!diet) return false;
  return food.id === "ham" && ruled.some((words) => words.includes("pork"));
}

/** "Shrimp" and "thighs" are what we'd call them. "Ground", said of beef, isn't, so the food it stands for is named instead. */
const isFoodName = (words: string[]) => isCut(words) || isName(words) || GUIDE.some(({ hint, text }) => !hint.flavor && text === words.join(" "));
const A_MIX = new Set(["canned", "produce", "pastries", "candy"]);

/** "2 cases shrimp, 1 case tofu": what an order names that found nothing is said, so nothing goes missing quietly. */
function unplaced(text: string, { kind, foods }: Found, ruled: string[][] = []): string[] | undefined {
  const parts = foods.length > 0 && kind !== "question" ? partsOf(text) : [];
  const all = things(text);
  if (parts.length < 2 && all.length < 3) return undefined;
  const lost = parts.flatMap((part) => {
    const { asked } = coreOf(fold(part).replace(PACK, "").replace(AMOUNT, " ").trim());
    const hit = asked.length > 0 ? (lookUp(asked) ?? respelled(asked)) : undefined;
    const fake = asked.some((word) => /^(?:impossible|beyond|fake|imitation|mock)$/.test(word)) && (asked.length === 2 || mentioned(asked, true).length > 0);
    if (asked.length === 0 || (hit && (hit.foods.length > 0 || hit.kind === "paper")) || (!hit?.unlisted && !fake && mentioned(asked, true).length > 0)) return [];
    const counted = AMOUNT_AT_START.test(part);
    // "We just opened a boba shop" only names boba.
    const joined = asked.filter((one) => ONE_NAME.has(one)).join(" ");
    const words = part
      .replace(/[?!.]+$/, "")
      .replace(/(?<=\S)\s(?:for|by|before|this|next|on)\s.*$/i, "")
      .split(/\s+/)
      .filter((word) => (joined && joined.includes(single(fold(word)))) || tokensOf(word).some((one) => asked.includes(one) && !SAYS_NOTHING.has(one) && (counted || WORDS.has(one) || !isReal(one))));
    const known = fake || hit?.unlisted || hit?.kind === "supplies" || (counted && words.every((word) => !EVERYDAY.has(fold(word))));
    return known && words.length > 0 && words.length < 5 ? [words.join(" ")] : [];
  });
  // "Fries and foil", and "buns foil fries" with nothing between them.
  const typed = text.split(/[\s,;/&+]+/).map((word) => word.replace(/[?!.:()]+/g, ""));
  for (const { words, hit } of all) {
    if (hit.foods.length > 0 || hit.kind === "paper" || ruled.some((no) => no.join(" ") === words.join(" "))) continue;
    // "Oyster sauce" was read as one word, and it's said back as they wrote it.
    const [name = words.join(" ")] = [0, 1, 2, 3].flatMap((more) => typed.flatMap((_, i) => (tokensOf(typed.slice(i, i + words.length + more).join(" ")).join(" ") === words.join(" ") ? [typed.slice(i, i + words.length + more).join(" ")] : [])));
    if (name && !lost.some((one) => one.toLowerCase().includes(name.toLowerCase()))) lost.push(name);
  }
  // A brand has a line of its own.
  const left = [...new Set(lost)].filter((one) => !new RegExp(`^(?:${loose(HINT_BRANDS)})$`, "i").test(one));
  return left.length > 0 ? left : undefined;
}
const AMOUNT_AT_START = /^\s*(?:\d|an? |one |two |three |four |five |six |ten )/i;

/** Every word is in the foods' names or order lines, is how many cases, or says nothing. */
function understood(typed: string, { kind, foods }: Found): boolean {
  if (kind !== "match" && kind !== "start") return false;
  const known = ENTRIES.filter(({ food }) => foods.includes(food));
  const words = new Set(known.flatMap(({ phrases, lines }) => [...phrases.flat(), ...lines.flatMap((line) => [...line])]));
  const asked = tidy(everyOne(typed)).replace(AMOUNT, " ").split(" ").filter((word) => word && !SAYS_NOTHING.has(word)).map(single);
  if (known.some(({ phrases }) => phrases.some((phrase) => phrase.join("") === asked.join("")))) return true;
  return asked.every((word, i) => words.has(word) || spelled(word).some((one) => words.has(one)) || (kind === "start" && i === asked.length - 1 && [...words].some((one) => one.startsWith(word))));
}

/** What to look for, without what it's for or packed in: "12/31 party: lobster" is lobster, and "tuna in water" is tuna. */
function aimed(typed: string): string {
  const names = (text: string) => [mentioned(coreOf(text).asked), guided(coreOf(text).asked, true)].flat().some(Boolean);
  return typed
    .replace(BONELESS, "boneless")
    .replace(/^[^:]{1,60}:\s+/, (before) => (names(before) ? before : ""))
    .split(/((?:,(?!\d)|;|\s(?:and|or|but|not|no|without)(?=\s)))/i)
    .map((part) => part.replace(/^(.*\S)\s+in\s+(?!stock|th|now|yet|bulk).+$/i, (whole, before: string) => (names(before) ? before : whole)))
    .join("");
}

/** "Breast meat" is breast. */
const cutOf = (words: string[]) => (words.length > 1 && words.at(-1) === "meat" && words.slice(0, -1).join(" ") in INSIDE ? words.slice(0, -1) : words);
/** Other words for the very same thing. */
const ONE_THING = ["shrimp, prawn, uhang, hipon, sugpo, camaron, camarones, ebi", "egg, fresh egg, shell egg, chada, chada fresko, itlog, tamago, huevo", "butter, mantekiya, mantikilya, mantequilla", "cheese, kesu, keso, queso", "milk, leche, gatas", "rice, pugas, bigas, kanin, arroz", "chicken, mannok, manok, pollo", "beef, guaka, katnen guaka, baka, karne baka", "pork, babui, baboy, puerco", "fish, guihan, isda, pescado", "flour, harina, arina", "sugar, asukat, asukal, azucar", "coffee, kafe, kape, cafe", "lobster, mahongang", "crab, panglao, crab leg", "water, spring water, hanom, tubig", "potato, batatas, patatas", "candy, kande, sweets", "peanut butter, mantekiyan kakaguates", "turkey, pabu", "ground beef, minced beef, beef mince, hamburger meat", "soda, soft drink, soda pop, carbonated drink, carbonated beverage", "ketchup, catsup, ketsup", "french fry, fry", "orange juice, oj", "dry milk, dried milk, powdered milk, milk powder", "candy, sweet", "yogurt, yoghurt"].map((one) => one.split(", ").map((name) => tokensOf(name).join(" ")));
/** "Shrimp" and "prawns", "eggs" and "chada", "striploin" and "New York strip". "Beef" and "ground beef" aren't. */
function sameThing(no: string[], wanted: string[]): boolean {
  const [one, two] = [no.join(" "), wanted.join(" ")];
  if (!one || !two || one === two || no.every((word) => wanted.includes(word))) return false;
  if (ONE_THING.some((names) => names.includes(one) && names.includes(two))) return true;
  const [a, b] = [named(no), named(wanted)];
  return a.length > 0 && a.length === b.length && a.every((food) => b.includes(food));
}
/** A bone is in these by what they are. */
const NO_BONES = /\b(?:no|not|without|non|w\/o) (?:any |the )?bones?\b(?! broth)(?:[- ]?in\b)?/i;
const WITH_BONES = new Set(["t-bone-steaks", "beef-short-ribs", "pork-spareribs"]);
/** Is what they've ruled out a part of this one? A drumstick comes inside the eight-cut. */
function isInside(food: Food, words: string[]): boolean {
  if (/^(?:red meat)$/.test(words.join(" "))) return food.group === "Beef" || food.group === "Pork" || food.id === "ham" || MIGHT_HAVE_MEAT.test(food.name);
  const bird = words.find((word) => word === "chicken" || word === "turkey");
  const cut = cutOf(words.length > 1 && (bird || words[0] === "beef" || words[0] === "pork") ? words.filter((word) => word !== bird && word !== "beef" && word !== "pork") : words);
  const holds = (INSIDE[cut.join(" ")] ?? "").split(" ").includes(food.id);
  // "No turkey breast" says nothing about chicken, and a chicken tenderloin isn't a loin of beef.
  return holds && (!bird || food.group !== "Chicken and turkey" || tokensOf(food.name).includes(bird) || (bird === "chicken" && !/turkey/i.test(food.name)));
}
const isCut = (words: string[]) => words.join(" ") === "red meat" || cutOf(words).join(" ") in INSIDE;

/** Any of its names has all these words. How it's cut or kept counts in its own name and any order line of it: nuggets came breaded, so they aren't "not breaded". */
function isRuled(food: Food, said: string[]): boolean {
  const words = cutOf(said).map((word) => (word === "precooked" ? "cooked" : word));
  if (WITH_BONES.has(food.id) && words.length > 0 && words.every((word) => word === "bone" || word === "bonein")) return true;
  const { phrases, lines } = ENTRIES.find((entry) => entry.food === food) ?? { phrases: [], lines: [] };
  // Every order of tuna is seafood, though it isn't kept with the rest of it.
  if (food.id === "light-tuna" && words.join() === "seafood") return true;
  // Any chicken can be in cuts. This one is only ever asked for, or turned down, by its number.
  if (food.id === "eight-cut-chicken" && words.includes("cut") && !words.includes("eight") && !words.includes("up")) return false;
  if (words.every((word) => ASIDE.has(word))) return words.every((word) => phrases[0]!.includes(word)) || (lines.length > 0 && lines.every((line) => words.every((word) => line.has(word))));
  // "No skim milk": dry milk was only ever nonfat, and the milk came low fat too, so there's still that one.
  const one = words.map((word) => (word === "skim" ? "nonfat" : word));
  const kinds = one.filter((word) => !ASIDE.has(word) && !phrases[0]!.includes(word) && lines.some((line) => line.has(word)));
  if (kinds.length > 0) {
    const name = one.filter((word) => !kinds.includes(word));
    return lines.every((line) => kinds.every((word) => line.has(word))) && (name.length === 0 || phrases.some((phrase) => name.every((word) => phrase.includes(word))));
  }
  // A chop is cut from the loin, and "no pork loin" isn't about the chops.
  return phrases.some((phrase) => words.every((word) => phrase.includes(word)) && !(words.at(-1) === "loin" && phrase.at(-1) === "chop"));
}
/** The words of it, with a slip put right: "no rasins" is no raisins. */
const ruledWords = (text: string) => tokensOf(text).map((word) => (WORDS.has(word) || EVERYDAY.has(word) ? word : (spelled(word)[0] ?? word)));
/** Where what they've ruled out stops: "no bacon with the eggs", "instead of salmon can we get halibut". */
const ENDS_THERE = /^(?:with|in|on|for|from|to|at|by|into|inside|can|could|would|will|may|do|does|did|we|i|you|u|then|so|have|got|any)\b/i;
/** "No shrimp, cod?": the first is out and the second is a question. With more between them, nobody can say where the "no" ends. */
const listAsked = (after: string) => {
  const parts = /^\s*,([^;.!?\n]*)\?/.exec(after)?.[1]!.split(",").map((part) => part.trim()) ?? [];
  return parts.some((part) => ENDS_THERE.test(part) || /^(?:no|not|or|nor|need|want|please|pls|just|only|but|what|how|is|are)\b/i.test(part)) ? 0 : parts.length;
};
const asksNext = (after: string) => listAsked(after) === 1;
/** "No shrimp, bacon or fries", "no ham and eggs": what joins the next thing they've ruled out to the last. A new amount or "just" starts what they do want. */
function carriesOn(after: string, last: string[]): string | null {
  const or = /^\s*(?:[,;]\s*)?n?or\s+(?:any |the )?/i.exec(after)?.[0];
  if (or) return or;
  if (last.length === 0 || last.every((word) => ASIDE.has(word) || SIZES.has(word))) return null;
  const join = /^\s*(?:,\s*(?:and\s+|&\s*)?|and\s+|[&/+]\s*)?(?:any |the )?/i.exec(after)?.[0] ?? "";
  const part = /^[^,;.?!&/+\n]*/.exec(after.slice(join.length))?.[0].split(/\s(?:and|or|but|[-–—])\s/i)[0]?.trim() ?? "";
  if (ENDS_THERE.test(part) || ENDS_THERE.test(after.replace(/^\s*,?\s*(?:and\s+)?/i, "")) || asksNext(after)) return null;
  if (!part || /\d|\b(?:only|just|instead|yes|ok|okay|fine|please send|need|want|is|are)\b/i.test(part) || AMOUNT_AT_START.test(part)) return null;
  const words = ruledWords(part);
  // "No nonfat milk, milk please": it's the other milk they're after.
  const plain = words.filter((word) => !SAYS_NOTHING.has(word));
  if (plain.length > 0 && plain.length < last.length && plain.every((word) => last.includes(word))) return null;
  return [3, 2, 1].some((size) => words.length >= size && words.slice(0, size).some((word) => !ASIDE.has(word)) && isKnown(words.slice(0, size))) ? join : null;
}
/**
 * "No pork, chicken thighs, rice": is that three things they don't want, or two they do? Nobody can say.
 * An "or" at its end makes it all one "no", and so does asking for something once it's over.
 */
const allRefused = (after: string) => /^[^;.!?]*?,?\s(?:n?or|just|only|need|want|send|give|get|add|yes|instead)\b|^[^;.!?\d]*,[^;.!?,]*\d|^[^;.!?]*[;.!?\s]+(?:just|only|yes|(?:we |i )?(?:just |only )?(?:need|want)|(?:please |pls )?(?:send|give|get|add))\b/i.test(after);
/** "Shrimp is off the list. Lobster too" */
const TOO = /(\bno (?:the )?[^.;!?]+[.;!?]\s*)(?:and )?(?!.*\b(?:need|want|send|get|add|please|pls|yes)\b)([a-z][a-z' -]{2,40}?),? (?:too|as well|either)(?=\s*(?:$|[.;!?]))/i;
const ONLY_LIST = /^[\s,;.:–—-]*([^,;.!?:\d]+?)\s+only\b/i;
/** Part of the name of something we've heard of: "brown" rice. */
const inGuide = (words: string[]) => GUIDE.some((one) => words.every((word) => one.words.includes(word)));
/** One of our foods, or another we've heard of. */
const isKnown = (words: string[]) => isCut(words) || ENTRIES.some(({ food }) => isRuled(food, words)) || isName(words) || GUIDE.some(({ text }) => text === words.join(" "));
/** Takes out what they've ruled out, by its longest name: "beef, no ground beef for the 5th" is beef for the 5th. */
function without(text: string): { rest: string; out: string[][]; names: [string, string[]][]; freed: string[]; either: boolean; unclear: boolean } {
  const out: string[][] = [];
  /** What came right after, and isn't part of it. */
  const freed: string[] = [];
  let either = false;
  let unclear = false;
  const names: [string, string[]][] = [];
  let rest = text;
  for (let no = UNWANTED.exec(rest); no; no = UNWANTED.exec(rest)) {
    let after = rest.slice(no.index + no[0].length);
    for (let next: string | null | undefined; next !== null; next = carriesOn(after, out.at(-1) ?? [])) {
      if (next?.includes(",") && !/\bn?or\b/i.test(next) && !allRefused(after)) unclear = true;
      // "No pork - beef and chicken only" wants both of them.
      const only = next === undefined ? undefined : ONLY_LIST.exec(after)?.[1];
      if (next && only && partsOf(only).every(isOne)) {
        freed.push(only);
        break;
      }
      after = after.slice(next?.length ?? 0);
      if (next) after = after.replace(LOT_FIRST, "");
      let words = after.replace(/\s*([/&+])\s*/g, " $1 ").trim().split(" ");
      // "Skip the frozen cheese" is no cheese, though none was ordered frozen. "Not frozen cheese" does want cheese.
      const known = (from: number, size: number) => words.length >= from + size && !/[,;.?!]./.test(words.slice(from, from + size).join(" ")) && isKnown(ruledWords(words.slice(from, from + size).join(" ")));
      const cut = [1, 2].find((size) => words.slice(0, size).every((word) => !/\W$/.test(word) && ruledWords(word).every((one) => ASIDE.has(one))) && [3, 2, 1].some((more) => known(size, more) && ![3, 2, 1].some((all) => all >= more && known(0, size + all))));
      const how = cut && !/^\W*(?:but\s+)?not\b/i.test(no[0]) ? words.slice(0, cut) : [];
      words = words.slice(how.length);
      const named = (size: number) => {
        const part = ruledWords(words.slice(0, size).join(" "));
        return words.length >= size && !words.slice(0, size).some((word) => /^n?or$/i.test(word)) && !FILLER.has(words[size - 1]!.toLowerCase()) && !/[,;.?!]./.test(words.slice(0, size).join(" ")) && part.length > 0 && isKnown(part);
      };
      // A name we don't know could be two words long: "no Best Foods", "no Del Monte".
      const end = words.slice(0, 3).findIndex((word) => /[,;.?!]$/.test(word) || /^(?:and|or|but|just|only|need|[&/+])$/i.test(word));
      const size = [3, 2, 1].find(named) ?? (end < 0 ? Math.min(2, words.length) : Math.max(1, /[,;.?!]$/.test(words[end]!) ? end + 1 : end));
      const last = /[,;.?!]+$/.exec(words[size - 1] ?? "")?.[0] ?? "";
      const one = ruledWords(words.slice(0, size).join(" "));
      // "Chicken breast, no skin-on breast" is about the skin.
      const again = how.length > 0 && one.every((word) => tokensOf(rest.slice(0, no.index)).includes(word));
      out.push(again ? ruledWords(how.join(" ")) : one);
      const typed = words.slice(0, size).join(" ").replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, "").toLowerCase();
      // "Instead of beef pork chops": with nothing between them, nobody can say both are out.
      if (!again && isKnown(one) && next !== "" && !one.every((word) => ASIDE.has(word))) names.push([(how.length > 0 ? `${how.join(" ").toLowerCase()} ` : "") + (tokensOf(typed).join(" ") === one.join(" ") ? typed : said(ENTRIES.find(({ phrases }) => phrases[0]!.join(" ") === one.join(" "))?.food.name ?? one.join(" "))), one]);
      after = [last, ...words.slice(size)].join(" ");
      // "No shrimp:", then a list under it. It could all be out, or be what they do want.
      // "Chicken, no chicken wings, and rice": the "no" was about the chicken, and the rice is the next thing on the list.
      const also = /^\s*,\s*(?:and|plus|&)\s+(?!no\b|not\b)([^,.;:!?]+)/i.exec(after)?.[1];
      if (also && isOne(also)) {
        const before = allIn(rest.slice(0, no.index));
        const more = allIn(also);
        if (more.length > 0 && before.some((food) => isRuled(food, one)) && !more.some((food) => before.includes(food) || before.some(({ group }) => group && group === food.group))) {
          after = after.replace(/^\s*,\s*(?:and|plus|&)\s+/i, "; ");
          freed.push(also);
          break;
        }
      }
      const list = ONLY_LIST.exec(after)?.[1];
      if (list && partsOf(list).every(isOne)) {
        freed.push(list);
        break;
      }
      const under = /[:–—-]$/.test(words[size - 1] ?? "") ? after : /^\s*;?\s*[:–—-][;\s]*(.*)$/.exec(after)?.[1];
      if (under && carriesOn(`, ${under.replace(/^[;\s]+/, "")}`, one) !== null) [unclear, after] = [true, ""];
      if (listAsked(after) > 1) either = true;
    }
    if (ENDS_THERE.test(after.trim()) || asksNext(after)) freed.push(/^\s*,?[^,;.!?]*/.exec(after)![0]);
    rest = `${rest.slice(0, no.index)} ${after}`.replace(/\s+/g, " ").trim();
  }
  return { rest, out: out.filter((words) => words.length > 0), names, freed, either, unclear };
}

/**
 * They tapped a food and then wrote something else. Do their words turn that food down?
 * Then the page asks which they meant before it shows the message. "No heads", "no rush" and a question about it don't.
 */
export const isDropped = (food: Food, text: string): boolean => orNot(() => turnsDown(food, text) || rulesOut(food, text) || turnsAway(text, food.name)) || movesOn(food, text);
/** They tapped beef rib, and all they wrote about is eggs. "Cut into steaks", said of a beef loin, is still the loin. */
export const movesOn = (food: Food, text: string): boolean =>
  orNot(() => {
    const { kind, foods } = lookFor(text);
    if (!["match", "near", "closest"].includes(kind) || foods.includes(food) || mentioned(tokensOf(text), true).includes(food)) return false;
    const cut = (words: string[]) => words.every((word) => CUTS.has(word) || PIECES.has(word));
    return things(spelledOut(text)).some(({ words, hit }) => hit.foods.length > 0 && !(cut(words) && hit.foods.some((one) => one.group === food.group)));
  });
/** If their words can't be read at all, there's nothing to ask about, and the message goes as they wrote it. */
function orNot(ask: () => boolean): boolean {
  try {
    return ask();
  } catch {
    return false;
  }
}
export function turnsDown(food: Food, typed: string): boolean {
  const { ruled = [], foods, spared = [] } = reading(typed);
  const text = noAfter(runningOut(noThanks(spelledOut(typed))));
  if (spared.includes(food) || (text !== typed && foods.includes(food))) return false;
  const refused = [...ruled, ...without(text).out].filter((words) => words.length > 0 && !words.every((word) => ASIDE.has(word)));
  if (refused.some((words) => isRuled(food, words) || (isInside(food, words) && !isItself(food, tokensOf(text))) || words.every((word) => IT.has(word)))) return true;
  const phrases = ENTRIES.find((entry) => entry.food === food)?.phrases ?? [];
  const names = (part: string) => phrases.some((phrase) => phrase.every((word) => tokensOf(part).includes(word)));
  const parts = sentencesOf(splitOrder(text, { names: WITH_AND }));
  // "Shrimp can wait" isn't a "no" we can read, and it isn't a "yes" either.
  if (parts.some((part) => names(part) && (strange(part).length > 0 || TURNED.test(part)))) return true;
  if (/\b(?:never ?mind|nvm|changed (?:my|our) minds?)\b/i.test(text) && !names(text)) return true;
  // "Make that 2 cs liquid eggs only" isn't the eggs.
  const only = justThose(text).map((part) => lookUp(coreOf(fold(part).replace(/^(?:make|change|switch) (?:that|it|this)(?: to)? /, "").replace(AMOUNT, " ").trim()).asked, true)?.foods ?? []);
  if (only.length > 0 && only.every((ones) => ones.length > 0 && !ones.includes(food)) && !partsOf(text.replace(/\b(?:just|only)\s+[^,.;:!?]+|[^,.;:!?]+?\s+only\b/gi, " ")).some(names)) return true;
  // "Just eggs, please" is only the eggs.
  return !names(text) && foods.length > 0 && !foods.includes(food) && /\b(?:just|only|instead)\b/i.test(text);
}
/** The same last check for the page, where a mistake in here must never take the page down. */
export const isRuledOut = (food: Food, text: string): boolean => orNot(() => rulesOut(food, text));
/** Did the search they typed turn this one down? For the last look before their message is shown. */
export const isRefused = (food: Food, text: string): boolean => orNot(() => refuses(food, text) || rulesOut(food, text));
export function refuses(food: Food, text: string): boolean {
  const { ruled = [], rest = "", foods, spared = [] } = reading(text);
  if (spared.includes(food)) return false;
  const refused = ruled.length > 0 ? ruled : foods.includes(food) ? [] : without(noAfter(runningOut(noThanks(spelledOut(text))))).out;
  // "Wings, not breaded" is still wings.
  return isLeftOut(food, refused.filter((words) => words.length > 0 && !words.every((word) => ASIDE.has(word))), rest, null);
}
const IT = new Set(["it", "that", "them", "those", "this", "these"]);

/** A whole question or request, by how it starts or ends. */
function isSentence(typed: string): boolean {
  const plain = split(typed).keys.replace(/_/g, " ").replace(/\s+/g, " ").trim();
  return /[?]$/.test(typed) || (STARTS_LIKE_ONE.test(plain) && count(plain) > 1);
}

/** Every food a longer question names. */
function allIn(text: string): Food[] {
  const own = printed(tokensOf(text));
  if (own.length > 0 && !severalIn(text)) return own;
  const each = partsOf(text).flatMap((part) => {
    const asked = coreOf(part).asked.filter((word) => word !== "food");
    // Impossible beef isn't beef, and luncheon meat is none of the cuts "meat" would bring.
    if (asked.some((word) => NOT_THE_SAME.has(word))) return [];
    const meat = SOME_MEAT.exec(tidy(part))?.[0];
    return meat ? (lookUp(tokensOf(meat))?.foods ?? []) : mentioned(asked);
  });
  return [...new Set([...own, ...each])];
}
const SOME_MEAT = /\b(?:luncheon|lunch|deli|canned|crab) meat\b/;

/** So many cases of something is an order, whatever it starts with. "How many fit in 2 cases" asks. */
const HOW_MANY = /\b\d+ ?x ?\d+ ?(?:lbs?|#|oz|kg|ct)|\b(?:\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten) ?(?:x|cs|cases?|box(?:es)?|bags?|lbs?|dozen|sacks?|gal\w*)\b/i;
const ASKS_ABOUT = /\b(?:how|what|whats|is|are|does|did|why|when|which|if|who|than|beat|match)\b/;
/** `text` is what's left of it to look for. */
function look(typed: string, words: string): Found {
  const text = everyOne(words);
  const { keys } = split(typed);
  const flat = (one: string) => one.replace(/_/g, " ").replace(/\s+/g, " ").trim();
  const plain = flat(keys);
  const { thing, asking } = heard(text);
  const sentence = isSentence(typed) || (asking && thing !== text);
  const base: Found = { kind: "none", typed, sentence, foods: [] };
  const left = flat(split(text).keys);

  // "Dry goods" is a whole hold, not one shelf of it.
  const name = fold(thing);
  const shelf = name.replace(/ (?:foods?|goods|items?|products?|stuff)$/, "");
  const all = HOLDS.find((hold) => hold.name.toLowerCase() === shelf);
  if (all) return all.id === "paper" ? { ...base, kind: "paper", hold: all } : { ...base, kind: "match", foods: inHold(all.id), whole: true };

  if (BROWSING.test(plain)) return { ...base, kind: "question", answer: "list" };
  const topic = BUSINESS.find(({ about }) => about.test(plain));
  const lone = topic && !sentence ? search(thing) : undefined;
  // "2 cs beef, 1 cs cheese. Delivery to Tumon?" is an order first, and what they asked about it goes in the message.
  const amounts = partsOf(text).filter((part) => HOW_MANY.test(part) && isOne(part)).length;
  const needs = /[.?!;]\s+(?:(?:we|i|just|also|and|but) )*(?:need|want|looking for|send|order) ([^.?!;]+)/i.exec(typed)?.[1];
  const buying = (amounts > 0 && /\b(?:deliver\w*|pick ?up|picking up|drivers?|trucks?|parking|loading dock)\b/.test(plain)) || (needs !== undefined && partsOf(needs).some(isOne));
  if (topic && !topic.answer && buying && !/\b(?:cancel|change|track|return|refund|late with)/.test(plain)) {
    const named = allIn(text);
    const foods = named.length > 0 ? named : (search(needs ?? "")?.foods ?? []);
    if (foods.length > 0) return { ...base, kind: "closest", foods };
  }
  if (topic && !(lone && lone.kind === "match")) {
    return { ...base, kind: "question", foods: allIn(text), answer: topic.answer };
  }

  const need = NEEDS.exec(plain)?.[0];
  // "4 cs bacon, 2 cs unsalted butter": one word our orders never use doesn't turn the whole order away.
  if (need && !NOT_WITHOUT.test(plain)) {
    const bare = new RegExp(`\\b${need.replace(/ /g, "[ -]+")}\\b\\s*`, "gi");
    const without = words.replace(bare, "");
    // Each look is at less than the last, or it would never end.
    if (typed.replace(bare, "").length < typed.length && partsOf(without).filter(isOne).length > 1) {
      const found = look(typed.replace(bare, ""), without);
      if (found.foods.length > 0) return { ...found, typed, kind: found.kind === "question" ? "question" : "closest", whole: false, unsaid: need };
    }
  }
  if (need) return needed(base, plain, heard(typed).thing, need);
  if (ABOUT_OURS.test(plain) && !ENDS_ASKING.test(keys)) return { ...base, kind: "question", foods: mentioned(coreOf(left).asked) };

  const context = split(thing).keys.replace(CONTEXT, "");
  // "A menu for our tournament, thinking brisket": what comes after the comma isn't only what it's for.
  const after = split(thing).raw.slice(count(context)).join(" ").replace(/^[^,;.]*/, "");
  const core = context && count(context) < count(thing) && mentioned(coreOf(after).asked).length === 0 ? split(thing).raw.slice(0, count(context)).join(" ") : thing;
  const hit = (core === thing ? undefined : search(thing)?.kind === "match" ? search(thing) : undefined) ?? search(core);
  // "We're out of eggs, do you have any" names the food before it asks.
  const before = / (?:do you|you guys|you|got)(?: guys)?(?: have| got| carry| sell)? (?:any|some)$/.test(` ${plain}`) && hit?.kind !== "match" ? mentioned(coreOf(left).asked) : [];
  if (before.length > 0) return { ...base, kind: "match", foods: before, sentence: true };
  // Someone asking "do you take phone orders" isn't after a phone.
  const vague = sentence && !asking && !["match", "near", "start", "paper", "dish"].includes(hit?.kind ?? "none");
  const known = printed(tokensOf(left));
  const passed = hit?.kind !== "match" && known.some((food) => !hit?.foods.includes(food));
  if (hit && hit.kind !== "none" && !vague && !passed) return { ...base, ...hit };
  // Whatever else was said, a food they named is worth showing. It's only close, since the rest wasn't looked at.
  const nearby = allIn(text);
  if (nearby.length > 0 && (known.length > 0 || !coreOf(left).asked.some((word) => NOT_THE_SAME.has(word)))) return { ...base, kind: sentence && !asking && !(amounts > 1 && !ASKS_ABOUT.test(plain)) ? "question" : "closest", foods: nearby };
  // A whole question that names nothing we know of is a question, not an item.
  if (sentence && (!asking || count(thing) > 2 || coreOf(thing).asked.length === 0 || /^(?:that|this|it|them|those|these)$/i.test(thing))) return { ...base, kind: "question", foods: nearby };
  // Nor can a long line be the name of something.
  if (!sentence && count(thing) > 4 && !hit) return { ...base, kind: "question", sentence: true };
  return { ...base, ...hit };
}

/** Organic, low salt and the like. Our orders don't record these, and for a diet the ordinary food isn't offered at all. */
function needed(base: Found, plain: string, thing: string, need: string): Found {
  if (NOT_WITHOUT.test(plain)) return { ...base, kind: "need" };
  const left = fold(thing).replace(need, " ").trim().replace(CONTEXT, "").split(" ").filter((word) => word && !SAYS_NOTHING.has(word) && !NEED_NOISE.test(word));
  const found = left.length > 0 ? search(left.join(" ")) : undefined;
  return { ...base, kind: "need", foods: found && ["match", "near"].includes(found.kind) ? found.foods : [] };
}

const INGREDIENTS = "We can’t confirm ingredients or allergens here. Ask us.";
const NO_BRANDS = "Our past orders don’t list brands.";
const CLOSEST = "These come closest.";
const CANT_TELL = "We can’t tell from here. Ask us.";

/** Anything about whether a food comes cooked. */
const HOW_COOKED = /\b(?:un|pre|par|half)?cook(?:e?d|ing)\b|\braw\b|\bready[- ]to[- ](?:eat|cook|serve|heat)\b|\bheat (?:and|&|n) (?:serve|eat)\b|\bp\/c\b/i;
/**
 * The foods whose orders are marked P/C, when they've asked about cooking. The orders can't answer that, so the page says
 * what's printed and sends the question on. Wings came other ways too, so theirs only counts when nothing else fits.
 */
const markedPC = ({ kind, typed, foods }: Found): Food[] =>
  HOW_COOKED.test(typed) ? foods.filter((food) => food.id in MARKED_PC && (food.id !== "chicken-wings" || kind !== "match")) : [];
/** What the results say above the foods. It counts, and never says what we do or don't have now. */
export function sayFound(found: Found): { heading: string; line?: string; also?: string } {
  const marked = markedPC(found);
  const says = sayOf(found);
  if (marked.length === 0) return says;
  const names = marked.map((food) => MARKED_PC[food.id]!);
  const one = names.length === 1 && !many(names[0]!);
  const ask = `ask whether ${one ? "it’s" : "they’re"} cooked before you serve ${one ? "it" : "them"}.`;
  // With something else to answer too, that keeps the heading and this comes after it.
  const more = found.out || found.byName || found.answer || found.brands || found.swap || found.listedAs || found.kind === "need";
  if (found.foods.length === 1 && !more && marked[0]!.id !== "chicken-wings") return { heading: `Our orders list ${names[0]} as P/C.`, line: `So ${ask}`, also: says.also };
  return { ...says, also: [says.also, `Our orders list ${listOf(names)} as P/C, so ${ask}`].filter(Boolean).join(" ") };
}
function sayOf({ kind, typed, foods, whole, answer, paper, no, unlisted, others, listedAs, bothWays, closed, brands, pack, out, byName, unsure, unsaid, wanted, every, held, packs, swap }: Found): { heading: string; line?: string; also?: string } {
  const some = foods.length > 0;
  const inHold = held?.map(({ names, holds, every }) => `${every ? "All the" : "The"} ${listOf(names)} we list ${names.length > 1 || many(names[0]!) ? "are" : "is"} in our ${listOf(holds)} hold${holds.length > 1 ? "s" : ""}.`).join(" ");
  /** What else they typed, whatever the heading is about. With no food left, "paper" is still worth an answer. */
  const rest = [paper && kind !== "paper" && PAPER_LINE, some && others && `Also in your question: ${others.join(", ")}.`, some && unsure && `We weren’t sure about ${unsure.length < 4 ? listOf(unsure.map((one) => `“${one.replace(/^[\s.,;:!?]+/, "")}”`)) : "the rest"}.`, some && unsaid && `Our past orders don’t say “${unsaid}”.`].filter(Boolean).join(" ") || undefined;
  if (some && swap && out) return { ...sayOf({ kind, typed, sentence: false, foods, wanted, swap }), also: [`Left out: ${listOf(out)}.`, inHold, rest].filter(Boolean).join(" ") };
  const sizes = packs && `Ask us about ${listOf(packs)}.`;
  if (!some && sizes) return { heading: sizes, also: rest };
  if (sizes && every && wanted?.length === 1 && packs[0]!.endsWith(wanted[0]!.name)) return { heading: wanted[0]!.name.charAt(0).toUpperCase() + wanted[0]!.name.slice(1), line: sizes, also: rest };
  const also = [some && sizes, some && inHold, rest].filter(Boolean).join(" ") || undefined;
  if (!some && inHold) return { heading: inHold, also };
  if (!some && swap) return { heading: unlisted ? "That’s not listed in our past orders. Ask us." : CANT_TELL, line: swap, also };
  if (some && swap) return { heading: foods.length > 1 && wanted?.length === 1 ? wanted[0]!.name.charAt(0).toUpperCase() + wanted[0]!.name.slice(1) : listOf(foods.map((food, i) => (i > 0 ? said(food.name) : food.name))), line: swap, also };
  if (closed) return { heading: "We may have read that wrong, so we haven’t guessed.", also };
  if (answer === "list") return { heading: "Here’s our list from past orders.", line: "Ask what’s in this week.", also };
  if (answer === "place") return { heading: "Here’s where we are.", also };
  if (answer === "hours") return { heading: "Call us for our hours.", also };
  if (answer === "call") return { heading: "Call or email us.", also };
  if (kind === "question") return { heading: "That’s one for our sales team.", line: answer || !some ? undefined : `Is it about ${foods.length === 1 ? said(foods[0]!.name) : "one of these"}?`, also };
  if (kind === "paper") return { heading: PAPER_LINE };
  if (bothWays) return { heading: `${bothWays[0]} ${many(bothWays[0]) ? "are" : "is"} ${bothWays[1]}. Ask us, and say which you mean.`, also };
  // Only some of the shrimp, fish and chicken came breaded.
  const both = listedAs?.endsWith(" as breaded") && !/\bnuggets?\b|\btenders?\b|\btenderloins?\b/i.test(typed) ? /\b(?:shrimps?|prawns?)\b/i.test(typed) ? "shrimp" : /\bfish\b/i.test(typed) ? "fish" : /\bchicken\b/i.test(typed) ? "chicken" : undefined : undefined;
  if (both) return { heading: `Past orders include raw and breaded ${both}. Ask which is available.`, also };
  if (listedAs) return { heading: `Past orders list ${listedAs}. Ask us.`, also };
  if (no === "ingredients") return { heading: INGREDIENTS, also };
  const goes = brands ? `${NO_BRANDS} Ask us about ${listOf([...brands, ...(pack ? [`the ${pack} pack`] : [])])}.` : "Your question goes as you typed it.";
  // Every food they asked for was found, so they're simply named. Six is as many as a heading holds.
  const theirs = every ? wanted!.filter((one) => one.foods.some((food) => foods.includes(food))).map(({ name }) => name) : [];
  const upper = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);
  const named = theirs.length === 0 ? undefined : theirs.length > 6 ? `All ${theirs.length} foods you named` : upper(listOf(theirs));
  const ours = listOf(foods.map((food, i) => (i > 0 ? said(food.name) : food.name)));
  const closest = foods.length > 2 ? CLOSEST : `${ours} ${foods.length > 1 || many(ours) ? "come" : "comes"} closest.`;
  if (no === "out") {
    if (byName) return { heading: `We left out ${out ? listOf(out) : "that"} by name.${brands ? "" : " Ask us what’s in the rest."}`, line: brands ? goes.replace(/\.$/, ", and what’s in the rest.") : goes, also };
    // When we can't put it by name, nothing is said to be left out.
    if (!out) return some ? { heading: named ?? closest, line: goes, also } : { heading: CANT_TELL, also };
    if (!some) return { heading: `We’ve left out ${listOf(out)}. Ask us what else is in.`, also };
    return { heading: named ?? closest, line: `Left out: ${listOf(out)}.${named && !brands ? "" : ` ${goes}`}`, also };
  }
  if (kind === "need") return { heading: CANT_TELL, also };
  if (!some && brands && !unlisted && kind === "none") return { heading: goes, also };
  if (!some) return { heading: unlisted ? "That’s not listed in our past orders. Ask us." : "We couldn’t match that wording. Ask us.", line: kind === "supplies" ? "Our lists only cover food." : undefined, also };
  if (whole) {
    // One food, or an order of several, goes by name. "Chicken" is a dozen things, and the count says more.
    const name = foods.length === 1 ? foods[0]!.name : theirs.length > 1 ? named : undefined;
    // "Do you have shrimp in stock?" isn't answered by how many kinds were ordered years ago.
    if (STOCK.test(spelledOut(typed))) return name ? { heading: name, line: "It’s in our past orders. Ask what’s in this week.".replace(/^It’s/, foods.length > 1 || many(name) ? "They’re" : "It’s"), also } : { heading: `${foods.length} items in past orders`, line: "Ask what’s in this week.", also };
    return { heading: name ?? `${foods.length} items`, also };
  }
  // The very foods they named, with a size or a question beside them.
  if (kind === "match" && foods.length < 3) return { heading: theirs.length > 1 ? named! : ours, line: goes, also };
  if (named && kind !== "dish") return { heading: named, line: goes, also };
  return { heading: kind === "dish" ? CLOSEST : closest, line: `${goes}${kind === "dish" ? " Possible ingredients from our 2007 to 2014 orders:" : ""}`, also };
}
