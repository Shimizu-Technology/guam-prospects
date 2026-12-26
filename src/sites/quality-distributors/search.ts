import { fold } from "../../kit/search";
import { FOODS, HOLDS, PAPER_LINE, holdOf, inHold, many, type Food, type Hold } from "./data";
import { ASIDE, CHAT, CHAT_END, HINTS, NOT_THE_SAME, PACK, PACKS_LAST, SHAPES, SIZES, VAGUE, type Hint } from "./guide";

/**
 * A match is a food the orders name, by that name or another word for exactly the same thing.
 * Anything looser is a suggestion, and the page and the question both say so.
 */
export interface Found {
  /**
   * match: we've supplied it. start: half a word typed so far. closest: something near it. dish: what could go in it.
   * hold: nothing near, but we know which shelves. paper, supplies and none have nothing to show.
   */
  kind: "match" | "start" | "closest" | "dish" | "hold" | "paper" | "supplies" | "none";
  /** What they asked for in their own words, without "do you have". */
  words: string;
  foods: Food[];
  hold?: Hold;
  /** The spelling we took it for. */
  read?: string;
  /** They gave a size or a pack, which the orders don't show. */
  sized?: boolean;
  /** They said frozen or chilled, and the order lines for these don't. */
  unsaid?: "frozen" | "chilled";
}

const single = (word: string) =>
  word.length < 4 || word.endsWith("ss") || word === "sweets"
    ? word
    : word.length > 4 && /ies?$/.test(word)
      ? word.replace(/ies?$/, "y")
      : /(?:o|ch|sh|x|ss)es$/.test(word)
        ? word.slice(0, -2)
        : word.replace(/s$/, "");

const FILLER = new Set(["a", "an", "the", "of", "and", "n", "with", "for", "in"]);
/** One spelling for everything: "apple sauce", "Filets", "8-cut" and "1000 Island" as the lists have them. */
function tokensOf(text: string): string[] {
  return fold(text)
    .replace(/\b(?:8 ?(?:cut|pc|piece|pieces)|eight piece)\b/g, "eight cut")
    .replace(/^peppers$/, "bell pepper")
    .replace(/\bbeaf\b/g, "beef")
    .replace(/\bporc\b/g, "pork")
    .replace(/\begs\b/g, "egg")
    .replace(/\b1000 island\b/g, "thousand island")
    .replace(/\bfillets?\b|\bfilets?\b/g, "fillet")
    .replace(/\bbar b ?q\b|\bbbq\b/g, "bbq")
    .split(" ")
    .filter((word) => word && !FILLER.has(word))
    .map(single);
}

const KINDS: Record<string, string[]> = { Beef: ["beef", "meat"], Pork: ["pork", "meat"], "Chicken and turkey": ["poultry", "meat"], Seafood: ["seafood"], Bakery: ["bakery"] };
const listed = (text: string) => text.split(", ").filter(Boolean).map(tokensOf);

const ENTRIES = FOODS.map((food) => ({
  food,
  phrases: [tokensOf(food.name), ...listed(food.aka), ...(food.group ? (KINDS[food.group] ?? []) : []).map((word) => [word])],
  says: new Set(tokensOf(food.says ?? "")),
}));
const GUIDE = HINTS.flatMap((hint) => hint.ask.split(", ").map((text) => ({ hint, words: tokensOf(text) })));
const FOOD_WORDS = new Set(ENTRIES.flatMap(({ phrases, says }) => [...phrases.flat(), ...says]));
const WORDS = new Set([...FOOD_WORDS, ...GUIDE.flatMap(({ words }) => words), ...SIZES, ...NOT_THE_SAME, ...SHAPES]);

/** Same words in any order, or the same letters with the spaces elsewhere. */
const same = (asked: string[], phrase: string[], extra?: Set<string>) =>
  asked.join("") === phrase.join("") || (phrase.every((word) => asked.includes(word)) && asked.every((word) => phrase.includes(word) || extra?.has(word)));

/** Every food this names, the ones called exactly that first. */
function named(asked: string[]): Food[] {
  if (asked.length === 0) return [];
  return ENTRIES.flatMap(({ food, phrases, says }) => {
    const at = phrases.findIndex((phrase) => same(asked, phrase, says));
    return at < 0 ? [] : [{ food, rank: at === 0 ? 0 : 1 }];
  })
    .sort((a, b) => a.rank - b.rank)
    .map(({ food }) => food);
}

/** The food a longer name ends with: "teriyaki chicken" is chicken, and so is "chicken pieces". */
function headed(asked: string[]): Food[] {
  const last = asked.at(-1) ?? "";
  for (const words of SHAPES.has(last) ? [asked.slice(0, -1), asked] : [asked]) {
    for (let i = 0; i < words.length; i += 1) {
      const rest = words.slice(i);
      const foods = i > 0 && rest.length === 1 && VAGUE.has(rest[0]!) ? [] : named(rest);
      if (foods.length > 0) return foods.slice(0, 4);
    }
  }
  return [];
}

function guided(asked: string[], flavors: boolean): Hint | undefined {
  const text = ` ${asked.join(" ")} `;
  return GUIDE.map(({ hint, words }) => ({ hint, size: words.length, whole: same(asked, words), ends: text.endsWith(` ${words.join(" ")} `), has: text.includes(` ${words.join(" ")} `) }))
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

/** The word it was probably meant to be. Real foods we know of are never bent into others. */
function spelled(word: string): string {
  if (WORDS.has(word) || word.length < 4 || /\d/.test(word)) return word;
  let best = word;
  let fewest = word.length >= 8 ? 3 : 2;
  const letters = (text: string) => [...text].sort().join("");
  for (const known of [...FOOD_WORDS, ...WORDS]) {
    if (known[0] !== word[0] || known.length < 4 || Math.abs(known.length - word.length) >= fewest) continue;
    // Four letters are too few to change one: "frog" isn't anything else. Dropped or swapped is fine.
    if (word.length < 5 && letters(known) !== letters(word) && (known.length <= word.length || !FOOD_WORDS.has(known))) continue;
    const count = slips(word, known);
    if (count < fewest) [best, fewest] = [known, count];
  }
  return best;
}

type Answer = Pick<Found, "kind" | "foods" | "hold" | "sized" | "unsaid">;
const byId = (ids = "") => (ids ? ids.split(" ") : []).flatMap((id) => FOODS.find((food) => food.id === id) ?? []);

function answer(hint: Hint): Answer {
  const foods = byId(hint.foods);
  const hold = hint.hold && holdOf(hint.hold);
  if (hint.supplies) return { kind: "supplies", foods: [] };
  if (hold?.id === "paper") return { kind: "paper", foods: [], hold };
  if (foods.length > 0) return { kind: hint.dish ? "dish" : "closest", foods, hold: hold ?? (hint.dish ? undefined : holdOf(foods[0]!.hold)) };
  return hold ? { kind: "hold", foods: [], hold } : { kind: "none", foods: [] };
}
const closest = (foods: Food[]): Answer => ({ kind: "closest", foods, hold: holdOf(foods[0]!.hold) });

function lookUp(asked: string[], exactly = false): Answer | undefined {
  const inOrder = ENTRIES.some(({ phrases }) => phrases.some((phrase) => phrase.join("") === asked.join("")));
  const listedAs = GUIDE.find(({ words }) => words.join(" ") === asked.join(" "));
  if (listedAs && !inOrder) return answer(listedAs.hint);
  const foods = named(asked);
  if (foods.length > 0) return { kind: "match", foods };
  if (exactly) return undefined;
  const plainer = SHAPES.has(asked.at(-1) ?? "") ? named(asked.slice(0, -1)) : [];
  if (plainer.length > 0) return closest(plainer.slice(0, 4));
  const hint = guided(asked, false);
  if (hint?.supplies || (hint && answer(hint).kind === "paper")) return answer(hint);
  if (asked.some((word) => NOT_THE_SAME.has(word))) return { kind: "none", foods: [] };
  if (hint) return answer(hint);
  const bare = asked.filter((word) => !ASIDE.has(word) && !SHAPES.has(word));
  const plain = bare.length < asked.length ? named(bare) : [];
  const near = plain.length > 0 ? plain.slice(0, 4) : headed(asked);
  if (near.length > 0) return closest(near);
  const flavor = guided(asked, true);
  return flavor && answer(flavor);
}

/** "Eggs and bacon" is two things we've supplied. */
function several(query: string, plain: string): Answer | undefined {
  const parts = (/[,&+]/.test(query) ? query.replace(CHAT, "").split(/[,&+]| and | or /i).map(fold) : plain.split(/ and | or /)).map((part) => tokensOf(part.replace(PACK, ""))).filter((part) => part.length > 0);
  if (parts.length < 2) return undefined;
  const each = parts.map((part) => lookUp(part));
  const foods = [...new Set(each.flatMap((part) => part?.foods ?? []))];
  if (foods.length === 0) return undefined;
  return each.every((part) => part?.kind === "match") ? { kind: "match", foods } : closest(foods);
}

/** "Ketchup packets" is ketchup, in a pack the orders don't show. */
function unpacked(asked: string[]): Answer | undefined {
  const hit = asked.length > 1 && PACKS_LAST.has(asked.at(-1)!) ? lookUp(asked.slice(0, -1), true) : undefined;
  return hit && { ...hit, sized: true };
}

/** "Frozen waffles" are the waffles we keep with the frozen food, though no order line says so. */
function stored(asked: string[]): Answer | undefined {
  const how = (["frozen", "chilled"] as const).find((word) => asked.includes(word));
  const foods = how ? named(asked.filter((word) => word !== how)).filter((food) => food.hold === how) : [];
  return foods.length > 0 ? { kind: "match", foods, unsaid: how } : undefined;
}

/** What's typed so far, when it could still become one of our foods. */
function started(asked: string[], known = false): Answer | undefined {
  const last = asked.at(-1) ?? "";
  if (last.length < 2 || (WORDS.has(last) && !known)) return undefined;
  const fits = (phrase: string[]) => asked.slice(0, -1).every((word) => phrase.includes(word)) && phrase.some((word) => word.startsWith(last));
  const foods = ENTRIES.filter(({ phrases }) => phrases.some(fits)).map(({ food }) => food);
  if (foods.length > 0) return { kind: "start", foods };
  const hint = GUIDE.find(({ words }) => words.join(" ").startsWith(asked.join(" ")))?.hint;
  return hint && answer(hint);
}

export function find(query: string): Found {
  const typed = fold(query);
  const words = query.trim().replace(/[?!.]+$/, "").slice(-Math.max(1, typed.length + 40));
  const plain = typed.replace(CHAT, "").replace(CHAT_END, "") || typed;
  const mine = plain === typed ? words : plain;
  // "Dry goods" is a whole hold, not one shelf of it.
  const all = HOLDS.find(({ name, asked }) => [name.toLowerCase(), asked].includes(plain));
  if (all) return { kind: "match", words: mine, foods: inHold(all.id) };

  // Low-fat milks are in the orders; the percent sign isn't a size.
  const fat = /\bmilk\b/.test(plain) ? query.toLowerCase().replace(/\b[12] ?(?:%|percent)/g, "reduced fat ").replace(CHAT, "") : plain;
  const packed = fat.replace(PACK, "");
  const full = tokensOf(packed);
  const core = full.filter((word) => !SIZES.has(word) && !/\d/.test(word));
  const sized = packed !== fat || core.length < full.length;
  const asked = core.length > 0 ? core : full;
  const base = { words: mine, ...(sized && core.length > 0 ? { sized } : {}) };

  const whole = lookUp(full, true) ?? several(query, plain) ?? unpacked(asked) ?? stored(asked) ?? lookUp(full, sized);
  if (whole) return { ...(whole.kind === "match" && packed === fat ? { words: mine } : base), ...whole };
  const hit = lookUp(asked) ?? started(asked);
  if (hit) return { ...base, ...hit };
  const fixed = asked.map(spelled);
  const read = `${fixed.join(" ")}${plain.endsWith("s") && !fixed.at(-1)?.endsWith("s") ? "s" : ""}`.replace(/ys$/, "ies").replace(/(o|ch|sh)s$/, "$1es");
  const meant = fixed.join(" ") === asked.join(" ") ? undefined : lookUp(fixed);
  if (meant) return { ...base, ...meant, ...(meant.kind === "match" ? { read } : {}) };
  return { ...base, kind: "none", foods: [], ...started(asked, true) };
}

/** What the results say above the foods. */
export function sayFound({ kind, words, foods, read, sized, unsaid }: Found): { heading: string; line?: string } {
  const paper = foods.length > 0 && foods.every((food) => food.hold === "paper");
  if (kind === "match") {
    const line = read ? `You typed “${words}”.` : unsaid ? `The orders don’t say if ${foods.length > 1 || many(foods[0]?.name ?? "") ? "these were" : "it was"} ${unsaid}.` : sized && !paper ? "The orders don’t show sizes or packs, so say what you need." : undefined;
    return { heading: `“${read ?? words}”`, line };
  }
  if (kind === "start") return { heading: `Starting with “${words}”` };
  const heading = `We don’t have “${words}” listed. Ask us.`;
  if (kind === "closest") return { heading, line: "The closest from our 2007 to 2014 orders:" };
  if (kind === "dish") return { heading, line: "Possible ingredients from our 2007 to 2014 orders:" };
  if (kind === "paper") return { heading, line: PAPER_LINE };
  if (kind === "supplies") return { heading, line: "Our lists only cover food." };
  return { heading };
}
