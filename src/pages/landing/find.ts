/**
 * Search on `/`. A business is found by what it's called, then by what it is, then by what it sells.
 * No imports, so find.test.mjs can run it as it is.
 */
export interface Findable {
  id: string;
  label: string;
  name: string;
  kind: string;
}

/** From card.json, each a list with commas: other names for it, what it is, and what it sells. */
export interface Words {
  names?: string;
  is?: string;
  words?: string;
}

export interface Hit<T> {
  item: T;
  /** What matched, when the caption doesn't already say it. */
  note?: string;
}

/** Said around what they're after. Every one of these businesses is in Guam, so that says nothing either. */
const FILLER = new Set(
  ("a an and the of for in on at to with near by from guam gu island me my i we us you your where what who which that is are do does there any some have has " +
    "find buy get sell selling sold order need want looking look best good cheap fresh wholesale company business site website inc co ltd llc please").split(" "),
);
const NUMBERS = "zero one two three four five six seven eight nine ten eleven twelve".split(" ");
/** Two spellings of one thing, after plurals are dealt with. */
const SAME: Record<string, string> = {
  doughnut: "donut", veggy: "vegetable", veg: "vegetable", hotdog: "hot dog", catsup: "ketchup", yoghurt: "yogurt", cafe: "coffee shop",
  fishy: "fish", tee: "tea", mayo: "mayonnaise", fridge: "refrigerator", tp: "toilet paper", bbq: "barbecue", takeout: "take out", togo: "to go",
};

function single(word: string): string {
  let w = word;
  if (w.length > 4 && w.endsWith("ies")) w = `${w.slice(0, -3)}y`;
  else if (w.length > 4 && /(?:ss|x|z|ch|sh|o)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 2 && /[^su]s$/.test(w)) w = w.slice(0, -1);
  return w.length > 4 && w.endsWith("ie") ? `${w.slice(0, -2)}y` : w;
}

/** The words of a name or a search, spelled one way: "S.P.E." and "s p e", "5 star" and "Five Star", "7up" and "7 UP". */
export function wordsOf(text: string): string[] {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’‘.]/g, "")
    .replace(/\b([a-z])\s?&\s?([a-z])/g, "$1$2")
    .replace(/(\d)(?=[a-z])|([a-z])(?=\d)/g, "$1$2 ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/(?<![\p{L}\p{N}])\p{L}(?: \p{L})+(?![\p{L}\p{N}])/gu, (letters) => letters.replaceAll(" ", ""))
    .trim()
    .split(" ")
    .filter(Boolean)
    .flatMap((word) => {
      const one = NUMBERS[Number(word)] ?? single(word);
      return (SAME[one] ?? one).split(" ");
    });
}

const core = (words: string[]) => words.filter((word) => !FILLER.has(word));
const list = (text = "") => text.split(",").map((part) => part.trim()).filter(Boolean);
interface Phrase {
  text: string;
  words: string[];
}
const phrase = (text: string): Phrase => ({ text, words: core(wordsOf(text)) });

interface Entry {
  names: Phrase[];
  /** How many of the names are printed on the card. */
  printed: number;
  kind: Phrase;
  is: Phrase[];
  has: Phrase[];
  /** Every word in the caption. */
  seen: Set<string>;
  all: Set<string>;
}
const entries = new Map<string, Entry>();

function entryOf(item: Findable, extra: Words | undefined): Entry {
  const key = [item.id, item.label, item.kind, extra ? 1 : 0].join("|");
  const known = entries.get(key);
  if (known) return known;
  const names = [item.label, item.name, ...list(extra?.names)].map(phrase);
  const kind = phrase(item.kind);
  const is = list(extra?.is).map(phrase);
  const has = list(extra?.words).map(phrase);
  const entry = {
    names, printed: 2, kind, is, has,
    seen: new Set([...names[0]!.words, ...kind.words]),
    all: new Set([...names, kind, ...is, ...has].flatMap((p) => p.words)),
  };
  entries.set(key, entry);
  return entry;
}

/** Letters added, dropped, changed or swapped to turn one word into the other. */
function slips(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      let best = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, before[j - 2]! + 1);
      row.push(best);
    }
    before = last;
    last = row;
  }
  return last[b.length]!;
}

/** Lower is better. Whole words only, except in what a business is called. */
interface Match {
  rank: number;
  note?: string;
  /** It only matches the start of a longer word: "tea" and "Team Guam". */
  partial?: boolean;
}

const within = (asked: string[], words: string[]) => asked.every((word) => words.includes(word));

function byName(entry: Entry, asked: string[]): Match | null {
  const typed = asked.join("");
  let best: Match | null = null;
  entry.names.forEach(({ text, words }, n) => {
    for (let at = 0; at < words.length; at += 1) {
      const rest = words.slice(at);
      if (!rest.join("").startsWith(typed)) continue;
      const whole = rest.some((_, end) => rest.slice(0, end + 1).join("") === typed);
      const rank = at > 0 ? 2 : whole && words.join("") === typed ? 0 : 1;
      // Initials are plain from the name on the card.
      const note = n >= entry.printed && text.length > 4 && !within(asked, [...entry.seen]) ? text : undefined;
      if (!best || rank < best.rank) best = { rank, note, partial: !whole && n >= entry.printed };
    }
  });
  return best;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** The shortest of the phrases that has the words in it. */
const closest = (phrases: Phrase[], test: (words: string[]) => boolean) => phrases.filter((p) => test(p.words)).sort((a, b) => a.words.length - b.words.length)[0];

function byWords(entry: Entry, asked: string[], same: (word: string, asked: string) => boolean): Match | null {
  const holds = (words: string[]) => asked.every((a) => words.some((w) => same(w, a)));
  if (holds(entry.kind.words)) return { rank: 3 };
  const told = holds([...entry.seen]);
  const is = closest(entry.is, holds);
  if (is) return { rank: 4, note: told ? undefined : capital(is.text) };
  const has = closest(entry.has, holds);
  if (has) return { rank: has.words.length === asked.length ? 5 : 6, note: told ? undefined : `Has: ${has.text}` };
  if (!holds([...entry.all])) return null;
  // "Frozen chicken": one word from here, one from there.
  const parts = asked.filter((a) => ![...entry.seen].some((w) => same(w, a))).map((a) => closest([...entry.has, ...entry.is, ...entry.names], (words) => words.some((w) => same(w, a)))?.text);
  const said = [...new Set(parts.filter(Boolean))].slice(0, 2);
  return { rank: 7, note: said.length ? `Has: ${said.join(", ")}` : undefined };
}

/** Best first: the name itself, names that start that way, what it is, then what it sells. Ties keep the page's order. */
export function findPieces<T extends Findable>(items: readonly T[], query: string, extra: Record<string, Words> = {}): Hit<T>[] {
  const typed = wordsOf(query);
  const asked = core(typed);
  if (asked.length === 0) return items.map((item) => ({ item }));
  const rows = items.map((item) => ({ item, entry: entryOf(item, extra[item.id]) }));
  const sorted = (found: { item: T; match: Match | null }[]) =>
    found
      .filter((row): row is { item: T; match: Match } => row.match !== null)
      .sort((a, b) => a.match.rank - b.match.rank)
      .map(({ item, match }) => ({ item, note: match.note }));

  const names = rows.map(({ entry }) => byName(entry, asked));
  const whole = rows.map(({ entry }) => byWords(entry, asked, (word, a) => word === a));
  const plain = whole.some(Boolean);
  const first = rows.map(({ item }, i) => {
    const name = names[i];
    return { item, match: name && !(name.partial && plain) ? name : whole[i]! };
  });
  if (plain) return sorted(first);

  // Still typing: "past" is on its way to pasta or pastries.
  const last = asked.at(-1)!;
  if (last.length > 1) {
    // "Doughnu" is on its way to "doughnut", which is kept as "donut".
    const coming = last.length > 3 ? Object.keys(SAME).filter((from) => from.startsWith(last)).map((from) => SAME[from]!.split(" ")[0]) : [];
    const starting = rows.map(({ entry }) => byWords(entry, asked, (word, a) => word === a || (a === last && (word.startsWith(a) || coming.includes(word)))));
    const both = first.map(({ item, match }, i) => ({ item, match: match ?? starting[i]! }));
    if (both.some((row) => row.match)) return sorted(both);
  } else if (first.some((row) => row.match)) return sorted(first);
  else if (asked.length === 1) return items.map((item) => ({ item }));

  // Misspelled. A short word is more likely another word than a slip.
  const run = asked.join("");
  const near = rows.map(({ item, entry }) => {
    const byWhole = Math.min(...entry.names.map(({ words }) => slips(run, words.join(""))));
    if (run.length > 3 && byWhole <= Math.max(1, Math.floor(run.length / 4))) return { item, total: byWhole, match: { rank: byWhole } as Match };
    let total = 0;
    const meant: string[] = [];
    for (const word of asked) {
      const options = [...entry.all].filter((w) => w[0] === word[0]).map((w) => ({ w, n: slips(word, w) })).sort((a, b) => a.n - b.n);
      const [to] = options;
      if (!to || to.n > (word.length > 7 ? 2 : word.length > 4 ? 1 : 0)) return { item, total: Infinity, match: null };
      total += to.n;
      meant.push(to.w);
    }
    return { item, total, match: byName(entry, meant) ?? byWords(entry, meant, (w, a) => w === a) };
  });
  const fewest = Math.min(...near.map((row) => row.total));
  return Number.isFinite(fewest) ? sorted(near.filter((row) => row.total === fewest)) : [];
}
