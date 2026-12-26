import { dietRequest } from "../../kit/diet.ts";
import { fold } from "../../kit/search.ts";
import { agrees, PACKAGE, prints, takeAmounts, TAKEN, withArticle, type Amount } from "./amounts.ts";
import { formatList, PUBLISHED_ITEMS, type PublishedItem } from "./data.ts";
import { asksLabel, FILLER, FILLER_PHRASES, isContext, isTopic, NEGATIONS, NEUTRAL, officeFor, publishedFor, QUESTION, TOPIC_WORDS, type Said } from "./words.ts";

/**
 * Reads a request the way a clerk would: each word belongs to an item we've featured, is an amount, is
 * filler, or is left over. It decides what stands on the shelf and what the tag says. It never writes the
 * message: that's `ask.ts`, and there their own words go as they typed them.
 */

/** What the shelf can honestly say to the words on the tag. */
export type Answer =
  /** Not enough to go on yet: a half-written word, or one that needs the next word ("toilet"). `likely` is what it could become. */
  | { kind: "writing"; likely: PublishedItem[] }
  | { kind: "found"; items: PublishedItem[] }
  /** Two or more, so no single item is the answer. */
  | { kind: "many"; items: PublishedItem[]; /** How many things they named. With more than one, there's nothing to pick. */ asks: number }
  /** We've featured it, but not in the size or pack they wrote. */
  | { kind: "related"; items: PublishedItem[]; featured: Featured }
  /** We've featured something they named, and they wrote more than that. `said` is what we publish about the rest. */
  | { kind: "partly"; items: PublishedItem[]; featured: Featured; said: Said | null }
  /** Nothing here matches, though we may have published the answer. */
  | { kind: "question"; said: Said };

/** "Armour Potted Meat", then how it was shown: ", 3 oz", or " in a 3 oz can" when the size isn't the question. */
interface Featured {
  names: string;
  unit: string;
}

// ---------- the words ----------

const BRANDS = ["armour", "arizona", "clorox"];
const VOCABULARY = (
  "armour arizona clorox treet luncheon lunch meat canned potted vienna sausage chicken original regular premium beef stew fruit punch watermelon mucho mango " +
  "tall boy juice cocktail drink beverage cold jack nicklaus golden bear lite light lemonade strawberry toilet bowl cleaner cleaning clean bleach gel rain household"
).split(" ");
const KNOWN = new Set(VOCABULARY);
/** Words worth forgiving a slip in. */
const NAMES = "armour arizona clorox treet luncheon potted vienna sausage chicken premium beef stew fruit punch watermelon mucho mango lemonade strawberry nicklaus golden toilet bowl cleaner cleaning bleach meat".split(" ");
/** One letter from a name, and something else entirely. */
const REAL_WORDS = new Set("posted posting carried chickens clean cleans beer beet bean beans been bear beard stem step slew stow steam steak tree trees street treats bunch munch pouch peach poach lunch ranch pinch bench fruity mangy macho pitted plotted bowel bowels boil bold gold brew cleaned clearer leaner chick chickpea sauce package golf goldfish mint vanilla premier meal melt broth bleachers beach beaches breach creating clearing steps potter manga".split(" "));
/** How many letters it takes before nothing else in a store starts the same way. */
const SURE: Record<string, number> = { armour: 4, arizona: 4, clorox: 4, vienna: 4, watermelon: 6, mucho: 4, lemonade: 6, sausage: 5, punch: 4, potted: 4, luncheon: 6, nicklaus: 5, beverage: 5 };
const PACKAGE_WORDS = ["pack", "packs", "cans", "can", "bottle", "bottles", "case", "cases", "gallon", "ounce", "count", "pound"];
/** Nobody stops here, so these wait for the next word. */
const HANGING = new Set(["toilet", "fruit", "golden", "canned", "premium", "original", "regular", "tall", "jack", "rain", "household", "cold", "lite", "light", "clean", "cleaning", "bowl", "boy", "lunch"]);

function single(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(?:o|ch|sh|x)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && /[^s]s$/.test(word) ? word.slice(0, -1) : word;
}
const knownAs = (word: string) => [word, single(word)].find((w) => KNOWN.has(w));

/** Letters added, dropped, changed, or swapped with a neighbor. */
function slips(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  const at = (i: number, j: number) => rows[i]?.[j] ?? 99;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      let best = Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, at(i - 2, j - 2) + 1);
      (rows[i] ?? [])[j] = best;
    }
  return at(a.length, b.length);
}
function misspelled(word: string): string | undefined {
  if (word.length < 4 || REAL_WORDS.has(word) || /\d/.test(word)) return undefined;
  const allowed = word.length >= 8 ? 2 : 1;
  const close = NAMES.filter((name) => name[0] === word[0] && !word.startsWith(name) && !(name.startsWith(word) && name.length - word.length > 1))
    .map((name) => [name, Math.min(slips(word, name), slips(single(word), name))] as const)
    .filter(([, n]) => n <= allowed)
    .sort((x, y) => x[1] - y[1]);
  return close[0]?.[0];
}
/** "beefstew" and "tallboys": names run together. */
function pulledApart(word: string): string[] | undefined {
  for (let i = word.length - 3; i >= 3; i--) {
    const head = word.slice(0, i);
    const tail = knownAs(word.slice(i));
    if (tail && head.length > 3 && !KNOWN.has(head) && NAMING.has(tail) && misspelled(head)) return [misspelled(head) ?? head, tail];
    if (!KNOWN.has(head) || !tail || !KNOWN.has(tail)) {
      const more = KNOWN.has(head) ? pulledApart(word.slice(i)) : undefined;
      if (more) return [head, ...more];
      continue;
    }
    return [head, tail];
  }
  return undefined;
}

const JOINS = /^(?:and|or|nor|plus|[&+/])$/i;

type Role = "filler" | "neutral" | "amount" | "break" | "known" | "context" | "unknown";
interface Token {
  role: Role;
  start: number;
  end: number;
  /** Folded, and corrected where it was one of our names misspelled. */
  words: string[];
  typed: string;
  amounts: Amount[];
  /** Not finished: "toil", "24 pa". */
  half?: boolean;
  /** "no chicken" */
  refused?: boolean;
  slipped?: boolean;
}

function tokensOf(line: string): Token[] {
  const { found, rest } = takeAmounts(line);
  const tokens: Token[] = found.map(({ amounts, start, end }) => ({ role: amounts.length > 0 ? "amount" : "neutral", start, end, words: [], typed: line.slice(start, end), amounts }));
  const pieces = new RegExp(`w/o?(?=\\s)|[,;&+/\\n]|[.?!](?=\\s)|[^\\s${TAKEN},;&+/?!:()"“”–—-]+`, "gi");
  let before: Token | undefined;
  for (const { 0: typed, index: start } of rest.matchAll(pieces)) {
    const token: Token = { role: /^[,;&+/\n.?!]$/.test(typed) ? "break" : "unknown", start, end: start + typed.length, typed, words: [], amounts: [] };
    const word = token.role === "unknown" ? fold(typed) : "";
    if (word) token.words = [word];
    // "water melon"
    const joined = single(`${before?.words[0] ?? ""}${word}`);
    if (word && before?.words[0] && /^[\s-]*$/.test(line.slice(before.end, start)) && KNOWN.has(joined) && !(KNOWN.has(before.words[0]) && KNOWN.has(word))) {
      Object.assign(before, { role: "known", words: [joined], end: token.end, typed: line.slice(before.start, token.end) });
      before = undefined;
      continue;
    }
    tokens.push(token);
    before = token;
  }
  tokens.sort((a, b) => a.start - b.start);

  const open = (i: number) => (tokens[i]?.role === "unknown" ? tokens[i]?.words[0] : undefined);
  const unfinished = /[\p{L}\p{N}]$/u.test(line) ? tokens.length - 1 : -1;
  for (let i = 0; i < tokens.length; i++) {
    const phrase = FILLER_PHRASES.find((words) => words.every((word, n) => open(i + n) === word));
    if (phrase) {
      for (const token of tokens.slice(i, i + phrase.length)) token.role = "filler";
      continue;
    }
    const token = tokens[i];
    const word = open(i);
    if (token && word) Object.assign(token, roleOf(word, i === unfinished));
    // A lone "%" or "@" has no word in it, so it doesn't change what they named.
    else if (token?.role === "unknown") token.role = "context";
  }
  // Four letters are too few to guess from alone.
  const sure = tokens.some((t) => t.role === "known" && !(t.slipped && t.typed.length === 4));
  for (const token of tokens) if (token.slipped && token.typed.length === 4 && !sure) Object.assign(token, { role: "unknown", words: [fold(token.typed)], slipped: false });
  // "no chicken, only original", "anything but treet": what they rule out isn't what they're looking for.
  // "not sure if you have treet" rules nothing out.
  let refusing = false;
  for (const [i, token] of tokens.entries()) {
    const [word = ""] = token.words;
    const but = word === "but" && /^(?:any|every)(?:thing)?$|^all$/.test(tokens[i - 1]?.words[0] ?? "");
    if (but || NEGATIONS.has(word)) refusing = true;
    else if (token.role === "break" ? !JOINS.test(token.typed) : token.role === "context" || word === "have" || word === "has" || word === "got") refusing = false;
    else if (refusing) token.refused = true;
  }
  return tokens;
}

function roleOf(word: string, last: boolean): Partial<Token> {
  // Every number that says how much is taken by now, so this one is a day or a time.
  if (/^\d/.test(word)) return { role: "context" };
  if (FILLER.has(word)) return { role: "filler" };
  const plain = knownAs(word);
  if (plain) return { role: "known", words: [plain] };
  if (word === "and" || word === "or" || word === "plus") return { role: "break" };
  if (NEUTRAL.has(word)) return { role: "neutral" };
  if (isContext(word)) return { role: "context" };
  const apart = pulledApart(word);
  if (apart) return { role: "known", words: apart };
  const longer = VOCABULARY.filter((name) => name.startsWith(word));
  const sure = longer.find((name) => word.length >= (SURE[name] ?? 99));
  if (last && sure) return { role: "known", words: [sure] };
  if (last && (longer.length > 0 || word.length < 3 || [...PACKAGE_WORDS, ...TOPIC_WORDS].some((known) => known.startsWith(word)))) return { half: true };
  const meant = misspelled(word);
  return meant ? { role: "known", words: [meant], slipped: true } : {};
}

// ---------- the items ----------

/** For each item, the words that may describe it, and what has to be among them. Any other word makes it a different thing. */
const LINES: Record<string, { may: string; is: (has: (word: string) => boolean) => boolean }> = {
  "armour-treet": { may: "armour treet luncheon lunch meat canned", is: (has) => has("treet") || has("luncheon") || (has("lunch") && has("meat")) },
  "armour-premium-luncheon": { may: "armour premium luncheon lunch meat canned", is: (has) => has("luncheon") || (has("lunch") && has("meat")) || (has("premium") && has("armour")) },
  "armour-potted-meat": { may: "armour potted meat canned", is: (has) => has("potted") },
  "armour-vienna-original": { may: "armour vienna sausage original regular canned", is: (has) => has("vienna") || (has("sausage") && !has("original") && !has("regular")) },
  "armour-vienna-chicken": { may: "armour vienna sausage chicken canned", is: (has) => has("vienna") || (has("sausage") && !has("chicken")) },
  "armour-beef-stew": { may: "armour beef stew canned", is: (has) => has("stew") },
  "arizona-fruit-punch": { may: "arizona fruit punch juice cocktail drink beverage tall boy", is: (has) => has("punch") },
  "arizona-watermelon": { may: "arizona watermelon fruit juice cocktail drink beverage tall boy", is: (has) => has("watermelon") },
  "arizona-mucho-mango": { may: "arizona mucho mango fruit juice cocktail drink beverage tall boy", is: (has) => has("mango") || has("mucho") },
  "arizona-golden-bear": {
    may: "arizona jack nicklaus golden bear lite light lemonade strawberry drink juice beverage",
    is: (has) => has("nicklaus") || (has("golden") && has("bear")) || has("lemonade") || (has("arizona") && (has("strawberry") || has("lite") || has("light"))),
  },
  "clorox-toilet-bowl-bleach": {
    may: "clorox toilet bowl cleaner cleaning clean bleach gel rain household",
    is: (has) =>
      (has("toilet") && ["bowl", "cleaner", "cleaning", "clean", "bleach", "gel", "clorox"].some(has)) ||
      (has("bowl") && ["cleaner", "cleaning", "bleach", "gel", "clorox"].some(has)) ||
      (has("rain") && has("clean")) ||
      (has("clorox") && ["cleaner", "cleaning", "gel"].some(has)),
  },
};
const DRINKS = new Set("drink beverage juice fruit cocktail cold tall boy".split(" "));
/** Only the kind of thing: "beverages", "canned meats". Inside a longer request it doesn't name our four drinks. */
const isKind = (words: ReadonlySet<string>) => [...words].every((word) => DRINKS.has(word) || word === "canned" || word === "meat") && !(words.has("tall") && words.has("boy"));

function itemsFor(words: ReadonlySet<string>): PublishedItem[] {
  if (words.size === 0) return [];
  const has = (word: string) => words.has(word);
  const matching = PUBLISHED_ITEMS.filter((item) => {
    const line = LINES[item.id];
    return line && [...words].every((w) => line.may.split(" ").includes(w)) && line.is(has);
  });
  if (matching.length > 0) return matching;
  // A whole brand, or the kind of thing it makes: "Armour", "canned meats", "cold drinks".
  const brand = BRANDS.find(has);
  const others = [...words].filter((w) => w !== brand);
  const all = (name: string) => PUBLISHED_ITEMS.filter((item) => item.brand.toLowerCase() === name);
  if (others.length === 0) return brand ? all(brand) : [];
  if ((!brand || brand === "armour") && has("meat") && (has("canned") || brand) && others.every((w) => w === "meat" || w === "canned")) return all("armour");
  if ((!brand || brand === "arizona") && others.every((w) => DRINKS.has(w))) {
    if ((has("tall") && has("boy")) || has("juice") || (has("fruit") && has("drink")) || (brand && has("cocktail"))) return all("arizona").filter((item) => item.id !== "arizona-golden-bear");
    if (has("drink") || has("beverage")) return all("arizona");
  }
  return [];
}

/** What a half-written word could still turn into, for the list page. */
function likelyFor(tokens: Token[]): PublishedItem[] {
  const words = tokens.filter((t) => t.role === "known" || t.role === "unknown" || t.role === "context").flatMap((t) => t.words);
  if (words.length === 0) return [];
  return PUBLISHED_ITEMS.filter((item) => {
    const own = (LINES[item.id]?.may ?? "").split(" ");
    return words.every((word, i) => own.some((w) => (i === words.length - 1 ? w.startsWith(word) : w === word)));
  });
}

/** One thing they named, where it stands in the line. */
export interface Named {
  from: number;
  to: number;
  words: Set<string>;
  items: PublishedItem[];
  amounts: Amount[];
}

/** Said twice, these are two things: "vienna sausage chicken vienna". */
const NAMING = new Set([...BRANDS, "vienna", "treet", "potted", "stew", "punch", "watermelon", "mango", "lemonade", "toilet"]);

/** Finds each thing they named, longest name first, so "treet vienna potted meat" is three. */
function namedIn(tokens: Token[]): Named[] {
  const found: Named[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i]?.role !== "known" || tokens[i]?.refused) continue;
    const words = new Set<string>();
    let best: Named | undefined;
    for (let j = i; j < tokens.length; j++) {
      const token = tokens[j];
      if (!token || token.refused || ["break", "context", "unknown"].includes(token.role) || token.amounts.some((a) => a.kind === "case" || a.kind === "count" || a.kind === "loose")) {
        if (token?.words[0] !== "with") break;
        continue;
      }
      if (token.role !== "known") continue;
      if (best && token.words.some((word) => words.has(word) && NAMING.has(word))) break;
      token.words.forEach((word) => words.add(word));
      const items = itemsFor(words);
      if (items.length > 0) best = { from: i, to: j, words: new Set(words), items, amounts: [] };
    }
    if (!best) continue;
    found.push(best);
    i = best.to;
  }
  const taken = (i: number) => found.some((run) => i >= run.from && i <= run.to);
  // "vienna sausage original and chicken", "arizona mango and strawberry": the line is said once.
  const said = (run?: Named) => [...(run?.words ?? [])].filter((word) => word === "vienna" || BRANDS.includes(word));
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i]?.role !== "known" || tokens[i]?.refused || taken(i)) continue;
    let to = i;
    while (tokens[to + 1]?.role === "known") to++;
    const words = tokens.slice(i, to + 1).flatMap((t) => t.words);
    const before = found.filter((run) => run.to < i).pop();
    const after = found.find((run) => run.from > to);
    const line = said(before).length > 0 ? said(before) : words.every((word) => word === "original" || word === "regular") ? said(after) : [];
    const items = tokens[i - 1]?.role !== "known" && line.length > 0 ? itemsFor(new Set([...line, ...words])) : [];
    if (items.length > 0) found.push({ from: i, to, words: new Set([...line, ...words]), items, amounts: [] });
    i = to;
  }
  // A word we don't know right beside the name makes it something else: "beef stew mix", "Lysol toilet bowl cleaner".
  const strange = (i: number) => (tokens[i]?.role === "unknown" && !tokens[i]?.half) || (tokens[i]?.role === "known" && !taken(i));
  const runs = found.filter((run) => !strange(run.from - 1) && !strange(run.to + 1)).sort((a, b) => a.from - b.from);

  shareOut(tokens, runs);
  const refused = new Set(tokens.filter((t) => t.refused).flatMap((t) => t.words));
  return runs.flatMap((run) => {
    const { amounts } = run;
    // Ten pounds of mango is fruit, not juice.
    if (amounts.some((a) => a.unit === "lb" || a.unit === "kg") && run.items.every((item) => item.category === "Beverages")) return [];
    // "Clorox" could be a gallon of bleach. Only its own size, or no size, brings out the toilet bowl cleaner.
    if (run.words.size === 1 && run.words.has("clorox") && !run.items.every((item) => amounts.every((a) => agrees(item, a)))) return [];
    // "vienna, no chicken", and nothing at all for "toilet bowl cleaner without bleach".
    if (isKind(run.words) && tokens.some((t, i) => (i < run.from || i > run.to) && (t.role === "unknown" || t.role === "context" || t.role === "known"))) return [];
    const kept = run.items.filter((item) => ![...refused].some((word) => !run.words.has(word) && fold(item.name).split(" ").includes(word)));
    return kept.length > 0 ? [{ ...run, items: kept }] : [];
  });
}

/** Gives each amount to the thing it was written about: "2 cases vienna 1 case mucho mango", "treet 12 oz, rice". */
function shareOut(tokens: Token[], runs: Named[]) {
  let from = 0;
  while (from < tokens.length) {
    let to = tokens.findIndex((t, i) => i >= from && t.role === "break");
    if (to < 0) to = tokens.length;
    const here = runs.filter((run) => run.from >= from && run.from < to);
    const amounts = tokens.map((t, i) => [t, i] as const).filter(([t, i]) => i >= from && i < to && t.role === "amount");
    const [first] = here;
    const leading = first !== undefined && amounts.some(([, i]) => i < first.from);
    const alone = tokens.slice(from, to).every((t) => t.role === "amount" || t.role === "filler" || t.role === "neutral");
    for (const [token, i] of amounts) {
      const inside = here.find((run) => i >= run.from && i <= run.to);
      const before = here.filter((run) => run.to < i).pop();
      const after = here.find((run) => run.from > i);
      const next = leading && token.amounts.some((a) => a.kind === "case" || a.kind === "count" || a.kind === "loose");
      const run = inside ?? (before && after ? (next ? after : before) : (before ?? after ?? (alone ? runs.filter((r) => r.to < from).pop() : undefined)));
      run?.amounts.push(...token.amounts);
    }
    from = to + 1;
  }
}

// ---------- the request ----------

export interface Request {
  typed: string;
  named: Named[];
  /** There's something in it besides "do you have". */
  says: boolean;
  /** Every word belongs to an item, is an amount, or is filler. */
  whole: boolean;
  tokens: Token[];
}

let latest: Request | undefined;
export function requestIn(raw: string): Request {
  const typed = raw.trim();
  if (latest?.typed === typed) return latest;
  const tokens = tokensOf(typed);
  const named = namedIn(tokens);
  const inside = (i: number) => named.some((run) => i >= run.from && i <= run.to);
  const whole = named.length > 0 && tokens.every((t, i) => inside(i) || t.role === "filler" || t.role === "break" || t.role === "neutral" || (t.role === "amount" && t.amounts.every((a) => a.kind !== "loose")));
  latest = { typed, named, says: tokens.some((t) => t.role !== "filler" && t.role !== "break"), whole, tokens };
  return latest;
}
export const isQuestion = (typed: string) => QUESTION.test(typed) || /\?\s*$/.test(typed);

const BOTTLE = PUBLISHED_ITEMS.find((item) => item.brand === "Clorox");
const unique = <T,>(all: T[]) => [...new Set(all)];

const CANT_TELL: Said = { lead: "We can’t tell from here. Ask us.", more: "" };
const FRUIT = new Set("mango watermelon strawberry lemon lemonade grape cherry fruit".split(" "));
const PRINTED = [...BRANDS, ...PUBLISHED_ITEMS.flatMap((item) => [item.name, item.short])];

/** `rested`: they've stopped for a good while, or pressed the button, so what's there is all of it. */
export function answerTo(typed: string, rested = false): Answer {
  const { says, whole, tokens, ...request } = requestIn(typed);
  let { named } = request;
  const last = tokens[tokens.length - 1];
  const unfinished = (): Answer => ({ kind: "writing", likely: likelyFor(tokens) });
  if (!says || /\bof$/i.test(typed)) return unfinished();
  if (fold(typed).length < 3) return rested ? { kind: "question", said: NOT_SHOWN } : unfinished();
  if (!rested && tokens.length < 7 && last) {
    if (last.half || /(?:^|[\s#/x$@])\d[\d./]*$/i.test(typed)) return unfinished();
    if (named.length === 0 && last.role === "known" && HANGING.has(last.words[0] ?? "") && tokens.every((t) => t.role === "known" || t.role === "filler")) return unfinished();
  }

  const diet = dietRequest(typed, { names: PRINTED, isFood: (word) => FRUIT.has(word) });
  if (diet && diet.kind !== "contents") return { kind: "question", said: CANT_TELL };
  const unprinted = diet !== null || asksLabel(typed);
  // "Does it contain peanuts" is about one item. It's never answered with four, or with the food itself.
  if (unprinted) named = named.filter((run) => run.items.length <= 2 && !run.items.some((item) => diet?.foods.some((food) => fold(item.name).split(" ").includes(food))));

  const words = tokens.filter((t) => t.role !== "amount" && t.role !== "filler").flatMap((t) => t.words);
  const known = new Set(named.flatMap((run) => tokens.slice(run.from, run.to + 1).flatMap((t) => t.words)));
  const said = unprinted ? CANT_TELL : publishedFor(words, typed, (word) => known.has(word) || NEUTRAL.has(word));

  if (named.length === 0) {
    if (said) return { kind: "question", said };
    // Nothing but a size: "6-pack", "20 fl oz".
    const [size, ...more] = tokens.flatMap((t) => t.amounts);
    const sized = size && more.length === 0 && tokens.every((t) => t.role === "amount" || t.role === "filler" || t.role === "neutral") ? PUBLISHED_ITEMS.filter((item) => prints(item, size)) : [];
    if (sized.length > 0) return sized.length > 1 ? { kind: "many", items: sized, asks: 1 } : { kind: "found", items: sized };
    const has = (word: string) => words.includes(word);
    const near = !tokens.some((t) => t.role === "context" || t.refused) && (has("clorox") || has("bleach") || ((has("cleaner") || has("cleaning")) && !tokens.some((t) => t.role === "unknown")));
    if (near && BOTTLE) return { kind: "question", said: { lead: "", more: `The one we’ve featured is ${nameOf(BOTTLE)}. We carry over 5,000 products, so ask us.` } };
    // Plainly a product, or something else we can't be sure of. "Do you accept checks" isn't a product.
    const things = tokens.filter((t) => t.role === "unknown" || t.role === "known").length;
    const asking = QUESTION.test(typed) && !/\b(?:have|has|carry|sell|stock|got|get|buy|order)\b/i.test(typed);
    const product = things > 0 && things < 6 && !asking && !tokens.some((t) => t.role === "context" || t.refused || isTopic(t.words[0] ?? ""));
    if (product) return { kind: "question", said: tokens.some((t) => t.role === "known") ? MORE_THAN_SHOWN : NOT_SHOWN };
    if (things === 0 && size && !tokens.some((t) => t.role === "context")) return { kind: "question", said: MORE_THAN_SHOWN };
    const office = officeFor(typed);
    const island = office === "saipan" ? "Saipan " : office === "guam" ? "Guam " : "";
    return { kind: "question", said: { lead: "", more: `That’s one for our ${island}office. Ask, and it goes in your own words.` } };
  }

  // An item answers in full only when every size and pack written about it is its own.
  const settled = named.map(({ items: all, amounts }) => {
    const same = all.filter((item) => amounts.every((amount) => agrees(item, amount)));
    return same.length > 0 ? { items: same, asked: [] } : { items: all, asked: amounts.filter((a) => !all.every((item) => agrees(item, a))) };
  });
  const items = PUBLISHED_ITEMS.filter((item) => settled.some((s) => s.items.includes(item)));
  const asked = settled.flatMap((s) => s.asked);
  const sized = asked.some((a) => a.kind === "size" || a.kind === "other" || (a.kind === "pack" && items.every((item) => PACKAGE[item.id]?.pack)));
  const featured = named.length > 1 && items.length > 3 ? { names: formatList(unique(settled.map((s) => featuredAs(s.items, false).names))), unit: "" } : featuredAs(items, sized);
  if (!whole) return { kind: "partly", items, featured, said };
  if (asked.length > 0) return { kind: "related", items, featured };
  return items.length > 1 ? { kind: "many", items, asks: named.length } : { kind: "found", items };
}
const NOT_SHOWN: Said = { lead: "", more: "We don’t show that one here, but we carry over 5,000 products. Ask us." };
/** With one of our words in it, we may only have missed it, so it's never called missing. */
const MORE_THAN_SHOWN: Said = { lead: "", more: "We carry over 5,000 products, far more than we show here. Ask us." };

export const nameOf = (item: PublishedItem) => `${item.brand} ${item.short}`;
const sizeOf = (item: PublishedItem) => item.unitShown.replace(/ (?:can|bottle)$/, "");

function featuredAs(items: PublishedItem[], sized: boolean): Featured {
  const [first] = items;
  if (!first) return { names: "", unit: "" };
  const oneBrand = items.every((item) => item.brand === first.brand);
  const names = items.length > 3 && oneBrand ? `${["four", "five", "six"][items.length - 4] ?? items.length} ${first.brand} ${first.category === "Beverages" ? "drinks" : "items"}` : oneBrand ? `${first.brand} ${formatList(items.map((item) => item.short))}` : formatList(items.map(nameOf));
  const units = unique(items.map((item) => (sized ? sizeOf(item) : item.unitShown)).filter(Boolean));
  if (units.length === 0 || (items.length > 1 && (!oneBrand || items.some((item) => !item.unitShown)))) return { names, unit: "" };
  if (sized) return { names, unit: `, ${formatList(units)}` };
  return { names, unit: units.length === 1 ? `${items.length > 1 ? ", each" : ""} in ${withArticle(units[0] ?? "")}` : "" };
}

/** The button that sends what they wrote. It names the item only when there's nothing else to it, and it never repeats a piece of the line. */
export function askLabel(answer: Answer): string {
  const [first] = answer.kind === "found" ? answer.items : [];
  if (first) return `Ask about ${first.short}`;
  return answer.kind === "related" || answer.kind === "partly" || answer.kind === "many" ? "Ask about my whole request" : "Ask us";
}

export interface Words {
  /** Said just ahead of the names: "We’ve featured". */
  before: string;
  /** An item's name, or a short answer. It's set large. */
  lead: string;
  more: string;
}
/** Everything the tag says under the line, the same on both pages. */
export function wordsFor(answer: Answer): Words {
  const say = (lead: string, more: string, before = ""): Words => ({ before, lead, more });
  if (answer.kind === "found" && answer.items[0]) return say(nameOf(answer.items[0]), answer.items[0].rest);
  if (answer.kind === "many") {
    const names = answer.items.length > 4 ? "" : formatList(answer.items.map((item) => (answer.items.every((other) => other.brand === item.brand) ? item.short : nameOf(item))));
    if (answer.asks > 1) return say("We’ve featured these.", names ? `${names}. Ask about them together.` : "Ask about them together.");
    return say("Which one?", names ? `We’ve featured ${names}.` : "See the ones we’ve featured side by side, or ask for something else.");
  }
  if (answer.kind === "related" || answer.kind === "partly") {
    if (answer.kind === "partly" && answer.said) return say(answer.said.lead, `${answer.said.more} We’ve featured ${answer.featured.names}.`.trim());
    return say(answer.featured.names, `${answer.featured.unit}. Ask, and it goes to the office in your own words.`, "We’ve featured");
  }
  return answer.kind === "question" ? say(answer.said.lead, answer.said.more) : say("", "");
}
export const sentence = ({ before, lead, more }: Words) => (before ? `${before} ${lead}${more}` : `${lead} ${more}`).trim();

/** The answer as a screen reader hears it. A different size is never called a match. */
export function spokenFor(answer: Answer, heard: string): string {
  if (answer.kind === "found" && answer.items[0]) return `1 match for ${heard}: ${nameOf(answer.items[0])}${answer.items[0].unitShown && `, ${answer.items[0].unitShown}`}.`;
  if (answer.kind === "many" && answer.asks === 1) return `${answer.items.length} matches for ${heard}. ${sentence(wordsFor(answer))}`;
  return sentence(wordsFor(answer));
}

/** True while more typing hasn't changed the answer, so the shelf can hold still. */
export function sameAnswer(a: Answer, b: Answer): boolean {
  if (a.kind !== b.kind) return false;
  const ids = (x: Answer) => ("items" in x ? x.items.map((item) => item.id).join() : "")  + ("said" in x ? (x.said?.lead ?? "") + (x.said?.more ?? "") : "");
  return ids(a) === ids(b);
}

/**
 * How long a pause means they've stopped. A match is answered quickly. A question waits longer, and longest while
 * the word is short or could still grow into one of ours, so "cal" waits for "calrose" and "water" for "watermelon".
 */
export function pauseFor(typed: string): number {
  if (typed.length < 3) return 900;
  const answer = answerTo(typed);
  if ("items" in answer || (answer.kind === "writing" && answer.likely.length > 0)) return 320;
  const last = fold(typed).split(" ").pop() ?? "";
  return last.length < 5 || VOCABULARY.some((known) => known !== last && known.startsWith(last)) ? 900 : 500;
}

/** Groups drawn standing together, smallest first. */
const TOGETHER: [picture: string, ids: string[]][] = [
  ["mix-vienna", ["armour-vienna-original", "armour-vienna-chicken"]],
  ["mix-luncheon", ["armour-treet", "armour-premium-luncheon"]],
  ["mix-tallboy", ["arizona-fruit-punch", "arizona-watermelon", "arizona-mucho-mango"]],
  ["mix-arizona", PUBLISHED_ITEMS.filter((item) => item.brand === "AriZona").map((item) => item.id)],
  ["mix-armour", PUBLISHED_ITEMS.filter((item) => item.brand === "Armour").map((item) => item.id)],
];

const kindOf = ({ id }: PublishedItem) => TOGETHER.find(([, ids]) => ids.length < 4 && ids.includes(id))?.[0] ?? id;
/** What to stand in the gap: one item, a group drawn together, or any other few side by side ("armour-treet+armour-beef-stew"). */
export function pictureFor(items: PublishedItem[]): string | null {
  const [first] = items;
  if (!first) return null;
  if (items.length === 1) return first.id;
  const ids = items.map((item) => item.id);
  // More than fit at a size anyone can read: one of each kind stands for the rest. The list page shows them all.
  const kinds = items.filter((item, i) => items.findIndex((other) => kindOf(other) === kindOf(item)) === i).map((item) => item.id);
  return TOGETHER.find(([, group]) => group.length === ids.length && ids.every((id) => group.includes(id)))?.[0] ?? (ids.length > 5 && kinds.length > 1 ? kinds : ids).join("+");
}
